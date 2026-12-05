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
  const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:true,hasTouch:true}),page=await ctx.newPage(),errors=[],requests=[],shots=[],cases=[];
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
   await page.evaluate(()=>{s.funCostume=1});await page.waitForFunction(()=>rampageRendererChoice.read().mode==='original');assert.match((await read()).reason,/战装/);await page.waitForFunction(()=>phase==='play'&&window.__battleRenderStats?.engine&&!window.__battleRenderStats.engine.startsWith('godlike-'));assert.equal(await page.locator('#nextScene3d').count(),0);await shot('costume-fallback');
   await page.locator('#pause').tap();await page.locator('#home').tap();await page.waitForFunction(()=>phase==='menu');
   await choose('babylon');await choose('original');assert.equal(await page.locator('#nextScene3d').count(),0);
   await page.reload();await ready();assert.equal((await read()).mode,'original');assert.deepEqual(errors,[]);
   report.viewports.push({width,height,cases,shots,requests:requests.filter(u=>/babylon/i.test(u)),errors});
  }catch(e){report.failures.push({width,height,error:String(e.stack??e),shots,errors,cases});await shot('failure').catch(()=>{});throw e}finally{await ctx.close();await write()}
 }
 console.log('PASS built entry opt-in dual renderer, touch/pause, explicit fallback and reload');
}finally{await write();await browser.close();await new Promise(r=>server.close(r))}
