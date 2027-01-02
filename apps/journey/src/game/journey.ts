import type { HairpinChoice } from './hairpins'
import type { AchievementId, CoupletEntry, EasterEgg, HomeInteractId, InteractableId, VitalMoment, WorldlineEdgeId } from './level'
import { pinAt } from './hairpins'
import { aiCouplets, birthIsland, clamp, cottageBounds, cottageLocal, divergenceMeterCopy, divergenceMeterSpot, divergenceReadings, easterEggs, fieldStart, floorAt, githubAchievements, gradHollow, ground, homeInteractCopy, homeInteractSpots, homeSpawn, hospitalLines, interactables, jumps, landmarks, meadowBounds, meadowTodoCopy, meadowTodoSpot, meadowWestWall, meadowWestWallSlope, memories, propsX, resolveHomeWalls, seaEdge, seaLevel, seaLimit, smooth, stars, start, stations, trailFacing, viewDirection, vitalDuration, vitalsEvents } from './level'

export type Phase = 'trail' | 'turn' | 'meadow' | 'home'
export type Effect = 'jump' | 'land' | 'star' | 'wind' | 'grow' | 'letter' | 'turn' | 'turnBack' | 'return' | 'discover' | 'divergence' | 'change' | 'poke' | 'check' | 'splash' | 'zip' | 'page' | 'tick' | 'mount' | 'dismount' | 'coin' | 'erhu' | 'door' | 'doorOut' | 'pin' | 'blocked' | 'travel'
export type Form = 'traveller' | 'xiaoyun' | 'cloud'
export type ActiveInteractId = InteractableId | 'enterHome' | HomeInteractId | 'divergenceMeter' | 'meadowTodo'
export interface ActiveInteractable {
  id: ActiveInteractId
  x: number
  radius: number
  label: string
}
export interface Movement {
  right: number
  forward: number
  orbit: number
}
export interface ParkedScooter {
  phase: 'trail' | 'meadow'
  x: number
  y: number
  z: number
  facing: number
}

const step = 1 / 120
const turnDuration = 5.2
const gravity = 25
const jumpSpeed = 9.2
const speed = 3.55
const rideTrailSpeed = 5.8
const rideMeadowSpeed = 8.8
const walkMeadowSpeed = 5.65

function approach(value: number, target: number, change: number) {
  return value + clamp(target - value, -change, change)
}

function westWallNormal(z: number) {
  const slope = meadowWestWallSlope(z)
  const invLen = 1 / Math.hypot(1, slope)
  return { x: invLen, z: -slope * invLen }
}

function pickBankSign(prevVel: number, pos: number, minEdge: number, maxEdge: number, center: number) {
  if (pos <= minEdge + 2.5)
    return 1
  if (pos >= maxEdge - 2.5)
    return -1
  if (Math.abs(prevVel) > 0.05)
    return Math.sign(prevVel)
  return pos >= center ? -1 : 1
}

/** World coordinates are in metres. No Vue or Three objects enter the simulation. */
export interface ActiveEgg extends EasterEgg {
  couplet?: CoupletEntry
}

const coupletEggs: readonly ActiveEgg[] = aiCouplets.map((entry, index) => ({
  title: `${entry.project} · ${entry.banner}（${index + 1}/${aiCouplets.length}）`,
  text: `${entry.upper} · ${entry.lower}`,
  couplet: entry,
}))

export class Journey {
  phase: Phase = 'trail'
  time = 0
  x = start
  y = 0
  z = 0
  vx = 0
  vy = 0
  vz = 0
  grounded = true
  facing = trailFacing
  stride = 0
  run = 0
  yaw = viewDirection
  pitch = 0.046
  orbited = false
  turn = 0
  meadowTime = 0
  bridge = 0
  posted = false
  form: Form = 'traveller'
  pinChoice: HairpinChoice = 'cloud'
  choice: 'sky' | 'path' | null = null
  stayed = false
  riding = false
  parked: ParkedScooter = {
    phase: 'trail',
    x: propsX.scooter,
    y: floorAt(propsX.scooter, 0),
    z: -0.52,
    facing: trailFacing,
  }

  scooterDist = 0
  steer = 0
  rideBounce = 0
  coupletIndex = 0
  fanSpeed = 0
  fanActive = false
  fanHint = 0
  acTemp = 26
  riverFrozen = false
  iceProgress = 0
  nightMode = false
  nightAutoDone = false
  prizeTriggered = false
  rhinoPrizeTriggered = false
  prizeAmount = 3000
  prizeLabel = '稿费到账 · 《仓生》第一笔小说奖金'
  prizeTimer = 0
  prizeSeq = 0
  cloudObtained = false
  gradCapUnlocked = false
  wearingGradCap = false
  puppyAdopted = false
  puppyFollowing = false
  leftmost = start
  furthest = start
  colorPulse = 0
  collected = stars.map(() => false)
  found = new Set<string>()
  pokes = new Map<ActiveInteractId, number>()
  eggId: InteractableId | AchievementId | 'homeEnter' | 'homeWatermelon' | 'homeSignature' | 'divergenceMeter' | null = null
  eggTimer = 0
  eggDuration = 0
  eggPaused = false
  divergenceIndex = -1
  vital: VitalMoment | null = null
  vitalTimer = 0
  vitalSeen = new Set<string>()
  vitalHomeDone = false
  inSea = false
  climbing = false
  climbProgress = 0
  seaTimer = 0
  seaNotice = 0
  seaSplashAt = -10
  seaSplashX = seaEdge - 1
  seaFound = false
  birthSeen = false
  birthAnimAt = -10
  gradAttempts = 0
  gradBounceAt = -10
  recovering = 0
  boundaryEdge: WorldlineEdgeId | null = null
  boundaryIntensity = 0
  boundaryNotice: WorldlineEdgeId | null = null
  boundaryTimer = 0
  worldlinesSeen = new Set<WorldlineEdgeId>()
  refusedDecisionCount = 0
  everFrozeRiver = false
  everTransformedYun = false
  manualInteracted = false
  manualChoice: 'sky' | 'path' | null = null
  manualHospitalOpened = false
  manualPuppyAdopted = false
  everBacktracked = false
  homeWelcomeSeen = false
  wishSeq = 0
  wishTimer = 0
  wishDuration = 6.2
  wishText = ''
  wishesLaunched = 0
  wishOrigin: { x: number, y: number, z: number, phase: Phase } = {
    x: propsX.yunTodo,
    y: 1.2,
    z: -0.6,
    phase: 'trail',
  }

  private climbStartX = seaEdge - 0.7
  private climbStartY = seaLevel
  private climbTarget: 'east' | 'west' = 'east'
  private lastVitalChapter = -1
  private gradRecoil = 0
  private boundaryCooldown = new Map<WorldlineEdgeId, number>()
  private boundaryLatched: WorldlineEdgeId | null = null
  private accumulated = 0
  private jumpBuffer = 0
  private grace = 0
  private crossing: number | undefined
  private checkpoint = start
  private gust = 0
  private turnStart = 0
  private entrance: { x: number, z: number, facing: number } | undefined
  private meadowReturn: { x: number, z: number, facing: number, yaw: number, pitch: number } | undefined
  private revisiting = false

  constructor(private effect: (event: Effect) => void = () => {}) {}

  get atEdge() {
    return this.phase === 'trail' && this.x >= stations.threshold - 0.4 && this.grounded
  }

  get onBirthIsland() {
    return this.phase === 'trail' && !this.inSea && !this.climbing && this.x <= birthIsland.right + 0.1
  }

  get nearTrail() {
    return this.phase === 'meadow' && this.grounded && Math.hypot(this.x - fieldStart, this.z) <= 9
  }

  get windborne() {
    return this.gust !== 0
  }

  get returning() {
    return !!this.entrance
  }

  get unlocked() {
    return this.furthest >= stations.yun
  }

  get scooterUnlocked() {
    return this.furthest >= stations.scooter
  }

  get pin() {
    return this.pinChoice === 'auto' ? pinAt(this.x) : this.pinChoice
  }

  get nextJump() {
    return jumps.find(jump => this.x >= jump.from && this.x < jump.x)
  }

  get prompt() {
    if (this.phase !== 'trail' || !this.grounded)
      return
    if (!this.choice && this.x >= stations.advStart && this.x < stations.adv)
      return { x: stations.adv, action: '选择天空' }
    const next = this.nextJump
    if (next && next.x === gradHollow.right && this.gradAttempts > 0)
      return { ...next, action: '再来一次' }
    return next
  }

  get interactable(): ActiveInteractable | undefined {
    if (this.phase === 'meadow') {
      if (this.landmark?.id === 'house')
        return { id: 'enterHome', x: this.x, radius: 4, label: homeInteractCopy.enterHome.label }
      if (Math.hypot(divergenceMeterSpot.x - this.x, divergenceMeterSpot.z - this.z) <= divergenceMeterSpot.radius)
        return { id: 'divergenceMeter', x: divergenceMeterSpot.x, radius: divergenceMeterSpot.radius, label: divergenceMeterCopy.label }
      if (Math.hypot(meadowTodoSpot.x - this.x, meadowTodoSpot.z - this.z) <= meadowTodoSpot.radius)
        return { id: 'meadowTodo', x: meadowTodoSpot.x, radius: meadowTodoSpot.radius, label: meadowTodoCopy.label }
      return undefined
    }
    if (this.phase === 'home') {
      let nearest: typeof homeInteractSpots[number] | undefined
      let best = Infinity
      for (const spot of homeInteractSpots) {
        const distance = Math.hypot(spot.x - this.x, spot.z - this.z)
        if (distance <= spot.radius && distance < best) {
          best = distance
          nearest = spot
        }
      }
      if (!nearest)
        return undefined
      return { id: nearest.id, x: nearest.x, radius: nearest.radius, label: homeInteractCopy[nearest.id].label }
    }
    if (this.phase !== 'trail' || this.atEdge)
      return
    let nearest: typeof interactables[number] | undefined
    let best = Infinity
    for (const item of interactables) {
      if (item.id === 'seaBottle' && !this.inSea)
        continue
      if (this.inSea && item.id !== 'seaBottle')
        continue
      if (item.id === 'scooter' && (this.riding || this.parked.phase !== 'trail'))
        continue
      if (item.id === 'littleCloud' && this.cloudObtained)
        continue
      const targetX = item.id === 'scooter' ? this.parked.x : item.x
      const distance = Math.abs(targetX - this.x)
      if (distance <= item.radius && distance < best) {
        best = distance
        nearest = item
      }
    }
    if (!nearest)
      return
    if (nearest.id === 'decision' && !this.stayed)
      return { ...nearest, label: '选「留下来」' }
    if (nearest.id === 'electricFan')
      return { ...nearest, label: this.fanActive ? `切换风速（${this.fanSpeed} 档）` : '打开小风扇（借风过谷）' }
    if (nearest.id === 'fan')
      return { ...nearest, label: this.riverFrozen ? '调回 26°C（融化冰面）' : '调低空调至 16°C（冻结河面）' }
    if (nearest.id === 'xiaoyun')
      return { ...nearest, label: this.form === 'xiaoyun' ? '变回云游君' : '变身小云' }
    if (nearest.id === 'darkMode')
      return { ...nearest, label: this.nightMode ? '切回白天' : '切到夜晚' }
    if (nearest.id === 'thesis')
      return { ...nearest, label: this.wearingGradCap ? '摘下硕士帽 · 解算骨骼臂' : '戴上硕士帽 · 解算骨骼臂' }
    if (nearest.id === 'town' && this.scooterUnlocked && this.riding)
      return { ...nearest, label: '吹吹海风（2026 回程）' }
    if (nearest.id === 'couplets' && this.pokes.has('couplets'))
      return { ...nearest, label: `换一副 AI 春联（${(this.coupletIndex % aiCouplets.length) + 1}/${aiCouplets.length}）` }
    if (nearest.id === 'puppy' && this.puppyAdopted)
      return { ...nearest, label: '摸摸普通小狗' }
    if (nearest.id === 'gzCockroach' && this.pokes.has('gzCockroach'))
      return { ...nearest, label: '再惊动一下广东大蟑螂' }
    return nearest
  }

  get chapter() {
    return memories.findLastIndex(memory => this.x >= memory.x)
  }

  get landmark() {
    if (this.phase !== 'meadow')
      return
    return landmarks.find(item => Math.hypot(item.x - this.x, item.z - this.z) < item.radius + 2.1)
  }

  get divergenceValue() {
    return divergenceReadings[this.divergenceIndex >= 0 ? this.divergenceIndex : 0]
  }

  get egg(): ActiveEgg | undefined {
    if (!this.eggId)
      return undefined
    if (this.eggId === 'divergenceMeter') {
      const entry = divergenceMeterCopy.entries[Math.max(0, this.divergenceIndex)]
      return { title: entry.title, text: entry.text }
    }
    if (this.eggId === 'couplets')
      return coupletEggs[this.coupletIndex % coupletEggs.length]
    if (this.eggId === 'arctic' || this.eggId === 'pullShark' || this.eggId === 'starstruck')
      return githubAchievements[this.eggId]
    if (this.eggId === 'homeEnter')
      return homeInteractCopy.homeEnter
    if (this.eggId === 'homeWatermelon' || this.eggId === 'homeSignature') {
      const entry = homeInteractCopy[this.eggId]
      return { title: entry.title, text: entry.text }
    }
    if (this.eggId === 'hospital')
      return hospitalLines[this.form]
    return easterEggs[this.eggId]
  }

  get eggProgress() {
    return this.eggDuration > 0 ? clamp(this.eggTimer / this.eggDuration) : 0
  }

  private showEgg(id: NonNullable<Journey['eggId']>, duration: number) {
    this.eggId = id
    this.eggTimer = duration
    this.eggDuration = duration
  }

  dismissEgg() {
    this.eggId = null
    this.eggTimer = 0
    this.eggDuration = 0
    this.eggPaused = false
  }

  get floor() {
    if (this.phase === 'home')
      return 0
    return this.phase === 'trail' ? floorAt(this.x, this.bridge, this.riverFrozen) : ground(this.x, this.z)
  }

  restart() {
    Object.assign(this, new Journey(this.effect))
  }

  toEdge() {
    this.visit(stations.threshold)
  }

  toMeadow(ride = false) {
    const { choice, vitalHomeDone, vitalSeen } = this
    this.visit(stations.threshold)
    this.choice = choice
    this.vitalHomeDone = vitalHomeDone
    this.vitalSeen = new Set(vitalSeen)
    this.phase = 'meadow'
    this.turn = 1
    this.x = fieldStart
    this.z = 0
    this.y = ground(fieldStart, 0)
    this.vx = 0
    this.vz = 0
    this.vy = 0
    this.grounded = true
    this.yaw = viewDirection
    this.pitch = 0.046
    this.facing = viewDirection
    this.orbited = false
    this.meadowTime = 0
    this.colorPulse = 1
    if (ride)
      this.mount(true)
  }

  enterHome(silent = false): boolean {
    if (this.phase === 'home')
      return false
    this.meadowReturn = {
      x: this.phase === 'meadow' ? this.x : landmarks[0].x - 3.6,
      z: this.phase === 'meadow' ? this.z : landmarks[0].z,
      facing: this.facing,
      yaw: this.phase === 'meadow' ? this.yaw : viewDirection,
      pitch: this.phase === 'meadow' ? this.pitch : 0.046,
    }
    if (this.riding)
      this.dismount(true)
    this.phase = 'home'
    this.turn = 1
    this.x = homeSpawn.x
    this.z = homeSpawn.z
    this.y = 0
    this.vx = this.vy = this.vz = 0
    this.grounded = true
    this.facing = homeSpawn.facing
    this.yaw = 0.25
    this.pitch = 0.56
    this.orbited = false
    this.clearBoundaryTransient()
    this.dismissEgg()
    this.found.add('house')
    if (!silent && !this.homeWelcomeSeen) {
      this.homeWelcomeSeen = true
      this.showEgg('homeEnter', 4.8)
    }
    if (!this.vitalSeen.has('home')) {
      const homeVital = vitalsEvents.find(event => event.id === 'home')
      if (homeVital)
        this.triggerVital(homeVital)
    }
    this.colorPulse = 1
    if (!silent)
      this.effect('door')
    return true
  }

  exitHome(silent = false): boolean {
    if (this.phase !== 'home')
      return false
    const ret = this.meadowReturn ?? { x: landmarks[0].x - 3.6, z: landmarks[0].z, facing: viewDirection, yaw: viewDirection, pitch: 0.046 }
    this.phase = 'meadow'
    this.x = ret.x
    this.z = ret.z
    this.y = ground(ret.x, ret.z)
    this.facing = ret.facing
    this.yaw = ret.yaw
    this.pitch = clamp(ret.pitch, 0.005, 0.59)
    this.vx = this.vy = this.vz = 0
    this.grounded = true
    this.orbited = false
    this.dismissEgg()
    this.colorPulse = 1
    if (!silent)
      this.effect('doorOut')
    return true
  }

  // Shortcuts retain earned stars and discoveries without granting any.
  visit(x: number) {
    const { collected, found, worldlinesSeen, form, furthest, leftmost, pinChoice, seaFound, birthSeen, riding, parked, nightMode, nightAutoDone, gradCapUnlocked, wearingGradCap, prizeTriggered, rhinoPrizeTriggered, puppyAdopted, puppyFollowing, cloudObtained, acTemp, riverFrozen, refusedDecisionCount, everFrozeRiver, everTransformedYun, manualInteracted, manualChoice, manualHospitalOpened, manualPuppyAdopted, everBacktracked, homeWelcomeSeen, wishesLaunched, wishText } = this
    this.restart()
    this.collected = collected
    this.found = found
    this.worldlinesSeen = worldlinesSeen
    this.seaFound = seaFound
    this.birthSeen = birthSeen
    this.refusedDecisionCount = refusedDecisionCount
    this.everFrozeRiver = everFrozeRiver
    this.everTransformedYun = everTransformedYun
    this.manualInteracted = manualInteracted
    this.manualChoice = manualChoice
    this.manualHospitalOpened = manualHospitalOpened
    this.manualPuppyAdopted = manualPuppyAdopted
    this.everBacktracked = everBacktracked
    this.homeWelcomeSeen = homeWelcomeSeen
    this.wishesLaunched = wishesLaunched
    this.wishText = wishText
    this.x = x
    this.furthest = Math.max(x, furthest)
    this.leftmost = Math.min(x, leftmost)
    this.pinChoice = pinChoice
    this.stayed = x >= stations.hamster
    this.posted = x >= stations.envelope
    this.bridge = x >= stations.badge ? 1 : 0
    this.gradAttempts = x >= gradHollow.right ? 1 : 0
    if (x <= birthIsland.right) {
      this.seaFound = true
      this.birthSeen = true
      this.birthAnimAt = 0
    }
    this.prizeTriggered = prizeTriggered || x > stations.hamster + 1.8
    this.rhinoPrizeTriggered = rhinoPrizeTriggered || x > propsX.rhinoBird + 1.8
    this.gradCapUnlocked = gradCapUnlocked || this.furthest >= stations.thesis
    if (this.gradCapUnlocked)
      this.wearingGradCap = wearingGradCap
    this.puppyAdopted = puppyAdopted
    this.puppyFollowing = puppyAdopted && puppyFollowing
    this.cloudObtained = cloudObtained
    this.acTemp = acTemp
    this.riverFrozen = riverFrozen
    this.iceProgress = Number(riverFrozen)
    if (x >= stations.landing) {
      this.fanActive = true
      this.fanSpeed = Math.max(1, this.fanSpeed)
    }
    this.nightMode = nightMode
    this.nightAutoDone = nightAutoDone || x >= stations.toggle
    if (form === 'cloud' && cloudObtained)
      this.form = 'cloud'
    else if (this.unlocked && form === 'xiaoyun')
      this.form = 'xiaoyun'
    if (this.scooterUnlocked)
      this.riding = riding
    if (parked.phase === 'trail')
      this.parked = { ...parked }
    for (const event of vitalsEvents) {
      if (event.x === undefined)
        continue
      if (event.x < x - 1.8)
        this.vitalSeen.add(event.id)
      else if (Math.abs(x - event.x) <= 1.8)
        this.triggerVital(event)
    }
    this.lastVitalChapter = this.vital ? this.chapter : -1
    this.y = this.floor
    this.checkpoint = x
  }

  toggleGradCap(silent = false): boolean {
    if (!this.gradCapUnlocked)
      return false
    this.wearingGradCap = !this.wearingGradCap
    this.colorPulse = Math.max(this.colorPulse, 0.65)
    if (!silent)
      this.effect('poke')
    return this.wearingGradCap
  }

  adoptPuppy(silent = false, fromAutoplay = false): boolean {
    if (this.puppyAdopted)
      return false
    this.puppyAdopted = true
    this.puppyFollowing = true
    if (!fromAutoplay)
      this.manualPuppyAdopted = true
    this.colorPulse = Math.max(this.colorPulse, 0.95)
    if (!silent)
      this.effect('discover')
    return true
  }

  togglePuppy(silent = false): boolean {
    if (!this.puppyAdopted)
      return false
    this.puppyFollowing = !this.puppyFollowing
    this.colorPulse = Math.max(this.colorPulse, 0.65)
    if (!silent)
      this.effect('poke')
    return this.puppyFollowing
  }

  toggleNight(silent = false): boolean {
    this.nightMode = !this.nightMode
    this.nightAutoDone = true
    this.colorPulse = Math.max(this.colorPulse, 0.85)
    if (!silent)
      this.effect('change')
    return this.nightMode
  }

  private triggerPrize(amount = 3000, label = '稿费到账 · 《仓生》第一笔小说奖金') {
    if (amount === 3000)
      this.prizeTriggered = true
    else
      this.rhinoPrizeTriggered = true
    this.prizeAmount = amount
    this.prizeLabel = label
    this.prizeSeq++
    this.prizeTimer = 3.2
    this.colorPulse = Math.max(this.colorPulse, 0.95)
    this.effect('coin')
  }

  private triggerVital(moment: VitalMoment) {
    this.vital = moment
    this.vitalTimer = 0
    this.vitalSeen.add(moment.id)
  }

  mount(silent = false): boolean {
    if (!this.scooterUnlocked || this.riding || this.phase === 'turn' || this.phase === 'home' || this.inSea)
      return false
    this.riding = true
    this.rideBounce = 1
    this.colorPulse = Math.max(this.colorPulse, 0.95)
    if (!silent)
      this.effect('mount')
    return true
  }

  dismount(silent = false): boolean {
    if (!this.riding || this.phase === 'turn')
      return false
    this.riding = false
    this.steer = 0
    this.rideBounce = 0
    if (this.phase === 'trail') {
      const px = clamp(this.x, seaEdge + 1.15, stations.threshold - 0.6)
      const py = Number.isFinite(this.floor) ? this.floor : 0
      this.parked = { phase: 'trail', x: px, y: py, z: -0.52, facing: this.facing || trailFacing }
    }
    else {
      const side = 0.85
      const pz = clamp(this.z + Math.sin(this.facing) * side, meadowBounds.north + 0.5, meadowBounds.south - 0.5)
      const px = clamp(this.x - Math.cos(this.facing) * side, meadowWestWall(pz) + 0.4, meadowBounds.east - 0.5)
      this.parked = { phase: 'meadow', x: px, y: ground(px, pz), z: pz, facing: this.facing }
    }
    this.colorPulse = Math.max(this.colorPulse, 0.75)
    if (!silent)
      this.effect('dismount')
    return true
  }

  toggleRide(): boolean {
    return this.riding ? this.dismount() : this.mount()
  }

  transform() {
    if (!this.unlocked || this.phase === 'turn')
      return
    this.form = this.form === 'xiaoyun' ? 'traveller' : 'xiaoyun'
    if (this.form === 'xiaoyun')
      this.everTransformedYun = true
    this.colorPulse = 1
    this.effect('change')
  }

  toggleCloudForm(silent = false): boolean {
    if (!this.cloudObtained || this.phase === 'turn')
      return false
    this.form = this.form === 'cloud' ? 'traveller' : 'cloud'
    this.colorPulse = 1
    if (!silent)
      this.effect('change')
    return this.form === 'cloud'
  }

  recordRefusedDecision() {
    this.refusedDecisionCount++
    this.pokes.set('decision', this.time)
    this.colorPulse = Math.max(this.colorPulse, 0.72)
  }

  launchWish(rawText: string): boolean {
    const text = [...rawText.replace(/\s+/g, ' ').trim()].slice(0, 36).join('')
    if (!text)
      return false
    this.wishText = text
    this.wishSeq++
    this.wishesLaunched++
    this.wishTimer = this.wishDuration
    if (this.phase === 'meadow') {
      this.wishOrigin = {
        x: meadowTodoSpot.x,
        y: ground(meadowTodoSpot.x, meadowTodoSpot.z) + 1.25,
        z: meadowTodoSpot.z,
        phase: 'meadow',
      }
      this.pokes.set('meadowTodo', this.time)
    }
    else if (this.phase === 'trail' && Math.abs(this.x - propsX.yunTodo) < 8) {
      const base = floorAt(propsX.yunTodo, 1)
      this.wishOrigin = {
        x: propsX.yunTodo,
        y: (Number.isFinite(base) ? base : this.y) + 0.92,
        z: -0.6,
        phase: 'trail',
      }
      this.pokes.set('yunTodo', this.time)
    }
    else {
      this.wishOrigin = {
        x: this.x,
        y: this.y + 1.35,
        z: this.z,
        phase: this.phase,
      }
    }
    this.colorPulse = 1
    this.effect('wind')
    return true
  }

  stay(silent = false) {
    if (this.stayed)
      return
    this.stayed = true
    if (!silent)
      this.effect('discover')
  }

  interact(fromAutoplay = false): ActiveInteractId | undefined {
    const item = this.interactable
    if (!item)
      return
    if (!fromAutoplay) {
      this.manualInteracted = true
      if (item.id === 'hospital')
        this.manualHospitalOpened = true
    }
    if (item.id === 'enterHome') {
      this.enterHome()
      return 'enterHome'
    }
    if (item.id === 'exitHome') {
      this.exitHome()
      return 'exitHome'
    }
    if (item.id === 'divergenceMeter') {
      this.divergenceIndex = (this.divergenceIndex + 1) % divergenceReadings.length
      this.showEgg('divergenceMeter', 6.2)
      this.boundaryNotice = null
      this.boundaryTimer = 0
      this.pokes.set('divergenceMeter', this.time)
      this.colorPulse = 1
      this.effect('divergence')
      return 'divergenceMeter'
    }
    if (item.id === 'meadowTodo') {
      this.showEgg('yunTodo', 5.0)
      this.boundaryNotice = null
      this.boundaryTimer = 0
      this.pokes.set('meadowTodo', this.time)
      this.colorPulse = 1
      this.effect('check')
      return 'meadowTodo'
    }
    if (item.id === 'homeWatermelon' || item.id === 'homeSignature') {
      this.showEgg(item.id, 5.2)
      this.pokes.set(item.id, this.time)
      this.colorPulse = Math.max(this.colorPulse, 0.85)
      this.effect('poke')
      return item.id
    }
    if (item.id === 'doraemon') {
      let dest = this.furthest > start + 3 ? clamp(this.furthest, start, stations.threshold - 1.2) : start
      if (!Number.isFinite(floorAt(dest, this.bridge, this.riverFrozen)))
        dest = Number.isFinite(floorAt(this.checkpoint, this.bridge, this.riverFrozen)) ? this.checkpoint : start
      this.x = dest
      this.y = floorAt(dest, this.bridge, this.riverFrozen)
      this.vx = this.vy = 0
      this.grounded = true
      this.inSea = false
      this.climbing = false
      this.facing = trailFacing
      this.showEgg('doraemon', 4.6)
      this.colorPulse = 1
      this.pokes.set('doraemon', this.time)
      this.effect('door')
      return 'doraemon'
    }
    if (item.id === 'erhu') {
      this.pokes.set('erhu', this.time)
      this.colorPulse = Math.max(this.colorPulse, 0.8)
      this.effect('erhu')
      return 'erhu'
    }
    if (item.id === 'scooter') {
      this.furthest = Math.max(this.furthest, stations.scooter)
      this.mount()
      return 'scooter'
    }
    if (item.id === 'decision' && !this.stayed)
      this.stay(true)
    if (item.id === 'birth1997') {
      this.birthSeen = true
      this.birthAnimAt = this.time
    }
    if (item.id === 'hamster')
      this.triggerPrize(3000, '稿费到账 · 《仓生》第一笔小说奖金')
    if (item.id === 'rhinoBird') {
      this.triggerPrize(7000, '奖金到账 · 2021 腾讯犀牛鸟开源活动')
      this.showEgg('rhinoBird', 5.2)
      this.pokes.set('rhinoBird', this.time)
      return 'rhinoBird'
    }
    if (item.id === 'couplets') {
      this.coupletIndex = (this.coupletIndex + 1) % aiCouplets.length
      this.showEgg('couplets', 4.2)
    }
    if (item.id === 'electricFan') {
      this.fanActive = true
      this.fanSpeed = this.fanSpeed ? (this.fanSpeed % 3) + 1 : 1
      this.fanHint = 0
    }
    if (item.id === 'fan') {
      this.riverFrozen = !this.riverFrozen
      this.acTemp = this.riverFrozen ? 16 : 26
      if (this.riverFrozen)
        this.everFrozeRiver = true
      if (!this.riverFrozen && this.x >= stations.fan + 1 && this.x < stations.landing) {
        this.x = stations.landing + 0.4
        this.y = this.floor
        this.vx = this.vy = 0
        this.grounded = true
      }
      this.pokes.set(item.id, this.time)
      this.colorPulse = Math.max(this.colorPulse, 0.95)
      this.effect(this.riverFrozen ? 'grow' : 'poke')
      return 'fan'
    }
    if (item.id === 'littleCloud') {
      if (!this.cloudObtained) {
        this.cloudObtained = true
        this.furthest = Math.max(this.furthest, stations.yun)
        this.showEgg('littleCloud', 5.5)
        this.pokes.set('littleCloud', this.time)
        this.colorPulse = Math.max(this.colorPulse, 0.95)
        this.effect('discover')
      }
      return 'littleCloud'
    }
    if (item.id === 'xiaoyun') {
      this.furthest = Math.max(this.furthest, stations.yun)
      this.transform()
      this.pokes.set('xiaoyun', this.time)
      return 'xiaoyun'
    }
    if (item.id === 'darkMode') {
      this.toggleNight(true)
      this.pokes.set(item.id, this.time)
      this.colorPulse = Math.max(this.colorPulse, 0.95)
      this.effect('change')
      return 'darkMode'
    }
    if (item.id === 'thesis') {
      this.gradCapUnlocked = true
      this.wearingGradCap = !this.wearingGradCap
    }
    if (item.id === 'puppy') {
      const adoptedNow = this.adoptPuppy(true, fromAutoplay)
      this.showEgg('puppy', 5.5)
      this.pokes.set(item.id, this.time)
      this.colorPulse = Math.max(this.colorPulse, 0.95)
      this.effect(adoptedNow ? 'discover' : 'poke')
      return 'puppy'
    }
    if (item.id in easterEggs && (item.id !== 'town' || (this.scooterUnlocked && this.riding)))
      this.showEgg(item.id, 5.0)
    this.pokes.set(item.id, this.time)
    this.colorPulse = Math.max(this.colorPulse, 0.95)
    if (item.id === 'firstFlight' || item.id === 'gzCockroach')
      this.effect('wind')
    else if (item.id === 'yunTodo')
      this.effect('check')
    else if (item.id !== 'hamster')
      this.effect('poke')
    return item.id
  }

  cycleCouplet() {
    this.coupletIndex = (this.coupletIndex + 1) % aiCouplets.length
    this.showEgg('couplets', 4.2)
    this.pokes.set('couplets', this.time)
    this.colorPulse = Math.max(this.colorPulse, 0.72)
    this.effect('poke')
    return this.coupletIndex
  }

  pulse(id: ActiveInteractId, duration = 0.9): number {
    const at = this.pokes.get(id)
    if (at === undefined)
      return 0
    const elapsed = this.time - at
    if (elapsed < 0 || elapsed >= duration)
      return 0
    return 1 - elapsed / duration
  }

  depart() {
    if (!this.atEdge)
      return
    this.phase = 'turn'
    this.turnStart = this.x
    this.meadowTime = 0
    this.yaw = viewDirection
    this.pitch = 0.046
    this.orbited = false
    this.vx = this.jumpBuffer = 0
    this.dismissEgg()
    this.colorPulse = 1
    this.effect('turn')
  }

  private clearBoundaryTransient() {
    this.boundaryEdge = null
    this.boundaryIntensity = 0
    this.boundaryNotice = null
    this.boundaryTimer = 0
    this.boundaryLatched = null
  }

  returnToTrail() {
    if (!this.nearTrail)
      return
    this.clearBoundaryTransient()
    this.dismissEgg()
    this.entrance = { x: this.x, z: this.z, facing: this.facing }
    this.phase = 'turn'
    this.vx = this.vz = this.jumpBuffer = 0
    this.crossing = undefined
    this.effect('turnBack')
  }

  private rewind(dt: number, reduced: boolean) {
    const entry = this.entrance!
    // The button also works from the grassy banks. Walk to the centre
    // of the path before crossing the lip of the raised 2D platform.
    const bend = smooth((Math.abs(entry.z) - 1) / 3)
    const duration = 3.25 + Math.max(0, Math.hypot(entry.x - stations.threshold, entry.z) - 6) * 0.23
    this.turn = clamp(this.turn - dt / (reduced ? 0.45 : duration))
    const t = reduced ? Number(this.turn < 0.5) : 1 - this.turn
    const along = smooth((t - 0.42 * bend) / (1 - 0.42 * bend))
    const x = entry.x + (stations.threshold - 1.1 - entry.x) * along
    const z = entry.z * (1 - smooth(t / (1 - bend * 0.37)))
    this.vx = reduced ? 0 : (x - this.x) / dt
    this.vz = reduced ? 0 : (z - this.z) / dt
    this.x = x
    this.z = z
    this.y = ground(x, z)
    const heading = Math.atan2(this.vx, this.vz)
    const turnToPath = heading - entry.facing
    this.facing = entry.facing + Math.atan2(Math.sin(turnToPath), Math.cos(turnToPath)) * smooth(t * 6)
    const align = -trailFacing - this.facing
    this.facing += Math.atan2(Math.sin(align), Math.cos(align)) * smooth((t - 0.63) / 0.33)
    if (!this.turn) {
      this.phase = 'trail'
      this.revisiting = true
      this.entrance = undefined
      this.vx = this.vz = this.z = 0
      this.facing = -trailFacing
    }
  }

  // A single finger can release the arrow, then tap the story action.
  // Run up to this one ledge, jump with normal physics and stop on the far side.
  pressJump() {
    const prompt = this.prompt
    if (prompt)
      this.crossing = prompt.x
    else if (this.crossing === undefined)
      this.jump()
  }

  jump() {
    if (this.phase !== 'turn')
      this.jumpBuffer = 0.155
  }

  look(yaw: number, pitch: number) {
    if ((this.phase === 'meadow' || this.phase === 'home') && (yaw || pitch)) {
      this.orbited = true
      this.yaw += yaw
      this.pitch = this.phase === 'home'
        ? clamp(this.pitch + pitch, 0.28, 0.96)
        : clamp(this.pitch + pitch, 0.005, 0.59)
    }
  }

  // Fixed substeps preserve the height of jumps and prevent tunnelling even
  // when a mobile frame is slow. Tab switches must not simulate time away.
  advance(dt: number, input: Movement, reducedMotion = false, fromAutoplay = false) {
    this.accumulated += clamp(dt, 0, 0.15)
    while (this.accumulated >= step) {
      this.accumulated -= step
      this.time += step
      this.recovering = Math.max(0, this.recovering - step)
      this.seaNotice = Math.max(0, this.seaNotice - step)
      this.fanHint = Math.max(0, this.fanHint - step)
      this.iceProgress = clamp(this.iceProgress + (this.riverFrozen ? 1 : -1) * step / 0.85)
      this.prizeTimer = Math.max(0, this.prizeTimer - step)
      this.rideBounce = Math.max(0, this.rideBounce - step * 3.2)
      this.wishTimer = Math.max(0, this.wishTimer - step)
      if (!this.eggPaused) {
        this.eggTimer = Math.max(0, this.eggTimer - step)
        if (!this.eggTimer) {
          this.eggId = null
          this.eggDuration = 0
        }
      }
      this.boundaryTimer = Math.max(0, this.boundaryTimer - step)
      if (!this.boundaryTimer)
        this.boundaryNotice = null
      for (const [edge, remaining] of this.boundaryCooldown) {
        if (remaining <= step)
          this.boundaryCooldown.delete(edge)
        else
          this.boundaryCooldown.set(edge, remaining - step)
      }
      if (this.phase !== 'meadow') {
        this.boundaryEdge = null
        this.boundaryIntensity = 0
      }
      if (this.vital) {
        this.vitalTimer += step
        if (this.vitalTimer >= vitalDuration(this.vital)) {
          if (this.vital.id === 'home')
            this.vitalHomeDone = true
          this.vital = null
          this.vitalTimer = 0
        }
      }
      this.colorPulse = Math.max(0, this.colorPulse - step * 1.45)
      if (this.returning) {
        this.rewind(step, reducedMotion)
        this.steer = approach(this.steer, 0, step * 2.4)
      }
      else if (this.phase === 'turn') {
        this.turn = clamp(this.turn + step / (reducedMotion ? 0.45 : turnDuration))
        const t = reducedMotion ? Number(this.turn >= 0.5) : smooth((this.turn - 0.15) / 0.8)
        const next = this.turnStart + (fieldStart - this.turnStart) * t
        this.vx = reducedMotion ? 0 : (next - this.x) / step
        this.x = next
        this.y = ground(this.x, 0)
        this.facing = trailFacing + (viewDirection - trailFacing) * smooth(this.turn / 0.36)
        this.steer = approach(this.steer, 0, step * 2.4)
        if (this.turn === 1) {
          this.phase = 'meadow'
          this.vx = 0
        }
      }
      else {
        if (this.crossing !== undefined) {
          const remaining = this.crossing - this.x
          if (input.right < 0 || remaining <= -1.72)
            this.crossing = undefined
          else if (this.grounded && this.vx >= 0 && remaining > 0 && remaining <= 1.55)
            this.jump()
        }
        if (this.grounded)
          this.grace = 0.1
        if (this.jumpBuffer > 0 && this.grace > 0 && !this.gust) {
          this.vy = jumpSpeed
          this.grace = this.jumpBuffer = 0
          this.grounded = false
          this.colorPulse = Math.max(this.colorPulse, 0.75)
          this.effect('jump')
        }
        this.grace -= step
        this.jumpBuffer -= step
        if (this.phase === 'trail') {
          this.advanceTrail(this.crossing === undefined ? input.right : 1, fromAutoplay)
          this.steer = approach(this.steer, 0, step * 2.4)
        }
        else if (this.phase === 'home') {
          this.advanceHome(input)
          this.steer = approach(this.steer, 0, step * 2.4)
        }
        else {
          this.advanceMeadow(input)
        }
        this.vertical()
      }
      const walking = Math.hypot(this.vx, this.vz)
      const top = this.phase === 'home'
        ? 3.4
        : this.phase === 'meadow'
          ? (this.riding ? rideMeadowSpeed : walkMeadowSpeed)
          : (this.riding ? rideTrailSpeed : speed)
      if (this.riding && !this.inSea)
        this.scooterDist += walking * step
      this.run = approach(this.run, this.grounded ? clamp(walking / top) : 0, 9 * step)
      this.stride += Math.min(walking, 6) * step * 2.85
    }
  }

  private advanceTrail(right: number, fromAutoplay = false) {
    const dir = clamp(right, -1, 1)
    if (this.climbing) {
      this.climbProgress = clamp(this.climbProgress + step / 0.85)
      const p = this.climbProgress
      const isWest = this.climbTarget === 'west'
      const edgeX = isWest ? birthIsland.right : seaEdge
      const dirSign = isWest ? -1 : 1
      if (p < 0.26) {
        const u = smooth(p / 0.26)
        this.x = this.climbStartX + (edgeX - dirSign * 0.68 - this.climbStartX) * u
        this.y = this.climbStartY + (seaLevel + 0.04 - this.climbStartY) * u
      }
      else if (p < 0.82) {
        const u = smooth((p - 0.26) / 0.56)
        this.x = edgeX - dirSign * 0.68 + dirSign * 0.2 * u
        this.y = seaLevel + 0.04 + (0.1 - (seaLevel + 0.04)) * u
        this.stride += step * 8.5
      }
      else {
        const u = smooth((p - 0.82) / 0.18)
        this.x = edgeX - dirSign * 0.48 + dirSign * 0.8 * u
        this.y = 0.1 * (1 - u) + 0.07 * Math.sin(u * Math.PI)
      }
      this.vx = this.vy = 0
      this.grounded = false
      this.facing = dirSign * trailFacing
      if (p >= 1) {
        this.climbing = false
        this.climbProgress = 0
        this.x = edgeX + dirSign * 0.32
        this.y = 0
        this.vx = this.vy = 0
        this.grounded = true
        this.facing = dirSign * trailFacing
        if (isWest && !this.birthSeen) {
          this.birthSeen = true
          this.birthAnimAt = this.time
          this.colorPulse = 1
          this.effect('discover')
        }
      }
      return
    }
    if (this.inSea) {
      const swimSpeed = 2.45
      this.vx = approach(this.vx, dir * swimSpeed, step * (dir ? 12 : 8))
      this.x = clamp(this.x + this.vx * step, seaLimit, seaEdge - 0.35)
      if (Math.abs(this.vx) > 0.08)
        this.facing = Math.sign(this.vx) * trailFacing
      this.leftmost = Math.min(this.leftmost, this.x)
      // Start continuous ladder climb onto the wooden pier when reaching either ladder or jumping nearby.
      if ((this.x >= seaEdge - 0.95 && dir > 0.25) || (this.x >= seaEdge - 2.2 && this.jumpBuffer > 0)) {
        this.inSea = false
        this.climbing = true
        this.climbTarget = 'east'
        this.climbProgress = 0
        this.climbStartX = this.x
        this.climbStartY = this.y
        this.vx = this.vy = 0
        this.jumpBuffer = 0
        this.facing = trailFacing
        this.effect('jump')
      }
      else if ((this.x <= birthIsland.right + 0.95 && dir < -0.25) || (this.x <= birthIsland.right + 2.2 && this.jumpBuffer > 0)) {
        this.inSea = false
        this.climbing = true
        this.climbTarget = 'west'
        this.climbProgress = 0
        this.climbStartX = this.x
        this.climbStartY = this.y
        this.vx = this.vy = 0
        this.jumpBuffer = 0
        this.facing = -trailFacing
        this.effect('jump')
      }
      return
    }
    if (this.gradRecoil > 0)
      this.gradRecoil = Math.max(0, this.gradRecoil - step)
    const top = this.riding ? rideTrailSpeed : speed
    const accel = this.riding ? (dir ? 24 : 26) : (dir ? 35 : 42)
    this.vx = this.gradRecoil > 0 ? -1.55 : (this.gust || approach(this.vx, dir * top, step * accel))
    const next = clamp(this.x + this.vx * step, birthIsland.left + 0.65, stations.threshold)
    // Playful 2-attempt bounce at the grad-exam hollow before the step locks flat.
    if (!this.grounded && this.gradAttempts === 0 && this.vx >= 0 && this.x < gradHollow.right && next + 0.18 >= gradHollow.right) {
      this.gradAttempts = 1
      this.gradBounceAt = this.time
      this.gradRecoil = 0.36
      this.vx = -1.55
      this.vy = Math.min(this.vy, 1.0)
      this.x = Math.min(this.x, gradHollow.right - 0.25)
      this.colorPulse = Math.max(this.colorPulse, 0.9)
      this.effect('poke')
      return
    }
    // Test the leading toe against each riser. Once airborne the same face
    // can be cleared, without snapping the character to the higher platform.
    const foot = floorAt(next + Math.sign(this.vx) * 0.18, this.bridge, this.riverFrozen)
    // Backtracking is a reading mode. Hop up the backs of the ledges
    // without requiring the forward-facing story prompts again.
    if (this.revisiting && dir < 0 && this.grounded && foot > this.y + 0.065)
      this.jump()
    if (foot > this.y + 0.065 || next === this.x) {
      this.vx = 0
    }
    else {
      this.x = next
      this.facing = Math.sign(this.vx) * trailFacing
    }

    this.furthest = Math.max(this.furthest, this.x)
    this.leftmost = Math.min(this.leftmost, this.x)
    if (this.revisiting || (!fromAutoplay && dir < -0.1 && this.furthest > start + 4 && this.x < this.furthest - 1.5))
      this.everBacktracked = true
    if (this.x >= stations.hamster && !this.stayed)
      this.stayed = true
    if (this.x >= propsX.hamster - 0.65 && !this.prizeTriggered)
      this.triggerPrize(3000, '稿费到账 · 《仓生》第一笔小说奖金')
    if (this.x >= propsX.rhinoBird - 0.65 && !this.rhinoPrizeTriggered)
      this.triggerPrize(7000, '奖金到账 · 2021 腾讯犀牛鸟开源活动')
    if (this.x >= stations.thesis && !this.gradCapUnlocked)
      this.gradCapUnlocked = true
    if (this.x >= stations.toggle && !this.nightAutoDone) {
      this.nightMode = true
      this.nightAutoDone = true
    }
    if (this.x >= stations.adv && !this.choice && this.x < stations.adv + 0.3) {
      this.choice = this.grounded ? 'path' : 'sky'
      if (!fromAutoplay)
        this.manualChoice = this.choice
    }

    // A stream of air launches the traveller across the ravine once the electric fan is switched on.
    if (!this.riverFrozen && this.fanActive && !this.gust && this.x >= stations.fan && this.x <= stations.landing + 0.75 && this.vx
      && (this.vx > 0 ? this.x < stations.fan + 1 : this.x > stations.landing)) {
      const power = Math.max(1, this.fanSpeed)
      this.vx = this.gust = Math.sign(this.vx) * (5.65 + 0.25 * power)
      this.vy = 10.6 + 0.35 * power
      this.grounded = false
      this.grace = this.jumpBuffer = 0
      this.colorPulse = Math.max(this.colorPulse, 0.9)
      this.effect('wind')
    }
    if (this.bridge > 0 || this.x >= stations.badge) {
      if (!this.bridge) {
        this.colorPulse = 1
        this.effect('grow')
      }
      this.bridge = clamp(this.bridge + step / 0.98)
    }
    if (this.x >= stations.envelope && !this.posted) {
      this.posted = true
      this.colorPulse = 1
      this.effect('letter')
    }
    if (!this.vitalHomeDone) {
      const ch = this.chapter
      if (ch !== this.lastVitalChapter) {
        const chapterX = memories[ch].x
        const due = vitalsEvents.find(event => event.x !== undefined && event.x === chapterX)
        this.lastVitalChapter = ch
        if (due)
          this.triggerVital(due)
        else if (this.vital && this.vital.x !== undefined)
          this.vitalTimer = Math.max(this.vitalTimer, vitalDuration(this.vital) - 0.22)
      }
      else if (this.vital && this.vital.x !== undefined && memories[ch].x !== this.vital.x) {
        this.vitalTimer = Math.max(this.vitalTimer, vitalDuration(this.vital) - 0.22)
      }
    }
    stars.forEach((star, i) => {
      if (!this.collected[i] && Math.abs(star.x - this.x) < 0.56 && this.y < star.y + 0.38 && this.y + 1.98 > star.y) {
        this.collected[i] = true
        this.showEgg(star.id, 5.2)
        this.colorPulse = 1
        this.effect('star')
      }
    })
    if (this.grounded && this.x > stations.landing + 0.75) {
      this.checkpoint = this.x > stations.bridgeEnd + 0.85
        ? stations.starters + 0.7
        : this.x > stations.forest ? stations.forest + 0.7 : stations.landing + 1.35
    }
    else if (this.grounded && this.x > stations.fan - 2.7 && this.x < stations.fan) {
      this.checkpoint = stations.fan - 1.5
    }
  }

  private clearCottage() {
    const { halfWidth, halfDepth, scale, yaw } = cottageBounds
    const radius = this.riding ? 0.72 : 0.45
    const local = cottageLocal(this.x, this.z)
    const w = halfWidth + radius
    const d = halfDepth + radius
    // The two front steps project past the eaves. Resolve the main box
    // first so a sideways step correction can never push into a wall.
    if (Math.abs(local.x) < w && Math.abs(local.z) < d) {
      if (w - Math.abs(local.x) < d - Math.abs(local.z))
        local.x = local.x < 0 ? -w : w
      else
        local.z = local.z < 0 ? -d : d
    }
    const edge = 0.68 * scale + radius
    const front = 2.61 * scale + radius
    if (Math.abs(local.x) < edge && local.z >= d && local.z < front) {
      if (edge - Math.abs(local.x) < front - local.z)
        local.x = local.x < 0 ? -edge : edge
      else
        local.z = front
    }
    const home = landmarks[0]
    const x = home.x + local.x * Math.cos(yaw) + local.z * Math.sin(yaw)
    const z = home.z - local.x * Math.sin(yaw) + local.z * Math.cos(yaw)
    // Stop on a head-on approach instead of drifting sideways along the
    // angled doorstep. Glancing approaches still slide along its face.
    const dx = this.x - x
    const dz = this.z - z
    const depth = Math.hypot(dx, dz)
    const speed = Math.hypot(this.vx, this.vz)
    if (depth > 1e-8 && depth <= speed * step + 1e-8 && dx * this.vx + dz * this.vz > 0.92 * depth * speed) {
      this.x -= this.vx * step
      this.z -= this.vz * step
      return
    }
    this.x = x
    this.z = z
  }

  private advanceHome({ right, forward, orbit }: Movement) {
    this.look(orbit * 1.9 * step, 0)
    const top = 3.4
    const accel = 28
    const scale = top / Math.max(1, Math.hypot(right, forward))
    const c = Math.cos(this.yaw)
    const s = Math.sin(this.yaw)
    const desiredVx = (forward * s + right * c) * scale
    const desiredVz = (right * s - forward * c) * scale
    this.vx = approach(this.vx, desiredVx, accel * step)
    this.vz = approach(this.vz, desiredVz, accel * step)
    const resolved = resolveHomeWalls(this.x + this.vx * step, this.z + this.vz * step, 0.34)
    this.x = resolved.x
    this.z = resolved.z
    this.y = 0
    if (Math.hypot(this.vx, this.vz) > 0.1)
      this.facing = Math.atan2(this.vx, this.vz)
  }

  private advanceMeadow({ right, forward, orbit }: Movement) {
    this.meadowTime += step
    this.look(orbit * 1.9 * step, 0)
    const top = this.riding ? rideMeadowSpeed : walkMeadowSpeed
    const accel = this.riding ? 24 : 34
    const scale = top / Math.max(1, Math.hypot(right, forward))
    const c = Math.cos(this.yaw)
    const s = Math.sin(this.yaw)
    const desiredVx = (forward * s + right * c) * scale
    const desiredVz = (right * s - forward * c) * scale
    const prevVx = this.vx
    const prevVz = this.vz
    this.vx = approach(this.vx, desiredVx, accel * step)
    this.vz = approach(this.vz, desiredVz, accel * step)
    const prevFacing = this.facing

    const tentativeX = this.x + this.vx * step
    const tentativeZ = this.z + this.vz * step
    if (this.nearTrail && tentativeX <= fieldStart - 2 && Math.abs(tentativeZ) <= meadowBounds.corridorHalfZ && forward * s + right * c < -0.1) {
      this.x = Math.max(meadowBounds.west, tentativeX)
      this.z = tentativeZ
      this.returnToTrail()
      return
    }

    let westPressure = 0
    let westDesiredOutward = 0
    if (Math.abs(tentativeZ) > meadowBounds.corridorHalfZ) {
      const flank = smooth((Math.abs(tentativeZ) - meadowBounds.corridorHalfZ) / meadowBounds.corridorBlendZ)
      const westX = meadowWestWall(tentativeZ)
      const nearWall = 1 - smooth((tentativeX - westX) / meadowBounds.softBand)
      westPressure = flank * nearWall
      if (nearWall > 0) {
        const normal = westWallNormal(tentativeZ)
        const westOutward = -(this.vx * normal.x + this.vz * normal.z)
        westDesiredOutward = -(desiredVx * normal.x + desiredVz * normal.z)
        if (westPressure > 0) {
          const capOut = top * (1 - 0.88 * westPressure)
          if (westOutward > capOut) {
            const excess = westOutward - capOut
            this.vx += normal.x * excess
            this.vz += normal.z * excess
          }
        }
        const steeringOutZ = Math.sign(desiredVz) === Math.sign(tentativeZ) && Math.abs(desiredVz) >= (this.riding ? 0.72 : 0.35) * top
        const westwardCommitted = this.riding
          ? desiredVx < -0.25 * top && Math.abs(desiredVx) >= Math.abs(desiredVz) * 0.55
          : desiredVx < -0.1
        if (westwardCommitted && !steeringOutZ) {
          const assistCap = this.riding ? 5.4 : 1.25
          const pushFrac = clamp(-desiredVx / top)
          const glideFactor = Math.max(flank, 0.35) * nearWall
          const targetSlideZ = -Math.sign(tentativeZ) * assistCap * glideFactor * pushFrac
          if (tentativeZ > 0 && desiredVz > targetSlideZ && this.vz > targetSlideZ)
            this.vz = approach(prevVz, targetSlideZ, accel * step)
          else if (tentativeZ < 0 && desiredVz < targetSlideZ && this.vz < targetSlideZ)
            this.vz = approach(prevVz, targetSlideZ, accel * step)
        }
      }
    }

    const eastPressure = 1 - smooth((meadowBounds.east - tentativeX) / meadowBounds.softBand)
    const northPressure = 1 - smooth((tentativeZ - meadowBounds.north) / meadowBounds.softBand)
    const southPressure = 1 - smooth((meadowBounds.south - tentativeZ) / meadowBounds.softBand)
    if (eastPressure > 0 && this.vx > 0)
      this.vx = Math.min(this.vx, top * (1 - 0.85 * eastPressure))
    if (northPressure > 0 && this.vz < 0)
      this.vz = Math.max(this.vz, -top * (1 - 0.85 * northPressure))
    if (southPressure > 0 && this.vz > 0)
      this.vz = Math.min(this.vz, top * (1 - 0.85 * southPressure))

    if (this.riding) {
      if (eastPressure > 0.25 && desiredVx > 0.25 * top && Math.abs(desiredVz) < 0.12 * top) {
        const dirZ = pickBankSign(prevVz, this.z, meadowBounds.north, meadowBounds.south, 0)
        const bankVz = dirZ * 3.8 * eastPressure * clamp(desiredVx / top)
        if ((dirZ > 0 && desiredVz < bankVz && this.vz < bankVz) || (dirZ < 0 && desiredVz > bankVz && this.vz > bankVz))
          this.vz = approach(prevVz, bankVz, accel * step)
      }
      if (northPressure > 0.25 && desiredVz < -0.25 * top && Math.abs(desiredVx) < 0.12 * top) {
        const dirX = pickBankSign(prevVx, this.x, meadowWestWall(this.z), meadowBounds.east, 74)
        const bankVx = dirX * 3.8 * northPressure * clamp(-desiredVz / top)
        if ((dirX > 0 && desiredVx < bankVx && this.vx < bankVx) || (dirX < 0 && desiredVx > bankVx && this.vx > bankVx))
          this.vx = approach(prevVx, bankVx, accel * step)
      }
      if (southPressure > 0.25 && desiredVz > 0.25 * top && Math.abs(desiredVx) < 0.12 * top) {
        const dirX = pickBankSign(prevVx, this.x, meadowWestWall(this.z), meadowBounds.east, 74)
        const bankVx = dirX * 3.8 * southPressure * clamp(desiredVz / top)
        if ((dirX > 0 && desiredVx < bankVx && this.vx < bankVx) || (dirX < 0 && desiredVx > bankVx && this.vx > bankVx))
          this.vx = approach(prevVx, bankVx, accel * step)
      }
    }

    const nextZ = this.z + this.vz * step
    this.z = clamp(nextZ, meadowBounds.north, meadowBounds.south)
    if (this.z !== nextZ)
      this.vz = 0
    const onFlank = Math.abs(this.z) > meadowBounds.corridorHalfZ
    const minX = onFlank ? meadowWestWall(this.z) : meadowBounds.west
    const nextX = this.x + this.vx * step
    const clampedX = clamp(nextX, minX, meadowBounds.east)
    const hitWest = onFlank && clampedX === minX && nextX < minX
    this.x = clampedX
    if (clampedX === meadowBounds.east && nextX > meadowBounds.east && this.vx > 0)
      this.vx = 0
    if (hitWest) {
      const normal = westWallNormal(this.z)
      const dot = this.vx * normal.x + this.vz * normal.z
      if (dot < 0) {
        this.vx -= dot * normal.x
        this.vz -= dot * normal.z
      }
    }

    if (Math.hypot(this.vx, this.vz) > 0.1)
      this.facing = Math.atan2(this.vx, this.vz)
    if (this.riding) {
      const turnRate = Math.atan2(Math.sin(this.facing - prevFacing), Math.cos(this.facing - prevFacing)) / step
      this.steer = approach(this.steer, clamp(turnRate * 0.08, -0.36, 0.36), step * 2.8)
    }
    else {
      this.steer = approach(this.steer, 0, step * 2.8)
    }

    const futurePressure = Math.max(eastPressure, northPressure, southPressure)
    const westEdge: WorldlineEdgeId = this.z < 0 ? 'pilot' : 'choice'
    const westPushing = westDesiredOutward > 0.25 * top
    const futurePushing = (eastPressure > 0.35 && desiredVx > 0.25 * top)
      || (northPressure > 0.35 && desiredVz < -0.25 * top)
      || (southPressure > 0.35 && desiredVz > 0.25 * top)
    let activeEdge: WorldlineEdgeId | null = null
    let intensity = 0
    let pushing = false
    if (westPressure >= 0.35 && (westPushing || !futurePushing)) {
      activeEdge = westEdge
      intensity = westPressure
      pushing = westPushing
    }
    else if (futurePressure > 0) {
      activeEdge = 'future'
      intensity = futurePressure
      pushing = futurePushing
    }
    this.boundaryEdge = activeEdge
    this.boundaryIntensity = intensity
    if (!activeEdge || intensity < 0.25)
      this.boundaryLatched = null

    for (const item of landmarks) {
      const dx = this.x - item.x
      const dz = this.z - item.z
      const distance = Math.hypot(dx, dz)
      if (item.id === 'house') {
        if (distance < 4)
          this.clearCottage()
      }
      else if (distance < item.radius) {
        this.x = item.x + (distance ? dx / distance : -1) * item.radius
        this.z = item.z + (distance ? dz / distance : 0) * item.radius
      }
    }
    const spot = this.landmark
    if (spot) {
      this.boundaryNotice = null
      this.boundaryTimer = 0
    }
    else if (
      activeEdge
      && intensity > 0.45
      && pushing
      && this.boundaryTimer <= 0
      && this.boundaryLatched !== activeEdge
      && !this.boundaryCooldown.has(activeEdge)
    ) {
      this.boundaryNotice = activeEdge
      this.boundaryTimer = 4.2
      this.boundaryLatched = activeEdge
      this.boundaryCooldown.set(activeEdge, 8)
      this.colorPulse = Math.max(this.colorPulse, 0.7)
      if (!this.worldlinesSeen.has(activeEdge)) {
        this.worldlinesSeen.add(activeEdge)
        this.effect('discover')
      }
    }
    if (spot?.id === 'house' && !this.vitalSeen.has('home')) {
      const homeVital = vitalsEvents.find(event => event.id === 'home')
      if (homeVital)
        this.triggerVital(homeVital)
    }
    if (spot && !this.found.has(spot.id)) {
      this.found.add(spot.id)
      this.colorPulse = 1
      this.effect('discover')
    }
  }

  private vertical() {
    if (this.climbing)
      return
    if (this.phase === 'trail' && this.x < seaEdge && this.x > birthIsland.right) {
      if (this.inSea) {
        this.y = seaLevel + 0.055 * Math.sin(this.time * 4.8)
        this.vy = 0
        this.grounded = false
        return
      }
      if (this.y <= seaLevel) {
        if (this.riding) {
          this.dismount(true)
          this.parked = { phase: 'trail', x: seaEdge + 1.15, y: 0, z: -0.52, facing: -trailFacing }
        }
        this.inSea = true
        this.seaTimer = 2.6
        this.seaNotice = 4.2
        this.seaFound = true
        this.seaSplashAt = this.time
        this.seaSplashX = this.x
        this.y = seaLevel
        this.vy = 0
        this.vx *= 0.35
        this.grounded = false
        this.colorPulse = 1
        this.effect('splash')
        return
      }
    }
    const groundY = this.floor
    if (this.grounded && Math.abs(this.y - groundY) < 0.1) {
      this.y = groundY
      return
    }
    this.grounded = false
    this.vy -= gravity * step
    this.y += this.vy * step
    if (this.y <= groundY && this.vy <= 0) {
      if (this.vy < -4) {
        if (this.riding)
          this.rideBounce = 0.75
        this.colorPulse = Math.max(this.colorPulse, 0.55)
        this.effect('land')
      }
      this.y = groundY
      this.vy = this.gust = 0
      this.grounded = true
    }
    if (this.y < -4 && this.phase === 'trail') {
      if (!this.fanActive && this.x >= stations.fan - 0.5 && this.x <= stations.landing + 0.5) {
        this.checkpoint = propsX.electricFan - 0.9
        this.fanHint = 4.6
      }
      this.x = this.checkpoint
      this.y = this.floor
      this.grounded = true
      this.gust = this.vx = this.vy = 0
      this.recovering = 1.6
      this.effect('return')
    }
  }
}
