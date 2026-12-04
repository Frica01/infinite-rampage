import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {captureDesktopWebGL} from './desktop-webgl-evidence.mjs'
export async function themeEvidence(browser,port,out,engine){
 const results=[];
 for(const [width,height] of [[390,844],[844,390]]){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,hasTouch:true,reducedMotion:'reduce'}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  try{
   await page.goto('http://127.0.0.1:'+port+'/?themeQA=1');await page.waitForFunction(e=>document.querySelector('#bootScreen')?.dataset.state==='ready'&&window.__battleRenderStats?.engine===e,engine,{timeout:65000});
   const snap=()=>page.evaluate(()=>({mode:s.mode,role:s.role,hp:s.maxHp,damage:s.damage,rate:s.rate,weapon:s.weapon,team:s.team,coins:s.coins,enemy:s.enemies.map(e=>[e.kind,e.boss,e.lane,e.z,e.hp,e.max,e.shield]),theme:window.__battleRenderStats.theme,hero:window.__battleRenderStats.themeHero,models:window.__battleRenderStats.themeEnemyCount,engine:window.__battleRenderStats.engine}));
   const stateOnly=({theme,hero,models,engine,...a})=>a;let baseline;
   for(const theme of ['classic','maoshan','classic']){
    await page.evaluate(()=>menu());await page.locator('#lobbyTab-settings').tap();
    const save=await page.evaluate(()=>localStorage.getItem('rampage-v01'));
    await page.locator('#themeSetting').selectOption(theme);
    assert.equal(await page.evaluate(()=>localStorage.getItem('rampage-v01')),save);
    await page.locator('#lobbyTab-battle').tap();await page.locator('#endless').tap();await page.waitForFunction(()=>phase==='play');
    await page.evaluate(()=>{s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.enemies=[];s.bullets=[];s.gates=[];s.hostile=[];s.t=3;s.x=s.lane=0;const old=Math.random;Math.random=()=>.91;try{for(const [i,k] of [0,2,3,7,9,8].entries())enemy(k===8,k,[-1,0,1,2][i%4],.30+i*.075);for(const e of s.enemies)e.bossArt=null}finally{Math.random=old}phase='pause';draw(0)});
    await page.waitForFunction(()=>window.__battleRenderStats?.themeEnemyCount!==undefined);
    const v=await snap();assert.equal(v.theme,theme);assert.equal(v.engine,engine);assert.equal(v.hero,theme==='maoshan');if(theme==='maoshan')assert(v.models>=5,'missing representative theme models '+JSON.stringify(v));else assert.equal(v.models,0);
    if(!baseline)baseline=stateOnly(v);else assert.deepEqual(stateOnly(v),baseline);
    // Changing the preference is not allowed to reskin the current run.
    await page.evaluate(()=>{const el=document.getElementById('themeSetting');el.value=el.value==='classic'?'maoshan':'classic';el.dispatchEvent(new Event('change'));draw(0)});
    assert.equal((await snap()).theme,theme);
    await captureDesktopWebGL(page,resolve(out,'theme-'+theme+'-'+width+'x'+height+'-'+results.length+'.png'),engine,width);
    results.push({mode:'THEME II controlled A/B/A fixture, natural entry',width,height,...v});
   }
   await page.evaluate(()=>{menu();const el=document.getElementById('themeSetting');el.value='maoshan';el.dispatchEvent(new Event('change'))});
   await page.reload();await page.waitForFunction(()=>document.querySelector('#bootScreen')?.dataset.state==='ready');assert.equal(await page.locator('#themeSetting').inputValue(),'maoshan');
   assert.deepEqual(errors,[]);
  }finally{await page.close()}
 }
 return results
}
