export interface PaperPlaneMessage {
  text: string
  from?: string
}

export const PAPER_PLANE_PRESETS = [
  '刚才走到一半，想起你了。给你也折了一架。',
  '上次说「改天吃饭」，一直没挑好是哪天。这周末呢？',
  '希望你今天回到家的时候，天还亮着。',
] as const

export const MAX_PLANE_TEXT = 60
export const MAX_PLANE_FROM = 12

// Strip ASCII control characters so pasted links never inject invisible formatting.
// eslint-disable-next-line no-control-regex
const CONTROL_CHARS_RE = /[\u0000-\u001F\u007F]/g

function collapseAndCap(raw: string, maxLen: number): string {
  const cleaned = raw.replace(CONTROL_CHARS_RE, ' ').replace(/\s+/g, ' ').trim()
  return [...cleaned].slice(0, maxLen).join('')
}

export function sanitizePlaneText(raw: string): string {
  return collapseAndCap(raw, MAX_PLANE_TEXT)
}

export function sanitizePlaneFrom(raw: string): string {
  return collapseAndCap(raw, MAX_PLANE_FROM)
}

export function encodePaperPlaneHash(msg: PaperPlaneMessage): string {
  const text = sanitizePlaneText(msg.text)
  if (!text)
    return ''
  const params = new URLSearchParams()
  params.set('plane', text)
  const from = msg.from ? sanitizePlaneFrom(msg.from) : ''
  if (from)
    params.set('from', from)
  return `#${params.toString()}`
}

export function parsePaperPlaneHash(hash: string): PaperPlaneMessage | null {
  if (!hash || typeof hash !== 'string')
    return null
  const raw = hash.startsWith('#') ? hash.slice(1) : hash
  if (!raw || !raw.includes('plane='))
    return null
  try {
    const params = new URLSearchParams(raw)
    const rawText = params.get('plane')
    if (!rawText)
      return null
    const text = sanitizePlaneText(rawText)
    if (!text)
      return null
    const rawFrom = params.get('from')
    const from = rawFrom ? sanitizePlaneFrom(rawFrom) : ''
    return from ? { text, from } : { text }
  }
  catch {
    return null
  }
}

export const PUBLIC_JOURNEY_URL = 'https://journey.yunyoujun.cn/'

export function buildPaperPlaneUrl(currentHref: string, msg: PaperPlaneMessage): string {
  const hash = encodePaperPlaneHash(msg)
  if (!hash)
    return ''
  try {
    const parsed = new URL(currentHref)
    const isHttp = parsed.protocol === 'http:' || parsed.protocol === 'https:'
    const url = isHttp ? parsed : new URL(PUBLIC_JOURNEY_URL)
    url.searchParams.delete('preview')
    url.searchParams.delete('autoplay')
    url.searchParams.delete('clean')
    url.searchParams.delete('fold')
    url.hash = hash.slice(1)
    return url.toString()
  }
  catch {
    return `${PUBLIC_JOURNEY_URL}${hash}`
  }
}
