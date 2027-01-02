import type { PerspectiveCamera } from 'three'
import type { ActiveInteractId, Journey } from '../game/journey'
import type { InteractableId } from '../game/level'
import type { ScreenAnchor } from '../game/screenLayout'
import { Vector3 } from 'three'
import {
  cottageBounds,
  divergenceMeterSpot,
  floorAt,
  ground,
  homeInteractSpots,
  interactables,
  landmarks,
  meadowTodoSpot,
  propsX,
  seaLevel,
} from '../game/level'

export {
  type AvoidRect,
  type BubbleSize,
  type EggCategory,
  type EggDisplayMeta,
  type EggDisplayMode,
  formatStoryCardTitle,
  type FrameAnchors,
  type HudReadingInput,
  type HudReadingState,
  layoutScreenPrompts,
  layoutWishRibbon,
  resolveEggDisplay,
  resolveHudReadingState,
  type ScreenAnchor,
  type ScreenPromptLayout,
  type StoryCardDock,
  type StoryCardMode,
  type StoryCardUserMode,
} from '../game/screenLayout'

const interactableX = new Map<InteractableId, number>(
  interactables.map(item => [item.id, item.x]),
)

const trailAnchorOverrides: Partial<Record<InteractableId, readonly [number, number]>> = {
  doraemon: [1.85, -0.68],
  yunlefun: [1.34, -0.72],
  hotpot: [1.32, -0.66],
  fan: [1.9, -0.72],
  theatre: [2.15, -0.72],
  xiaoyun: [1.98, -0.68],
  hospital: [1.95, -0.82],
  decision: [1.65, -0.72],
  hamster: [1.6, -0.72],
  joystick: [1.55, -0.72],
  graduate: [1.7, -0.72],
  bot: [1.6, -0.72],
  chardust: [1.6, -0.72],
  darkMode: [1.75, -0.72],
  cook: [1.75, -0.72],
  thesis: [1.75, -0.72],
  chick: [1.55, -0.72],
  torch: [1.85, -0.72],
  mailbox: [1.65, -0.72],
  rebirth: [1.75, -0.72],
  yunTodo: [1.28, -0.6],
  gzCockroach: [1.18, -0.68],
}

export function heroHeadWorldAnchor(game: Journey, out: Vector3): Vector3 {
  if (game.inSea)
    return out.set(game.x, game.y + (game.form === 'cloud' ? 1.24 : 1.54), game.z)
  const base = game.form === 'cloud' ? 1.36 : game.form === 'xiaoyun' ? 2.02 : 1.98
  return out.set(game.x, game.y + base + (game.riding ? 0.16 : 0), game.z)
}

export function interactableWorldAnchor(
  game: Journey,
  id: ActiveInteractId,
  out: Vector3,
): Vector3 {
  if (game.phase === 'meadow') {
    if (id === 'enterHome') {
      const house = landmarks[0]
      const lx = -1.35 * cottageBounds.scale
      const lz = 1.7 * cottageBounds.scale
      const cos = Math.cos(cottageBounds.yaw)
      const sin = Math.sin(cottageBounds.yaw)
      return out.set(
        house.x + lx * cos + lz * sin,
        ground(house.x, house.z) + 2.38 * cottageBounds.scale,
        house.z - lx * sin + lz * cos,
      )
    }
    if (id === 'divergenceMeter')
      return out.set(divergenceMeterSpot.x, ground(divergenceMeterSpot.x, divergenceMeterSpot.z) + 1.55, divergenceMeterSpot.z)
    if (id === 'meadowTodo')
      return out.set(meadowTodoSpot.x, ground(meadowTodoSpot.x, meadowTodoSpot.z) + 2.15, meadowTodoSpot.z)
  }

  if (game.phase === 'home') {
    if (id === 'exitHome')
      return out.set(homeInteractSpots[0].x, 1.55, homeInteractSpots[0].z)
    if (id === 'homeWatermelon')
      return out.set(homeInteractSpots[1].x, 0.96, homeInteractSpots[1].z)
    if (id === 'homeSignature')
      return out.set(homeInteractSpots[2].x, 2.12, -3.25)
  }

  if (id === 'seaBottle')
    return out.set(propsX.seaBottle, seaLevel + 0.88, -0.1)
  if (id === 'birth1997')
    return out.set(propsX.birth1997, 1.68, -0.78)
  if (id === 'town') {
    heroHeadWorldAnchor(game, out)
    out.y += 0.28
    return out
  }
  if (id === 'scooter')
    return out.set(game.parked.x, game.parked.y + 1.38, game.parked.z)
  if (id === 'puppy') {
    if (game.puppyAdopted && game.puppyFollowing)
      return out.set(game.x, game.y + 1.4, game.z)
    const y = floorAt(propsX.puppy, 1)
    return out.set(propsX.puppy, (Number.isFinite(y) ? y : game.y) + 1.08, -0.68)
  }
  if (id === 'electricFan')
    return out.set(propsX.electricFan, 0.38 + 1.58, -0.6)
  if (id === 'couplets')
    return out.set(propsX.couplets, 0.24 + 2.15, -0.88)

  const x = interactableX.get(id as InteractableId) ?? game.x
  const floor = floorAt(x, 1)
  const baseY = Number.isFinite(floor) ? floor : game.y
  const [heightOffset, zOffset] = trailAnchorOverrides[id as InteractableId] ?? [1.38, -0.7]
  return out.set(x, baseY + heightOffset, zOffset)
}

const camSpace = new Vector3()

export function projectWorldToScreen(
  worldPos: Vector3,
  camera: PerspectiveCamera,
  width: number,
  height: number,
  out: ScreenAnchor,
): ScreenAnchor {
  camSpace.copy(worldPos).applyMatrix4(camera.matrixWorldInverse)
  if (camSpace.z >= -0.05) {
    out.visible = false
    return out
  }
  camSpace.applyMatrix4(camera.projectionMatrix)
  const x = (camSpace.x * 0.5 + 0.5) * width
  const y = (-camSpace.y * 0.5 + 0.5) * height
  out.x = x
  out.y = y
  out.visible = Number.isFinite(x) && Number.isFinite(y)
  return out
}
