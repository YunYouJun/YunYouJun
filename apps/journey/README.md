# 云游记

[直接看，约 2 分 26 秒](https://journey.yunyoujun.cn/?autoplay=1) · [自己玩](https://journey.yunyoujun.cn/) · [2026 年终手记](https://journey.yunyoujun.cn/?preview=year)

我是云游君。高考那年想去学开飞机，体检过了，偏偏英语差了两分。大二有机会再去，宾馆里聊到深夜，我却舍不得走了。[读读这段故事](../../docs/story.md)

向右走，路过大学写的《仓鼠》，再跳起来放飞纸飞机。借云空调的风越过山谷，在 Element Plus 的窗口里弹出通知、切换深色模式，给 Valaxy 翻一页，带着 Cook 做的番茄炒蛋去蚂蚁庄园，在 2023 年遇见小云。走到路的尽头，试着按下 ↑。一路向右的横版世界会在同一个镜头里展开，接下来往哪走，由你决定。也可以沿小路走回来。

## 在本地玩

在仓库根目录执行以下命令，打开终端打印的本地地址。需要支持 WebGL 2 的浏览器。

```sh
pnpm install
pnpm journey
```

开发和构建时会先从本机缓存准备小云的正式版模型。没有缓存时，拉取脚本需要 Node.js 22+、curl 和网络。离线导入方法见下文。

| 地址参数            | 打开位置                                                                      |
| ------------------- | ----------------------------------------------------------------------------- |
| 无                  | 从海边小镇出发，默认自己玩                                                    |
| `?autoplay=1`       | 从开头静音播放到旷野，约 2 分 26 秒，途中可打开声音                           |
| `?preview=hospital` | 2025 年 11 月住院病房，拉开窗帘透透气                                         |
| `?preview=scooter`  | 2026 年 4 月电动车停靠站（复用 `yunbot-01` 改装款模型）                       |
| `?preview=ride`     | 2026 年 4 月直接骑上电动车出发，可按 `F` 切换小云共骑                         |
| `?preview=year`     | 2026 年终手记，可以保存双人合影，或从项目旁的「去这一站」进入游戏             |
| `?preview=adv`      | 2020 年 10 月 ADV.JS 剧场，按 `E` 体验按需加载的 `.adv.md` 剧本与 3D 舞台联动 |
| `?preview=element`  | 2021 年的 Element Plus，点「弹出通知」跳上台阶                                |
| `?preview=forest`   | 蚂蚁森林实习，跳起来点亮五周年徽章                                            |
| `?preview=manor`    | 蚂蚁庄园，给小鸡送年夜饭                                                      |
| `?preview=xiaoyun`  | 2023 年小云登场，加载后自动变身                                               |
| `?preview=turn`     | 路的尽头，自动播放镜头转场                                                    |

分享给想直接看的朋友，可以在游戏地址后加 `?autoplay=1`。自己玩到一半也可以点「自动播放」从原地接着看。观看时按方向键、空格或点「自己玩」就能接手。暂停菜单里的「从头观看」会重置本次进度。手记和暂停菜单都会停住剧情。自动播放时切到别的标签页会暂时停下，回来后从原处继续。直接进入某一站时，`preview` 优先。

| 场景   | 键盘和鼠标                                                | 触屏                             |
| ------ | --------------------------------------------------------- | -------------------------------- |
| 山路   | ← → 或 A D 移动，空格跳跃                                 | 按住方向移动，松开后点剧情跳跃   |
| 互动   | E 键或点击提示按钮，与沿途小景、ADV.JS 剧场与路边彩蛋互动 | 点击场景旁浮出的互动按钮         |
| 背包   | B 开合，Esc 关闭，也可点击云游君背上的书包                | 点书包、右上角背包或暂停菜单入口 |
| 变身   | 2023 年 3 月 23 日这站起按 F，在云游君和小云之间切换      | 点「变身小云」或「变回云游君」   |
| 骑车   | 2026 年 4 月这站起按 R 上下车，靠近停车处也可按 E 上车    | 点「骑电动车」或「下车步行」     |
| 发卡   | 变成小云后按 C 轮换，或使用右上角的发卡菜单               | 点发卡选择项目、跟随路线或摘下   |
| 路尽头 | ↑ 或 W，或点击「向前走」                                  | 点「向前走」                     |
| 旷野   | WASD 或方向键行走，拖动或 Q E 转向，空格跳跃              | 左侧摇杆行走，拖动空白处转向     |
| 回看   | 刚进入旷野时按住 S 或 ↓，转过镜头后沿小路走回山路         | 推摇杆走回小路，或点「回看山路」 |
| 暂停   | Esc 或右上角暂停键                                        | 右上角暂停键                     |

打开背包时，灰色包身正中的横向外兜拉链会从左向右滑开，旅程暂时停下。一路向右，最多能收进 12 件纪念物。点纸签读注记，选「去这一站」回到故事发生的地方。背包里也能查看星星、旷野风景和已发现的跳海彩蛋。

跳跃键旁出现剧情提示时，点一下或按一次空格，角色就会助跑、起跳，落到另一侧停下。按住向右会继续跑，向左可以取消助跑。没有提示时可以自由跳跃。

八处台阶分别对应放飞纸飞机、弹出通知、点亮五周年徽章、切换文档深色模式、翻开博客、翻开小鸡日记、点燃亚运火炬和寄出红包。ADV.JS 的一跳由你决定。走过去和跳过去将读到不同的下一句。自动播放会选天空，在小云挥手后变身，走到 2026 年的合影时变回来，最后自动迈向旷野。

山路和旷野起初是一幅水墨黑白灰的画，背景是一片柔和的云海。每走一步，色彩就随节拍丝滑地晕开并铺过半屏。走到路尽头转入 3D 旷野时，颜色会随着纸飞机飞过整片山谷绽放开来。云游君、小云、纸飞机和星星始终保留原色。在暂停菜单里取消勾选「走过上色（黑白灰→彩色）」，就能直接看到全彩风景。

沿途的几个关键人生节点（入职打工、亚运冲刺、换到微信、住院做手术、骑上电动车、回到小家）会在旁白卡正文下方短暂浮出「健康（心形）与精神（云朵）」极细圆角进度条（仅下降时带柔和白色拖尾残影），播放后自动渐隐；抵达小家双条满格轻飘散去后不再出现。

星星是可选收集品。旷野里可以探访风车、小屋和桃树。走回入口，镜头会从身后绕回侧面。按住 ← 或 A 即可一路回看，角色会自动跳上反向台阶。回程保留星星、地标、变身、已长成的桥和寄出的信。再次走到路尽头仍能进入旷野。

进入 3D 旷野并回头望向山路时，两侧空地会浮现代表其他可能性的半透明世界线分支与浮空徽记（另一条航线与未选的分支）。骑车或步行贴近两侧分支与旷野地平线时，光幕会随距离亮起并柔顺导流或压弯折返，并浮出云游君与小云的对应注记。

小云初次出场佩戴 Element Plus 发卡。选择「跟随路线」后，沿途会换上项目标志和故事里的饰物，往回走也能切换。手选一枚发卡或摘下之后，换装、换站和变身都会保留选择。停止走动再换款，小云会短暂转向镜头。开启「减少镜头动效」可跳过展示动作。

手记跳转保留收集记录和已解锁的小云。暂停时可以直达路尽头、重看转场或切换「减少镜头动效」。从头出发和从头观看都会重置进度。

## 2026 年终手记

右上角的书本可以随时打开手记。横版按项目最初出现的顺序展开，手记记录这些项目在 2026 年的新进展。明年要续写时，可以调整 [yearbook](src/game/level.ts) 的月份、文字和跳转坐标，以及[手记](src/components/Yearbook.vue)的合影和项目标志。

| 章节                                                                                                    | 横版玩法                                                                                       | 今年的记录                                                                                                   |
| ------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| [2020.10 · ADV.JS](https://github.com/YunYouJun/advjs/commit/deb2de0eb857b21bb1d6d886ea8d53f47b6402f6)  | 跳过或走过剧场，读到不同的下一句；靠近按 `E` 打开由 `@advjs/runtime` 按需驱动的 `.adv.md` 剧场 | [5 月，新增文字冒险模板](https://github.com/YunYouJun/advjs/commit/d98f2c14ec1d0b9ad10a9a09b35ed050260213ce) |
| [2022.03 · Valaxy](https://github.com/YunYouJun/valaxy/commit/881e4455a8d5e1db55e12e4f46c2c5a32b66ea7f) | 跳上石阶，翻开博客                                                                             | [10 月，Valaxy 1.0](https://github.com/YunYouJun/valaxy/tree/v1.0.0)                                         |
| [2021.02 · Element Plus](https://github.com/element-plus/element-plus/pull/1479)                        | 踩上台阶，让通知弹出来                                                                         | [10 月，给滚动条加上渐隐效果](https://github.com/element-plus/element-plus/pull/24952)                       |
| [2022.04 · Cook](https://github.com/YunYouJun/cook/commit/f77549b1cde910af54de20fbc62f7e84ccc6787e)     | 沿途带上番茄和鸡蛋，到摊前做菜                                                                 | [11 月，iOS 冰箱拍照录入](https://github.com/YunYouJun/cook/commit/c79d02792d6c0a8809c881ad8f0f59534f79c1ef) |
| [2023.03.23 · 小云](https://github.com/YunYouJun/yun/blob/main/set.md)                                  | 在小云的生日解锁变身                                                                           | [12 月，3D 模型集中维护](https://github.com/YunYouJun/yun/commit/18103815e079c3f5da3d308ea829c69d0b863815)   |

### 时间线怎么读

序章取材自[《我与小镇与家》](https://www.yunyoujun.cn/posts/i-and-town-and-home/)、[招飞的两次选择](https://www.yunyoujun.cn/posts/memory-about-summer-camp/)、[《仓鼠》](https://www.yunyoujun.cn/posts/hamster/)和续篇[《仓生》](https://www.yunyoujun.cn/posts/the-common-hamster/)。[《北线无战事》](https://www.yunyoujun.cn/posts/after-2nd-postgraduate-re-exam/)记录了第二次考研的结果。在起点海边小镇一直向左走，还可以触发跳进海里（`All at sea.`）的小彩蛋。2015 年那一站提供了两个选项，另一个无法存档读档；变成小云往回走，可以在海边小镇、2015 年夜谈、2017 年《仓鼠》和 2022 年[硕士论文致谢](https://github.com/YunYouJun/master-thesis/blob/main/data/acknowledgements.tex)四处读到她留下的批注。

项目按北京时间列出。个人项目以仓库创建与可核实的早期提交为准，团队项目标记我的参与时间，游戏里的对话和收集动作是叙事设计。手记里的「去这一站」回到该项目第一次出现在旅途中的地方。

| 旅程                              | 日期依据                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --- |
| 纸飞机和虚拟摇杆                  | [2018 年的游戏构想](https://www.yunyoujun.cn/posts/the-birth-of-yunlefun/)和 [2019-04-04 的摇杆仓库](https://github.com/YunYouJun/cocos-creator-joystick/commit/cadb64bdbc34a43f99136be3eafffdeb328a70e3)分开讲。                                                                                                                                                                                                                                                                                |
| Hexo Theme Yun                    | [2019-04-11 首次提交](https://github.com/YunYouJun/hexo-theme-yun/commit/f85b106c4338c03b7135689502759c9de205dca1)。                                                                                                                                                                                                                                                                                                                                                                             |
| 云空调                            | 2018-05-20 建仓的 [electric-fan](https://github.com/ElpsyCN/electric-fan) 放在云空调旁。[2019-08-05 建仓](https://api.github.com/repos/YunYouJun/air-conditioner)，[8 月 6 日初始化](https://github.com/YunYouJun/air-conditioner/commit/8c7930ca69a7535d52c74647a4b4c8ce084c4715)，[8 月 15 日已有可用版本](https://github.com/YunYouJun/air-conditioner/commit/2fba8710b005c011ffddc088f4d30447de358950)。[2021 年的文章](https://www.yunyoujun.cn/posts/air-conditioner/)记述了面试时的演示。 |
| 博客、机器人、文字冒险            | 先有 [2020-04-04 的《人生不是一场马拉松》](https://www.yunyoujun.cn/posts/life-is-not-a-marathon/)，再有 [6 月 19 日的 mirai-ts](https://github.com/YunYouJun/mirai-ts/commit/6dcc1720b5f03afad22105603b9322348848fe4c) 和 [10 月 2 日的 ADV.JS](https://github.com/YunYouJun/advjs/commit/deb2de0eb857b21bb1d6d886ea8d53f47b6402f6)。                                                                                                                                                           |
| Element Plus                      | [团队仓库](https://api.github.com/repos/element-plus/element-plus)建于 2020 年 7 月。2021-02-18 合入了[我对通知组件类型的改动](https://github.com/element-plus/element-plus/pull/1479)。                                                                                                                                                                                                                                                                                                         |
| 实习                              | [2026 简历](https://resume.yunyoujun.cn/resume/2026.yml)记录了 2021 年 5–7 月的腾讯云智慧出行和 7–9 月的蚂蚁森林五周年、神奇动物徽章。                                                                                                                                                                                                                                                                                                                                                           |
| Element Plus 的两个模板和深色样式 | [Vite Starter](https://api.github.com/repos/element-plus/element-plus-vite-starter)建于 2020 年 10 月，我在 [2021 年 9 月参与改造](https://github.com/element-plus/element-plus-vite-starter/pull/21)，[10 月 13 日创建 Nuxt Starter](https://github.com/element-plus/element-plus-nuxt-starter/commit/5430666df51a49d6329db0d024a5c5dc77febd80)，[2022 年 2 月为文档补充深色样式](https://github.com/element-plus/element-plus/pull/6196)。                                                     |
| Valaxy 和 Cook                    | [2022-03-09 的 Valaxy](https://github.com/YunYouJun/valaxy/commit/881e4455a8d5e1db55e12e4f46c2c5a32b66ea7f) 先于 [2022-04-13 的 Cook](https://github.com/YunYouJun/cook/commit/f77549b1cde910af54de20fbc62f7e84ccc6787e)。                                                                                                                                                                                                                                                                       |
| 论文致谢                          | [2022 年 6 月硕士论文致谢](https://github.com/YunYouJun/master-thesis/blob/main/data/acknowledgements.tex)中关于「非确定无限状态机」与「正向动力学骨骼解算」的记录。                                                                                                                                                                                                                                                                                                                             |
| 蚂蚁庄园、亚运、AI 春联、微信     | [工作经历](https://resume.yunyoujun.cn/resume/2026.yml)按任职阶段讲述。2022 年 7 月入职后主要负责庄园，2023 年 6–9 月参与亚运数字点火，2024 年 2 月上线 [AI 春联](https://ai-sfc.yunle.fun/)，2024 年 5 月起做微信红包封面。小鸡日记在 [2023-08-31 已有使用记录](https://jingyan.baidu.com/article/db55b6092141990aa30a2fc3.html)，关卡沿用这段时期，未标注 AI 功能的具体上线日。                                                                                                                |
| 城市轨迹与自己的小家              | 沿途标注海边小镇 → 上海 → 北京 → 杭州 → 广州 → 小家，终点小屋呼应 [YunLeFun/home](https://github.com/YunLeFun/home)（[《为了挂那台没风的空调，我把住过的五个家「另存为」了》](https://www.bilibili.com/video/BV1d4Uaz9ELG/)），复用了小空调与春联模型。                                                                                                                                                                                                                                          |
| 小云                              | [yun 仓库](https://api.github.com/repos/YunYouJun/yun)创建于 2022 年 1 月，角色在[设定生日 2023-03-23](https://github.com/YunYouJun/yun/blob/main/set.md)这一站出场。[2026 年 12 月](https://github.com/YunYouJun/yun/commit/18103815e079c3f5da3d308ea829c69d0b863815)记录了模型的集中维护。                                                                                                                                                                                                     |
| 开源维护                          | [《开源项目的「死与新生」》](https://github.com/YunYouJun/yunyoujun.github.io/blob/76ce96bb5a6161ddf12a7f7a61f3faffa7c97dab/pages/posts/death-and-rebirth-of-open-source-projects.md)沿用文章署期 2025-05-20，发布提交是同年 8 月 11 日。                                                                                                                                                                                                                                                        |
| 2025.11 · 住院与路边彩蛋          | 2025 年 11 月住院是旅途中的一次停顿，拉开病房窗帘能放出一只纸鹤。沿途还藏着三处小彩蛋：[give-me-money](https://github.com/YunYouJun/give-me-money) 钓鱼竿、[char-dust](https://github.com/YunYouJun/char-dust) / `color-dust` 翻面字符画板、以及[小云梦工坊 #01 `ak-ui`](https://ak-ui.yyj.moe/) 终端。                                                                                                                                                                                          |     |
| 2026.04 · 电动车                  | 复用 [YunLeFun/home](https://github.com/YunLeFun/home) / `studio` 中的 `yunbot-01` 程序化模型（橙色车架、分体后座、靠背、短风挡与小熊手机支架，车牌留白），经过这一站后可随时按 `R` 切换上下车，云游君和小云均可骑行穿过山路与旷野。                                                                                                                                                                                                                                                             |     |

## 角色模型

- 云游君的[脸](src/world/hero/portrait.ts)、[头发](src/world/hero/hair.ts)、[黑外套与靴子](src/world/hero/outfit.ts)、[灰色织物背包](src/world/hero/backpack.ts)和[灰围巾](src/world/hero/scarf.ts)由代码建模，使用顶点色和描边。围巾上别着一架小纸飞机。背包取自本人照片里的灰色包身、深色织带和金属拉链，旅途中拉上拉链。仓库中不包含参考照片。用 `pnpm -C apps/journey export:hero` 导出 `apps/journey/dist/yunyoujun.glb`，也可以在命令后指定输出路径。默认路径会被下一次 Vite 构建清空。模型使用分层关节和围巾形变，内置 `Idle`、`Run`、`Jump` 三段动作，面向 +Z，脚底在 Y=0 附近。
- 小云复用 [YunYouJun/yun 的正式版 Q5](https://github.com/YunYouJun/yun/tree/main/models/xiaoyun)。[游戏适配](src/world/xiaoyun.ts)使用原模型的 Hello 招手动作和面部表情。[可拆卸发卡](src/world/hairpins.ts)沿用头部的 `clipSocket`，一次只显示一枚。[发卡路线](src/game/hairpins.ts)按角色位置选择款式。变身后由游戏按步幅和腾空状态驱动骨架。模型文件保持原样，通过 Meshopt 解码，准备失败时仍可继续使用云游君。
- 路尽头的指引云与 [YunLeFun Bot](https://github.com/YunLeFun/bot) 共用 [白云蓝眼模型](https://github.com/YunYouJun/yun/tree/main/models/cloud)。[资源脚本](scripts/assets.mjs)优先读取本地 `yun` 仓库，离线首次构建时可设置 `YUN_REPO` 指向该仓库。
- [清单和拉取脚本](scripts/xiaoyun)由上游 `sync.mjs` 同步，按字节数和 SHA-256 校验文件。GLB 缓存和构建副本不进 Git。有已下载的正式版时，在仓库根目录运行 `pnpm -C apps/journey assets --offline --from /path/to/xiaoyun-q5-meshopt.glb`。升级时在 `yun` 仓库运行 `node models/xiaoyun/sync.mjs ../YunYouJun/apps/journey/scripts/xiaoyun`，再追加 `--check` 校验。

## 改故事和镜头

- [场景与旁白](src/game/level.ts)集中定义台阶、星星、经历和地标。横版按位置切换旁白，停下可以慢慢读。场景坐标以米为单位。
- [自动播放](src/game/autoplay.ts)记录落脚点、停留秒数和变身时机。它和玩家共用一份[游戏逻辑](src/game/journey.ts)，以固定时间步处理跳跃、过桥和行走。出发转场持续 5.2 秒，回程根据入口距离过渡，镜头沿最短方向旋转。
- [跟随镜头](src/world/camera.ts)将侧视的平行投影连续过渡到透视投影。两种投影在角色所在的焦平面保持相同的画面比例，镜头绕行 90° 时人物不会突然变大或变小。
- [场景](src/components/World.vue)直接使用 Three.js `WebGLRenderer` 管理按需渲染循环（已移除 TresJS 运行时包装）。两段共用一台相机、一套 Three.js 坐标和同一个[玩家节点](src/world/player.ts)。Vue 管理旁白、城市轨迹、控制键、手记和暂停菜单。
- [山路草丛](src/world/trail.ts)把相互覆盖的草片放到不同深度，保留风动画。运行[草片测试](tests/foliage.test.ts)可以检查共面重叠。

## 故事和素材

小屋的灵感和片尾标题来自[《人生不是一场马拉松》](https://www.yunyoujun.cn/posts/life-is-not-a-marathon/)。[题字](src/art/essay.svg)使用 [Ma Shan Zheng](https://github.com/google/fonts/tree/main/ofl/mashanzheng) 的字形轮廓单独排版，字体遵循 [SIL OFL 1.1](https://github.com/google/fonts/blob/main/ofl/mashanzheng/OFL.txt)。

森林徽章参考[嫩芽和圆形意象](https://ishare.ifeng.com/c/s/7q727ox8q9M)，庄园小鸡参照蚂蚁庄园里圆滚滚的白羽红冠小鸡原创建模，搭配爱心蛋和庄园小屋。两处都使用原创几何模型。点亮徽章后长出桥、把 Cook 做的菜送进庄园、将红包折回纸飞机，都是为游戏设计的情节。

小云 Xiaoyun · 设计 云游君 · Q5 3D 改编。小云模型、[云朵吉祥物](https://github.com/YunYouJun/yun/tree/main/mascot)及其在本作中的衍生内容（包括运行时动作与合影）遵循 [CC BY-NC-SA 4.0](https://github.com/YunYouJun/yun/blob/main/CC-BY-NC-SA-4.0)。合影和[分享封面](public/cover.jpg)用两个游戏模型在旷野中渲染。

项目标志来自各自仓库的 [Element Plus](https://github.com/element-plus/element-plus/blob/dev/docs/public/images/element-plus-logo-small.svg)（[MIT](src/art/element.svg)）、[ADV.JS](https://github.com/YunYouJun/advjs/blob/5316c060fb44c4c5968e3b6932af33e8c6aa4021/docs/public/brand/advjs-mark.svg)、[Valaxy](https://github.com/YunYouJun/valaxy/blob/2b3d2a34bf04884081ba526d78a83833466c4353/docs/public/valaxy-logo.png)、[Cook](https://github.com/YunYouJun/cook/blob/76d29092ca319936209a9c30ea5595dc584a3f33/apps/web/public/favicon.svg)。SVG 补充了光栅化所需的尺寸。[立体发卡](src/world/pinwork.ts)用圆边珐琅、金色夹臂和铰链重现项目标志与纸飞机，菜单保留透明图标。[本地素材](src/art)还包含为本作生成的题字、远景、贴图和收集物。

[短音效](src/game/sound.ts)和[自适应旅程配乐](src/game/music.ts)均由 Web Audio 实时合成，离线版也无需下载音频。配乐从海边小镇一路随场景变化，变身小云时会多一层八音盒副旋律。右上角的声音按钮控制全部声音，暂停菜单里勾选「关闭背景音乐」可以单独保留音效。

## 验证与构建

```sh
pnpm -C apps/journey test
pnpm -C apps/journey lint
pnpm -C apps/journey build
pnpm -C apps/journey preview
```

构建包含 Vue 和 TypeScript 类型检查，静态文件输出到 `apps/journey/dist`。仓库根目录的 `pnpm build` 仍负责生成 GitHub 个人介绍。

## 发布和分享

《云游记》的正式地址是 [journey.yunyoujun.cn](https://journey.yunyoujun.cn/)。博客可用[封面](public/cover.jpg)配合文首的三个入口。链接里的 `?autoplay=1` 让读者直接观看。

### EdgeOne Makers 主站

Makers 项目 `yunyoujun-journey` 使用全球可用区（含中国大陆）。Git 集成监听 `YunYouJun/YunYouJun` 的 `master` 分支，从仓库根目录读取 [edgeone.json](../../edgeone.json)，安装锁文件中的依赖，只构建和发布 `apps/journey/dist`。带内容哈希的 `assets/` 可以长期缓存。日常发布无需在 GitHub 中配置腾讯云或 Cloudflare 密钥。

正式域名已开启 HTTP/2 和 IPv6，HTTP 请求以 301 跳转到 HTTPS，并保留路径和查询参数。Cloudflare 管理 `yunyoujun.cn` 的解析。下面两条 CNAME 都使用「仅 DNS」。

- `journey` 指向 Makers 为正式域名分配的地址，负责网站访问。
- `_dnsauth.journey` 指向 `journey.yunyoujun.cn.eoacme0.com`，用于 EdgeOne 免费证书的 DNS 委派验证。签发后保留这条记录，供自动续签使用。

重新绑定时，先等 Makers 域名管理显示分配的 CNAME，再申请免费证书。过早申请可能导致 CNAME 无法写入，详见[腾讯云域名接入流程](https://cloud.tencent.com/document/product/1552/140897)。

迁移前先预览游戏，配置好 HTTPS 和 HTTP 跳转。确认[验证脚本](scripts/verify-edgeone.sh)里的 `target` 和控制台分配的 CNAME 一致。在 [Actions](https://github.com/YunYouJun/YunYouJun/actions/workflows/journey.yml) 选择已部署到 Makers 的 `master`，手动勾选 `Verify EdgeOne only`。该模式保留正式域名校验证书，直连新节点逐个比对构建文件和分享入口，并检查跳转是否保留播放参数。它不会更改 DNS 或发布 GitHub Pages。

### GitHub Pages 备用站

[备用入口](https://yunyoujun.github.io/YunYouJun/) · [自动播放](https://yunyoujun.github.io/YunYouJun/?autoplay=1)

[部署工作流](../../.github/workflows/journey.yml)在 `master` 上的游戏源码、工作流或构建依赖变更时运行。它检查代码、运行测试、校验小云模型并构建应用，仅发布 `apps/journey/dist`。需要重发时可在 [Actions](https://github.com/YunYouJun/YunYouJun/actions/workflows/journey.yml) 选择 `master` 手动运行。

备用站使用相对资源路径。GitHub 的 Settings → Pages 保持自定义域名为空，避免备用链接重定向回主站。主站异常时可以直接分享备用入口，两个站点共用正式域名的分享卡片。

## 离线保存

想把这一年存下来，可以运行 `pnpm -C apps/journey build:offline`。生成的 `apps/journey/dist/YunYouJi.html` 包含游戏、两位角色和手记，保存这一个文件就能用浏览器离线游玩。手记中的外部项目链接仍需联网。普通构建会清空 `dist`，建议把需要留存的版本另存到其他目录。
