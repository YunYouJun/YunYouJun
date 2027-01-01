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

export interface ScreenPromptLayout {
  interactX: number
  interactY: number
  heroX: number
  heroY: number
}

export function layoutScreenPrompts(
  anchors: FrameAnchors,
  opts: { hasInteract: boolean, hasBubble: boolean, compact: boolean },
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

  const heroX = clamp(rawHx, bubblePadX, Math.max(bubblePadX, width - bubblePadX))
  let heroY = clamp(rawHy, bubbleTop, bubbleBottom)

  if (opts.hasInteract && opts.hasBubble) {
    const minDx = opts.compact ? 140 : 175
    if (Math.abs(interactX - heroX) < minDx && Math.abs(interactY - heroY) < 72)
      heroY = clamp(interactY - 64, bubbleTop, bubbleBottom)
  }

  return { interactX, interactY, heroX, heroY }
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
