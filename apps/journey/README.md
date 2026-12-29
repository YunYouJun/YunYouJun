# 云游记

[直接看，约 88 秒](https://journey.yunyoujun.cn/?autoplay=1) · [自己玩](https://journey.yunyoujun.cn/) · [2026 年终手记](https://journey.yunyoujun.cn/?preview=year)

我是云游君。那年，我想让纸飞机飞进宇宙。

现在，先跳起来放飞它。借云空调的风越过山谷，给 Valaxy 翻一页，带着 Cook 做的番茄炒蛋去蚂蚁庄园，在 2023 年遇见小云。走到路的尽头，试着按下 ↑。一路向右的横版世界会在同一个镜头里展开，接下来往哪走，由你决定。

## 在本地玩

在仓库根目录执行以下命令，打开终端打印的本地地址。需要支持 WebGL 2 的浏览器。

```sh
pnpm install
pnpm journey
```

开发和构建时会先从本机缓存准备小云的正式版模型。没有缓存时，拉取脚本需要 Node.js 22+、curl 和网络。离线导入方法见下文。

| 地址参数           | 打开位置                                                          |
| ------------------ | ----------------------------------------------------------------- |
| 无                 | 2018 年的纸飞机，默认自己玩                                       |
| `?autoplay=1`      | 从开头静音播放到旷野，约 88 秒，途中可打开音效                    |
| `?preview=year`    | 2026 年终手记，可以保存双人合影，或从项目旁的「去这一站」进入游戏 |
| `?preview=xiaoyun` | 2023 年小云登场，加载后自动变身                                   |
| `?preview=turn`    | 路的尽头，自动播放镜头转场                                        |

分享给想直接看的朋友，可以在游戏地址后加 `?autoplay=1`。自己玩到一半也可以点「自动播放」从原地接着看。观看时按方向键、空格或点「自己玩」就能接手。暂停菜单里的「从头观看」会重置本次进度。手记和暂停菜单都会停住剧情。自动播放时切到别的标签页会暂时停下，回来后从原处继续。直接进入某一站时，`preview` 优先。

| 场景   | 键盘和鼠标                                           | 触屏                           |
| ------ | ---------------------------------------------------- | ------------------------------ |
| 山路   | ← → 或 A D 移动，空格跳跃                            | 按住方向移动，松开后点剧情跳跃 |
| 变身   | 2023 年 3 月 23 日这站起按 F，在云游君和小云之间切换 | 点「变身小云」或「变回云游君」 |
| 路尽头 | ↑ 或 W，或点击「向前走」                             | 点「向前走」                   |
| 旷野   | WASD 或方向键行走，拖动或 Q E 转向，空格跳跃         | 左侧摇杆行走，拖动空白处转向   |
| 暂停   | Esc 或右上角暂停键                                   | 右上角暂停键                   |

跳跃键旁出现剧情提示时，点一下或按一次空格，角色就会助跑、起跳，落到另一侧停下。按住向右会继续跑，向左可以取消助跑。没有提示时可以自由跳跃。

六处台阶分别对应放飞纸飞机、点亮五周年徽章、翻开博客、翻开小鸡日记、点燃亚运火炬和寄出红包。ADV.JS 的一跳由你决定。走过去和跳过去将读到不同的下一句。自动播放会选天空，在小云挥手后变身，寄出红包后变回来，最后自动迈向旷野。

星星是可选收集品。旷野里可以探访风车、小屋和桃树。暂停时可以查看收集进度、直达路尽头、重看转场、从头出发或切换「减少镜头动效」。手记跳转保留已获得的星星和已探访的地标，回到 2023 年前的章节会恢复本人形态。进度仅在本次打开页面期间保留。

## 2026 年终手记

右上角的书本可以随时打开手记。横版按项目最初出现的顺序展开，手记记录这些项目在 2026 年的新进展。明年要续写时，可以调整 [yearbook](src/game/level.ts) 的月份、文字和跳转坐标，以及[手记](src/components/Yearbook.vue)的合影和项目标志。

| 章节                                                                                                    | 横版玩法                         | 今年的记录                                                                                                   |
| ------------------------------------------------------------------------------------------------------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| [2020 · ADV.JS](https://github.com/YunYouJun/advjs/commit/deb2de0eb857b21bb1d6d886ea8d53f47b6402f6)     | 跳过或走过剧场，读到不同的下一句 | [5 月，新增文字冒险模板](https://github.com/YunYouJun/advjs/commit/d98f2c14ec1d0b9ad10a9a09b35ed050260213ce) |
| [2022.03 · Valaxy](https://github.com/YunYouJun/valaxy/commit/881e4455a8d5e1db55e12e4f46c2c5a32b66ea7f) | 跳上石阶，翻开博客               | [10 月，Valaxy 1.0](https://github.com/YunYouJun/valaxy/tree/v1.0.0)                                         |
| [2022.04 · Cook](https://github.com/YunYouJun/cook/commit/f77549b1cde910af54de20fbc62f7e84ccc6787e)     | 沿途带上番茄和鸡蛋，到摊前做菜   | [11 月，iOS 冰箱拍照录入](https://github.com/YunYouJun/cook/commit/c79d02792d6c0a8809c881ad8f0f59534f79c1ef) |
| [2023.03.23 · 小云](https://github.com/YunYouJun/yun/blob/main/set.md)                                  | 在小云的生日解锁变身             | [12 月，3D 模型集中维护](https://github.com/YunYouJun/yun/commit/18103815e079c3f5da3d308ea829c69d0b863815)   |

## 角色模型

- 云游君的[脸](src/world/hero/portrait.ts)、[头发](src/world/hero/hair.ts)、[黑外套与靴子](src/world/hero/outfit.ts)、[灰色织物背包](src/world/hero/backpack.ts)和[灰围巾](src/world/hero/scarf.ts)由代码建模，使用顶点色和描边。围巾上别着一架小纸飞机。背包取自本人照片里的灰色包身、深色织带和金属拉链，旅途中拉上拉链。仓库中不包含参考照片。用 `pnpm -C apps/journey export:hero` 导出 `apps/journey/dist/yunyoujun.glb`，也可以在命令后指定输出路径。默认路径会被下一次 Vite 构建清空。模型使用分层关节和围巾形变，内置 `Idle`、`Run`、`Jump` 三段动作，面向 +Z，脚底在 Y=0 附近。
- 小云复用 [YunYouJun/yun 的正式版 Q5](https://github.com/YunYouJun/yun/tree/main/models/xiaoyun)。[游戏适配](src/world/xiaoyun.ts)使用原模型的 Hello 招手动作、面部表情和原版发卡。变身后由游戏按步幅和腾空状态驱动骨架。模型文件保持原样，通过 Meshopt 解码，准备失败时仍可继续使用云游君。
- [清单和拉取脚本](scripts/xiaoyun)由上游 `sync.mjs` 同步，按字节数和 SHA-256 校验文件。GLB 缓存和构建副本不进 Git。有已下载的正式版时，在仓库根目录运行 `pnpm -C apps/journey assets --offline --from /path/to/xiaoyun-q5-meshopt.glb`。升级时在 `yun` 仓库运行 `node models/xiaoyun/sync.mjs ../YunYouJun/apps/journey/scripts/xiaoyun`，再追加 `--check` 校验。

## 改故事和镜头

- [场景与旁白](src/game/level.ts)集中定义台阶、星星、经历和地标。横版按位置切换旁白，停下可以慢慢读。场景坐标以米为单位。
- [自动播放](src/game/autoplay.ts)记录落脚点、停留秒数和变身时机。它和玩家共用一份[游戏逻辑](src/game/journey.ts)，以固定时间步处理跳跃、过桥和行走。转场默认持续 5.2 秒，先迈出一步，再交还方向控制权。
- [跟随镜头](src/world/camera.ts)将侧视的平行投影连续过渡到透视投影。两种投影在角色所在的焦平面保持相同的画面比例，镜头绕行 90° 时人物不会突然变大或变小。
- [场景](src/components/World.vue)由 TresJS 管理渲染循环。两段共用一台相机、一套 Three.js 坐标和同一个[玩家节点](src/world/player.ts)。Vue 管理旁白、控制键、手记和暂停菜单。

## 故事和素材

纸飞机和虚拟摇杆来自[云乐坊](https://www.yunyoujun.cn/posts/the-birth-of-yunlefun/)，面试故事来自[云空调](https://www.yunyoujun.cn/posts/air-conditioner/)。工作片段取材自[2026 简历](https://resume.yunyoujun.cn/resume/2026.yml)和[个人介绍](../../README.zh-CN.md)。小屋的灵感来自[人生不是一场马拉松](https://www.yunyoujun.cn/posts/life-is-not-a-marathon/)。

- 2021 年 7 月至 9 月在支付宝实习，做蚂蚁森林五周年活动和神奇动物徽章动效。
- 2022 年 7 月至 2024 年 5 月在蚂蚁，主要负责蚂蚁庄园前端。游戏用小鸡别墅、年夜饭和小鸡 AI 日记讲这段经历。2023 年 9 月另有杭州亚运会开幕式数字点火的线下 AR 互动小程序。
- 2024 年 5 月起在微信做红包封面。点亮徽章后长出桥、把 Cook 做的菜送进庄园、将红包折回纸飞机，都是为游戏设计的情节。

小云 Xiaoyun · 原设 [Ai_Floverse](https://twitter.com/Ai_Floverse) · YunYouJun · Q5 3D 改编。小云模型、[云朵吉祥物](https://github.com/YunYouJun/yun/tree/main/mascot)及其在本作中的衍生内容（包括运行时动作与合影）遵循 [CC BY-NC-SA 4.0](https://github.com/YunYouJun/yun/blob/main/CC-BY-NC-SA-4.0)。合影和[分享封面](public/cover.jpg)用两个游戏模型在旷野中渲染。

项目标志来自各自仓库的 [ADV.JS](https://github.com/YunYouJun/advjs/blob/5316c060fb44c4c5968e3b6932af33e8c6aa4021/docs/public/brand/advjs-app-icon.svg)、[Valaxy](https://github.com/YunYouJun/valaxy/blob/2b3d2a34bf04884081ba526d78a83833466c4353/docs/public/valaxy-logo.png)、[Cook](https://github.com/YunYouJun/cook/blob/cb83c36b4e15bbd957566314c2541bd21cdcc21e/apps/web/public/favicon.svg)。SVG 补充了光栅化所需的尺寸。[本地素材](src/art)还包含为本作生成的题字、远景、贴图和收集物。短音效由 Web Audio 实时合成。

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
