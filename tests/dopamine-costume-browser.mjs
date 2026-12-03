import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {captureDesktopWebGL} from './desktop-webgl-evidence.mjs'
export async function dopamineCostumeEvidence(browser,port,out,engine){
 const results=[];
 for(const [width,height] of [[390,844],[844,390],[1280,720]]){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,hasTouch:width<900,reducedMotion:'reduce'}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  try{
   await page.addInitScript(()=>localStorage.setItem('rampage-v01',JSON.stringify({coins:1000,wins:3,kills:200})));
   await page.goto('http://127.0.0.1:'+port+'/?view=0');await page.waitForFunction(e=>window.__battleRenderStats?.engine===e,engine,{timeout:60000});
   const activate=async sel=>{const b=page.locator(sel);if(width<900)await b.tap();else await b.click()};
   for(let id=1;id<=6;id++){
    await page.evaluate(()=>menu());await activate('#lobbyTab-hero');
    const before=await page.evaluate(()=>localStorage.getItem('rampage-v01'));
    await activate('#heroHallTab-costumes');await page.locator('#funCostumeSelect').selectOption(String(id));
    assert.equal(await page.evaluate(()=>localStorage.getItem('rampage-v01')),before);
    await page.waitForFunction(()=>{const i=document.getElementById('funCostumePortrait');return i.complete&&i.naturalWidth>0});
    if(engine==='three-webgl2')await page.waitForFunction(i=>document.getElementById('heroPreview').dataset.funCostume===String(i),id,{timeout:30000});
    await activate('#funCostumeAction');
    assert.equal(await page.evaluate(()=>funCostumeState().equipped),id);
    await captureDesktopWebGL(page,resolve(out,'dopamine-costume-lobby-'+id+'-'+width+'x'+height+'.png'),engine,width);
    const evidence=await page.evaluate(async()=>{start('endless');s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.t=3;phase='pause';for(let i=0;i<3;i++){await new Promise(r=>requestAnimationFrame(r));draw(0)}const st=window.__battleRenderStats;return {id:s.funCostume,rendered:st.funCostume,parts:st.funParts??null,engine:st.engine,damage:s.damage,hp:s.maxHp,coins:best.coins}});
    assert.equal(evidence.id,id);assert.equal(evidence.rendered,id);assert.equal(evidence.engine,engine);if(engine==='three-webgl2')assert(evidence.parts>=8&&evidence.parts<=12);
    await captureDesktopWebGL(page,resolve(out,'dopamine-costume-battle-'+id+'-'+width+'x'+height+'.png'),engine,width);results.push({mode:'DOPAMINE VI costume',width,height,...evidence});
   }
   assert.equal(await page.evaluate(()=>best.coins),290);
   assert.equal(await page.evaluate(()=>funCostumeState().mask),63);
   assert.deepEqual(errors,[]);
  }finally{await page.close()}
 }
 return results
}
