import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {writeFile} from 'node:fs/promises'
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
    await page.locator('#lobbyTab-hero').click();await page.locator('#characters button').nth(role).click()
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
      await page.locator('#lobbyTab-hero').click();await page.locator('#heroHallTab-evolution').click();await page.evaluate(()=>{document.getElementById('heroWardrobe').open=true});await page.locator('#heroOutfit').selectOption(String(tier))
      if(engine==='three-webgl2')await page.waitForFunction(i=>document.getElementById('heroPreview').dataset.outfitTier===String(i),tier,{timeout:20000})
      assert.equal(await page.evaluate(()=>wardrobeEntry(selected).outfit),tier)
      if(width===390)await page.screenshot({path:resolve(out,'rebirth-outfit-lobby-'+role+'-'+tier+'.png')})
      const state=await page.evaluate(()=>{start('endless');s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.t=3;phase='pause';draw(0);return {tier:s.outfitTier,identity:window.__battleRenderStats.heroIdentity??null}})
      assert.equal(state.tier,tier);if(engine==='three-webgl2')assert.equal(state.identity.tier,tier)
      // Compare the ordinary repaint with a clean reference of the identical frozen state.
      // Alpha alone is not evidence of stale labels: legitimate overlay pixels are allowed.
      const painted=await page.evaluate(async({role,tier,engine})=>{
        const raf=()=>new Promise(resolve=>requestAnimationFrame(resolve))
        for(let i=0;i<3;i++){await raf();draw(0)}
        await raf()
        const st=window.__battleRenderStats;
        const empty=s.gates.length===0&&s.enemies.length===0;
        const anchors=engine==='three-webgl2'?renderer.auraAnchors(s):null;
        const heroVisible=engine!=='three-webgl2'||Boolean(anchors&&[anchors.foot,anchors.head,anchors.middle].every(p=>p.visible!==false&&Number.isFinite(p.x+p.y)&&p.x>=0&&p.x<=innerWidth&&p.y>=0&&p.y<=innerHeight));
        const result={engine:st.engine,role:s.role,tier:s.outfitTier,identity:st.heroIdentity??null,empty,heroVisible,actors:st.activeActors??null,frame:st.frame??null,gateLabels:foregroundGateCount,sceneVisible:document.getElementById('scene3d').style.visibility!=='hidden'};
        if(engine!=='three-webgl2')return result;
        const read=()=>ctx.getImageData(0,0,canvas.width,canvas.height).data;
        const diff=(a,b)=>{let changed=0,alpha=0;for(let i=0;i<a.length;i+=4){if(a[i+3])alpha++;if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2]||a[i+3]!==b[i+3])changed++}return {changed,alpha}};
        const ordinary=read(),ordinaryImage=canvas.toDataURL();
        // Dirty the old bitmap before exercising the actual round-reset path.
        const contaminate=()=>{ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.fillStyle='#ff00ff';ctx.fillRect(2,Math.floor(canvas.height*.35),32,16);ctx.restore()};
        contaminate();const beforeReset=read();
        const dimensions=[canvas.width,canvas.height];
        resetForeground();const afterReset=read(),resetAlpha=diff(afterReset,afterReset).alpha;
        const resetTransform=ctx.getTransform(),resetSize=canvas.width===dimensions[0]&&canvas.height===dimensions[1];
        draw(0);const reference=read(),referenceImage=canvas.toDataURL();
        // Negative control: insert a conspicuous artificial stale label in the prior frame,
        // then verify the normal renderer erases it, with no special clear in between.
        contaminate();
        const contaminated=read();draw(0);const repainted=read();
        return {...result,resetControl:diff(beforeReset,ordinary),resetAlpha,resetSize,resetTransform:resetTransform.a===D&&resetTransform.d===D&&resetTransform.b===0&&resetTransform.c===0&&resetTransform.e===0&&resetTransform.f===0,referenceAlpha:diff(reference,reference).alpha,ordinary:diff(ordinary,reference),control:diff(contaminated,reference),repainted:diff(repainted,reference),ordinaryImage,referenceImage}
      },{role,tier,engine})
      // Save the actual composited battle and forensic evidence BEFORE any assertion.
      const tag='rebirth-outfit-'+role+'-'+tier+'-'+width+'x'+height;
      if(width===390||engine==='three-webgl2')await page.screenshot({path:resolve(out,width===390?'rebirth-outfit-battle-'+role+'-'+tier+'.png':tag+'-battle.png')});
      const {ordinaryImage,referenceImage,...diagnostic}=painted;
      if(engine==='three-webgl2'){
        await writeFile(resolve(out,tag+'-diagnostic.json'),JSON.stringify(diagnostic,null,2));
        if(painted.ordinary.changed||painted.repainted.changed||painted.resetAlpha||painted.referenceAlpha||!painted.heroVisible){
          await writeFile(resolve(out,tag+'-ordinary-overlay.png'),Buffer.from(ordinaryImage.split(',')[1],'base64'));
          await writeFile(resolve(out,tag+'-reference-overlay.png'),Buffer.from(referenceImage.split(',')[1],'base64'));
        }
      }
      assert.equal(painted.engine,engine);assert.equal(painted.role,role);assert.equal(painted.tier,tier);assert(painted.empty);
      if(engine==='three-webgl2'){
        assert.equal(painted.identity?.role,role);assert.equal(painted.identity?.tier,tier);assert(painted.sceneVisible);assert(painted.heroVisible,JSON.stringify(diagnostic));assert.equal(painted.gateLabels,0);assert(painted.resetControl.changed>0,'reset control must dirty the bitmap');assert.equal(painted.resetAlpha,0,JSON.stringify(diagnostic));assert(painted.resetSize);assert(painted.resetTransform);assert.equal(painted.referenceAlpha,0,JSON.stringify(diagnostic));assert(painted.control.changed>0,'negative control must actually dirty the overlay');assert.equal(painted.ordinary.changed,0,JSON.stringify(diagnostic));assert.equal(painted.repainted.changed,0,JSON.stringify(diagnostic));
      }
      results.push({width,height,mode:'REBIRTH FINAL painted outfit evidence',...diagnostic})
      await page.evaluate(()=>menu())
    }
    await page.locator('#lobbyTab-hero').click();await page.locator('#heroHallTab-evolution').click();await page.evaluate(()=>{document.getElementById('heroWardrobe').open=true});await page.locator('#heroOutfit').selectOption('0')
    await page.evaluate(()=>{document.getElementById('heroWardrobe').open=false})
   }
   assert.deepEqual(errors,[])
  }finally{await page.close()}
 }
 return results
}
