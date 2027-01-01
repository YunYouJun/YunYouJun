export type PersonaId = 'window' | 'otherRoad' | 'detour' | 'cloud' | 'puppy' | 'jumpAdult' | 'walkBack'

export interface PersonaEntry {
  readonly id: PersonaId
  readonly title: string
  readonly note: string
}

export const PERSONAS: readonly PersonaEntry[] = [
  {
    id: 'window',
    title: '靠窗的旅客',
    note: '每次都说坐哪儿都行。其实想靠窗。',
  },
  {
    id: 'otherRoad',
    title: '惦记另一条路的人',
    note: '偶尔也想知道，另一个我，今天几点下班。',
  },
  {
    id: 'detour',
    title: '专程绕路的人',
    note: '我说顺路。其实是想去看海。',
  },
  {
    id: 'cloud',
    title: '和云有约的人',
    note: '今天有一小会儿，什么也没干。看云了。',
  },
  {
    id: 'puppy',
    title: '被小狗领走的人',
    note: '本来只打算摸一下的。',
  },
  {
    id: 'jumpAdult',
    title: '还会跳一下的大人',
    note: '都这么大了，最后两级台阶还是想一起跳。',
  },
  {
    id: 'walkBack',
    title: '喜欢走回去的人',
    note: '走回去吧。刚才的话还没聊完。',
  },
] as const

export interface JourneyTicketInput {
  activeSeconds: number
  refusedDecisionCount: number
  choice: 'sky' | 'path' | null
  manualChoice?: 'sky' | 'path' | null
  manualHospitalOpened?: boolean
  manualPuppyAdopted?: boolean
  everBacktracked?: boolean
  fromPlace?: string
  includeWish?: boolean
  personaOverrideId?: PersonaId
  everFrozeRiver: boolean
  puppyAdopted: boolean
  everTransformedYun: boolean
  cloudObtained: boolean
  scooterUnlocked: boolean
  seaFound: boolean
  birthSeen: boolean
  pokedCount: number
  starsEarned: number
  starsTotal: number
  landmarksFound: number
  landmarksTotal: number
  worldline: string
  wishesLaunched: number
  latestWish: string
  reachedMeadow: boolean
}

export interface JourneyTicketData {
  flightNo: string
  routeFrom: string
  routeTo: string
  personaId: PersonaId
  personaTitle: string
  personaNote: string
  worldline: string
  durationText: string
  timeGratitude: string
  highlights: string[]
  stats: {
    stars: string
    eggs: string
    landmarks: string
    wishes: string
  }
  latestWish: string
  shownWish: string
  motto: string
  issuedDate: string
}

const MAX_FROM_PLACE_LEN = 10

export function sanitizeFromPlace(raw?: string): string {
  if (!raw)
    return '此刻'
  const collapsed = raw.replace(/\s+/g, ' ').trim()
  const capped = [...collapsed].slice(0, MAX_FROM_PLACE_LEN).join('')
  return capped || '此刻'
}

export function formatDuration(seconds: number): string {
  const safe = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0
  if (safe < 5)
    return '初见漫游'
  if (safe < 60)
    return `${safe} 秒`
  const mins = Math.floor(safe / 60)
  const secs = safe % 60
  return secs > 0 ? `${mins} 分 ${secs} 秒` : `${mins} 分钟`
}

function getPersona(id: PersonaId): PersonaEntry {
  return PERSONAS.find(item => item.id === id) ?? PERSONAS[0]
}

function resolvePersona(input: JourneyTicketInput): PersonaEntry {
  if (input.personaOverrideId) {
    const matched = PERSONAS.find(item => item.id === input.personaOverrideId)
    if (matched)
      return matched
  }
  if (input.refusedDecisionCount >= 2)
    return getPersona('otherRoad')
  if (input.seaFound || input.birthSeen)
    return getPersona('detour')
  if (input.manualHospitalOpened)
    return getPersona('cloud')
  if (input.manualPuppyAdopted)
    return getPersona('puppy')
  if (input.everBacktracked || input.manualChoice === 'path')
    return getPersona('walkBack')
  if (input.manualChoice === 'sky')
    return getPersona('jumpAdult')
  return getPersona('window')
}

export function nextPersonaId(current: PersonaId): PersonaId {
  const idx = PERSONAS.findIndex(item => item.id === current)
  return PERSONAS[(idx + 1) % PERSONAS.length].id
}

export function buildJourneyTicket(input: JourneyTicketInput): JourneyTicketData {
  const persona = resolvePersona(input)
  const durationText = formatDuration(input.activeSeconds)
  const timeGratitude = input.activeSeconds >= 15
    ? `刚才这 ${durationText}，是你今天的一部分。谢谢你分给了我。`
    : '谢谢你停下来，陪这架纸飞机飞了一程。'

  const highlights: string[] = []
  if (input.refusedDecisionCount > 0)
    highlights.push(`在 2015 年倔强地点了 ${input.refusedDecisionCount} 次「继续去体检」`)
  if (input.manualChoice === 'sky')
    highlights.push('在分岔口选了「跳向天空」')
  else if (input.manualChoice === 'path')
    highlights.push('在分岔口选了「沿小路走」')
  if (input.everFrozeRiver)
    highlights.push('把小空调调到 16°C 冻住了河面')
  if (input.manualPuppyAdopted)
    highlights.push('领养了戴草莓贝雷帽的「普通小狗」')
  if (input.everTransformedYun)
    highlights.push('变身成了别着云朵发卡的小云')
  if (input.cloudObtained)
    highlights.push('领走了软乎乎的云朵吉祥物')
  if (input.birthSeen)
    highlights.push('游回 1997 年的初始海岸看过彗星')
  else if (input.seaFound)
    highlights.push('从起点栈桥扑通跳进了海里')
  if (input.pokedCount > 0)
    highlights.push(`沿途戳响了 ${input.pokedCount} 个路边彩蛋`)
  if (input.starsEarned > 0)
    highlights.push(`点亮 ${input.starsEarned} / ${input.starsTotal} 枚 GitHub 成就`)
  if (highlights.length === 0)
    highlights.push('陪这架折了十年的纸飞机飞了一程')

  const shownWish = input.includeWish && input.latestWish ? input.latestWish : ''

  return {
    flightNo: 'YJ-2026',
    routeFrom: sanitizeFromPlace(input.fromPlace),
    routeTo: input.reachedMeadow ? '云之彼端' : '旷野途中',
    personaId: persona.id,
    personaTitle: persona.title,
    personaNote: persona.note,
    worldline: input.worldline || '1.048596',
    durationText,
    timeGratitude,
    highlights: highlights.slice(0, 5),
    stats: {
      stars: `${input.starsEarned} / ${input.starsTotal}`,
      eggs: `${input.pokedCount}`,
      landmarks: `${input.landmarksFound} / ${input.landmarksTotal}`,
      wishes: `${input.wishesLaunched}`,
    },
    latestWish: input.latestWish,
    shownWish,
    motto: '人生不是一场马拉松 · 愿你的下一程也有风',
    issuedDate: '2026.12',
  }
}

export function formatTicketSummary(ticket: JourneyTicketData): string {
  const lines = [
    `《云游记》旅途登机牌 · ${ticket.flightNo}`,
    `${ticket.routeFrom} ✈ ${ticket.routeTo}`,
    `旅人称号：${ticket.personaTitle}`,
    ticket.personaNote,
  ]
  if (ticket.shownWish)
    lines.push(`给以后留的一件事：「${ticket.shownWish}」`)
  lines.push(`同行了 ${ticket.durationText}`)
  lines.push(ticket.motto)
  return lines.join('\n')
}

// Rasterize the displayed ticket, including its current orientation and all memories.
export async function renderTicketCanvas(pass: SVGSVGElement): Promise<HTMLCanvasElement> {
  const { width, height } = pass.viewBox.baseVal
  const image = new Image()
  const svg = new XMLSerializer().serializeToString(pass)
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  await image.decode()

  const canvas = document.createElement('canvas')
  canvas.width = width * 3
  canvas.height = height * 3
  const ctx = canvas.getContext('2d')
  if (!ctx)
    throw new Error('Canvas unavailable')
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
  return canvas
}
