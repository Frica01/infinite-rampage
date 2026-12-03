import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {captureDesktopWebGL} from './desktop-webgl-evidence.mjs'
export async function lobbyFeedbackEvidence(browser,port,out,engine){
 const results=[]
 for(const [width,height] of [[320,568],[390,844],[844,390],[1280,720]]){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,reducedMotion:'no-preference',hasTouch:width<900}),errors=[];
  page.on('pageerror',e=>errors.push(e.message))
  try{
   await page.addInitScript(()=>localStorage.setItem('rampage-v01',JSON.stringify({coins:400,training:0,heroWardrobe:[{score:3,flags:2,outfit:1},{score:0,flags:0,outfit:0},{score:8,flags:7,outfit:2},{score:0,flags:0,outfit:0}]})))
   await page.goto('http://127.0.0.1:'+port+'/?view=0')
   await page.waitForFunction(e=>window.__battleRenderStats?.engine===e,engine,{timeout:60000})
   assert.equal(await page.locator('#menu footer').count(),0)
   assert(await page.locator('#lobbyBrand').isVisible())
   await page.waitForFunction(()=>{const i=document.getElementById('homeHeroPortrait');return i.complete&&i.naturalWidth>0})
   const savedBefore=await page.evaluate(()=>localStorage.getItem('rampage-v01'))
   const activate=async sel=>{const e=page.locator(sel);if(width<900)await e.tap();else await e.click()}
   await activate('#lobbyHeroShortcut')
   assert(await page.locator('#lobbyBrand').isHidden())
   assert.equal(await page.locator('#lobbySubTitle').textContent(),'英雄殿堂')
   assert(await page.locator('#lobbyBack').isVisible())
   await activate('#lobbyBack')
   assert(await page.locator('#lobbyPage-battle').isVisible())
   assert.equal(await page.evaluate(()=>localStorage.getItem('rampage-v01')),savedBefore)
   for(const tab of ['battle','hero','collection','settings']){
    await page.locator('#lobbyTab-'+tab).click()
    assert.equal(await page.locator('#lobbyTab-'+tab).getAttribute('aria-pressed'),'true')
    assert.equal(await page.locator('.lobbyPage:not([hidden])').count(),1)
    assert.equal(await page.locator('#lobbyBrand').isVisible(),tab==='battle');assert.equal(await page.locator('#lobbyBack').isVisible(),tab!=='battle')
    const fit=await page.evaluate(()=>{const m=$('menu'),c=$('lobbyContent'),n=document.querySelector('.lobbyNav'),r=n.getBoundingClientRect(),b=m.getBoundingClientRect();return {fit:b.x>=-1&&b.y>=-1&&b.right<=innerWidth+1&&b.bottom<=innerHeight+1&&r.bottom<=innerHeight+1&&r.y>=0&&r.height>0,scroll:c.scrollWidth<=c.clientWidth+2}})
    assert(fit.fit&&fit.scroll,JSON.stringify(fit))
    if(tab==='hero'){
     if(engine==='three-webgl2')await page.waitForFunction(()=>$('heroPreview').dataset.identityRole==='0'&&$('heroPreview').dataset.outfitTier==='1',null,{timeout:20000})
     assert.equal(await page.locator('#heroMasteryProgress').evaluate(e=>e.value),3)
     assert(await page.locator('#heroOutfit option').nth(2).isDisabled())
     const before=await page.evaluate(()=>localStorage.getItem('rampage-v01'))
     await activate('#heroHallTab-evolution');assert(await page.locator('#outfitEquipAction').isVisible());await page.locator('#outfitPreview2').click()
     const feedback=await page.locator('#outfitPreview2').evaluate(e=>{const a=e.getAnimations().find(a=>a.effect?.getTiming().duration===260);if(!a)return false;a.pause();a.currentTime=75;return true});assert(feedback,'missing click glow');assert(await page.locator('#outfitEquipAction').isDisabled(),'locked preview may not be equipped');
     await captureDesktopWebGL(page,resolve(out,'dopamine-i-glow-'+width+'x'+height+'.png'),engine,width);
     await page.locator('#outfitPreview2').evaluate(e=>e.getAnimations().forEach(a=>a.cancel()));
     if(engine==='three-webgl2')await page.waitForFunction(()=>$('heroPreview').dataset.outfitTier==='2')
     assert.equal(await page.evaluate(()=>wardrobeEntry(0).outfit),1)
     assert.equal(await page.evaluate(()=>localStorage.getItem('rampage-v01')),before)
     await page.locator('#outfitPreview1').click()
     await page.locator('#lobbyContent').evaluate(e=>e.scrollTop=0)
     await captureDesktopWebGL(page,resolve(out,'feedback-lobby-hero-'+width+'x'+height+'.png'),engine,width)
     await activate('#heroHallTab-training');await page.locator('#train').click()
     assert.equal(await page.locator('#lobbyCoins').textContent(),'300')
     assert.equal(await page.evaluate(()=>best.training),1)
     await captureDesktopWebGL(page,resolve(out,'feedback-lobby-training-'+width+'x'+height+'.png'),engine,width)
     await activate('#heroHallTab-heroes');await page.locator('#characters button').nth(2).click()
     assert.equal(await page.locator('#heroMasteryProgress').evaluate(e=>e.value),8)
     await activate('#heroHallTab-evolution');await page.locator('#outfitPreview0').click();assert(await page.locator('#outfitEquipAction').isEnabled());await activate('#outfitEquipAction');assert.equal(await page.evaluate(()=>wardrobeEntry(2).outfit),0);await page.locator('#heroOutfit').selectOption('1');assert.equal(await page.evaluate(()=>wardrobeEntry(2).outfit),1);await page.locator('#heroOutfit').selectOption('0')
     assert.equal(await page.evaluate(()=>wardrobeEntry(2).outfit),0)
     assert.equal(await page.evaluate(()=>wardrobeEntry(0).outfit),1)
    }else{
     if(tab==='settings'){await page.locator('#menu .quickGuide').first().locator('summary').click();assert(await page.locator('#controlGuide').isVisible());await page.locator('#qualitySetting').selectOption('low');await page.locator('#menu .volumePanel summary').click();assert(await page.locator('#audioMasterLobby').isVisible());await page.locator('#saveBackup summary').click();assert(await page.locator('#saveExport').isVisible())}
     await page.locator('#lobbyContent').evaluate(e=>e.scrollTop=0)
     await captureDesktopWebGL(page,resolve(out,'feedback-lobby-'+tab+'-'+width+'x'+height+'.png'),engine,width)
    }
   }
   await page.locator('#lobbyTab-battle').click()
   await page.locator('#endless').click()
   await page.waitForFunction(()=>phase==='play')
   assert.equal(await page.evaluate(()=>s.role),2)
   assert.equal(await page.evaluate(()=>s.outfitTier),0)
   await page.locator('#pause').click();assert(await page.locator('#overlay').isVisible())
   assert.equal(await page.locator('#resume').evaluate(e=>getComputedStyle(e).fontSize),'13px')
   await page.locator('#overlay').evaluate(async e=>{await Promise.all(e.getAnimations().filter(a=>a.effect?.getTiming().iterations!==Infinity).map(a=>a.finished.catch(()=>{})))})
   await page.screenshot({path:resolve(out,'dopamine-i-pause-'+width+'x'+height+'.png')})
   await page.locator('#home').click()
   await page.evaluate(()=>menu())
   assert(await page.locator('#lobbyPage-battle').isVisible())
   assert.deepEqual(errors,[])
   results.push({mode:'DOPAMINE I actual lobby / compact back / touch / click glow / pause',engine,width,height,errors})
  }finally{await page.close()}
 }
 return results
}
