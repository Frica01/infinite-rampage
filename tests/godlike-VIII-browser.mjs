import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright-core';
const root=resolve('dist'),out=resolve('tests/godlike-VIII-evidence'),sha=b=>createHash('sha256').update(b).digest('hex');
await mkdir(out,{recursive:true});
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.glb':'model/gltf-binary'};
const server=createServer(async(req,res)=>{try{const url=new URL(req.url,'http://localhost'),p=resolve(root,'.'+(url.pathname==='/'?'/index.html':url.pathname));if(!p.startsWith(root+sep))return res.writeHead(403).end();const b=await readFile(p);res.writeHead(200,{'Content-Type':mime[extname(p)]??'application/octet-stream'}).end(b)}catch{res.writeHead(404).end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const report={commit:process.env.GITHUB_SHA??null,browser:browser.version(),viewports:[],failures:[]};
const write=()=>writeFile(resolve(out,'report.json'),JSON.stringify(report,null,2));
try{
 for(const [width,height] of [[844,390],[667,375]]){
  const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:true,hasTouch:true}),page=await ctx.newPage(),errors=[],requests=[],shots=[],cases=[],art=[];
  page.on('pageerror',e=>errors.push(String(e)));page.on('request',r=>requests.push(r.url()));
  const shot=async name=>{const file=width+'x'+height+'-'+name+'.png',b=await page.screenshot({path:resolve(out,file)});shots.push({file,sha256:sha(b)})};
  const read=()=>page.evaluate(()=>rampageRendererChoice.read());
  const settings=async()=>{await page.locator('#lobbyTab-settings').tap();await page.locator('#rendererChoice').scrollIntoViewIfNeeded()};
  const choose=async engine=>{await settings();await page.locator('#rendererChoice').selectOption(engine);await page.waitForFunction(e=>{const x=rampageRendererChoice.read();return !x.busy&&x.mode===e&&(e==='original'||x.report?.calls>0)},engine,{timeout:90000})};
  const ready=()=>page.waitForFunction(()=>window.rampageRendererChoice&&document.querySelector('#bootScreen')?.dataset.state==='ready'&&!document.getElementById('endless').disabled,undefined,{timeout:90000});
  try{
   await page.goto('http://127.0.0.1:'+server.address().port+'/');await ready();assert.equal((await read()).mode,'original');assert(!requests.some(u=>/babylon[^/]*\.js/i.test(u)));await settings();await shot('classic-settings');
   for(const engine of ['three','babylon']){
    await choose(engine);assert.equal((await read()).nativeDelta,0);await shot(engine+'-settings');
    // Actual lobby theme UI, real input, actual frame scheduler and original game clock.
    await page.locator('#themeSetting').selectOption(engine==='babylon'?'maoshan':'classic');
    await page.locator('#lobbyTab-battle').tap();await page.locator('#endless').tap();
    await page.waitForFunction(e=>phase==='play'&&s.t>1&&s.enemies.length>0&&rampageRendererChoice.read().mode===e&&rampageRendererChoice.read().report?.summary?.enemies>0,engine,{timeout:60000});
    const before=await page.evaluate(()=>s.lane);await page.touchscreen.tap(width*.875,height*.78);await page.waitForFunction(l=>s.lane!==l,before,{timeout:15000});await shot(engine+'-natural');
    await page.locator('#pause').tap();await page.waitForFunction(()=>phase==='pause');const frozen=await page.evaluate(()=>({t:s.t,hp:s.hp,kills:s.kills,storage:Object.entries(localStorage).sort()}));
    await page.waitForTimeout(200);assert.deepEqual(await page.evaluate(()=>({t:s.t,hp:s.hp,kills:s.kills,storage:Object.entries(localStorage).sort()})),frozen);
    const actual=await read();assert.equal(actual.mode,engine);assert.equal(actual.nativeDelta,0);assert.equal(actual.report.triangles,actual.report.expectedTriangles);assert.equal(actual.report.summary.heroScale,1.12);
    await shot(engine+'-pause');await page.locator('#resume').tap();await page.waitForFunction(t=>phase==='play'&&s.t>t+.2,frozen.t,{timeout:30000});
    // Controlled context loss, not natural play. Original engine must recover without changing save/logic.
    await page.evaluate(()=>document.getElementById('nextScene3d').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
    await page.waitForFunction(()=>rampageRendererChoice.read().mode==='original',undefined,{timeout:15000});
    assert.equal(await page.locator('#nextScene3d').count(),0);assert.notEqual(await page.locator('#scene3d').evaluate(e=>e.style.display),'none');
    await shot(engine+'-fallback');await page.locator('#pause').tap();await page.waitForFunction(()=>phase==='pause');await page.locator('#home').tap();await page.waitForFunction(()=>phase==='menu');cases.push({engine,before,frozen,actual,after:await read()});
   }
   // Retry selection and a deliberate unsupported outfit fixture, preserving the old renderer.
   await choose('three');await page.locator('#lobbyTab-battle').tap();await page.locator('#endless').tap();await page.waitForFunction(()=>phase==='play'&&s.t>.3);
   await page.evaluate(()=>{s.funCostume=99});await page.waitForFunction(()=>rampageRendererChoice.read().mode==='original');assert.match((await read()).reason,/战装/);await page.waitForFunction(()=>phase==='play'&&window.__battleRenderStats?.engine&&!window.__battleRenderStats.engine.startsWith('godlike-'));assert.equal(await page.locator('#nextScene3d').count(),0);await shot('costume-fallback');
   await page.locator('#pause').tap();await page.locator('#home').tap();await page.waitForFunction(()=>phase==='menu');
   await choose('babylon');await choose('original');assert.equal(await page.locator('#nextScene3d').count(),0);
   // Controlled real-state art fixtures: not natural gameplay or GPU ranking.
   for(const engine of ['three','babylon'])for(let world=0;world<5;world++){
    await choose(engine);await page.locator('#themeSetting').selectOption(world===4?'maoshan':'classic');await page.locator('#lobbyTab-battle').tap();await page.locator('#world').selectOption(String(world%4));await page.locator('#endless').tap();
    await page.waitForFunction(()=>phase==='play');
    const evidence=await page.evaluate(({world})=>{phase='pause';s.role=world%4;s.weapon=world===4?7:world*2;s.quality=world%5;s.t=.2;s.enemies=[];s.defeated=[];s.gates=[];s.bullets=[];s.hostile=[];s.loot=[];const ids=[0,1,2,3,4,5,6,7,9,10,11,12,13,14];for(let i=0;i<ids.length;i++)enemy(false,ids[i],i%4-1,.23+Math.floor(i/4)*.11,false,false,false,false,true);const snapshot=()=>JSON.stringify({t:s.t,hp:s.hp,kills:s.kills,enemies:s.enemies.map(e=>[e.kind,e.lane,e.z,e.hp]),storage:Object.entries(localStorage).sort()});const before=snapshot();draw(0);const first=rampageRendererChoice.read();const after=snapshot();s.t=.57;draw(0);return {before,after,first,second:rampageRendererChoice.read()};},{world});
    assert.equal(evidence.before,evidence.after);assert.equal(evidence.first.mode,engine);assert.equal(evidence.second.mode,engine);assert.equal(evidence.first.nativeDelta,0);assert.equal(evidence.first.report.summary.enemies,14);assert.equal(Object.keys(evidence.first.report.summary.enemyKinds).length,14);assert.notEqual(evidence.first.report.summary.pose,evidence.second.report.summary.pose);assert.equal(evidence.second.report.triangles,evidence.second.report.expectedTriangles);await shot(engine+'-world-'+world);art.push({engine,world,first:evidence.first.report,second:evidence.second.report});
    if(world===0){
     const special=await page.evaluate(()=>{s.enemies=[];enemy(true,8,0,.44);s.enemies.at(-1).bossArt='BossKeyboard';enemy(false,2,1,.67);s.enemies.at(-1).nest=true;s.army=[2,1,1,1,3,3,1,1];s.team=s.army.reduce((a,b)=>a+b,0);s.support=[];s.supportIncoming=[];s.funCostume=1;draw(0);return rampageRendererChoice.read()});
     assert.equal(special.mode,engine);assert.equal(special.report.summary.specialKinds['special-BossKeyboard'],1);assert.equal(special.report.summary.specialKinds.nest,1);assert.equal(Object.keys(special.report.summary.supportKinds).length,8);assert.equal(special.report.summary.costume,1);assert(special.report.summary.supportPositions.every(p=>p.phase!=='active'||p.z<=-48*.045-2.8+1e-9));await shot(engine+'-boss-support-costume');
     for(let id=2;id<=6;id++){const x=await page.evaluate(id=>{s.funCostume=id;draw(0);return rampageRendererChoice.read()},id);assert.equal(x.mode,engine);assert.equal(x.report.summary.costume,id);await shot(engine+'-costume-'+id)}
     // Additional unobstructed evidence; retain every original crowded fixture/assertion.
     for(let id=1;id<=6;id++){const x=await page.evaluate(id=>{s.army=[1,0,0,0,0,0,0,0];s.team=1;s.funCostume=id;draw(0);return rampageRendererChoice.read()},id);assert.equal(x.mode,engine);assert.equal(x.report.summary.costume,id);assert.equal(x.report.summary.allies,0);await shot(engine+'-solo-costume-'+id)}
     const mini=await page.evaluate(()=>{s.funCostume=0;s.enemies=[];enemy(true,8,0,.25,false,false,true);draw(0);return rampageRendererChoice.read()});assert.equal(mini.mode,engine);assert.equal(mini.report.summary.specialKinds['special-mini'],1);assert.equal(mini.report.triangles,mini.report.expectedTriangles);await shot(engine+'-original-mini');art.push({engine,mini:mini.report});
    }
    await page.evaluate(()=>menu());
   }
   // Unmodified natural round: use real UI, no state injection, game clock or RNG overrides.
   // No-input survival after the first deliberate lane change must reach a real settlement.
   const journeyEngine=width===844?'three':'babylon';
   await choose(journeyEngine);await page.locator('#themeSetting').selectOption('classic');await page.locator('#lobbyTab-battle').tap();await page.locator('#world').selectOption('0');await page.locator('#endless').tap();
   await page.waitForFunction(()=>phase==='play'&&s.t>.8);const firstLane=await page.evaluate(()=>s.lane);await page.touchscreen.tap(width*.875,height*.78);await page.waitForFunction(l=>s.lane!==l,firstLane);await shot('journey-start');
   const journeySamples=[];let ended=false;for(let i=0;i<150;i++){const sample=await page.evaluate(()=>({phase,t:s?.t,hp:s?.hp,defense:s?.defense,kills:s?.kills,mode:rampageRendererChoice.read().mode,reason:rampageRendererChoice.read().reason,mini:rampageRendererChoice.read().report?.summary?.specialKinds?.['special-mini']??0,wave:s?.wave,unsupported:s?.enemies.filter(e=>!e.dead&&(e.boss||e.fixed||e.giant)).map(e=>({kind:e.kind,boss:!!e.boss,mini:!!e.mini,fixed:!!e.fixed,giant:!!e.giant,bossArt:e.bossArt??null}))}));journeySamples.push(sample);if(sample.phase==='end'){ended=true;break}await page.waitForTimeout(2000)}
   art.push({journeyEngine,journeySamples,ended});assert(ended,'natural round did not settle within 300 seconds');assert(journeySamples.every(x=>x.mode===journeyEngine),'unexpected natural journey renderer fallback: '+JSON.stringify(journeySamples.find(x=>x.mode!==journeyEngine)));await page.locator('#retry').waitFor({state:'visible'});await shot('journey-settlement');const settled=await page.evaluate(()=>localStorage.getItem('rampage-v01'));assert(settled);
   await page.locator('#retry').tap();await page.waitForFunction(()=>phase==='play'&&s.t<5);assert.equal((await read()).mode,journeyEngine);await shot('journey-retry');assert.equal(await page.evaluate(()=>localStorage.getItem('rampage-v01')),settled);await page.locator('#pause').tap();await page.locator('#home').tap();await page.waitForFunction(()=>phase==='menu'&&!document.getElementById('menu').hidden&&document.getElementById('hud').hidden&&document.getElementById('overlay').hidden);await page.locator('#endless').waitFor({state:'visible'});await shot('journey-home');
   await choose('original');await page.reload();await ready();assert.equal((await read()).mode,'original');assert.deepEqual(errors,[]);
   report.viewports.push({width,height,cases,art,shots,requests:requests.filter(u=>/babylon/i.test(u)),errors});
  }catch(e){report.failures.push({width,height,error:String(e.stack??e),shots,errors,cases,art});await shot('failure').catch(()=>{});throw e}finally{await ctx.close();await write()}
 }
 console.log('PASS built entry opt-in dual renderer, touch/pause, explicit fallback and reload');
}finally{await write();await browser.close();await new Promise(r=>server.close(r))}
