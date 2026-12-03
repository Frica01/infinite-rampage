## CI REVOLUTION II · 精准打击 / PLAYER REVOLUTION III 原验收归档（2026-12-04）

- PR #44 精确HEAD 6f9ec395cfc3efd0aba33b569b3a517c82de631d 原CI 47168051037 已完整通过（FAST、逻辑、生产构建、Canvas、40组平衡、WebGL、Docker），下载Canvas 15760345162（624 PNG/20 JSON/2 WAV）及WebGL+平衡15759199673（688 PNG/79 JSON/2 WAV），目视抽查14张；实际连招、吞噬、175%持续地环；Canvas/WebGL技能总线采样峰RMS .31295/.37707、普通总线 .004454/.003737，技能期间武器音源增量16/4，实际开火更新，首次自然融合50.45/50.53秒（第3波）。实际WAV一致（24kHz/16位/mono，0.42/2.18秒），16对报告吞噬161→265，金币12695→10656，总时4137.4→3514.5秒，高训练波次总和101→95。实际画面远端怪物仍小，标签偶靠近HUD；保留真机与真人喝喊未验限制。游戏已合并 b913f6b，内容冻结。
- main CI 47172931189 同一合并树重跑 Canvas 失败（sensory-battle-browser.mjs:43，skill=false/lock=null/merge=null），不能用新分类掩盖。测试同时推进原RAF与手动update，且全局种子暴露给渲染；失败日志在第2波未完成技能/吞噬流程。仅修改测试：固定步进期间阻止游戏frame回调（其他浏览器回调、原生AudioContext继续），断言100ms空窗游戏时间不动；随机仅在同步start/实际update/技能期间使用，渲染不消耗测试种子。计量每60ms先实际推进4帧，继续测原PCM阈值、实际开火、音源增量、双技能、自然吞噬，失败前落盘完整报告。实际逻辑复演无注入怪物/能量，34.5667秒自然充能双技能、50秒锁定、50.45秒成功融合；尚需新浏览器证据，不声称真机。
- 接续独立候选845747c，基于当前main集成，不修改游戏运行时代码；音频Canvas真实PCM/射击/双技能专项，effects实际Canvas/WebGL局部效果与原连续战斗断言，不跑全量GPU压力。game.js/visuals.js等共享大模块继续保守分类；未知/依赖/CI及无可靠基线FULL。PR累计main未验diff、实际checkout tree与run attempt凭证、完整必需成功作业复用，缓存npm下载但仍npm ci。新增迁移门禁在原FULL之外并行执行实际Audio/Effects入口，缺任一成功或精确凭证不允许复用首次迁移。分类/凭证源代码自测50/50，远端待验；原FULL CI文件及release-gate不变。V2.8.3不变、不自动部署、不新增玩法、不降低正式发布门禁。

# CI REVOLUTION II · 精准打击（独立候选）

基线：PR #44 6f9ec395cfc3efd0aba33b569b3a517c82de631d。保持其 CI 47168051037 原样执行，未合并、未取消、未修改原候选。此分支仅CI/测试入口/Skill，未改游戏运行时代码或FULL发布门禁。待#44按原门禁合并后，将本候选基于最新main独立验收，不以新分类抹去旧失败。

- audio.js及原音频单测仍走audio，增加生产构建后的真实Canvas音效及连续战斗，原三项单测不变；不启动WebGL、不跑全量GPU。测试为既有助手的原断言、WAV、PCM、截图。
- 已隔离的四个局部表现专项浏览器测试走effects，调用原Canvas/WebGL测试（含生态、怪潮、神掌、连续战斗），不执行全量GPU压力测试。共享visuals.js仍logic+render；game.js、main.mjs、引擎/未知/CI路径仍保守回退原必要门禁。后续抽离独立运行时模块才能进一步缩小范围，不使用不可靠的行级猜测。混合变更取并集。
- 平衡报告对应独立测试路径纳入balance，逻辑生态测试纳入logic+effects。PR也覆盖累积未验main diff；成功PR完全一致实际checkout tree、run attempt、当前全部必需作业的成功凭证方可复用。无凭证或旧schema回退重新测试。原FULL CI和生产release-gate未改。
- SMART Node下载缓存，仍安装锁定依赖、执行真实测试。实际分类与凭证拒绝分支已通过源代码自测（46项断言，隔离JS环境）；完整Git/gh/Actions及浏览器入口尚未执行。首次迁移需要完整FULL并执行新增audio/effects入口；不能把静态验证当作浏览器验收。不升级版本、不自动部署。
