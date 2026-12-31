export type YunTodoListId = 'bucket100' | 'ideas108'
export type YunTodoFilter = 'all' | 'todo' | 'done'

export interface YunTodoEntry {
  id: string
  num: number
  title: string
  done: boolean
  href?: string
}

export interface YunTodoListMeta {
  id: YunTodoListId
  title: string
  shortTitle: string
  subtitle: string
  targetCount: number
  items: readonly YunTodoEntry[]
}

export const YUN_TODO_URL = 'https://todo.yunle.fun'
export const YUN_TODO_STORAGE_KEY = 'yunyoujun:journey:yuntodo:v1'

export const bucket100Items: readonly YunTodoEntry[] = [
  { id: 'b-01', num: 1, title: '回想起小时候的梦想', done: false },
  { id: 'b-02', num: 2, title: '写一部有趣的轻小说', done: false },
  { id: 'b-03', num: 3, title: '拥有属于自己的房车', done: false },
  { id: 'b-04', num: 4, title: '在沙滩上把身体都埋进沙子里', done: false },
  { id: 'b-05', num: 5, title: '枕头大战', done: false },
  { id: 'b-06', num: 6, title: '打一场棒球赛', done: false },
  { id: 'b-07', num: 7, title: '做一个破十万播放量的视频', done: false },
  { id: 'b-08', num: 8, title: '去一个旅游城市生活一个月', done: false },
  { id: 'b-09', num: 9, title: '去日本京都动漫巡礼', done: false },
  { id: 'b-10', num: 10, title: '骑行流浪中国', done: false },
  { id: 'b-11', num: 11, title: '在海边睡午觉', done: false },
  { id: 'b-12', num: 12, title: '从零做一个 10k Star 的开源项目', done: false },
  { id: 'b-13', num: 13, title: '小云 3D 模型', done: false },
  { id: 'b-14', num: 14, title: '开一家可以养活自己的公司', done: false },
  { id: 'b-15', num: 15, title: '小云 VTuber 出道', done: false },
  { id: 'b-16', num: 16, title: '和朋友一起看海边日出', done: false },
  { id: 'b-17', num: 17, title: '滑雪', done: false },
  { id: 'b-18', num: 18, title: '体验寺庙生活', done: false },
  { id: 'b-19', num: 19, title: '去 KTV 唱歌', done: true },
  { id: 'b-20', num: 20, title: '滑冰', done: true },
  { id: 'b-21', num: 21, title: '和朋友一起煮火锅', done: false },
  { id: 'b-22', num: 22, title: '和女朋友去看花火大会', done: false },
  { id: 'b-23', num: 23, title: '看极光', done: false },
  { id: 'b-24', num: 24, title: '非洲大草原迁徙', done: false },
  { id: 'b-25', num: 25, title: '迪士尼乐园', done: false },
  { id: 'b-26', num: 26, title: '环球影城', done: false },
  { id: 'b-27', num: 27, title: '过山车', done: false },
  { id: 'b-28', num: 28, title: '养鸡场', done: false },
  { id: 'b-29', num: 29, title: '隐居一段时间', done: false },
  { id: 'b-30', num: 30, title: '重新参加高考与体验大学校园生活', done: false },
  { id: 'b-31', num: 31, title: '做一个人生一百件事视频', done: false },
  { id: 'b-100', num: 100, title: '度过一个独一无二且无悔的人生', done: false },
]

export const ideas108Items: readonly YunTodoEntry[] = [
  { id: 'i-001', num: 1, title: '云待办 · 共享待办', done: true, href: YUN_TODO_URL },
  { id: 'i-002', num: 2, title: '人物属性面板', done: true },
  { id: 'i-003', num: 3, title: '直播封面图生成器', done: true },
  { id: 'i-004', num: 4, title: '宝石商人 · 对决', done: false },
  { id: 'i-005', num: 5, title: '低德地图（支持逆行）', done: false },
  { id: 'i-006', num: 6, title: 'AI 时代交互式文章实验', done: false },
  { id: 'i-007', num: 7, title: 'Go Far Away · 地球漫游灵感', done: false },
  { id: 'i-008', num: 8, title: 'Valaxy 静态博客迁移方案', done: false },
  { id: 'i-009', num: 9, title: 'yunbox 客户端自动安装全局 Git 钩子', done: false },
  { id: 'i-010', num: 10, title: 'char-dust 重构', done: false },
  { id: 'i-011', num: 11, title: '水泥厂建模还原 · 海边小镇', done: false },
  { id: 'i-012', num: 12, title: 'apps.yunle.fun 工具缓存机制', done: false },
  { id: 'i-013', num: 13, title: '智能家居云空调（控制小米空调）', done: false },
  { id: 'i-014', num: 14, title: 'GZA 广州行动：暴力电驴 / 大云 Kicker', done: false },
  { id: 'i-015', num: 15, title: '猎空 · 闪购外卖服创意', done: false },
  { id: 'i-016', num: 16, title: '现代系统穿越三国（携带现代科技的 AI 三国游戏）', done: false },
  { id: 'i-017', num: 17, title: '三国守望先锋', done: false },
  { id: 'i-018', num: 18, title: '横版像素游戏 · GitHub 项目流程', done: false },
  { id: 'i-019', num: 19, title: '时尚三国', done: false },
  { id: 'i-020', num: 20, title: '战力对比器：加坦杰厄 vs 韩立元婴', done: false },
  { id: 'i-021', num: 21, title: '愿望生成器', done: false },
  { id: 'i-022', num: 22, title: 'Card Skill 站点预览直出下载', done: false },
  { id: 'i-023', num: 23, title: '互联网三国志', done: false },
  { id: 'i-024', num: 24, title: '三维弹球复刻', done: false },
  { id: 'i-025', num: 25, title: 'CSS / SVG / Canvas 还原哆啦 A 梦四次元口袋', done: false },
  { id: 'i-026', num: 26, title: '鲁迅文风生成器（配经典图合成）', done: false },
  { id: 'i-027', num: 27, title: '棋牌游戏 · 二顶一', done: false },
  { id: 'i-028', num: 28, title: '灭世倒退 · 逆向解决问题游戏', done: false },
  { id: 'i-029', num: 29, title: '在线弹珠机 · 柏青哥模拟', done: false },
  { id: 'i-030', num: 30, title: '恋爱 Skill · 追求者聊天助手', done: false },
  { id: 'i-031', num: 31, title: '借口管理器（OW 鼠标太滑等）', done: false },
  { id: 'i-032', num: 32, title: 'AI 云朵生成：你是什么云（每个人的梦想都是飘在空中的云）', done: false },
  { id: 'i-033', num: 33, title: 'AI 解梦与梦境记录', done: false },
  { id: 'i-034', num: 34, title: '同事 Galgame 生成器', done: false },
  { id: 'i-035', num: 35, title: '垂直视线决定重力的小游戏', done: false },
  { id: 'i-036', num: 36, title: '上帝模拟器：添加物品 AI 生成结果', done: false },
  { id: 'i-037', num: 37, title: '万物线上虚拟化（比如线上包粽子）', done: false },
  { id: 'i-038', num: 38, title: '大运汽车 · 赛博大云汽车模型', done: false },
  { id: 'i-039', num: 39, title: '族谱可视化', done: false },
  { id: 'i-040', num: 40, title: '数字备忘与遗嘱编写指引', done: false },
  { id: 'i-041', num: 41, title: 'AI 自动匹配描述的 Emoji', done: false },
  { id: 'i-042', num: 42, title: 'Health AI：记录摄入与消耗热量', done: false },
  { id: 'i-043', num: 43, title: 'Cook 记录自己做的饭与照片', done: false },
  { id: 'i-044', num: 44, title: 'AI 万物文案转 Emoji', done: false },
  { id: 'i-045', num: 45, title: '高情商表达生成器', done: false },
  { id: 'i-046', num: 46, title: '含碘食物排行榜与 AI 辅助查询', done: false },
  { id: 'i-047', num: 47, title: '小空调 / 春联 / Cook 收进 YunLeFun App', done: false },
  { id: 'i-048', num: 48, title: '钱包余额自动上涨模拟器', done: false },
  { id: 'i-049', num: 49, title: '二次元短剧', done: false },
  { id: 'i-050', num: 50, title: '直死之魔眼 · Dead Link 检测', done: false },
  { id: 'i-051', num: 51, title: 'QQ 机器人 · 今日反思', done: false },
  { id: 'i-052', num: 52, title: '哥布林生成器（前端版）', done: false },
  { id: 'i-053', num: 53, title: '今日老婆机器人（wives）', done: false },
  { id: 'i-054', num: 54, title: '小云博物馆：历史项目与赛博艺术展览门票', done: false },
  { id: 'i-055', num: 55, title: '二次元皮影戏', done: false },
  { id: 'i-056', num: 56, title: '省市 AI 拟人', done: false },
  { id: 'i-057', num: 57, title: '小丑聊天记录合集', done: false },
  { id: 'i-058', num: 58, title: '梗函数 useQQGroupEffect', done: false },
  { id: 'i-059', num: 59, title: '请求测试小工具', done: false },
  { id: 'i-060', num: 60, title: '全战：互联网', done: false },
  { id: 'i-061', num: 61, title: '前端照片抠图 · 名画换脸蒙娜丽莎', done: false },
  { id: 'i-062', num: 62, title: '网页版世界盒子（PixiJS 策略改版）', done: false },
  { id: 'i-063', num: 63, title: '网页「已读（Had Read）」浏览器插件', done: false },
  { id: 'i-064', num: 64, title: '描边偏移效果实验', done: false },
  { id: 'i-065', num: 65, title: '「我在工位很想家」Web 桌面立牌', done: false },
  { id: 'i-066', num: 66, title: '杂交模拟器（杂交豌豆 / 动物）', done: false },
  { id: 'i-067', num: 67, title: '红包封面抽卡模拟器', done: false },
  { id: 'i-068', num: 68, title: '前端天眼查 · 项目人物关系图', done: false },
  { id: 'i-069', num: 69, title: '学习技能树 · 点亮技能点', done: false },
  { id: 'i-070', num: 70, title: 'AI 实验室微信登录', done: false },
  { id: 'i-071', num: 71, title: '传送门 Demo', done: false },
  { id: 'i-072', num: 72, title: '信封网站 · 在线寄信', done: false },
  { id: 'i-073', num: 73, title: '网文书名转换器', done: false },
  { id: 'i-074', num: 74, title: '芙莉莲 AI 角色模型与素材实验', done: false },
  { id: 'i-075', num: 75, title: '汇报模式 · 大厂风格文章生成', done: false },
  { id: 'i-076', num: 76, title: '草方格合并小游戏（升级树种）', done: false },
  { id: 'i-077', num: 77, title: '谷歌翻译二十次', done: false },
  { id: 'i-078', num: 78, title: '委婉表达 GPT（「职业发展路径相对稳定」）', done: false },
  { id: 'i-079', num: 79, title: 'ADV.JS 哆啦 A 梦主题剧场', done: false },
  { id: 'i-080', num: 80, title: '召唤神龙改版', done: false },
  { id: 'i-081', num: 81, title: 'AI 哆啦 A 梦女主角互动', done: false },
  { id: 'i-082', num: 82, title: '做菜玩法 Demo', done: false },
  { id: 'i-083', num: 83, title: '类公众号的网页 H5 发版工具', done: false },
  { id: 'i-084', num: 84, title: '伯里曼全集之小云', done: false },
  { id: 'i-085', num: 85, title: '随机弹球滚落进洞抽奖', done: false },
  { id: 'i-086', num: 86, title: '文本合成：两物合成目标物品', done: false },
  { id: 'i-087', num: 87, title: 'AI 画符与菜谱生成', done: false },
  { id: 'i-088', num: 88, title: '夸夸工具', done: false },
  { id: 'i-089', num: 89, title: 'Stardew 遍历节点执行逻辑', done: false },
  { id: 'i-090', num: 90, title: '每个人生日的专属色彩映射', done: false },
  { id: 'i-091', num: 91, title: '模拟斗气大陆 · 各境界混战', done: false },
  { id: 'i-092', num: 92, title: '小鸡小云大乐斗', done: false },
  { id: 'i-093', num: 93, title: '小红书话题灵感工具', done: false },
  { id: 'i-094', num: 94, title: '小云薯条之旅 · 人生意义', done: false },
  { id: 'i-095', num: 95, title: '小云表情包合集', done: false },
  { id: 'i-096', num: 96, title: '食材娘化小云', done: false },
  { id: 'i-097', num: 97, title: '群友 Cos 活动工具', done: false },
  { id: 'i-098', num: 98, title: '直播抓取观众头像跑小云拼图', done: false },
  { id: 'i-099', num: 99, title: 'AI 河神：投进去一个，出来两个', done: false },
  { id: 'i-100', num: 100, title: '传送门物流公司', done: false },
  { id: 'i-101', num: 101, title: '救命！我被大厂 Offer 包围了', done: false },
  { id: 'i-102', num: 102, title: '虚假测试生成器', done: false },
  { id: 'i-103', num: 103, title: '电子打卡', done: false },
  { id: 'i-104', num: 104, title: '圣诞节单身圣诞树', done: false },
  { id: 'i-105', num: 105, title: '人生成就系统', done: false },
  { id: 'i-106', num: 106, title: '手书 · 手绘视频', done: false },
  { id: 'i-107', num: 107, title: '把做游戏变成游戏', done: false },
  { id: 'i-108', num: 108, title: '《云游记》彩蛋清单（OW / 部落冲突 / OpenArt / 第一次坐飞机）', done: false },
]

export const yunTodoLists: readonly YunTodoListMeta[] = [
  {
    id: 'bucket100',
    title: '不上班后想做的一百件事',
    shortTitle: '一百件事',
    subtitle: '先记下 32 条，其余留白交给以后的旷野',
    targetCount: 100,
    items: bucket100Items,
  },
  {
    id: 'ideas108',
    title: '项目点子清单',
    shortTitle: '项目点子',
    subtitle: '108 个脑洞，准备未来一个个推进实现',
    targetCount: 108,
    items: ideas108Items,
  },
]

const validIds = new Set<string>([
  ...bucket100Items.map(item => item.id),
  ...ideas108Items.map(item => item.id),
])

const realDoneIds = new Set<string>([
  ...bucket100Items.filter(item => item.done).map(item => item.id),
  ...ideas108Items.filter(item => item.done).map(item => item.id),
])

export function isRealDoneId(id: string): boolean {
  return realDoneIds.has(id)
}

export function defaultCheckedIds(): Set<string> {
  return new Set(realDoneIds)
}

export function loadCheckedIds(storage?: Pick<Storage, 'getItem'>): Set<string> {
  if (!storage)
    return defaultCheckedIds()
  try {
    const raw = storage.getItem(YUN_TODO_STORAGE_KEY)
    if (!raw)
      return defaultCheckedIds()
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed))
      return defaultCheckedIds()
    const next = new Set<string>()
    for (const entry of parsed) {
      if (typeof entry === 'string' && validIds.has(entry))
        next.add(entry)
    }
    return next
  }
  catch {
    return defaultCheckedIds()
  }
}

export function saveCheckedIds(ids: ReadonlySet<string>, storage?: Pick<Storage, 'setItem'>): void {
  if (!storage)
    return
  try {
    storage.setItem(YUN_TODO_STORAGE_KEY, JSON.stringify([...ids]))
  }
  catch {
    // Ignore storage quota or private-mode restrictions.
  }
}

export function filterTodoItems(
  items: readonly YunTodoEntry[],
  checked: ReadonlySet<string>,
  filter: YunTodoFilter,
  query: string,
): YunTodoEntry[] {
  const needle = query.trim().toLowerCase()
  return items.filter((item) => {
    const isChecked = checked.has(item.id)
    if (filter === 'todo' && isChecked)
      return false
    if (filter === 'done' && !isChecked)
      return false
    if (!needle)
      return true
    return item.title.toLowerCase().includes(needle) || String(item.num).includes(needle)
  })
}

export function countChecked(items: readonly YunTodoEntry[], checked: ReadonlySet<string>): number {
  let count = 0
  for (const item of items) {
    if (checked.has(item.id))
      count++
  }
  return count
}

export function nextUncheckedItem(
  items: readonly YunTodoEntry[],
  checked: ReadonlySet<string>,
): YunTodoEntry | undefined {
  return items.find(item => !checked.has(item.id))
}

export function hasCustomToggles(checked: ReadonlySet<string>): boolean {
  if (checked.size !== realDoneIds.size)
    return true
  for (const id of realDoneIds) {
    if (!checked.has(id))
      return true
  }
  return false
}
