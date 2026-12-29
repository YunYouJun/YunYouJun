export const start = -44
export const stations = {
  launch: -40,
  joystick: -36.75,
  advStart: -33.8,
  adv: -30.1,
  fan: -25,
  landing: -20.75,
  badge: -17.25,
  bridgeStart: -15.55,
  bridgeEnd: -11.25,
  blog: -10.85,
  page: -7.63,
  book: -5.9,
  cookStart: -3.1,
  cook: 4.35,
  manor: 6.6,
  kitchen: 10,
  reading: 11.85,
  diary: 13.2,
  yun: 18.45,
  games: 22.45,
  torch: 24.6,
  wechat: 28.9,
  envelope: 32.95,
  yearbook: 38.3,
  threshold: 44.8,
}

// Only these story actions require a jump. Both the path and the guided
// playback use the same take-off points as the on-screen prompts.
export const jumps = [
  { from: start, x: stations.launch, action: '放飞纸飞机' },
  { from: stations.landing, x: stations.badge, action: '点亮徽章' },
  { from: stations.blog, x: stations.page, action: '翻开博客' },
  { from: stations.reading, x: stations.diary, action: '翻开小鸡日记' },
  { from: stations.games, x: stations.torch, action: '点燃火炬' },
  { from: stations.wechat, x: stations.envelope, action: '寄出红包' },
] as const

export const platforms = [
  [start - 7, stations.launch, 0],
  [stations.launch, -27.7, 0.88],
  [-27.7, stations.fan + 1, 0.38],
  [stations.landing, stations.badge, 0.24],
  [stations.badge, stations.bridgeStart, 0.87],
  [stations.bridgeEnd, stations.blog, 0.87],
  [stations.blog, stations.page, 0.24],
  [stations.page, -4.39, 0.91],
  [-4.39, -2.74, 0.53],
  [-2.74, stations.diary, 0.24],
  [stations.diary, 16.65, 0.81],
  [16.65, stations.torch, 0.24],
  [stations.torch, 27.3, 1.12],
  [27.3, stations.envelope, 0.24],
  [stations.envelope, 37.5, 0.99],
  [37.5, 39.8, 0.65],
  [39.8, 46, 0],
] as const

export const stars = [
  { x: stations.joystick, y: 1.8 },
  { x: (stations.bridgeStart + stations.bridgeEnd) / 2, y: 1.85 },
  { x: 35.6, y: 2.08 },
]

export const memories = [
  { x: start - 7, title: '2018  ·  纸飞机', text: '我是云游君。那年，我想让纸飞机飞进宇宙。' },
  { x: stations.launch, title: '2018  ·  开源的起点', text: '游戏没做完，开源的摇杆却有人用上了。' },
  { x: stations.advStart, title: '2020  ·  ADV.JS', text: '我做了个文字冒险引擎。跳起来，还是往前走？' },
  { x: -27.7, title: '2021  ·  云空调', text: '面试聊起 React，我打开了云空调。' },
  { x: stations.landing, title: '2021.07  ·  蚂蚁森林', text: '实习时，我做了森林五周年活动和神奇动物徽章动效。' },
  { x: stations.blog, title: '2022.03  ·  Valaxy', text: '写博客写着写着，我也写了一个博客框架。' },
  { x: stations.cookStart, title: '2022.04  ·  Cook', text: '冰箱只剩番茄和鸡蛋。今天能做什么菜？' },
  { x: stations.manor, title: '2022.07  ·  蚂蚁庄园', text: '毕业后，我主要做蚂蚁庄园前端，给小鸡盖别墅、做年夜饭。' },
  { x: stations.reading, title: '蚂蚁庄园  ·  小鸡日记', text: '我还做了小鸡 AI 日记。每个人翻开的故事都不一样。' },
  { x: stations.yun, title: '2023.03.23  ·  你好，小云', text: '从这天起，小云可以替我在虚拟世界里发声。' },
  { x: stations.games, title: '2023.09  ·  杭州亚运', text: '我参与了开幕式数字点火，做了线下 AR 互动小程序。' },
  { x: stations.wechat, title: '2024.05  ·  微信红包封面', text: '到了微信，我开始做红包封面。把祝福装进去吧。' },
  { x: stations.yearbook, title: '2026  ·  云游记', text: '八年后，我终于把自己的故事做成了游戏。' },
] as const

// Dates here describe what changed in 2026. The stops on the path mark
// the much earlier beginnings of the same projects.
export const yearbook = [
  { month: '05', mark: 'adv', name: 'ADV.JS', text: '加了个模板，敲一行命令就能开始写文字冒险。', x: stations.adv - 2, href: 'https://github.com/YunYouJun/advjs' },
  { month: '10', mark: 'valaxy', name: 'Valaxy 1.0', text: '写了四年，我的博客框架终于发了 1.0 版。', x: -9.6, href: 'https://valaxy.site' },
  { month: '11', mark: 'cook', name: 'Cook', text: '打开冰箱拍张照，就能在 iOS 版里记下食材。', x: -2.3, href: 'https://cook.yunle.fun' },
  { month: '12', mark: 'cloud', name: '小云', text: '把小云的 3D 模型收进 yun，带她走进《云游记》。', x: stations.yun + 1, href: 'https://github.com/YunYouJun/yun/tree/main/models/xiaoyun' },
] as const

export const fieldStart = 49.6
export const viewDirection = Math.PI / 2
export const trailFacing = Math.PI / 2 - 0.46
export const landmarks = [
  { id: 'house', x: 69, z: 12, radius: 2.7, title: '小屋', text: '想在老家盖一栋自己的房子，拉上宽带，养鸡养鸭。' },
  { id: 'mill', x: 88, z: -23, radius: 1.55, title: '风车', text: '希望能成为一个有趣的人。' },
  { id: 'peach', x: 70, z: 18.5, radius: 0.65, title: '桃花', text: '希望能创造出可以成为他人回忆的事物。' },
] as const

export function clamp(n: number, min = 0, max = 1) {
  return Math.max(min, Math.min(max, n))
}

export function smooth(n: number) {
  const t = clamp(n)
  return t * t * (3 - 2 * t)
}

export function floorAt(x: number, bridge: number) {
  if (x >= stations.bridgeStart && x < stations.bridgeEnd) {
    const t = (x - stations.bridgeStart) / (stations.bridgeEnd - stations.bridgeStart)
    return t <= bridge && bridge > 0 ? 0.87 + 0.24 * Math.sin(t * Math.PI) : -Infinity
  }
  return platforms.find(([left, right]) => x >= left && x < right)?.[2] ?? -Infinity
}

// The first few metres are flush with the end of the platform. The same
// height function is used for the triangulated meadow and the player's feet.
export function hill(x: number, z: number) {
  const d = x - fieldStart
  const rolling = 0.65 * Math.sin(d * 0.21 + z * 0.06)
    + 0.5 * Math.cos(z * 0.3 - 0.6)
    + 0.27 * Math.sin(d * 0.28 + z * 0.21)
  const slope = Math.min(3.4, Math.abs(z * 0.13)) - d * 0.097 - 4.6 * smooth((d - 33) / 33)
  const wings = smooth((Math.abs(z) - 1.2) / 7.6) * (1 - smooth((x - 51) / 12))
  return (rolling + slope) * smooth((x - 51) / 13) - 2.69 * wings
}

export function ground(x: number, z: number) {
  if (x < 62)
    return hill(x, z)
  const home = landmarks[0]
  const edge = Math.hypot(x - home.x, z - home.z)
  const flat = hill(home.x, home.z)
  return edge > 7 ? hill(x, z) : flat + (hill(x, z) - flat) * smooth((edge - 4) / 3)
}
