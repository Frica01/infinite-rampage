import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright-core';
const base=process.env.SOUL_BASE??'http://127.0.0.1:18093',out='soul-evidence';
await mkdir(out,{recursive:true});const sha=b=>createHash('sha256').update(b).digest('hex');
const stats=s=>{assert(s.length&&s.every(x=>Number.isFinite(x)&&x>=0));const a=s.slice().sort((a,b)=>a-b),q=p=>a[Math.ceil(a.length*p)-1];return {n:a.length,p50:q(.5),p95:q(.95),p99:q(.99),max:a.at(-1),over250:a.filter(x=>x>250).length}};
const report={commit:process.env.GITHUB_SHA??null,limits:'Real natural simulation clock, real touch controls, read-only nearest-threat scripted player; not human playtest or hardware GPU. Performance includes gameplay and screenshot/test automation overhead. No state injection, no time acceleration.',cases:[],budget:{p95Ms:50,maxMs:250}};
let browser;
try{
 assert.equal((await(await fetch(base+'/healthz')).text()).trim(),'ok');
 browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});report.browser=browser.version();
 for(const [width,height] of [[844,390],[390,844]]){
  const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:true,hasTouch:true}),page=await ctx.newPage(),rec={width,height,errors:[],shots:[],touches:[],observed:[]};report.cases.push(rec);page.on('pageerror',e=>rec.errors.push(String(e)));
  const read=()=>page.evaluate(()=>window.__soul.read());
  const shot=async name=>{const file=width+'x'+height+'-'+name+'.png',b=await page.screenshot({path:out+'/'+file});rec.shots.push({file,sha256:sha(b),at:(await read()).elapsed})};
  try{
   const boot=Date.now();await page.goto(base+'/');await page.waitForFunction(()=>window.__soul?.read().ready,undefined,{timeout:45000});rec.coldMs=Date.now()-boot;await shot('menu');
   rec.menu=await read();assert(rec.menu.stats.heroTriangles>0,'actual hero geometry count missing');assert(rec.menu.laneScreens.every(q=>q.x>8&&q.x<width-8&&q.y>0&&q.y<height-15),'hero foot projections outside visible screen');
   rec.gpu=await page.evaluate(()=>{const gl=document.querySelector('#world').getContext('webgl2'),e=gl.getExtension('WEBGL_debug_renderer_info');return e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)});
   await page.locator('#start').tap();await page.waitForFunction(()=>window.__soul.read().phase==='play');const deadline=Date.now()+210000;let next=0,paused=false,castShot=false,crowd=false,boss=false,early=false,lastCast=0,castCheck=false;
   while(Date.now()<deadline){const s=await read();if(s.phase==='end')break;
    if(s.phase!=='play')throw Error('unexpected phase '+s.phase);
    if(!paused&&s.elapsed>=3){await page.locator('#pause').tap();await page.waitForFunction(()=>window.__soul.read().phase==='pause');const a=await read();await page.waitForTimeout(650);const b=await read();assert.equal(a.elapsed,b.elapsed);assert.equal(a.defense,b.defense);rec.pause={before:a.elapsed,after:b.elapsed};await page.locator('#start').tap();paused=true;continue}
    if(s.casts>lastCast){lastCast=s.casts;castCheck=true}
    if(castCheck&&!castShot&&s.elapsed-s.castAt>=.62&&s.elapsed-s.castAt<.91){await shot('thunder');castShot=true;castCheck=false}
    if(!early&&s.elapsed>=5&&s.enemies.length){await shot('early');early=true}
    if(!crowd&&s.enemies.length>=5&&s.elapsed>=18){await shot('crowd');crowd=true}
    if(!boss&&s.enemies.some(e=>e.kind===2)){await shot('boss');boss=true}
    if(s.elapsed>=next){next=s.elapsed+.35;const e=s.enemies.slice().sort((a,b)=>a.z/[.117,.099,.076][a.kind]-b.z/[.117,.099,.076][b.kind])[0];if(e&&e.lane!==s.lane){const q=s.laneScreens.find(x=>x.lane===e.lane);assert(q.x>0&&q.x<width);await page.touchscreen.tap(q.x,height*.57);const after=await read();rec.touches.push({at:s.elapsed,from:s.lane,target:e.lane,after:after.lane})}
     const a=await read();if(a.energy===100&&(a.enemies.some(e=>e.kind===2)||a.enemies.length>=5||a.enemies.some(e=>e.z<.18))&&!await page.locator('#thunder').isDisabled()){await page.locator('#thunder').tap();rec.observed.push({type:'castTap',at:a.elapsed,energy:a.energy,live:a.enemies.length})}
    }
    await page.waitForTimeout(75);
   }
   rec.end=await read();assert.equal(rec.end.phase,'end');assert.equal(rec.end.stats.renderer,'187');assert(rec.touches.some(t=>t.after!==t.from));assert(rec.end.casts>0&&rec.end.audio.calloutCount>0);assert(rec.end.audio.calloutReady===2);assert(rec.end.audio.skillEffects.some(x=>x.type==='airstrike'&&Math.abs(x.duration-2.18)<.005));assert(rec.end.audio.skillEffects.some(x=>x.type==='playerBlink'&&Math.abs(x.duration-.66)<.005));assert(rec.end.audio.calloutPlaying===0&&rec.end.audio.voices===0,'end audio not released');assert(rec.end.maxLive>=5);assert(rec.end.bossDead&&rec.end.result==='win'&&rec.end.elapsed===60,'natural journey did not win 60-second trial');await shot('result');
   const samples=await page.evaluate(()=>window.__soul.samples());rec.samples=samples;assert.equal(samples.raf.length,samples.cpu.length);rec.rafStats=stats(samples.raf);rec.cpuStats=stats(samples.cpu);rec.longFrames=samples.raf.flatMap((ms,i)=>ms>250?[{index:i,raf:ms,sameIndexCpu:samples.cpu[i],previousCpu:i?samples.cpu[i-1]:null}]:[]);rec.perfPass=rec.rafStats.p95<=report.budget.p95Ms&&rec.rafStats.over250===0;
   const before=rec.end.resources;await page.locator('#start').tap();await page.waitForFunction(()=>window.__soul.read().phase==='play'&&window.__soul.read().elapsed>.2);rec.retry=await read();assert(rec.retry.round===2&&rec.retry.kills===0&&rec.retry.defense===10&&rec.retry.casts===0);assert.equal(rec.retry.resources.geometry,before.geometry);assert.equal(rec.retry.resources.textures,before.textures);await shot('retry');assert.deepEqual(rec.errors,[]);
  }finally{await ctx.close();await writeFile(out+'/browser-report.json',JSON.stringify(report,null,2))}
 }
 report.functionalPass=true;report.performancePass=report.cases.every(x=>x.perfPass);assert(report.performancePass,'predeclared software performance screen not met');report.pass=true;
}catch(e){report.error=String(e.stack??e);throw e}
finally{await browser?.close();await writeFile(out+'/browser-report.json',JSON.stringify(report,null,2))}
