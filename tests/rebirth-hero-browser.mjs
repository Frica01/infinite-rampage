import assert from 'node:assert/strict'
import {resolve} from 'node:path'
export async function rebirthHeroEvidence(browser,port,out,engine){
 const results=[]
 for(const [width,height] of [[390,844],[844,390],[1280,720]]){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,reducedMotion:'reduce'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message))
  try{
   await page.goto('http://127.0.0.1:'+port+'/?view=0')
   await page.waitForFunction(e=>window.__battleRenderStats?.engine===e,engine,{timeout:60000})
   for(let role=0;role<4;role++){
    await page.evaluate(()=>menu())
    await page.locator('#characters button').nth(role).click()
    if(engine==='three-webgl2')await page.waitForFunction(i=>document.getElementById('heroPreview').dataset.identityRole===String(i),role,{timeout:20000})
    const name=await page.locator('#heroClass').textContent();assert(name.includes(['数据行者','黑金特工','御剑行者','星核重装'][role]))
    await page.screenshot({path:resolve(out,'rebirth-hero-lobby-'+role+'-'+width+'x'+height+'.png')})
    const result=await page.evaluate(({role,engine})=>{
     selected=role;start('endless');s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.x=s.lane=0;s.t=3;s.weapon=[0,3,6,8][role];s.quality=3;s.weaponLevel=6;
     for(const [kind,lane,z] of [[2,-1,.35],[9,1,.42],[4,2,.55]])enemy(false,kind,lane,z)
     s.gates=[{z:.18,ids:[9,0,[...rareEvolutionGates.keys()][0],1],born:0,reveal:1}];s.weatherWarn=true;s.weatherLane=2;phase='pause';draw(0)
     const st=window.__battleRenderStats;return {role:s.role,engine:st.engine,identity:st.heroIdentity??null,weapon:st.heroEquipment??null,calls:st.calls??null,triangles:st.triangles??null}
    },{role,engine})
    assert.equal(result.role,role);assert.equal(result.engine,engine)
    if(engine==='three-webgl2'){assert.equal(result.identity.role,role);assert(result.identity.parts>=5);assert(Math.abs(result.weapon.yaw-Math.PI)<.08)}
    await page.screenshot({path:resolve(out,'rebirth-hero-battle-'+role+'-'+width+'x'+height+'.png')})
    results.push({width,height,mode:'REBIRTH IV hero identity',...result})
    // Seed only the collection eligibility, exercise real UI selection and run initialization.
    await page.evaluate(i=>{menu();best.heroWardrobe=wardrobeCollection();best.heroWardrobe[i]={score:8,flags:7,outfit:0};selected=i;showRole();document.getElementById('heroWardrobe').open=true},role)
    for(const tier of [1,2]){
      await page.locator('#heroOutfit').selectOption(String(tier))
      if(engine==='three-webgl2')await page.waitForFunction(i=>document.getElementById('heroPreview').dataset.outfitTier===String(i),tier,{timeout:20000})
      assert.equal(await page.evaluate(()=>wardrobeEntry(selected).outfit),tier)
      if(width===390)await page.screenshot({path:resolve(out,'rebirth-outfit-lobby-'+role+'-'+tier+'.png')})
      const state=await page.evaluate(()=>{start('endless');s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.t=3;phase='pause';draw(0);return {tier:s.outfitTier,identity:window.__battleRenderStats.heroIdentity??null}})
      assert.equal(state.tier,tier);if(engine==='three-webgl2')assert.equal(state.identity.tier,tier)
      if(width===390)await page.screenshot({path:resolve(out,'rebirth-outfit-battle-'+role+'-'+tier+'.png')})
      await page.evaluate(()=>menu())
    }
    await page.locator('#heroOutfit').selectOption('0')
    await page.evaluate(()=>{document.getElementById('heroWardrobe').open=false})
   }
   assert.deepEqual(errors,[])
  }finally{await page.close()}
 }
 return results
}
