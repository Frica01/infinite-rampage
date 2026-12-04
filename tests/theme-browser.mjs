import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {captureDesktopWebGL} from './desktop-webgl-evidence.mjs'
import {renderBattle} from '../theme-lab/art.mjs'
import {themeDensityEvidence} from './theme-density-browser.mjs'
import {paintThemeThunder,themeModelKeys,themeEnemyKeys,themeSupportKeys,themeHeroKeys,themeSupportTypes,themeWeaponId,enemyThemeKey,supportThemeKey,themeTown,installThemeSelector,lockTheme} from '../theme-runtime.mjs'
import {themeWeaponShell} from '../theme-weapon.mjs'
import {enemyArt,PALETTE,WORLD_ART} from '../theme-lab/spec.mjs'
import {createThemeAsset} from '../theme-models.mjs'
import {Box3,Vector3,AnimationMixer} from 'three'
export async function themeEvidence(browser,port,out,engine){
 const results=[];
 if(engine==='Canvas'){
  await import('../theme-lab/test.mjs');
  // Palette-only luminance proxy: does not replace actual rendered grayscale review.
  const lum=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
  for(const id of Array.from({length:15},(_,i)=>i))assert((lum(enemyArt(id).cloth)+.05)/(lum(PALETTE.road)+.05)>=2.4,'theme cloth/road value contrast '+id);
  assert.equal(themeHeroKeys.length,4);assert.equal(themeEnemyKeys.length,15);assert.equal(themeSupportKeys.length,10);assert.equal(new Set(themeModelKeys).size,29);
  const selector={value:'',addEventListener(name,fn){this.change=fn}};installThemeSelector(selector);selector.value='maoshan';selector.change();const fixture={army:[2,1,1,1,1,1,1,1],world:0};lockTheme(fixture);assert.equal(new Set(themeSupportTypes(fixture)).size,8);for(let i=0;i<15;i++)assert.equal(enemyThemeKey(fixture,{kind:i}),'MaoshanEnemy'+i);for(let i=0;i<8;i++)assert.equal(supportThemeKey(fixture,i),'MaoshanSupport'+i);assert.equal(supportThemeKey(fixture,4,true),'MaoshanSupport8');assert.equal(supportThemeKey(fixture,5,true),'MaoshanSupport9');for(let i=0;i<4;i++){fixture.world=i;assert(themeTown(fixture))}assert.equal(WORLD_ART.length,4);for(let i=0;i<9;i++){assert.equal(themeWeaponId(fixture,i),i);const shell=themeWeaponShell(i,new Vector3(.3,.4,.8),new Vector3(0,0,0),1);assert(shell?.children.length>1);const bounds=new Box3().setFromObject(shell);assert(!bounds.isEmpty());assert(bounds.getSize(new Vector3()).toArray().every(Number.isFinite))}
  const trace=(state,local,reduce,low)=>{const calls=[];const ctx=new Proxy({}, {get:(o,k)=>(...a)=>{if(k==='ellipse')assert.equal(a.length,7,'native ellipse arity');if(k==='arc')assert(a.length>=5,'native arc arity');assert(a.every(v=>typeof v!=='number'||Number.isFinite(v)));calls.push([k,...a])},set:(o,k,v)=>{calls.push([k,v]);return true}});const stage=paintThemeThunder(ctx,state,{local,i:2},100,100,30,1,reduce,low,844);return {stage,calls}};
  for(const [local,stage] of [[-.50,'seal'],[-.12,'charge'],[.12,'strike'],[.80,'decay']]){const high=trace(fixture,local,false,false),low=trace(fixture,local,false,true);assert.equal(high.stage,stage);assert.deepEqual(high,trace(fixture,local,false,false));assert(low.calls.length<=high.calls.length);assert(high.calls.length<200);assert.equal(high.calls[0][0],'save');assert.equal(high.calls.at(-1)[0],'restore')}
  assert.deepEqual(trace(fixture,-.50,true,false),trace(fixture,.12,true,false));assert.equal(trace({},.12,false,false).stage,null);assert.equal(trace({},.12,false,false).calls.length,0);
  for(const key of themeModelKeys){
   const asset=createThemeAsset(key),bounds=new Box3().setFromObject(asset.frame),size=bounds.getSize(new Vector3());
   assert(Math.abs(size.y-1)<1e-5&&Math.abs(bounds.min.y)<1e-5&&Number.isFinite(asset.footprint)&&asset.footprint>0,key+' normalization');
   if(key.startsWith('MaoshanHero')||key.startsWith('MaoshanSupport'))assert(asset.frame.getObjectByName('Middle1L')&&asset.frame.getObjectByName('Middle1R'),key+' weapon anchors');
   const mixer=new AnimationMixer(asset.frame),clip=asset.animations.find(a=>a.name==='Walk');mixer.clipAction(clip).play();mixer.update(.25);assert(Math.abs(asset.frame.getObjectByName('ThemeLegL').rotation.x)>.05,key+' movement binding');mixer.stopAllAction();mixer.uncacheRoot(asset.frame);
   asset.frame.traverse(n=>{if(n.isMesh)n.geometry.dispose()});asset.frame.traverse(n=>{if(n.isMesh)n.material.dispose()});
  }
  // Real browser captures of the independent I-stage vectors; never game evidence.
  const sample=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});
  try{for(const count of [24,80,180])for(const gray of [false,true]){
   await sample.setContent('<html><body style="margin:0">'+renderBattle({width:390,height:844,count,gray})+'</body></html>');
   const svg=sample.locator('svg');assert(await svg.isVisible());assert((await svg.boundingBox()).height>800);
   await sample.screenshot({path:resolve(out,'theme-I-lab-'+count+(gray?'-gray':'')+'.png')});
  }}finally{await sample.close()}
 }
 for(const [width,height] of [[390,844],[844,390]]){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,hasTouch:true,reducedMotion:'reduce'}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  try{
   await page.goto('http://127.0.0.1:'+port+'/?themeQA=1');await page.waitForFunction(e=>document.querySelector('#bootScreen')?.dataset.state==='ready'&&window.__battleRenderStats?.engine===e,engine,{timeout:65000});
   const snap=()=>page.evaluate(()=>({mode:s.mode,role:s.role,hp:s.maxHp,damage:s.damage,rate:s.rate,weapon:s.weapon,team:s.team,coins:s.coins,enemy:s.enemies.map(e=>[e.kind,e.boss,e.lane,e.z,e.hp,e.max,e.shield]),theme:window.__battleRenderStats.theme,hero:window.__battleRenderStats.themeHero,models:window.__battleRenderStats.themeEnemyCount,town:window.__battleRenderStats.themeTown,weaponArt:window.__battleRenderStats.themeWeapon,supportArt:window.__battleRenderStats.themeSupportCount,engine:window.__battleRenderStats.engine}));
   const stateOnly=({theme,hero,models,town,weaponArt,supportArt,engine,...a})=>a;let baseline,strikeBaseline;
   for(const theme of ['classic','maoshan','classic']){
    await page.evaluate(()=>menu());await page.locator('#lobbyTab-settings').tap();
    const save=await page.evaluate(()=>localStorage.getItem('rampage-v01'));
    await page.locator('#themeSetting').selectOption(theme);
    assert.equal(await page.evaluate(()=>localStorage.getItem('rampage-v01')),save);
    await page.locator('#lobbyTab-battle').tap();await page.locator('#endless').tap();await page.waitForFunction(()=>phase==='play');
    await page.evaluate(()=>{s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.enemies=[];s.bullets=[];s.gates=[];s.hostile=[];s.t=3;s.x=s.lane=0;const old=Math.random;Math.random=()=>.91;try{for(const [i,k] of [0,2,3,7,9,8,6,10].entries())enemy(k===8,k,[-1,0,1,2][i%4],.25+i*.062);for(const e of s.enemies)e.bossArt=null}finally{Math.random=old}s.world=0;s.army[1]=1;s.team=2;s.support=[{type:1,count:1,until:999}];phase='pause';draw(0)});
    await page.waitForFunction(()=>window.__battleRenderStats?.themeEnemyCount!==undefined);
    const v=await snap();assert.equal(v.theme,theme);assert.equal(v.engine,engine);assert.equal(v.hero,theme==='maoshan');if(theme==='maoshan'){assert(v.models>=7,'missing representative theme models '+JSON.stringify(v));assert.equal(v.town,true);assert.equal(v.weaponArt,0);assert(v.supportArt>=1,'missing theme support '+JSON.stringify(v));}else{assert.equal(v.models,0);assert.equal(v.town,false);assert.equal(v.weaponArt,null);assert.equal(v.supportArt,0);}
    if(!baseline)baseline=stateOnly(v);else assert.deepEqual(stateOnly(v),baseline);
    // Changing the preference is not allowed to reskin the current run.
    await page.evaluate(()=>{const el=document.getElementById('themeSetting');el.value=el.value==='classic'?'maoshan':'classic';el.dispatchEvent(new Event('change'));draw(0)});
    assert.equal((await snap()).theme,theme);
    await captureDesktopWebGL(page,resolve(out,'theme-'+theme+'-'+width+'x'+height+'-'+results.length+'.png'),engine,width);
    results.push({mode:'THEME III controlled A/B/A fixture, natural entry',width,height,...v});
    if(theme==='maoshan'){await page.evaluate(()=>{s.weapon=2;draw(0)});assert.equal((await snap()).weaponArt,2);await captureDesktopWebGL(page,resolve(out,'theme-III-bell-'+width+'x'+height+'.png'),engine,width);
      await page.evaluate(()=>{s.enemies=[];const old=Math.random;Math.random=()=>.91;try{for(const [i,k] of [1,4,5,11,12,13,14].entries())enemy(false,k,[-1,0,1,2][i%4],.22+i*.067)}finally{Math.random=old}s.army=[2,1,1,1,1,1,1,1];s.team=9;s.support=[];s.world=1;draw(0)});
      await page.waitForFunction(()=>{draw(0);return window.__battleRenderStats?.themeEnemyCount>=6&&window.__battleRenderStats?.themeSupportCount>=8});
      const expanded=await snap();assert(expanded.town);results.push({mode:'THEME III expanded enemy and eight support fixture',width,height,...expanded});await captureDesktopWebGL(page,resolve(out,'theme-III-expanded-'+width+'x'+height+'.png'),engine,width);
      for(let i=0;i<9;i++){await page.evaluate(i=>{s.weapon=i;s.world=i%4;draw(0)},i);await page.waitForFunction(i=>{draw(0);return window.__battleRenderStats?.themeWeapon===i&&window.__battleRenderStats?.themeTown===true},i);await captureDesktopWebGL(page,resolve(out,'theme-III-weapon-'+i+'-'+width+'x'+height+'.png'),engine,width)}
    }
    // Real launchAirstrike, synchronous freeze; never fabricate an FX event.
    const strike=await page.evaluate(()=>{
     s.enemies=[];s.defeated=[];s.bullets=[];s.gates=[];s.hostile=[];s.world=0;s.airstrikeEnergy=100;s.airstrikeUses=0;s.crit=0;
     const old=Math.random;Math.random=()=>.91;try{
      for(const [k,l,z] of [[0,-1,.42],[4,0,.45],[5,1,.51],[2,2,.55]]){enemy(false,k,l,z);const e=s.enemies.at(-1);e.elite=false;e.shield=0;e.hp=e.max=1000;e.armorBroken=true}
      phase='play';const launched=launchAirstrike();phase='pause';draw(0);return {launched,uses:s.airstrikeUses,kills:s.airstrikeFX.kills,energy:s.airstrikeEnergy,marks:s.airstrikeFX.marks,survivors:s.enemies.filter(e=>!e.dead).map(e=>[e.kind,e.hp]),duration:airstrikeDuration}
     }finally{Math.random=old;phase='pause'}
    });
    assert(strike.launched);assert.equal(strike.uses,1);assert.equal(strike.kills,2);assert.equal(strike.energy,0);assert.equal(strike.duration,2.30);assert.equal(strike.marks.length,4);assert.deepEqual(strike.survivors,[[5,700],[2,850]]);
    if(!strikeBaseline)strikeBaseline=strike;else assert.deepEqual(strike,strikeBaseline);
    if(theme==='maoshan'){
     const paint=async age=>page.evaluate(age=>{s.airstrikeFX.at=s.t-age;draw(0);return {engine:window.__battleRenderStats.engine,marks:s.airstrikeFX.visualMarks.map(m=>({...m}))}},age);
     await page.emulateMedia({reducedMotion:'no-preference'});const frames=[];
     for(const [name,age,stage] of [['seal',.10,'seal'],['charge',.46,'charge'],['strike',.82,'strike'],['decay',1.50,'decay']]){
      const frame=await paint(age);assert.equal(frame.engine,engine);assert.equal(frame.marks.length,4);assert(frame.marks.every(m=>m.stage===stage&&Number.isFinite(m.x)&&Number.isFinite(m.y)),name+' '+JSON.stringify(frame));
      await captureDesktopWebGL(page,resolve(out,'theme-IV-thunder-'+name+'-'+width+'x'+height+'.png'),engine,width);frames.push({name,age,...frame})
     }
     await page.emulateMedia({reducedMotion:'reduce'});const reduced=await paint(.82);assert(reduced.marks.length===4&&reduced.marks.every(m=>m.stage==='static'));await captureDesktopWebGL(page,resolve(out,'theme-IV-thunder-reduced-'+width+'x'+height+'.png'),engine,width);
     const single=await page.evaluate(()=>{s.enemies=[];s.airstrikeEnergy=100;enemy(false,2,2,.55);const e=s.enemies.at(-1);e.hp=e.max=1e8;e.armorBroken=true;phase='play';const launched=launchAirstrike();phase='pause';s.airstrikeFX.at=s.t-.82;draw(0);return {launched,marks:s.airstrikeFX.marks,visual:s.airstrikeFX.visualMarks}});
     assert(single.launched&&single.marks.length===1&&single.visual.length===1&&single.marks[0].lane===2&&single.visual[0].lane===2,'single target '+JSON.stringify(single));
     results.push({mode:'THEME IV actual skill event and A/B/A equivalence',width,height,engine,strike,frames,reduced,single});
    }
   }
   await page.evaluate(()=>{menu();const el=document.getElementById('themeSetting');el.value='maoshan';el.dispatchEvent(new Event('change'))});
   await page.reload();await page.waitForFunction(()=>document.querySelector('#bootScreen')?.dataset.state==='ready');assert.equal(await page.locator('#themeSetting').inputValue(),'maoshan');
   assert.deepEqual(errors,[]);
  }finally{await page.close()}
 }
 results.push(...await themeDensityEvidence(browser,port,out,engine));
 return results
}
