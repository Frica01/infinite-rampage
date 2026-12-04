# 《无限暴走》· 当前开发上下文（DEPLOY-SIMPLE-20261204）
> 快照：2026-12-04，东京时区（UTC+09）；本次任务期间观察，精确查询秒未提供。不是授权/实时状态/发布凭证。每次重新核对实际 ref、证据与授权。

## 0. 快照来源
- repo Frica01/infinite-rampage；迁移分支 docs/memory-revolution 基于原main bf28c42bb8d7543a238d8362be1de6ff59b7825f（原tree接口未返回，unknown）。已快进main b1374cca23386e32d2b989c8030dfdd3471d870b / tree 63b8eb19b162a640e484d99ef6dd25ee11d664b7，SMART 47275258421 attempt1 success。最终状态归档 main 639ed0c3d089553168900afea9220a278e47576b / tree 02ac801c3930f3be76cb3c9563f9b1fa80488ee1 / SMART 47275455549 completed success，FAST only。UX HUD已验main 912574bb4ae4a4cb14e2b9b3d5f4365f75116ff1 / tree 4cde0d7b6c6af4950c29c317e744516a0678e713 / SMART 47276778573 attempt1 success；最终归档 main 1e46f1dcda68737d1ed48d1b70d88240114ada59 / tree ae82d1f72c669f3f50a9cce12d8a93f480549aed / SMART 47278295225 completed success。PATCH已验main d6d0cbddd5a2aa325e0af6e0a73bc5dc22d0199e / tree dc8190e89caad60963dce5e121e8b56738f9683e / SMART 47281128327 attempt1 success；最终HUD归档main ef4e736950125164a2173e553eb92d0ae6fa40f1 / tree a9549ee6b3c2fd5d5117b17ba3d72b6bef2256a4 / SMART 47282828820 completed success；PR #50 复杂旧方案HEAD 686f9d3498bef2589a09f625f2889f0c9acd68db / checkout tree 65163d07805111f3dd545b9979a986d72e7ff907 / CI47294351128 success，用户明确废弃；新简洁方案候选SHA/CI提交后回读，勿把blob当commit。
- 已安装 Game Dev Studio 4.5.0，release pluginrel_6b124a9e093881919e7a642c627d856c；实际读主 Skill、V4.4 context-management/context-template/context-migration 与 V4.5 short-handoff。项目 [AGENTS.md](AGENTS.md)、[项目 Skill](.agents/skills/game-development-workflow/SKILL.md)；原文件 3.0 集成保留，最新通用插件优先，项目实际门禁不降级。
- 本次搜索 open PR 返回0；近期 #38–#49 已闭合且合并；旧分支仍存在（含 experiment/rebirth、feedback/*、boot-revolution、ci-revolution-*），不是活动候选/新授权，未改动或删除。#49 source head、合并 SHA、验收 SHA、纯归档 SHA 分别见 §5。历史独立实验若再授权必须重新查 HEAD/tree/PR/CI。工作区状态 unknown：远端连接器，未操作用户本地/SSH。PR #50 独立部署候选改用用户确认的简洁Compose方案，Docker专项通过前不合并。游戏运行时继续冻结。
- 原 [开发文档.md](开发文档.md) blob b885836780110c73fdc6365f4782fa95939dfc22、原 AGENTS blob 89548a5fbd9c9ffc6521c42fb4eb1a728aa6a954、旧项目 Skill blob e0dc32c32ea2d9e067fda7950e94382b00c987ce、README blob 2c470bbabb922b069a671d47e3d27bfa8fda151a，均来自上述固定 main。完整旧 AGENTS 见 [ARCH-001](docs/history/AGENTS-pre-memory-20261204.md)，内容与 blob 完全一致（65标题、216非空行未完全重复于原开发文档，非语义独有项计数）。原开发文档不删不改旧正文，仅加迁移记录。README 保留按需读；根 CHANGELOG.md、TEST_REPORT.md、TEST-REPORT.md 实际查询404；历史测试报告分布 tests/、CI产物、原开发档案，不虚构统一文件。

## 1. 目标、状态与长期授权
- 四轨自动射击+轻肉鸽+临时军团+探索成长，快速爽感、战术取舍、再玩一局，鲜艳精致卡通但不低龄；背身，四英雄/六流派、八关战役及无尽；不主动堆玩法/签到。V2.8.3；游戏正式冻结（frozen）；UX-HUD-PATCH-20261204 已完成，用户截图纠偏的窄竖屏提醒/说明在上、增加难度和如来神掌在下通过实际UI验收。横屏/桌面维持左右分区。玩法、音效、数值、存档、版本不变，不打包、不自动部署，无新阶段授权。
- 保留旧存档 rampage-v01、rampage-graphics、rampage-guide-v24、现行音频键及 save-backup.mjs；同 origin 继续，导入校验、旧字段兼容，不虚构奖励、不清卷。无账号云同步。浏览器缓存 Nginx HTML no-cache/哈希 assets immutable。APK applicationId/versionCode/证书及原生打包：N/A（无经验证原生专项/本轮未构建，不主张存在APK）。用户2026-12-04报告已部署正式 HTTPS https://rampage.frica01.cn/；原HTTP子路径仅历史。未连接生产核实当前精确SHA/证书/代理/路径/缓存。不同origin存档隔离，旧站导出JSON新站导入；不改存档schema。正式发布仍须另行批准固定目标。
- 批次特殊授权有效：仅已锚定连续批次中间阶段可 [skip ci] + 快速/必要专项，FINAL 集中累计门禁；见 AGENTS 与项目 Skill 同名章节。不能套用到本次独立迁移/正式发布/未知高风险。#41、#44 一次性提前合并已结束，不能复用为普遍豁免。普通已授权低风险默认 main，高风险与独立实验仍按原验收。

## 2. 当前实现及决策索引
- Node >=22.12、Three 0.187.0、Vite 8.4.0、playwright-core 1.65.1（package.json blob d5a9c71a8f2176c49cf42c98574cc77e3b652607）。npm ci; npm run dev (127.0.0.1:8088); npm run build; npm start。Windows deploy.bat / compose.yaml，8088:80，node:22-alpine→nginx:alpine。发布另走 release-gate.cjs，禁止 down -v。
- index.html 内联轻量启动壳 → boot.mjs 动态 import main.mjs → 顺序 classic audio.js/visuals.js/boss-skills.js/game.js，main 载入两 CSS、渲染工厂与预览/save-backup；0/15/30/45/55/70/80/95/100实际完成阶段（非字节）；菜单 inert、原 syncLaunchReadiness 20s Canvas 降级、立绘最多3s、65s总看门狗、失败刷新重试、热缓存无强制等待。game.js 逻辑/经济/输入/存档，boss-skills.js 首领；visuals.js、battle-renderer/models/view/world/effects.mjs、support-visuals、gpu-performance、preview-three、fun-costumes、dopamine-street 等渲染；style.css/arcade-ui.css 大厅HUD；ASSETS.md 记录原模型/许可。
- DEC-01 active 四轨唯一：旧 ?lanes=3/4仍进入四轨；旧三轨/切换方案 superseded（ONE WORLD，原开发文档）。DEC-02 rejected 55/65/75°俯视，五人反馈不如原背身；暂停镜头实验，历史 ?view 候选不得重新当默认，实际 main 入口忽略 legacy 视角。DEC-03 active 无闪现按钮、Q/E；game.js moveToLane 相邻单击，跨两/三格可用时闪现，冷却朝目标单步；原280ms双击方案 superseded，勿照搬旧V2.8.3条目。普通8秒/虚空6秒、单充能无无敌，原冷却为事实源。DEC-04 active 一名主角、援军实际20秒、可视24、真实四轨光幕穿越、简洁中文收益/代价/净化、预警优先；保留经济/存档/数值和原资源预算，不用视觉替换判定。
- DEC-05 active 四英雄、外观熟练度/三阶段及趣味战装纯外观；图鉴/收藏/真实点击回归，旧档不造进度；不新增强制签到。DEC-06 active 神掌2.30s局部真实目标落点，不用全屏染色/空轨爆炸，低动态；25正式击杀储能，主动怪潮不产金币/XP/正式击杀/充能/吞噬收益；自然吞噬可打断、最多两次/140%生命、135%/175%体型、奖励隔离；旧全轨统一轰炸、单靠增加怪物数量增难方案 superseded（配对模拟额外成长抵消难度，改后期速度/生命）；实际规则以 game.js 为准。
- DEC-07 active 真实成功技能触发音频，首次手势；闪身0.66s（用户MP3保音高1.55x）、如来神掌2.18s（用户WAV保音高1.85x），24kHz mono PCM16，双技能保留位/总24、普通26%/BGM32%、原冷却和暂停/静音；旧机械普通话 eSpeak/HeyGen试听 rejected、不使用；原原创foley降级保留。源权利未确认。DEC-08 active 独立启动门禁（BOOT FINAL 已合并），旧大厅等待 superseded。DEC-09 active 精准CI及用户批次节奏（见 AGENTS/Skill）；不以文档清零累计。以上决定的详细理由/证据在开发文档同阶段标题与 ARCH-001。
- 真实 CI：.github/ci/policy.json/plan.cjs/audit-scopes.cjs，.github/workflows/smart-ci.yml 与 ci.yml；FAST release-gate --self-test、audit-scopes、plan --plan；七组 logic/ui/audio/render/balance/docker/effects。npm test / npm run build / npm run test:ui / npm run test:balance / npm run test:webgl / sh tests/v251-docker.sh；audio/effects 各原 scoped-feedback-browser.mjs 模式（共享 sensory-battle-browser 与 dopamine-airstrike-browser 取并集）；save-backup 逻辑+UI。game.js/main.mjs/boss-skills.js/未知 boot.mjs FULL，visuals.js/render共享logic+render。Markdown根/docs/.agents 按原分类跳过专项但累计失败保留；当前独立文档CI应FAST，不更改脚本。真实分类器决定结果，不预报通过。

## 3. 最近成果（已合并，不等于生产）
- DEPLOY SIMPLE 候选（supersedes 复杂部署）：用户确认使用现有compose.yaml三步 down --rmi all、build、up -d，固定项目/容器/镜像Tag/8088及正式HTTPS域名；取消临时回滚Tag、旧容器保护、自动回滚/HTTPS探活，接受停服及失败后需人工修复重跑。set -eu失败即停止；不加-v、不全局prune、不清理历史镜像/构建缓存；项目镜像须专用。旧docker run/create容器首次切换可能同名冲突，README记录人工确认归属/挂载后迁移。手动健康验证与原正式发布独立FULL/备份/手工重建门禁仍在。原复杂方案PR #50 HEAD 686f9d3498bef2589a09f625f2889f0c9acd68db / CI47294351128 FAST及Docker全部成功，真实日志7条PASS，用户选择不合并该设计。历史47292148937、47293636596失败及修复全留开发档案，不冒充新候选证据。新方案原Docker基础测试逐字保留，新增实际隔离Compose首次/重部署、旧专用镜像消失、固定Tag、卷内容与独立服务、构建失败非零退出及修复后重跑；待实际FAST+Docker。生产/Windows未执行。
- UX HOTFIX PATCH · 拨乱反正：用户真实微信截图否决上轮技能置顶，旧上下顺序 superseded（原测试通过不等于符合需求）。新 index.html battleReadout 组合状态栏+DOM战斗消息，窄屏在上；技能位于原画布进化banner安全带（26%高度+46px）下方靠右，保留2固定行、战役空槽和下部走位；横屏/桌面原左右分区。普通提醒/冷却固定位置；超长内容或主动展开超过预留时自然向下避让，不裁切信息，不宣称所有展开极端状态零偏移。game.js drawBanner原样。四视口本地实际Chromium已验生产DOM/CSS探针（基于上版dist，非完整游戏）；实际新UI CI 47281128327 FAST+UI completed success，下载UI15815667043（665文件，643 PNG/20 JSON/2 WAV）、plan15815421920，实际report.json 143条中4个专项、目视全部12张alerts/expanded/campaign。竖屏320×568怪潮/神掌Y=199.671875/257.671875；390×844=271.4375/329.4375；普通6类状态可见技能坐标不变，展开避让分别+18.703125/+18.375 CSS px，横屏844×390=12/64、桌面1280×720=12/70且展开不动；按钮高52/52/48/52。四视口各7状态均下部70%道路四轨命中Canvas、guide不拦截、真实点击移至lane2，两技能各触发且不移道、冷却和战役空槽通过，无pageerror。目视普通竖屏完整提醒与进化banner在技能上方；主动展开详情可与画布进化banner/奖励文字视觉叠加（已有前景覆盖结构，尤其短屏，非按钮重叠/走位失败），不擅自改核心渲染。实际为Chromium Canvas与受控状态，非微信实体设备/自然整局，未新增WebGL/GPU/平衡/Docker。
- UX HUD FINAL：固定两技能行槽、窄屏技能先于提醒、宽/横屏保留左右分区固定顶端。main 912574bb4ae4a4cb14e2b9b3d5f4365f75116ff1 / SMART 47276778573 FAST+UI completed success；实际下载UI15813038540（643 PNG/20 JSON/2 WAV）、计划15812673610，核查完整report.json 143条记录中4个专项报告并目视全部12张新HUD图。四视口320×568/390×844/844×390/1280×720各7种状态，所有可见技能坐标零偏移，按钮高52/52/48/52 CSS px；提醒不拦截走位，四轨70%高度命中Canvas，实际触控/鼠标移动至lane2、两技能各触发一次且不改变lane、冷却与战役隐藏槽通过，四报告无pageerror。展开状态的截图仍覆盖部分远端战场（原展开信息设计），未见新按钮重叠/裁切；仅Canvas Chromium UI，未做实体微信或WebGL压力测试。无确认失败，运行时代码不追加改动。
- BOOT REVOLUTION FINAL：独立加载、门禁、冷热缓存、失败重试，测试旧 page.goto 立即点击可能先于音频监听，修为等待真实 boot ready 再真实手势，保留15s解码与原断言。最新 PR 冷321.3ms/11 HTTP、热76.9ms/0（单次CI本地，非公网/真机）；首轮3378.6/161.3ms，波动保留。9张boot及2张WebGL实图此前目视；main实际完整通过，未重下主线截图。
- SOUND REVOLUTION / 疾风掠影：用户已肯定实际听感，原两技能音效验收；最新BOOT双引擎10组技能、4 WAV哈希一致：闪身 1b28c624c876c03775357ac630bf03a06cd030dcff89100a0d8880b9c865fb66；神掌 90661dc711467ed457a2506ae45da8013b340cf28ab8ac08a8a3a0e4aeaa8259。
- PLAYER 系列：大厅/成长/设置、道路远景、怪物生态、六路线附体、四英雄/战装、技能演出及实际连续战斗。三维战装侧部重叠门禁通过，核心AABB竖屏25/648→1/648、横屏0/72，非绝对零穿模；保留诊断。CI REVOLUTION III 已实际集成7组及原FULL，V4.2发布接力/V4.3原生专项未经本项目集成验证，不宣称可用。

## 4. 真实反馈与缺陷（reported 与 verified 区分）
| ID | 来源/问题 | 状态及证据 |
|---|---|---|
| FB-01 | 五位玩家侧身差异小、希望俯视、鲜艳养成 | 俯视实际对照遭否决，DEC-02；色彩/英雄养成已合并CI，后续全员真实复验未记录 |
| FB-02 | 道路截断、大厅成长设置不明显、怪物行为不足 | PLAYER FEEDBACK #39；自动化验证，当前真实设备复验未确认 |
| FB-03 | 多巴胺第二轮及第三轮：按钮/HUD、技能轰炸、怪潮、吞噬、武器品质、战装 | #40/#41/破界显形，实际截图/像素与CI验证；主观感受与硬件未确认 |
| FB-04 | 微信英雄预览遮挡、技能位置、吞噬难辨、技能不明显、无尽过易、战装穿戴/穿模 | #42–44 反馈，神掌局部目标/后期增压/触控/混音/生态已CI验证；真机及1/648诊断风险保留 |
| FB-05 | 闪身、神掌听不清/机械配音不满意 | #47/#48修复，用户后续认可音效；完整实际PCM/双技能、用户试听与权利核验不同 |
| BUG-01 | 旧UI首次手势音频15s超时 | #49 CI 47262493006 failed；候选 ae3c7c3…等待真实ready后修复，47263762001及main 47267319853 passed |
| FB-06 | 历史光幕不可见、小屏主角偏小、静态肖像与三阶段差异克制 | 光幕CI像素回归；小屏观感/真实微信仍为观察，不擅自新阶段 |

## 5. 精确证据与累计风险
- 最近可信 main 533e5db6dfe42614a6092dbbb2fb5f65c10c8104 / tree 381200af5c100c316a83f14d4fa4429a7c748d18；实际下载计划15809742753：SMART push 47267319853 attempt1 full=true，base 31af5dbab88a43afa485f82268dc5958e0ee1606。FAST job144821027146、FULL fallback verify144821265739 success（逻辑/构建/UI/Balance/WebGL/Docker）；UI15811865253、release15811960100、dist15811608542存在；此前只查主线产物列表，非重下目视。原 main bf28c42bb8d7543a238d8362be1de6ff59b7825f 比已验基线仅 AGENTS.md、开发文档.md 两次归档增量（compare ahead2/behind0），无运行时代码累计待验。文档归档不是新SHA正式发布凭证。
| 记录 | 实际 HEAD / merge | CI/状态 |
|---|---|---|
| #49 boot-revolution | ae3c7c3ebf1fce13b3fea3845bf9f9a7098a87cc / 946c9e8fc0f5b66aa7964fd292a7590d5aad6e86 | 47263762001 attempt1 passed；checkout 29720b77a17a48a30bebdee0d5e9f4c10cb333df tree d38b72269be48bd8a337be9d1ccf949b76f71ad1；UI15808258521、release15808218560、plan15808155274，前次已验 |
| #48 | 731e9e6cdb92baffbf6be3dbf71464dff5659024 / 31af5dbab88a43afa485f82268dc5958e0ee1606 | 历史 47257943791 / main47259530363 passed，同树复用，tree0755dc2d3aab377ad20fdd2ea40dfc3ea6687ed4 |
| #47 | 342844ff9e700366549e03167e46821e56fbcbcf / 0bfac7177a922dfd4f130e443265ba626d807130 | 历史47255392594 / main47256062103 passed |
| #46 | c23d514330a58d00197862d4b7d1fca5e9dae355 / 77ee0492d064e9b11d5e5c25f980cbe4e4b88b7d | 历史47183083666 / main47244748299 passed |
| #45 | 3b27f9579c419f55ace1b1e3280f7816e8824703 / 8df7f877242a7f6500aec1879586d0af7e979d25 | 历史47174762159 passed，关闭#44 main47172931189单时钟失败 |
- 以上 PR 合并状态本轮实际查；旧 run 细节来自已确认归档，不重复下载。近期#38–44 精确HEAD/merge与历史CI映射见迁移记录及ARCH-001。历史旧失败/取消保留在原文，后续覆盖证据见对应FINAL；不能复活未完成的旧任务或声称逐个重验全部。CI链接 https://github.com/Frica01/infinite-rampage/actions/runs/47267319853 ；其他按真实run ID定位。MEMORY 主线已验 b1374cca23386e32d2b989c8030dfdd3471d870b / tree 63b8eb19b162a640e484d99ef6dd25ee11d664b7，SMART push 47275258421 attempt1 success；FAST 144847349389 success，计划15813590023实际下载核实base 533e5db6dfe42614a6092dbbb2fb5f65c10c8104、5 Markdown、full=false、verifyScopes=false、groups=[]；FULL/SMART matrix按计划跳过，不是重跑游戏测试。最终状态归档仅文档，按现行规则正常CI。
- RISK-01 OPEN：微信iOS/安卓、Safari/Chrome/桌面实体设备触控、切后台、旋转、真实音质/听感、首次加载和公网缓存、发热/耗电、硬件GPU FPS/P95及长时稳定性、实际完整局/真人平衡及留存；原软件SwiftShader/CPU/无头证据不能替代。Windows实体Docker、本地/腾讯云隔离环境与实际部署健康、HTTPS、备份导入回滚尚需确认。参考 RELEASE-V2.7.md / RELEASE-V2.8.2.md（旧三四轨内容已替代，设备/发布限制保留）。
- RISK-02 OPEN：用户提供两音源来源/游戏商业使用权、AIGC标记与授权，未证明真人录制；ASSETS.md列第三方模型CC0来源及派生，实际发布仍核验权利。旧共享模型、专业独立动作/美术不足、小屏主角及静态预览等历史观察不可冒称解决；不构成新功能授权。
- RISK-03 OPEN：1/648核心AABB诊断、真实发射/idle不等价；真机穿模/长期视效及平衡（历史军团弱/高训练碾压及模拟差异）仍需真实反馈，不能宣称绝对消除。
- RISK-04 BLOCKED release：未确认当前目标独立 FULL、设备、批准/实际生产版本、签名/回滚；不自动部署、不重打APK；V4.2 relay未验证，Android/Online 无独立已验证组。历史artifact可能过期，本轮不重新归档二进制；缺证据需重验而非猜测。
- RISK-05 migration：本轮结构/回读与主线文档CI已通过，迁移风险关闭；原主线游戏冻结不解除，若出现并发或新PR/累计代码，停止自动合并、按实际风险重新计划。旧 AGENTS 中所有历史未测/失败逐字归档，摘要非语义无损，相关风险查询时按原记录展开。

## 6. 接力
- DEPLOY-SIMPLE-20261204：只验收PR #50最新简洁候选FAST+Docker，核查原基础门禁和真实Compose重部署/镜像删除/卷及独立服务/失败退出日志，通过后合并main、复查主线CI、归档冻结。不新增部署架构或恢复自动回滚，不改游戏、不升级、不自动部署。
## 7. 历史与证据索引
- ARCH-001 [原 AGENTS](docs/history/AGENTS-pre-memory-20261204.md)，固定原main bf28c42bb8d7543a238d8362be1de6ff59b7825f、blob 89548a5fbd9c9ffc6521c42fb4eb1a728aa6a954，原65标题及全部文本；ARCH-002 [原开发文档](开发文档.md)，原blob b885836780110c73fdc6365f4782fa95939dfc22、同固定commit，保留完整旧正文；迁移记录映射长期约束/历史决策/失败与风险。README原样、[ASSETS.md](ASSETS.md) 资产；RELEASE-V2.7.md、RELEASE-V2.8.2.md 旧发布手册。
- H-01 V2.0–V2.8.3、ONE WORLD/闪现/战役：原档各标题；tests/v24-rc1-results.txt、tests/campaign-evolution-ii-paired.json、tests/player-revolution-paired-reference.json 已实际读取，历史逻辑/模拟，不当真机。H-02 REBIRTH/PLAYER/DOPAMINE/破界显形：原开发档案标题及ARCH-001；H-03 CI REVOLUTION II/III、特殊批次/提前合并：同名标题及项目Skill。H-04 SOUND/疾风掠影/BOOT FINAL：原档顶部精确记录和CI产物索引。测试路径 tests/v246-ui-evidence/report.json、tests/v251-webgl-evidence/ 为CI生成而非静态根报告；对应产物内boot-*.png/技能JSON/WAV可追溯，是否仍可下载需实时查证。
