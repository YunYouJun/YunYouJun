import type { Journey } from './journey'
import { decisionStayedText, githubAchievements, landmarks, stars, start, stations } from './level'

const reached = (x: number) => (game: Journey) => game.furthest >= x

export const souvenirs = [
  {
    id: 'windmill',
    title: '海风纸风车',
    year: '海边小镇',
    x: start,
    icon: 'windmill',
    note: '把风车举高一点。离海再远，转起来还是小镇上的风。',
    unlocked: () => true,
  },
  {
    id: 'cassette',
    title: '英语听力磁带',
    year: '2014',
    x: stations.exam,
    icon: 'cassette',
    note: '倒回去，再听一遍。差的那两分，让我拐了个弯，去了海边读大学。',
    unlocked: reached(stations.exam),
  },
  {
    id: 'memo',
    title: '宾馆便签',
    year: '2015',
    x: stations.decision,
    icon: 'memo',
    note: decisionStayedText,
    unlocked: (game: Journey) => game.stayed || game.furthest >= stations.decision,
  },
  {
    id: 'hamster',
    title: '《仓鼠》手稿',
    year: '2017',
    x: stations.hamster,
    icon: 'hamster',
    note: '在稿纸上画了个滚轮。写到下一篇，它就成了仓鼠脚下的一颗恒星。',
    unlocked: reached(stations.hamster),
  },
  {
    id: 'plane',
    title: '宇宙纸飞机',
    year: '2018',
    x: stations.plane,
    icon: 'plane',
    note: '机翼上写着游戏的第一个愿望。飞出大气层，去宇宙里看看。',
    unlocked: reached(stations.plane),
  },
  {
    id: 'joystick',
    title: '虚拟摇杆',
    year: '2019.04',
    x: stations.launch,
    icon: 'joystick',
    note: '纸飞机还没飞出我的电脑，给它做的摇杆先跑进了别人的游戏。',
    unlocked: reached(stations.launch),
  },
  {
    id: 'offer',
    title: '研究生录取通知书',
    year: '2019.04',
    x: stations.graduate,
    icon: 'offer',
    note: '去了那所与动画和游戏相知名的学校，读数字娱乐与动画技术——正好是我最感兴趣的两个方向。',
    unlocked: reached(stations.graduate),
  },
  {
    id: 'remote',
    title: '小风扇 & 小空调',
    year: '2019.08',
    x: stations.cooling,
    icon: 'remote',
    note: '先做了摇头小风扇，又做了便携小空调。按一下开关，隔着屏幕仿佛真有凉风吹过来。',
    unlocked: reached(stations.cooling),
  },
  {
    id: 'script',
    title: 'ADV.JS 剧本卡',
    year: '2020.10',
    x: stations.advStart,
    icon: 'script',
    note: '在纸上画一个分岔。跳起来看山那边的风，或是沿小路走，都有下一句。',
    unlocked: reached(stations.advStart),
  },
  {
    id: 'thesis',
    title: '论文致谢页 & 硕士帽',
    year: '2022.06',
    x: stations.thesis,
    icon: 'thesis',
    note: '把致谢翻到最后，再戴上这顶硕士帽。过去遇见的人、做过的事，一节一节，解算出了今天的我。',
    unlocked: reached(stations.thesis),
  },
  {
    id: 'eggs',
    title: '番茄炒蛋 & 爱心蛋',
    year: '2022.04–07',
    x: stations.cookStart,
    icon: 'eggs',
    note: '冰箱里的番茄和鸡蛋凑成了一道菜。到了庄园，小鸡又送来一颗爱心蛋。',
    unlocked: reached(stations.cookStart),
  },
  {
    id: 'gift',
    title: '发卡、AI 春联与红包',
    year: '2023–2024',
    x: stations.yun,
    icon: 'gift',
    note: '盒子里收着小云的发卡、AI 写的红纸春联，旁边的红包展开又是一架纸飞机。',
    unlocked: reached(stations.yun),
  },
] as const

export function bagSummary(game: Journey) {
  const items = souvenirs.map(item => ({ ...item, unlocked: item.unlocked(game) }))
  const achievements = stars.map((star, i) => ({
    ...star,
    ...githubAchievements[star.id],
    unlocked: Boolean(game.collected[i]),
  }))
  return {
    items,
    achievements,
    unlockedCount: items.filter(item => item.unlocked).length,
    totalCount: items.length,
    starsCount: game.collected.filter(Boolean).length,
    starsTotal: stars.length,
    seaFound: game.seaFound,
    landmarksCount: game.found.size,
    landmarksTotal: landmarks.length,
  }
}
