import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {writeFile} from 'node:fs/promises'
import {captureDesktopWebGL} from './desktop-webgl-evidence.mjs'
export async function heroHallEvidence(browser,port,out,engine){
 const reports=[];
 for(const [width,height] of [[320,568],[390,844],[844,390],[1280,720]]){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,hasTouch:width<900,reducedMotion:'reduce'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  try{
   await page.addInitScript(origin=>{if(location.origin!==origin)return;if(!sessionStorage.getItem('hall-fixture')){sessionStorage.setItem('hall-fixture','1');localStorage.setItem('rampage-v01',JSON.stringify({coins:400,training:0,heroWardrobe:[{score:3,flags:2,outfit:1},{score:0,flags:0,outfit:0},{score:0,flags:0,outfit:0},{score:0,flags:0,outfit:0}],funCostumes:{mask:1,equipped:1}}))}},'http://127.0.0.1:'+port);
   // Real prior document; homepage back must leave the game rather than endlessly rearm.
   await page.goto('about:blank');await page.goto('http://127.0.0.1:'+port+'/?view=0');
   await page.waitForFunction(e=>window.__battleRenderStats?.engine===e,engine,{timeout:60000});
   const activate=async id=>{const el=page.locator('#'+id);if(width<900)await el.tap();else await el.click()};
   const state=()=>page.evaluate(()=>({phase,lobbySection,heroHallSection,guard:history.state?.rampageNav?.guard,coins:best.coins,training:best.training,equipped:funCostumeState().equipped}));
   const awaitGuard=guard=>page.waitForFunction(v=>history.state?.rampageNav?.guard===v,guard);
   const back=async predicate=>{await page.evaluate(()=>history.back());await page.waitForFunction(predicate)};
   const snap=async name=>{await page.locator('#lobbyContent').evaluate(e=>e.scrollTop=0);await captureDesktopWebGL(page,resolve(out,'hero-hall-'+name+'-'+width+'x'+height+'.png'),engine,width)};
   const before=await page.evaluate(()=>localStorage.getItem('rampage-v01'));
   await activate('lobbyHeroShortcut');await awaitGuard(true);
   if(engine==='three-webgl2')await page.waitForFunction(()=>$('heroPreview').dataset.identityRole==='0');
   const layout=[];
   const tools=await page.evaluate(()=>{const panel=$('previewPanel'),p=panel.getBoundingClientRect(),tool=$('heroPreviewTools').getBoundingClientRect(),visual=panel.querySelector('.portraitFallback')||$('heroPreview'),v=visual.getBoundingClientRect(),status=$('previewStatus').getBoundingClientRect(),name=panel.querySelector('.heroPlate').getBoundingClientRect();const buttons=[...$('heroPreviewTools').querySelectorAll('button')].filter(b=>!b.hidden);return {count:buttons.length,fit:buttons.every(b=>{const r=b.getBoundingClientRect();return r.height>=44&&r.left>=p.left&&r.right<=p.right&&r.top>=v.bottom&&r.top>=status.bottom&&r.top>=name.bottom&&getComputedStyle(b).position==='static'}),width:tool.width<=p.width+1,canvas:v.height>0}});assert(tools.fit&&tools.width&&tools.canvas,JSON.stringify(tools));
   for(const id of ['heroes','training','evolution','costumes']){
    await activate('heroHallTab-'+id);
    const fit=await page.evaluate(id=>{const p=$('heroHall-'+id),nav=$('heroHallNav'),content=$('lobbyContent');return {visible:!p.hidden,only:document.querySelectorAll('.heroHallSection:not([hidden])').length===1,scroll:content.scrollWidth<=content.clientWidth+2,buttons:[...nav.querySelectorAll('button')].every(b=>b.getBoundingClientRect().height>=44),preview:$('previewPanel').getBoundingClientRect().height>0}},id);
    assert(Object.values(fit).every(Boolean),JSON.stringify(fit));layout.push({id,fit});await snap(id);
   }
   await activate('funCard2');assert.equal(await page.locator('#funCostumeSelect').inputValue(),'2');assert.equal(await page.evaluate(()=>localStorage.getItem('rampage-v01')),before);
   await back(()=>phase==='menu'&&lobbySection==='hero'&&heroHallSection==='heroes');await awaitGuard(true);
   await activate('heroHallTab-evolution');await activate('outfitPreview2');assert.equal(await page.evaluate(()=>wardrobeEntry(0).outfit),1);assert.equal(await page.evaluate(()=>localStorage.getItem('rampage-v01')),before);
   await activate('lobbyBack');assert.equal((await state()).heroHallSection,'heroes');
   await activate('heroHallTab-training');assert.match(await page.locator('#trainingNext').textContent(),/Lv\.0 → Lv\.1/);await activate('train');
   assert.equal((await state()).coins,300);assert.equal((await state()).training,1);
   await back(()=>lobbySection==='hero'&&heroHallSection==='heroes');await awaitGuard(true);
   await back(()=>phase==='menu'&&lobbySection==='battle');await awaitGuard(false);
   await activate('lobbyTab-collection');await activate('bestiaryOpen');
   await back(()=>$('bestiaryPanel').hidden&&lobbySection==='collection');await awaitGuard(true);
   await back(()=>lobbySection==='battle');await awaitGuard(false);
   await activate('endless');await awaitGuard(true);
   await page.evaluate(()=>{s.spawn=s.gate=s.nestTimer=s.lootTimer=999;s.timers.fill(999);s.coins=17;globalThis.__navRun=s});
   await back(()=>phase==='pause'&&!$('overlay').hidden);await awaitGuard(true);
   const paused=await page.evaluate(()=>({t:s.t,hp:s.hp,coins:s.coins,same:s===globalThis.__navRun}));
   assert(paused.same&&paused.coins===17);
   await page.waitForTimeout(150);assert.equal(await page.evaluate(()=>s.t),paused.t);
   await page.screenshot({path:resolve(out,'hero-hall-return-pause-'+width+'x'+height+'.png')});
   await back(()=>phase==='play'&&$('overlay').hidden);await awaitGuard(true);assert(await page.evaluate(()=>s===globalThis.__navRun&&s.coins===17));
   await activate('pause');await activate('resume');assert.equal((await state()).phase,'play');
   await page.evaluate(()=>finish(false));await page.waitForFunction(()=>phase==='end');await back(()=>phase==='menu'&&lobbySection==='battle');await awaitGuard(false);
   assert.equal((await state()).equipped,1);
   assert.deepEqual(errors,[]);
   await page.goBack({waitUntil:'domcontentloaded'});assert.equal(page.url(),'about:blank','home should leave the game');
   assert.deepEqual(errors,[]);
   const report={mode:'PLAYER EXPERIENCE V hero hall and native history',engine,width,height,layout,tools,paused,homeLeaves:true,training:1};await writeFile(resolve(out,'hero-hall-'+width+'x'+height+'.json'),JSON.stringify(report,null,2));reports.push(report)
  }finally{await page.close()}
 }
 return reports
}
