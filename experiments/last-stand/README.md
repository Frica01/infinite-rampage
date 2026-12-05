# 万夫莫开 · 独立玩法灰盒 II

横屏打开 index.html（自包含，无依赖、无需存档）。按住怪物连续攻击、拖动切换目标；三波共86敌，前两波后从速射、贯穿、爆裂中选择一项，升级仅在当前局内有效。防线归零失败，可暂停、继续、重开。

从仓库根目录执行 `node experiments/last-stand/test.cjs`。可选本地浏览器复验：已安装 Python Playwright 与 /usr/bin/chromium 时执行 `python experiments/last-stand/browser-test.py`；使用触控模拟和虚拟时钟，生成截图及 browser-report.json。它不代表真人或真机体验。

未接入正式游戏、未合并、未部署。实测证据与限制见 CONTEXT.md。
