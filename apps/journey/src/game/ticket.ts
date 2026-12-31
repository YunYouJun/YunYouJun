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

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth)
    return text
  const chars = [...text]
  while (chars.length > 1 && ctx.measureText(`${chars.join('')}…`).width > maxWidth)
    chars.pop()
  return `${chars.join('')}…`
}

export function renderTicketCanvas(ticket: JourneyTicketData): HTMLCanvasElement {
  const width = 1200
  const height = 630
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx)
    return canvas

  // Sky backdrop gradient.
  const sky = ctx.createLinearGradient(0, 0, width, height)
  sky.addColorStop(0, '#2773d8')
  sky.addColorStop(0.55, '#59aef0')
  sky.addColorStop(1, '#cbe7ff')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, width, height)

  // Soft decorative cloud puffs in backdrop.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.2)'
  for (const [cx, cy, r] of [[150, 90, 120], [1080, 110, 140], [190, 560, 150], [1010, 540, 170]]) {
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.fill()
  }

  const cardX = 56
  const cardY = 54
  const cardW = width - cardX * 2
  const cardH = height - cardY * 2
  const stubX = 838

  // Main warm paper card with soft shadow.
  ctx.save()
  ctx.shadowColor = 'rgba(11, 44, 84, 0.26)'
  ctx.shadowBlur = 32
  ctx.shadowOffsetY = 14
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 26)
  ctx.fillStyle = '#fcfaf2'
  ctx.fill()
  ctx.restore()

  // Clip card contents inside rounded corners.
  ctx.save()
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 26)
  ctx.clip()

  // Sky-blue header strip.
  const headGrad = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY)
  headGrad.addColorStop(0, '#164d8c')
  headGrad.addColorStop(0.65, '#1f6ec2')
  headGrad.addColorStop(1, '#33a3ee')
  ctx.fillStyle = headGrad
  ctx.fillRect(cardX, cardY, cardW, 78)

  ctx.fillStyle = '#ffffff'
  ctx.font = '700 26px "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif'
  ctx.fillText('云游记 · 旅途纪念登机牌', cardX + 38, cardY + 48)
  ctx.font = '600 18px ui-monospace, SFMono-Regular, Menlo, monospace'
  ctx.fillStyle = '#ffe597'
  ctx.textAlign = 'right'
  ctx.fillText(`FLIGHT ${ticket.flightNo} · ${ticket.issuedDate}`, stubX - 30, cardY + 46)
  ctx.fillText('BOARDING PASS', cardX + cardW - 34, cardY + 46)
  ctx.textAlign = 'left'

  // Route banner.
  ctx.fillStyle = '#183754'
  ctx.font = '700 44px "Kaiti SC", "STKaiti", "Songti SC", serif'
  ctx.fillText(ticket.routeFrom, cardX + 38, cardY + 150)
  ctx.fillText(ticket.routeTo, stubX - 216, cardY + 150)

  // Dashed flight arc + paper plane glyph between route endpoints.
  ctx.strokeStyle = '#6898c8'
  ctx.lineWidth = 2.5
  ctx.setLineDash([7, 7])
  ctx.beginPath()
  ctx.moveTo(cardX + 236, cardY + 136)
  ctx.quadraticCurveTo(cardX + 390, cardY + 96, stubX - 242, cardY + 136)
  ctx.stroke()
  ctx.setLineDash([])
  ctx.fillStyle = '#1c84ff'
  ctx.beginPath()
  ctx.moveTo(cardX + 412, cardY + 114)
  ctx.lineTo(cardX + 372, cardY + 106)
  ctx.lineTo(cardX + 384, cardY + 122)
  ctx.lineTo(cardX + 376, cardY + 134)
  ctx.closePath()
  ctx.fill()

  // Persona title + note.
  ctx.fillStyle = '#0e63bf'
  ctx.font = '700 14px "PingFang SC", sans-serif'
  ctx.fillText('TRAVELLER STAMP · 旅人称号', cardX + 38, cardY + 198)
  ctx.fillStyle = '#183754'
  ctx.font = '700 32px "Kaiti SC", "STKaiti", "Songti SC", serif'
  ctx.fillText(fitText(ctx, ticket.personaTitle, stubX - cardX - 80), cardX + 38, cardY + 238)
  ctx.fillStyle = '#4e657a'
  ctx.font = '500 17px "PingFang SC", sans-serif'
  ctx.fillText(fitText(ctx, ticket.personaNote, stubX - cardX - 80), cardX + 38, cardY + 269)

  // Highlights list.
  let y = cardY + 314
  ctx.fillStyle = '#24415b'
  ctx.font = '500 18px "PingFang SC", sans-serif'
  for (const line of ticket.highlights.slice(0, 4)) {
    ctx.fillStyle = '#33a3ee'
    ctx.beginPath()
    ctx.arc(cardX + 46, y - 6, 4.5, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#24415b'
    ctx.fillText(fitText(ctx, line, stubX - cardX - 104), cardX + 62, y)
    y += 30
  }

  // Optional wish ribbon.
  if (ticket.latestWish) {
    drawRoundedRect(ctx, cardX + 38, cardY + 422, stubX - cardX - 74, 46, 12)
    ctx.fillStyle = '#eef6ff'
    ctx.fill()
    ctx.strokeStyle = '#9ac8f2'
    ctx.lineWidth = 1.5
    ctx.stroke()
    ctx.fillStyle = '#16528c'
    ctx.font = '600 17px "PingFang SC", sans-serif'
    ctx.fillText(fitText(ctx, `愿望纸飞机：「${ticket.latestWish}」`, stubX - cardX - 108), cardX + 56, cardY + 451)
  }

  // Motto footer on main ticket.
  ctx.fillStyle = '#60768a'
  ctx.font = '500 15px "PingFang SC", sans-serif'
  ctx.fillText(ticket.motto, cardX + 38, cardY + cardH - 26)

  // Right stub subtle tint.
  ctx.fillStyle = '#f3f0e4'
  ctx.fillRect(stubX, cardY + 78, cardX + cardW - stubX, cardH - 78)

  // Perforated vertical tear line.
  ctx.strokeStyle = '#9baab8'
  ctx.lineWidth = 2
  ctx.setLineDash([8, 8])
  ctx.beginPath()
  ctx.moveTo(stubX, cardY + 78)
  ctx.lineTo(stubX, cardY + cardH)
  ctx.stroke()
  ctx.setLineDash([])

  // Stub stats.
  ctx.fillStyle = '#586d80'
  ctx.font = '700 13px ui-monospace, SFMono-Regular, Menlo, monospace'
  ctx.fillText('WORLDLINE 世界线', stubX + 30, cardY + 124)
  ctx.fillStyle = '#d96926'
  ctx.font = '700 32px ui-monospace, SFMono-Regular, Menlo, monospace'
  ctx.fillText(`${ticket.worldline}%`, stubX + 30, cardY + 162)

  const statRows: [string, string][] = [
    ['漫游时长', ticket.durationText],
    ['GitHub 成就', ticket.stats.stars],
    ['路边彩蛋', `${ticket.stats.eggs} 个`],
    ['旷野风景', ticket.stats.landmarks],
    ['愿望纸飞机', `${ticket.stats.wishes} 架`],
  ]
  let sy = cardY + 220
  for (const [label, value] of statRows) {
    ctx.fillStyle = '#607487'
    ctx.font = '500 15px "PingFang SC", sans-serif'
    ctx.fillText(label, stubX + 30, sy)
    ctx.fillStyle = '#183754'
    ctx.font = '700 17px ui-monospace, SFMono-Regular, Menlo, monospace'
    ctx.textAlign = 'right'
    ctx.fillText(value, cardX + cardW - 32, sy)
    ctx.textAlign = 'left'
    sy += 36
  }

  // Red archival "未完" stamp in stub bottom-right.
  ctx.save()
  ctx.translate(cardX + cardW - 78, cardY + cardH - 68)
  ctx.rotate(-0.14)
  drawRoundedRect(ctx, -28, -42, 56, 84, 8)
  ctx.strokeStyle = '#c43e33'
  ctx.lineWidth = 3.5
  ctx.stroke()
  ctx.fillStyle = '#c43e33'
  ctx.font = '700 28px "Kaiti SC", "STKaiti", "Songti SC", serif'
  ctx.textAlign = 'center'
  ctx.fillText('未', 0, -6)
  ctx.fillText('完', 0, 28)
  ctx.restore()

  ctx.restore()

  // Semicircle perforation notches outside clip.
  ctx.fillStyle = '#4091dc'
  for (const ny of [cardY, cardY + cardH]) {
    ctx.beginPath()
    ctx.arc(stubX, ny, 14, 0, Math.PI * 2)
    ctx.fill()
  }

  return canvas
}
