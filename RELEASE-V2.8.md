# V2.8.0 发布候选验收

前景光幕像素回归是发布阻塞项。V2.7.7 桌面读回异常尚未确认根因；本轮独立前景合成画面对照、原读回诊断和独立近景WebGL验收，原阈值不降低。完整CI未通过前不得宣布已修复。真实设备体验待验收。

## 四轨长局模拟（CPU，最多600秒）

```json
[
  {
    "lanes": 4,
    "blinks": 39,
    "raidWins": 1,
    "role": 0,
    "idle": false,
    "targeted": false,
    "seed": 25100,
    "seconds": 490.5,
    "kills": 2356,
    "wave": 20,
    "defense": 0,
    "minDefense": 0,
    "peak": 390019446,
    "maxEnemies": 70,
    "bossSeconds": 54.4,
    "startedBoss": 6,
    "phaseMask": 30,
    "firstBoss": 88,
    "ended": true
  },
  {
    "lanes": 4,
    "blinks": 7,
    "raidWins": 0,
    "role": 1,
    "idle": false,
    "targeted": false,
    "seed": 25131,
    "seconds": 66.6,
    "kills": 59,
    "wave": 4,
    "defense": 0,
    "minDefense": 0,
    "peak": 8894,
    "maxEnemies": 35,
    "bossSeconds": 0,
    "startedBoss": 0,
    "phaseMask": 0,
    "firstBoss": null,
    "ended": true
  },
  {
    "lanes": 4,
    "blinks": 22,
    "raidWins": 0,
    "role": 2,
    "idle": false,
    "targeted": false,
    "seed": 25162,
    "seconds": 258.4,
    "kills": 683,
    "wave": 11,
    "defense": 0,
    "minDefense": 0,
    "peak": 3131735,
    "maxEnemies": 53,
    "bossSeconds": 22.1,
    "startedBoss": 3,
    "phaseMask": 30,
    "firstBoss": 88,
    "ended": true
  },
  {
    "lanes": 4,
    "blinks": 35,
    "raidWins": 0,
    "role": 3,
    "idle": false,
    "targeted": false,
    "seed": 25193,
    "seconds": 438.1,
    "kills": 1905,
    "wave": 19,
    "defense": 0,
    "minDefense": 0,
    "peak": 158722707,
    "maxEnemies": 71,
    "bossSeconds": 34.7,
    "startedBoss": 5,
    "phaseMask": 30,
    "firstBoss": 88,
    "ended": true
  }
]
```

实际游戏更新循环，固定种子与主动闪现策略；不是人类试玩。保持原数值、容量、存档，参照 RELEASE-V2.7.md 完成实机清单。