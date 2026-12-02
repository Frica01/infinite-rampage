const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),{performance}=require('node:perf_hooks');
const els={},el=()=>({style:{},children:[],value:'0',hidden:false,classList:{toggle(){}},append(x){this.children.push(x)},setAttribute(){},addEventListener(){},getContext(){return new Proxy({}, {get:()=>()=>{}})}});
const c=vm.createContext({document:{getElementById(id){return els[id]??=el()},createElement:el},innerWidth:800,innerHeight:900,devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},localStorage:{getItem(){return '{}'},setItem(){}},performance,Math,console:{...console,warn(){}}});
for(const f of ['visuals.js','boss-skills.js','game.js'])vm.runInContext(fs.readFileSync(f,'utf8'),c);
const run=x=>vm.runInContext(x,c);
run(`drawLegacy=()=>{};let readiness='asset-loading',renderCalls=0;renderer={lost:false,readiness:()=>readiness,render(){renderCalls++;throw Error('injected GPU fault')},stats:()=>({engine:'three-webgl2',calls:99,triangles:1000})};draw(0)`);
assert.equal(run('renderCalls'),0);assert.equal(run('__battleRenderStats.fallbackReason'),'asset-loading');assert.equal(els.scene3d.style.visibility,'hidden');
run('launchWaitSince=null');assert.equal(run('syncLaunchReadiness("asset-loading",0)'),false);assert.equal(els.endless.disabled,true);assert.equal(run('syncLaunchReadiness("asset-loading",19999)'),false);assert.equal(run('syncLaunchReadiness("asset-loading",20000)'),true);assert.equal(els.campaign.disabled,false);assert.equal(run('syncLaunchReadiness(null,20001)'),true);assert.equal(run('launchWaitSince'),null);
run(`readiness='asset-failed';draw(0)`);assert.equal(run('__battleRenderStats.fallbackReason'),'asset-failed');assert.equal(run('renderCalls'),0);
run(`readiness='ready';renderer.lost=true;draw(0)`);assert.equal(run('__battleRenderStats.fallbackReason'),'context-lost');
run(`renderer.lost=false;draw(0);draw(0)`);assert.equal(run('renderCalls'),1);assert.equal(run('__battleRenderStats.fallbackReason'),'render-error');
run(`start('endless');let before=s.t;update(1/60);perfClock=0;globalThis.sample=perfSnapshot(1000)`);assert(run('s.t>before'));assert.equal(run('sample.engine'),'Canvas');assert.equal(run('sample.calls'),null);assert.equal(run('sample.triangles'),null);assert.equal(run('sample.fallbackReason'),'render-error');
console.log('PASS: loading, failed asset, context loss and render exception use Canvas; no repeated failed draws; battle continues; no stale GPU metrics');
// Exercise the actual critical-asset list with CPU stand-ins. Every declared key must exist.
const src=fs.readFileSync('battle-models.mjs','utf8'),get=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b));
const exoticKeys=['ExoticCourier','ExoticSpider','ExoticBull','ExoticSpore'];
const bossKeys=['BossKeyboard','BossChicken','BossCat','BossOffice','BossBall','BossAI','BossSentinel','BossWorld'];
const ctx=vm.createContext({exoticKeys,bossKeys,models:new Map(),failedKeys:new Set(),preload:(...keys)=>{ctx.keys=keys}});
vm.runInContext(get('export const supportHumanModels','const firearmModels').replaceAll('export ','')+get('const requiredBattleModels','export const battleAssets').replaceAll('export ','')+src.slice(src.indexOf('export function preloadBattleModels')).replaceAll('export ','')+';this.required=requiredBattleModels;this.readiness=battleModelReadiness;this.boot=preloadBattleModels;',ctx);
ctx.boot();assert.equal(new Set(ctx.required).size,ctx.required.length);assert(ctx.required.includes('Mech_FinnTheFrog'));assert(ctx.required.includes('ChibiEnemy11'));assert(ctx.required.every(k=>exoticKeys.includes(k)||bossKeys.includes(k)||fs.existsSync(`assets/art/${k}.glb`)||fs.existsSync(`assets/glb/${k}.glb`)));assert.equal(ctx.readiness(),'asset-loading');for(const k of ctx.required)ctx.models.set(k,{});assert.equal(ctx.readiness(),'ready');assert(!ctx.required.includes('StreetLights'));console.log(`PASS: ${ctx.required.length} unique critical model sources exist; only combat models gate readiness; decorative assets cannot block battle`);
// Execute actual timing window in isolation, not a GPU benchmark.
const rs=fs.readFileSync('battle-renderer.mjs','utf8');const block=rs.slice(rs.indexOf('    if (!active) suspendTiming()'),rs.indexOf('    const quality = adaptiveQuality'));
const tc=vm.createContext({active:true,started:0,lastFrame:undefined,perfCount:0,totalCost:0,longFrames:0,stableWindows:0,pressure:1,state:{},targetFps:60,renderCost:3,gpuTimer:{poll(){},stats(){return {gpuSamples:0,gpuMs:null}}},suspendTiming(){tc.lastFrame=undefined;tc.perfCount=tc.totalCost=tc.longFrames=tc.stableWindows=0}});
const gpu=fs.readFileSync('gpu-performance.mjs','utf8');vm.runInContext(gpu.replaceAll('export function','function'),tc);
const tick=ms=>{tc.started+=ms;vm.runInContext(block,tc)};
tick(16.67);for(let i=0;i<45;i++)tick(i%9===0?30:16.67);assert.equal(tc.pressure,.88);for(let i=0;i<135;i++)tick(16.67);assert.equal(tc.pressure,.92);tc.active=false;tick(10000);assert.equal(tc.longFrames,0);assert.equal(tc.lastFrame,undefined);console.log('PASS: 5 long frames in 45 reduce quality even when average hides stutter; 3 clean windows recover gradually; pause excluded');
