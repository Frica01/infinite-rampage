# GODLIKE VI · 脱胎换骨
独立本地实验。原游戏 Vite 构建、战斗脚本、原音效、存档及输入完全不改。专用 127.0.0.1 随机端口 server.mjs 仅在返回原 dist/index.html 时注入实验脚本和 import map；不用正式 origin，不部署。原 Three 渲染仍运行并负责正式投影、HUD、危险提示，实验 canvas 仅可选覆盖三维背景，不拦截触控，异常回退原版。该双层方式刻意只验证接入和视觉，不是引擎性能 A/B，不能用于发布。
- 实时读取原 renderer.render(state,time,active)，无第二仿真时钟；同一 frame.mjs 投影两适配器，实际 lane/weapon/enemy/bullet/gate/loot/team/airstrikeFX。原战斗相机 createBattleView。原模型没有骨骼，此阶段仅真实换道/射击时间驱动的整体位移、后坐、步伐形变、死亡缩放，非完整动画；援军、敌种、宝箱、门框、天气为有限代理表现，原前景保留，尚未达到等价正式渲染。茅山预览使用古镇背景是实验选择，不改实际世界规则。
- 动态实例容量按2次幂增长，实际数量提交；关卡切换/新局清除旧mesh，关闭时释放几何、材质、引擎并主动丢失上下文。GL句柄计数仅诊断，不能证明无泄漏；真实GPU、自然长局和P99性能待VII。
- 从仓库根 npm ci && npm run build；cd experiments/godlike-VI && npm ci --ignore-scripts && node test.mjs && npx playwright-core install --with-deps chromium && node bench.mjs。手动试玩 node server.mjs，使用输出的独立 localhost URL，菜单/暂停的原版/Three/Babylon切换。关闭脚本只关闭实验层，原音效与正式输入仍工作。
- 测试区分真实入口触控、冻结同帧数据一致性、显式控制的五世界真实技能夹具和上下文生命周期；未跑完整自然战役/真机/真实硬件。禁止合并main、升级、重打APK、部署、使用Codex。
