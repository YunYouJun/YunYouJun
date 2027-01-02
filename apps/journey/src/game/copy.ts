import type { Form } from './journey'
import type { AchievementId, WorldlineEdgeId } from './layout'
import { gradHollow, landmarkSpots, propsX, seaStart, start, stations, storyStops } from './layout'

// Only these story actions require a jump. Both the path and the guided
// playback use the same take-off points as the on-screen prompts.
export const jumps = [
  { from: stations.plane, x: stations.launch, action: '放飞纸飞机' },
  { from: stations.theme + 1.6, x: gradHollow.right, action: '跃过小坡' },
  { from: stations.element, x: stations.notification, action: '弹出通知' },
  { from: stations.forest, x: stations.badge, action: '点亮徽章' },
  { from: stations.dark, x: stations.toggle, action: '切换深色模式' },
  { from: stations.blog, x: stations.page, action: '翻开博客' },
  { from: stations.reading, x: stations.diary, action: '翻开小鸡日记' },
  { from: stations.games, x: stations.torch, action: '点燃火炬' },
  { from: stations.wechat, x: stations.envelope, action: '寄出红包' },
  { from: stations.hospital + 0.6, x: stations.scooter, action: '走出低谷' },
] as const

export const essay = '人生不是一场马拉松'
export const essayUrl = 'https://www.yunyoujun.cn/posts/life-is-not-a-marathon/'
export const storyTitle = '我的非确定无限状态机'
export const storyUrl = 'https://github.com/YunYouJun/YunYouJun/blob/master/docs/story.md'
export const homeVideoUrl = 'https://www.bilibili.com/video/BV1d4Uaz9ELG/'
export const normalPuppyUrl = 'https://www.normalpuppy.com/squishy/'
export const elementPrUrl = 'https://github.com/ElemeFE/element/pull/9993'
export const yunlefunUrl = 'https://yunle.fun'
export const hotpotPostUrl = 'https://www.yunyoujun.cn/posts/eat-hot-pot-together/'
export const decisionStayedText = '我写下了好几个「舍不得」，最后和老爸商量好了，不去了。'

export const interactables = [
  { id: 'doraemon', x: propsX.doraemon, radius: 0.9, label: '推开任意门回到旅途' },
  { id: 'birth1997', x: propsX.birth1997, radius: 1.4, label: '重播 1997 诞生时刻' },
  { id: 'seaBottle', x: propsX.seaBottle, radius: 1.9, label: '捞起漂流瓶' },
  { id: 'town', x: start + 1.1, radius: 1.8, label: '吹吹海风' },
  { id: 'erhu', x: propsX.erhu, radius: 0.55, label: '拉一段二胡' },
  { id: 'cassette', x: stations.exam + 1.05, radius: 1.0, label: '拍一下磁带' },
  { id: 'csPc', x: propsX.csPc, radius: 0.58, label: '敲敲机房电脑' },
  { id: 'fantasyStar', x: propsX.fantasyStar, radius: 0.58, label: '翻翻幻星与 Kindle' },
  { id: 'clash', x: propsX.clash, radius: 0.52, label: '看看部落冲突' },
  { id: 'decision', x: stations.decision + 1.45, radius: 0.95, label: '拨亮台灯' },
  { id: 'adobeDuo', x: propsX.adobeDuo, radius: 0.58, label: '打开 Ps / Ae / CSP / SAI' },
  { id: 'overwatch', x: propsX.overwatch, radius: 0.48, label: '看看守望先锋' },
  { id: 'phpVue', x: propsX.phpVue, radius: 0.58, label: '切换前端栈' },
  { id: 'hamster', x: propsX.hamster, radius: 1.15, label: '给仓鼠加速' },
  { id: 'tatami', x: propsX.tatami, radius: 0.85, label: '转一圈四叠半' },
  { id: 'elementPr', x: propsX.elementPr, radius: 1.25, label: '修复色卡响应式布局' },
  { id: 'hotpot', x: propsX.hotpot, radius: 0.48, label: '一起吃火锅吧' },
  { id: 'foxtail', x: propsX.foxtail, radius: 0.42, label: '拂过狗尾巴草' },
  { id: 'yunlefun', x: propsX.yunlefun, radius: 0.85, label: '点亮云乐坊 · yunle.fun' },
  { id: 'joystick', x: stations.joystick + 1.33, radius: 1.9, label: '拨动摇杆' },
  { id: 'graduate', x: stations.graduate + 1.65, radius: 1.6, label: '展开通知书' },
  { id: 'electricFan', x: propsX.electricFan - 0.55, radius: 1.65, label: '打开小风扇' },
  { id: 'fishing', x: propsX.fishing, radius: 0.95, label: '甩一下钓鱼竿' },
  { id: 'fan', x: propsX.ac, radius: 1.15, label: '调低空调至 16°C（冻结河面）' },
  { id: 'sponsors', x: propsX.sponsors, radius: 0.85, label: '切块冰镇西瓜' },
  { id: 'bot', x: stations.mirai + 2.38, radius: 1.15, label: '戳戳 el-bot' },
  { id: 'theatre', x: stations.adv, radius: 1.25, label: '走进 ADV.JS 剧场' },
  { id: 'augma', x: propsX.augma, radius: 0.72, label: '戴上 Augma AR' },
  { id: 'nnrm', x: propsX.nnrm, radius: 0.72, label: '切换 npm 源' },
  { id: 'webResume', x: propsX.webResume, radius: 0.85, label: '打印一份网页简历' },
  { id: 'rhinoBird', x: propsX.rhinoBird, radius: 0.95, label: '领取犀牛鸟开源奖金' },
  { id: 'offerChoice', x: propsX.offerChoice, radius: 0.95, label: '看看岔路牌' },
  { id: 'chardust', x: stations.dark - 0.55, radius: 1.35, label: '翻一下字符画' },
  { id: 'home01', x: propsX.home01, radius: 1.25, label: '看看这间小屋' },
  { id: 'darkMode', x: stations.toggle + 1.72, radius: 1.65, label: '切换昼夜模式' },
  { id: 'home02', x: propsX.home02, radius: 1.25, label: '看看这间小屋' },
  { id: 'cook', x: stations.cook, radius: 1.5, label: '颠一下勺' },
  { id: 'newspaper', x: propsX.newspaper, radius: 0.9, label: '翻翻报道报纸' },
  { id: 'thesis', x: stations.thesis + 1.55, radius: 1.5, label: '戴上硕士帽' },
  { id: 'chick', x: stations.kitchen + 0.53, radius: 1.55, label: '喂小鸡吃年夜饭' },
  { id: 'diyPc', x: propsX.diyPc, radius: 0.62, label: '点亮自组主机' },
  { id: 'littleCloud', x: propsX.littleCloud, radius: 0.72, label: '领走云朵吉祥物' },
  { id: 'xiaoyun', x: stations.yun + 3.14, radius: 1.0, label: '变身小云' },
  { id: 'pixi', x: propsX.pixi, radius: 1.0, label: '摸摸 PixiJS 模型' },
  { id: 'home03', x: propsX.home03, radius: 1.25, label: '看看这间小屋' },
  { id: 'spine', x: propsX.spine, radius: 0.62, label: '拨动 Spine 骨骼' },
  { id: 'firstFlight', x: propsX.firstFlight, radius: 0.58, label: '看看小飞机模型' },
  { id: 'galacean', x: propsX.galacean, radius: 0.68, label: '点亮 Galacean 引擎' },
  { id: 'saier', x: propsX.saier, radius: 0.78, label: '落一笔云绘 Saier' },
  { id: 'torch', x: stations.torch + 2.43, radius: 1.35, label: '旺一下火炬' },
  { id: 'couplets', x: propsX.couplets - 0.85, radius: 1.45, label: '换一副 AI 春联' },
  { id: 'mailbox', x: stations.envelope, radius: 1.15, label: '晃晃邮筒' },
  { id: 'gzCockroach', x: propsX.gzCockroach, radius: 0.56, label: '拨开看看晃动的前须' },
  { id: 'wxCheckout', x: propsX.wxCheckout, radius: 0.85, label: '试试微信支付收银台' },
  { id: 'home04', x: propsX.home04, radius: 1.1, label: '看看这间小屋' },
  { id: 'wxIcons', x: propsX.wxIcons, radius: 0.72, label: '翻翻图标库' },
  { id: 'rebirth', x: stations.maintain + 1.75, radius: 1.05, label: '展开 AT 力场' },
  { id: 'wxMockery', x: propsX.wxMockery, radius: 0.82, label: '启动 Mockery' },
  { id: 'hospital', x: propsX.hospital, radius: 1.15, label: '拉开窗帘透透气' },
  { id: 'wxXiaowei', x: propsX.wxXiaowei, radius: 0.75, label: '勾选任务' },
  { id: 'scooter', x: propsX.scooter, radius: 1.1, label: '骑上电动车' },
  { id: 'aiCodexClaude', x: propsX.aiCodexClaude, radius: 0.65, label: '看看 Codex & Claude 彩蛋' },
  { id: 'puppy', x: propsX.puppy, radius: 1.15, label: '领养普通小狗' },
  { id: 'aiGemini', x: propsX.aiGemini, radius: 0.78, label: '看看 Gemini 彩蛋' },
  { id: 'akui', x: propsX.akui, radius: 0.65, label: '唤醒 ak-ui' },
  { id: 'yunTodo', x: propsX.yunTodo, radius: 0.58, label: '翻开云待办 · 未来清单' },
  { id: 'yunPad', x: propsX.yunPad, radius: 0.62, label: '躺床用云板写代码' },
  { id: 'bbq', x: propsX.bbq, radius: 0.62, label: '和室友烤一串圣诞烧烤' },
] as const

export interface ExternalLink {
  href: string
  label: string
}

export interface EasterEgg {
  title: string
  text: string
  href?: string
  hrefLabel?: string
  links?: readonly ExternalLink[]
}

export function resolveEggLinks(egg: Pick<EasterEgg, 'href' | 'hrefLabel' | 'links'> | undefined): readonly ExternalLink[] {
  if (egg?.links?.length)
    return egg.links
  if (egg?.href)
    return [{ href: egg.href, label: egg.hrefLabel ?? '查看详情 ↗' }]
  return []
}

export const hospitalLines = {
  traveller: {
    title: '窗外的云',
    text: '那朵云快走出窗户了。出院以后，也想给看云留点时间。',
  },
  xiaoyun: {
    title: '两朵云',
    text: '外面那朵我可说不准，我在。窗帘就拉开这么一点，刚好晒暖你的脚。',
  },
  cloud: {
    title: '我往旁边挪挪',
    text: '让太阳先抱抱你。等你睡着了，我再来遮光。',
  },
} satisfies Record<Form, EasterEgg>

export const easterEggs: Partial<Record<typeof interactables[number]['id'], EasterEgg>> = {
  doraemon: { title: '任意门 · 回到旅途', text: '叮咚！借哆啦 A 梦的任意门穿过时空，直接回到刚才走到的路线上啦。' },
  birth1997: { title: '1997 · Hello, World!', text: '海尔-波普彗星划过夜空，「深蓝」击败棋王，火星探路者第一次着陆——这一年，一只听说足足有九斤半的胖乎乎云游君也在海边诞生了。' },
  seaBottle: { title: 'All at sea.  ·  漂流字条', text: '我出生在一座城市名藏着海与云的海边小镇，后来去了与海有关的大学，网名叫云游君——一路绕过上海、北京、杭州，又来到了另一座海滨城市广州。' },
  town: { title: '回程 · 从 2026 骑回海岸', text: '从 2026 一路骑回出发的海边小镇，车把上的两只小熊也在吹海风。' },
  cassette: { title: '2014 · 卡带的英语磁带', text: '啪！磁带又卡了一下——听说正是这一下，把驾驶舱的航线拨向了写代码的世界线。' },
  csPc: { title: '大一 · 计算机专业', text: '走进大学机房，打开黑底绿字的终端——第一行代码从这里开始。' },
  fantasyStar: { title: '大一 · 幻星科幻协会 & 第一台 Kindle', text: '大一加入了幻星科幻协会，还在活动里赢到了人生第一台 Kindle——后来写下《仓鼠》的种子，大概就是那时种下的。' },
  clash: { title: '大一彩蛋 · 部落冲突', text: '大一那阵子课余常和室友一起打部落战，掐着点上线收资源、升大本营。' },
  adobeDuo: { title: '大二彩蛋 · 动画辅修 & 插画特效', text: '大二辅修了动画专业，常泡在 Ps、Ae、CSP 和 SAI 里画插画、做海报、剪特效。' },
  overwatch: { title: '大二彩蛋 · 守望先锋', text: '大二入了《守望先锋》的坑——「这个世界需要更多的英雄」，开黑推车的夜晚特别热闹。' },
  phpVue: { title: '大二大三 · PHP & Vue', text: '写过 PHP，也一头扎进了 Vue 的世界——也是这个时候，喜欢上了所见即所得的前端开发。' },
  tatami: { title: '大四彩蛋 · 四叠半神话大系', text: '「根本不存在什么玫瑰色的校园生活。为什么？因为这个世界根本不是玫瑰色的，而是由各种杂乱的颜色混在一起的。」' },
  elementPr: { title: '2018.03 · 第一个 Element PR (#9993)', text: '给 Vue 2 的 Element 提了「Color: fix demo-color-box in docs respnsive layout」，合并那天，开源之旅正式启程。', href: elementPrUrl, hrefLabel: '查看 PR #9993 ↗' },
  hotpot: {
    title: '2018.03 · 大家一起吃火锅吧',
    text: '一战复试线差了一分，像麦兜念叨着今天麻辣、明天猪骨头火锅那样——也许成不了什么社会栋梁，只愿想吃火锅的时候，还能和重要的人围坐一桌，认真又随意地过好每一天。',
    href: hotpotPostUrl,
    hrefLabel: '阅读《大家一起吃火锅吧》 ↗',
  },
  foxtail: { title: '2018 · 狗尾巴草', text: '在家的那一年，总爱路过随风摇晃的狗尾巴草。风吹弯了草穗，明天还是会重新抬起头。' },
  yunlefun: {
    title: '2018 · 云乐坊 YunLeFun',
    text: '2018 年初为纸飞机宇宙小游戏注册了 yunle.fun——游戏虽曾搁浅、先火的是摇杆，这方小小游乐场却一路长成云乐坊，装下了小风扇、AI 春联、云绘 Saier、云食册、云待办与云板。',
    href: yunlefunUrl,
    hrefLabel: '访问云乐坊 yunle.fun ↗',
  },
  fishing: { title: 'give-me-money', text: '「我很可爱，请给我钱！」——直白的绅士钓鱼小网站。' },
  sponsors: { title: '2020.05 · Sponsors 冰镇西瓜', text: '「帮我买半个西瓜吧！」——用开源赞助换来的冰镇西瓜，一口咬下去都是夏天的甜。', href: 'https://sponsors.yunyoujun.cn/', hrefLabel: '请云游君吃西瓜 ↗' },
  bot: {
    title: '2020–2026 · mirai-ts & el-bot',
    text: '最早基于 mirai-ts 写下的 QQ 机器人框架 el-bot，后来不仅适配了更多通道，还能在聊天里直接遥控本机 AI 干活。',
    links: [
      { href: 'https://github.com/YunYouJun/mirai-ts', label: '查看 mirai-ts ↗' },
      { href: 'https://github.com/YunYouJun/el-bot', label: '查看 el-bot ↗' },
    ],
  },
  augma: { title: '2020.11 · Augma AR', text: '看《刀剑神域：序列之争》上头后做的 AR 视觉实验，把科幻耳挂和悬浮界面搬进了浏览器。', href: 'https://github.com/YunYouJun/augma', hrefLabel: '查看 Augma ↗' },
  nnrm: { title: '2021.03 · nnrm', text: '写了个顺手的 Node 包管理器镜像切换 CLI，咔哒拨一下开关，再也不用手动敲长长的 registry 地址。', href: 'https://github.com/YunYouJun/nnrm', hrefLabel: '查看 nnrm ↗' },
  webResume: { title: '2021.04 · Web Resume', text: '用 Vue + Markdown 排版一份可以直接打印成 PDF 的网页简历，连求职都要顺手折腾成开源工具。', href: 'https://github.com/YunYouJun/web-resume', hrefLabel: '查看 Web Resume ↗' },
  rhinoBird: { title: '2021 · 腾讯犀牛鸟开源活动', text: '参加了 2021 年腾讯犀牛鸟开源人才培养计划，认真写代码做贡献，还拿到了 7000 元开源奖金！' },
  offerChoice: { title: '2021.10 · 岔路口', text: '秋招那年的两张船票：先往蓝色那边走，后来绕了一圈，又走到了绿色这边。' },
  chardust: { title: 'char-dust / color-dust', text: '把喜欢的图拆成字符画与主题色块，也是写代码时的小乐趣。' },
  home01: { title: '01 · 北京 · 折叠燕子窝', text: '2022 年 7 月。不到十平米的小屋，衣柜和门在同一侧。出门前，得先把书桌前的椅子推进去。', href: homeVideoUrl, hrefLabel: '看五个家的 B 站视频 ↗' },
  home02: { title: '02 · 通州 · 独立大开间', text: '靠窗床侧拼着两张小桌，桃木色双屏桌刚好卡在床与卫生间隔墙之间——洗澡顺带洗马桶。', href: homeVideoUrl, hrefLabel: '看五个家的 B 站视频 ↗' },
  newspaper: { title: '2022.04–05 · 人民日报等媒体报道', text: '上线后意外走红，还收获了「菜谱侠」的外号，陆续被人民网、人民日报、半月谈、解放日报等媒体采访转发——用代码帮到这么多人，真的很开心。' },
  diyPc: { title: '2022.10 · 第一台自组 PC', text: '自己挑完主板、显卡、内存和散热，亲手一颗颗拧上螺丝——按下开机键风扇转起、灯效点亮的那一刻，终于有了第一台真正属于自己的台式机。' },
  littleCloud: { title: '云朵吉祥物', text: '领走了软乎乎的云朵吉祥物！以后它会一直跟着你，按 V 可随时变身云朵蹦蹦跳跳地跑路。' },
  pixi: { title: '蚂蚁周边 · Tiny.js / PixiJS', text: '在蚂蚁庄园做互动动效时，绕不开的 2D 渲染精灵好帮手。' },
  home03: { title: '03 · 杭州 · 阴森天鹅堡', text: '2023 年 11 月。深色地板、棕色宽移门，卧室里摆着一米八的桃木色办公桌。', href: homeVideoUrl, hrefLabel: '看五个家的 B 站视频 ↗' },
  spine: { title: '蚂蚁周边 · Lottie / Spine', text: '小鸡的一举一动和骨骼动画插件，让 2D 角色在画面里活了起来。' },
  firstFlight: { title: '2023.09 · 第一次坐飞机', text: '当年差一点就去开飞机，绕了九年，真正第一次坐上飞机是去杭州出差——座位比当年想的，稍微靠后了一点。' },
  galacean: { title: '蚂蚁周边 · Galacean Engine', text: '参与过 Galacean 框架、Lottie/Spine 插件与书法笔触插件的开发——左上角的题字，正是借这段笔顺回放写下的。' },
  saier: { title: '2023.12–2026 · 云绘 Saier', text: '从像素与笔刷到 Rust + wgpu 与 PixiJS v8，一直想把顺手好玩的数字绘画体验做成自己的画板。', href: 'https://saier.yunle.fun', hrefLabel: '打开云绘 Saier ↗' },
  gzCockroach: {
    title: '2024 · 广州初印象 · 广东大蟑螂',
    text: '刚到广州那会儿第一次见到这么大的蟑螂——平时只露两根老长的前须试探，一惊动居然直接张开翅膀飞起来了！',
  },
  wxCheckout: { title: '微信周边 · 微信支付收银台改造', text: '来到微信后参与了支付收银台改造，每一次干脆利落的付款成功「叮」声背后都有无数细节。' },
  home04: { title: '04 · 广州 · 商场藏身处', text: '2024 年 5 月。来到另一座海滨城市广州，落地窗外是商场，房间里只有制冷的空调。', href: homeVideoUrl, hrefLabel: '看五个家的 B 站视频 ↗' },
  wxIcons: { title: '微信周边 · 图标库', text: '把散落的业务图标收进统一的图标库，强迫症看了直呼舒爽。' },
  wxMockery: { title: '微信周边 · Mockery', text: '自己顺手做的 Mock 调试小工具，接口没好也能先稳稳跑通界面。' },
  hospital: hospitalLines.traveller,
  aiCodexClaude: {
    title: '2025 年底–2026 年初 · 拥抱 Codex & Claude',
    text: '路边草丛里悄悄长出了 Codex 和 Claude——从这里开始，越来越多代码交给 AI 结对去写，我也慢慢从亲手敲下每一行，转向构思与把关方向。',
  },
  aiGemini: {
    title: '2026.11 · 拥抱 Gemini',
    text: '2026 年 11 月又拥抱了 Gemini——三家 AI 的小徽标散落在草丛间，写代码渐渐变成说出脑海里的画面，和它们一起把世界长出来。',
  },
  puppy: { title: '2026.05 · 普通小狗', text: '领养了「普通小狗」！戴着草莓贝雷帽和蓝色蝴蝶结，以后它会一直跟在你脚边走路啦。', href: normalPuppyUrl, hrefLabel: '捏捏普通小狗 ↗' },
  akui: { title: '小云梦工坊 #01 · ak-ui', text: '七年前咕掉的明日方舟风格 UI，2026 年用 AI 重新复活啦！' },
  yunTodo: { title: '2026 · 云待办 YunTodo', text: '离线优先的跨端待办，还连上了桌面的 Dot. 墨水屏——里面收着「不上班后想做的一百件事」和百余个项目点子，具体条目留给自己，准备未来一个个勾掉。', href: 'https://todo.yunle.fun', hrefLabel: '打开云待办 ↗' },
  yunPad: { title: '2026.12 · 云板 YunPad', text: '冬天冷得不想坐回书桌，干脆把 Mac 投屏到电视、手机当无线触控板和语音输入——躺着也能把代码写完！', href: 'https://pad.yunle.fun', hrefLabel: '了解云板 YunPad ↗' },
  bbq: { title: '2026.12 圣诞 · 老友烧烤局', text: '圣诞夜和老朋友们围在炭火炉边，撸了一顿热气腾腾的烧烤。' },
}

export interface CoupletEntry {
  id: string
  project: string
  banner: string
  upper: string
  lower: string
  ink: string
  accent: string
  paper: string
  paperDeep: string
  spark: string
}

export const aiCouplets: readonly CoupletEntry[] = [
  { id: 'journey', project: '云游记', banner: '福到云间', upper: '键盘敲出千里月', lower: '纸翼飞越万重山', ink: '#ffe38f', accent: '#f7c95c', paper: '#b3141c', paperDeep: '#840c13', spark: '#ffdc62' },
  { id: 'ac', project: '便携小空调', banner: '心静生凉', upper: '屏幕小扇吹新岁', lower: '云端空调送清风', ink: '#8ef4ff', accent: '#58dcf0', paper: '#a8131d', paperDeep: '#790c16', spark: '#7ef0ff' },
  { id: 'cook', project: 'Cook · 食用手册', banner: '云厨生香', upper: '冰箱剩菜随心配', lower: '番茄炒蛋贺早春', ink: '#ffd166', accent: '#ff9f43', paper: '#b8171c', paperDeep: '#880e13', spark: '#ffb84d' },
  { id: 'valaxy', project: 'Valaxy', banner: '文起星云', upper: '四年磨剑翻书页', lower: '万卷星云写新篇', ink: '#dfc4ff', accent: '#b78bfa', paper: '#a41220', paperDeep: '#760c18', spark: '#cfa8ff' },
  { id: 'element', project: 'Element Plus', banner: '代码生花', upper: '深色文档灯火暖', lower: '组件弹窗喜报来', ink: '#96d2ff', accent: '#53a8ff', paper: '#a8121e', paperDeep: '#790c16', spark: '#7ac4ff' },
  { id: 'advjs', project: 'ADV.JS', banner: '剧情由我', upper: '幕启分枝由己选', lower: '风来双线皆成诗', ink: '#ffb8f0', accent: '#eb7cd8', paper: '#aa1320', paperDeep: '#7b0d18', spark: '#ff9ce8' },
  { id: 'manor', project: '蚂蚁庄园', banner: '鸡祥满院', upper: '巧盖庄园红顶舍', lower: '共赴小鸡团圆餐', ink: '#ffea78', accent: '#ffc93c', paper: '#b8161a', paperDeep: '#870e12', spark: '#ffe066' },
  { id: 'xiaoyun', project: '小云 · Yun', banner: '云伴新程', upper: '发卡微光映晴日', lower: '云朵轻步踏春风', ink: '#a8e8ff', accent: '#6ecfff', paper: '#aa131e', paperDeep: '#7c0c16', spark: '#8ce0ff' },
  { id: 'saier', project: '云绘 Saier', banner: '落笔生春', upper: '画板凝墨绘千景', lower: '像素生彩描新图', ink: '#8cf7d4', accent: '#4cdca9', paper: '#a6141d', paperDeep: '#780c15', spark: '#74f0c6' },
  { id: 'aisfc', project: 'AI 春联', banner: '墨韵迎春', upper: '模型妙句落红纸', lower: '倒福金光映大门', ink: '#ffea96', accent: '#ffd057', paper: '#b8131a', paperDeep: '#860c12', spark: '#ffe27a' },
  { id: 'wechat', project: '微信红包封面', banner: '福寄万家', upper: '红包折翼传心意', lower: '绿屏飞信送吉祥', ink: '#9af7b0', accent: '#4fd878', paper: '#ad141b', paperDeep: '#7f0d13', spark: '#7df09a' },
  { id: 'yuntodo', project: '云待办 YunTodo', banner: '事事清零', upper: '清单逐条随手划', lower: '墨屏常亮记初心', ink: '#eef6ff', accent: '#b8d4ee', paper: '#a6121b', paperDeep: '#790c13', spark: '#dcecff' },
  { id: 'yunpad', project: '云板 YunPad', banner: '暖冬写码', upper: '寒冬投屏暖被卧', lower: '指尖云板传语音', ink: '#ffd29e', accent: '#ff9447', paper: '#a51218', paperDeep: '#780c12', spark: '#ffae66' },
  { id: 'home', project: '云游四海', banner: '云游四海', upper: '沪京杭穗皆留迹', lower: '屏幕内外总有家', ink: '#fff1d2', accent: '#f4cf77', paper: '#b2141c', paperDeep: '#830c13', spark: '#ffe8b8' },
] as const

export interface VitalMoment {
  id: 'lab' | 'work' | 'ant' | 'wechat' | 'surgery' | 'scooter' | 'home'
  x?: number
  landmark?: 'house'
  fromHp: number
  hp: number
  fromMp: number
  mp: number
  note: string
  tone: 'soft' | 'up' | 'amber' | 'home'
}

export const vitalsEvents: readonly VitalMoment[] = [
  { id: 'lab', x: stations.landing, fromHp: 100, hp: 96, fromMp: 100, mp: 80, note: '实验室压力拉满，掉蓝了', tone: 'soft' },
  { id: 'work', x: stations.manor, fromHp: 96, hp: 90, fromMp: 88, mp: 78, note: '久坐，启动！', tone: 'soft' },
  { id: 'ant', x: stations.games, fromHp: 90, hp: 82, fromMp: 78, mp: 62, note: '连轴赶上线，掉蓝了', tone: 'soft' },
  { id: 'wechat', x: stations.wechat, fromHp: 82, hp: 82, fromMp: 62, mp: 88, note: '换个环境，蓝条回血', tone: 'up' },
  { id: 'surgery', x: stations.hospital, fromHp: 82, hp: 32, fromMp: 88, mp: 80, note: '先停下来，看看窗外的云', tone: 'amber' },
  { id: 'scooter', x: stations.scooter, fromHp: 32, hp: 72, fromMp: 80, mp: 94, note: '这回有风了，慢慢回血', tone: 'up' },
  { id: 'home', landmark: 'house', fromHp: 72, hp: 100, fromMp: 94, mp: 100, note: '到家了，不再计量', tone: 'home' },
]

export function vitalDuration(moment: VitalMoment) {
  return moment.id === 'surgery' || moment.id === 'home' ? 5.6 : 4.6
}

export const cities = [
  { id: 'town', name: '海边小镇', short: '小镇', x: start, years: '起点' },
  { id: 'shanghai', name: '上海', short: '上海', x: stations.decision, years: '2014–2019' },
  { id: 'beijing', name: '北京', short: '北京', x: stations.graduate, years: '2019–2022' },
  { id: 'hangzhou', name: '杭州', short: '杭州', x: stations.manor, years: '2022–2024' },
  { id: 'guangzhou', name: '广州', short: '广州', x: stations.wechat, years: '2024–2026' },
  { id: 'home', name: '小家', short: '小家', x: stations.threshold, years: '2026+' },
] as const

export type CityId = typeof cities[number]['id']

export function cityIndexAt(phase: 'trail' | 'turn' | 'meadow' | 'home', x: number): number {
  if (phase !== 'trail' || x >= stations.threshold - 0.4)
    return cities.length - 1
  let idx = 0
  for (let i = 1; i < cities.length - 1; i++) {
    if (x >= cities[i].x)
      idx = i
  }
  return idx
}

export type InteractableId = typeof interactables[number]['id']

// Dates refer to the event being narrated. In particular, a contribution
// is not the founding date of a project. Sources are in the journey README.
export interface MemoryEntry {
  x: number
  title: string
  text: string
  href?: string
  links?: readonly ExternalLink[]
}

export const cityMemories: Record<CityId, string> = {
  town: '名字藏着海与云的地方',
  shanghai: '宾馆夜谈，和后来念念不忘的夏天',
  beijing: '出门前得先把椅子推进去的小屋',
  hangzhou: '放得下一米八桌子的卧室',
  guangzhou: '只有制冷空调的屋子，和第五个家',
  home: '退了房，没退收藏夹',
}

export const memories: readonly MemoryEntry[] = [
  { x: seaStart, title: '海边小镇  ·  All at sea.', text: '我出生在一座名字藏着海与云的海边小镇。要是有一年夏天，你在网页上开过一台吹不出风的空调，那我们可能早就见过；没见过也没关系，前面就有一台。', href: 'https://www.yunyoujun.cn/posts/i-and-town-and-home/' },
  { x: stations.exam, title: '2014  ·  差点去开飞机', text: '高考那年我很想去学开飞机，体检一路过了，偏偏英语差了两分。这两分，后来我在心里给自己补上过好几回。', href: 'https://www.yunyoujun.cn/posts/memory-about-summer-camp/' },
  { x: stations.decision, title: '2015  ·  明天还去不去？', text: '大二，老爸特地赶到上海陪我再去招飞。第一天检查过了，夜里我俩坐在宾馆床上商量：', href: 'https://www.yunyoujun.cn/posts/a-blessing-in-disguise/' },
  { x: stations.hamster, title: '2017  ·  先上天的是一只仓鼠', text: '后来，先上天的反而是我小说里的一只仓鼠。它踩着一颗恒星哒哒哒地跑，替我拿了人生第一笔 3000 元稿费。', href: 'https://www.yunyoujun.cn/posts/the-common-hamster/' },
  { x: stations.plane, title: '2018  ·  轮到纸飞机进宇宙', text: '仓鼠都跑那么远了，纸飞机总归也行吧。我也想做个游戏，让它飞进宇宙。', href: 'https://www.yunyoujun.cn/posts/the-birth-of-yunlefun/' },
  { x: stations.elementPr, title: '2018.03  ·  第一个素不相识的人', text: '第一次有个素不相识的人，认真看了我写的东西，还顺手帮我改了格式。开源之旅就这么开始了。', href: elementPrUrl },
  { x: stations.launch, title: '2019.04  ·  游戏没做完，摇杆先被用上了', text: '游戏没做完，拆出来的摇杆倒先被别人用上了。原来半成品也能帮到人。', href: 'https://github.com/YunYouJun/cocos-creator-joystick' },
  { x: stations.theme, title: '2019.04  ·  给博客缝了件「云」衣', text: '想给自己的小站换身衣服，我缝了件叫「云」的外套。', href: 'https://github.com/YunYouJun/hexo-theme-yun' },
  { x: stations.graduate, title: '2019.04  ·  二战上岸，去学动画与游戏', text: '第一次考研没考上，和老爸吃了顿火锅，决定再来一次。第二年春天，去到了最想读的动画与游戏方向。', href: 'https://www.yunyoujun.cn/posts/after-2nd-postgraduate-re-exam/' },
  { x: stations.cooling, title: '2019.08  ·  吹不出风的小空调', text: '那年夏天写了台网页小风扇，又写了台吹不出风的小空调。没想到后来面试，竟靠它吹进了下一站。', href: 'https://github.com/YunYouJun/air-conditioner' },
  { x: stations.landing, title: '2020.04  ·  纸飞机里藏了一篇随笔', text: '读研时在实验室写代码，闲下来写了篇随笔《人生不是一场马拉松》，题目就折在纸飞机里。', href: essayUrl },
  {
    x: stations.mirai,
    title: '2020.06  ·  教一只机器人开口说话',
    text: '写了个聊天小机器人，后来一路陪我写到能帮忙干活的小助手。',
    links: [
      { href: 'https://github.com/YunYouJun/mirai-ts', label: 'mirai-ts ↗' },
      { href: 'https://github.com/YunYouJun/el-bot', label: 'el-bot ↗' },
    ],
  },
  { x: stations.advStart, title: '2020.10  ·  ADV.JS · 把两个选项都写出来', text: '有个晚上，我只能选一次。后来做 ADV.JS，跳过去还是沿小路走，两个选项我都写了下文。', href: 'https://github.com/YunYouJun/advjs' },
  { x: stations.element, title: '2021.02  ·  Element · 屏幕那头的陌生人', text: '我给开源组件库改了一处小细节。屏幕那头，有个陌生人点下了合并。', href: 'https://github.com/element-plus/element-plus/pull/1479' },
  { x: stations.travel, title: '2021.05  ·  把城市里的轨迹画成图', text: '第一次走出校园去实习，把汽车跑过的轨迹画成了一张张图。' },
  { x: stations.forest, title: '2021.07  ·  去沙漠种树，让徽章转起来', text: '那个夏天参与了蚂蚁森林五周年，也让神奇动物徽章一枚枚转了起来。' },
  { x: stations.starters, title: '2021.07–10  ·  轮到我坐在屏幕这头', text: '几年后，又有一个陌生人把他的代码交过来。这一回，轮到我坐在屏幕这头认真看了。', href: 'https://github.com/element-plus/element-plus' },
  { x: stations.dark, title: '2022.02  ·  替夜里看屏幕的人关盏灯', text: '夜里看文档实在太晃眼了，顺手给它加上了深色模式。', href: 'https://github.com/element-plus/element-plus/pull/6196' },
  { x: stations.blog, title: '2022.03  ·  Valaxy · 给「今天写点什么」搭间屋子', text: '改主题改上头，索性从头写了博客框架 Valaxy——给想记录日子的人留一页纸。', href: 'https://github.com/YunYouJun/valaxy' },
  { x: stations.cookStart, title: '2022.04  ·  Cook · 冰箱只剩番茄和鸡蛋', text: '封控在家的春天，冰箱只剩番茄和鸡蛋。顺手做了《隔离食用手册》，原来大家每天最愁的，都是今晚吃什么。', href: 'https://github.com/YunYouJun/cook' },
  { x: stations.thesis, title: '2022.06  ·  走过的路，算出了今天的我', text: '写完硕士毕业论文，在致谢里写下：人生没法存档读档，但过去遇见的所有人和事，就像正向动力学一样，一节节连成了今天的自己。', href: 'https://github.com/YunYouJun/master-thesis' },
  { x: stations.manor, title: '2022.07  ·  北京第一间小屋，和庄园的小鸡', text: '毕业后先住进了不到十平米的小屋——出门前得先跟椅子商量，把它推进去我才出得来。工作倒很热闹，给蚂蚁庄园的小鸡盖别墅、做年夜饭。' },
  { x: stations.yun, title: '2023.03.23  ·  别着云朵发卡，小云来接我了', text: '这天是小云的生日。她别着一枚云朵发卡，来接我了。', href: 'https://github.com/YunYouJun/yun' },
  { x: stations.reading, title: '蚂蚁庄园  ·  通州到杭州，越换越大的桌子', text: '从床边拼两张小桌的通州开间，搬到终于放得下一米八桌子的杭州。白天操心一只小鸡每天写什么日记，晚上继续折腾自己的小玩意。' },
  { x: stations.games, title: '2023.09  ·  九年后，终于第一次坐上了飞机', text: '去杭州出差参与亚运数字点火。当年差点去开飞机的人，过了九年终于第一次坐上了飞机——座位比当年想的，稍微靠后了一点。' },
  { x: stations.couplets, title: '2024.02  ·  给门上贴一副彩字春联', text: '春节前顺手做了个 AI 写春联。红纸彩字贴上门，顺带把「福」倒过来。', href: 'https://ai-sfc.yunle.fun/' },
  { x: stations.wechat, title: '2024.05  ·  一路南下广州，把祝福折进红包', text: '从海边小镇绕过上海、北京、杭州，来到另一座海滨城市广州，住进只有制冷空调的第四间小屋。在微信做红包封面，把祝福折进去送给更多人。' },
  { x: stations.maintain, title: '2025  ·  慢下来的一段平常日子', text: '走过好几年热闹，也把对开源的感悟写进了《开源项目的「死与新生」》。日子按部就班往前走，直到冬天悄悄来敲门。', href: 'https://www.yunyoujun.cn/posts/death-and-rebirth-of-open-source-projects' },
  { x: stations.hospital, title: '2025.11  ·  日常第一次被强行按下了暂停', text: '这年冬天住了回院，做了个与脑袋有关的手术。盯着窗外慢慢挪动的云，才觉得能照常出门、吃饭、吹风，平平安安才是真。' },
  { x: stations.scooter, title: '2026.04  ·  这回有风了', text: '2019 年写了台没有风的空调；这一年添了辆橙色车架的小电驴，迎面吹来的风是真的——得骑起来才有。按 R 随时上下车，吹着风继续往前吧。' },
  { x: stations.template, title: '2026.05  ·  搬进第五个家，遇见普通小狗', text: '搬进属于自己的小家时数了数，第五个了。前四个偶尔也想回去看看，好在我会做网页。同一个五月，还遇见了路边戴草莓贝雷帽的普通小狗。', href: homeVideoUrl },
  { x: stations.release, title: '2026.10  ·  写了四年，终于交卷', text: '写了四年的 Valaxy 终于发了 1.0。慢一点，原来也能走到。', href: 'https://valaxy.site' },
  { x: stations.fridge, title: '2026.11  ·  给冰箱拍张照，今晚吃什么？', text: '把当年的《隔离食用手册》继续写下去——现在给冰箱拍张照，就能在手机上记下食材。', href: 'https://cook.yunle.fun' },
  { x: stations.yearbook, title: '2026.12  ·  这架纸飞机，终于飞起来了', text: '绕了这么大一圈，今年把自己写进了游戏里。谢谢你陪这架纸飞机飞了这一程。', href: 'https://github.com/YunYouJun/YunYouJun/tree/master/apps/journey' },
]

export const birthMemories = {
  traveller: {
    title: '1997  ·  初始海岸',
    text: '游过了海，来到 1997 年的初始岸边。那一年海尔-波普彗星划过夜空，「深蓝」赢下了国际象棋，火星车第一次着陆——一个据说重达九斤半的小进程也在这里启动了。',
  },
  xiaoyun: {
    title: '1997  ·  小云的批注',
    text: '哇，原来这就是最初的你呀！听说出生就有九斤半，圆滚滚地把云朵摇篮都压塌了一截——肉嘟嘟挥手的样子，比后来写代码乖多啦。',
  },
  cloud: {
    title: '1997  ·  云朵摇篮',
    text: '飘过海面就能看见 1997 年的星光摇篮，里面躺着一只九斤半的胖云宝，按 E 可以再看一次彗星落下的瞬间哦。',
  },
} as const

export const seaMemories = {
  traveller: {
    title: 'All at sea.',
    text: '扑通！真的跳进海里啦。← → 可以自由游泳，往左找找漂流纸船，游到栈桥木梯旁就能爬上岸。',
  },
  xiaoyun: {
    title: 'All at sea.  ·  小云的批注',
    text: '扑通！套上云朵泳圈慢慢划水吧——往左看看有没有漂流瓶，游到栈桥木梯旁就能爬上来哦。',
  },
  cloud: {
    title: 'All at sea.  ·  小云云漂流记',
    text: '噗咚！云朵掉进海里也会浮起来啦——← → 飘着划水，游到木梯旁就能蹦回岸上。',
  },
} as const

export const narrativeCopy = {
  edge: {
    title: '小云',
    traveller: '往右，倒是走到头了。',
    xiaoyun: '接下来，我想自己选方向。',
  },
  advChoice: {
    sky: '我跳了起来，想看看山那边的风。',
    path: '我沿着小路走。原来不跳，也能写出另一条故事线。',
  },
  cooked: '用现有食材搜一搜，今晚就做番茄炒蛋！',
  posted: '我把做过的红包封面，折成了最初的那架纸飞机。',
  decision: {
    tryGo: '明天继续去体检',
    stay: '不去了，留下来',
    whisper: '这个选项，是我后来补上去的。',
    whispers: [
      '这个选项，是我后来补上去的。',
      '补晚了十一年。',
      '嗯。我也想知道。',
    ],
  },
  recovering: '回到岸边啦，再来一次吧。',
  fanHint: '山谷太宽跳不过去！先按 E 打开小风扇，借风飞过去吧。',
} as const

export function decisionWhisperAt(count: number): string {
  const list = narrativeCopy.decision.whispers
  return list[Math.min(Math.max(1, count), list.length) - 1]
}

export function memoryForForm(chapter: number, isYun: boolean) {
  const entry = memories[chapter]
  if (entry.x === seaStart && isYun)
    return { ...entry, title: '海边小镇  ·  小云的批注', text: '原来这就是你出发的地方呀。海风吹过来，和路尽头那栋小屋的风好像。' }
  if (entry.x === stations.decision && isYun)
    return { ...entry, title: '2015  ·  小云的批注', text: '还好那天晚上，你们商量出来的结果是「留下」。不然我也见不到你啦。' }
  if (entry.x === stations.hamster && isYun)
    return { ...entry, title: '《仓生》  ·  小云的批注', text: '等一下。仓鼠把恒星当滚轮，那它跑一圈，算一天还是一年？' }
  if (entry.x === stations.elementPr && isYun)
    return { ...entry, title: '2018.03  ·  小云的批注', text: '第一次给 Vue 2 Element 提 PR，连标题里的拼写小手滑都一起被温柔合并啦。' }
  if (entry.x === stations.thesis && isYun)
    return { ...entry, title: '论文致谢  ·  小云的批注', text: '那我也是你这个「非确定无限状态机」里，突然跑出来的变量吗？' }
  if (entry.x === stations.couplets && isYun)
    return { ...entry, title: '2024.02  ·  小云的批注', text: '这副春联是我帮你挑的！按一下互动键，还能把福字倒过来。' }
  if (entry.x === stations.hospital && isYun)
    return { ...entry, title: '2025.11  ·  小云的批注', text: '「睡一觉起来，云还在吗？」「外面那朵我可说不准。我在。」' }
  if (entry.x === stations.scooter && isYun)
    return { ...entry, title: '2026.04  ·  小云的批注', text: '这辆车我有印象！车把上还蹲着两只小熊。按 R 让我也载你兜一圈吧。' }
  if (entry.x === stations.yun && isYun)
    return { ...entry, text: '轮到我啦！接下来这段路，换我来跑。' }
  return entry
}

export interface ResolveMemoryInput {
  chapter: number
  isYun: boolean
  atEdge: boolean
  meadow: boolean
  onBirthIsland?: boolean
  inSea: boolean
  seaNotice: boolean
  stayed: boolean
  choice: 'sky' | 'path' | null
  cooked: boolean
  posted: boolean
}

export function resolveMemory(state: ResolveMemoryInput): { title: string, text: string, href?: string, links?: readonly ExternalLink[] } {
  if (state.atEdge)
    return { title: narrativeCopy.edge.title, text: state.isYun ? narrativeCopy.edge.xiaoyun : narrativeCopy.edge.traveller }
  if (!state.meadow && state.onBirthIsland)
    return state.isYun ? birthMemories.xiaoyun : birthMemories.traveller
  if (!state.meadow && (state.inSea || state.seaNotice))
    return state.isYun ? seaMemories.xiaoyun : seaMemories.traveller
  const entry = memoryForForm(state.chapter, state.isYun)
  if (entry.x === stations.decision && !state.isYun && state.stayed)
    return { ...entry, text: decisionStayedText }
  if (entry.x === stations.advStart && state.choice)
    return { ...entry, text: narrativeCopy.advChoice[state.choice] }
  if (entry.x === stations.cookStart && state.cooked)
    return { ...entry, text: narrativeCopy.cooked }
  if (entry.x === stations.wechat && state.posted)
    return { ...entry, text: narrativeCopy.posted }
  return entry
}

export interface XiaoyunNote {
  text: string
  era: 'retro' | 'alongside'
}

export function resolveXiaoyunNote(state: ResolveMemoryInput): XiaoyunNote | null {
  if (!state.isYun || state.meadow)
    return null
  const base = resolveMemory({ ...state, isYun: false })
  const yun = resolveMemory({ ...state, isYun: true })
  if (yun.text === base.text)
    return null
  const retro = !state.atEdge && (
    Boolean(state.onBirthIsland)
    || state.inSea
    || state.seaNotice
    || memories[state.chapter].x < stations.yun
  )
  return { text: yun.text, era: retro ? 'retro' : 'alongside' }
}

export const yearbookMoments = [
  { month: '04', title: '橙色小电驴', text: '终于吹到了迎面的风——得骑起来才有。', x: storyStops.scooter },
  { month: '05', title: '第五个家', text: '退了房，没退收藏夹。这回出门不用先推椅子了。', x: stations.template },
  { month: '05', title: '普通小狗', text: '戴着草莓贝雷帽，跟着我们一起走。', x: propsX.puppy - 0.5 },
  { month: '10', title: 'Valaxy 1.0', text: '写了四年，终于交卷。慢一点也能走到。', x: stations.release },
  { month: '12', title: '纸飞机飞起来了', text: '把这十年的路折进网页里。谢谢你来过。', x: stations.yearbook },
] as const

export const yearbook = [
  { month: '05', mark: 'adv', name: 'ADV.JS', text: '加了个模板，敲一行命令就能开始写文字冒险。', x: stations.adv - 2, href: 'https://github.com/YunYouJun/advjs' },
  { month: '10', mark: 'valaxy', name: 'Valaxy 1.0', text: '写了四年，我的博客框架终于发了 1.0 版。', x: stations.blog + 1.25, href: 'https://valaxy.site' },
  { month: '10', mark: 'element', name: 'Element Plus', text: '给滚动条加了渐隐效果，提示下面还有内容。', x: stations.element + 0.6, href: 'https://github.com/element-plus/element-plus/pull/24952' },
  { month: '11', mark: 'cook', name: 'Cook', text: '打开冰箱拍张照，就能在 iOS 版里记下食材。', x: stations.cookStart + 0.8, href: 'https://cook.yunle.fun' },
  { month: '12', mark: 'cloud', name: '小云', text: '把小云的 3D 模型收进 yun，带她走进《云游记》。', x: stations.yun + 1, href: 'https://github.com/YunYouJun/yun/tree/main/models/xiaoyun' },
] as const

const landmarkCopy = {
  house: { title: '2026.05 · 自己的小家', text: '从海边小镇来到另一座海滨城市广州。把住过的几个小家「另存为」之后，终于有了自己的小家，也在同一个五月遇见了一只会画画的普通小狗。' },
  mill: { title: '风车', text: '希望能成为一个有趣的人。' },
  peach: { title: '桃花', text: '希望能创作出可以成为他人回忆的事物。' },
} as const

export const homeInteractCopy = {
  homeEnter: { title: '05 · 广州 · 自己的小家', text: '哦。这回出门，不用先把椅子推进去了。' },
  enterHome: { label: '走进自己的小家' },
  exitHome: { label: '走出小家，回到旷野' },
  homeWatermelon: { label: '切块客厅冰镇西瓜', title: '客厅茶几 · 冰镇西瓜', text: '把路上的冰镇西瓜搬进了自己的客厅茶几，吹着空调吃瓜最惬意啦。' },
  homeSignature: { label: '看看墙上的字', title: '个人签名', text: '希望能创作出可以成为他人回忆的事物。' },
} as const

export const worldlineCopy: Record<WorldlineEdgeId, Record<Form, { title: string, text: string }>> = {
  pilot: {
    traveller: {
      title: '世界线 0.571024% · 另一条航线',
      text: '要是那天晚上选了「继续去体检」，大概会在另一条世界线开飞机吧——但收束在这里，一切都是云之彼端的选择。El Psy Kongroo.',
    },
    xiaoyun: {
      title: '世界线 0.571024% · 小云的批注',
      text: '那边是去开飞机的平行世界吧？又在偷念「El Psy Kongroo」啦——幸好世界线收束到了中间这条路，不然我就接不到你了。',
    },
    cloud: {
      title: '世界线 0.571024% · 小云云飘过',
      text: '那边好像有云层雷达在闪，我们顺着收束的风软乎乎飘回「云之彼端」这条路吧。',
    },
  },
  choice: {
    traveller: {
      title: '世界线 1.130205% · 未选的选项',
      text: '人生没法像 ADV 一样随时读档，也没有哪条世界线是多余的——所有分叉收束过来，才拼出了此刻站在这里的你。',
    },
    xiaoyun: {
      title: '世界线 1.130205% · 小云的批注',
      text: '分叉口外的路都还停在草稿里呢。别用 D-Mail 乱改过去啦，顺着收束的光往中间走，就能回到刚才的山路。',
    },
    cloud: {
      title: '世界线 1.130205% · 小云云飘过',
      text: '两边的草稿云还没吹开，顺着世界线的微风飘回中间的路就能继续逛啦。',
    },
  },
  future: {
    traveller: {
      title: '云之彼端 1.048596% · 尚未落笔',
      text: '「没有人知道未来会怎样。正因为如此，就像这次的重逢一样，未来才有着无限的可能。」——再往前，就交给明天去写吧。',
    },
    xiaoyun: {
      title: '云之彼端 1.048596% · 小云的批注',
      text: '已经抵达 1.048596% 的「云之彼端」世界线啦！更远的云海留给下一年的《云游记》来上色，我们先往回兜兜风吧。',
    },
    cloud: {
      title: '云之彼端 1.048596% · 小云云飘过',
      text: '前面就是 1.048596% 的空白云海啦，明年再一起飘过来画上新颜色。',
    },
  },
}

export const divergenceMeterCopy = {
  label: '观测世界线变动率',
  entries: [
    {
      value: '1.048596',
      title: '云之彼端 · 1.048596%',
      text: '「没有人知道未来会怎样。正因为如此，就像这次的重逢一样，未来才有着无限的可能。」——一切都是云之彼端的选择。El Psy Kongroo.',
    },
    {
      value: '0.571024',
      title: '世界线变动率 · 0.571024%',
      text: '「既没有起点也没有终点，世界线只是在时间之河里不断分叉、再悄悄收束。」——辉光管微微发烫，映出另一条航线的微光。',
    },
    {
      value: '1.130205',
      title: '世界线变动率 · 1.130205%',
      text: '「现在所经历的一切失败与绕路，都是为了抵达『云之彼端』而不可缺少的变量。」',
    },
    {
      value: '1.199708',
      title: '世界线变动率 · 1.199708%',
      text: '辉光管跳出一串带着海风气息的数字——从 1997 年海边小镇出发，所有偶然一路收束成了此刻的《云游记》。',
    },
    {
      value: '1.202612',
      title: '世界线变动率 · 1.202612%',
      text: '「欺骗世界吧，去往未知的明天。」——2026 的年底，站在这片 3D 旷野里，下一段故事刚刚亮起暖橙色的光。',
    },
  ],
} as const

export const meadowTodoCopy = {
  label: '翻开云待办 · 未来清单',
} as const

export const githubAchievements: Record<AchievementId, { title: string, short: string, tier: string, text: string, href: string, hrefLabel: string }> = {
  arctic: {
    title: 'GitHub 成就 · Arctic Code Vault',
    short: 'Arctic Vault',
    tier: '2020',
    text: '2020 年 2 月快照，早期开源代码被封存进了挪威斯瓦尔巴北极冰库。',
    href: 'https://github.com/YunYouJun?tab=achievements',
    hrefLabel: '查看 GitHub 成就 ↗',
  },
  pullShark: {
    title: 'GitHub 成就 · Pull Shark ×4',
    short: 'Pull Shark ×4',
    tier: '金徽',
    text: '跨过这座桥，从提 PR 到成为 Element Plus 团队成员，一路合过 1024+ 个 PR。',
    href: 'https://github.com/YunYouJun?tab=achievements',
    hrefLabel: '查看 GitHub 成就 ↗',
  },
  starstruck: {
    title: 'GitHub 成就 · Starstruck ×4',
    short: 'Starstruck ×4',
    tier: '金徽',
    text: '小空调、Cook、Valaxy 等开源项目收获了 4096+ Stars——这一颗，是真正的 GitHub Star。',
    href: 'https://github.com/YunYouJun?tab=achievements',
    hrefLabel: '查看 GitHub 成就 ↗',
  },
}

export const landmarks = landmarkSpots.map(spot => ({ ...spot, ...landmarkCopy[spot.id] }))
