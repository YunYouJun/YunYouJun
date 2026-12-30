import type { JsonObject, RuntimeProgram, RuntimeSnapshot } from '@advjs/runtime'
import type { HairpinChoice } from '../game/hairpins'
import { createAdvRuntime, defineAdvPlugin, visibleRuntimeChoices } from '@advjs/runtime'
import { choices as hairpinChoices } from '../game/hairpins'

export type TheatreCue = 'spark' | 'sky' | 'path' | 'adv-pin'

export interface TheatreStageState {
  routeChoice: '' | 'sky' | 'path'
  form: 'traveller' | 'xiaoyun'
  pinChoice: HairpinChoice
}

export interface TheatreContext extends TheatreStageState {
  hasXiaoyun: boolean
  stars: number
}

export type TheatreFrame
  = | { kind: 'dialog', speaker: string, text: string }
    | { kind: 'narration', text: string }
    | { kind: 'choice', options: { id: string, label: string }[] }
    | { kind: 'end' }

export interface TheatreControllerCallbacks {
  onCue?: (cue: TheatreCue) => void
  onReconcile?: (stage: TheatreStageState) => void
}

const validCues = new Set<TheatreCue>(['spark', 'sky', 'path', 'adv-pin'])
const validPinChoices = new Set<HairpinChoice>(hairpinChoices)

export const FORK_CHOICE_ID = 'parallel-2015'

export function isForkFrame(frame: TheatreFrame | undefined): boolean {
  return frame?.kind === 'choice' && frame.options.some(option => option.id === FORK_CHOICE_ID)
}

function readStageState(variables: Readonly<JsonObject>): TheatreStageState {
  const rawRoute = variables.routeChoice
  const routeChoice: TheatreStageState['routeChoice'] = rawRoute === 'sky' || rawRoute === 'path' ? rawRoute : ''
  const form: TheatreStageState['form'] = variables.form === 'xiaoyun' ? 'xiaoyun' : 'traveller'
  const rawPin = variables.pinChoice
  const pinChoice: HairpinChoice = typeof rawPin === 'string' && validPinChoices.has(rawPin as HairpinChoice)
    ? rawPin as HairpinChoice
    : 'auto'
  return { routeChoice, form, pinChoice }
}

export function createJourneyPlugin(onCue?: (cue: TheatreCue) => void) {
  return defineAdvPlugin({
    name: 'journey',
    version: '1.0.0',
    actions: {
      cue({ state }, args) {
        const cue = args.cue
        if (typeof cue !== 'string' || !validCues.has(cue as TheatreCue))
          throw new Error(`Unknown journey cue: ${String(cue)}`)
        state.variables.lastCue = cue
        // Mirror durable stage mutations inside runtime variables so back()/restore()
        // stay consistent with the 3D scene without replaying transient effects.
        if (cue === 'sky' || cue === 'path') {
          state.variables.routeChoice = cue
        }
        else if (cue === 'adv-pin') {
          state.variables.pinChoice = 'adv'
          if (state.variables.hasXiaoyun === true)
            state.variables.form = 'xiaoyun'
        }
        onCue?.(cue as TheatreCue)
      },
    },
  })
}

export async function openTheatre(
  program: RuntimeProgram,
  context: TheatreContext,
  onCue?: (cue: TheatreCue) => void,
) {
  const initialVariables: JsonObject = {
    routeChoice: context.routeChoice,
    form: context.form,
    pinChoice: context.pinChoice,
    hasXiaoyun: context.hasXiaoyun,
    stars: context.stars,
    lastCue: '',
    revisited: false,
  }
  const runtime = createAdvRuntime({
    program,
    plugins: [createJourneyPlugin(onCue)],
    initialVariables,
    maxCheckpoints: 32,
    maxTraceEntries: 0,
  })
  // Track live host capabilities outside historical snapshots so Back/restore
  // never rolls back unlocked companions or collected stars.
  const liveContext = {
    hasXiaoyun: context.hasXiaoyun,
    stars: context.stars,
  }
  await runtime.start()

  function applyLiveContext(snap: RuntimeSnapshot): RuntimeSnapshot {
    if (
      snap.state.variables.hasXiaoyun === liveContext.hasXiaoyun
      && snap.state.variables.stars === liveContext.stars
    ) {
      return snap
    }
    return {
      ...snap,
      state: {
        ...snap.state,
        variables: {
          ...snap.state.variables,
          hasXiaoyun: liveContext.hasXiaoyun,
          stars: liveContext.stars,
        },
      },
    }
  }

  function frame(): TheatreFrame {
    const { state, current } = runtime
    switch (state.status) {
      case 'playing': {
        const text = String(current?.data?.text ?? '')
        if (current?.kind === 'dialog') {
          return {
            kind: 'dialog',
            speaker: String(current.data?.character ?? ''),
            text,
          }
        }
        return { kind: 'narration', text }
      }
      case 'waiting-choice':
        return { kind: 'choice', options: visibleRuntimeChoices(current?.data, state) }
      case 'ended':
        return { kind: 'end' }
      default:
        throw new Error(state.error?.message ?? `Unexpected theatre state: ${state.status}`)
    }
  }

  function syncContext(patch: Partial<TheatreContext>) {
    if (patch.hasXiaoyun !== undefined)
      liveContext.hasXiaoyun = patch.hasXiaoyun
    if (patch.stars !== undefined)
      liveContext.stars = patch.stars
    const snap = runtime.snapshot()
    let changed = false
    for (const [key, value] of Object.entries(patch)) {
      if (value !== undefined && snap.state.variables[key] !== value) {
        snap.state.variables[key] = value
        changed = true
      }
    }
    if (changed)
      runtime.restore(snap)
    return changed
  }

  function back() {
    runtime.back()
    const snap = runtime.snapshot()
    const patched = applyLiveContext(snap)
    if (patched !== snap)
      runtime.restore(patched)
  }

  function restore(snap: RuntimeSnapshot) {
    runtime.restore(applyLiveContext(snap))
  }

  return {
    frame,
    next: () => runtime.next(),
    choose: (id: string) => runtime.choose(id),
    back,
    canBack: () => runtime.timeline().length > 0,
    snapshot: (): RuntimeSnapshot => runtime.snapshot(),
    restore,
    syncContext,
    currentNodeId: () => runtime.state.cursor.nodeId,
    variables: () => runtime.state.variables,
    stageState: () => readStageState(runtime.state.variables),
  }
}

export type TheatreSession = Awaited<ReturnType<typeof openTheatre>>

/**
 * Stateful controller shared between AdvTheatre.vue and Node regression tests.
 * Keeps automatic fork bookmarks separate from manual player saves and reconciles
 * durable 3D stage state on back()/restore() without replaying transient effects.
 */
export async function createTheatreController(
  program: RuntimeProgram,
  context: TheatreContext,
  callbacks: TheatreControllerCallbacks = {},
) {
  const session = await openTheatre(program, context, callbacks.onCue)
  let manualSave: RuntimeSnapshot | undefined
  let autoBookmark: RuntimeSnapshot | undefined

  function snapshotState() {
    const current = session.frame()
    if (!autoBookmark && isForkFrame(current))
      autoBookmark = session.snapshot()
    return {
      frame: current,
      canBack: session.canBack(),
      hasManualSave: Boolean(manualSave),
      hasAutoBookmark: Boolean(autoBookmark),
      canRestore: Boolean(manualSave || autoBookmark),
    }
  }

  return {
    state: snapshotState,
    async next() {
      await session.next()
      return snapshotState()
    },
    async choose(id: string) {
      if (id === FORK_CHOICE_ID && !autoBookmark)
        autoBookmark = session.snapshot()
      await session.choose(id)
      return snapshotState()
    },
    back() {
      if (!session.canBack())
        return snapshotState()
      session.back()
      callbacks.onReconcile?.(session.stageState())
      return snapshotState()
    },
    saveManual() {
      manualSave = session.snapshot()
      return snapshotState()
    },
    restoreSave() {
      const target = manualSave ?? autoBookmark
      if (!target)
        return undefined
      session.restore(target)
      callbacks.onReconcile?.(session.stageState())
      return {
        ...snapshotState(),
        usedManual: Boolean(manualSave),
      }
    },
    syncContext(patch: Partial<TheatreContext>) {
      session.syncContext(patch)
      return snapshotState()
    },
    variables: () => session.variables(),
    stageState: () => session.stageState(),
    currentNodeId: () => session.currentNodeId(),
  }
}

export type TheatreController = Awaited<ReturnType<typeof createTheatreController>>
