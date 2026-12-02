# V2.7.7 发布验收清单

本分支为发布候选，默认三轨，`?lanes=4` 或大厅链接体验四轨。两者共享浏览器本地存档；对比请使用同初始存档或独立浏览器会话，切换前备份。

## 自动验收

- npm test / npm run build / npm run test:ui / npm run test:balance / npm run test:webgl / Docker smoke。
- 低档四轨完整光幕首帧与像素、首领预警、闪现真实落点、180怪/350弹/150敌弹压力、重开资源数量。
- 双模式5次生命周期、移动端真实触摸320×568/844×390、暂停冷却、重开清空、大厅模式切换与旧存档。
- 三四轨匹配种子120秒比较仅用于逻辑与体验风险分析，不能证明人类喜好、硬件帧率或平衡。

## 实机放行条件（尚待完成）

- iOS Safari / Android Chrome / 桌面Chrome：远中近完整3D光幕，负面净化文字，闪现不遮挡操作，安全道清楚，横竖屏无溢出。
- 同初始进度三/四轨各玩至少3局，记录操作、可读性、选择感、失守原因与再玩意愿。
- 连续10～15分钟或实际设备可承受的时长，导出性能JSON；目标桌面60 FPS、移动端30 FPS，观察P95、长帧、热降频、内存与后台恢复；不把软件WebGL当硬件验收。
- 备份/还原、重开、退出、弱网首次加载。确认无数据损坏或严重回归，完整CI绿后再决定合并与部署。

## 本次逻辑模拟（提交前，初始存档有5击杀、无永久训练）

```json
[
  {
    "lanes": 3,
    "blinks": 0,
    "role": 0,
    "idle": false,
    "targeted": false,
    "seed": 25100,
    "seconds": 120,
    "kills": 173,
    "wave": 6,
    "defense": 80,
    "minDefense": 80,
    "peak": 356577,
    "maxEnemies": 13,
    "bossSeconds": 1.7,
    "startedBoss": 1,
    "phaseMask": 2,
    "firstBoss": 88,
    "ended": false
  },
  {
    "lanes": 4,
    "blinks": 11,
    "role": 0,
    "idle": false,
    "targeted": false,
    "seed": 25100,
    "seconds": 120,
    "kills": 154,
    "wave": 5,
    "defense": 100,
    "minDefense": 100,
    "peak": 222898,
    "maxEnemies": 13,
    "bossSeconds": 10.6,
    "startedBoss": 1,
    "phaseMask": 30,
    "firstBoss": 88,
    "ended": false
  },
  {
    "lanes": 3,
    "blinks": 0,
    "role": 1,
    "idle": false,
    "targeted": false,
    "seed": 25131,
    "seconds": 55.9,
    "kills": 51,
    "wave": 3,
    "defense": 0,
    "minDefense": 0,
    "peak": 3155,
    "maxEnemies": 12,
    "bossSeconds": 0,
    "startedBoss": 0,
    "phaseMask": 0,
    "firstBoss": null,
    "ended": true
  },
  {
    "lanes": 4,
    "blinks": 7,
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
    "lanes": 3,
    "blinks": 0,
    "role": 2,
    "idle": false,
    "targeted": false,
    "seed": 25162,
    "seconds": 120,
    "kills": 177,
    "wave": 6,
    "defense": 100,
    "minDefense": 100,
    "peak": 225607,
    "maxEnemies": 11,
    "bossSeconds": 0.9,
    "startedBoss": 1,
    "phaseMask": 2,
    "firstBoss": 88,
    "ended": false
  },
  {
    "lanes": 4,
    "blinks": 10,
    "role": 2,
    "idle": false,
    "targeted": false,
    "seed": 25162,
    "seconds": 120,
    "kills": 156,
    "wave": 5,
    "defense": 72,
    "minDefense": 72,
    "peak": 209180,
    "maxEnemies": 13,
    "bossSeconds": 10.5,
    "startedBoss": 1,
    "phaseMask": 30,
    "firstBoss": 88,
    "ended": false
  },
  {
    "lanes": 3,
    "blinks": 0,
    "role": 3,
    "idle": false,
    "targeted": false,
    "seed": 25193,
    "seconds": 120,
    "kills": 170,
    "wave": 6,
    "defense": 25,
    "minDefense": 25,
    "peak": 264264,
    "maxEnemies": 12,
    "bossSeconds": 2,
    "startedBoss": 1,
    "phaseMask": 2,
    "firstBoss": 88,
    "ended": false
  },
  {
    "lanes": 4,
    "blinks": 11,
    "role": 3,
    "idle": false,
    "targeted": false,
    "seed": 25193,
    "seconds": 120,
    "kills": 178,
    "wave": 5,
    "defense": 100,
    "minDefense": 100,
    "peak": 241268,
    "maxEnemies": 19,
    "bossSeconds": 10.6,
    "startedBoss": 1,
    "phaseMask": 30,
    "firstBoss": 88,
    "ended": false
  }
]
```
