# 运筹帷幄 · 独立玩法灰盒 IV

横屏打开 index.html（自包含，无依赖、无存档）。按住怪物攻击、拖动切换；三波共138敌，两次流派成长。底部四段信息显示路况与群伤机会；贯穿/爆裂虚线预览来自真实命中算法。临关红色描边和预计破门秒数优先提示危险，不自动替玩家射击。

从仓库根目录执行 `node experiments/last-stand/test.cjs`，复验15策略、边界和8路段夹具。已安装 Python Playwright 与 /usr/bin/chromium 时，分别执行 `python experiments/last-stand/browser-test.py 844` 和 `python experiments/last-stand/browser-test.py 667`，产生实际截图和报告，虚拟时钟/模拟触控非物理手机或真人试玩。

不接正式游戏、不合并、不部署。历次证据见 CONTEXT.md，III报告可由固定父提交恢复。
