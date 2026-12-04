// Production build acceptance; requires local Chrome with real WebGL2.
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {createReadStream} from 'node:fs'
import {mkdir,stat,writeFile} from 'node:fs/promises'
import {resolve,sep,extname} from 'node:path'
import {chromium} from 'playwright-core'
import {rebirthColorEvidence} from './rebirth-color-browser.mjs'
import {rebirthAuraEvidence} from './rebirth-aura-browser.mjs'
import {rebirthHeroEvidence} from './rebirth-hero-browser.mjs'
import {lobbyFeedbackEvidence} from './lobby-feedback-browser.mjs'
import {locomotionFeedbackEvidence} from './locomotion-feedback-browser.mjs'
import {ecologyFeedbackEvidence} from './ecology-feedback-browser.mjs'
import {dopamineSurgeEvidence} from './dopamine-surge-browser.mjs'
import {dopamineAirstrikeEvidence} from './dopamine-airstrike-browser.mjs'
import {sensoryBattleEvidence} from './sensory-battle-browser.mjs'
import {weaponExperienceEvidence} from './weapon-experience-browser.mjs'
import {dopamineStreetEvidence} from './dopamine-street-browser.mjs'
import {dopamineCostumeEvidence} from './dopamine-costume-browser.mjs'
import {costumeFitEvidence} from './costume-fit-browser.mjs'
import {heroHallEvidence} from './hero-hall-browser.mjs'
import {themeEvidence} from './theme-browser.mjs'
const root=resolve('dist'),out=resolve('tests/v251-webgl-evidence')
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary'}
await mkdir(out,{recursive:true})
const server=createServer(async(req,res)=>{
 const path=resolve(root,'.'+new URL(req.url,'http://localhost').pathname.replace(/^\/$/,'/index.html'))
 if(!path.startsWith(root+sep)){res.writeHead(403).end();return}
 try{if(!(await stat(path)).isFile())throw Error('not file');res.writeHead(200,{'content-type':mime[extname(path)]||'application/octet-stream'});createReadStream(path).pipe(res)}catch{res.writeHead(404).end()}
})
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser
const results=[]
async function foregroundEvidence(page,tag){
 const regions=await page.evaluate(()=>{
   draw(0);const row=s.gates[0],P=renderer.project;
   const rects=battleLanes.map(l=>{const p=P(l,row.z,1.9),q=P(l,row.z,.1);const x=Math.max(0,Math.floor(p.x-6)),y=Math.max(0,Math.floor(Math.min(p.y,q.y)));return {x,y,w:Math.min(innerWidth-x,12),h:Math.min(innerHeight-y,Math.max(1,Math.floor(Math.abs(p.y-q.y))))}});
   window.__gateEvidenceRow=s.gates;window.__gateEvidenceStyle=['scene3d','hud','overlay'].map(id=>{const e=document.getElementById(id),v=e.style.visibility;e.style.visibility='hidden';return [id,v]});
   return {rects,drawn:foregroundGateCount,contextLost:ctx.isContextLost?.()??false};
 });
 let before,after;
 try{
   before=await page.screenshot({scale:'css',path:resolve(out,tag+'-foreground-with.png')});
   await page.evaluate(()=>{s.gates=[];draw(0)});
   after=await page.screenshot({scale:'css',path:resolve(out,tag+'-foreground-without.png')});
 }finally{
   await page.evaluate(()=>{s.gates=window.__gateEvidenceRow;for(const [id,value] of window.__gateEvidenceStyle)document.getElementById(id).style.visibility=value;delete window.__gateEvidenceRow;delete window.__gateEvidenceStyle;draw(0)});
 }
 const changed=await page.evaluate(async({before,after,rects})=>{
   const decode=async base64=>{const img=new Image();img.src='data:image/png;base64,'+base64;await img.decode();const c=document.createElement('canvas');c.width=img.width;c.height=img.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0);return x};
   const a=await decode(before),b=await decode(after);
   return rects.map(r=>{if(r.w<=0||r.h<=0)return 0;const x=a.getImageData(r.x,r.y,r.w,r.h).data,y=b.getImageData(r.x,r.y,r.w,r.h).data;let n=0;for(let i=0;i<x.length;i+=4)if(Math.abs(x[i]-y[i])+Math.abs(x[i+1]-y[i+1])+Math.abs(x[i+2]-y[i+2])>35)n++;return n/(x.length/4)});
 },{before:before.toString('base64'),after:after.toString('base64'),rects:regions.rects});
 return {...regions,changed};
}
try{
 browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'}),args:process.env.ALLOW_SOFTWARE_WEBGL==='1'?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:[]})
 for(const [width,height] of [[390,844],[1280,720]]){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:width===390?2:1}),errors=[]
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.goto('http://127.0.0.1:'+server.address().port)
  await page.waitForFunction(()=>window.__battleRenderStats?.engine==='three-webgl2',undefined,{timeout:60000})
  await page.waitForFunction(()=>document.querySelector('#bootScreen')?.dataset.state==='ready'&&!document.querySelector('#menu').inert&&!document.querySelector('#endless').disabled&&!document.querySelector('#campaign').disabled,undefined,{timeout:65000})
  assert.equal(await page.locator('#bootProgress').evaluate(e=>e.value),100)
  await page.screenshot({path:resolve(out,'boot-webgl-ready-'+width+'.png')})
  const gpu=await page.evaluate(()=>{const gl=document.getElementById('scene3d').getContext('webgl2'),e=gl.getExtension('WEBGL_debug_renderer_info');return e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):null})
  assert(gpu,'Unable to identify GPU');if(process.env.ALLOW_SOFTWARE_WEBGL!=='1')assert(!/swiftshader|llvmpipe|software/i.test(gpu),'Hardware WebGL required: '+gpu)
  if(width===390){
   await page.locator('#lobbyTab-settings').click();await page.locator('#qualitySetting').selectOption('high');
   await page.waitForFunction(()=>window.__battleRenderStats?.scale>=1.8&&!window.__battleRenderStats?.bloom,undefined,{timeout:20000});
   const sharp=await page.evaluate(()=>({stats:window.__battleRenderStats,w:document.getElementById('scene3d').width,h:document.getElementById('scene3d').height}));
   assert(sharp.w>=width*1.8&&sharp.h>=height*1.8&&sharp.w*sharp.h<=4147200);
   await page.screenshot({path:resolve(out,'390-high-dpi-lobby.png')});
   await page.locator('#qualitySetting').selectOption('medium');
  }
  for(let role=0;role<4;role++){
   await page.evaluate(role=>{selected=role;document.getElementById('world').value=String(role);start('endless');s.heroEpic=true;s.heroEpicAt=s.t;s.spawn=s.gate=s.lootTimer=s.nestTimer=999;for(let i=0;i<12;i++)enemy(false,i%11,i%3-1,.42+(i%4)*.17)},role)
   await page.waitForFunction(()=>s.t>1&&window.__battleRenderStats?.animated>0,undefined,{timeout:20000});await page.evaluate(()=>{s.hp=s.maxHp*.25;s.lane=s.x=-1});await page.waitForFunction(()=>{const e=document.getElementById('heroHealth'),r=e.getBoundingClientRect();return !e.hidden&&e.getAttribute('aria-valuenow')==='25'&&r.x>=0&&r.x+r.width<=innerWidth&&r.y>=0&&r.y+r.height<=innerHeight},undefined,{timeout:10000});await page.screenshot({path:resolve(out,`${width}-role${role}.png`)});const stats=await page.evaluate(()=>window.__battleRenderStats);assert.equal(stats.engine,'three-webgl2');assert(stats.worldAccents>0&&stats.calls>0&&stats.glbFailed===0);assert(stats.scale>=(width===390?1.275:.85)-1e-6&&stats.bufferWidth*stats.bufferHeight<=3110400)
  }
  // Actual production GLB mounts and five quality silhouettes, controlled visual states.
  await page.evaluate(()=>{start('endless');s.spawn=s.gate=s.nestTimer=s.lootTimer=999;s.timers.fill(999);s.enemies=[];s.t=2;s.lane=s.x=0;phase='pause';draw(0)});
  const weapons=[];for(let index=0;index<9;index++){
   const data=await page.evaluate(index=>{s.weapon=index;s.quality=4;s.weaponLevel=9;draw(0);return window.__battleRenderStats.heroEquipment},index);
   assert(data&&data.index===index&&data.quality===4&&data.rank===3&&data.parts===12&&data.extent<=.681&&Math.abs(data.yaw-Math.PI)<.08,JSON.stringify(data));weapons.push(data);
   if(width===390)await page.screenshot({path:resolve(out,'weapon-'+index+'-mythic.png')});
  }
  for(let q=0;q<5;q++){
   const data=await page.evaluate(q=>{s.weapon=1;s.quality=q;s.weaponLevel=q*3;draw(0);return window.__battleRenderStats.heroEquipment},q);
   assert(data&&data.quality===q&&data.parts===[0,3,6,10,12][q],JSON.stringify(data));
   await page.screenshot({path:resolve(out,width+'-bow-quality-'+q+'.png')});
  }
  results.push({width,height,mode:'weapon evolution actual models',weapons});
  // Real ordinary-wave spawn at the far end, not a manually positioned close-up.
  const born=await page.evaluate(()=>{start('endless');s.timers.fill(999);s.gate=s.lootTimer=s.nestTimer=999;update(.001);const e=s.enemies.find(e=>!e.boss);if(!e)throw Error('missing wave spawn');phase='pause';draw(0);const p=renderer.project(e.lane,e.z,.03),far=renderer.project(e.lane,4.5,.03),near=renderer.project(e.lane,.04,.03);return {z:e.z,y:p.y,farY:far.y,nearY:near.y,visible:p.visible}});
  assert(born.z>=3.7&&born.z<=4.5&&born.visible&&Math.abs(born.y-born.farY)<Math.abs(born.nearY-born.farY)*.25,JSON.stringify(born));
  await page.screenshot({path:resolve(out,width+'-far-spawn.png')});
  // First visible frame, not a late close-up: verify actual WebGL output before any rise animation.
  const early=await page.evaluate(()=>{
    start('endless');s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.t=1;s.lane=s.x=0;
    const row={z:.42,ids:[9,0,1,3],born:s.t,reveal:0};s.gates=[row];phase='pause';draw(0);
    const count=window.__battleRenderStats.gateCount,gl=document.getElementById('scene3d').getContext('webgl2'),P=renderer.project;
    const a=P(0,row.z,1.8),b=P(0,row.z,.2),sx=gl.drawingBufferWidth/innerWidth,sy=gl.drawingBufferHeight/innerHeight;
    const x=Math.max(0,Math.floor((a.x-5)*sx)),y=Math.max(0,Math.floor((innerHeight-Math.max(a.y,b.y))*sy)),w=Math.min(gl.drawingBufferWidth-x,Math.max(1,Math.floor(10*sx))),h=Math.min(gl.drawingBufferHeight-y,Math.max(1,Math.floor(Math.abs(a.y-b.y)*sy)));
    if(w<=0||h<=0)return {count,changed:0,total:0};
    const withGate=new Uint8Array(w*h*4),without=new Uint8Array(w*h*4);
    gl.readPixels(x,y,w,h,gl.RGBA,gl.UNSIGNED_BYTE,withGate);
    s.gates=[];draw(0);gl.readPixels(x,y,w,h,gl.RGBA,gl.UNSIGNED_BYTE,without);
    s.gates=[row];draw(0);
    let changed=0;for(let i=0;i<withGate.length;i+=4)if(Math.abs(withGate[i]-without[i])+Math.abs(withGate[i+1]-without[i+1])+Math.abs(withGate[i+2]-without[i+2])>25)changed++;
    return {count,changed,total:w*h};
  });
  assert(early.count===4&&early.total>0&&early.changed>early.total*.15,'First-frame 3D gate not visible '+JSON.stringify(early));
  await page.screenshot({path:resolve(out,width+'-energy-first-frame.png')});
  // Freeze simulation only for reproducible visual evidence; cross via real update().
  await page.evaluate(()=>{start('endless');s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.t=3;s.lane=s.x=0;s.gates=[{z:.18,ids:[9,0,[...rareEvolutionGates.keys()][0],1],born:0,reveal:1}];phase='pause';draw(0)})
  // Pixel-level check of the actual foreground gate, not merely instance counts.
  const veilPixels=await page.evaluate(()=>{
    // Render and sample in the same browser task; avoid reading a previous canvas frame.
    draw(0);
    const original=s.gates.slice(),P=renderer&&window.__battleRenderStats?.engine==='three-webgl2'?renderer.project:(l,z,y=0)=>{const p=project(l,z);return {...p,y:p.y-y*24*p.k}};
    const p=P(0,original[0].z,1.9),q=P(0,original[0].z,.1),transform=ctx.getTransform(),dx=transform.a,dy=transform.d;
    const sx=Math.max(0,Math.floor(p.x*dx-8*dx)),sy=Math.max(0,Math.floor(Math.min(p.y,q.y)*dy)),sw=Math.min(canvas.width-sx,Math.max(1,Math.floor(16*dx))),sh=Math.min(canvas.height-sy,Math.max(1,Math.floor(Math.abs(q.y-p.y)*dy)));
    if(sw<=0||sh<=0)return {changed:0,total:0};
    const before=ctx.getImageData(sx,sy,sw,sh).data;
    s.gates=[];draw(0);const without=ctx.getImageData(sx,sy,sw,sh).data;
    s.gates=original;draw(0);
    let changed=0;for(let i=0;i<before.length;i+=4)if(Math.abs(before[i]-without[i])+Math.abs(before[i+1]-without[i+1])+Math.abs(before[i+2]-without[i+2])+Math.abs(before[i+3]-without[i+3])>35)changed++;
    return {changed,total:sw*sh,engine:window.__battleRenderStats.engine,gateCount:window.__battleRenderStats.gateCount,projection:{p,q},scale:{dx,dy},canvas:{width:canvas.width,height:canvas.height}};
  });
  // Raw Canvas readback can disagree with compositor output. Require actual isolated foreground pixels.
  const foreground=await foregroundEvidence(page,width+'-near-gates');
  results.push({width,height,mode:'near gate diagnostic',veilPixels,foreground});
  assert(foreground.drawn===4&&!foreground.contextLost&&foreground.changed.every(x=>x>.15),'Visible gate compositor pixels missing '+JSON.stringify({veilPixels,foreground}));
  // Near 3D geometry must independently contribute pixels, not just the foreground overlay.
  const near3d=await page.evaluate(()=>{
    const row=s.gates[0],gl=document.getElementById('scene3d').getContext('webgl2'),a=renderer.project(0,row.z,1.8),b=renderer.project(0,row.z,.2),sx=gl.drawingBufferWidth/innerWidth,sy=gl.drawingBufferHeight/innerHeight;
    const x=Math.max(0,Math.floor((a.x-5)*sx)),y=Math.max(0,Math.floor((innerHeight-Math.max(a.y,b.y))*sy)),w=Math.min(gl.drawingBufferWidth-x,Math.max(1,Math.floor(10*sx))),h=Math.min(gl.drawingBufferHeight-y,Math.max(1,Math.floor(Math.abs(a.y-b.y)*sy)));
    if(w<=0||h<=0)return 0;const a1=new Uint8Array(w*h*4),a2=new Uint8Array(w*h*4);draw(0);gl.readPixels(x,y,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a1);s.gates=[];draw(0);gl.readPixels(x,y,w,h,gl.RGBA,gl.UNSIGNED_BYTE,a2);s.gates=[row];draw(0);let n=0;for(let i=0;i<a1.length;i+=4)if(Math.abs(a1[i]-a2[i])+Math.abs(a1[i+1]-a2[i+1])+Math.abs(a1[i+2]-a2[i+2])>25)n++;return n/(w*h);
  });
  assert(near3d>.15,'Near 3D geometry pixels missing '+near3d);
  await page.screenshot({path:resolve(out,width+'-energy-approach.png')})
  const crossed=await page.evaluate(()=>{phase='play';const before=s.damage;s.gates[0].z=.06001;update(.01);phase='pause';s.t+=.18;draw(0);return {buff:s.damage>before,kind:portalFlashes.at(-1)?.kind,gates:s.gates.length}})
  assert.deepEqual(crossed,{buff:true,kind:'normal',gates:0})
  await page.screenshot({path:resolve(out,width+'-energy-cross.png')})
  assert.equal(await page.evaluate(()=>window.__battleRenderStats.engine),'three-webgl2')
  assert(await page.evaluate(()=>window.__battleRenderStats.gateShardCount>0&&!window.__battleRenderStats.bloom))
  // Dense mixed-sized lineup immediately behind a choice row, frozen for reproducible evidence.
  await page.evaluate(()=>{start('endless');s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.t=3;s.lane=s.x=0;
    s.gates=[{z:.22,ids:[9,0,[...rareEvolutionGates.keys()][0],1],born:0,reveal:1}];
    for(const [kind,lane,z] of [[2,-1,.17],[9,1,.17],[0,0,.32],[4,-1,.37],[1,1,.37],[10,0,.55],[3,1,.67]]){enemy(false,kind,lane,z);const e=s.enemies.at(-1);e.elite=false;e.hp=e.max}
    s.enemies.find(e=>e.kind===4).small=true;phase='pause';draw(0)})
  await page.screenshot({path:resolve(out,width+'-monster-lineup.png')})
  const sizes=await page.evaluate(()=>s.enemies.map(e=>({kind:e.kind,...renderer.projectEnemy(e)})))
  // DOPAMINE IV: exact per-species heights (ordinary, non-elite), independently checked in beta12-visual.mjs.
  assert.equal(sizes.find(e=>e.kind===2).bodyHeight,2.48*1.35)
  assert.equal(sizes.find(e=>e.kind===9).bodyHeight,2.48*1.34)
  assert.equal(sizes.find(e=>e.kind===0).bodyHeight,1.96*1.22)
  assert(sizes.every(e=>Number.isFinite(e.x+e.y+e.bodyWidth+e.bodyHeight)))
  await page.evaluate(()=>{start('endless');s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.t=3;s.lane=s.x=0;
    for(let i=0;i<4;i++){enemy(false,11+i,i%3-1,.24+i*.13);const e=s.enemies.at(-1);e.elite=false;e.shot=0}
    for(const e of s.enemies){if(e.kind!==13)updateRangedAttack(s,e,.01)}
    phase='pause';draw(0)})
  await page.screenshot({path:resolve(out,width+'-exotic-lineup.png')})
  assert(await page.evaluate(()=>window.__battleRenderStats.engine==='three-webgl2'&&window.__battleRenderStats.glbFailed===0&&s.enemies.every(e=>Number.isFinite(renderer.projectEnemy(e).bodyHeight))))
  await page.evaluate(()=>{start('endless');s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.t=3;s.lane=s.x=0;
    for(const [kind,lane,z] of [[3,-1,.24],[4,0,.27],[2,1,.30],[13,-1,.47],[14,0,.5],[12,1,.53]]){enemy(false,kind,lane,z);const e=s.enemies.at(-1);e.elite=false;e.shield=0;damage(e,1e12)}
    phase='pause';s.t+=.22;draw(0)})
  await page.screenshot({path:resolve(out,width+'-destruction.png')})
  assert.equal(await page.evaluate(()=>s.kills),6)
  assert(await page.evaluate(()=>window.__battleRenderStats.engine==='three-webgl2'&&window.__battleRenderStats.deathFragmentCount>0&&window.__battleRenderStats.deathFragmentCount<=140))
  // Controlled boss lineups; the battle simulation itself is not advanced for the screenshot.
  for(const themes of [['keyboard','chicken'],['cat','office'],['ball','ai'],['sentinel','world']]){
    await page.evaluate(themes=>{start('endless');s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.t=3;s.lane=s.x=0;
      themes.forEach((theme,i)=>{enemy(true,8,i===0?-.65:.65,.52+i*.13,false,true,false);const e=s.enemies.at(-1);e.theme=theme;e.worldBoss=theme==='world';e.hiddenBoss=theme==='sentinel';e.visualBornAt=2.3;e.bossAge=.7;e.themeColor=({keyboard:'#66d9ef',chicken:'#ffd16b',cat:'#ff9a45',office:'#bd91ff',ball:'#ff794e',ai:'#75f5c4',sentinel:'#d4a2ff',world:'#8ae8ff'})[theme];assignBossArt(e)});phase='play';draw(0);phase='pause'},themes)
    const keys=await page.evaluate(()=>s.enemies.map(e=>({expected:e.bossArt,actual:renderer.projectEnemy(e).modelKey})));assert(keys.every(e=>e.actual===e.expected));
    await page.screenshot({path:resolve(out,width+'-epoch-'+themes[0]+'.png')})
  }
  // Controlled stress, not a gameplay balance run. Sample the first 12 wall-clock seconds.
  await page.evaluate(()=>{start('endless');s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.hp=s.maxHp=1e9;for(let i=0;i<180;i++){enemy(false,i%11,i%3-1,.55+(i%30)*.023);let e=s.enemies.at(-1);e.hp=e.max=1e9;e.speedBoost=.001}for(let i=0;i<350;i++)s.bullets.push({lane:i%3-1,z:.07+(i%25)*.004,speed:.01,damage:1,pierce:1,weapon:0,hit:new Set()});for(let i=0;i<150;i++)s.hostile.push({lane:i%3-1,z:.8,speed:0,hp:100,maxHp:100});s.defense=1e9})
  await page.waitForTimeout(12000)
  const samples=await page.evaluate(()=>({samples:perfHistory.slice(),stats:window.__battleRenderStats}))
  assert(samples.samples.length>=5&&samples.samples.every(s=>s.engine==='three-webgl2'&&Number.isFinite(s.p95)&&s.calls>0&&s.pooledActors<=48));assert.equal(samples.stats.glbFailed,0);assert.deepEqual(errors,[])
  await page.screenshot({path:resolve(out,`${width}-stress.png`)})
  results.push({width,height,gpu,software:/swiftshader|llvmpipe|software/i.test(gpu),...samples});await page.close()
 }
 // Four-lane outermost-edge acceptance on the real production renderer.
 for(const [width,height] of [[390,844],[1280,720]]){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await page.goto('http://127.0.0.1:'+server.address().port+'/?lanes=4');
  await page.waitForFunction(()=>window.__battleRenderStats?.engine==='three-webgl2',undefined,{timeout:60000});
  const result=await page.evaluate(()=>{
   start('endless');s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.t=1;
   const row={z:.42,ids:evolutionGateIds(s),born:s.t,reveal:0};s.gates=[row];phase='pause';draw(0);
   const first=window.__battleRenderStats.gateCount,inside=[];
   for(const z of [.42,.22,.061]){row.z=z;for(const x of [-1,2]){s.lane=s.x=x;draw(0);
    const points=battleLanes.flatMap(l=>[-.44,.44].flatMap(dx=>[0,2.13].map(y=>renderer.project(l+dx,z,y))));
    inside.push(points.every(p=>p.visible&&p.x>=-1&&p.x<=innerWidth+1&&p.y>=-1&&p.y<=innerHeight+1));
   }}
   row.z=.42;s.lane=s.x=0;draw(0);return {first,inside,ids:row.ids.length,lanes:laneCount,engine:window.__battleRenderStats.engine};
  });
  await page.screenshot({path:resolve(out,'four-lanes-'+width+'-first-frame.png')});
  assert.equal(result.first,4);assert.equal(result.ids,4);assert.equal(result.lanes,4);assert(result.inside.every(Boolean),JSON.stringify(result));
  // Genuine model displacement and visible projected telegraph/arrival overlay.
  const warning=await page.evaluate(()=>{
    start('endless');s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.t=10;s.wave=3;s.x=s.lane=0;
    enemy(false,1,-1,.6);const e=s.enemies.at(-1);e.hp=e.max=1e9;e.rareHunt=true;e.blinkReady=0;
    updateHunterBlink(s,e,.01,false);phase='pause';draw(0);
    return {lane:e.lane,to:e.blinkCast.to,x:renderer.projectEnemy(e).x};
  });
  assert.equal(warning.lane,-1);assert(warning.to>=1&&Number.isFinite(warning.x));
  await page.screenshot({path:resolve(out,'four-lanes-'+width+'-blink-warning.png')});
  const arrival=await page.evaluate(()=>{
    const e=s.enemies[0];phase='play';for(let i=0;i<43;i++)update(1/60);phase='pause';draw(0);
    const p=renderer.projectEnemy(e),fx=s.blinkEffects?.[0];
    return {lane:e.lane,spent:e.blinkSpent,x:p.x,from:fx?.from,to:fx?.to,engine:window.__battleRenderStats.engine};
  });
  assert.equal(arrival.lane,warning.to);assert.equal(arrival.to,warning.to);assert.equal(arrival.from,-1);
  assert(arrival.spent&&arrival.x>warning.x+10&&arrival.engine==='three-webgl2',JSON.stringify(arrival));
  await page.screenshot({path:resolve(out,'four-lanes-'+width+'-blink-arrival.png')});
  const player=await page.evaluate(()=>{
    start('endless');s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.x=s.lane=0;
    const old=renderer.project(s.x,.04,0).x;
    s.buildPoints[0]=4;playerBlink(s,1);phase='pause';draw(0);
    return {from:s.playerBlinkFX.from,to:s.playerBlinkFX.to,x:s.x,lane:s.lane,old,projected:renderer.project(s.x,.04,0).x,active:blinkBuff(s,0),engine:window.__battleRenderStats.engine};
  });
  assert(player.from===0&&player.to===2&&player.x===2&&player.lane===2&&player.active&&player.projected>player.old+10&&player.engine==='three-webgl2',JSON.stringify(player));
  await page.screenshot({path:resolve(out,'four-lanes-'+width+'-player-blink.png')});
  // Accelerated late-game fixture: real spawn, two-stage scheduler and shared projected warnings.
  const raidFirst=await page.evaluate(()=>{
    start('endless');s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.wave=20;s.t=418;s.bossWave=19;update(.01);
    const e=s.enemies.find(e=>e.worldBoss);e.z=.52;e.hp=e.max*.35;e.skillTimer=0;s.x=s.lane=0;updateBossSkills(s,.01);phase='pause';draw(0);
    return {name:e.cast.name,lanes:e.cast.lanes,total:e.cast.total,mask:bossDangerMask(s),engine:window.__battleRenderStats.engine};
  });
  assert(raidFirst.lanes.length===2&&raidFirst.total===1.6&&raidFirst.mask!==15&&raidFirst.engine==='three-webgl2');
  await page.screenshot({path:resolve(out,'four-lanes-'+width+'-raid-first.png')});
  const raidFollow=await page.evaluate(()=>{
    const e=s.enemies.find(e=>e.worldBoss),c=e.cast;s.x=s.lane=battleLanes.find(l=>!c.lanes.includes(l));
    s.t+=c.left;updateBossSkills(s,c.left+.001);s.t+=.46;updateBossSkills(s,.46);draw(0);
    return {name:e.cast.name,lanes:e.cast.lanes,total:e.cast.total,mask:bossDangerMask(s),exposed:e.exposedUntil>s.t,engine:window.__battleRenderStats.engine};
  });
  assert(raidFollow.lanes.length===3&&raidFollow.total===1.8&&raidFollow.mask!==15&&raidFollow.exposed&&raidFollow.engine==='three-webgl2');
  await page.screenshot({path:resolve(out,'four-lanes-'+width+'-raid-follow.png')});
  // Real four-lane stress: maximum existing bullet budgets, critical visuals at low preset.
  await page.evaluate(()=>{
    const quality=document.getElementById('qualitySetting');quality.value='low';quality.dispatchEvent(new Event('change'));
    start('endless');s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.hp=s.maxHp=1e9;s.defense=1e9;s.x=s.lane=0;
    enemy(true,8,laneCenter,.52,false,true,false);const boss=s.enemies[0];boss.hp=boss.max=1e9;
    boss.cast={lanes:[-1,0,2],left:1.8,total:1.8,color:'#ff756b',name:'终焉封锁',power:.1};
    for(let i=0;i<179;i++){enemy(false,i%11,battleLanes[i%4],.55+(i%30)*.035);const e=s.enemies.at(-1);e.hp=e.max=1e9;e.speedBoost=.001}
    for(let i=0;i<350;i++)s.bullets.push({lane:battleLanes[i%4],z:.07+(i%25)*.004,speed:.01,damage:1,pierce:1,weapon:0,hit:new Set()});
    for(let i=0;i<150;i++)s.hostile.push({lane:battleLanes[i%4],z:.8,speed:0,hp:100,maxHp:100});
    s.gates=[{z:.42,ids:[0,1,3,5],born:s.t,reveal:0}];phase='pause';draw(0);
  });
  const critical=await page.evaluate(()=>{
    const stats={...window.__battleRenderStats},row=s.gates[0];
    const rects=battleLanes.map(l=>{const p=renderer.project(l,row.z,1.9),q=renderer.project(l,row.z,.1),x=Math.max(0,Math.floor((p.x-6)*D)),y=Math.max(0,Math.floor(Math.min(p.y,q.y)*D));return {x,y,w:Math.min(canvas.width-x,Math.max(1,Math.floor(12*D))),h:Math.min(canvas.height-y,Math.max(1,Math.floor(Math.abs(q.y-p.y)*D)))}});
    const read=r=>r.w>0&&r.h>0?ctx.getImageData(r.x,r.y,r.w,r.h).data:new Uint8Array();
    const before=rects.map(read);s.gates=[];draw(0);const after=rects.map(read);s.gates=[row];draw(0);
    const changed=before.map((b,j)=>{let n=0;for(let i=0;i<b.length;i+=4)if(Math.abs(b[i]-after[j][i])+Math.abs(b[i+1]-after[j][i+1])+Math.abs(b[i+2]-after[j][i+2])+Math.abs(b[i+3]-after[j][i+3])>35)n++;return b.length?n/(b.length/4):0});
    return {stats,changed,enemyCount:s.enemies.length,bullets:s.bullets.length,hostile:s.hostile.length};
  });
  assert(critical.stats.engine==='three-webgl2'&&critical.stats.quality==='low'&&critical.stats.gateCount===4&&critical.stats.warningCount>=3);
  assert.equal(critical.enemyCount,180);assert.equal(critical.bullets,350);assert.equal(critical.hostile,150);
  assert(critical.stats.hostileCoreCount===150&&critical.stats.playerTrailCount>=350);
  const lowForeground=await foregroundEvidence(page,'four-lanes-'+width+'-critical-low');
  results.push({width,height,mode:'four-lane low gate diagnostic',raw:critical.changed,foreground:lowForeground});
  assert(lowForeground.drawn===4&&!lowForeground.contextLost&&lowForeground.changed.every(x=>x>.15),'Low quality four-lane gate compositor pixels '+JSON.stringify(lowForeground));
  await page.screenshot({path:resolve(out,'four-lanes-'+width+'-critical-low.png')});
  await page.evaluate(()=>{phase='play'});
  await page.waitForTimeout(12000);
  const stress=await page.evaluate(()=>({samples:perfHistory.slice(),stats:window.__battleRenderStats}));
  assert(stress.samples.length>=5&&stress.samples.every(s=>s.engine==='three-webgl2'&&Number.isFinite(s.p95)&&s.laneCount===4&&s.pooledActors<=48&&s.activeActors>=0));
  await page.screenshot({path:resolve(out,'four-lanes-'+width+'-stress.png')});
  // Warmed small-run fixture repeated: check pool reset and resource counts, not JS heap proof.
  const restarts=await page.evaluate(()=>{
    const runs=[];
    for(let i=0;i<4;i++){start('endless');s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.gates=[];for(let j=0;j<12;j++)enemy(false,0,battleLanes[j%4],.4+j*.035);phase='pause';draw(0);const a=window.__battleRenderStats;runs.push({actors:a.activeActors,pool:a.pooledActors,geometries:a.geometries,textures:a.textures,batches:a.farBatchCount})}
    return runs;
  });
  assert(restarts.every(x=>x.actors<=36&&x.pool<=48&&x.geometries<=restarts[0].geometries+8&&x.textures<=restarts[0].textures+8));
  assert.deepEqual(errors,[]);results.push({width,height,mode:'four-lane WebGL',...result,warning,arrival,player,raidFirst,raidFollow,critical,stress,restarts});await page.close();
 }
 results.push(...await rebirthColorEvidence(browser,server.address().port,out,'three-webgl2'))
 results.push(...await rebirthAuraEvidence(browser,server.address().port,out,'three-webgl2'))
 results.push(...await rebirthHeroEvidence(browser,server.address().port,out,'three-webgl2'))
 results.push(...await lobbyFeedbackEvidence(browser,server.address().port,out,'three-webgl2'))
 results.push(...await locomotionFeedbackEvidence(browser,server.address().port,out,'three-webgl2'))
 results.push(...await ecologyFeedbackEvidence(browser,server.address().port,out,'three-webgl2'))
 results.push(...await dopamineSurgeEvidence(browser,server.address().port,out,'three-webgl2'))
 results.push(...await dopamineAirstrikeEvidence(browser,server.address().port,out,'three-webgl2'))
 results.push(...await sensoryBattleEvidence(browser,server.address().port,out,'three-webgl2'))
 results.push(...await weaponExperienceEvidence(browser,server.address().port,out,'three-webgl2'))
 results.push(...await dopamineStreetEvidence(browser,server.address().port,out,'three-webgl2'))
 results.push(...await dopamineCostumeEvidence(browser,server.address().port,out,'three-webgl2'))
 results.push(...await costumeFitEvidence(browser,server.address().port,out,'three-webgl2'))
 results.push(...await heroHallEvidence(browser,server.address().port,out,'three-webgl2'))
 results.push(...await themeEvidence(browser,server.address().port,out,'three-webgl2'))
 console.log('PASS: production WebGL, four hero roles, two viewports, stress telemetry; inspect screenshots and P95 before release; software results do not certify hardware')
}finally{await writeFile(resolve(out,'report.json'),JSON.stringify(results,null,2));await browser?.close();server.close()}
