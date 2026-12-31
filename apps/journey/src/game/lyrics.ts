export type LyricTrackId = 'trail' | 'climax'

export interface LyricCue {
  readonly time: number
  readonly text: string
}

export interface LyricTrack {
  readonly id: LyricTrackId
  readonly title: string
  readonly artist: string
  readonly cues: readonly LyricCue[]
}

export interface ActiveLyric {
  readonly trackId: LyricTrackId
  readonly title: string
  readonly artist: string
  readonly kind: 'title' | 'line'
  readonly text: string
  readonly key: string
}

const TIMESTAMP_RE = /\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g

export function parseLrc(raw: string): LyricCue[] {
  const cues: LyricCue[] = []
  for (const rawLine of raw.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith('{'))
      continue
    const times: number[] = []
    let lastIndex = 0
    TIMESTAMP_RE.lastIndex = 0
    let match = TIMESTAMP_RE.exec(line)
    while (match && match.index === lastIndex) {
      const minutes = Number(match[1])
      const seconds = Number(match[2])
      const frac = match[3]
      const fraction = frac
        ? Number(frac) / (frac.length === 1 ? 10 : frac.length === 2 ? 100 : 1000)
        : 0
      times.push(minutes * 60 + seconds + fraction)
      lastIndex = match.index + match[0].length
      match = TIMESTAMP_RE.exec(line)
    }
    if (!times.length)
      continue
    const text = line.slice(lastIndex).trim()
    for (const time of times)
      cues.push({ time, text })
  }
  cues.sort((a, b) => a.time - b.time)
  return cues
}

// Source: 泠鸢yousa - 航向你的海岛.lrc (NetEase Cloud Music), omitting JSON credit lines.
const TRAIL_LRC = `[00:01.60]
[00:16.35]淹没沙滩的海浪渐渐退潮
[00:23.65]海蟹匆忙探头伸展开双螯
[00:30.15]将白色帆船备好
[00:34.15]推向了浪涛
[00:37.44]桅杆上竖起红色的风标
[00:42.60]
[00:45.53]一段孤独的旅程充满烦恼
[00:52.35]海浪轻轻摇动船沿的绳套
[00:59.36]转动船舵随水飘摇
[01:03.16]烈日渐升高
[01:06.29]可我总怀念你那时的微笑
[01:12.36]
[01:13.85]将风帆转向前方去你的海岛
[01:20.85]偷乘船上的海鸥们梳理吹乱的羽毛
[01:28.59]蓝色青空一望无垠天气正好
[01:35.40]坐在船沿看远方岛礁
[01:38.91]双脚随涛声摇啊摇
[01:44.65]
[01:57.99]那个黝黑肤色少年的微笑
[02:05.30]捡拾各色花朵插满我鬓角
[02:12.20]采金色贝壳来炫耀
[02:15.89]微眯起眼角
[02:19.41]拉着风筝线在浅滩奔跑
[02:25.81]
[02:26.86]将风帆转向前方去你的海岛
[02:33.47]水中鱼儿跳跃腾空再回到海水怀抱
[02:41.36]拍碎的海浪水珠随阳光闪耀
[02:48.20]海鸥盘旋空中唱着歌
[02:51.52]我也撑帆随风舞蹈
[02:59.50]
[03:25.23]不知何时丢失沿途的航标
[03:31.89]航线偏移 风向无序
[03:35.26]指针失效
[03:39.59]这段苦旅既漫长 也无人依靠
[03:46.35]回头看向远方山峰
[03:49.81]被云围绕
[03:54.57]
[03:57.60]将风帆转向前方去你的海岛
[04:04.58]偷乘船上的海鸥们梳理吹乱的羽毛
[04:12.29]拍碎的海浪水珠随阳光闪耀
[04:18.77]坐在船沿看远方岛礁
[04:22.57]双脚随涛声摇啊摇
[04:29.17]`

// Source: Vicky宣宣 - 海市蜃楼.lrc (NetEase Cloud Music), omitting JSON & production credit lines.
const CLIMAX_LRC = `[00:05.683]想要写这一首歌
[00:10.954]关于海边和日落
[00:16.224]你牵着我 手 慢慢和我说
[00:21.496]当你回头就有我
[00:27.017]凡事都会有因果
[00:32.286]突然你就有了我
[00:37.556]你看着我 悄悄地说
[00:42.824]别生气别再执着
[00:47.088]我害怕你的眼睛某天变不熟悉
[00:52.860]像刚认识的我们
[00:58.129]当熟悉的旋律被人们忘记
[01:03.400]就像掉入了海底
[01:07.915]以前的我不懂什么是心跳
[01:13.190]也没有好好珍惜年少
[01:18.709]可能不该争吵 就拼命去奔跑
[01:24.732]就不要再去计较
[01:29.500]那天脑海里的旋律全忘掉
[01:34.769]哭泣说一切都好无聊
[01:40.290]可我第一眼看你就觉得忘不掉
[01:46.062]我不懂什么是心跳
[01:57.607]想要写这一首歌
[02:02.876]关于盛夏和烟火
[02:08.145]你牵着我 手 慢慢和我说
[02:13.662]当你回头就有我
[02:18.930]凡事都会有因果
[02:24.198]突然你就有了我
[02:29.717]你看着我 偷偷地说
[02:34.987]别生气别再执着
[02:39.015]我害怕那些往昔慢慢变不熟悉
[02:44.794]像刚认识的我们
[02:50.064]当熟悉的默契被忽略忘记
[02:55.334]它就坠入了海底
[03:05.379]以前的我不懂什么是心跳
[03:10.660]也没有好好珍惜年少
[03:16.178]可能不该争吵 就拼命去奔跑
[03:22.201]就不要再去计较
[03:26.717]那天脑海里的旋律全忘掉
[03:32.236]哭泣说一切都好无聊
[03:37.755]可我第一眼看你就觉得忘不掉
[03:43.528]我不懂什么是心跳
[03:48.296]穿越过几千光年之外的隧道
[03:53.818]有人让我珍惜年少
[03:58.837]从没有过争吵 就拼命去奔跑
[04:04.861]我本来不会计较
[04:09.378]那天脑海里的旋律全忘掉
[04:14.647]哭泣说一切都好无聊
[04:20.426]可我第一眼看你就觉得忘不掉
[04:26.197]我不懂什么是心跳
[04:31.466]我不懂什么是心跳`

export const lyricTracks: Record<LyricTrackId, LyricTrack> = {
  trail: {
    id: 'trail',
    title: '航向你的海岛',
    artist: '泠鸢yousa',
    cues: parseLrc(TRAIL_LRC),
  },
  climax: {
    id: 'climax',
    title: '海市蜃楼',
    artist: 'Vicky宣宣',
    cues: parseLrc(CLIMAX_LRC),
  },
}

export function resolveLyricAt(
  trackId: LyricTrackId,
  currentTime: number,
  maxLineDurationSec = 9,
): ActiveLyric | null {
  if (!Number.isFinite(currentTime) || currentTime < 0)
    return null
  const track = lyricTracks[trackId]
  const cues = track.cues
  if (!cues.length)
    return null

  let idx = -1
  let lo = 0
  let hi = cues.length - 1
  while (lo <= hi) {
    const mid = (lo + hi) >> 1
    if (cues[mid].time <= currentTime) {
      idx = mid
      lo = mid + 1
    }
    else {
      hi = mid - 1
    }
  }

  const active = idx >= 0 ? cues[idx] : undefined
  if (active && active.text) {
    if (currentTime - active.time > maxLineDurationSec)
      return null
    return {
      trackId,
      title: track.title,
      artist: track.artist,
      kind: 'line',
      text: active.text,
      key: `${trackId}:line:${idx}`,
    }
  }

  if (currentTime >= 0.6 && currentTime < 5.4) {
    let nextNonEmpty: LyricCue | undefined
    for (let i = Math.max(0, idx + 1); i < cues.length; i++) {
      if (cues[i].text) {
        nextNonEmpty = cues[i]
        break
      }
    }
    if (!nextNonEmpty || nextNonEmpty.time - currentTime >= 2.0) {
      return {
        trackId,
        title: track.title,
        artist: track.artist,
        kind: 'title',
        text: `${track.title} · ${track.artist}`,
        key: `${trackId}:title`,
      }
    }
  }

  return null
}
