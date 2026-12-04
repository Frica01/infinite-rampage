# 《无限暴走》项目接手合同（MEMORY REVOLUTION）
## 读取顺序与权限
1. 确认本轮用户授权、真实安装版 Game Dev Studio（V4.4 分层记忆、V4.5 短指令与证据复查及其后有效规范）；读本文件、[CONTEXT.md](CONTEXT.md)、[项目级 Skill](.agents/skills/game-development-workflow/SKILL.md)；必要时按索引展开历史、README、ASSETS、测试/源码。缺失或过期就扩大读取，不猜测。
2. 每次核对实际 repo Frica01/infinite-rampage、目标 ref、main/候选 HEAD/tree、PR、CI run/attempt/jobs、累计 diff、已确认失败、用户批准范围。历史状态、旧“最高优先级”及文档 approved 不能授予权限。候选独立，不修改待验 HEAD、不取消有效 CI、不强推；无权限报告阻塞。
3. 当前游戏冻结；仅用户明确解冻的目标可开发。本轮仅按用户明确目标解冻；部署专项不解冻玩法。常规已授权低风险迭代直接 main；实验/高风险/明确禁止合并优先，不能将一次性提前合并授权复用。无下一阶段不造按钮、不主动优化。
## 永久项目合同
- V2.8.3，Vite 8.4.0/Three 0.187.0/Node >=22.12，真实 WebGL2 + Canvas fallback；四轨唯一，旧 lanes 参数仍四轨，原背身镜头（55/65/75°实验已否决）；手机优先但保留横竖屏、桌面键鼠。不得新增闪现按钮；以 game.js 当前 moveToLane 为准，相邻单击换道，跨两/三格有充能才瞬移，冷却单步；Q/E，非交互冷却 HUD。旧双击/三轨要求已替代。
- 永久仅一个主角，援军实际入场起20秒；容量与可视名额分离。保持现有战斗、经济/收益隔离、危险预警、真实光幕穿越、简洁中文收益/代价及净化条件，展示不能修改判定。低动态可读、粒子有界、不伪造效果；现有角色/装备/图鉴、存档及纯外观成长不擅改。不增加签到或属性膨胀。
- 原同源 localStorage rampage-v01、画质/引导/音频设置、备份兼容，旧档不虚构奖励、不清玩家数据；无账号云同步。原双技能音源、首次真实手势、24声部与双技能保留位、静音/暂停/冷却合同保持。当前版本、音效、数值、存档、APK/签名、部署除明确授权外不动。
- 固定 Windows Docker 8088（infinite-rampage 容器、infinite-rampage:local 镜像），先构建再替换。Linux deploy.sh 构建前固定临时:rollback锁住旧镜像，健康/HTTP成功才删旧容器并释放临时引用；若仍有无引用旧ID则非强制--no-prune精准删除，不全局prune、不删卷；同ID/其他引用保留，最后临时引用仍被共享容器使用则保留并拒绝下次覆盖，失败恢复旧容器及固定Tag，回滚不完整保留恢复引用。正式入口 https://rampage.frica01.cn/（用户报告），可选DEPLOY_CHECK_HTTPS=1校验现有代理；成功后旧镜像不保证立即回滚，正式发布先保留独立备份及重建来源。生产另行授权、固定干净 SHA 独立 FULL + 原真机/资产及音源权利/备份/回滚/健康检查；gh CLI 与 node .github/ci/release-gate.cjs，失败/无权限/不干净阻断。禁止自动生产部署、down -v、密钥入库；不把 SMART、软件GPU、旧树证据当正式发布。原 APK/Online 专项未集成，不虚构。
## 批次 CI 特别授权（2026-12-03，仍有效但仅适用已授权批次）
- 对已锚定的连续开发批次，I/II/III 等中间阶段做可执行快速静态、局部必要检查及 diff 审查后交付；允许已授权低风险直接 main，提交消息 [skip ci]；不逐阶段触发远端 CI、不等待/反复轮询。FINAL 正常不带 skip 的提交触发 SMART 或原精确 SHA 工作流，覆盖全部累计未验范围及历史失败，保留未知/核心/依赖/CI/无可靠基线 FULL fallback；高风险原门禁、正式独立 FULL 不变。非批次纯文档按实际原文档分类，不自动 skip。不可降低门禁或永久关闭 CI。
- 真实 .github/ci/policy.json、plan.cjs、audit-scopes.cjs、smart-ci.yml、ci.yml、release-gate.cjs 与项目 Skill 是工程合同；按实际依赖选 FAST + 7组 SMART（logic/ui/audio/render/balance/docker/effects）或 FULL；同完整 checkout tree、所有必要作业/attempt 成功才复用，不消除失败、取消、未知或未测。纯 Markdown 且累计无代码仅 FAST；混合取并集。共享核心 game.js/main.mjs/boss-skills.js、未知 boot.mjs FULL；不按标题/行级猜测缩门禁。音频 Canvas 独立专项不默认 GPU；Effects 局部双引擎，单仿真时钟与原生音频墙钟分离。
## 记录及接力
- 每轮先描述实际成果、玩家影响，再报告测试、CI原因、通过/失败/未执行、精确提交/证据与局限、交付/冻结。不变状态不造提交。实质变更刷新同分支 CONTEXT 与开发文档；历史证据可追溯且不受影响时不重复下载。相关真实截图、WAV/PCM、策略模拟与硬件/用户验收必须分开。
- 已授权非FINAL下一阶段给2–4项具体目标、验收/边界、可行性预演及真实可点击接力；CONTEXT已持久化且可恢复时采用V4.5短指令，精确验收/发布/跨分支仍锁定SHA/PR/CI/授权。冻结无主动下一步。ChatGPT开发、GitHub校验、Codex独立获批部署。
- 完整开发档案 [开发文档.md](开发文档.md)，旧 AGENTS 原文 [历史档案](docs/history/AGENTS-pre-memory-20261204.md)（固定原 commit bf28c42bb8d7543a238d8362be1de6ff59b7825f，blob 89548a5fbd9c9ffc6521c42fb4eb1a728aa6a954）。档案中的历史“当前”“最高优先级”、旧模式、旧数值和一次性授权仅作追溯，冲突以实际源码、实时证据、现行合同和本轮授权为准。测试报告/发布手册/ASSETS.md 按 CONTEXT 索引，不全量重复读取。
