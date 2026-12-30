import { stations } from './level'

export const hairpins = {
  auto: '跟随路线',
  cloud: '云朵',
  element: 'Element Plus',
  adv: 'ADV.JS',
  valaxy: 'Valaxy',
  cook: 'Cook',
  heart: '爱心蛋',
  star: '星星',
  letter: '红包',
  plane: '纸飞机',
  home: '小屋',
  original: '原版',
  none: '摘下发卡',
} as const

export type HairpinChoice = keyof typeof hairpins
export type Hairpin = Exclude<HairpinChoice, 'auto'>
export const choices = Object.keys(hairpins) as HairpinChoice[]

// Look up by position, not by the last chapter unlocked. Revisiting an
// older project on foot or from the yearbook must restore its accessory.
const route: [number, Hairpin][] = [
  [stations.advStart, 'adv'],
  [stations.element, 'element'],
  [stations.travel, 'plane'],
  [stations.forest, 'star'],
  [stations.starters, 'element'],
  [stations.blog, 'valaxy'],
  [stations.cookStart, 'cook'],
  [stations.thesis, 'adv'],
  [stations.manor, 'heart'],
  [stations.yun, 'cloud'],
  [stations.reading, 'heart'],
  [stations.games, 'star'],
  [stations.wechat, 'letter'],
  [stations.maintain, 'cloud'],
  [stations.hospital, 'heart'],
  [stations.template, 'adv'],
  [stations.release, 'valaxy'],
  [stations.fridge, 'cook'],
  [stations.yearbook, 'plane'],
  [stations.threshold, 'home'],
]

export function pinAt(x: number): Hairpin {
  return route.findLast(([from]) => x >= from)?.[1] ?? 'plane'
}
