import type { Group } from 'three'
import type { Models } from './models'
import { CylinderGeometry, TorusGeometry } from 'three'
import { eggCream, glass, trim } from './eggMaterial'
import { group } from './models'
import { panel } from './parts'

export type WatermelonDetail = 'full' | 'mini'

export interface WatermelonOptions {
  detail?: WatermelonDetail
  platter?: boolean
  ice?: boolean
  position?: [number, number, number]
  scale?: number
}

export function buildWatermelonSlice(m: Models, root: Group, options: WatermelonOptions = {}) {
  const detail = options.detail ?? 'full'
  const isMini = detail === 'mini'
  const hasPlatter = options.platter ?? !isMini
  const hasIce = hasPlatter && (options.ice ?? !isMini)
  const [ox, oy, oz] = options.position ?? [0, 0, 0]
  const s = options.scale ?? 1
  const pos = (x: number, y: number, z: number): [number, number, number] => [ox + x * s, oy + y * s, oz + z * s]
  const scl = (x: number, y: number, z: number): [number, number, number] => [x * s, y * s, z * s]

  if (hasPlatter) {
    const plate = m.mesh(
      root,
      new CylinderGeometry(0.49, 0.37, 0.09, isMini ? 10 : 24),
      eggCream,
      pos(0, 0.045, 0),
      scl(1, 1, 0.68),
    )
    plate.userData.ownedGeo = true
    if (!isMini) {
      const rim = m.mesh(
        root,
        new TorusGeometry(0.48, 0.024, 6, 24),
        '#ffdaaa',
        pos(0, 0.09, 0),
        scl(1, 0.68, 1),
      )
      rim.rotation.x = Math.PI / 2
      rim.userData.ownedGeo = true
    }
  }

  // Disjoint half-ellipse bands avoid coplanar Z-fighting across the cut face and front/back walls.
  const arcSteps = isMini ? 6 : 18
  const arcs: [number, number][][] = [0, 1, 2].map((i) => {
    const pts: [number, number][] = []
    for (let j = 0; j <= arcSteps; j++) {
      const a = Math.PI * j / arcSteps
      pts.push([(0.44 - i * 0.043) * Math.cos(a), -(0.41 - i * 0.043) * Math.sin(a)])
    }
    return pts
  })
  const depth = 0.254
  const sliceY = hasPlatter ? 0.496 : 0.41
  const layers: [string, [number, number][]][] = [
    ['#39956a', [...arcs[0], ...[...arcs[1]].reverse()]],
    ['#e4f6b7', [...arcs[1], ...[...arcs[2]].reverse()]],
    ['#ff666e', arcs[2]],
  ]
  for (const [color, outline] of layers) {
    const band = m.mesh(root, panel(outline, depth), color, pos(0, sliceY, -depth / 2), scl(1, 1, 1))
    band.userData.ownedGeo = true
  }

  if (!isMini) {
    const seed = panel([[0, 0.038], [0.018, -0.009], [0.013, -0.024], [0, -0.029], [-0.013, -0.024], [-0.018, -0.009]], 0.012)
    const seedBaseY = hasPlatter ? 0.3 : 0.214
    for (const x of [-2, -1, 0, 1, 2])
      m.mesh(root, seed, '#563847', pos(x * 0.115, seedBaseY + x * x * 0.031, 0.126), scl(1, 1, 1)).rotation.z = x * 0.34
  }

  if (hasIce) {
    const ice = group(root, ox, oy, oz)
    ice.scale.setScalar(s)
    const frost = glass('#a3f5ff', 0.64)
    for (const k of [-1, 1]) {
      m.box(ice, frost, [k * 0.27, 0.17, 0.132], [0.15, 0.15, 0.15], 0.032).rotation.set(0.12, k * 0.45, k * 0.16)
      m.box(ice, '#f5fff8', [k * 0.262, 0.201, 0.216], [0.042, 0.012, 0.009]).rotation.z = 0.48
    }
    trim(ice)
  }
}

export function buildWatermelonPlatter(m: Models, root: Group) {
  buildWatermelonSlice(m, root, { detail: 'full' })
}
