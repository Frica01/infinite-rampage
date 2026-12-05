# PROJECT POSSIBILITY II · 神形兼备 — isolated research

2026-12-06; parent `experiment/possibility-i` 950434d7ff509c9082791ef2c5e18cd72f5431bf, main 09344f35931cf8d3a1809ff8747e06c336eb0e50. Game Dev Studio V5.0.1 + 3D ART STUDIO V1.0.0. No fal, paid API, Codex, dependency/version upgrade, production deployment or merge. No production source changed. Main's previously successful CI is not evidence for this experiment.

## Reproduce (isolated directory)
Python 3.13, numpy, scipy, scikit-image, trimesh, Pillow, playwright; Node 22.16.0 for combat. No new packages installed; use existing approved environment. `baseline.py` is exact I build_asset.py (git blob ebb3f4e19e321c3974df2d51bd456f6d593471b3). `glb_helper.py` is the already-installed 3D ART STUDIO example, used for its GLB serializer/parser. Do not run this inside production asset directories.

```
python baseline.py
LAB_LOW=1 python baseline.py
python build_hero.py
python inspect_clipping.py
python bake_hero.py
python assemble.py
node strategy.cjs
python verify.py
```

Open generated `possibility-ii.html` locally. A = automatic full storm, B = 50-energy single lane (F) or 100-energy all lanes (space). Left/right or Q/E, touch buttons and road. 90s, four lanes, back-facing hero, no localStorage. Gallery I/II comparison. Windows set LAB_LOW=1 environment variable before the low baseline build. Verify uses Chromium path env CHROMIUM (default /usr/bin/chromium). JSON raw reports and generated files are delivered in the research ZIP. All source is original or project-authored, no external paid generation, no external model downloads. Actual per-call generation charges $0; elapsed human effort/token cost not measured.

## ART asset card and gate
`taoist-rig-high.glb` / `taoist-rig-low.glb`: +Y-up, -Z-forward, origin ground reference, asset height approx 2.68 in lab units (not production scale). Distinct hat, indigo/amber robe, back seal and talisman, wand on right hand. Approximate SDF union of head/jaw/nose, lofted robe/limbs/hat, original closed meshes. 15-joint shared hierarchy, weapon_socket under hand.R; 3 in-place clips Idle/Run/Cast. Two PBR materials, two embedded 128x128 PNGs, planar UV test projection (not professional unfolded UV). Vertex colors linear in GLB; CPU render uses approximate lighting. High 34964 triangles, 1423280 bytes; low 9180 triangles, 391812 bytes. Both exported and independently parsed, bind/weights/normals/index/texture checks, 99 samples per LOD. Sample edge ratios high .74076–1.22449, low .75747–1.20884 against preset .5–1.5; head/weapon sphere proxy positive. Five same-scale silhouette IoUs .9774–.9826, low under 50% triangles. 11 selected low-LOD part pairs × 99 samples = 1089 triangle surface SAT checks: no intersections within this coverage; 4 positive/negative controls pass. NOT whole-body self-intersection, continuous collision, full high LOD intersection or interior containment proof. Shoulder seams and weapon grip intentional contacts, lower arm vs robe subset uses rest y<1.20. Art inspection: visible banding/striping at layered garment and hat edges, face/shape not mature toy quality; painter CPU cannot isolate true z-fighting. No Blender installed. No full Khronos validator or Three/Babylon live import. No genuine PBR viewport. Do not adopt.

## PLAY experiment and result
Restored locally interrupted II `combat.js` and pilot. Confirmed accidental lane filter in matrix multiply prevented initial gallery (run undefined) and corrupted transforms when flashing; fixed only matrix function, retain lane filter in lightning render. Combat remains unchanged after earlier gain change, five energy/hit, 50 local pulse vs 100 full storm; level capped at 4. 200 pilot + 200 final deterministic 60 Hz rows, 20 seeds × 2 movement × 5 policies. In final nearest threat movement auto/immediate/hold all 20/20 wins, mean HP 61.3/60.2/62.25; adaptive pulse 19/20 and 50.95 HP; none 0/20, mean survival 20.01 s. Fixed lane all 0/20. Resource accounting, mode isolation, death clamp and caps assertions pass. Pilot already had no-release 0/20; final lower energy gain chiefly reduces excess survival margin (pilot near-threat auto 98.8 HP). Local spell has discrete opportunity cost but adaptive policy not superior; not proven enjoyable.

Runtime uses *baked poses from the exported GLB* via bake_hero.py; high static gallery, low battle with 5 non-bind key poses plus bind; not real-time GLB loader, no texture sampling in this renderer. Prior I model is gallery comparison. WebGL2 context unavailable in actual Chromium 144 environment, Canvas CPU projection only. Two touch short sessions: B 844×390 7.4333 s, A 390×844 7.0833 s, no pageerror, RAF B 208 / A 212, both P95 50 ms and P99 approx50.1 ms, no claim of phone GPU FPS. Controlled injection for local 50 cost and blocked storm button, all-lane 100 cost, end/retry. Natural short sessions and injected end fixtures are distinct; no full normal-clock 90-second journey. Actual screenshots identified overlapping warning/toast and transparent disabled buttons; CSS corrected, both viewport tests rerun. Prior pre-HUD screenshot/report preserved. 17 MiB self-contained HTML is research convenience, not production packaging budget. Q2 art fails, Q3/Q5 partial, Q4 partial, Q6 blocked, Q7 hold. No production CI run, no release gate change. Human playtest and true engine/phone performance remain open.

## Next decision
Retain isolated experiments only. Prioritize actual Three/Babylon GLB import with continuous animation and PBR, fix visible layered seam issue based on real rendering, compare with I at same camera; investigate whether local pulse has situational value or remove it. Do not infer fun from script policy or add content. No main merge before necessary gates.
