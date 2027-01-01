import {
  birthMemories,
  decisionStayedText,
  easterEggs,
  essay,
  interactables,
  landmarks,
  memories,
  memoryForForm,
  narrativeCopy,
  seaMemories,
  seaStart,
  start,
  stations,
  worldlineCopy,
} from '../game/level'

export interface JourneyScriptProgress {
  furthestX: number
  completed: boolean
  seaFound: boolean
  birthSeen: boolean
}

export interface JourneyScriptOptions extends Partial<JourneyScriptProgress> {
  includeSpoilers?: boolean
  includeEasterEggs?: boolean
}

export interface JourneyScriptStats {
  reachedChapters: number
  totalChapters: number
  truncated: boolean
}

export interface BuiltJourneyScript {
  source: string
  stats: JourneyScriptStats
}

function clean(text: string): string {
  return text.replace(/\s+/g, ' ').trim()
}

function pad(n: number): string {
  return String(n).padStart(2, '0')
}

function chapterAnchor(index: number): string {
  return `ch-${pad(index + 1)}`
}

function whenBlock(condition: string): string {
  return [
    '```yaml',
    'type: when',
    `condition: '${condition}'`,
    '```',
  ].join('\n')
}

function jumpBlock(target: string): string {
  return [
    '```yaml',
    'type: jump',
    `target: '${target}'`,
    '```',
  ].join('\n')
}

function formatEasterEgg(title: string, text: string): string {
  return `> ✦ 彩蛋 · ${clean(title)}：${clean(text)}`
}

function groupEasterEggs(reachedChapters: number) {
  const seaEggs: string[] = []
  const chapterEggs = new Map<number, string[]>()
  for (const item of interactables) {
    const egg = easterEggs[item.id]
    if (!egg)
      continue
    if (item.x < seaStart) {
      if (item.id === 'doraemon' || item.id === 'birth1997')
        continue
      seaEggs.push(formatEasterEgg(egg.title, egg.text))
      continue
    }
    let idx = 0
    for (let i = 0; i < memories.length; i++) {
      if (memories[i].x <= item.x)
        idx = i
      else
        break
    }
    if (idx >= reachedChapters)
      continue
    const list = chapterEggs.get(idx) ?? []
    list.push(formatEasterEgg(egg.title, egg.text))
    chapterEggs.set(idx, list)
  }
  return { seaEggs, chapterEggs }
}

/**
 * Dynamically generates a valid ADV.JS Markdown script (`journey.adv.md`)
 * directly from `copy.ts` so it never drifts from the live game text.
 */
export function buildJourneyScript(options: JourneyScriptOptions = {}): BuiltJourneyScript {
  const includeEasterEggs = options.includeEasterEggs !== false
  const unlockAll = Boolean(options.includeSpoilers || options.completed)
  const totalChapters = memories.length
  const furthestX = options.furthestX ?? start

  let reachedChapters = totalChapters
  if (!unlockAll) {
    let count = 0
    for (const entry of memories) {
      if (entry.x <= furthestX)
        count++
    }
    reachedChapters = Math.max(1, Math.min(totalChapters, count))
  }
  const truncated = !unlockAll && reachedChapters < totalChapters
  const { seaEggs, chapterEggs } = groupEasterEggs(reachedChapters)

  const blocks: string[] = []

  blocks.push([
    '## 云游记 · 向右，然后向前 {#prologue}',
    '',
    '> 《云游记》 · 向右，然后向前 · 非确定无限状态机',
    '',
    truncated
      ? `> 当前展示至已抵达的第 ${reachedChapters} / ${totalChapters} 章（防剧透）；点上方「展开全剧透」可查看完整剧本。`
      : `> 全篇共 ${totalChapters} 章主线记忆、分支选项、小云批注、路边彩蛋、世界线与旷野结局。`,
  ].join('\n'))

  if (unlockAll || options.birthSeen || options.seaFound) {
    const seaLines: string[] = [
      '## 1997 · 初始海岸与深海 {#sea-1997}',
      '',
      whenBlock('form == "xiaoyun"'),
      '',
      `@小云\n${clean(birthMemories.xiaoyun.text)}`,
      '',
      whenBlock('form != "xiaoyun"'),
      '',
      `@云游君\n${clean(birthMemories.traveller.text)}`,
      '',
      whenBlock('seaFound == true'),
      '',
      `@云游君\nAll at sea. · ${clean(seaMemories.traveller.text)}`,
    ]
    if (includeEasterEggs) {
      for (const eggLine of seaEggs)
        seaLines.push('', eggLine)
    }
    blocks.push(seaLines.join('\n'))
  }

  for (let i = 0; i < reachedChapters; i++) {
    const entry = memories[i]
    const yun = memoryForForm(i, true)
    const section: string[] = [
      `## ${pad(i + 1)}. ${clean(entry.title)} {#${chapterAnchor(i)}}`,
      '',
      `@云游君\n${clean(entry.text)}`,
    ]

    if (entry.x === stations.cookStart) {
      section.push('', whenBlock('cooked == true'), '', `@云游君\n${clean(narrativeCopy.cooked)}`)
    }
    else if (entry.x === stations.wechat) {
      section.push('', whenBlock('posted == true'), '', `@云游君\n${clean(narrativeCopy.posted)}`)
    }

    if (yun.text !== entry.text) {
      section.push('', whenBlock('form == "xiaoyun"'), '', `@小云\n${clean(yun.text)}`)
    }

    if (includeEasterEggs) {
      for (const eggLine of chapterEggs.get(i) ?? [])
        section.push('', eggLine)
    }

    if (entry.x === stations.decision) {
      section.push(
        '',
        `- [${clean(narrativeCopy.decision.tryGo)}](#ch-decision-refuse)`,
        '',
        '  ```yaml',
        '  id: decision-try-go',
        '  ```',
        '',
        `- [${clean(narrativeCopy.decision.stay)}](#ch-decision-stay)`,
        '',
        '  ```yaml',
        '  id: decision-stay',
        '  ```',
      )
      blocks.push(section.join('\n'))
      blocks.push([
        '## 2015 · 无法读档 {#ch-decision-refuse}',
        '',
        `> ${clean(narrativeCopy.decision.whisper)}`,
      ].join('\n'))
      blocks.push([
        '## 2015 · 留下来 {#ch-decision-stay}',
        '',
        `@云游君\n${clean(decisionStayedText)}`,
      ].join('\n'))
      continue
    }

    if (entry.x === stations.advStart) {
      const nextAnchor = i + 1 < reachedChapters
        ? chapterAnchor(i + 1)
        : (truncated ? 'to-be-continued' : 'meadow-ending')
      section.push(
        '',
        '- [选择天空](#ch-adv-sky)',
        '',
        '  ```yaml',
        '  id: adv-sky',
        '  actions:',
        '    - type: variables/set',
        '      key: routeChoice',
        '      value: sky',
        '  ```',
        '',
        '- [沿着小路](#ch-adv-path)',
        '',
        '  ```yaml',
        '  id: adv-path',
        '  actions:',
        '    - type: variables/set',
        '      key: routeChoice',
        '      value: path',
        '  ```',
      )
      blocks.push(section.join('\n'))
      blocks.push([
        '## ADV.JS · 天空分支 {#ch-adv-sky}',
        '',
        `@云游君\n${clean(narrativeCopy.advChoice.sky)}`,
        '',
        jumpBlock(`#${nextAnchor}`),
      ].join('\n'))
      blocks.push([
        '## ADV.JS · 小路分支 {#ch-adv-path}',
        '',
        `@云游君\n${clean(narrativeCopy.advChoice.path)}`,
      ].join('\n'))
      continue
    }

    blocks.push(section.join('\n'))
  }

  if (truncated) {
    blocks.push([
      '## 旅途未完 {#to-be-continued}',
      '',
      `> 前方还有 ${totalChapters - reachedChapters} 段旅程与旷野结局尚未抵达。继续向右走，或点上方「展开全剧透」查看完整剧本。`,
    ].join('\n'))
  }
  else {
    const endingLines: string[] = [
      `## 旷野 · ${clean(essay)} {#meadow-ending}`,
      '',
      `> 纸飞机飞向天空，云游记的旅途展开成一片旷野——《${clean(essay)}》`,
    ]
    for (const landmark of landmarks)
      endingLines.push('', `@云游君\n${clean(landmark.title)}：${clean(landmark.text)}`)
    blocks.push(endingLines.join('\n'))

    const worldlineLines: string[] = ['## 世界线收束 · 1.048596% {#worldlines}']
    for (const key of ['pilot', 'choice', 'future'] as const) {
      const entry = worldlineCopy[key]
      worldlineLines.push(
        '',
        `@云游君\n${clean(entry.traveller.title)}：${clean(entry.traveller.text)}`,
        '',
        whenBlock('form == "xiaoyun"'),
        '',
        `@小云\n${clean(entry.xiaoyun.text)}`,
      )
    }
    blocks.push(worldlineLines.join('\n'))
  }

  blocks.push([
    '## 落幕 {#epilogue}',
    '',
    '```yaml',
    'type: end',
    '```',
  ].join('\n'))

  return {
    source: blocks.join('\n\n'),
    stats: {
      reachedChapters,
      totalChapters,
      truncated,
    },
  }
}
