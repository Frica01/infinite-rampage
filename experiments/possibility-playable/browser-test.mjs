import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {chromium} from 'playwright-core'
const base=process.env.PLAYABLE_BASE??'http://127.0.0.1:18090',out='experiments/possibility-playable/evidence'
await mkdir(out,{recursive:true})
const expected={high:'11955a56fed1ef1086d62c19f6ff568df5dc566afecf704d62169bb229aa301b',low:'8aaa2ec05c353102e9e3964a1570ff3c0cbb3a60953434951d8e6a1332ece4f9'}
const sha=b=>createHash('sha256').update(b).digest('hex')
const report={commit:process.env.GITHUB_SHA??null,assets:{},cases:[],limits:'Natural touch journey and separately labelled frozen-state preset/LOD A/B/A measurement (not asset-only; preset also changes resolution/shadows). Software WebGL; not a physical mobile device.'}
let browser
try{
 assert.equal((await (await fetch(base+'/healthz')).text()).trim(),'ok')
 for(const lod of ['high','low']){
  const r=await fetch(base+'/possibility-assets/taoist-rig-'+lod+'.glb');assert(r.ok)
  const b=Buffer.from(await r.arrayBuffer());assert.equal(sha(b),expected[lod]);assert.equal(b.toString('ascii',0,4),'glTF');report.assets[lod]={bytes:b.length,sha256:sha(b)}
 }
 browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
 report.browser=browser.version()
 for(const [width,height] of [[844,390],[390,844]]){
  const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:true,hasTouch:true}),page=await ctx.newPage()
  const rec={width,height,errors:[],requests:[],shots:[],arms:[]};report.cases.push(rec)
  page.on('pageerror',e=>rec.errors.push(String(e)));page.on('request',r=>{if(r.url().includes('possibility-assets'))rec.requests.push(r.url())})
  const shot=async name=>{const file=width+'x'+height+'-'+name+'.png',b=await page.screenshot({path:out+'/'+file});rec.shots.push({file,sha256:sha(b)})}
  const settings=async()=>{await page.locator('#lobbyTab-settings').tap();await page.locator('#possibilityHero').scrollIntoViewIfNeeded()}
  const ready=()=>page.waitForFunction(()=>document.querySelector('#bootScreen')?.dataset.state==='ready'&&!document.querySelector('#endless').disabled&&window.__battleRenderStats?.engine==='three-webgl2',undefined,{timeout:120000})
  const active=lod=>page.waitForFunction(l=>phase==='play'&&renderer.stats()?.possibilityHero?.phase==='active'&&renderer.stats().possibilityHero.lod===l,lod,{timeout:90000})
  try{
   await page.goto(base+'/');await ready();assert.equal(await page.locator('#possibilityHero').inputValue(),'original');assert.equal(rec.requests.length,0);await shot('original-home')
   await settings();await page.locator('#qualitySetting').selectOption('low');await page.locator('#possibilityHero').selectOption('rigged')
   assert.equal(await page.locator('#themeSetting').inputValue(),'maoshan');assert.equal(await page.locator('#rendererChoice').inputValue(),'original');await shot('experiment-settings')
   await page.locator('#lobbyTab-battle').tap();await page.locator('#endless').tap();await active('low')
   await page.waitForFunction(()=>s.t>1&&s.enemies.some(e=>!e.dead),undefined,{timeout:40000})
   const before=await page.evaluate(()=>s.lane)
   await page.touchscreen.tap(width*(before>=1?.10:.90),height*.65)
   await page.waitForFunction(l=>s.lane!==l,before,{timeout:15000});await shot('natural-rigged-touch')
   rec.natural=await page.evaluate(()=>({t:s.t,lane:s.lane,enemyCount:s.enemies.length,stats:renderer.stats(),gl:document.getElementById('scene3d').getContext('webgl2').getParameter(7938)}))
   assert.equal(rec.natural.stats.possibilityHero.bones,15);assert.equal(rec.natural.stats.possibilityHero.triangles,9204);assert(rec.natural.stats.possibilityHero.originalHidden)
   // Explicit fixture: set up existing skill charge, then activate the real control.
   const uses=await page.evaluate(()=>{s.airstrikeEnergy=100;refreshAirstrikeHUD(s);return s.airstrikeUses||0})
   await page.locator('#airstrikeButton').tap()
   await page.waitForFunction(n=>s.airstrikeUses===n+1&&renderer.stats()?.possibilityHero?.clip==='Cast',uses,{timeout:12000})
   rec.cast=await page.evaluate(()=>({uses:s.airstrikeUses,energy:s.airstrikeEnergy,stats:renderer.stats()}));assert(rec.cast.energy<100);await shot('existing-airstrike-cast')
   await page.locator('#pause').tap();await page.waitForFunction(()=>phase==='pause')
   // Fixed simulation and same camera. A/B/A high, low, high quality presets; buffer/shadow differences confound asset-only cost. Paused draw disables adaptive pressure updates.
   // Explicit test-only selection of preset. No state mutation or simulation stepping during measurements.
   for(const [label,preset,lod] of [['A1','high','high'],['B','low','low'],['A2','high','high']]){
    await page.evaluate(p=>{const el=document.getElementById('qualitySetting');el.value=p;el.dispatchEvent(new Event('change'));renderer.render(s,s.t,false)},preset)
    await page.waitForFunction(l=>{renderer.render(s,s.t,false);return renderer.stats()?.possibilityHero?.phase==='active'&&renderer.stats().possibilityHero.lod===l},lod,{timeout:60000})
    const arm=await page.evaluate(async()=>{const raf=[],cpu=[],calls=[],triangles=[];let prev;const t=s.t;for(let i=0;i<=120;i++){const ts=await new Promise(requestAnimationFrame),a=performance.now();renderer.render(s,t,false);const b=performance.now();if(i){raf.push(ts-prev);cpu.push(b-a);calls.push(renderer.stats().calls);triangles.push(renderer.stats().triangles)}prev=ts}return {raf,cpu,calls,triangles,t,end:s.t,stats:renderer.stats()}})
    assert.equal(arm.raf.length,120);assert.equal(arm.t,arm.end);assert(arm.raf.every(x=>Number.isFinite(x)&&x>0));assert.equal(arm.stats.possibilityHero.lod,lod);assert.equal(arm.stats.possibilityHero.triangles,lod==='high'?33300:9204)
    rec.arms.push({label,preset,lod,...arm});await shot('paused-'+label)
   }
   await page.locator('#resume').tap();await page.waitForFunction(()=>phase==='play');await page.locator('#pause').tap();await page.waitForFunction(()=>phase==='pause');await page.locator('#home').tap();await page.waitForFunction(()=>phase==='menu'&&renderer.stats()?.possibilityHero?.resident===0)
   rec.released=await page.evaluate(()=>renderer.stats().possibilityHero);assert(rec.released.released>=2)
   await settings();await page.locator('#possibilityHero').selectOption('original');await page.locator('#themeSetting').selectOption('classic');await page.locator('#qualitySetting').selectOption('low');await page.locator('#lobbyTab-battle').tap();await page.locator('#endless').tap()
   await page.waitForFunction(()=>phase==='play'&&s.t>1&&renderer.stats()?.possibilityHero?.phase==='original',undefined,{timeout:30000});await shot('restored-classic')
   assert.equal(await page.evaluate(()=>renderer.stats().possibilityHero.originalHidden),false)
   await page.locator('#pause').tap();await page.locator('#home').tap();await settings();await page.route('**/possibility-assets/*.glb',route=>route.abort());await page.locator('#possibilityHero').selectOption('rigged');await page.locator('#lobbyTab-battle').tap();await page.locator('#endless').tap()
   await page.waitForFunction(()=>phase==='play'&&renderer.stats()?.possibilityHero?.phase==='failed',undefined,{timeout:60000});assert.equal(await page.evaluate(()=>renderer.stats().possibilityHero.originalHidden),false);assert.equal(await page.evaluate(()=>window.__battleRenderStats.engine),'three-webgl2');await shot('missing-asset-fallback')
   assert.deepEqual(rec.errors,[])
  }finally{await ctx.close();await writeFile(out+'/report.json',JSON.stringify(report,null,2))}
 }
 report.pass=true
}catch(error){report.error=String(error.stack??error);throw error}
finally{await browser?.close();await writeFile(out+'/report.json',JSON.stringify(report,null,2))}
