import type { Group } from 'three'
import type { Journey } from '../game/journey'
import type { InteractableId } from '../game/level'
import type { Models } from './models'
import { MeshBasicMaterial, TorusGeometry } from 'three'
import { floorAt, propsX } from '../game/level'
import { mergeStaticMeshesByMaterial } from './batch'
import { inTrailRange } from './cull'
import { group } from './models'

interface MiniHomeSpec {
  id: Extract<InteractableId, 'home01' | 'home02' | 'home03' | 'home04'>
  x: number
  wall: string
  floor: string
  accent: string
  windowColor: string
  layout: 'swallow' | 'studio' | 'castle' | 'mall'
}

const specs: readonly MiniHomeSpec[] = [
  { id: 'home01', x: propsX.home01, wall: '#f6efe4', floor: '#d6b084', accent: '#6fa8dc', windowColor: '#ffda88', layout: 'swallow' },
  { id: 'home02', x: propsX.home02, wall: '#eef4fa', floor: '#e2cba5', accent: '#b87654', windowColor: '#a8dcff', layout: 'studio' },
  { id: 'home03', x: propsX.home03, wall: '#ebe2d7', floor: '#614231', accent: '#8e5a3c', windowColor: '#ffd17a', layout: 'castle' },
  { id: 'home04', x: propsX.home04, wall: '#f5f6f8', floor: '#d9dfe6', accent: '#5aa6d6', windowColor: '#bce8ff', layout: 'mall' },
]

// Lightweight cutaway miniature dioramas representing the 4 rented homes
// documented in YunLeFun/home/constants/memories/01-04.json.
export function makeMiniHomes(m: Models, scene: Group) {
  const entries = specs.map((spec) => {
    const y = floorAt(spec.x, 1)
    const root = group(scene, spec.x, y, -1.16)
    // Tall enough pedestal so every cutaway room sits cleanly above the wooden fence rail.
    m.box(root, '#8f5a3c', [0, 0.44, 0], [0.1, 0.88, 0.1], 0.015)
    m.box(root, '#6c432c', [0, 0.03, 0], [0.56, 0.06, 0.44], 0.02)

    const room = group(root, 0, 0.9, 0)
    // Base slab, back wall & left side wall (open front cutaway).
    m.box(room, '#fff8ed', [0, 0.02, 0], [0.96, 0.06, 0.72], 0.016)
    m.box(room, spec.floor, [0, 0.055, 0], [0.9, 0.025, 0.66])
    m.box(room, spec.wall, [0, 0.37, -0.31], [0.94, 0.64, 0.06], 0.015)
    m.box(room, spec.wall, [-0.44, 0.37, 0], [0.06, 0.64, 0.68], 0.015)
    m.box(room, '#996041', [0, 0.69, -0.31], [0.98, 0.05, 0.1], 0.015)

    // Tiny window on back wall.
    m.box(room, '#5a6d82', [-0.14, 0.44, -0.275], [0.34, 0.26, 0.025], 0.01)
    const glassMat = new MeshBasicMaterial({ color: spec.windowColor })
    m.box(room, glassMat, [-0.14, 0.44, -0.26], [0.29, 0.21, 0.015])

    // Furniture signature for each home.
    if (spec.layout === 'swallow') {
      // Compact bed + desk + tucked chair next to door.
      m.box(room, '#7b9ec2', [0.21, 0.13, -0.06], [0.34, 0.13, 0.44], 0.02)
      m.box(room, '#fffdf8', [0.21, 0.2, -0.2], [0.28, 0.05, 0.12], 0.015)
      m.box(room, '#d39b69', [-0.2, 0.18, 0.04], [0.32, 0.04, 0.18], 0.01)
      m.box(room, '#4b5563', [-0.2, 0.12, 0.18], [0.14, 0.1, 0.12], 0.01)
    }
    else if (spec.layout === 'studio') {
      // Open studio with peach-wood dual-screen desk & tiled bath corner.
      m.box(room, spec.accent, [-0.14, 0.19, -0.06], [0.46, 0.04, 0.18], 0.01)
      m.box(room, '#1e293b', [-0.24, 0.29, -0.11], [0.18, 0.13, 0.025])
      m.box(room, '#1e293b', [-0.04, 0.29, -0.11], [0.18, 0.13, 0.025])
      m.box(room, '#cbe5ee', [0.28, 0.075, -0.02], [0.28, 0.03, 0.44])
      m.box(room, '#f79c82', [0.26, 0.14, 0.18], [0.28, 0.12, 0.2], 0.02)
    }
    else if (spec.layout === 'castle') {
      // Dark walnut floor + wide brown sliding door + 1.8m peach-wood desk.
      m.box(room, '#5c3a28', [0.24, 0.34, -0.26], [0.28, 0.52, 0.035], 0.01)
      m.box(room, '#c98863', [-0.08, 0.19, -0.04], [0.52, 0.045, 0.22], 0.012)
      m.box(room, '#28364a', [-0.08, 0.29, -0.1], [0.28, 0.14, 0.025])
      m.box(room, '#8ea4c8', [-0.26, 0.13, 0.16], [0.3, 0.12, 0.24], 0.02)
    }
    else {
      // Floor-to-ceiling window + twin sofas + small square table + single-cool AC.
      m.box(room, '#ff8e72', [-0.22, 0.14, -0.02], [0.26, 0.14, 0.18], 0.025)
      m.box(room, '#f6be6c', [0.22, 0.14, -0.02], [0.26, 0.14, 0.18], 0.025)
      m.box(room, '#ffffff', [0, 0.11, -0.02], [0.14, 0.08, 0.14], 0.012)
      m.box(room, '#f5faff', [0.22, 0.52, -0.24], [0.3, 0.09, 0.06], 0.02)
      m.box(room, '#24c8ff', [0.32, 0.52, -0.205], [0.025, 0.02, 0.01])
    }
    m.batch(room)

    // Floating golden house key hovering over the diorama.
    const key = group(root, 0, 1.8, 0)
    const goldMat = new MeshBasicMaterial({ color: '#ffd55a' })
    const keyRing = m.mesh(key, new TorusGeometry(0.065, 0.018, 6, 16), goldMat, [-0.06, 0, 0])
    keyRing.castShadow = false
    keyRing.userData.ownedGeo = true
    m.box(key, goldMat, [0.06, 0, 0], [0.14, 0.026, 0.024]).castShadow = false
    m.box(key, goldMat, [0.11, -0.025, 0], [0.022, 0.04, 0.022]).castShadow = false
    m.box(key, goldMat, [0.075, -0.02, 0], [0.02, 0.03, 0.022]).castShadow = false
    mergeStaticMeshesByMaterial(key)

    return { root, spec, room, key, glassMat, baseColor: spec.windowColor }
  })

  return (game: Journey, t: number) => {
    for (const item of entries) {
      const visible = inTrailRange(game.x, item.spec.x)
      item.root.visible = visible
      if (!visible && game.time > 0)
        continue
      const pulse = game.pulse(item.spec.id, 1.1)
      item.room.rotation.y = 0.12 * Math.sin(t * 0.9 + item.spec.x) + 0.25 * Math.sin(pulse * Math.PI * 2) * pulse
      item.room.scale.setScalar(1 + 0.14 * Math.sin(pulse * Math.PI))
      item.key.position.y = 1.8 + 0.055 * Math.sin(t * 2.4 + item.spec.x) + 0.35 * Math.sin(pulse * Math.PI)
      item.key.rotation.y = t * 1.4 + pulse * Math.PI * 3
      item.glassMat.color.set(game.nightMode || pulse > 0.05 ? '#ffe484' : item.baseColor)
    }
  }
}
