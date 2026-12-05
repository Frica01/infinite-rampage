import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {chromium} from 'playwright-core';
import {startServer} from './server.mjs';
const engine=process.env.ENGINE??'three',width=Number(process.env.WIDTH??844),height=width===844?390:375;
assert(['three','babylon'].includes(engine));assert([844,667].includes(width));
const out=resolve('evidence'),hash=b=>createHash('sha256').update(b).digest('hex');
await mkdir(out,{recursive:true});
const server=await startServer(),url='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-precise-memory-info']});
const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,hasTouch:true,isMobile:true}),page=await ctx.newPage(),errors=[],shots=[],scenarios=[];
page.on('pageerror',e=>errors.push(String(e)));
const report={commit:process.env.GITHUB_SHA??null,engine,width,height,browser:browser.version(),note:'Frozen controlled real game state, one 3D submit per frame, original context resident. Forced software ANGLE; no GPU timer or hardware FPS claim. Raw rAF includes scheduling and preceding frame; CPU submit not GPU time.',scenarios,shots,errors,failures:[],partial:null};
const write=()=>writeFile(resolve(out,'performance.json'),JSON.stringify(report,null,2));
const photo=async name=>{const file=name+'.png',b=await page.screenshot({path:resolve(out,file)});shots.push({file,sha256:hash(b)})};
const state=()=>page.evaluate(()=>({t:s.t,lane:s.lane,x:s.x,hp:s.hp,defense:s.defense,kills:s.kills,coins:s.coins,weapon:s.weapon,enemies:s.enemies.map(e=>[e.kind,e.lane,e.z,e.hp,e.dead,e.shield,e.elite]),marks:s.airstrikeFX?.marks,storage:Object.entries(localStorage).sort()}));
const monsterKeys=/^(walker|runner|bulwark|crawler|horned|wraith)-(high|low)$/;
function parity(a,b){
 assert.deepEqual(a.summary,b.summary);
 const fixed=x=>Object.fromEntries(Object.entries(x.groups).filter(([k])=>!monsterKeys.test(k)));
 assert.deepEqual(fixed(a),fixed(b),'non-monster matrices changed');
 const bucket=x=>{const z={};for(const [k,v] of Object.entries(x.groups)){if(!monsterKeys.test(k))continue;const kind=k.split('-')[0];for(let i=0;i<v.length;i+=16)(z[kind]??=[]).push(JSON.stringify(v.slice(i,i+16)))}for(const list of Object.values(z))list.sort();return z};
 assert.deepEqual(bucket(a),bucket(b),'monster instances or matrices changed');
}
function verdict(a,b,c,pixels){
 const within=b.raf.p95<=Math.max(a.raf.p95,c.raf.p95)*1.05+1&&b.raf.p99<=Math.max(a.raf.p99,c.raf.p99)*1.05+1&&b.raf.over100<=Math.max(a.raf.over100,c.raf.over100)+1;
 const benefit=b.raf.p95<Math.min(a.raf.p95,c.raf.p95)*.95||b.raf.p99<Math.min(a.raf.p99,c.raf.p99)*.95;
 return {within,benefit,visual:pixels,decision:within&&benefit?'software candidate for follow-up':'inconclusive or regression; retain reference'};
}
try{
 await page.goto(url);await page.waitForFunction(()=>window.godlikeVII&&document.querySelector('#bootScreen')?.dataset.state==='ready'&&!document.getElementById('endless').disabled,undefined,{timeout:90000});
 await page.evaluate(e=>godlikeVII.enable(e),engine);
 for(const count of [24,180]){
  // Deterministic visible positions and types; actual game creates the entities and skill.
  await page.evaluate(n=>{const theme=document.getElementById('themeSetting');theme.value=n===180?'maoshan':'classic';theme.dispatchEvent(new Event('change'));start('endless');s.world=n===180?0:1;s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.t=9;s.crit=0;s.enemies=[];s.defeated=[];s.weapon=n===180?7:0;
   for(let i=0;i<25;i++){enemy(false,0,0,.4,false,false,false,false,true);damage(s.enemies.at(-1),1e12)}
   s.enemies=[];s.defeated=[];
   for(const [k,l,z] of [[0,-1,.42],[4,0,.45],[5,1,.51],[2,2,.55]]){enemy(false,k,l,z,false,false,false,false,true);const e=s.enemies.at(-1);e.elite=false;e.shield=0;e.hp=e.max=1000;e.armorBroken=true}
   if(!launchAirstrike())throw Error('real skill fixture failed');
   s.enemies=s.enemies.filter(e=>!e.dead);
   for(let i=s.enemies.length;i<n;i++){const near=i%3===0,k=near?1:[0,1,2,4,5,7][i%6],z=near?.35+(i%8)*.009:.13+(i%31)*.026;enemy(false,k,(i%4)-1,z,false,false,false,false,true);const e=s.enemies.at(-1);e.elite=false;e.hit=0;e.hp=e.max=1000;}
   if(s.enemies.length!==n)throw Error('fixture crowd cap');
   phase='pause';s.t=s.airstrikeFX.at+.68;draw(0);
  },count);
  await page.waitForTimeout(650);
  const frozen=await state(),runs=[];report.partial={count,frozenHash:hash(JSON.stringify(frozen)),runs,pixels:{},life:null,handleSpan:null};await write();
  const run=async(p,name)=>{const v=await page.evaluate(p=>godlikeVII.sample(p,16,120),p);assert.equal(v.raw.length,120);assert(v.raw.every(x=>x>0&&Number.isFinite(x)));assert(v.triangles.every(x=>x===v.report.expectedTriangles));assert(v.report.exclusive.selected&&!v.report.exclusive.nativeDelta&&!v.report.exclusive.glDelta);assert.deepEqual(await state(),frozen);runs.push({...v,name});await write();return v};
  const a=await run('A','upload-A1');const baseFrame=await page.evaluate(()=>godlikeVII.frame());await page.evaluate(()=>godlikeVII.pixelBaseline());await photo(count+'-A1');
  const u=await run('U','upload-B');assert.deepEqual(await page.evaluate(()=>godlikeVII.frame()),baseFrame);const exact=await page.evaluate(()=>godlikeVII.pixelCompare());report.partial.pixels.upload=exact;await write();assert.equal(exact.changed,0,'upload reuse changed image '+JSON.stringify(exact));await photo(count+'-U');
  const a2=await run('A','upload-A2');assert.deepEqual(await page.evaluate(()=>godlikeVII.frame()),baseFrame);const restoreUpload=await page.evaluate(()=>godlikeVII.pixelCompare());report.partial.pixels.restoreUpload=restoreUpload;await write();assert.equal(restoreUpload.changed,0,'upload A2 pixel restore '+JSON.stringify(restoreUpload));await photo(count+'-A2');
  const decisions={upload:verdict(a,u,a2,exact)};
  if(count===180){
   const u1=await run('U','lod-A1');await page.evaluate(()=>godlikeVII.pixelBaseline());await photo(count+'-LOD-A1');
   const l=await run('L','lod-B');parity(baseFrame,await page.evaluate(()=>godlikeVII.frame()));const diff=await page.evaluate(()=>godlikeVII.pixelCompare());report.partial.pixels.lod=diff;await write();
   assert(diff.nearChanged===0&&diff.meanAbs<=1.5&&diff.largeFraction<=.01,'LOD visual guard '+JSON.stringify(diff));await photo(count+'-LOD-B');
   const u2=await run('U','lod-A2');assert.deepEqual(await page.evaluate(()=>godlikeVII.frame()),baseFrame);const restoreLOD=await page.evaluate(()=>godlikeVII.pixelCompare());report.partial.pixels.restoreLOD=restoreLOD;await write();assert.equal(restoreLOD.changed,0,'LOD A2 pixel restore '+JSON.stringify(restoreLOD));await photo(count+'-LOD-A2');
   decisions.lod={...verdict(u1,l,u2,diff),changedTriangles:u1.report.triangles-l.report.triangles};
   if(decisions.lod.changedTriangles<=0)decisions.lod.decision='no eligible LOD benefit; retain reference';
  }
  const life=await page.evaluate(()=>godlikeVII.lifecycle(12));report.partial.life=life;await write();assert(life.sameContext&&!life.final.contextLost&&life.final.batches===0&&life.final.capacity===0);
  const stable=life.rows.slice(3).map(x=>x.cleared.handles).concat(life.final.handles);
  const span=Object.fromEntries(Object.keys(stable[0]).map(k=>[k,Math.max(...stable.map(x=>x[k]))-Math.min(...stable.map(x=>x[k]))]));
  report.partial.handleSpan=span;await write();assert(Object.values(span).every(x=>x<=2),'same-context resource plateau '+JSON.stringify(span));
  assert(life.rows.every(x=>x.triangles===a.report.triangles));assert.deepEqual(await state(),frozen);
  scenarios.push({count,frozenHash:hash(JSON.stringify(frozen)),runs,decisions,life,handleSpan:span,pixels:report.partial.pixels});report.partial=null;await write();
 }
 await page.evaluate(()=>godlikeVII.enable('original'));const closed=await page.evaluate(()=>godlikeVII.read().closed);assert(closed.length&&closed.every(x=>x.contextLost));report.closed=closed;
 assert.equal(await page.locator('#godlike-preview').count(),0);assert.notEqual(await page.locator('#scene3d').evaluate(e=>e.style.display),'none');assert.deepEqual(errors,[]);
 console.log('PASS exclusive A/B/A, exact upload pixels, LOD visual guard, 24 same-context cycles',engine,width);
}catch(e){report.failures.push(String(e.stack??e));await photo('failure').catch(()=>{});throw e}
finally{await write();await ctx.close();await browser.close();await new Promise(r=>server.close(r))}
