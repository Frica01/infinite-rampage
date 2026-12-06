// Diagnostic only: no runtime code, simulation rule, or existing acceptance test changes.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright-core';
const base=process.env.NATIVE_BASE??'http://127.0.0.1:18092',out='tests/native-stoploss-evidence';
await mkdir(out,{recursive:true});
const sha=b=>createHash('sha256').update(b).digest('hex');
const stats=s=>{assert(s.length&&s.every(x=>Number.isFinite(x)&&x>=0));const a=s.slice().sort((a,b)=>a-b),q=p=>a[Math.ceil(a.length*p)-1];return {n:a.length,p50:q(.5),p95:q(.95),p99:q(.99),max:a.at(-1),over250:a.filter(x=>x>250).length}};
const report={commit:process.env.GITHUB_SHA??null,fixture:'Original enemy() factory, seed 12777, 4 lanes × 2 depths (.24/.47), kinds 0/1, ordinary live enemies, t=6, frozen original gameplay state',budget:{lowP95:50,max:250},limits:'Diagnostic, not a substitute for original FULL or original natural touch gate. CPU and GL API wall time are not GPU time. Instrumentation overhead and software WebGL environment apply. First high render is measured, no warm-up exclusion. Presets change buffer and enemy LOD. Different engine art is not equivalent geometry.',cases:[]};
let browser;
try{
 assert.equal((await(await fetch(base+'/healthz')).text()).trim(),'ok');
 report.assets={};for(const [file,expected] of [['taoist-rig-high.glb','11955a56fed1ef1086d62c19f6ff568df5dc566afecf704d62169bb229aa301b'],['taoist-rig-low.glb','8aaa2ec05c353102e9e3964a1570ff3c0cbb3a60953434951d8e6a1332ece4f9'],['babylonjs.loaders.min.js','02a6782cf71693218165ae87b114697a74b9cb081c8123e3fcc310e159598d6c']]){const r=await fetch(base+'/possibility-native-assets/'+file);assert(r.ok);const b=Buffer.from(await r.arrayBuffer());assert.equal(sha(b),expected);report.assets[file]={sha256:sha(b),bytes:b.length}}
 browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});report.browser=browser.version();
 for(const [width,height] of [[844,390],[390,844]])for(const name of ['original','native']){
  const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:true,hasTouch:true});
  const page=await ctx.newPage(),rec={width,height,name,arms:[],shots:[],errors:[]};report.cases.push(rec);
  page.on('pageerror',e=>rec.errors.push(String(e)));
  await page.addInitScript(()=>{
   // Observe synchronous calls only, without GL waits in the gated RAF loop.
   const data={active:false,events:[],longtasks:[],supported:[],contexts:[]};window.__nativeStoploss=data;
   if(PerformanceObserver.supportedEntryTypes.includes('longtask'))new PerformanceObserver(list=>{for(const e of list.getEntries())data.longtasks.push({start:e.startTime,duration:e.duration,name:e.name})}).observe({type:'longtask',buffered:true});
   const proto=WebGL2RenderingContext.prototype;
   for(const method of ['compileShader','linkProgram','getShaderParameter','getProgramParameter','texImage2D','texSubImage2D','bufferData','bufferSubData','finish','readPixels']){
    const fn=proto[method];if(typeof fn!=='function')continue;data.supported.push(method);
    proto[method]=function(...args){if(!data.active)return fn.apply(this,args);const t=performance.now();try{return fn.apply(this,args)}finally{data.events.push({method,start:t,ms:performance.now()-t})}};
   }
  });
  const shot=async label=>{const file=width+'x'+height+'-'+name+'-'+label+'.png',b=await page.screenshot({path:out+'/'+file});rec.shots.push({file,sha256:sha(b)})};
  try{
   await page.goto(base+'/');await page.waitForFunction(()=>document.querySelector('#bootScreen')?.dataset.state==='ready'&&!document.querySelector('#endless').disabled&&window.__battleRenderStats?.engine==='three-webgl2',undefined,{timeout:120000});
   await page.locator('#lobbyTab-settings').tap();await page.locator('#themeSetting').selectOption('maoshan');await page.locator('#qualitySetting').selectOption('low');
   if(name==='native'){await page.locator('#rendererChoice').selectOption('native');await page.waitForFunction(()=>{const r=rampageRendererChoice.read();return !r.busy&&r.mode==='native'},undefined,{timeout:90000})}
   await page.locator('#lobbyTab-battle').tap();await page.locator('#world').selectOption('0');
   // Test fixture only. Create a fresh real game state synchronously, pause before any simulation step.
   rec.fixture=await page.evaluate(()=>{
    start('endless');phase='pause';combatHaptics(false);s.t=6;s.wave=1;s.enemies.length=0;s.defeated.length=0;s.gates.length=0;s.loot.length=0;s.bullets.length=0;s.hostile.length=0;
    let seed=12777;const old=Math.random;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    try{for(const [j,z] of [.24,.47].entries())for(const [i,lane] of battleLanes.entries())enemy(false,(i+j)%2,lane,z,false,false,false,false,true)}finally{Math.random=old}
    document.querySelector('#overlay').hidden=true;renderer.suspendTiming?.();
    // Canonical combat fields: independent of UI or presentation caches.
    window.__stoplossFingerprint=()=>JSON.stringify({t:s.t,mode:s.mode,world:s.world,lane:s.lane,x:s.x,role:s.role,hp:s.hp,damage:s.damage,rate:s.rate,kills:s.kills,team:s.team,army:s.army,coins:s.coins,weapon:s.weapon,energy:s.airstrikeEnergy??0,enemies:s.enemies.map(e=>[e.kind,e.lane,e.z,e.hp,e.max,e.dead??false,e.elite,e.shield]),gates:s.gates,loot:s.loot,bullets:s.bullets,hostile:s.hostile});
    const gl=document.querySelector(nameOfCanvas()).getContext('webgl2');
    function nameOfCanvas(){return rampageRendererChoice.read().mode==='native'?'#nextScene3d':'#scene3d'}
    const ext=gl.getExtension('WEBGL_debug_renderer_info');
    return {state:window.__stoplossFingerprint(),live:s.enemies.filter(e=>!e.dead).length,renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null};
   });
   assert.equal(rec.fixture.live,8);
   // The original pause transition may draw the low preset once. Explicitly record the low setup,
   // then the first HIGH render (A1) is included in measured RAF; no high pre-render/warm-up.
   await page.evaluate(()=>new Promise(requestAnimationFrame));
   rec.lowSetup=await page.evaluate(()=>{const t=performance.now();draw(0);return {ms:performance.now()-t,stats:renderer.stats(),state:window.__stoplossFingerprint()}});
   assert.equal(rec.lowSetup.state,rec.fixture.state);
   for(const [label,preset] of [['A1','high'],['B','low'],['A2','high']]){
    const arm=await page.evaluate(async({preset,name})=>{
     const obs=window.__nativeStoploss;obs.events.length=0;obs.active=true;const initial=window.__stoplossFingerprint(),frames=[];
     const start=performance.now(),first=await new Promise(requestAnimationFrame);let ts=first;
     try{
      for(let i=0;i<120;i++){
       const count=obs.events.length,begin=performance.now();
       if(i===0){const el=document.querySelector('#qualitySetting');el.value=preset;el.dispatchEvent(new Event('change'))}
       const renderStart=performance.now();renderer.render(s,s.t,false);const end=performance.now(),r=renderer.stats();
       if(r?.engine!==(name==='native'?'babylon-native':'three-webgl2'))throw Error('renderer mismatch '+r?.engine);
       const next=await new Promise(requestAnimationFrame);
       const events=obs.events.slice(count);
       frames.push({i,ts,next,raf:next-ts,callbackDelay:begin-ts,cpu:end-renderStart,firstPresetMs:renderStart-begin,afterSubmit:Math.max(0,next-end),calls:r.calls,triangles:r.triangles,enemies:r.enemies,heroLOD:r.heroLOD??null,buffer:[r.bufferWidth,r.bufferHeight],glEvents:events});ts=next;
      }
     }finally{obs.active=false}
     const stop=performance.now();await new Promise(resolve=>setTimeout(resolve,0));
     return {start,first,initialWait:first-start,stop,frames,longtasks:obs.longtasks.filter(e=>e.start<stop&&e.start+e.duration>=start),supported:obs.supported,unchanged:initial===window.__stoplossFingerprint(),state:initial,live:s.enemies.filter(e=>!e.dead).length,final:renderer.stats(),choice:rampageRendererChoice.read()};
    },{preset,name});
    assert.equal(arm.frames.length,120);assert.equal(arm.live,8);assert(arm.unchanged);assert.equal(arm.state,rec.fixture.state);
    assert(arm.frames.every(f=>f.raf>0&&Number.isFinite(f.raf)&&f.calls>0&&f.triangles>0&&f.enemies===8));
    if(name==='native'){assert(arm.frames.every(f=>f.heroLOD===(preset==='high'?'high':'low')));assert.equal(arm.choice.nativeDelta,0)}
    rec.arms.push({label,preset,...arm,rafStats:stats(arm.frames.map(f=>f.raf)),cpuStats:stats(arm.frames.map(f=>f.cpu)),longFrames:arm.frames.filter(f=>f.raf>250)});
    // Draw real foreground/HUD once after the measurement; no pause panel遮挡.
    await page.evaluate(()=>{draw(0);document.querySelector('#overlay').hidden=true});
    await shot(label);
   }
   rec.gate=rec.arms[1].rafStats.p95<=report.budget.lowP95&&rec.arms.every(a=>a.rafStats.over250===0);
   // Separate diagnostic; synchronous GPU completion wall-time is NOT a gated RAF sample.
   rec.finishProbe=await page.evaluate(async()=>{const canvas=document.querySelector(rampageRendererChoice.read().mode==='native'?'#nextScene3d':'#scene3d'),gl=canvas.getContext('webgl2'),obs=window.__nativeStoploss,out=[];for(let i=0;i<12;i++){await new Promise(requestAnimationFrame);const t=performance.now();renderer.render(s,s.t,false);const submitted=performance.now();gl.finish();out.push({cpu:submitted-t,finishWait:performance.now()-submitted})}return out});
   if(name==='native'){
    // Exit via real menu action; diagnostic fixture is not settled into save.
    await page.evaluate(()=>menu());await page.waitForFunction(()=>phase==='menu');await page.locator('#lobbyTab-settings').tap();await page.locator('#rendererChoice').selectOption('original');await page.waitForFunction(()=>rampageRendererChoice.read().mode==='original'&&!rampageRendererChoice.read().busy);
    rec.release=await page.evaluate(()=>rampageRendererChoice.read());assert(rec.release.closed.at(-1)?.contextLost);assert.equal(await page.locator('#nextScene3d').count(),0);
   }
   assert.deepEqual(rec.errors,[]);
  }finally{await ctx.close();await writeFile(out+'/report.json',JSON.stringify(report,null,2))}
 }
 assert.equal(new Set(report.cases.map(c=>c.fixture.state)).size,1,'combat fixture mismatch across engines or viewports');
 report.sameFixture=true;report.nativeGate=report.cases.filter(c=>c.name==='native').every(c=>c.gate);
 report.completed=true;
 assert(report.nativeGate,'unchanged native lab performance gate failed');
 report.pass=true;
}catch(e){report.error=String(e.stack??e);throw e}
finally{await browser?.close();await writeFile(out+'/report.json',JSON.stringify(report,null,2))}
