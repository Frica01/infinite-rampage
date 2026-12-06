import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright-core';
const base=process.env.NATIVE_BASE??'http://127.0.0.1:18091',out='experiments/possibility-babylon-native/evidence';
await mkdir(out,{recursive:true});
const sha=b=>createHash('sha256').update(b).digest('hex'),stats=s=>{const a=s.slice().sort((x,y)=>x-y),q=p=>a[Math.ceil(a.length*p)-1];return{n:a.length,p50:q(.5),p95:q(.95),p99:q(.99),max:a.at(-1),over50:a.filter(v=>v>50).length,over100:a.filter(v=>v>100).length,over250:a.filter(v=>v>250).length}};
const expected={'taoist-rig-high.glb':'11955a56fed1ef1086d62c19f6ff568df5dc566afecf704d62169bb229aa301b','taoist-rig-low.glb':'8aaa2ec05c353102e9e3964a1570ff3c0cbb3a60953434951d8e6a1332ece4f9','babylonjs.loaders.min.js':'02a6782cf71693218165ae87b114697a74b9cb081c8123e3fcc310e159598d6c'};
const report={commit:process.env.GITHUB_SHA??null,assets:{},cases:[],budget:{lowFrozenP95Ms:50,longFrameMs:250,meaning:'single-scene SwiftShader lab screening; physical phone still required'},limits:'Natural journeys use original game clock and real touch, not identical randomized enemy trajectories. Frozen A/B/A changes preset, buffer scale, enemy LOD and sparks as well as hero LOD; not a pure asset or GPU comparison. Cast energy injection is a named test fixture. No production release or hardware FPS claim.'};
let browser;
try{
 assert.equal((await(await fetch(base+'/healthz')).text()).trim(),'ok');
 for(const [name,hash] of Object.entries(expected)){const r=await fetch(base+'/possibility-native-assets/'+name);assert(r.ok);const b=Buffer.from(await r.arrayBuffer());assert.equal(sha(b),hash);if(name.endsWith('.glb'))assert.equal(b.toString('ascii',0,4),'glTF');report.assets[name]={bytes:b.length,sha256:hash}}
 browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});report.browser=browser.version();
 for(const [width,height] of [[844,390],[390,844]]){
  const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:true,hasTouch:true}),page=await ctx.newPage();
  const rec={width,height,errors:[],nativeRequests:[],shots:[],arms:[]};report.cases.push(rec);
  page.on('pageerror',e=>rec.errors.push(String(e)));page.on('request',r=>{if(r.url().includes('possibility-native-assets'))rec.nativeRequests.push(r.url())});
  const shot=async name=>{const file=width+'x'+height+'-'+name+'.png',b=await page.screenshot({path:out+'/'+file});rec.shots.push({file,sha256:sha(b)})};
  const settings=async()=>{await page.locator('#lobbyTab-settings').tap();await page.locator('#rendererChoice').scrollIntoViewIfNeeded()};
  const choose=async name=>{await page.locator('#rendererChoice').selectOption(name);await page.waitForFunction(n=>{const r=rampageRendererChoice.read();return !r.busy&&r.mode===n},name,{timeout:90000})};
  const natural=async engine=>page.evaluate(async expectedEngine=>{const raf=[],cpu=[],calls=[],triangles=[],counts=[];let prev;const start=s.t;for(let i=0;i<=60;i++){const ts=await new Promise(requestAnimationFrame),r=renderer.stats();if(phase!=='play'||r?.engine!==expectedEngine)throw Error('unexpected renderer '+r?.engine);if(i){raf.push(ts-prev);cpu.push(r.frameCpuMs??0);calls.push(r.calls);triangles.push(r.triangles);counts.push(r.enemies??0)}prev=ts}return {raf,cpu,calls,triangles,counts,start,end:s.t,final:renderer.stats()}},engine);
  const startGame=async()=>{await page.locator('#lobbyTab-battle').tap();await page.locator('#world').selectOption('0');await page.locator('#endless').tap();await page.waitForFunction(()=>phase==='play'&&s.t>1&&s.enemies.some(e=>!e.dead),undefined,{timeout:50000})};
  const move=async()=>{const before=await page.evaluate(()=>s.lane);await page.touchscreen.tap(width*(before>=1?.10:.90),height*.65);await page.waitForFunction(l=>s.lane!==l,before,{timeout:15000});return {before,after:await page.evaluate(()=>s.lane)}};
  const home=async()=>{await page.locator('#pause').tap();await page.waitForFunction(()=>phase==='pause');await page.locator('#home').tap();await page.waitForFunction(()=>phase==='menu')};
  try{
   const cold=Date.now();await page.goto(base+'/');await page.waitForFunction(()=>document.querySelector('#bootScreen')?.dataset.state==='ready'&&!document.querySelector('#endless').disabled&&window.__battleRenderStats?.engine==='three-webgl2',undefined,{timeout:120000});rec.classicColdMs=Date.now()-cold;
   assert.equal(await page.locator('#rendererChoice').inputValue(),'original');assert.equal(rec.nativeRequests.length,0);await shot('classic-home');
   await settings();await page.locator('#themeSetting').selectOption('maoshan');await page.locator('#qualitySetting').selectOption('low');await startGame();
   rec.classicMove=await move();await shot('classic-battle');rec.classicNatural=await natural('three-webgl2');rec.classicNatural.rafStats=stats(rec.classicNatural.raf);assert(rec.classicNatural.end>rec.classicNatural.start);await home();
   await settings();const t=Date.now();await choose('native');rec.nativeSelectionMs=Date.now()-t;rec.nativeReady=await page.evaluate(()=>rampageRendererChoice.read());assert.equal(rec.nativeReady.nativeDelta,0);assert.equal(rec.nativeReady.report.engine,'babylon-native');await shot('native-settings');
   await startGame();await page.waitForFunction(()=>renderer.stats()?.engine==='babylon-native'&&renderer.stats()?.heroLOD==='low',undefined,{timeout:30000});rec.nativeMove=await move();await shot('native-battle');
   rec.nativeNatural=await natural('babylon-native');rec.nativeNatural.rafStats=stats(rec.nativeNatural.raf);assert(rec.nativeNatural.end>rec.nativeNatural.start);
   const before=await page.evaluate(()=>renderer.stats().heroPose);await page.waitForFunction(p=>renderer.stats()?.heroPose?.some((x,i)=>Math.abs(x-p[i])>.001),before,{timeout:10000});
   rec.animation={before,after:await page.evaluate(()=>renderer.stats().heroPose)};assert.equal(rec.nativeNatural.final.heroBones,15);assert.equal(rec.nativeNatural.final.heroSkinnedMeshes,7);assert.equal(rec.nativeNatural.final.heroTriangles,9204);
   // Explicit fixture, then activate original skill through the real touch control.
   const uses=await page.evaluate(()=>{s.airstrikeEnergy=100;refreshAirstrikeHUD(s);return s.airstrikeUses||0});
   await page.locator('#airstrikeButton').tap();await page.waitForFunction(n=>s.airstrikeUses===n+1&&renderer.stats()?.heroClip==='Cast',uses,{timeout:12000});
   rec.cast=await page.evaluate(()=>({energy:s.airstrikeEnergy,uses:s.airstrikeUses,fx:s.airstrikeFX,stats:renderer.stats()}));assert(rec.cast.energy<100);await shot('native-cast');
   await page.locator('#pause').tap();await page.waitForFunction(()=>phase==='pause');
   for(const [label,preset,lod] of [['A1','high','high'],['B','low','low'],['A2','high','high']]){
    await page.evaluate(p=>{const e=document.querySelector('#qualitySetting');e.value=p;e.dispatchEvent(new Event('change'));renderer.render(s,s.t,false)},preset);
    await page.waitForFunction(l=>renderer.stats()?.heroLOD===l,lod,{timeout:15000});
    const arm=await page.evaluate(async()=>{const snapshot=()=>JSON.stringify({t:s.t,lane:s.lane,x:s.x,hp:s.hp,kills:s.kills,army:s.army,coins:s.coins,energy:s.airstrikeEnergy,enemies:s.enemies.map(e=>[e.kind,e.lane,e.z,e.hp,e.dead]),gates:s.gates.map(g=>[g.z,g.used,g.ids]),loot:s.loot.map(o=>[o.lane,o.z,o.hp,o.dead])}),initial=snapshot(),raf=[],cpu=[],calls=[],triangles=[];let prev;const t=s.t;for(let i=0;i<=120;i++){const ts=await new Promise(requestAnimationFrame),a=performance.now();renderer.render(s,t,false);const b=performance.now(),r=renderer.stats();if(r?.engine!=='babylon-native')throw Error('native fallback');if(i){raf.push(ts-prev);cpu.push(b-a);calls.push(r.calls);triangles.push(r.triangles)}prev=ts}
     return {raf,cpu,calls,triangles,unchanged:snapshot()===initial,state:initial,live:s.enemies.filter(e=>!e.dead).length,stats:renderer.stats(),choice:rampageRendererChoice.read()}});
    assert.equal(arm.raf.length,120);assert(arm.raf.every(x=>Number.isFinite(x)&&x>0));assert(arm.calls.every(x=>Number.isSafeInteger(x)&&x>0));assert(arm.triangles.every(x=>Number.isFinite(x)&&x>0));assert(arm.unchanged);assert.equal(arm.stats.enemies,arm.live);assert.equal(arm.choice.nativeDelta,0);assert.equal(arm.stats.heroTriangles,lod==='high'?33300:9204);
    rec.arms.push({label,preset,lod,...arm,rafStats:stats(arm.raf),cpuStats:stats(arm.cpu)});await shot('native-'+label);
   }
   assert.equal(rec.arms[0].state,rec.arms[1].state);assert.equal(rec.arms[0].state,rec.arms[2].state);
   rec.labBudgetPass=rec.arms[1].rafStats.p95<=report.budget.lowFrozenP95Ms&&rec.arms.every(a=>a.rafStats.over250===0);
   await page.locator('#home').tap();await page.waitForFunction(()=>phase==='menu');await settings();await choose('original');
   rec.release=await page.evaluate(()=>rampageRendererChoice.read());assert(rec.release.closed.at(-1)?.contextLost);assert.equal(await page.locator('#nextScene3d').count(),0);await shot('restored-classic-settings');
   await page.locator('#qualitySetting').selectOption('low');await startGame();assert.equal(await page.evaluate(()=>renderer.stats().engine),'three-webgl2');await shot('restored-classic-battle');await home();
   // Unsupported world uses actual menu choice, restores original, does not rewrite logic.
   await settings();await choose('native');await page.locator('#lobbyTab-battle').tap();await page.locator('#world').selectOption('1');await page.locator('#endless').tap();
   await page.waitForFunction(()=>phase==='play'&&rampageRendererChoice.read().mode==='original'&&s.world===1,undefined,{timeout:30000});rec.worldFallback=await page.evaluate(()=>({world:s.world,choice:rampageRendererChoice.read()}));assert(rec.worldFallback.choice.reason);await shot('world-fallback');await home();
   await settings();await page.route('**/possibility-native-assets/*.glb',r=>r.abort());await page.locator('#rendererChoice').selectOption('native');
   await page.waitForFunction(()=>{const r=rampageRendererChoice.read();return !r.busy&&r.mode==='original'&&!!r.reason},undefined,{timeout:90000});rec.missingAssetFallback=await page.evaluate(()=>rampageRendererChoice.read());await shot('missing-glb-fallback');assert.deepEqual(rec.errors,[]);
  }finally{await ctx.close();await writeFile(out+'/report.json',JSON.stringify(report,null,2))}
 }
 report.functionalityPass=true;report.labBudgetPass=report.cases.every(c=>c.labBudgetPass);assert(report.labBudgetPass,'predeclared software WebGL lab budget not met');
 report.pass=true;
}catch(e){report.error=String(e.stack??e);throw e}
finally{await browser?.close();await writeFile(out+'/report.json',JSON.stringify(report,null,2))}
