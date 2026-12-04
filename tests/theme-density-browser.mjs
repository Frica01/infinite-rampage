import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {writeFile} from 'node:fs/promises'
import {captureDesktopWebGL} from './desktop-webgl-evidence.mjs'
// Real renderer, deterministic frozen density. Render-only timing, not natural gameplay FPS.
const quantile=(xs,p)=>xs.slice().sort((a,b)=>a-b)[Math.max(0,Math.ceil(xs.length*p)-1)];
export async function themeDensityEvidence(browser,port,out,engine){
 const results=[];
 for(const [width,height] of [[320,568],[390,844],[844,390],[1280,720]]){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,hasTouch:width<900,reducedMotion:'no-preference'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  try{
   await page.goto('http://127.0.0.1:'+port+'/?themeQA=1');
   await page.waitForFunction(e=>document.querySelector('#bootScreen')?.dataset.state==='ready'&&window.__battleRenderStats?.engine===e,engine,{timeout:65000});
   // Exercise actual production layout with colliding optional and required annotations.
   const layout=await page.evaluate(()=>{const item=(order,priority,depth,left,required=false)=>({order,priority,depth,left,right:left+20,top:0,bottom:16,required});const items=[item(0,1,.3,0),item(1,4,.6,0),item(2,3,.2,60),item(3,1,.1,60,true),item(4,1,.2,100)];return layoutThemeEnemyLabels(items)});
   assert.equal(layout.requiredDrawn,1);assert.equal(layout.suppressed,2);assert.deepEqual(layout.labels.map(x=>x.order),[1,4,3]);
   const backend=await page.evaluate(()=>{const st=window.__battleRenderStats;if(st.engine==='Canvas')return {renderer:'Canvas 2D',class:'canvas-no-gpu-timer'};const gl=document.getElementById('scene3d').getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info'),renderer=String(gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER));return {renderer,class:/swiftshader|llvmpipe|software|softpipe/i.test(renderer)?'software-webgl':'webgl-backend-unverified'}});
   const sample=async()=>{const data=await page.evaluate(async()=>{
    const snapshot=()=>JSON.stringify({t:s.t,hp:s.hp,army:s.army,weapon:s.weapon,energy:s.airstrikeEnergy,coins:s.coins,enemies:s.enemies.map(e=>[e.kind,e.lane,e.z,e.hp,e.shield,e.dead])});
    const before=snapshot(),drawMs=[],intervalMs=[];let previous=null;
    for(let i=0;i<10;i++){const stamp=await new Promise(r=>requestAnimationFrame(r));const t=performance.now();draw(0);if(i>=2){drawMs.push(performance.now()-t);intervalMs.push(stamp-previous)}previous=stamp}
    const st=window.__battleRenderStats,anchors=st.engine==='Canvas'?legacyAuraAnchors(s):renderer.auraAnchors(s);
    const labels=crowdHealthTargets(s,st.quality??graphics.preset),healthCandidates=labels?labels.size:s.enemies.length,cues=enemyCueTargets(s.enemies).length;
    const stats=Object.fromEntries(['engine','quality','theme','themeEnemyCount','themeSupportCount','themeWeapon','calls','triangles','farInstanced','activeActors','pooledActors','geometries','textures','gpuMs','gpuSamples','gpuTimerSupported','bufferWidth','bufferHeight','themeLabelStats'].map(k=>[k,st[k]??null]));
    return {drawMs,intervalMs,stats,anchors,healthCandidates,cues,unchanged:before===snapshot(),live:s.enemies.filter(e=>!e.dead).length}
   });assert.equal(data.stats.engine,engine);assert(data.unchanged,'draw changed frozen combat state');assert(data.drawMs.length===8&&data.intervalMs.length===8&&[...data.drawMs,...data.intervalMs].every(x=>Number.isFinite(x)&&x>=0));return {...data,drawP50:quantile(data.drawMs,.5),drawP95:quantile(data.drawMs,.95),rafP50:quantile(data.intervalMs,.5),rafP95:quantile(data.intervalMs,.95)}};
   const gray=async(png,path)=>{const base64=await page.evaluate(async data=>{const img=new Image();img.src='data:image/png;base64,'+data;await img.decode();const c=document.createElement('canvas');c.width=img.width;c.height=img.height;const ctx=c.getContext('2d');ctx.filter='grayscale(1)';ctx.drawImage(img,0,0);return c.toDataURL('image/png').split(',')[1]},png.toString('base64'));await writeFile(path,Buffer.from(base64,'base64'))};
   for(const [count,weapon] of [[24,0],[80,2],[180,8]]){
    const tag=engine+'-'+width+'x'+height+'-'+count;
    const setup=await page.evaluate(({count,weapon})=>{
     menu();const selector=document.getElementById('themeSetting');selector.value='maoshan';selector.dispatchEvent(new Event('change'));graphics.preset='medium';applyGraphics();
     start('endless');phase='pause';s.t=6;s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.enemies=[];s.defeated=[];s.bullets=[];s.hostile=[];s.gates=[];s.loot=[];s.x=s.lane=0;s.world=0;s.weapon=weapon;s.army=[2,1,1,1,1,1,1,1];s.team=9;s.support=[];s.airstrikeEnergy=100;
     const old=Math.random;Math.random=()=>.91;try{for(let i=0;i<count;i++){const row=Math.floor(i/4),z=.18+1.38*row/Math.max(1,Math.ceil(count/4)-1);enemy(false,i%15,battleLanes[i%4],z,false,false,false,false,true)}}finally{Math.random=old}
     draw(0);return {count:s.enemies.length,cap:MAX_ENEMIES,types:[...new Set(s.enemies.map(e=>e.kind))],lanes:[...new Set(s.enemies.map(e=>e.lane))]}
    },{count,weapon});
    assert.equal(setup.count,count);assert.equal(setup.cap,180);assert.equal(setup.lanes.length,4);assert.equal(setup.types.length,15);
    const medium=await sample();assert.equal(medium.live,count);assert.equal(medium.stats.theme,'maoshan');assert(medium.stats.themeEnemyCount>0);assert(medium.stats.themeSupportCount>=8);assert.equal(medium.stats.themeWeapon,weapon);if(engine==='three-webgl2'){const l=medium.stats.themeLabelStats;assert(l&&l.required===l.requiredDrawn&&l.optional===l.optionalDrawn+l.suppressed&&l.offered===l.optional+l.required,'theme label coverage '+JSON.stringify(l))}
    const png=await captureDesktopWebGL(page,resolve(out,'theme-V-density-'+tag+'.png'),engine,width);
    await gray(png,resolve(out,'theme-V-density-'+tag+'-gray.png'));
    let low=null;if(count===180){await page.evaluate(()=>{graphics.preset='low';applyGraphics();draw(0)});low=await sample();assert.equal(low.live,count);await page.screenshot({path:resolve(out,'theme-V-density-'+tag+'-low.png')});await page.evaluate(()=>{graphics.preset='medium';applyGraphics();draw(0)})}
    const strike=await page.evaluate(()=>{const targets=s.enemies.map(e=>({lane:e.lane,z:e.z}));phase='play';const launched=launchAirstrike();phase='pause';s.airstrikeFX.at=s.t-.82;draw(0);return {launched,marks:s.airstrikeFX.marks,visible:s.airstrikeFX.visualMarks,kills:s.airstrikeFX.kills,survivors:s.enemies.filter(e=>!e.dead).length,real:s.airstrikeFX.marks.every(m=>targets.some(e=>e.lane===m.lane&&e.z===m.z))}});
    assert(strike.launched&&strike.real&&strike.marks.length<=12&&strike.marks.length>0);assert(strike.visible.length>0&&strike.visible.every(m=>['seal','charge','strike','decay'].includes(m.stage)&&strike.marks.some(p=>p.lane===m.lane&&p.z===m.z)));assert.equal(strike.kills+strike.survivors,count);
    const overlay=await sample();const thunder=await captureDesktopWebGL(page,resolve(out,'theme-V-thunder-'+tag+'.png'),engine,width);await gray(thunder,resolve(out,'theme-V-thunder-'+tag+'-gray.png'));
    const report={mode:'THEME V frozen real renderer density, not natural wave or hardware GPU benchmark',engine,width,height,count,weapon,backend,setup,medium,low,strike,overlay};results.push(report);await writeFile(resolve(out,'theme-V-density-'+tag+'.json'),JSON.stringify(report,null,2));
   }
   assert.deepEqual(errors,[]);
  }finally{await page.close()}
 }
 return results
}
