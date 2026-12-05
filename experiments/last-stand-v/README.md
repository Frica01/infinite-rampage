# 决胜千里 · 射程 A/B 实验 V

直接打开 index.html，横屏选择 A（无限射程）或 B（有限射程），按住/拖动攻击；B可预锁射程外敌人，进入蓝线后才射击，爆裂溅射可跨蓝线。两组均为138敌、三波、两次成长，不写任何存档。结算时可切组重开。原IV目录完整保留。

Node: `node experiments/last-stand-v/test.cjs`。已安装Python Playwright与/usr/bin/chromium时：`python experiments/last-stand-v/browser-test.py 844 A`、`python experiments/last-stand-v/browser-test.py 667 B`；B全流程上次工具超时，独立生命周期用 `python experiments/last-stand-v/lifecycle.py`。真实浏览器模拟触控/虚拟时钟，不代表真机或真人。报告与限制见CONTEXT.md。
