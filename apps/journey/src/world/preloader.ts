export interface NetworkInformationLike {
  saveData?: boolean
  effectiveType?: string
}

export function shouldDeferHeavyPrefetch(connection?: NetworkInformationLike | null): boolean {
  const conn = connection === undefined
    ? (globalThis.navigator as { connection?: NetworkInformationLike } | undefined)?.connection
    : connection
  if (!conn)
    return false
  return conn.saveData === true || conn.effectiveType === 'slow-2g' || conn.effectiveType === '2g'
}

export interface PreloadStage {
  id: string
  delayMs: number
  eager?: boolean
  run: () => void | Promise<void>
}

export interface IdlePreloaderOptions {
  isBusy?: () => boolean
  retryBusyMs?: number
  idleTimeoutMs?: number
  setTimer?: (fn: () => void, ms: number) => number
  clearTimer?: (handle: number) => void
  scheduleIdle?: (fn: () => void, timeoutMs: number) => number
  cancelIdle?: (handle: number) => void
}

function defaultSetTimer(fn: () => void, ms: number): number {
  return globalThis.setTimeout(fn, ms) as unknown as number
}

function defaultClearTimer(handle: number): void {
  globalThis.clearTimeout(handle as unknown as ReturnType<typeof setTimeout>)
}

function defaultScheduleIdle(fn: () => void, timeoutMs: number): number {
  if (typeof globalThis.requestIdleCallback === 'function')
    return globalThis.requestIdleCallback(() => fn(), { timeout: timeoutMs })
  return defaultSetTimer(fn, 16)
}

function defaultCancelIdle(handle: number): void {
  if (typeof globalThis.cancelIdleCallback === 'function')
    globalThis.cancelIdleCallback(handle)
  else
    defaultClearTimer(handle)
}

export class IdlePreloader {
  private readonly stages: readonly PreloadStage[]
  private readonly isBusy?: () => boolean
  private readonly retryBusyMs: number
  private readonly idleTimeoutMs: number
  private readonly setTimer: (fn: () => void, ms: number) => number
  private readonly clearTimer: (handle: number) => void
  private readonly scheduleIdle: (fn: () => void, timeoutMs: number) => number
  private readonly cancelIdle: (handle: number) => void
  private readonly done = new Set<string>()
  private readonly inFlight = new Map<string, Promise<void>>()
  private readonly promoted = new Set<string>()
  private generation = 0
  private started = false
  private paused = false
  private disposed = false
  private runningScheduled = false
  private scheduledStageId?: string
  private timerHandle = 0
  private idleHandle = 0

  constructor(stages: readonly PreloadStage[], options: IdlePreloaderOptions = {}) {
    this.stages = stages
    this.isBusy = options.isBusy
    this.retryBusyMs = options.retryBusyMs ?? 300
    this.idleTimeoutMs = options.idleTimeoutMs ?? 1500
    this.setTimer = options.setTimer ?? defaultSetTimer
    this.clearTimer = options.clearTimer ?? defaultClearTimer
    this.scheduleIdle = options.scheduleIdle ?? defaultScheduleIdle
    this.cancelIdle = options.cancelIdle ?? defaultCancelIdle
  }

  start(): void {
    if (this.disposed)
      return
    this.started = true
    if (!this.paused && !this.runningScheduled && !this.timerHandle && !this.idleHandle)
      this.scheduleNext()
  }

  pause(): void {
    this.paused = true
    this.clearPending()
  }

  resume(): void {
    if (this.disposed || !this.paused)
      return
    this.paused = false
    if (this.started && !this.runningScheduled && !this.timerHandle && !this.idleHandle)
      this.scheduleNext()
  }

  reset(): void {
    if (this.disposed)
      return
    this.generation++
    this.clearPending()
    this.done.clear()
    this.inFlight.clear()
    this.promoted.clear()
    this.runningScheduled = false
  }

  dispose(): void {
    this.disposed = true
    this.generation++
    this.clearPending()
  }

  isDone(id: string): boolean {
    return this.done.has(id)
  }

  triggerIdle(id: string): void {
    if (this.disposed || this.done.has(id) || this.inFlight.has(id) || this.promoted.has(id))
      return
    if (!this.stages.some(s => s.id === id))
      return
    this.promoted.add(id)
    if (!this.paused && this.started && !this.runningScheduled && !this.timerHandle && !this.idleHandle)
      this.scheduleNext()
  }

  triggerNow(id: string): Promise<void> {
    if (this.disposed || this.done.has(id))
      return Promise.resolve()
    const existing = this.inFlight.get(id)
    if (existing)
      return existing
    const stage = this.stages.find(s => s.id === id)
    if (!stage)
      return Promise.resolve()
    const wasScheduled = this.scheduledStageId === id
    if (wasScheduled)
      this.clearPending()
    const gen = this.generation
    const task = this.executeStage(stage, gen)
    if (wasScheduled) {
      void task.finally(() => {
        if (gen !== this.generation)
          return
        if (!this.disposed && !this.paused && this.started && !this.runningScheduled && !this.timerHandle && !this.idleHandle)
          this.scheduleNext()
      })
    }
    return task
  }

  private clearPending(): void {
    this.scheduledStageId = undefined
    if (this.timerHandle) {
      const handle = this.timerHandle
      this.timerHandle = 0
      this.clearTimer(handle)
    }
    if (this.idleHandle) {
      const handle = this.idleHandle
      this.idleHandle = 0
      this.cancelIdle(handle)
    }
  }

  private executeStage(stage: PreloadStage, gen: number): Promise<void> {
    const existing = this.inFlight.get(stage.id)
    if (existing)
      return existing
    const task = Promise.resolve()
      .then(() => stage.run())
      .then(() => undefined, () => undefined)
      .finally(() => {
        if (gen !== this.generation)
          return
        this.inFlight.delete(stage.id)
        this.promoted.delete(stage.id)
        this.done.add(stage.id)
      })
    this.inFlight.set(stage.id, task)
    return task
  }

  private scheduleNext(): void {
    if (this.disposed || this.paused || !this.started || this.runningScheduled)
      return
    const next = this.stages.find(s => (s.eager !== false || this.promoted.has(s.id)) && !this.done.has(s.id) && !this.inFlight.has(s.id))
    if (!next)
      return
    this.scheduledStageId = next.id
    this.scheduleAfter(next, this.promoted.has(next.id) ? 0 : next.delayMs, this.generation)
  }

  private scheduleAfter(stage: PreloadStage, delayMs: number, gen: number): void {
    this.timerHandle = this.setTimer(() => {
      if (gen !== this.generation)
        return
      this.timerHandle = 0
      if (this.disposed || this.paused || this.done.has(stage.id) || this.inFlight.has(stage.id)) {
        this.scheduledStageId = undefined
        if (!this.disposed && !this.paused && !this.runningScheduled)
          this.scheduleNext()
        return
      }
      this.idleHandle = this.scheduleIdle(() => {
        if (gen !== this.generation)
          return
        this.idleHandle = 0
        if (this.disposed || this.paused || this.done.has(stage.id) || this.inFlight.has(stage.id)) {
          this.scheduledStageId = undefined
          if (!this.disposed && !this.paused && !this.runningScheduled)
            this.scheduleNext()
          return
        }
        if (this.isBusy?.()) {
          this.scheduleAfter(stage, this.retryBusyMs, gen)
          return
        }
        this.scheduledStageId = undefined
        this.runningScheduled = true
        void this.executeStage(stage, gen).finally(() => {
          if (gen !== this.generation)
            return
          this.runningScheduled = false
          if (!this.disposed && !this.paused && !this.timerHandle && !this.idleHandle)
            this.scheduleNext()
        })
      }, this.idleTimeoutMs)
    }, Math.max(0, delayMs))
  }
}
