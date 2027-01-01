export interface JourneyTicketInput {
  activeSeconds: number
  refusedDecisionCount: number
  choice: 'sky' | 'path' | null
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
  personaTitle: string
  personaNote: string
  worldline: string
  durationText: string
  highlights: string[]
  stats: {
    stars: string
    eggs: string
    landmarks: string
    wishes: string
  }
  latestWish: string
  motto: string
  issuedDate: string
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

function resolvePersona(input: JourneyTicketInput): { title: string, note: string } {
  if (input.refusedDecisionCount >= 3) {
    return {
      title: '执着改写世界线的旅人',
      note: '你在 2015 年的宾馆夜里反复按下了那个抖动的选项。',
    }
  }
  if (input.pokedCount >= 12) {
    return {
      title: '路边彩蛋收藏家',
      note: '一路走一路戳，这片世界藏着的小心意都没逃过你的眼睛。',
    }
  }
  if (input.reachedMeadow && input.landmarksTotal > 0 && input.landmarksFound >= input.landmarksTotal) {
    return {
      title: '云之彼端全图鉴漫游者',
      note: '穿过风车、桃花与小家，你把这片 3D 旷野逛了个遍。',
    }
  }
  if (input.choice === 'sky') {
    return {
      title: '向天空起跳的纸飞机',
      note: '在 ADV 的分岔口，你选了起跳，去看了山那边的风。',
    }
  }
  if (input.choice === 'path') {
    return {
      title: '沿小路看风景的同行者',
      note: '不跳也能走到下一页——你用另一种走法写出了新剧情。',
    }
  }
  if (input.seaFound || input.birthSeen) {
    return {
      title: '逆流游回 1997 的探索者',
      note: '你没有急着向右，反而跳进海里找到了最初的海岸。',
    }
  }
  return {
    title: '迎风前行的同路人',
    note: '向右，然后向前——谢谢你陪这架纸飞机飞了一程。',
  }
}

export function buildJourneyTicket(input: JourneyTicketInput): JourneyTicketData {
  const persona = resolvePersona(input)
  const highlights: string[] = []

  if (input.refusedDecisionCount > 0)
    highlights.push(`在 2015 年倔强地点了 ${input.refusedDecisionCount} 次「继续去体检」`)
  if (input.choice === 'sky')
    highlights.push('在 ADV 分岔口选了「跳向天空」')
  else if (input.choice === 'path')
    highlights.push('在 ADV 分岔口选了「沿小路走」')
  if (input.everFrozeRiver)
    highlights.push('把小空调调到 16°C 冻住了河面')
  if (input.puppyAdopted)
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
  if (input.latestWish)
    highlights.push(`折了一架愿望纸飞机放飞天际`)

  if (highlights.length === 0)
    highlights.push('踏上了从海边小镇出发的云游航线')

  return {
    flightNo: 'YJ-2026',
    routeFrom: '海边小镇',
    routeTo: input.reachedMeadow ? '云之彼端' : '旷野途中',
    personaTitle: persona.title,
    personaNote: persona.note,
    worldline: input.worldline || '1.048596',
    durationText: formatDuration(input.activeSeconds),
    highlights: highlights.slice(0, 5),
    stats: {
      stars: `${input.starsEarned} / ${input.starsTotal}`,
      eggs: `${input.pokedCount}`,
      landmarks: `${input.landmarksFound} / ${input.landmarksTotal}`,
      wishes: `${input.wishesLaunched}`,
    },
    latestWish: input.latestWish,
    motto: '人生不是一场马拉松 · 愿你的下一条世界线也一样有趣',
    issuedDate: '2026.12',
  }
}

export function formatTicketSummary(ticket: JourneyTicketData): string {
  const lines = [
    `《云游记》旅途登机牌 · ${ticket.flightNo}`,
    `${ticket.routeFrom} ✈ ${ticket.routeTo}｜世界线 ${ticket.worldline}%`,
    `旅人称号：${ticket.personaTitle}`,
    ...ticket.highlights.map(item => `· ${item}`),
  ]
  if (ticket.latestWish)
    lines.push(`放飞愿望：「${ticket.latestWish}」`)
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
