# 《无限暴走》· 当前开发上下文（SMART-INFRA-20261204）
> 快照：2026-12-04，东京时区（UTC+09）；本次任务期间观察，精确查询秒未提供。不是授权/实时状态/发布凭证。每次重新核对实际 ref、证据与授权。

## 0. 快照来源
- repo Frica01/infinite-rampage；迁移分支 docs/memory-revolution 基于原main bf28c42bb8d7543a238d8362be1de6ff59b7825f（原tree接口未返回，unknown）。已快进main b1374cca23386e32d2b989c8030dfdd3471d870b / tree 63b8eb19b162a640e484d99ef6dd25ee11d664b7，SMART 47275258421 attempt1 success。最终状态归档 main 639ed0c3d089553168900afea9220a278e47576b / tree 02ac801c3930f3be76cb3c9563f9b1fa80488ee1 / SMART 47275455549 completed success，FAST only。UX HUD已验main 912574bb4ae4a4cb14e2b9b3d5f4365f75116ff1 / tree 4cde0d7b6c6af4950c29c317e744516a0678e713 / SMART 47276778573 attempt1 success；最终归档 main 1e46f1dcda68737d1ed48d1b70d88240114ada59 / tree ae82d1f72c669f3f50a9cce12d8a93f480549aed / SMART 47278295225 completed success。PATCH已验main d6d0cbddd5a2aa325e0af6e0a73bc5dc22d0199e / tree dc8190e89caad60963dce5e121e8b56738f9683e / SMART 47281128327 attempt1 success；最终HUD归档main ef4e736950125164a2173e553eb92d0ae6fa40f1 / tree a9549ee6b3c2fd5d5117b17ba3d72b6bef2256a4 / SMART 47282828820 completed success；PR #50 复杂旧方案HEAD 686f9d3498bef2589a09f625f2889f0c9acd68db / checkout tree 65163d07805111f3dd545b9979a986d72e7ff907 / CI47294351128 success，用户明确废弃；简洁方案 PR #50 HEAD e1dbb985212a6c24b6dcf0022722509330f132d5 / checkout 00c0f0a7832a625841165f4ba75c7c9d2a89301d / tree 48eee9c0b0b7777e57e1a494bd66c7e918b7911f / SMART 47295373392 attempt1 success；已squash合并main e8c95fa4098a5af450a05577ade89d566137a1c7 / SMART 47296036921 attempt1 success（相同完整tree复用PR Docker证据，FAST实际执行）；最终纯文档归档SHA/CI接手实时回读，勿把blob当commit。
- 已安装 Game Dev Studio 4.5.0，release pluginrel_6b124a9e093881919e7a642c627d856c；实际读主 Skill、V4.4 context-management/context-template/context-migration 与 V4.5 short-handoff。项目 [AGENTS.md](AGENTS.md)、[项目 Skill](.agents/skills/game-development-workflow/SKILL.md)；原文件 3.0 集成保留，最新通用插件优先，项目实际门禁不降级。
- 本次搜索 open PR 返回0；近期 #38–#49 已闭合且合并；旧分支仍存在（含 experiment/rebirth、feedback/*、boot-revolution、ci-revolution-*），不是活动候选/新授权，未改动或删除。#49 source head、合并 SHA、验收 SHA、纯归档 SHA 分别见 §5。历史独立实验若再授权必须重新查 HEAD/tree/PR/CI。工作区状态 unknown：远端连接器，未操作用户本地/SSH。PR #50 简洁Compose方案已通过Docker专项并合并main，主线CI成功，部署开发正式冻结。游戏运行时继续冻结。
- 原 [开发文档.md](开发文档.md) blob b885836780110c73fdc6365f4782fa95939dfc22、原 AGENTS blob 89548a5fbd9c9ffc6521c42fb4eb1a728aa6a954、旧项目 Skill blob e0dc32c32ea2d9e067fda7950e94382b00c987ce、README blob 2c470bbabb922b069a671d47e3d27bfa8fda151a，均来自上述固定 main。完整旧 AGENTS 见 [ARCH-001](docs/history/AGENTS-pre-memory-20261204.md)，内容与 blob 完全一致（65标题、216非空行未完全重复于原开发文档，非语义独有项计数）。原开发文档不删不改旧正文，仅加迁移记录。README 保留按需读；根 CHANGELOG.md、TEST_REPORT.md、TEST-REPORT.md 实际查询404；历史测试报告分布 tests/、CI产物、原开发档案，不虚构统一文件。

## 1. 目标、状态与长期授权
- 四轨自动射击+轻肉鸽+临时军团+探索成长，快速爽感、战术取舍、再玩一局，鲜艳精致卡通但不低龄；背身，四英雄/六流派、八关战役及无尽；不主动堆玩法/签到。V2.8.3；游戏正式冻结（frozen）；UX-HUD-PATCH-20261204 已完成，用户截图纠偏的窄竖屏提醒/说明在上、增加难度和如来神掌在下通过实际UI验收。横屏/桌面维持左右分区。玩法、音效、数值、存档、版本不变，不打包、不自动部署，无新阶段授权。
- 保留旧存档 rampage-v01、rampage-graphics、rampage-guide-v24、现行音频键及 save-backup.mjs；同 origin 继续，导入校验、旧字段兼容，不虚构奖励、不清卷。无账号云同步。浏览器缓存 Nginx HTML no-cache/哈希 assets immutable。APK applicationId/versionCode/证书及原生打包：N/A（无经验证原生专项/本轮未构建，不主张存在APK）。用户2026-12-04报告已部署正式 HTTPS https://rampage.frica01.cn/；原HTTP子路径仅历史。未连接生产核实当前精确SHA/证书/代理/路径/缓存。不同origin存档隔离，旧站导出JSON新站导入；不改存档schema。正式发布仍须另行批准固定目标。
- 批次特殊授权有效：仅已锚定连续批次中间阶段可 [skip ci] + 快速/必要专项，FINAL 集中累计门禁；见 AGENTS 与项目 Skill 同名章节。不能套用到本次独立迁移/正式发布/未知高风险。#41、#44 一次性提前合并已结束，不能复用为普遍豁免。普通已授权低风险默认 main，高风险与独立实验仍按原验收。

## 2. 当前实现及决策索引
- SMART INFRA FINAL：main df809d400b9309a0b9be89210cf6fad2439243b4 / tree 82bc0888f65ecc4e7486f95a55aab6160f50a007 / SMART47304545255 attempt1 success，FAST144944293694、SMART infra144944482399 success，FULL/migration skipped。实际下载plan15826535128，base 26eab037f76b7204bfc1a0583c73c694b0112891，累计12文件精确匹配，groups=[infra]、full=false、verifyScopes=false。63项门禁正反例、8组101个入口审计、实际新旧dispatcher/policy守卫、旧发布VM测试、Node/sh/bash语法全通过；无游戏构建/浏览器/GPU/音频。PR #51用户一次性提前合并；旧main47303860568 canceled（新同ref并发），旧PR47300345315最后查询仍运行，连接器无cancel接口，用户可在Actions手工取消。不冒称旧FULL成功；无已知运行时失败，按实际累计影响重新验收，原重大FULL不变。游戏/deploy.sh/compose/版本未改。通用插件V4.6.0原精准发布已安装；INFRA已实际集成此项目Skill，不冒称通用插件已同步。
- SMART INFRA（用户2026-12-04明确授权）：发布门禁/已知独立CI分类与审计脚本/工程测试走FAST+infra；精确白名单见policy及plan.selection。infra真实执行Node门禁正反例、路由/入口审计、shell/JS语法、旧发布VM测试及实际运行时dispatcher/policy差分防护，无npm安装/构建/浏览器/GPU/音频。混合取并集，核心/依赖/未知、工作流变更或原运行时dispatcher/policy实质变化仍FULL及原必要迁移门禁；证据不可读/无基线保守FULL。混合FULL+infra在FAST执行infra独立测试，不删原FULL作业。已知失败不能用分类隐去；取消/未执行从最近有效祖先累计重验实际影响范围。用户授权提前合并PR #51不等于旧FULL通过、不成为以后豁免。
- PR #51 HEAD 04983b18f982b68def9ae65177199963238a0058 / CI47300345315：FAST 56正反例、audio/effects、npm test/build/UI/balance已实际成功，WebGL及Docker未完整验收；用户授权提前squash合并main 1cd5b0a516eed816d6a971961026161aa44b7a79 / tree d7a680b84198d2368168431bd09dd02248caa18e，自动主线47303860568启动；用户要求取消，连接器无直接cancel接口，不能声称已取消。新main push由既有concurrency取消旧main run（需实时确认），旧PR独立ref若仍运行需用户在GitHub取消。历史证据链回放9个main+1同树Docker PR，3个负例拒绝，非本地gh CLI。
- RELEASE REVOLUTION（已合并，后续SMART INFRA精准验收）：日常生产更新：用户明确授权且项目完成新门禁迁移后，以干净固定SHA的最新成功main SMART及真实累计计划/作业为准，纯文档FAST须追溯有效前序证据，SMART按实际分类及并集；核心/依赖/未知/高风险CI迁移须实际FULL（SMART FULL fallback或精确同tree完整PR证据），重大正式版本/签名/正式发布接力仍须独立FULL（重大版本显式--major）。失败、取消、缺证据/过期、SHA/tree/attempt不符一律阻断。 Codex在本地Git干净checkout运行node .github/ci/release-gate.cjs（重大正式版本加--major），通过且获用户授权后对固定SHA执行git archive、记录包SHA256，SSH上传后核验，解压至目标服务全新临时目录，核实归属、配置、挂载及独立数据后完整替换源码目录（不覆盖混入已删文件、不覆盖独立配置/卷/存档、不误用其他游戏目录），执行sh deploy.sh并检查本机8088/healthz及正式HTTPS；服务器不需要Git/gh。失败保留必要诊断/备份并从上一已验SHA手工重建，不自动部署。 基线main 26eab037f76b7204bfc1a0583c73c694b0112891 / SMART47296303598 success；真实Docker47295373392及主线同树复用47296036921保留；PR #51已按用户明确一次性提前合并main 1cd5b0a516eed816d6a971961026161aa44b7a79，未宣称旧FULL成功。首轮47299873529 FAST及Audio成功，FULL npm test 83/84，tests/v251-release.cjs:14仍断言旧Linux自动回滚；仅修该实际历史断言为用户已批准的精确Compose三步、失败退出且不删卷，保留Windows/画质/HUD/Nginx原断言；新CI待复验。
- Node >=22.12、Three 0.187.0、Vite 8.4.0、playwright-core 1.65.1（package.json blob d5a9c71a8f2176c49cf42c98574cc77e3b652607）。npm ci; npm run dev (127.0.0.1:8088); npm run build; npm start。Windows deploy.bat / compose.yaml，8088:80，node:22-alpine→nginx:alpine。发布另走 release-gate.cjs，禁止 down -v。
- index.html 内联轻量启动壳 → boot.mjs 动态 import main.mjs → 顺序 classic audio.js/visuals.js/boss-skills.js/game.js，main 载入两 CSS、渲染工厂与预览/save-backup；0/15/30/45/55/70/80/95/100实际完成阶段（非字节）；菜单 inert、原 syncLaunchReadiness 20s Canvas 降级、立绘最多3s、65s总看门狗、失败刷新重试、热缓存无强制等待。game.js 逻辑/经济/输入/存档，boss-skills.js 首领；visuals.js、battle-renderer/models/view/world/effects.mjs、support-visuals、gpu-performance、preview-three、fun-costumes、dopamine-street 等渲染；style.css/arcade-ui.css 大厅HUD；ASSETS.md 记录原模型/许可。
- DEC-01 active 四轨唯一：旧 ?lanes=3/4仍进入四轨；旧三轨/切换方案 superseded（ONE WORLD，原开发文档）。DEC-02 rejected 55/65/75°俯视，五人反馈不如原背身；暂停镜头实验，历史 ?view 候选不得重新当默认，实际 main 入口忽略 legacy 视角。DEC-03 active 无闪现按钮、Q/E；game.js moveToLane 相邻单击，跨两/三格可用时闪现，冷却朝目标单步；原280ms双击方案 superseded，勿照搬旧V2.8.3条目。普通8秒/虚空6秒、单充能无无敌，原冷却为事实源。DEC-04 active 一名主角、援军实际20秒、可视24、真实四轨光幕穿越、简洁中文收益/代价/净化、预警优先；保留经济/存档/数值和原资源预算，不用视觉替换判定。
- DEC-05 active 四英雄、外观熟练度/三阶段及趣味战装纯外观；图鉴/收藏/真实点击回归，旧档不造进度；不新增强制签到。DEC-06 active 神掌2.30s局部真实目标落点，不用全屏染色/空轨爆炸，低动态；25正式击杀储能，主动怪潮不产金币/XP/正式击杀/充能/吞噬收益；自然吞噬可打断、最多两次/140%生命、135%/175%体型、奖励隔离；旧全轨统一轰炸、单靠增加怪物数量增难方案 superseded（配对模拟额外成长抵消难度，改后期速度/生命）；实际规则以 game.js 为准。
- DEC-07 active 真实成功技能触发音频，首次手势；闪身0.66s（用户MP3保音高1.55x）、如来神掌2.18s（用户WAV保音高1.85x），24kHz mono PCM16，双技能保留位/总24、普通26%/BGM32%、原冷却和暂停/静音；旧机械普通话 eSpeak/HeyGen试听 rejected、不使用；原原创foley降级保留。源权利未确认。DEC-08 active 独立启动门禁（BOOT FINAL 已合并），旧大厅等待 superseded。DEC-09 active 精准CI及用户批次节奏（见 AGENTS/Skill）；不以文档清零累计。以上决定的详细理由/证据在开发文档同阶段标题与 ARCH-001。
- 真实 CI：.github/ci/policy.json/plan.cjs/audit-scopes.cjs，.github/workflows/smart-ci.yml 与 ci.yml；FAST release-gate --self-test、audit-scopes、plan --plan；七组 logic/ui/audio/render/balance/docker/effects。npm test / npm run build / npm run test:ui / npm run test:balance / npm run test:webgl / sh tests/v251-docker.sh；audio/effects 各原 scoped-feedback-browser.mjs 模式（共享 sensory-battle-browser 与 dopamine-airstrike-browser 取并集）；save-backup 逻辑+UI。game.js/main.mjs/boss-skills.js/未知 boot.mjs FULL，visuals.js/render共享logic+render。Markdown根/docs/.agents 按原分类跳过专项但累计失败保留；当前独立文档CI应FAST，不更改脚本。真实分类器决定结果，不预报通过。

## 3. 最近成果（已合并，不等于生产）
- DEPLOY SIMPLE FINAL（supersedes 复杂部署）：用户确认使用现有compose.yaml三步 down --rmi all、build、up -d，固定项目/容器/镜像Tag/8088及正式HTTPS域名；取消临时回滚Tag、旧容器保护、自动回滚/HTTPS探活，接受停服及失败后需人工修复重跑。set -eu失败即停止；不加-v、不全局prune、不清理历史镜像/构建缓存；项目镜像须专用。旧docker run/create容器首次切换可能同名冲突，README记录人工确认归属/挂载后迁移。手动健康验证、备份/手工重建仍在；日常更新门禁由RELEASE REVOLUTION候选替代。原复杂方案PR #50 HEAD 686f9d3498bef2589a09f625f2889f0c9acd68db / CI47294351128 FAST及Docker全部成功，真实日志7条PASS，用户选择不合并该设计。历史47292148937、47293636596失败及修复全留开发档案，不冒充新候选证据。新方案原Docker基础测试逐字保留，新增实际隔离Compose首次/重部署、旧专用镜像消失、固定Tag、卷内容与独立服务、构建失败非零退出及修复后重跑；PR47295373392 FAST144913505298、Docker144913592073全部通过，实际日志三条PASS：原基础门禁、真实Compose首次/重部署旧专用镜像ID消失及固定Tag/卷内sentinel/独立服务与镜像保留、注入RUN exit17失败非零退出且未启动旧服务、修正后重跑恢复健康并验证卷内容。实际计划15821997972为groups=[docker]、full=false；main47296036921 FAST144915712341成功，计划15821954605相同tree复用已通过PR、groups=[]，未重复Docker。17行deploy.sh原样，未改compose/Dockerfile/游戏，生产/Windows/真实TLS与旧非Compose容器迁移未执行。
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
- RISK-04 release（旧一律独立FULL由本轮授权修订，旧候选已按用户授权合并，普通更新由累计SMART证据判断）：未确认当前目标独立 FULL、设备、批准/实际生产版本、签名/回滚；不自动部署、不重打APK；V4.2 relay未验证，Android/Online 无独立已验证组。历史artifact可能过期，本轮不重新归档二进制；缺证据需重验而非猜测。
- RISK-05 migration：本轮结构/回读与主线文档CI已通过，迁移风险关闭；原主线游戏冻结不解除，若出现并发或新PR/累计代码，停止自动合并、按实际风险重新计划。旧 AGENTS 中所有历史未测/失败逐字归档，摘要非语义无损，相关风险查询时按原记录展开。

## 6. 接力
- RELEASE-REVOLUTION-20261204：独立CI迁移候选，PR #51提前合并；用户明确要求停止旧复杂CI并拆独立工程专项。新SMART INFRA依真实累计差异验收；通过才冻结，不改游戏/deploy.sh、不升级、不自动部署。
## 7. 历史与证据索引
- ARCH-001 [原 AGENTS](docs/history/AGENTS-pre-memory-20261204.md)，固定原main bf28c42bb8d7543a238d8362be1de6ff59b7825f、blob 89548a5fbd9c9ffc6521c42fb4eb1a728aa6a954，原65标题及全部文本；ARCH-002 [原开发文档](开发文档.md)，原blob b885836780110c73fdc6365f4782fa95939dfc22、同固定commit，保留完整旧正文；迁移记录映射长期约束/历史决策/失败与风险。README原样、[ASSETS.md](ASSETS.md) 资产；RELEASE-V2.7.md、RELEASE-V2.8.2.md 旧发布手册。
- H-01 V2.0–V2.8.3、ONE WORLD/闪现/战役：原档各标题；tests/v24-rc1-results.txt、tests/campaign-evolution-ii-paired.json、tests/player-revolution-paired-reference.json 已实际读取，历史逻辑/模拟，不当真机。H-02 REBIRTH/PLAYER/DOPAMINE/破界显形：原开发档案标题及ARCH-001；H-03 CI REVOLUTION II/III、特殊批次/提前合并：同名标题及项目Skill。H-04 SOUND/疾风掠影/BOOT FINAL：原档顶部精确记录和CI产物索引。测试路径 tests/v246-ui-evidence/report.json、tests/v251-webgl-evidence/ 为CI生成而非静态根报告；对应产物内boot-*.png/技能JSON/WAV可追溯，是否仍可下载需实时查证。

- UX HOTFIX 微调：用户明确授权窄屏右侧两技能组相对上调约52px、直接main并跳过本轮CI；基线 7038139f37a030a072a3b23a5cfd57a1d08f65b4，只减少battleReadout最小预留及对应旧UI测试阈值，保持提醒在上、按钮尺寸/间距、宽屏与矮横屏不变。密集提醒可能缩小实际位移；未执行浏览器/真机/CI，横幅净空待实测。累计UI未验，不等于精确SHA发布凭证；不升级、不自动部署，保持冻结。


## THEME-01 · 茅山伏魔（独立美术候选）
用户明确授权纯主题开发，main基线 52f086652f0bd58fc524c6b8553d927ab0a9f67a 保持冻结；独立 theme/01-maoshan-art；实际加载通用V4.8.0 style-cartoon/craft-assets/craft-effects。完整规划、色板、稳定ID及验收合同见 docs/THEME-REVOLUTION.md；theme-lab/ 为原创矢量样板非游戏实机，192组确定性场景及映射纯函数测试通过（隔离JS），真实浏览器/实际双引擎/性能/真机待验。未修改正式游戏文件，不改数值/存档/原音效/版本/部署，不开发S弯。上次UI 52f0866 跳过CI的累计风险保留。下一阶段 THEME II 先检查样板实际视口和剪影，再接主题选择及双引擎代表小样，按真实影响选CI，不擅自合并/部署。
- I 小样补正：阴煞团/浮魂、纸马走尸、摄魂法僵/阴坛祭司、牛煞/毛僵与迅僵增加不同轮廓与法器形状；192为实际组合数。纯函数能验证输出及映射，不是灰阶视觉辨识通过；浏览器真实画面与人眼试读待验。

## THEME REVOLUTION II · 百鬼夜行（候选，待真实验收）
- 基线 I 1ed233ba315f9f35310248b9d5b837391f44dcc9，main仍52f0866，用户授权纯主题。实际读取V4.8.0 style-cartoon/craft-assets/craft-effects及项目合同；复跑I 192组合纯函数通过。新增设置页经典/茅山（预览），独立 rampage-theme-v1 偏好、WeakMap 每局锁定；无战斗RNG/存档schema修改。WebGL2新增4位原创低多边形道士、行僵/铁甲/飞僵/爆煞/盾僵/普通尸王六代表模型、原挂载及动画/批处理接口；Canvas对应轮廓绘制，保留原预警/血条/融合与原武器。特殊战装、已成长/变色/觉醒、乘车英雄及非样板敌人、特殊Boss均保留经典，明确预览，不虚报全部换装。主题资产同步生成失败回经典；原启动必需资源门禁不变。真实模型/小屏/密集效果待CI截图及真机。原音频不变，技能/法器/地图等后续阶段。
- 新tests/theme-browser.mjs复用UI/WebGL harness，在两手机视口自然入场及受控6类敌人夹具 A/B/A、局内主题锁、独立存储、数值等价及截图，未执行真实浏览器。隔离JS实际I192、自定义偏好/锁/回退与经典脚本解析通过；非原生Node/Three/浏览器证据。新增路径和main/game共享入口按实际policy须FULL；创建独立draft PR触发原SMART/FULL，保留此前UI累计未验，不迁移CI/不重复FULL。不合并main、不升级、不自动部署、不开发S弯。

下一阶段：先复查本轮真实CI与代表模型截图、I浏览器样板；仅修确认问题，达标后扩展剩余敌人/特殊Boss、友军/法器/场景（III），继续独立分支。不将本阶段预览当最终交付。

- THEME II 提交前补强：将I阶段192纯函数检查接真实UI测试，增加24/80/180原型灰阶截图（明确独立概念样板），在Node/Three中核验10个模型归一尺寸、武器锚点、真实AnimationMixer轨道与资源清理；CI待验。主题候选保留，非已通过。

## THEME REVOLUTION III · 法器通灵（候选，2026-12-04）
- 复查 PR52 HEAD c7b55e6e737ff6ae5c5878f068654c9bd365a872 / CI47342621054：FAST成功，原FULL npm test与build通过，UI失败（320x568 palm moved；提醒栈实际高135.671875px），Balance/WebGL/Docker未到达。实际下载UI15846341919，仅7张启动/经典首战图及报告，目视首战正常但没有主题、灰阶、WebGL截图；不能认定II艺术样板通过。先修已证实HUD：108px最小预留升140px（保留52px响应式减量），不改固定按钮断言，320高568的理论dock底约268px<397.6px；真实布局待验。
- 实际最新通用V4.8.1（APK增量不适用本轮），遵循V4.8 style-cartoon/craft-assets/craft-effects。鉴于II尚无真实目视通过，不批量生成剩余全部资产；本轮受控代表小样新增摄魂法僵/阴坛祭司（独立魂灯/环首剪影）、弩符卫（实际type1、独立同族衣帽、保留武器与支援行为），镇煞符/摄魂铃（原武器ID0/2、原挂载根与muzzleLocal/weaponIndex、原质量饰件与逻辑，Canvas同样式），月下古镇（world0原路面/天气/相机、屋檐低亮材质、WebGL 3实例批、Canvas同类低亮建筑）。经典无变化；仅在局锁定maoshan时使用，其他法器/友军/敌人/Boss/地图仍classic。未做技能演出、音源、S弯、存档或战斗改动。
- 移动真实themeEvidence至UI HUD后/WebGL启动后（保留全部原门禁），避免长后序失败掩盖所需证据；I灰阶24/80/180、归一/动画/武器锚点、横竖屏A/B/A八敌种、弩符卫/两法器/古镇、偏好锁与数值夹具、截图待实际CI。静态隔离JS检查/经典脚本解析非真实浏览器/Three/GPU；前次缺失证据保留。共享game/main、未知路径及上次未完FULL，原SMART fallback FULL必要，不改CI路由、不独立重复FULL、不合并main、不升级、不部署。样板实际通过后才批量扩展剩余13类覆盖之外资产，之后IV神雷。

## THEME REVOLUTION III · 万物有灵 / 样板纠偏（2026-12-04）
- 实际复查 PR52 HEAD 98f3bd0b95e35b090bb7d3b562a8b6e4e3408051 / CI47344945644：FAST145082068481 与 FULL145082206206 completed success；npm test、build、UI、Balance、WebGL、Docker全通过。下载实际UI15848843285（679文件）、release15850501602（779文件），目视主题全部22张（6张独立原型含24/80/180灰阶与16张实际双引擎A/B/A+铃）。报告390x844/844x390两引擎的主题切回和受控状态一致（110HP、19伤害、5射速、2队员、0金币）；Canvas主题敌计数7、WebGL8（报告口径不同，未证明漏渲染）；无真人或真实GPU证据。
- 美术样板未完整批准：Canvas古镇远景仍用现代阶梯城市天际线；WebGL屋顶实际呈堆叠平板，辨识不足。灰阶拥挤原型远端剪影仍不易区分，真实战斗远端密集标签/怪物识别及小体型法器可读性待后续视觉复验；不批量扩展或声称15/9/8/4全部完成。仅针对已定位场景问题修改：Canvas主题山脊连续轮廓、飞檐多边形；WebGL共享挤出飞檐屋顶、临街木柱横梁与低亮窗格，维持3批实例、确定性布局、原道路/镜头/战斗/RNG/存档/音频；经典分支不变。静态JS解析与Canvas模拟路径经典等价/主题差异通过，非Node/Three/真实浏览器；新候选实际截图/性能及累计CI待验。仍按当前累计分类，不降门禁；不升级、不合并main、不部署、不开发S弯。下一轮先目视纠偏及近远剪影，再按合同扩展剩余资产。

## THEME III · 万物有灵 / 角色明度纠偏（2026-12-04）
- PR52 HEAD 0a773e32e6e7a27cda596242be3e3ab3670d584a / CI47355682207 FAST145119431801、FULL145119573323 completed success，logic/build/UI/Balance/WebGL/Docker全通过。实际下载UI15855536675（679文件）、release15854767035（779文件），目视22张主题截图（6原型灰阶/色彩，16实际双引擎A/B/A+铃）；Canvas山峦替代现代天际线，WebGL飞檐/窗格实际可见。场景纠偏通过；WebGL主题怪物深蓝/深紫服装在青灰道路上明显偏暗，远端同形剪影难区分，原灰阶高密度仍不可读；非真人/硬件GPU验收。
- 仅纠正已确认的怪物可读性问题：8个代表敌种提高衣料明度、保持朱砂预警，增宽帽沿明度带、铁甲胸片及肩甲、飞僵翅形和双法僵胸部符纹；双引擎同主题独立分支，经典/数值/存档/音频不改。测试加入8种衣料相对道路基础色亮度比>=2.4的代理门禁（非真实像素/真人辨识）；隔离JS解析及8项亮度比实际通过，新候选真实浏览器/Three/灰阶与完整CI尚待验。样板怪物尚未完整批准，按用户条件不批量扩展；不合并main、不升级、不部署、不开发S弯。

## THEME III · 万物有灵 / 全面觉醒（2026-12-05）
- 实际复查 PR52 HEAD c8a56066efa1033e57b51da0d83cb2c57f10b061 / CI47364262133：FAST145149671135、FULL145149817060 success，原逻辑/构建/UI/Balance/WebGL/Docker全通过。下载UI15859184879（679文件）、release15857564706（779文件），目视22张主题截图：山峦、飞檐仍正常，八代表敌种衣料相对道路明显改善，24单位灰阶原型有可读轮廓；80/180原型远端重叠仍有风险，横屏远端标签密集，不是实际高压/真人/硬件GPU验收。代表小样允许扩展候选，保留阶段V真实高压辨识门禁。
- 扩展基础主题覆盖至15敌种（迅僵尖帽、阴煞灵核、毛僵毛领、纸马走尸、蛛煞多足、牛煞角、浮魂）、9法器、8援军（战车及机甲进化另造型，原坐骑主角仍经典）、4战区（竹林、鬼市、古陵），共29模型key含4英雄及2进化变体。双引擎共享ID/色板；仅展示，原弹道muzzleLocal/装备饰件、车辆布阵/进化尺寸、道路、天气、战斗数值/RNG、存档、声音不改。原有英雄特殊战装及特殊Boss/巢穴/巨型/固定首领仍经典回退，不冒称所有特殊资产换装；不开发神雷、S弯。
- 静态隔离JS解析、15个基础色亮度比>=2.4、29键/15敌/8援/9武器/4场景映射和经典回退通过。新CI新增全部模型归一/动画/锚点、9武器壳、扩展受控实景双引擎及横竖屏逐武器/战区截图，尚未跑真实Three/浏览器。按实际累计共享入口FULL，不降低门禁、不重复触发、不合并main、不升级、不部署；新候选实际视觉、性能及真实设备未验。

## THEME IV · 天降神雷 / 前序入场测试纠偏（2026-12-05）
- PR52 HEAD 1a6d2946b0c233489a8090e70597d6c6c67fc807 / CI47372950877 attempt1：FAST通过，FULL WebGL运行约24分34秒后取消，Docker未执行；当时未证明具体超时原因。同SHA UI15864390102、release15864285224已下载并目视62张主题图（56实际双引擎、6原型），基础15/9/8/4呈现，援军遮挡/法器远端辨识及80/180重叠仍列阶段V风险。
- attempt2 FAST145214298661通过，FULL145214297752 failure：npm test/build/UI/Balance通过，WebGL运行10分53秒后在 tests/dopamine-surge-browser.mjs:18 失败 assert(initial.every(([z,b])=>z>b&&z<=4.5))；Docker skipped。日志无原始深度值，因此不把推断当已证实数值。代码证实测试真实点击后经历多次异步浏览器查询才暂停，原roadEntry只有.72秒、游戏帧在play会推进到z===base；软件WebGL易错过初始采样窗口。该断言不允许放宽。
- 仅修测试取样时序：同一真实DOM点击任务中在原onclick之后捕获20只敌人的初始深度/入场剩余时间并暂停，保留原断言、按钮/提示/后续.30+.72真实模拟/截图门禁，增加逐敌剩余.72及失败诊断；不改变game.js、战斗RNG、音效、数值、存档、CI超时或门禁。隔离JS解析及提取实际beginRoadEntry/advanceRoadEntry的初始/中途/交接、20敌事件顺序模型通过（非真实浏览器）。新候选实际CI待验。未证明生产逻辑缺陷，亦未证明此修复已解决远端失败；不得盲目重跑旧SHA。前序完整门禁通过才接天降神雷；不合并main、不升级、不部署、不开发S弯。

## THEME REVOLUTION IV · 天降神雷（滚动候选，2026-12-05）
- 用户明确要求滚动开发：III基础资产与IV纯技能表现无硬依赖。PR52 910c13a / CI47386723435 实际FAST、逻辑、构建、UI、Balance通过，WebGL运行中、Docker未执行；先前62图代表资产验收与拥挤风险保留。手动怪潮修复未完成WebGL验收；旧run若被取消不算通过，新累计FULL继续覆盖全部门禁。
- 复用drawAirstrike/airstrikeFX/原12真实目标聚类和2.30秒周期，茅山独有符阵、聚能、雷柱、余韵；双引擎同一前景Canvas，经典金掌不变，低动态静态符阵、低画质减少笔画/粒子，确定性路径、无全屏闪光、无新3D资产/纹理；原技能即时伤害、能量、范围、冷却、音源、按钮文字、存档均不改。
- 隔离JS语法4文件、四阶段确定性、低画质预算（高/低Canvas调用 [["seal",69,61],["charge",109,87],["strike",127,107],["decay",83,71]]）、低动态静态、经典零绘制、game.js仅drawAirstrike插入两行通过，非浏览器/GPU性能。新增实际技能事件A/B/A伤害/能量/目标一致、两手机视口四阶段+低动态截图及单目标不跨轨；保留原金掌和音频测试。新候选真实CI与截图未验。不合并main、不升级、不部署、不开发S弯。下轮复核累计CI及真实神雷截图，再滚动高压辨识。

## THEME REVOLUTION V · 百鬼同屏（滚动候选，2026-12-05）
- PR52 HEAD 98424a5a682e1d870bbacda72a776c196b22201c；前序CI47386723435 WebGL取消，Docker未执行，手动怪潮修复尚未获得完整证据。IV CI47390373711 FAST145242151535通过，FULL145242312954 logic/build通过、UI失败：paintThunder ellipse原生7参数只传6个，Balance/WebGL/Docker skipped。仅修已证实神雷异常：补rotation/start/end完整参数，并强化模拟Canvas原生参数数量与有限值检查，保留全部原门禁。
- 前序真实62图记录援军遮挡/法器可读性及80/180密集剪影风险。Canvas茅山援军原绘制顺序在主角/法器之后，改为主题援军先画、主角后画；经典仍原顺序，援军位置/占位/武器挂载/原战斗逻辑不改。WebGL暂不猜测改LOD、遮挡或材质，待实际截图和数据定位。
- 新 tests/theme-density-browser.mjs 接原双引擎themeEvidence：320x568、390x844、844x390、1280x720 × 24/80/180敌，真实enemy()生成、原180上限、15种/四轨/8援军、原draw()及原launchAirstrike，实际彩色与截图转灰阶、180低画质、神雷叠加，记录真目标、实际投影、援军/法器渲染计数、标签候选、调用/三角形/LOD/资源、8帧CPU绘制及RAF间隔P50/P95和实际后端字符串。固定场景不是自然战斗帧率；暂停绘制GPU计时可能为空，软件WebGL不等于设备GPU；灰阶图与投影/计数不自动证明人眼辨识/无遮挡。未擅改数值/存档/音效/版本/部署/主线/S弯。
- 隔离JS语法4文件、四阶段原生参数契约代理与绘制预算 [["seal",false,69],["seal",true,61],["charge",false,109],["charge",true,87],["strike",false,127],["strike",true,107],["decay",false,83],["decay",true,71]]、三组密度布局检查通过，非真实浏览器；新累计CI及真实截图/数据尚未验，先按数据定位剩余遮挡和性能，不声明最终通过。

## THEME REVOLUTION VI · 疏密有致（滚动候选，2026-12-05）
- 复查PR52 HEAD 3abfdd23ed5556b1818e635a31b88a889b25db77 / CI47391381948：FAST145245371428通过，FULL145245498749逻辑/构建通过、字体准备中；仅ci-plan15870538035，未取得最新神雷/24/80/180彩灰截图与性能报告。复看前序实际WebGL横屏拼图release15864285224，远端标签明显重叠、援军靠近底边、法器难辨。前序截图不是本SHA证据；不虚报GPU、神雷或密度验收。
- 本轮仅针对已确认的茅山WebGL文字遮挡：测量真实文字包围盒，优先保留Boss名称/生命、巢穴、蓄力及弱点文字，再按角色信息优先级/近远选择不重叠的可选文字；所有血条、护盾条、实际危险预警、模型、弹道和经典文字顺序保持原样。必保文字互相冲突仍不隐藏；尚未证明完全无重叠。新增实际渲染标签候选/绘制/省略计数及浏览器生产函数断言。仅隔离JS语法、5项冲突夹具及180项合成布局（必保6项全部保留，非真实场景/性能）通过；真实截图、主角净空、武器、LOD瓶颈待新产物后定位。未改Canvas/战斗数值/存档/音效/版本/主线/部署/S弯。累计FULL保留，滚动提交若取消前序不算通过。

## THEME REVOLUTION FINAL · 浑然天成 / 独立候选冻结（2026-12-05）
- PR52 draft，已验代码SHA 20a262d71e0d2bfad103ec92327eaadbecacd8f4，main base 52f086652f0bd58fc524c6b8553d927ab0a9f67a 保持不变。CI47392043421 FAST145247892103、FULL145248015864 completed success：npm test/build/UI/Balance/WebGL/Docker全通过，累计7/7，不把前序取消/失败算通过。实际同SHA归档UI15876253460（90,605,663 bytes，773 entries）、release15876178306（153,010,134 bytes，879 entries）、dist15875907179（6,898,911 bytes）。实际解包UI/release并目视62张WebGL IV/V图（10张四阶段/低动态，52张四视口彩灰/神雷/低画质），结合前序已查62张Canvas。链接：https://github.com/Frica01/infinite-rampage/actions/runs/47392043421 ；前序验收PR日志7419764635。
- 24组同SHA密度JSON全部draw前后状态不变，四轨、15种、8援军，法器0/2/8，12真实投影落点；24/80/180击杀8/23/48，存活16/57/132。WebGL报告两视口技能经典/茅山A/B/A一致，伤害后存活HP700/850、2.30秒、能量归零、单目标不跨轨与低动态门禁通过。手动怪潮三视口报告20只初始z3.83–4.03、base1.18–1.38，后续入场交接及40只门禁通过；此前竞态修复实际WebGL验收通过。两份实际WAV均重新计算SHA256与基线一致：airstrike 90661dc711467ed457a2506ae45da8013b340cf28ab8ac08a8a3a0e4aeaa8259；playerBlink 1b28c624c876c03775357ac630bf03a06cd030dcff89100a0d8880b9c865fb66。
- WebGL中画质24/80/180候选标签8/21/49，四视口重叠过滤2 / 8–14 / 32–40，180保留9–17；实际密度夹具required=0，不冒称测了必保预警互撞，生产布局冲突夹具另有必保检查。截图确认可选文字降噪和神雷符阵/雷柱可见、低动态无雷柱；聚能/余韵偏弱，180远端血条/伤害飘字/剪影仍挤，横屏后排援军裁边、部分法器偏小，尚非生产级美术全优/真人体验。作为独立实验候选冻结，保留这些限制，不盲改玩法/镜头/LOD。
- 同SHA Canvas中画质CPU draw P95 24:2.4–4.3ms、80:4.0–4.6ms、180:3.8–4.7ms。WebGL后端ANGLE SwiftShader软件渲染（gpuMs=null），中画质24:8.6–10.1ms、80:153.8–353.5ms、180:17.2–26.3ms；80每组8帧中出现单次尖峰，根因未确认，不宣称LOD性能缺陷或硬件提升；180低画质10.9–21.0ms；180 calls758–785、triangles100212–100956、far19–22。8帧冻结绘制/RAF，非自然游戏FPS或设备GPU，真实手机性能未认证。
- 本次仅更新CONTEXT与开发文档，已验运行时代码保持不变；文档提交可能触发新CI，不将新SHA状态说成已通过。冻结新增功能与独立候选，PR保持draft，不合并main、不升级、不部署、不开发S弯、不重打APK。若将来明确要求生产合并，需另行确认残余视觉问题与真实设备体验；本轮无新增确认自动化失败，不主动开启阶段。

## LAST STAND I · 一夫当关 / 隔离玩法灰盒（2026-12-05）
- 用户确认体验茅山主题后授权合并，PR52已合并main 3642bc03980af520da49be0f3fb6d05498936f28；前序主题验收CI47392043421、归档CI47403491802通过。用户继续开发，恢复此前A线单路守关设想，与B线茅山换装分开。此轮仅解冻隔离样板，原四轨、背身镜头、V2.8.3、存档/音效/部署/正式入口保持冻结；未授权新模式并入生产。
- experiment/last-stand-01 独立分支；experiments/last-stand/index.html 自包含Canvas灰盒，不进入Vite生产入口、不读取/写入存档、不依赖游戏资源或第三方包。固定守将、单条平滑曲线（弧长1630.92）、三波38敌、普通/迅捷/铁甲三类，按住锁敌连续射击、拖动切换、漏怪扣防线、暂停/恢复/胜败/重开；不引入额外成长、正式收益、技能或最终美术。打开HTML或本地静态服务器；横屏优先，竖屏提示旋转。独立Canvas灰盒非原双引擎。
- Node实际执行 node experiments/last-stand/test.cjs 对应本地完全相同blob，退出0：精确模拟38击杀、100HP胜利（29.28模拟秒）、无输入失守（8漏怪）、单目标击杀及重开；不等同真人。Chromium真实页面加载同HTML文本（file://受环境策略阻断，使用set_content），844x390及1280x720模拟触控按住/释放、暂停恢复通过；844x390 Playwright虚拟时钟无输入失守/重开通过，无pageerror；实际目视844x390战斗截图，尚未真实手机、人工完整胜利、自然FPS、乐趣验证。源码不含作弊接口、持久化或网络。下一轮依据样板体验判断节奏与输入，先验证乐趣再扩展；不合并main、不升级、不部署、不重打APK。
- V5.0，读取主Skill、项目AGENTS/Skill、当前CONTEXT、权限预检、CI决策、记忆合同及genre-tower-defense/craft-design/craft-playtest。隔离原型不创建目标main PR，避免未必要的原游戏CI；若将来接入正式入口，按真实累计分类及原完整门禁，不能用本地灰盒替代。历史文档仍完整保留，主线已验主题残余风险不清零。

## LAST STAND II · 万夫莫开 / 流派与成长灰盒（2026-12-05）
- 用户明确授权继续独立灰盒，基线 experiment/last-stand-01 d1c237a；main 3642bc0 不变，原四轨、V2.8.3、存档/正式收益/音效/发布均冻结。三波16/28/42共86敌，间隔.48/.32/.24秒；速射单体、贯穿直线最多3目标、爆裂76世界像素半径最多5目标，副目标减伤；每波清空后3选1，暂停成长，所选流派切换且该流派等级+1（每级伤害+25%），两次选择、无永久存档。可触控拖动锁敌、暂停/胜败/重开，不增依赖、不接正式入口。
- 本地 Node `node experiments/last-stand/test.cjs` 退出0，最近关门优先确定性模拟：速射86击杀/100HP/37.43秒/266次射击/峰值14；贯穿86/100/29.57秒/132次射击/62次多目标/峰值4；爆裂86/100/30.78秒/124次射击/63次多目标/峰值4；空闲失守8漏怪。无效选择、重复选择、重置检查通过。理想策略全部满血且群伤峰值仅4，说明压力和策略差异还需真人试玩及更有挑战的波次；不声称密集场景或平衡已最终验收。
- 本地 Chromium/Playwright 真实 Canvas 渲染及 CDP 触控、虚拟时钟、仅只读追踪目标：844x390 贯穿→爆裂实际全歼86/100HP/62次多目标，胜败/暂停/重开断言通过后进入第二视口，整次双视口调用因时限中断；667x375 单独重跑退出0，爆裂→贯穿全歼86/100HP/68次多目标，选择按钮44px以上且横屏可达、暂停恢复、失守8漏怪、重开恢复100HP/无成长、无pageerror。保留实际667 runner `browser-test.py` 及 browser-report.json；HTML、Node、浏览器脚本、报告均比对已运行本地 Git blob。真实截图已目视成长弹窗、战斗及844胜利；瞬态多命中特效截图未充分捕捉，计数不等同视觉效果通过。虚拟时钟/自动策略不是自然帧率、实体手机或真人体验。
- 本次仅隔离实验目录与CONTEXT/开发文档，无main PR/额外CI、无升级、无部署。采用Game Dev Studio V5.0；正式集成前按项目真实CI合同验证。下轮应优先解决过于容易/怪潮同屏量不足、流派取舍及群伤视觉反馈；先玩家验证，不堆完整美术。

## LAST STAND III · 兵临城下 / 编队与战术压力（2026-12-05）
- 独立实验基线 bfdb631，main 3642bc03980af520da49be0f3fb6d05498936f28 不变。三波24/48/66共138敌，23个六人编队，队内短间隔、队间喘息，沿同一曲线小幅横向错位（不是新增轨道）；迅僵速度154、铁甲速度64/HP125、爆裂对铁甲减伤35%，原型独有参数。实时在场数量及近关门警示，0.32秒有界命中特效：贯穿光束延伸至实际最远命中，爆裂实际76半径、受击环与多目标数。保留原速射/贯穿3/爆裂5上限、两次成长及局内隔离。
- 实际 node experiments/last-stand/test.cjs 退出0，15组（3流派×5策略）：最近关门、迅僵优先6组胜利，远端优先/30%操作时间/空闲9组失败。最近关门速射/贯穿/爆裂均138击杀、100HP，72.45/50.38/57.32模拟秒；峰值46/32/32（II为14/4/4）；贯穿100次/爆裂123次多目标。远端优先分别38/105/45击杀失守；爆裂5目标上限、铁甲HP113.3、范围外HP44、无效/重复成长及重开通过。仍存在理想策略全满血，30%间歇操作第一波失败，并不代表真人难度已平衡。
- 实际 Chromium + Playwright CDP触控、虚拟时钟及只读目标追踪：844x390、667x375两个独立进程均退出0，贯穿→爆裂全歼138、100HP、127次多目标、峰值38，按钮>=44px、暂停冻结、恢复、空闲失守7漏怪、重开重置、无pageerror。各6张实际截图目视：25只密度、真实多命中贯穿/爆裂、成长、胜败；爆裂靠入口仍裁边，血条/剪影叠压、密集敌人主要集中在入口，后续需优化道路全程的战术利用和可读性。自动策略非真人，虚拟时钟非自然帧率，实体手机未验。HTML、Node、浏览器脚本和两报告与本地执行Git blob逐一一致。
- 保留II报告原文于固定父提交 bfdb631 的 experiments/last-stand/browser-report.json，当前新增两视口III报告，不清历史。仅修改实验目录及CONTEXT/开发文档，不触发原游戏全量CI、不创建目标main PR、不合并、不升级、不部署、不读写原存档/奖励、不重打APK。正式集成需单独授权和原累计门禁。下一轮优先实测战术路段、改善边缘特效和重叠，并考察真人实际操作强度；不盲目继续提高数值。

## LAST STAND IV · 运筹帷幄 / 道路战术与可读性（2026-12-05）
- 基线 f1bfa4f，用户授权仅独立灰盒。单路曲线、23组六人、138敌、原型敌种/伤害/速度/成长/攻击间隔及穿透3/爆裂5/76半径完全保留。将同一实际命中算法抽为纯 hitPlan，供实际射击和按住锁敌预览使用；四等弧长路段入阵/折返/交汇/关前显示实际在场及最佳可命中数，群伤流派虚线圈标记该段机会目标，不自动攻击/改数值。路况每.2模拟秒或敌数/状态/流派变化刷新；提示非持续保证，实际伤害实时计算。临关按剩余路程/各敌原速度计算<=2.8秒预警、最早破门倒计时及目标描边，非假定统一速度。
- 显示层保持原位置/判定：画面0.92等比留边，触控坐标逆变换，真实爆裂76范围不改；去掉满血普通血条，受伤/锁定/临关血条按锁定优先、ETA排序，包围盒去重，轮廓描边及锁定目标最后绘制；命中数文字留边。未承诺所有敌人无重叠。真实截图发现结算时路况缓存残留，修复状态/敌数变化立即刷新并加四段归零断言；保留剩余入口剪影密集、顶HUD附近爆裂圈交叠，不冒称无遮挡。
- 本地 node experiments/last-stand/test.cjs 退出0；原III 15组策略与边界报告逐项一致，6胜9败。新增四段×两流派8组每段12敌固定密集夹具：贯穿最优3，逐目标平均3/2.9167/2.9167/2.8333，最小3/2/2/2；爆裂每段平均及最优5，均为饱和密集场景，不证明某段普遍最佳；预览与实际volley命中一致且预览无状态修改。300距离迅僵ETA1.948秒、铁甲未达阈值，重叠血条保留锁定项，坐标逆变换误差0；第一次血条夹具错误（不同体型不重叠）修为同体型真实冲突后通过，未放宽断言。
- 实际 Chromium/Playwright CDP触控及虚拟时钟，844x390/667x375 最终复验两个进程退出0，138击杀/100HP/峰值38，多目标130/127；实际无输入失守7漏怪，临关1只1.9秒画面、暂停恢复/两次成长/重开及结算四段归零通过，页面异常0。真实14图目视含密度、贯穿、爆裂、危险、成长、胜败；有效射击仍多集中入口，路段提示提供选择但尚未证实玩家会自然利用整条道路。虚拟时钟非自然FPS，真实手机/真人策略体验未验。最终HTML/Node/浏览器脚本/两报告逐个Git blob哈希与实际执行一致。III报告可从固定f1bfa4f恢复。
- 仅实验目录、CONTEXT/开发文档更新；原四轨、main、V2.8.3、存档、音效、正式入口不改；无额外远端CI/PR/升级/部署。正式接入需单独授权及真实累计门禁。下一阶段优先真人试玩/实际操作节奏，若继续实验可验证有约束的射程或主动战术时机，先单独A/B，不直接增加数值或重构。

## LAST STAND V · 决胜千里 / 射程 A/B 独立实验（2026-12-05）
- IV 基线 f42f508，原 experiments/last-stand/ 完全不覆盖，新目录 experiments/last-stand-v/，同一HTML开局选择A全图或B主目标中心650世界单位射程，局内/暂停/成长不切组。138敌/单路/编队/伤害/速度/等级/间隔不改；B超程可锁定但不射击、不耗冷却、不伤害，贯穿副目标亦限射程，爆裂以射程内落点为中心原76半径可溅射到圈外。可见蓝线、射程提示、实际hitPlan路况及临关预警；玩家手动选择等候/近关/密集目标，不增加主动技能或收益。
- 本地 Node test.cjs 退出0，36组（2模式×3流派×6策略）。A近关/迅僵/机会优先9胜，B近关/迅僵速射两败、其余对应7胜；两组远端/30%间歇/空闲均败。近关A速射/贯穿/爆裂138击杀满血72.45/50.38/57.32秒；B速射131击杀失守84.15秒，贯穿/爆裂138满血69.82/80.48秒。B机会策略（临关ETA优先、否则实际命中数）速射135击杀3漏怪19HP/81.07秒胜，贯穿/爆裂138/100HP/61.98/69.28秒胜。近关B首击2.38秒、A0.22秒；B近关贯穿4段射击32/54/168/0对A134/107/0/0，B爆裂34/48/157/25对A110/129/4/0；B近关峰值54/54/47，A46/32/32。逻辑夹具验证超程预览0、不耗冷却/不伤害，A同目标可打，B合法贯穿命中1；初次错误假定整个入阵段均在圈外，实际圆与路径相交，改为可观察首击延迟和真实超程夹具，不更改玩法。blocked是尝试帧数而非射击数。原测试输出保留本地，源码已比对Git blob。
- 实际 Chromium CDP触控+虚拟时钟：A844x390完整runner退出0，贯穿→爆裂138/100HP/127多目标/252射击/峰值38，结算路况归零、切B重开、暂停及空闲失守7漏怪通过，0 pageerror。B667x375同runner实际超程触控断言及胜利前断言通过，真实截图显示138击杀/100HP/127多目标/74秒；后续流程工具超时，未生成完整B JSON，不冒称完整同次runner通过。独立生命周期脚本退出0：B暂停冻结/恢复、19.2模拟秒7漏怪失守、切A重开100HP零成长零击杀，0 pageerror。9张实际截图拼图目视，射程边界聚集、提示可能遮挡入口小怪；浏览器A/B不同视口与不同轨迹，非严格同口径体验统计，虚拟时钟非自然FPS，真人/真机/乐趣假设仍未验。两份真实报告、HTML/测试脚本均与本地执行Git blob一致。
- 暂保留A/B并列供用户实际试玩，不判定B更有趣，不覆盖IV，不进入正式入口、不合并main、不升级、不部署、不读写原存档、不重打APK。主线 3642bc03980af520da49be0f3fb6d05498936f28。下一步以真人A/B反馈决定采用、调射程或放弃，不主动堆数值或扩建美术。

## LAST STAND VI · 进退有度 / 射程候选收敛（2026-12-05）
- 用户继续实验；未收到真人A/B偏好反馈，不假定已试玩。基线8a573ff；IV和V完整保留，新增 experiments/last-stand-vi/，A无限/B650/C740开局切换，默认C供试玩而非正式采纳，局内不切组。C沿用B真实命中规则，仅射程740，原138敌/编队/流派/成长/伤害/速度/弹道/半径不变。主线和存档完全隔离。
- 实际Node range-sweep.cjs退出0，7射程650/680/710/740/770/800/830×3流派×5策略=105组，胜7/8/9/9/9/9/9（各15组，非真人胜率）；近关/迅僵/机会速射剩余防线分别650:0/0/19、680:0/19/46、710:19/46/73、740:73/73/73、770:100/73/100、800和830:100/100/100。740近关贯穿/爆裂100HP；中后段射击比例速射54%、贯穿16%、爆裂33%，650对应77/66/69%；770贯穿仅2%。选740作为折中试玩候选，不宣称全局最优；仍保留650高压和无限射程。原36组test.cjs复验退出0（逻辑报告一致）。原105组完整JSON本地哈希67728cbaa1788044fefbe213220fc0bc909ab99d，可用同源码重现。
- V精确HTML blob 4bc943d、原runner dea3462，补测667x375 B完整流程产出v-recheck-B-667.json：138/100HP/128多目标/272射击/峰值46，首击2.432s，路段32/93/123/24，切A重开、暂停、失守7漏怪、再开局及零异常通过，前序超时不算通过。VI同667x375 A/C两进程最终退出0，贯穿→爆裂，分别138/100HP/130与124多目标/255与272射击/峰值38与42，首击0.08与1.84s，中后段27/255与80/272。C真实超程不伤害、实际群伤、两次成长、结算四段清零、切A失败重开通过；A切B失败重开通过。第一次并行测试调用时限中断产生EPIPE，重跑完成，非游戏异常。三个报告逐个比对实际本地Git blob。真实9图目视，C射程边界仍聚怪，HUD射程提示可能压住入口，选A开局前底层未开局HUD仍为默认C（遮罩内选择按钮正确，开始后状态正确）；不宣称正式美术/真机/自然FPS/真人乐趣。A/C同尺寸同策略但触控时序非精确配对，B为V精确原版补验。
- 只新增独立实验目录、CONTEXT与开发文档；不覆盖IV/V、不修改原四轨/main、不升级、不部署、不触发无关原游戏CI、不重打APK。下一步以真人A/B/C试玩反馈决定保留、改动或放弃有限射程；不再堆叠灰盒或擅自进入正式美术。原正式集成门禁仍保留。

## LAST STAND VII · 山门伏魔 / 独立国风美术样板（2026-12-05）
- 用户要求滚动开发，恢复VI基线 ed9b3c7；A/B/C真人偏好仍未验，不假定已试玩或正式采用C。美术样板与射程决定无依赖，独立新增 experiments/last-stand-vii/，IV/V/VI目录完整保留，主线及存档隔离。采用通用Game Dev Studio V5.0及style-cartoon/craft-assets/craft-playtest，原创程序化Canvas绘制，青石蜿蜒道路、低饱和青绿色林地/树石草、朱色山门、金黄背身道长及青蓝行僵/橙迅僵/紫甲僵；敌人朝向沿路径切线、步伐随模拟时间变化；静态地形仅生成一次并复用Canvas，不引入外部素材/依赖、网络或新存档。样板不宣称生产级高清或3D美术完成。保持原命中/血条/警示/机会提示；射程提示移离入口。
- 实际对比VI与VII script id=core字节完全相同（6678字符，SHA256 ef7387b7cb135f6bcb1e0d7fa8393a6f356fb67d9c668c6bfa7208872fdb3d8f），138敌、路径/速度/伤害/成长/射程、逻辑完全不变。node test.cjs退出0且36组报告与VI逐字节cmp一致；105组原扫描不重复跑，基于核心相同复用历史结论，不虚构本轮执行。仍保留A无限/B650/C740默认候选，不调平衡。
- 实际Chromium/Playwright两次完整运行 browser-test.py 667 C、844 C退出0：贯穿→爆裂均138击杀/100HP/273射击/126多目标，峰值44/43，真实触控超程拦截、群伤截图、两次成长、结算路况归零、切A重开、暂停、失守7漏怪、再开局和0 pageerror；模拟触控/虚拟时钟/只读目标跟踪并非真人或实体手机自然FPS。两份报告及HTML、Node和runner精确Git blob核对。目视667×375真实彩色VI/VII对照（同为第二波25敌，非精确同帧轨迹）、贯穿爆裂、危险、成长及667灰阶图：铁甲大轮廓明显，行僵/迅僵拥挤时仍需强化剪影，背身道长偏小，门楼与主角距离近，尚非最终美术；高清/设备性能未测，不以地形缓存推断FPS改善。844完整通过，未主张真人验收。
- 本次只新增独立实验文件及CONTEXT/开发文档，无main PR、不合并main、不升级V2.8.3、不部署、不重打APK、不触发无关原游戏CI；main 3642bc03980af520da49be0f3fb6d05498936f28不变。下一阶段独立强化角色比例、动作与命中反馈，保留真实命中锚点，固定小屏彩灰/拥挤A/B验证；最终射程及接入正式游戏仍依赖真人试玩/另行授权。

## LAST STAND VIII · 百鬼夜行 / 独立角色与符咒演出（2026-12-05）
- 用户授权独立滚动，基线608a8da；VII及全部原型完整保留，新增 experiments/last-stand-viii/。Game Dev Studio V5.0、style-cartoon/craft-effects/craft-playtest。道长表现层放大1.30倍，金黄道袍/道冠/背纹及定身朝向，施法袖口跟随实际末次射击方向；行僵宽袖同步步伐、迅僵尖帽窄身不对称飘带与快步、铁甲宽肩慢步。符咒贯穿光线到真实最远命中投影，符纸纹、爆裂内圈及八个符纹均为装饰，外圈严格76、受击环与数量来自原shot.impacts；低动态遵从系统prefers-reduced-motion，取消步伐时间动画及可选光晕/内圈符纹，保留射线、真实范围、命中环和危险提示。无新增技能、声音、资源或依赖。
- VII本地HTML Git blob 68b9b4d与远端一致。VIII script id=core 完全逐字节一致，6678字符，SHA256 ef7387b7cb135f6bcb1e0d7fa8393a6f356fb67d9c668c6bfa7208872fdb3d8f。node test.cjs退出0，36组原报告cmp一致；105组扫描复用核心不变证据，不重复运行。138敌、波次/射程A/B/C/成长/伤害及存档隔离保持。仅改变呈现层。
- 实际Chromium 667×375/844×390：初次并行完整流程在两组胜利断言与截图后、失败回归前工具超时，未生成完整报告；拆分 victory-test.py 两组分别退出0，C740贯穿→爆裂138击杀、100HP、273射击、124/125多目标、峰值44/43、超程拦截、两次成长、结算归零和零pageerror。lifecycle.py 两组分别退出0，暂停冻结、恢复、C无输入19.2模拟秒失守7漏怪，切A重开100HP/零成长/零击杀/零shots。虚拟时钟/真实CDP触控/只读目标跟踪非真人、非自然FPS；两份胜利及生命周期JSON与实际Git blob一致，不能称整次原runner通过。
- visual-test.py 两个视口分别退出0：VII/VIII/VIII-low 各30只固定场景、调用真实volley产生贯穿3、爆裂5、两条shot，状态及命中坐标完全一致，绘制前后JSON相等、无pageerror。生成12张彩色/灰阶截图（固定注入非自然通关），两份JSON相同。另自然运行12图拼图。目视667彩灰前后对照及两视口自然拼图：迅僵狭长/尖帽、铁甲肩甲、行僵宽袖较原有差别，低动态仍保留真实范围和命中；拥挤入口仍会重叠，主角比VII大但全图视角仍较小，爆裂圈可能触HUD，未证明全局可辨或高清完成。未测真实手机、真人乐趣、自然帧率；A/B/C最终射程尚未确定。
- 本轮仅新增VIII目录及CONTEXT/开发文档，不覆盖前序、不修改main 3642bc03980af520da49be0f3fb6d05498936f28、不改原四轨/存档/音效、V2.8.3不变、不升级、不重打APK、不部署、不触发无关远端CI。下一轮可以独立验证原创施法音效与动态反馈（不触及原正式音源），或先收敛镜头/UI可读性；真人射程选择与正式接入仍需独立授权。
