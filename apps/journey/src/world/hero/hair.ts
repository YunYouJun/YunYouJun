import type { Group } from 'three'
import type { Models } from '../models'
import { CatmullRomCurve3, Color, MathUtils, Vector3 } from 'three'
import { group } from '../models'
import { paint } from './ink'
import { sheet, surface } from './shape'

const { sin, cos, PI } = Math
const { smoothstep } = MathUtils
type Point = [number, number, number]

// Lock guides are measured in millimetres from the head pivot. Each curved
// section has a broad lit face and a darker underside, tapering to a point.
export function hair(m: Models, head: Group) {
  const crop = group(head)
  crop.rotation.x = -0.081
  const night = new Color('#141927')
  const base = new Color('#222438')
  const high = new Color('#32374f')
  const glint = new Color('#899ccb')
  const crownRows = m.mobile ? 14 : 26
  const crownSides = m.mobile ? 32 : 64
  const crown = surface(crownRows, crownSides, (i, a, p, tint) => {
    const angle = Math.abs(a)
    const hem = 1.33 + 0.39 * smoothstep(angle, 0.51, 1.35) + 0.78 * smoothstep(angle, 1.48, 2.59)
    const phi = (1 - i / crownRows) * hem
    p.set(0.397 * sin(phi) * sin(a), 0.045 + 0.375 * cos(phi), -0.017 + 0.393 * sin(phi) * cos(a))
    tint.copy(night).lerp(base, smoothstep(p.y, -0.154, 0.31))
  })
  m.mesh(crop, crown, '#fff', [0, 0, 0])

  const side = new Vector3()
  const out = new Vector3()
  function lock(path: Point[], span: number, thickness: number, sheen = 0) {
    const guide = new CatmullRomCurve3(path.map(pt => new Vector3(...pt)))
    const steps = m.mobile ? 10 : 24
    const lockSides = m.mobile ? 7 : 14
    const curve = Array.from({ length: steps + 1 }, (_, i) => {
      const t = i / steps
      const centre = guide.getPoint(t)
      const along = guide.getTangent(t)
      out.set(centre.x, centre.y - 44, centre.z + 18)
      side.crossVectors(along, out).normalize()
      out.crossVectors(side, along).normalize()
      const r = 0.003 + sin(PI * t ** 0.82) ** 0.8
      return { centre, lateral: side.clone().multiplyScalar(span * r), normal: out.clone().multiplyScalar(thickness * r) }
    })
    const strand = surface(steps, lockSides, (i, a, p, c) => {
      const { centre, lateral, normal } = curve[i]
      p.copy(centre).addScaledVector(lateral, sin(a)).addScaledVector(normal, cos(a)).multiplyScalar(0.001)
      const up = smoothstep(p.y, -0.03, 0.32)
      const rim = smoothstep(cos(a), -0.05, 0.43)
      const light = up * (0.51 + rim * 0.49) + 0.09 * cos(a + 0.6)
      c.copy(night).lerp(base, rim * 0.93).lerp(high, light * (0.59 + sheen * 0.28))
      const band = p.y + 0.092 * p.x + 0.015 * sin(8 * p.x + 6 * p.z)
      const shine = Math.abs(band - 0.205 - 0.009 * sin(a * 2.4))
      c.lerp(glint, sheen * 0.24 * rim * (1 - smoothstep(shine, 0.005, 0.035)))
    })
    m.mesh(crop, strand, '#fff', [0, 0, 0])

    // A narrow sky reflection follows the actual surface of selected locks.
    if (sheen > 0.5) {
      const row = curve.findIndex(frame => frame.centre.y < 188)
      if (row < 2 || row > steps - 2)
        return
      const glimmer = sheet(3, 6, (u, v, p, c) => {
        const t = row + (v - 0.5) * (sheen * 3.8)
        const i = Math.floor(t)
        const a = -0.27 + (2 * u - 1) * (0.006 + 0.09 * sin(PI * v))
        function point(j: number) {
          const frame = curve[j]
          return frame.centre.clone().addScaledVector(frame.lateral, sin(a)).addScaledVector(frame.normal, 1.014 * cos(a))
        }
        p.copy(point(i)).lerp(point(i + 1), t - i).multiplyScalar(0.001)
        c.copy(high).lerp(glint, 0.2 + 0.42 * sin(v * PI))
      })
      m.mesh(crop, glimmer, '#fff', [0, 0, 0])
    }
  }

  for (let i = 0; i < 13; i++) {
    // Stagger the tips at the nape, with a second short layer at the crown.
    const a = 1.33 + i * (2 * PI - 2.66) / 12
    const r = (d: number, y: number, shift: number): Point => [d * sin(a + shift), y, d * cos(a + shift) - 22]
    const fall = smoothstep(-cos(a), -0.22, 0.66)
    lock([r(83, 354, -0.7), r(296, 303, -0.38), r(389, 121, -0.13), r(390 - 52 * fall, -48 - 61 * fall, 0), r(341 - 100 * fall, -142 - 104 * fall + 28 * sin(i * 4), 0.083)], 91, 39, 0.15)
    if (i % 2 === 1)
      lock([r(72, 391, -1), r(204, 383, -0.58), r(386, 209, -0.11), r(453, 96 + 44 * sin(i), 0.14)], 76, 36, 0.48)
  }
  for (const k of [-1, 1]) {
    lock([[k * 166, 269, 123], [k * 344, 157, 144], [k * 365, 16, 152], [k * 316, -151, 176]], 75, 39, 0.17)
    lock([[k * 12, 372, 21], [k * 211, 361, 74], [k * 373, 202, 107], [k * 406, 38, 116], [k * 367, -81, 134]], 101, 45, 0.37)
    lock([[k * 135, 385, -22], [k * 289, 331, 59], [k * 362, 226, 57], [k * 478, 152, 46]], 68, 32, 0.84)
    lock([[k * 255, 203, 161], [k * 345, 139, 154], [k * 359, -12, 165], [k * 382, -74, 155]], 45, 34)
  }

  // The part is off centre. Long locks sweep across the left eyebrow,
  // while a shorter counter-sweep keeps the right eye open in profile.
  lock([[-40, 320, 125], [-203, 251, 235], [-314, 112, 231], [-337, -105, 186]], 99, 56, 0.33)
  lock([[36, 404, 56], [-129, 356, 221], [-263, 205, 275], [-308, 64, 264], [-400, -11, 184]], 95, 54, 0.47)
  lock([[92, 373, 109], [-37, 308, 311], [-166, 164, 356], [-300, -58, 271]], 115, 51, 0.72)
  lock([[74, 389, 110], [8, 298, 315], [-56, 134, 402], [-177, 19, 359], [-242, 6, 326]], 61, 41, 0.55)
  lock([[112, 366, 132], [67, 273, 347], [20, 128, 393], [-47, 26, 395], [-102, -10, 370]], 79, 40, 0.64)
  lock([[109, 373, 38], [250, 315, 158], [318, 169, 228], [364, 22, 187], [324, -93, 215]], 94, 48, 0.57)
  lock([[81, 377, 125], [167, 307, 297], [225, 155, 332], [303, -24, 266]], 97, 48, 0.84)
  lock([[119, 391, 103], [137, 283, 324], [112, 124, 389], [147, 36, 369]], 72, 38, 0.4)
  lock([[88, 372, 142], [110, 303, 301], [47, 176, 409], [27, 73, 419], [56, -24, 385]], 49, 38, 0.51)
  lock([[87, 399, 116], [-66, 397, 234], [-225, 309, 284], [-324, 183, 268], [-413, 76, 182]], 82, 39, 0.35)
  lock([[52, 401, 130], [-103, 421, 116], [-226, 390, 167], [-341, 304, 167]], 76, 39, 0.64)
  lock([[131, 372, 81], [230, 390, 135], [318, 328, 154], [424, 231, 126]], 77, 38, 0.29)
  lock([[64, 376, 47], [66, 438, 72], [2, 485, 89], [-123, 469, 66]], 41, 22)
  lock([[72, 377, 71], [119, 432, 21], [198, 448, -12]], 36, 18)
  lock([[18, 378, 144], [-103, 339, 299], [-197, 191, 353], [-299, 64, 320]], 26, 27, 0.33)
  lock([[92, 411, 60], [-36, 376, 277], [-98, 250, 397], [-163, 142, 393], [-273, 79, 343]], 37, 23, 0.21)
  lock([[164, 359, 203], [189, 255, 354], [244, 172, 338], [304, 136, 308]], 23, 19, 0.23)
  lock([[32, 366, 185], [-74, 274, 362], [-129, 105, 401], [-201, 8, 358]], 24, 16, 0.39)
  lock([[103, 359, 212], [95, 239, 370], [14, 111, 423], [31, -49, 389]], 26, 17, 0.33)
  paint(m, crop, { line: 0.0046, ink: '#10172c', light: 0 })
}
