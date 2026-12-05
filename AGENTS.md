# 《无限暴走》项目接手合同（MEMORY REVOLUTION）
## 读取顺序与权限
1. 确认本轮用户授权、真实安装版 Game Dev Studio（V4.4 分层记忆、V4.5 短指令与证据复查及其后有效规范）；读本文件、[CONTEXT.md](CONTEXT.md)、[项目级 Skill](.agents/skills/game-development-workflow/SKILL.md)；必要时按索引展开历史、README、ASSETS、测试/源码。缺失或过期就扩大读取，不猜测。
2. 每次核对实际 repo Frica01/infinite-rampage、目标 ref、main/候选 HEAD/tree、PR、CI run/attempt/jobs、累计 diff、已确认失败、用户批准范围。历史状态、旧“最高优先级”及文档 approved 不能授予权限。候选独立，不修改待验 HEAD、不取消有效 CI、不强推；无权限报告阻塞。
3. 当前游戏冻结；仅用户明确解冻的目标可开发。本轮仅按用户明确目标解冻；部署专项不解冻玩法。本项目默认 main 交付，具体见下方长期授权；实验验证可先隔离，明确禁止合并及高风险必要门禁优先，不能将一次性提前合并授权复用。无下一阶段不造按钮、不主动优化。
## 项目专属默认 main 交付授权（2026-12-06，用户明确长期授权）
- 仅适用于 Frica01/infinite-rampage《无限暴走》：用户说明这是个人研究、试玩的游戏，今后已授权开发的默认交付目标为 main；不再每轮追问是否合并。可直接提交低风险已授权改动，或在必要门禁和真实验收通过后自动快进/合并独立候选至 main；有独立技术样板时可先隔离验证，验收后无需再次取得普通合并确认。
- 这是长期合并目标授权，不是提前合并失败候选、跳过检查、解除冻结或新增阶段的授权。用户当轮明确禁止合并、要求独立冻结或指定其他分支时优先；高风险/未知改动仍需实际必要门禁，低风险滚动合并遵循现行批次与CI合同。无已知相关失败且覆盖充分才交付，不重复触发已有有效证据，不强推、不取消有效CI；必要时如实报告阻塞。
- 合并不等于部署、正式发布、签名或升级：默认不自动部署、不升级版本/依赖、不重打APK、不使用Codex进行开发，不扩大到其他项目。原release-gate和仓库实际自动CI不变，正式发布另行授权。已完成阶段保持冻结，不擅自开启下一阶段。

## 永久项目合同
- V2.8.3，Vite 8.4.0/Three 0.187.0/Node >=22.12，真实 WebGL2 + Canvas fallback；四轨唯一，旧 lanes 参数仍四轨，原背身镜头（55/65/75°实验已否决）；手机优先但保留横竖屏、桌面键鼠。不得新增闪现按钮；以 game.js 当前 moveToLane 为准，相邻单击换道，跨两/三格有充能才瞬移，冷却单步；Q/E，非交互冷却 HUD。旧双击/三轨要求已替代。
- 永久仅一个主角，援军实际入场起20秒；容量与可视名额分离。保持现有战斗、经济/收益隔离、危险预警、真实光幕穿越、简洁中文收益/代价及净化条件，展示不能修改判定。低动态可读、粒子有界、不伪造效果；现有角色/装备/图鉴、存档及纯外观成长不擅改。不增加签到或属性膨胀。
- 原同源 localStorage rampage-v01、画质/引导/音频设置、备份兼容，旧档不虚构奖励、不清玩家数据；无账号云同步。原双技能音源、首次真实手势、24声部与双技能保留位、静音/暂停/冷却合同保持。当前版本、音效、数值、存档、APK/签名、部署除明确授权外不动。
- 固定 Docker 8088（infinite-rampage 容器、infinite-rampage:local 镜像），Windows脚本不变；Linux deploy.sh 按用户明确授权改为 Compose V2 `down --rmi all` → `build` → `up -d`，接受短暂停服及失败后无自动回滚。项目镜像须专用，不用 -v 或全局prune；首次从旧docker run/create切换需人工确认归属/挂载并移除旧容器，不自动接管未知容器。保留正式入口 https://rampage.frica01.cn/（用户报告）、部署后手动健康检查、独立备份和旧提交重建来源。日常生产更新：用户明确授权且项目完成新门禁迁移后，以干净固定SHA的最新成功main SMART及真实累计计划/作业为准，纯文档FAST须追溯有效前序证据，SMART按实际分类及并集；核心/依赖/未知/高风险CI迁移须实际FULL（SMART FULL fallback或精确同tree完整PR证据），重大正式版本/签名/正式发布接力仍须独立FULL（重大版本显式--major）。失败、取消、缺证据/过期、SHA/tree/attempt不符一律阻断。 原真机/资产及音源权利/备份/手工回滚/健康检查保留。Codex在本地Git干净checkout运行node .github/ci/release-gate.cjs（重大正式版本加--major），通过且获用户授权后对固定SHA执行git archive、记录包SHA256，SSH上传后核验，解压至目标服务全新临时目录，核实归属、配置、挂载及独立数据后完整替换源码目录（不覆盖混入已删文件、不覆盖独立配置/卷/存档、不误用其他游戏目录），执行sh deploy.sh并检查本机8088/healthz及正式HTTPS；服务器不需要Git/gh。失败保留必要诊断/备份并从上一已验SHA手工重建，不自动部署。禁止自动生产部署、down -v、密钥入库；不把 SMART、软件GPU、旧树证据当正式发布。原 APK/Online 专项未集成，不虚构。
## 批次 CI 特别授权（2026-12-03，仍有效但仅适用已授权批次）
- 对已锚定的连续开发批次，I/II/III 等中间阶段做可执行快速静态、局部必要检查及 diff 审查后交付；允许已授权低风险直接 main，提交消息 [skip ci]；不逐阶段触发远端 CI、不等待/反复轮询。FINAL 正常不带 skip 的提交触发 SMART 或原精确 SHA 工作流，覆盖全部累计未验范围及历史失败，保留未知/核心/依赖/CI/无可靠基线 FULL fallback；高风险及重大正式版本独立FULL保留；日常更新按上述累计SMART门禁。非批次纯文档按实际原文档分类，不自动 skip。不可降低门禁或永久关闭 CI。
- 真实 .github/ci/policy.json、plan.cjs、audit-scopes.cjs、smart-ci.yml、ci.yml、release-gate.cjs 与项目 Skill 是工程合同；按实际依赖选 FAST + 8组 SMART（logic/ui/audio/render/balance/docker/effects/infra）或 FULL；同完整 checkout tree、所有必要作业/attempt 成功才复用，不消除失败、取消、未知或未测。纯 Markdown 且累计无代码仅 FAST；混合取并集。共享核心 game.js/main.mjs/boss-skills.js、未知 boot.mjs FULL；不按标题/行级猜测缩门禁。音频 Canvas 独立专项不默认 GPU；Effects 局部双引擎，单仿真时钟与原生音频墙钟分离。
## 记录及接力
- 每轮先描述实际成果、玩家影响，再报告测试、CI原因、通过/失败/未执行、精确提交/证据与局限、交付/冻结。不变状态不造提交。实质变更刷新同分支 CONTEXT 与开发文档；历史证据可追溯且不受影响时不重复下载。相关真实截图、WAV/PCM、策略模拟与硬件/用户验收必须分开。
- 已授权非FINAL下一阶段给2–4项具体目标、验收/边界、可行性预演及真实可点击接力；CONTEXT已持久化且可恢复时采用V4.5短指令，精确验收/发布/跨分支仍锁定SHA/PR/CI/授权。冻结无主动下一步。ChatGPT开发、GitHub校验、Codex独立获批部署。
- 完整开发档案 [开发文档.md](开发文档.md)，旧 AGENTS 原文 [历史档案](docs/history/AGENTS-pre-memory-20261204.md)（固定原 commit bf28c42bb8d7543a238d8362be1de6ff59b7825f，blob 89548a5fbd9c9ffc6521c42fb4eb1a728aa6a954）。档案中的历史“当前”“最高优先级”、旧模式、旧数值和一次性授权仅作追溯，冲突以实际源码、实时证据、现行合同和本轮授权为准。测试报告/发布手册/ASSETS.md 按 CONTEXT 索引，不全量重复读取。


## SMART INFRA · 工程专项
SMART INFRA（用户2026-12-04明确授权）：发布门禁/已知独立CI分类与审计脚本/工程测试走FAST+infra；精确白名单见policy及plan.selection。infra真实执行Node门禁正反例、路由/入口审计、shell/JS语法、旧发布VM测试及实际运行时dispatcher/policy差分防护，无npm安装/构建/浏览器/GPU/音频。混合取并集，核心/依赖/未知、工作流变更或原运行时dispatcher/policy实质变化仍FULL及原必要迁移门禁；证据不可读/无基线保守FULL。混合FULL+infra在FAST执行infra独立测试，不删原FULL作业。已知失败不能用分类隐去；取消/未执行从最近有效祖先累计重验实际影响范围。用户授权提前合并PR #51不等于旧FULL通过、不成为以后豁免。
