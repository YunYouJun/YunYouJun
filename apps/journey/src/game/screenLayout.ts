import type { ActiveEgg, Journey } from './journey'
import { clamp } from './layout'

export interface ScreenAnchor {
  x: number
  y: number
  visible: boolean
}

export interface FrameAnchors {
  interact: ScreenAnchor
  hero: ScreenAnchor
  wish: ScreenAnchor
  width: number
  height: number
}

export type EggDisplayMode = 'bubble' | 'card'
export type EggCategory = 'story' | 'couplet' | 'achievement' | 'divergence'

export interface EggDisplayMeta {
  mode: EggDisplayMode
  category: EggCategory
  stamp: string
}

export function resolveEggDisplay(
  egg: ActiveEgg | undefined,
  eggId: Journey['eggId'],
): EggDisplayMeta | null {
  if (!egg)
    return null
  if (egg.couplet || eggId === 'couplets')
    return { mode: 'card', category: 'couplet', stamp: 'AI 春联' }
  if (eggId === 'divergenceMeter')
    return { mode: 'card', category: 'divergence', stamp: '世界线观测' }
  if (eggId === 'arctic' || eggId === 'pullShark' || eggId === 'starstruck')
    return { mode: 'card', category: 'achievement', stamp: 'GitHub 成就' }
  if (egg.href || egg.links?.length)
    return { mode: 'card', category: 'story', stamp: '云游明信片' }
  if ([...egg.text].length > 46)
    return { mode: 'card', category: 'story', stamp: '旅途手记' }
  return { mode: 'bubble', category: 'story', stamp: '' }
}

export function formatStoryCardTitle(title: string, stamp: string): string {
  const trimmedStamp = stamp.trim()
  if (!trimmedStamp)
    return title
  const prefix = `${trimmedStamp} · `
  if (!title.startsWith(prefix))
    return title
  const stripped = title.slice(prefix.length).trim()
  return stripped || title
}

export type StoryCardMode = 'hidden' | 'compact' | 'expanded'
export type StoryCardUserMode = 'auto' | 'compact' | 'expanded'
export type StoryCardDock = 'reading-slot' | 'top-right' | 'top-right-beside-actions'

export interface HudReadingInput {
  viewportWidth: number
  viewportHeight: number
  coarsePointer: boolean
  meadow: boolean
  inHome: boolean
  playback: boolean
  showStoryCard: boolean
  storyCategory: EggCategory | null
  storyUserMode: StoryCardUserMode
  hasMandatoryMemoryControls: boolean
  hasQuickActions: boolean
  toolsBottom?: number
  toolsRowBottom?: number
  quickActionsWidth?: number
  narrativeRight?: number
  heroHeadY?: number | null
}

export interface HudReadingState {
  compactViewport: boolean
  storyMode: StoryCardMode
  storyDock: StoryCardDock
  yieldMemory: boolean
  collapseTitle: boolean
  suppressPostcard: boolean
}

export function resolveHudReadingState(input: HudReadingInput): HudReadingState {
  const shortLandscape = input.viewportHeight <= 520 && input.viewportWidth >= 700
  const compactViewport
    = input.viewportWidth <= 720
      || input.viewportHeight <= 520
      || (input.coarsePointer && input.viewportWidth <= 900 && input.viewportHeight > input.viewportWidth)

  let storyMode: StoryCardMode = 'hidden'
  if (input.showStoryCard && input.storyCategory) {
    if (input.storyUserMode === 'expanded')
      storyMode = 'expanded'
    else if (input.storyUserMode === 'compact')
      storyMode = 'compact'
    else if (input.hasMandatoryMemoryControls)
      storyMode = 'compact'
    else if (input.playback && input.storyCategory === 'achievement')
      storyMode = 'compact'
    else
      storyMode = 'expanded'
  }

  if (storyMode === 'hidden') {
    return {
      compactViewport,
      storyMode,
      storyDock: 'reading-slot',
      yieldMemory: false,
      collapseTitle: false,
      suppressPostcard: false,
    }
  }

  // Short wide landscape: keep narrative top-left and story card top-right side-by-side
  // when there is readable vertical room below tools; otherwise move beside actions or reading-slot.
  if (shortLandscape) {
    const rightPad = clamp(input.viewportWidth * 0.019, 16, 52)
    const topPad = Math.max(9, input.viewportHeight * 0.022)
    const minCardHeight = storyMode === 'compact' ? 40 : 112
    const toolsBottom = input.toolsBottom ?? (topPad + (input.hasQuickActions ? 120 : 48))
    const maxBottom = input.viewportHeight - 82
    if (toolsBottom + minCardHeight <= maxBottom) {
      return {
        compactViewport,
        storyMode,
        storyDock: 'top-right',
        yieldMemory: false,
        collapseTitle: false,
        suppressPostcard: input.meadow && storyMode === 'expanded',
      }
    }
    if (input.hasQuickActions) {
      const toolsRowBottom = input.toolsRowBottom ?? (topPad + 48)
      const quickActionsWidth = input.quickActionsWidth ?? 160
      const cardWidth = Math.min(input.viewportWidth * 0.36, 300)
      const narrativeRight = input.narrativeRight ?? input.viewportWidth * 0.46
      const besideLeftEdge = input.viewportWidth - rightPad - quickActionsWidth - 12 - cardWidth
      if (besideLeftEdge >= narrativeRight + 12 && toolsRowBottom + minCardHeight <= maxBottom) {
        return {
          compactViewport,
          storyMode,
          storyDock: 'top-right-beside-actions',
          yieldMemory: false,
          collapseTitle: false,
          suppressPostcard: input.meadow && storyMode === 'expanded',
        }
      }
    }
    return {
      compactViewport,
      storyMode,
      storyDock: 'reading-slot',
      yieldMemory: storyMode === 'expanded' && !input.meadow && !input.inHome && !input.hasMandatoryMemoryControls,
      collapseTitle: true,
      suppressPostcard: input.meadow && storyMode === 'expanded',
    }
  }

  // Portrait / narrow compact: single normal-flow sky slot beneath measured tools.
  if (compactViewport) {
    const isExpanded = storyMode === 'expanded'
    return {
      compactViewport,
      storyMode,
      storyDock: 'reading-slot',
      yieldMemory: isExpanded && !input.meadow && !input.inHome,
      collapseTitle: isExpanded
        ? (input.viewportHeight <= 700 || input.hasQuickActions)
        : (input.viewportHeight <= 640 || input.hasQuickActions),
      suppressPostcard: isExpanded,
    }
  }

  // Desktop: always dock inside upper sky band (never bottom-right, where reverse walk places the hero).
  const rightPad = clamp(input.viewportWidth * 0.019, 16, 52)
  const topPad = Math.max(14, input.viewportHeight * 0.022)
  const estimatedCardHeight = storyMode === 'compact' ? 44 : 155
  const toolsBottom = input.toolsBottom ?? (topPad + (input.hasQuickActions ? 132 : 56))
  const heroSafeCeiling = input.heroHeadY != null ? input.heroHeadY - 24 : input.viewportHeight * 0.48
  const canDockTopRight = toolsBottom + estimatedCardHeight <= heroSafeCeiling

  if (canDockTopRight) {
    return {
      compactViewport,
      storyMode,
      storyDock: 'top-right',
      yieldMemory: false,
      collapseTitle: false,
      suppressPostcard: false,
    }
  }

  if (input.hasQuickActions) {
    const toolsRowBottom = input.toolsRowBottom ?? (topPad + 56)
    const quickActionsWidth = input.quickActionsWidth ?? 176
    const cardWidth = Math.min(input.viewportWidth * 0.34, 320)
    const narrativeRight = input.narrativeRight ?? input.viewportWidth * 0.48
    const besideLeftEdge = input.viewportWidth - rightPad - quickActionsWidth - 12 - cardWidth
    const fitsHorizontally = besideLeftEdge >= narrativeRight + 16
    const fitsVertically = toolsRowBottom + estimatedCardHeight <= heroSafeCeiling
    if (fitsHorizontally && fitsVertically) {
      return {
        compactViewport,
        storyMode,
        storyDock: 'top-right-beside-actions',
        yieldMemory: false,
        collapseTitle: false,
        suppressPostcard: false,
      }
    }
  }

  const fallbackYield = storyMode === 'expanded' && !input.meadow && !input.inHome && !input.hasMandatoryMemoryControls
  return {
    compactViewport,
    storyMode,
    storyDock: 'reading-slot',
    yieldMemory: fallbackYield,
    collapseTitle: false,
    suppressPostcard: input.meadow && storyMode === 'expanded',
  }
}

export interface AvoidRect {
  right: number
  bottom: number
}

export interface BubbleSize {
  width: number
  height: number
}

export interface ScreenPromptLayout {
  interactX: number
  interactY: number
  heroX: number
  heroY: number
  bubbleDetached: boolean
}

export function layoutScreenPrompts(
  anchors: FrameAnchors,
  opts: {
    hasInteract: boolean
    hasBubble: boolean
    compact: boolean
    avoidRect?: AvoidRect | null
    bubbleSize?: BubbleSize | null
  },
): ScreenPromptLayout {
  const { width, height } = anchors
  const padX = clamp(opts.compact ? 84 : 112, 48, width * 0.34)
  const topSafe = Math.max(opts.compact ? 88 : 96, height * 0.14)
  const bottomSafe = height - Math.max(opts.compact ? 104 : 96, height * 0.16)

  const rawIx = anchors.interact.visible
    ? anchors.interact.x
    : (anchors.hero.visible ? anchors.hero.x : width * 0.5)
  const rawIy = anchors.interact.visible
    ? anchors.interact.y
    : (anchors.hero.visible ? anchors.hero.y : bottomSafe)

  const maxInteractY = Math.max(topSafe, bottomSafe)
  const interactX = clamp(rawIx, padX, Math.max(padX, width - padX))
  let interactY = clamp(rawIy, topSafe, maxInteractY)

  const bubblePadX = clamp(opts.compact ? 116 : 155, 64, width * 0.42)
  const bubbleTop = Math.min(bottomSafe, topSafe + 34)
  const bubbleBottom = Math.max(bubbleTop, bottomSafe - 8)
  const rawHx = anchors.hero.visible ? anchors.hero.x : width * 0.5
  const rawHy = anchors.hero.visible ? anchors.hero.y : height * 0.45

  // Lift floating [E] prompt above the hero's head when the prop projects onto their face.
  if (anchors.interact.visible && anchors.hero.visible) {
    const faceHalfW = opts.compact ? 64 : 86
    const faceDownH = opts.compact ? 105 : 140
    if (
      Math.abs(interactX - anchors.hero.x) < faceHalfW
      && interactY > anchors.hero.y - 12
      && interactY < anchors.hero.y + faceDownH
    ) {
      interactY = clamp(anchors.hero.y - 14, topSafe, maxInteractY)
    }
  }

  let heroX = clamp(rawHx, bubblePadX, Math.max(bubblePadX, width - bubblePadX))
  let heroY = clamp(rawHy, bubbleTop, bubbleBottom)

  if (opts.hasInteract && opts.hasBubble) {
    const minDx = opts.compact ? 140 : 175
    if (Math.abs(interactX - heroX) < minDx && Math.abs(interactY - heroY) < 72)
      heroY = clamp(interactY - 64, bubbleTop, bubbleBottom)
  }

  let bubbleDetached = false
  if (opts.hasBubble && opts.avoidRect && opts.avoidRect.right > 0 && opts.avoidRect.bottom > 0) {
    const halfW = opts.bubbleSize?.width ? opts.bubbleSize.width / 2 : (opts.compact ? 128 : 168)
    const estH = opts.bubbleSize?.height || (opts.compact ? 94 : 108)
    const gap = 12
    const overlapsCard = heroX - halfW < opts.avoidRect.right + gap && heroY - estH < opts.avoidRect.bottom + gap
    if (overlapsCard) {
      const minSafeY = opts.avoidRect.bottom + gap + estH
      const maxClearY = opts.hasInteract && Math.abs(interactX - heroX) < (opts.compact ? 140 : 175)
        ? interactY - 46
        : bubbleBottom
      if (minSafeY <= maxClearY && minSafeY <= bubbleBottom) {
        heroY = minSafeY
      }
      else {
        const rightTargetX = opts.avoidRect.right + gap + halfW
        const maxX = Math.max(bubblePadX, width - bubblePadX)
        if (rightTargetX <= maxX) {
          heroX = rightTargetX
          bubbleDetached = Math.abs(heroX - rawHx) > halfW * 0.55
        }
        else {
          heroY = clamp(minSafeY, bubbleTop, bubbleBottom)
          bubbleDetached = true
        }
      }
    }
  }

  return { interactX, interactY, heroX, heroY, bubbleDetached }
}

export function layoutWishRibbon(
  anchor: ScreenAnchor,
  width: number,
  height: number,
  progress: number,
): { x: number, y: number } {
  const padX = clamp(150, 72, width * 0.42)
  const topSafe = Math.max(76, height * 0.14)
  const bottomSafe = height - Math.max(120, height * 0.24)
  if (anchor.visible) {
    return {
      x: clamp(anchor.x, padX, Math.max(padX, width - padX)),
      y: clamp(anchor.y - 34, topSafe, Math.max(topSafe, bottomSafe)),
    }
  }
  const p = clamp(progress)
  const arcX = width * (0.24 + 0.52 * p)
  const arcY = height * (0.36 - 0.14 * Math.sin(p * Math.PI))
  return {
    x: clamp(arcX, padX, Math.max(padX, width - padX)),
    y: clamp(arcY, topSafe, Math.max(topSafe, bottomSafe)),
  }
}
