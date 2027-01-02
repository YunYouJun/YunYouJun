export const start = -109.5
export const seaEdge = start - 3.4
export const birthIsland = { left: start - 20.5, right: start - 13.8, y: 0 } as const
export const seaLimit = birthIsland.right + 0.35
export const seaLevel = -1.15
export const seaStart = birthIsland.left - 1
export const gradHollow = { left: -80.75, right: -79.70, y: 0.24 } as const

export const stations = {
  exam: -105,
  decision: -101,
  hamster: -97,
  plane: -93,
  elementPr: -91.25,
  launch: -89,
  joystick: -85.75,
  theme: -83,
  graduate: -80.5,
  cooling: -77.7,
  fan: -75,
  landing: -70.75,
  mirai: -66.6,
  advStart: -62.5,
  adv: -58.8,
  element: -56.6,
  notification: -53.4,
  travel: -49.65,
  forest: -44.6,
  badge: -41.35,
  bridgeStart: -39.65,
  bridgeEnd: -35.35,
  starters: -35,
  dark: -29.9,
  toggle: -26.85,
  blog: -23.85,
  page: -20.63,
  book: -18.9,
  cookStart: -16.1,
  cook: -10.15,
  thesis: -7.1,
  manor: -4.7,
  kitchen: -3,
  yun: -0.8,
  reading: 4.35,
  diary: 6.15,
  games: 10.65,
  torch: 12.8,
  couplets: 15.8,
  wechat: 18.6,
  envelope: 21.15,
  maintain: 25.5,
  hospital: 28.8,
  scooter: 31.5,
  template: 34.3,
  release: 36.2,
  fridge: 38.1,
  yearbook: 40.8,
  threshold: 44.8,
}

export const platforms = [
  [birthIsland.left, birthIsland.right, birthIsland.y],
  [seaEdge, stations.launch, 0],
  [stations.launch, gradHollow.left, 0.88],
  [gradHollow.left, gradHollow.right, gradHollow.y],
  [gradHollow.right, stations.cooling, 0.88],
  [stations.cooling, stations.fan + 1, 0.38],
  [stations.landing, stations.notification, 0.24],
  [stations.notification, stations.travel, 0.93],
  [stations.travel, stations.badge, 0.24],
  [stations.badge, stations.bridgeStart, 0.87],
  [stations.bridgeEnd, stations.starters, 0.87],
  [stations.starters, stations.toggle, 0.24],
  [stations.toggle, stations.blog, 0.88],
  [stations.blog, stations.page, 0.24],
  [stations.page, stations.book + 1.51, 0.91],
  [stations.book + 1.51, stations.cookStart + 0.36, 0.53],
  [stations.cookStart + 0.36, stations.diary, 0.24],
  [stations.diary, stations.games - 0.95, 0.81],
  [stations.games - 0.95, stations.torch, 0.24],
  [stations.torch, stations.couplets - 0.3, 1.12],
  [stations.couplets - 0.3, stations.envelope, 0.24],
  [stations.envelope, stations.maintain, 0.99],
  [stations.maintain, stations.hospital, 0.65],
  [stations.hospital, stations.scooter, -0.32],
  [stations.scooter, 40.0, 0.36],
  [40.0, 46, 0],
] as const

export const stars = [
  { id: 'arctic', x: stations.joystick, y: 1.8 },
  { id: 'pullShark', x: (stations.bridgeStart + stations.bridgeEnd) / 2, y: 1.85 },
  { id: 'starstruck', x: stations.envelope + 2.65, y: 2.08 },
] as const

export type AchievementId = typeof stars[number]['id']

// Share the prop centres between the stage, contact shadows and touch zones.
export const propsX = {
  doraemon: start - 19.55,
  birth1997: start - 17.2,
  seaBottle: start - 8.8,
  erhu: -106.10,
  csPc: -102.75,
  fantasyStar: -101.60,
  clash: -100.82,
  adobeDuo: -98.45,
  overwatch: -97.45,
  phpVue: -96.55,
  hamster: stations.hamster + 1.75,
  tatami: -93.45,
  elementPr: stations.elementPr,
  foxtail: -90.15,
  yunlefun: -87.95,
  electricFan: stations.cooling + 2.35,
  fishing: stations.landing + 0.42,
  ac: stations.landing + 1.55,
  sponsors: -65.95,
  augma: -56.80,
  nnrm: -55.30,
  home01: -28.55,
  webResume: -49.15,
  rhinoBird: -43.55,
  offerChoice: -34.35,
  home02: -22.0,
  newspaper: -7.65,
  diyPc: -0.22,
  littleCloud: stations.yun + 1.55,
  pixi: 4.35,
  home03: 6.85,
  spine: 10.18,
  firstFlight: 11.18,
  galacean: 12.16,
  saier: 13.40,
  couplets: stations.couplets + 1.65,
  openArtFork: 18.88,
  wechatLogo: 20.22,
  gzCockroach: 21.88,
  wxCheckout: 22.65,
  wxAward1: 23.62,
  home04: 24.41,
  wxAward2: 25.20,
  wxIcons: 26.05,
  wxMockery: 28.70,
  hospital: stations.hospital + 1.55,
  wxXiaowei: 31.85,
  wxAward3: 32.42,
  scooter: stations.scooter + 1.5,
  aiCodexClaude: 34.35,
  puppy: 35.65,
  aiGemini: 38.22,
  akui: 40.5,
  yunTodo: 41.55,
  yunPad: 42.65,
  bbq: 43.75,
} as const

export const storyStops = {
  fan: stations.cooling + 0.9,
  couplets: stations.couplets + 0.65,
  hospital: stations.hospital,
  scooter: stations.scooter + 1.0,
} as const

export const fieldStart = 49.6
export const viewDirection = Math.PI / 2
export const trailFacing = Math.PI / 2 - 0.46

// Keep house first: camera, cottage collisions and tests rely on index 0.
export const landmarkSpots = [
  { id: 'house', x: 69, z: 12, radius: 2.7 },
  { id: 'mill', x: 88, z: -23, radius: 1.55 },
  { id: 'peach', x: 70, z: 18.5, radius: 0.65 },
] as const

// World metres along the rotated cottage axes, independent of discovery range.
export const cottageBounds = {
  yaw: -1.23,
  scale: 0.83,
  halfWidth: 2.65,
  halfDepth: 2.15,
} as const

const houseCos = Math.cos(cottageBounds.yaw)
const houseSin = Math.sin(cottageBounds.yaw)

export function cottageLocal(x: number, z: number) {
  const dx = x - landmarkSpots[0].x
  const dz = z - landmarkSpots[0].z
  return { x: dx * houseCos - dz * houseSin, z: dx * houseSin + dz * houseCos }
}

export function clamp(n: number, min = 0, max = 1) {
  return Math.max(min, Math.min(max, n))
}

export function smooth(n: number) {
  const t = clamp(n)
  return t * t * (3 - 2 * t)
}

export function floorAt(x: number, bridge: number, riverFrozen = false) {
  if (riverFrozen && x >= stations.fan + 1 && x < stations.landing) {
    const t = (x - (stations.fan + 1)) / (stations.landing - (stations.fan + 1))
    return 0.38 + (0.24 - 0.38) * smooth(t)
  }
  if (x >= stations.bridgeStart && x < stations.bridgeEnd) {
    const t = (x - stations.bridgeStart) / (stations.bridgeEnd - stations.bridgeStart)
    return t <= bridge && bridge > 0 ? 0.87 + 0.24 * Math.sin(t * Math.PI) : -Infinity
  }
  return platforms.find(([left, right]) => x >= left && x < right)?.[2] ?? -Infinity
}

function rise(dx: number, dz: number) {
  return Math.exp(-dx * dx - dz * dz)
}

// The first few metres are flush with the end of the platform. The same
// height function is used for the triangulated meadow and the player's feet.
export function hill(x: number, z: number) {
  const d = x - fieldStart
  const rolling = 0.65 * Math.sin(d * 0.21 + z * 0.06)
    + 0.5 * Math.cos(z * 0.3 - 0.6)
    + 0.27 * Math.sin(d * 0.28 + z * 0.21)
  const slope = Math.min(3.4, Math.abs(z * 0.13)) - d * 0.097 - 4.6 * smooth((d - 33) / 33)
  const wings = smooth((Math.abs(z) - 1.2) / 7.6) * (1 - smooth((x - 51) / 16))
  const base = (rolling + slope) * smooth((x - 51) / 13) - 2.69 * wings
  if (x <= 51)
    return base

  // A long diagonal divide behind the swing, with a shorter spur out to sea.
  const ridge = 3.35 * rise((x - 89) / 15, (z + 23 + (x - 88) * 0.28) / 9.5)
  const bluff = 1.95 * rise((x - 77) / 7, (z + 9) / 5.6)
  const dell = 1.15 * rise((x - 66) / 10, (z - 19) / 5)
  const shoulder = 1.18 * rise((x - 64) / 7, (z + 16) / 6)
    + 1.35 * rise((x - 66) / 8, (z - 25) / 6)
  return base + (ridge + bluff + shoulder - dell) * smooth((x - 51) / 10)
}

export function ground(x: number, z: number) {
  if (x < 62)
    return hill(x, z)
  const home = landmarkSpots[0]
  const edge = Math.hypot(x - home.x, z - home.z)
  if (edge > 7)
    return hill(x, z)
  const flat = hill(home.x, home.z)
  return flat + (hill(x, z) - flat) * smooth((edge - 4) / 3)
}

export function meadowSurfaceAt(x: number, z: number) {
  const bank = smooth((46 - x) / 4)
  const bankY = -2.74 - Math.abs(z) * 0.045 + Math.sin(x * 0.42 - z * 0.32) * 0.34
  return ground(x, z) * (1 - bank) + bankY * bank - 0.019
}

export type WorldlineEdgeId = 'pilot' | 'choice' | 'future'

export const meadowBounds = {
  west: 46.1,
  east: 105,
  north: -39,
  south: 39,
  corridorHalfZ: 2.25,
  corridorBlendZ: 1.5,
  softBand: 4.2,
  westSlope: 0.18,
  westShoulder: 4.5,
} as const

export function meadowWestWall(z: number) {
  const s = Math.abs(z) - meadowBounds.corridorHalfZ
  if (s <= 0)
    return meadowBounds.west
  return meadowBounds.west + meadowBounds.westSlope * s * smooth(s / meadowBounds.westShoulder)
}

export function meadowWestWallSlope(z: number) {
  const s = Math.abs(z) - meadowBounds.corridorHalfZ
  if (s <= 0)
    return 0
  const w = meadowBounds.westShoulder
  const u = clamp(s / w)
  const du = s < w ? 6 * u * (1 - u) / w : 0
  return Math.sign(z) * meadowBounds.westSlope * (smooth(u) + s * du)
}

export interface WorldlineBranch {
  id: Exclude<WorldlineEdgeId, 'future'>
  tier: 1 | 2 | 3
  primary: boolean
  width: number
  liftEnd: number
  delay: number
  points: readonly (readonly [number, number])[]
}

export const worldlineBranches: readonly WorldlineBranch[] = [
  // North flank (pilot): 1 trunk + 3 forks + 4 extending sky tendrils.
  {
    id: 'pilot',
    tier: 1,
    primary: true,
    width: 0.92,
    liftEnd: 3.4,
    delay: 0.0,
    points: [[46.4, -2.6], [42.6, -7.2], [35.5, -13.8], [24.5, -20.8], [10.0, -27.2], [-8.0, -32.4], [-28.0, -36.5]],
  },
  {
    id: 'pilot',
    tier: 2,
    primary: false,
    width: 0.56,
    liftEnd: 4.6,
    delay: 0.16,
    points: [[35.5, -13.8], [29.5, -22.2], [20.5, -30.4], [8.0, -37.2], [-8.0, -42.0]],
  },
  {
    id: 'pilot',
    tier: 2,
    primary: false,
    width: 0.56,
    liftEnd: 4.2,
    delay: 0.22,
    points: [[24.5, -20.8], [15.5, -15.2], [3.5, -12.8], [-11.5, -15.6], [-26.0, -20.5]],
  },
  {
    id: 'pilot',
    tier: 2,
    primary: false,
    width: 0.56,
    liftEnd: 3.9,
    delay: 0.28,
    points: [[32.0, -3.4], [23.0, -8.8], [11.5, -16.8], [-3.5, -23.4], [-21.0, -28.0]],
  },
  {
    id: 'pilot',
    tier: 3,
    primary: false,
    width: 0.34,
    liftEnd: 6.4,
    delay: 0.38,
    points: [[29.5, -22.2], [22.0, -25.8], [11.0, -33.2], [-4.0, -40.5]],
  },
  {
    id: 'pilot',
    tier: 3,
    primary: false,
    width: 0.34,
    liftEnd: 5.9,
    delay: 0.44,
    points: [[15.5, -15.2], [8.0, -20.5], [-4.5, -26.5], [-19.0, -31.8]],
  },
  {
    id: 'pilot',
    tier: 3,
    primary: false,
    width: 0.34,
    liftEnd: 5.4,
    delay: 0.5,
    points: [[42.6, -7.2], [38.2, -15.4], [31.5, -24.8], [22.5, -33.5]],
  },
  {
    id: 'pilot',
    tier: 3,
    primary: false,
    width: 0.34,
    liftEnd: 7.4,
    delay: 0.56,
    points: [[10.0, -27.2], [1.5, -34.0], [-11.0, -40.2], [-26.0, -44.5]],
  },
  // South flank (choice): organic mirror of the 3-tier sky tree.
  {
    id: 'choice',
    tier: 1,
    primary: true,
    width: 0.92,
    liftEnd: 3.4,
    delay: 0.0,
    points: [[46.4, 2.6], [42.4, 7.5], [35.0, 14.2], [23.8, 21.2], [9.0, 27.6], [-9.0, 32.8], [-28.5, 36.8]],
  },
  {
    id: 'choice',
    tier: 2,
    primary: false,
    width: 0.56,
    liftEnd: 4.8,
    delay: 0.16,
    points: [[35.0, 14.2], [29.0, 22.8], [19.8, 31.0], [7.2, 37.6], [-9.0, 42.4]],
  },
  {
    id: 'choice',
    tier: 2,
    primary: false,
    width: 0.56,
    liftEnd: 4.3,
    delay: 0.22,
    points: [[23.8, 21.2], [14.8, 15.6], [2.8, 13.0], [-12.2, 16.0], [-26.5, 21.0]],
  },
  {
    id: 'choice',
    tier: 2,
    primary: false,
    width: 0.56,
    liftEnd: 4.0,
    delay: 0.28,
    points: [[30.5, 3.4], [21.5, 9.2], [10.0, 17.4], [-5.0, 24.0], [-22.0, 28.6]],
  },
  {
    id: 'choice',
    tier: 3,
    primary: false,
    width: 0.34,
    liftEnd: 6.5,
    delay: 0.38,
    points: [[29.0, 22.8], [21.2, 26.4], [10.2, 33.8], [-5.0, 41.0]],
  },
  {
    id: 'choice',
    tier: 3,
    primary: false,
    width: 0.34,
    liftEnd: 6.0,
    delay: 0.44,
    points: [[14.8, 15.6], [7.2, 21.0], [-5.2, 27.0], [-20.0, 32.2]],
  },
  {
    id: 'choice',
    tier: 3,
    primary: false,
    width: 0.34,
    liftEnd: 5.5,
    delay: 0.5,
    points: [[42.4, 7.5], [37.8, 15.8], [30.8, 25.4], [21.8, 34.0]],
  },
  {
    id: 'choice',
    tier: 3,
    primary: false,
    width: 0.34,
    liftEnd: 7.5,
    delay: 0.56,
    points: [[9.0, 27.6], [0.5, 34.4], [-12.0, 40.6], [-26.8, 44.8]],
  },
] as const

export const worldlineEmblems = [
  { id: 'pilot', x: 40.5, z: -10.2 },
  { id: 'choice', x: 40.2, z: 10.6 },
] as const

export const worldlineNodes: readonly (readonly [number, number, Exclude<WorldlineEdgeId, 'future'>])[] = [
  [46.4, -2.95, 'pilot'],
  [35.5, -13.8, 'pilot'],
  [24.5, -20.8, 'pilot'],
  [29.5, -22.2, 'pilot'],
  [46.4, 2.95, 'choice'],
  [35.0, 14.2, 'choice'],
  [23.8, 21.2, 'choice'],
  [29.0, 22.8, 'choice'],
] as const

export const divergenceMeterSpot = {
  id: 'divergenceMeter',
  x: 51.2,
  z: -3.8,
  radius: 2.4,
} as const

export const meadowTodoSpot = {
  id: 'meadowTodo',
  x: 52.8,
  z: 3.9,
  radius: 2.4,
} as const

export const divergenceReadings = [
  '1.048596',
  '0.571024',
  '1.130205',
  '1.199708',
  '1.202612',
] as const

// 05 my-home real 2-bedroom apartment geometry (1060 x 723 cm, centered at origin).
export const homeSpawn = { x: -2.15, z: -2.45, facing: 0 } as const
export const homeBounds = { minX: -5.22, maxX: 5.18, minZ: -3.55, maxZ: 3.42 } as const

export const homeInteractSpots = [
  { id: 'exitHome', x: -2.48, z: -3.22, radius: 1.05 },
  { id: 'homeWatermelon', x: -1.24, z: 0.525, radius: 1.2 },
  { id: 'homeSignature', x: -0.88, z: -2.75, radius: 1.25 },
] as const

export type HomeInteractId = typeof homeInteractSpots[number]['id']

export const homeWallSegments: readonly (readonly [number, number, number, number])[] = [
  // Outer perimeter walls.
  [-5.30, 2.035, -5.30, -2.195],
  [-5.30, -2.195, -2.98, -2.195],
  [-2.98, -2.195, -2.98, -3.615],
  [-2.98, -3.615, 4.50, -3.615],
  [4.50, -3.615, 4.50, -2.325],
  [4.50, -2.325, 5.25, -2.325],
  [5.25, -2.325, 5.25, -1.095],
  [5.25, -1.095, 4.50, -1.095],
  [4.50, -1.095, 4.50, 2.035],
  [-5.30, 2.035, -1.75, 2.035],
  [1.10, 2.035, 2.57, 2.035],
  [2.57, 2.035, 2.57, 2.755],
  [2.57, 2.755, 3.99, 2.755],
  [3.99, 2.755, 3.99, 2.035],
  [3.99, 2.035, 4.50, 2.035],
  // Balcony rail (curved south-east corner approximated by 4 chords).
  [-3.50, 2.035, -3.50, 3.495],
  [-3.50, 3.495, 0.46, 3.495],
  [0.46, 3.495, 0.743, 3.439],
  [0.743, 3.439, 0.983, 3.278],
  [0.983, 3.278, 1.144, 3.038],
  [1.144, 3.038, 1.20, 2.755],
  [1.20, 2.755, 1.20, 2.035],
  // Interior partitions (split cleanly around open doorways).
  [-3.68, -2.195, -3.68, -1.36],
  [-3.68, -0.46, -3.68, -0.365],
  [-5.30, -0.365, -3.65, -0.365],
  [-2.98, -0.365, -2.98, 2.035],
  [1.17, -3.615, 1.17, -1.96],
  [1.17, -1.06, 1.17, -0.88],
  [1.17, 0.02, 1.17, 2.035],
  [1.17, -0.985, 4.50, -0.985],
]

export function resolveHomeWalls(x: number, z: number, radius = 0.34) {
  let px = clamp(x, homeBounds.minX + radius, homeBounds.maxX - radius)
  let pz = clamp(z, homeBounds.minZ + radius, homeBounds.maxZ - radius)
  const minDist = radius + 0.05
  for (let pass = 0; pass < 3; pass++) {
    for (const [ax, az, bx, bz] of homeWallSegments) {
      const abx = bx - ax
      const abz = bz - az
      const lenSq = abx * abx + abz * abz
      const t = lenSq > 1e-8 ? clamp(((px - ax) * abx + (pz - az) * abz) / lenSq) : 0
      const cx = ax + abx * t
      const cz = az + abz * t
      const dx = px - cx
      const dz = pz - cz
      const dist = Math.hypot(dx, dz)
      if (dist < minDist) {
        if (dist > 1e-6) {
          const push = minDist - dist
          px += (dx / dist) * push
          pz += (dz / dist) * push
        }
        else if (Math.abs(abx) >= Math.abs(abz)) {
          pz += minDist
        }
        else {
          px += minDist
        }
      }
    }
    px = clamp(px, homeBounds.minX + radius, homeBounds.maxX - radius)
    pz = clamp(pz, homeBounds.minZ + radius, homeBounds.maxZ - radius)
  }
  return { x: px, z: pz }
}
