# V2.4 Beta 2 — 角色变体

`assets/art/HeroRole0..3.glb` 本地派生于下列CC0原始模型 Sam/Matt/Lis/Shaun。保留骨骼及13动作、手部挂点，新增蒙皮装饰与顶点色；解除旧武器节点引用，原模型供援军。`python tools/redesign_heroes.py` 可复现（numpy、trimesh、Pillow、SciPy）；肖像使用新资产Idle首帧离线软件绘制。非全新重拓扑/动画，真实Three仍需验收。

# V2.1 Alpha 美术资产

## 第三方资产

外部模型均由 Quaternius 制作。原作者的发行页将以下两套资源标记为 CC0 1.0。工程从发布资源的 glTF 镜像取得文件，重打包为自包含 GLB，保留嵌入贴图、骨骼与运行所需动画。运行时使用公共骨架的手部骨骼挂载武器，按角色定位、皮肤和兵种统一调整尺寸与色调。

| 原始套件 | 本地 `assets/art` 文件名（省略 `.glb`） | 用途 |
| --- | --- | --- |
| Zombie Apocalypse Kit | `Characters_Matt_SingleWeapon`、`Characters_Sam_SingleWeapon`、`Characters_Lis_SingleWeapon`、`Characters_Shaun_SingleWeapon` | 四个可选角色、非载具兵种 |
| Zombie Apocalypse Kit | `Characters_GermanShepherd`、`Zombie_Basic`、`Zombie_Chubby`、`Zombie_Ribcage`、`Zombie_Arm` | 地面怪物 |
| Zombie Apocalypse Kit | `Pistol`、`Rifle`、`SMG`、`Shotgun`、`Vehicle_Pickup_Armored`、`Vehicle_Truck_Armored` | 武器与载具资源 |
| Zombie Apocalypse Kit | `Chest`、`Container_Green`、`TrafficBarrier_1`、`StreetLights`、`WaterTower` | 宝箱与城区道具 |
| Ultimate Space Kit | `Enemy_ExtraSmall`、`Enemy_Flying`、`Enemy_Large`、`Enemy_Small`、`Mech_FinnTheFrog` | 飞行怪物、首领和机甲 |
| Ultimate Space Kit | `Building_L`、`GeodesicDome`、`Rock_Large_1`、`Rock_Large_2`、`SolarPanel_Structure`、`Tree_Floating_1`、`Tree_Lava_1` | 霓虹、深渊与异星道具 |

[Zombie Apocalypse Kit 原作者发行页](https://quaternius.com/packs/zombieapocalypsekit.html) · [Ultimate Space Kit 原作者发行页](https://quaternius.com/packs/ultimatespacekit.html) · [CC0 1.0 许可](https://creativecommons.org/publicdomain/zero/1.0/) · [下载使用的镜像提交](https://github.com/agentkaerf/FreeModels/tree/db3df04d1e4714298a09510b26fb6de6645138a2)

上一版生成的弓弩、三类法杖与激光炮仍使用 `assets/glb/weapon1.glb`、`weapon2.glb`、`weapon6.glb`、`weapon7.glb`、`weapon8.glb`。静态回退肖像位于 `assets/portraits`。这些是仓库原有资源。当前加特林使用突击步枪过渡模型。角色与首领也有共享模型。世界的道路、建筑远景和能量光幕由渲染层生成，音乐和音效沿用仓库合成音频。

## Blender 制作约定

- Blender 使用米制单位，将原点置于脚底或载具接地面中心，导出前应用旋转和缩放。预览 glTF 时确认 Y 向上、源模型朝 +Z。战斗投影采用 -Z 远离镜头，玩家和敌人的朝向由渲染层设置。
- 同系列人形保留骨骼命名和绑定姿态，尤其是左右手挂点。交付原地循环 `Idle`、`Walk`、`Run` 和持枪移动，以及非循环的 `Attack`、`HitReact`、`Death`。检查脚底滑动、武器穿模和死亡终止姿势。
- 使用金属度/粗糙度 PBR 材质。常规模型优先共享 1K 或 2K 贴图图集，远景资源应减少蒙皮、材质槽和三角面。导出 GLB，嵌入贴图、蒙皮和动作，保留少量明确的材质槽。骨骼动画尽量不移动模型根节点。交付 LOD 时维持同一原点、尺寸与轮廓，避免替换时视觉跳变。
- 角色和场景模型通过 `battle-models.mjs` 接入。在资产清单中记录来源、许可证、原始名称、编辑情况，并用生产构建验证贴图和动作。

[Blender glTF 导入和导出文档](https://docs.blender.org/manual/en/latest/addons/import_export/scene_gltf2.html)


### THEME III 原创候选（2026-12-04）
- theme-lab/spec.mjs 色板/ID、theme-models.mjs 程序化原创角色、theme-weapon.mjs 原创法器及battle-world.mjs/visuals.js国风屋檐/Canvas表现；无外部下载、无演员肖像/IP、无新纹理/依赖/音源。源即运行时生成输入，无单独GLB导出；精确Git blob/tree追溯，最终发布前实际资源/截图/体积与哈希检查。当前仅预览，不代表批准生产。

- THEME III 全面觉醒：新增程序化原创低多边形和Canvas路径（theme-models.mjs/theme-runtime.mjs/theme-weapon.mjs/theme-lab/spec.mjs/battle-world.mjs/visuals.js），无外部图片、模型、音频、字体或新依赖；沿用原资产作经典与武器挂载来源。具体提交及实际CI证据见CONTEXT.md；候选非正式发布。
