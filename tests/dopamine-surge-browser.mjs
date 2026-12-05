import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {captureDesktopWebGL} from './desktop-webgl-evidence.mjs'
export async function dopamineSurgeEvidence(browser,port,out,engine){
 const results=[];
 for(const [width,height] of [[390,844],[844,390],[1280,720]]){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,hasTouch:width<900}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  try{
   await page.goto('http://127.0.0.1:'+port+'/?view=0');await page.waitForFunction(e=>window.__battleRenderStats?.engine===e,engine,{timeout:60000});
   await page.evaluate(()=>{start('endless');s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.t=8;draw(0)});
   const button=page.locator('#manualSurge');await button.waitFor({state:'visible'});assert(await button.isEnabled());assert.match(await button.getAttribute('aria-label'),/加点难度.*20只.*无成长奖励/);
   const box=await button.boundingBox();assert(box&&box.x>=0&&box.y>=0&&box.x+box.width<=width+1&&box.y+box.height<=height+1)
   await captureDesktopWebGL(page,resolve(out,'dopamine-surge-ready-'+width+'x'+height+'.png'),engine,width);
   // Snapshot immediately after the real DOM click handler, before any RAF may advance
   // the .72s road-entry animation on a slow software WebGL runner.
   await button.evaluate(el=>{
    el.addEventListener('click',()=>{
     window.__surgeInitialSnapshot={depths:s.enemies.map(e=>[e.z,formationDepth(e)]),at:s.t,entries:s.enemies.map(e=>e.roadEntry?.left??null)};
     phase='pause';
    },{once:true});
   });
   if(width<900)await button.tap();else await button.click();
   assert(await button.isDisabled());assert.equal(await page.evaluate(()=>s.manualSurges),1);assert.match(await page.locator('#notice').textContent(),/加点难度.*20只.*无成长奖励/);assert.equal(await page.locator('#notice').getAttribute('data-tone'),'manual');
   const snapshot=await page.evaluate(()=>{const value=window.__surgeInitialSnapshot;delete window.__surgeInitialSnapshot;draw(0);return value});
   assert(snapshot,'real surge click did not capture initial state');
   const initial=snapshot.depths;
   assert.equal(initial.length,20);assert(initial.every(([z,b])=>z>b&&z<=4.5),'road-entry initial '+JSON.stringify(snapshot));
   assert(snapshot.entries.every(left=>left===.72),'road-entry must be untouched at click '+JSON.stringify(snapshot));
   // A deterministic real simulation step supplies the same world positions to both renderers.
   for(const [name,dt] of [['mid',.30],['joined',.72]]){
    const data=await page.evaluate(async dt=>{update(dt);for(let i=0;i<3;i++){await new Promise(r=>requestAnimationFrame(r));draw(0)}return {depths:s.enemies.map(e=>({z:e.z,base:formationDepth(e),entry:!!e.roadEntry})),engine:window.__battleRenderStats.engine}},dt)
    assert.equal(data.engine,engine);assert.equal(data.depths.length,20);
    if(name==='joined')assert(data.depths.every(e=>!e.entry&&e.z===e.base&&e.z<=1.65));
    await captureDesktopWebGL(page,resolve(out,'dopamine-surge-'+name+'-'+width+'x'+height+'.png'),engine,width);
   }
   await page.evaluate(()=>{start('endless');s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.t=300;s.wave=1+Math.floor(s.t/22);s.bossWave=s.wave;draw(0)});
   assert.match(await button.getAttribute('aria-label'),/40只/);assert(await button.isEnabled());if(width<900)await button.tap();else await button.click();
   const late=await page.evaluate(()=>{phase='pause';draw(0);return {count:s.manualSurgeSpawned,enemies:s.enemies.filter(e=>e.bonusWave).length}});assert.deepEqual(late,{count:40,enemies:40});
   await captureDesktopWebGL(page,resolve(out,'player-experience-surge-40-'+width+'x'+height+'.png'),engine,width);
   await page.evaluate(()=>{start('endless');s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.t=14;s.bossWave=1;update(.01);phase='pause';draw(0)});assert.equal(await page.locator('#notice').getAttribute('data-tone'),'surge');assert.match(await page.locator('#notice').textContent(),/怪潮来袭/);await captureDesktopWebGL(page,resolve(out,'martial-surge-warning-'+width+'x'+height+'.png'),engine,width);
   await page.evaluate(()=>{start('endless');s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.t=190;s.wave=9;s.bossWave=9;update(.01);phase='pause';draw(0)});assert.equal(await page.locator('#notice').getAttribute('data-tone'),'extreme');assert.match(await page.locator('#notice').textContent(),/极限怪潮.*四轨/);await captureDesktopWebGL(page,resolve(out,'martial-extreme-warning-'+width+'x'+height+'.png'),engine,width);
   await page.evaluate(()=>{start('endless');s.t=44;s.wave=3;s.bossWave=3;s.spawn=0;s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.x=s.lane=2;update(1/60);phase='pause';draw(0)});assert.equal(await page.evaluate(()=>s.predatorPacks),1);assert.equal(await page.locator('#notice').getAttribute('data-tone'),'fusion');assert.match(await page.locator('#notice').textContent(),/异种狂欢/);await captureDesktopWebGL(page,resolve(out,'martial-fusion-warning-'+width+'x'+height+'.png'),engine,width);
   await page.evaluate(()=>{start('campaign');draw(0)});assert(await button.isHidden());assert.deepEqual(errors,[]);
   results.push({mode:'DOPAMINE II physical road entry and manual wave',engine,width,height,initial})
  }finally{await page.close()}
 }
 return results
}
