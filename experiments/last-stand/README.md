# 兵临城下 · 独立玩法灰盒 III

横屏打开 index.html（自包含、无依赖、无存档）。按住怪物射击，拖动切换，优先处理即将进关的迅僵；三波24/48/66共138敌。每波后选择流派，爆裂克制密集队伍但铁甲减伤35%。成长仅本局有效。

仓库根目录执行 `node experiments/last-stand/test.cjs`。可选已安装 Python Playwright 与 /usr/bin/chromium 时，分别执行 `python experiments/last-stand/browser-test.py 844` 和 `python experiments/last-stand/browser-test.py 667`，使用模拟触控及虚拟时钟，输出真实截图及各视口报告；不是实体手机或真人试玩。

未接正式游戏、未合并、未部署。详见 CONTEXT.md。II报告保留原名；III按视口分别归档。
