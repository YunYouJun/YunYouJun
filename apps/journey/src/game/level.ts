export const start = -93
export const stations = {
  launch: -89,
  joystick: -85.75,
  theme: -83,
  cooling: -77.7,
  fan: -75,
  landing: -70.75,
  mirai: -66.6,
  advStart: -62.5,
  adv: -58.8,
  element: -56.6,
  notification: -53.4,
  travel: -49.65,
  forest: -44.6,
  badge: -41.35,
  bridgeStart: -39.65,
  bridgeEnd: -35.35,
  starters: -35,
  dark: -29.9,
  toggle: -26.85,
  blog: -23.85,
  page: -20.63,
  book: -18.9,
  cookStart: -16.1,
  cook: -8.65,
  manor: -6.4,
  kitchen: -3,
  yun: -0.8,
  reading: 4.35,
  diary: 6.15,
  games: 10.65,
  torch: 12.8,
  wechat: 17.1,
  envelope: 21.15,
  maintain: 25.5,
  template: 29.7,
  release: 32.7,
  fridge: 35.5,
  yearbook: 38.3,
  threshold: 44.8,
}

// Only these story actions require a jump. Both the path and the guided
// playback use the same take-off points as the on-screen prompts.
export const jumps = [
  { from: start, x: stations.launch, action: '放飞纸飞机' },
  { from: stations.element, x: stations.notification, action: '弹出通知' },
  { from: stations.forest, x: stations.badge, action: '点亮徽章' },
  { from: stations.dark, x: stations.toggle, action: '切换深色模式' },
  { from: stations.blog, x: stations.page, action: '翻开博客' },
  { from: stations.reading, x: stations.diary, action: '翻开小鸡日记' },
  { from: stations.games, x: stations.torch, action: '点燃火炬' },
  { from: stations.wechat, x: stations.envelope, action: '寄出红包' },
] as const

export const platforms = [
  [start - 7, stations.launch, 0],
  [stations.launch, stations.cooling, 0.88],
  [stations.cooling, stations.fan + 1, 0.38],
  [stations.landing, stations.notification, 0.24],
  [stations.notification, stations.travel, 0.93],
  [stations.travel, stations.badge, 0.24],
  [stations.badge, stations.bridgeStart, 0.87],
  [stations.bridgeEnd, stations.starters, 0.87],
  [stations.starters, stations.toggle, 0.24],
  [stations.toggle, stations.blog, 0.88],
  [stations.blog, stations.page, 0.24],
  [stations.page, stations.book + 1.51, 0.91],
  [stations.book + 1.51, stations.cookStart + 0.36, 0.53],
  [stations.cookStart + 0.36, stations.diary, 0.24],
  [stations.diary, stations.games - 0.95, 0.81],
  [stations.games - 0.95, stations.torch, 0.24],
  [stations.torch, stations.wechat - 1.6, 1.12],
  [stations.wechat - 1.6, stations.envelope, 0.24],
  [stations.envelope, stations.maintain, 0.99],
  [stations.maintain, stations.template, 0.65],
  [stations.template, 37.5, 0.24],
  [37.5, 46, 0],
] as const

export const stars = [
  { x: stations.joystick, y: 1.8 },
  { x: (stations.bridgeStart + stations.bridgeEnd) / 2, y: 1.85 },
  { x: stations.envelope + 2.65, y: 2.08 },
]

export const essay = '人生不是一场马拉松'
export const essayUrl = 'https://www.yunyoujun.cn/posts/life-is-not-a-marathon/'

// Dates refer to the event being narrated. In particular, a contribution
// is not the founding date of a project. Sources are in the journey README.
export const memories = [
  { x: start - 7, title: '2018  ·  纸飞机', text: '我是云游君。那年，我想让纸飞机飞进宇宙。' },
  { x: stations.launch, title: '2019.04  ·  虚拟摇杆', text: '游戏没做完，拆出来的摇杆倒先被别人用上了。' },
  { x: stations.theme, title: '2019.04  ·  Hexo Theme Yun', text: '想给博客换身衣服。我自己写了个主题，叫「云」。' },
  { x: stations.cooling, title: '2019.08  ·  云空调', text: '我用 React 做了台小空调。2021 年面试时，还演示了一遍。' },
  { x: stations.landing, title: '2020.04  ·  博客', text: '我写了一篇随笔。把标题折进纸飞机，等到了山顶再打开。' },
  { x: stations.mirai, title: '2020.06  ·  mirai-ts', text: '我写了一个 TypeScript 工具，让 QQ 机器人开口说话。' },
  { x: stations.advStart, title: '2020.10  ·  ADV.JS', text: '我做了个文字冒险引擎。跳起来，还是往前走？' },
  { x: stations.element, title: '2021.02  ·  Element Plus', text: '我给通知组件改了一处类型。屏幕那头，有人合并了我的 PR。' },
  { x: stations.travel, title: '2021.05  ·  腾讯云实习', text: '在智慧出行团队，我把汽车数据画成了一张张图表。' },
  { x: stations.forest, title: '2021.07  ·  蚂蚁森林实习', text: '我做了森林五周年活动，也让神奇动物徽章转了起来。' },
  { x: stations.starters, title: '2021.09–10  ·  Element Plus', text: '我改造了 Vite Starter，又建了 Nuxt Starter。选一个就能开工。' },
  { x: stations.dark, title: '2022.02  ·  Element Plus', text: '夜里看文档有点晃眼。我给文档加上了深色样式。' },
  { x: stations.blog, title: '2022.03  ·  Valaxy', text: '从写博客主题到写博客框架，这一次，我从头做了 Valaxy。' },
  { x: stations.cookStart, title: '2022.04  ·  Cook', text: '冰箱只剩番茄和鸡蛋。今天能做什么菜？' },
  { x: stations.manor, title: '2022.07  ·  蚂蚁庄园', text: '毕业后，我主要做蚂蚁庄园前端，给小鸡盖别墅、做年夜饭。' },
  { x: stations.yun, title: '2023.03.23  ·  你好，小云', text: '这天是小云的生日。她别着 Element Plus 发卡，来接我了。' },
  { x: stations.reading, title: '蚂蚁庄园  ·  小鸡日记', text: '我还做了小鸡 AI 日记。翻开它，每个人读到的故事都不一样。' },
  { x: stations.games, title: '2023.09  ·  杭州亚运', text: '我参与了开幕式数字点火，做了线下 AR 互动小程序。' },
  { x: stations.wechat, title: '2024.05  ·  微信红包封面', text: '到了微信，我开始做红包封面。把祝福装进去吧。' },
  { x: stations.maintain, title: '2025.05  ·  Element Plus', text: '做了几年维护者，我把大家的故事写进《开源项目的「死与新生」》。' },
  { x: stations.template, title: '2026.05  ·  ADV.JS', text: '加一个模板，让新的文字冒险从一行命令开始。' },
  { x: stations.release, title: '2026.10  ·  Valaxy 1.0', text: '写了四年，我的博客框架终于发了 1.0。' },
  { x: stations.fridge, title: '2026.11  ·  Cook', text: '这一次，给冰箱拍张照，就能在手机上记下食材。' },
  { x: stations.yearbook, title: '2026.12  ·  云游记', text: '八年后，我终于把自己的故事做成了游戏。' },
] as const

export const yearbook = [
  { month: '05', mark: 'adv', name: 'ADV.JS', text: '加了个模板，敲一行命令就能开始写文字冒险。', x: stations.adv - 2, href: 'https://github.com/YunYouJun/advjs' },
  { month: '10', mark: 'valaxy', name: 'Valaxy 1.0', text: '写了四年，我的博客框架终于发了 1.0 版。', x: stations.blog + 1.25, href: 'https://valaxy.site' },
  { month: '10', mark: 'element', name: 'Element Plus', text: '给滚动条加了渐隐效果，提示下面还有内容。', x: stations.element + 0.6, href: 'https://github.com/element-plus/element-plus/pull/24952' },
  { month: '11', mark: 'cook', name: 'Cook', text: '打开冰箱拍张照，就能在 iOS 版里记下食材。', x: stations.cookStart + 0.8, href: 'https://cook.yunle.fun' },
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
