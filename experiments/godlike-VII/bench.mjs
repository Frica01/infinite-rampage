import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {chromium} from 'playwright-core';
import {startServer} from './server.mjs';
const out=resolve('evidence'),sha=b=>createHash('sha256').update(b).digest('hex');await mkdir(out,{recursive:true});
const server=await startServer(),url='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-precise-memory-info']});
const results=[],failures=[];
const write=()=>writeFile(resolve(out,'report.json'),JSON.stringify({commit:process.env.GITHUB_SHA??null,browser:browser.version(),note:'Single active 3D renderer; original context resident only as fallback; no engine ranking. Fixtures explicitly separated.',results,failures},null,2));
try{
 for(const [width,height] of [[844,390],[667,375]]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:true,isMobile:true,deviceScaleFactor:1}),page=await context.newPage(),errors=[],shots=[];
  page.on('pageerror',e=>errors.push(String(e)));
  const photo=async name=>{const x=await page.evaluate(()=>godlikeVII.read());if(x.mode!=='original'){assert(x.exclusive.selected&&x.exclusive.sourceHidden&&!x.exclusive.nativeDelta&&!x.exclusive.glDelta,'exclusive render violated');}const file=width+'x'+height+'-'+name+'.png',bytes=await page.screenshot({path:resolve(out,file)});shots.push({file,sha256:sha(bytes)})};
  const ready=async engine=>page.waitForFunction(e=>{const x=godlikeVII.read();return x.mode===e&&x.report?.calls>0&&x.report.triangles===x.report.expectedTriangles},engine,{timeout:60000});
  const switcher=async (engine,touch=false)=>{if(touch)await page.locator('#godlike-controls button[data-engine="'+engine+'"]').tap();else await page.evaluate(e=>godlikeVII.enable(e),engine);if(engine!=='original'){await page.waitForFunction(e=>godlikeVII.read().mode===e&&godlikeVII.read().report!==null,engine,{timeout:30000});for(let j=0;j<4;j++){await page.evaluate(()=>godlikeVII.draw());await page.waitForTimeout(100)}await ready(engine)}};
  try{
   await page.goto(url);await page.waitForFunction(()=>window.godlikeVII&&document.querySelector('#bootScreen')?.dataset.state==='ready'&&!document.getElementById('endless').disabled,undefined,{timeout:90000});
   await switcher('three');await page.locator('#endless').tap();
   await page.waitForFunction(()=>phase==='play'&&s.t>1&&s.enemies.length>0&&godlikeVII.read().summary?.enemies>0,undefined,{timeout:45000});
   const before=await page.evaluate(()=>({lane:s.lane,t:s.t,weapon:s.weapon}));
   const point=await page.evaluate(()=>({x:innerWidth*.875,y:innerHeight*.78,hit:document.elementFromPoint(innerWidth*.875,innerHeight*.78)?.id}));assert.equal(point.hit,'game');
   await page.touchscreen.tap(point.x,point.y);
   await page.waitForFunction(l=>s.lane!==l,before.lane,{timeout:15000});
   const moved=await page.evaluate(()=>({lane:s.lane,x:s.x,t:s.t,report:godlikeVII.read()}));
   assert(moved.report.summary.enemies>0);await photo('three-natural-touch');
   await page.locator('#pause').tap();await page.waitForFunction(()=>phase==='pause');
   const state=()=>page.evaluate(()=>({t:s.t,lane:s.lane,x:s.x,hp:s.hp,defense:s.defense,kills:s.kills,coins:s.coins,enemies:s.enemies.map(e=>[e.lane,e.z,e.hp]),bullets:s.bullets.length,weapon:s.weapon,storage:Object.entries(localStorage).sort()}));
   const frozen=await state();await page.evaluate(()=>godlikeVII.draw());const frameA=await page.evaluate(()=>godlikeVII.frame());
   await page.waitForFunction(()=>document.getElementById('godlike-controls').parentNode===document.getElementById('overlay'));await switcher('babylon',true);const frameB=await page.evaluate(()=>godlikeVII.frame());assert.deepEqual(frameA,frameB,'same frozen real frame differs');assert.deepEqual(await state(),frozen,'renderer switch mutated real battle/save');
   await photo('babylon-frozen-parity');
   await page.locator('#resume').scrollIntoViewIfNeeded();
   const pauseHit=await page.evaluate(()=>{const bar=document.getElementById('godlike-controls'),br=bar.getBoundingClientRect();const buttons=['resume','home'].map(id=>{const el=document.getElementById(id),r=el.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {id,hit:!!hit&&el.contains(hit),overlap:br.left<r.right&&r.left<br.right&&br.top<r.bottom&&r.top<br.bottom}});return {inFlow:bar.parentNode===document.getElementById('overlay')&&getComputedStyle(bar).position==='static',buttons}});
   assert(pauseHit.inFlow&&pauseHit.buttons.every(b=>b.hit&&!b.overlap),'pause action hit/overlap '+JSON.stringify(pauseHit));await photo('pause-actions-hit');
   await page.locator('#resume').tap();await page.waitForFunction(t=>phase==='play'&&s.t>t+.6,frozen.t,{timeout:30000});
   const b0=await page.evaluate(()=>s.lane);await page.touchscreen.tap(width*.125,height*.78);await page.waitForFunction(l=>s.lane!==l,b0,{timeout:15000});
   await photo('babylon-natural-touch');await page.locator('#pause').tap();await page.waitForFunction(()=>phase==='pause');
   // Real core functions with explicit controlled state: five worlds, actual enemy/shot/airstrike events.
   const fixtures=[];
   for(let world=0;world<5;world++){
    await page.evaluate(w=>{const theme=document.getElementById('themeSetting');theme.value=w===4?'maoshan':'classic';theme.dispatchEvent(new Event('change'));start('endless');if(globalThis.rampageTheme.forRun(s)!==(w===4?'maoshan':'classic'))throw Error('theme must lock at round start');s.world=w%4;s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.t=9;s.crit=0;s.enemies=[];s.defeated=[];s.weapon=w===4?7:w;
     for(let i=0;i<25;i++){enemy(false,0,0,.4);damage(s.enemies.at(-1),1e12)}s.enemies=[];s.defeated=[];
     for(const [k,l,z] of [[0,-1,.42],[4,0,.45],[5,1,.51],[2,2,.55]]){enemy(false,k,l,z);let e=s.enemies.at(-1);e.elite=false;e.shield=0;e.hp=e.max=1000;e.armorBroken=true}
     if(!launchAirstrike())throw Error('real airstrike fixture failed');phase='pause';s.t=s.airstrikeFX.at+.68;draw(0);
    },world);
    const expected=await page.evaluate(()=>({marks:s.airstrikeFX.marks.length,kills:s.airstrikeFX.kills,world:s.world,theme:globalThis.rampageTheme.forRun(s)}));
    for(const engine of ['three','babylon']){await switcher(engine);const v=await page.evaluate(()=>godlikeVII.read());assert.equal(v.summary.marks,expected.marks);assert(v.report.calls>0);assert.equal(v.report.triangles,v.report.expectedTriangles);assert(v.exclusive.selected&&v.exclusive.sourceHidden&&!v.exclusive.nativeDelta&&!v.exclusive.glDelta);if(world===4)assert.equal(v.summary.theme,'town');await photo(engine+'-fixture-world-'+world);fixtures.push({world,engine,expected,summary:v.summary,report:v.report})}
   }
   // Restore baseline with no additional game writes from adapter and test real UI re-entry.
   await switcher('original');assert.equal(await page.locator('#godlike-preview').count(),0);
   const disposal=await page.evaluate(()=>godlikeVII.read());assert(disposal.closed.length>=4&&disposal.closed.every(x=>x.contextLost),'context lifecycle');
   await page.evaluate(()=>{phase='pause';toggle();toggle()}); // ensure original pause UI is consistent via normal toggle
   if(await page.locator('#home').isVisible())await page.locator('#home').tap();else await page.evaluate(()=>menu());
   await page.waitForFunction(()=>phase==='menu');await switcher('three');await page.locator('#endless').tap();await page.waitForFunction(()=>phase==='play'&&s.t>.3,undefined,{timeout:30000});assert.equal(await page.evaluate(()=>s.kills),0);
   await photo('three-restart');await switcher('original');assert.equal(await page.locator('#godlike-preview').count(),0);assert.notEqual(await page.locator('#scene3d').evaluate(e=>e.style.display),'none');
   assert.deepEqual(errors,[]);
   results.push({width,height,before,moved,pauseHit,parity:{equal:true,frameSHA256:sha(JSON.stringify(frameA)),stateUnchanged:true},fixtures,disposal:await page.evaluate(()=>godlikeVII.read().closed),shots,errors});
  }catch(e){failures.push({width,height,error:String(e.stack??e),errors});await photo('failure').catch(()=>{});throw e}finally{await context.close();await write()}
 }
 console.log('PASS live real-game source, touch, frozen parity, five-world controlled skill and lifecycle');
}finally{await write();await browser.close();await new Promise(r=>server.close(r))}
