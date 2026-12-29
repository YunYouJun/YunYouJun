import type { Journey, Movement } from './journey'
import { onMounted, onUnmounted, ref } from 'vue'

const bindings = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
  KeyW: 'up',
  KeyS: 'down',
  KeyA: 'left',
  KeyD: 'right',
  KeyQ: 'orbitLeft',
  KeyE: 'orbitRight',
  Space: 'jump',
} as const

type Action = typeof bindings[keyof typeof bindings]

interface Controls {
  active: () => boolean
  pause: () => void
  unlock: () => void
  transform: () => void
  takeOver: () => void
  cyclePin: () => void
}

export function useInput(game: Journey, { active, pause, unlock, transform, takeOver, cyclePin }: Controls) {
  const held = new Map<string | number, Action>()
  const stick = ref({ x: 0, y: 0 })
  let tap: { action: Action, until: number } | undefined
  let centre: { x: number, y: number, radius: number, id: number } | undefined
  let drag: { x: number, y: number, id: number } | undefined

  function reset() {
    held.clear()
    tap = undefined
    centre = drag = undefined
    stick.value = { x: 0, y: 0 }
  }

  function read(): Movement {
    const keys = new Set(held.values())
    // Even a tap shorter than a render frame should take a small step.
    if (tap && game.time < tap.until)
      keys.add(tap.action)
    const press = (action: Action) => Number(keys.has(action))
    return {
      right: press('right') - press('left') + stick.value.x,
      forward: press('up') - press('down') - stick.value.y,
      orbit: press('orbitRight') - press('orbitLeft'),
    }
  }

  function start(id: number | string, action: Action) {
    if (!active() || game.phase === 'turn')
      return
    takeOver()
    if (action === 'up' && game.atEdge) {
      reset()
      game.depart()
      return
    }
    if (action === 'jump' || (action === 'up' && game.phase === 'trail'))
      game.pressJump()
    if (action === 'left' || action === 'right' || (game.phase === 'meadow' && action !== 'jump'))
      tap = { action, until: game.time + 0.11 }
    held.set(id, action)
  }

  function keydown(e: KeyboardEvent) {
    if (e.ctrlKey || e.metaKey || e.altKey)
      return
    if (e.code === 'Escape') {
      e.preventDefault()
      if (!e.repeat)
        pause()
      return
    }
    if (!active() || (e.code === 'Space' && e.target instanceof HTMLButtonElement && e.target.matches(':focus-visible')))
      return
    if (e.code === 'KeyC') {
      if (!e.repeat)
        cyclePin()
      return
    }
    if (e.code === 'KeyF') {
      if (!e.repeat)
        transform()
      return
    }
    const action = bindings[e.code as keyof typeof bindings]
    if (!action)
      return
    e.preventDefault()
    if (!e.repeat) {
      unlock()
      start(e.code, action)
    }
  }

  function keyup(e: KeyboardEvent) {
    held.delete(e.code)
  }

  function down(e: PointerEvent, action: Action | 'stick' | 'look') {
    if (e.button !== 0 || !active() || game.phase === 'turn')
      return
    const target = e.currentTarget as HTMLElement
    target.setPointerCapture(e.pointerId)
    if (action === 'stick' || (action === 'look' && game.phase === 'meadow'))
      takeOver()
    if (action === 'stick') {
      const box = target.getBoundingClientRect()
      centre = { x: box.x + box.width / 2, y: box.y + box.height / 2, radius: box.width * 0.32, id: e.pointerId }
      move(e)
    }
    else if (action === 'look') {
      if (game.phase === 'meadow')
        drag = { x: e.clientX, y: e.clientY, id: e.pointerId }
    }
    else {
      start(e.pointerId, action)
    }
  }

  function move(e: PointerEvent) {
    if (centre?.id === e.pointerId) {
      const x = e.clientX - centre.x
      const y = e.clientY - centre.y
      const scale = Math.max(centre.radius, Math.hypot(x, y))
      stick.value = { x: x / scale, y: y / scale }
    }
    if (drag?.id === e.pointerId) {
      game.look((e.clientX - drag.x) * 0.0058, (e.clientY - drag.y) * 0.0038)
      drag.x = e.clientX
      drag.y = e.clientY
    }
  }

  function up(e: PointerEvent) {
    held.delete(e.pointerId)
    if (centre?.id === e.pointerId) {
      centre = undefined
      stick.value = { x: 0, y: 0 }
    }
    if (drag?.id === e.pointerId)
      drag = undefined
  }

  onMounted(() => {
    window.addEventListener('keydown', keydown)
    window.addEventListener('keyup', keyup)
    window.addEventListener('blur', reset)
  })
  onUnmounted(() => {
    window.removeEventListener('keydown', keydown)
    window.removeEventListener('keyup', keyup)
    window.removeEventListener('blur', reset)
  })
  return { down, move, up, stick, reset, read }
}
