# CI REVOLUTION II · 精准打击（独立候选）

基线：PR #44 6f9ec395cfc3efd0aba33b569b3a517c82de631d。保持其 CI 47168051037 原样执行，未合并、未取消、未修改原候选。此分支仅CI/测试入口/Skill，未改游戏运行时代码或FULL发布门禁。待#44按原门禁合并后，将本候选基于最新main独立验收，不以新分类抹去旧失败。

- audio.js及原音频单测仍走audio，增加生产构建后的真实Canvas音效及连续战斗，原三项单测不变；不启动WebGL、不跑全量GPU。测试为既有助手的原断言、WAV、PCM、截图。
- 已隔离的四个局部表现专项浏览器测试走effects，调用原Canvas/WebGL测试（含生态、怪潮、神掌、连续战斗），不执行全量GPU压力测试。共享visuals.js仍logic+render；game.js、main.mjs、引擎/未知/CI路径仍保守回退原必要门禁。后续抽离独立运行时模块才能进一步缩小范围，不使用不可靠的行级猜测。混合变更取并集。
- 平衡报告对应独立测试路径纳入balance，逻辑生态测试纳入logic+effects。PR也覆盖累积未验main diff；成功PR完全一致实际checkout tree、run attempt、当前全部必需作业的成功凭证方可复用。无凭证或旧schema回退重新测试。原FULL CI和生产release-gate未改。
- SMART Node下载缓存，仍安装锁定依赖、执行真实测试。实际分类与凭证拒绝分支已通过源代码自测（46项断言，隔离JS环境）；完整Git/gh/Actions及浏览器入口尚未执行。首次迁移需要完整FULL并执行新增audio/effects入口；不能把静态验证当作浏览器验收。不升级版本、不自动部署。
