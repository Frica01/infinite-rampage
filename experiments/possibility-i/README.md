# PROJECT POSSIBILITY I · 万象初生

独立研究候选，不是正式游戏或发布凭证。基线 main 09344f35931cf8d3a1809ff8747e06c336eb0e50 / SMART 47553934357 success（不替代实验验收）。Game Dev Studio V5.0.1；现有 V2.8.3、四轨背身、无闪现按钮、存档、依赖、CI 规则不变。无 Codex、部署、版本升级、主线合并。

## 重建与验证
在本目录执行 python build_asset.py；LAB_LOW=1 python build_asset.py（Windows 设置环境变量 LAB_LOW=1）；python assemble.py；浏览器打开生成的 possibility-i.html。实验 Python 3.13 / numpy 2.3.5 / scipy 1.17.0 / trimesh 4.11.1 / playwright 1.57.0；独立依赖，不加入正式工程。verify.py 与 strategy.py 使用 /usr/bin/chromium，其他环境调整浏览器路径。五个源文件从本地精确源代码交付；模型与页面可重建。原始截图、生成 GLB/HTML、两份原始报告与SHA256清单在本轮21文件研究ZIP；不声称生成二进制和截图已经入库。
验证HTML SHA256 b39414ab5745539115d95b49cf6860244f279538f39f13046bad78d1eff641ea，GLB b451d3eaf9ccdd0d8909b219556f5acc438c92b42a28c009560d13d1406005c9；verified-report.json Git blob d895384cec3a56813a9a8e56a76f14c005c57f89，strategy-report.json Git blob 45d2c4bc73f0f0a0cc150784a9e633db18b8358f（本地证据哈希，并非声称已上传对应对象）。

## ART LAB
连续曲面、身躯/四肢5组网格、独立法器，原创静态GLB重新加载成功，高精度19,776三角、轻量3,496、基础几何对照656（非原main资产）。无专业蒙皮、贴图/动画片段；CPU地面遮挡已修复，衣服边缘/材质/低龄感仍不足，不达成熟潮玩门槛，不声称零穿模。Chromium 144.0.7559.96 WebGL2 上下文创建失败；实际截图和帧时间均CPU三维投影，非硬件GPU；原双引擎导入未验。

## PLAY LAB
同随机种子、四轨、基础射击与能量，A自动释放、B主动释放。浏览器短局 A 12.4496s/13杀/2爆发/3级，B 12.0161s/12杀/2爆发/3级，正常RAF+程序化触控，无pageerror，非真人。CPU RAF A 537样本P95/P99 33.4/50ms，B550样本33.4/33.4ms，不同负载，不做性能因果结论。固定1/60步长完整90秒（90.0167）两模式同最近威胁策略与满能即放，均152生成/150击杀/31级/18爆发/100HP；结算及再战通过。
30组受控扩展（5种子×2走位×3释放）：最近威胁auto/immediate均150均杀、HP100、18.4均释放，hold149.8均杀、HP100、0.8均释放；固定轨auto/immediate18.2均杀/29.45s，hold19.8均杀/30.63s。固定轨内部死亡HP可为负，UI夹紧，不掩盖数据。当前技能无需消耗大量雷法即可通关，成长饱和，主动选择尚无足够价值；不将该机制纳入主线。仅小样逻辑结果，无真人留存或好玩度证明。

## AI LAB
程序化方案可重建且结构可控，但造型、缝合、艺术品质仍需判断。未使用第三方资产、未调用收费生成API，实际人时/token未精确量化。AI图生3D路线只调研：Meshy官方文档支持GLB、重拓扑、贴图、绑定等：https://docs.meshy.ai/en ，https://www.meshy.ai/developers/cookbook/recipes/rig-3d-character/ 。fal未连接、未实际生成外部模型；质量、成本、绑定/授权未知。下一轮比较同原创角色、同正背侧视与实战预算；检查拓扑、贴图、蒙皮、挂点、真实动作、穿模、手机帧时间、真实试玩；不堆功能，不先修改生产。
必要真实WebGL/项目集成/玩家体验/穿模/GPU门禁未通过，原项目完整CI尚未执行，独立候选留存，不合并main。未改变任何正式运行时、CI、存档、版本或部署。
