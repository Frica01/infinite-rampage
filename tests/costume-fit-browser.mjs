import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {writeFile} from 'node:fs/promises'
export async function costumeFitEvidence(browser,port,out,engine){
 const results=[];
 for(const [width,height] of [[390,844],[844,390]]){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,hasTouch:true,reducedMotion:'reduce'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  try{
   await page.addInitScript(()=>localStorage.setItem('rampage-v01',JSON.stringify({coins:1000,wins:3,kills:200,funCostumes:{mask:63,equipped:0}})));
   await page.goto('http://127.0.0.1:'+port+'/?view=0');await page.waitForFunction(e=>window.__battleRenderStats?.engine===e,engine,{timeout:60000});
   const rows=[],lobby=[],quality=width===844?'low':'medium';
   await page.evaluate(q=>{graphics.preset=q;applyGraphics()},quality);
   const shot=async name=>{await page.evaluate(async()=>{await new Promise(r=>requestAnimationFrame(r));draw(0)});await page.screenshot({path:resolve(out,'experience-fit-'+name+'-'+width+'x'+height+'.png')})};
   for(let role=0;role<4;role++){
    await page.evaluate(()=>menu());await page.locator('#lobbyTab-hero').tap();await page.locator('#characters button').nth(role).tap();
    for(let id=1;id<=6;id++){
     await page.evaluate(()=>menu());await page.locator('#lobbyTab-hero').tap();
     await page.locator('#heroHallTab-costumes').tap();await page.locator('#funCostumeSelect').selectOption(String(id));
     const prefix=role+'-'+id;
     if(engine==='three-webgl2'){
      const canvas=page.locator('#heroPreview');
      await page.waitForFunction(({role,id})=>{const c=document.getElementById('heroPreview');return c.dataset.identityRole===String(role)&&c.dataset.funCostume===String(id)&&!!c.dataset.costumeFit},{role,id},{timeout:30000});
      await canvas.scrollIntoViewIfNeeded();await canvas.screenshot({path:resolve(out,'experience-fit-lobby-'+prefix+'-front-'+width+'x'+height+'.png')});
      const first=Number(await canvas.getAttribute('data-preview-angle')),box=await canvas.boundingBox();
      assert(box&&box.width>20&&box.height>20);
      await page.mouse.move(box.x+box.width*.25,box.y+box.height*.5);await page.mouse.down();await page.mouse.move(box.x+box.width*.75,box.y+box.height*.5,{steps:5});await page.mouse.up();
      await page.waitForFunction(a=>Math.abs(Number(document.getElementById('heroPreview').dataset.previewAngle)-a)>.18,first,{timeout:10000});
      await canvas.screenshot({path:resolve(out,'experience-fit-lobby-'+prefix+'-turn-'+width+'x'+height+'.png')});
      const fit=JSON.parse(await canvas.getAttribute('data-costume-fit'));assert(fit.parts>=8&&fit.originalHidden>=1&&fit.heldVisible===0&&fit.headBound,JSON.stringify(fit));lobby.push({role,id,fit,rotation:true});
     }else{
      const portrait=page.locator('#funCostumePortrait');await portrait.scrollIntoViewIfNeeded();await page.waitForFunction(()=>{const p=document.getElementById('funCostumePortrait');return p.complete&&p.naturalWidth>0});
      await portrait.screenshot({path:resolve(out,'experience-fit-lobby-'+prefix+'-static-'+width+'x'+height+'.png')});lobby.push({role,id,rotation:false});
     }
     // Use normal owned/equip path; no coin or save mutations beyond ordinary outfit choice.
     if(await page.locator('#funCostumeAction').isEnabled())await page.locator('#funCostumeAction').tap();
     assert.equal(await page.evaluate(()=>funCostumeState().equipped),id);
     await page.evaluate(()=>{start('endless');s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.t=3;s.x=s.lane=0;phase='pause';draw(0)});
     const weapons=width===390?[0,1,2,3,4,5,6,7,8]:[(role*6+id-1)%9];
     for(const w of weapons){
      const frames=await page.evaluate(({w,engine,role,id})=>{
       const sample=tag=>{const st=window.__battleRenderStats;return {tag,engine:st.engine,role:s.role,id:st.funCostume,fit:st.costumeFit,weapon:st.heroEquipment??null,velocity:s.laneVelocity,bullets:s.bullets.filter(b=>b.unit===0).length,calls:st.calls??null,triangles:st.triangles??null}};
       s.bullets=[];s.timers.fill(999);s.x=s.lane=0;s.laneVelocity=0;s.weapon=w;s.quality=4;s.weaponLevel=9;draw(0);
       const idle=sample('idle');s.lane=1;update(.06);draw(.06);const move=sample('move');
       s.timers[0]=0;update(.016);draw(.016);return [idle,move,sample('fire')]
      },{w,engine,role,id});
      for(const f of frames){
       assert.equal(f.engine,engine);assert.equal(f.role,role);assert.equal(f.id,id);assert(f.fit?.parts>=8,JSON.stringify(f));
       if(engine==='three-webgl2'){assert(f.fit.headBound&&f.fit.originalHidden>=1&&f.fit.heldVisible===0&&f.fit.sideOverlap===0,JSON.stringify(f));assert(f.weapon?.index===w&&f.weapon.quality===4&&f.weapon.rank===3&&f.weapon.extent<=.681,JSON.stringify(f.weapon))}
       else assert.equal(f.fit.originalAccents,false);
      }
      assert(frames[2].bullets>0,'no actual hero projectile');rows.push({role,id,w,frames});
      if(width===844||w===(role*6+id-1)%9||frames.some(f=>(f.fit?.coreOverlap??0)>0))await shot(prefix+'-w'+w+'-fire');
     }
     await page.evaluate(()=>{menu()});
    }
   }
   assert.equal(rows.length,width===390?216:24);assert.equal(lobby.length,24);assert.equal(await page.evaluate(()=>funCostumeState().mask),63);assert.equal(await page.evaluate(()=>best.coins),1000);
   assert.deepEqual(errors,[]);const report={mode:'PLAYER EXPERIENCE IV costume fit',engine,width,height,quality,rows,lobby,coreOverlapFrames:rows.flatMap(r=>r.frames).filter(f=>(f.fit?.coreOverlap??0)>0).length};
   await writeFile(resolve(out,'experience-fit-'+width+'x'+height+'.json'),JSON.stringify(report,null,2));results.push({mode:report.mode,engine,width,height,quality,combinations:rows.length,poses:rows.length*3,coreOverlapFrames:report.coreOverlapFrames})
  }finally{await page.close()}
 }
 return results
}
