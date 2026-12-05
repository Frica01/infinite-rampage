import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright-core';
import {stats} from '../experiments/godlike-VII/lod.mjs';
const engine=process.env.ENGINE??'three',width=Number(process.env.WIDTH??844),height=width===844?390:375,dpr=width===844?2.5:1;
assert(['three','babylon'].includes(engine)&&[844,667].includes(width));
const root=resolve('dist'),out=resolve('tests/ultra-hd-I-evidence'),sha=b=>createHash('sha256').update(b).digest('hex');
await mkdir(out,{recursive:true});
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.glb':'model/gltf-binary'};
const server=createServer(async(req,res)=>{try{const url=new URL(req.url,'http://localhost'),p=resolve(root,'.'+(url.pathname==='/'?'/index.html':url.pathname));if(!p.startsWith(root+sep))return res.writeHead(403).end();const b=await readFile(p);res.writeHead(200,{'Content-Type':mime[extname(p)]??'application/octet-stream'}).end(b)}catch{res.writeHead(404).end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
let ctx,page;
async function freshPage(){
 if(ctx)await ctx.close();
 ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:dpr,isMobile:true,hasTouch:true});
 await ctx.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;window.__uhdAA=false;HTMLCanvasElement.prototype.getContext=function(type,options){if(type==='webgl2'&&this.id==='nextScene3d-pending'&&options)options={...options,antialias:window.__uhdAA};return get.call(this,type,options)}});
 page=await ctx.newPage();page.on('pageerror',e=>errors.push(String(e)));
}
const errors=[],shots=[],scenarios=[],report={commit:process.env.GITHUB_SHA??null,browser:browser.version(),engine,width,height,dpr,qualityAudit:[],scenarios,shots,errors,failures:[],note:'Actual normal build; frozen controlled game state, full draw+drawBanner, seeded fixture only, software WebGL; no hardware FPS/GPU/VRAM claim.'};
const write=()=>writeFile(resolve(out,'report.json'),JSON.stringify(report,null,2));
const read=()=>page.evaluate(()=>rampageRendererChoice.read());
const settings=async()=>{await page.locator('#lobbyTab-settings').tap();await page.locator('#rendererChoice').scrollIntoViewIfNeeded()};
async function choose(name){await page.locator('#rendererChoice').selectOption(name);await page.waitForFunction(e=>{const x=rampageRendererChoice.read();return !x.busy&&x.mode===e&&(e==='original'||x.report?.calls>0)},name,{timeout:90000})}
const photo=async name=>{const file=name+'.png',b=await page.screenshot({path:resolve(out,file),scale:'css'});shots.push({file,sha256:sha(b),kind:'composited-css'})};
const raw=async(name,id)=>{const uri=await page.evaluate(id=>document.getElementById(id).toDataURL('image/png'),id),b=Buffer.from(uri.split(',')[1],'base64'),file=name+'.png';assert.equal(b.subarray(1,4).toString(),'PNG');await writeFile(resolve(out,file),b);const w=b.readUInt32BE(16),h=b.readUInt32BE(20);shots.push({file,sha256:sha(b),kind:id==='game'?'foreground':'actual-gl-canvas',width:w,height:h});return {file,sha256:sha(b),width:w,height:h}};
const snapshot=()=>page.evaluate(()=>({phase,t:s.t,world:s.world,x:s.x,lane:s.lane,hp:s.hp,defense:s.defense,kills:s.kills,coins:s.coins,weapon:s.weapon,quality:s.quality,army:s.army,gates:s.gates.map(g=>[g.z,g.ids,g.used??false]),enemies:s.enemies.map(e=>[e.kind,e.lane,e.z,e.hp,e.shield,e.elite]),storage:Object.entries(localStorage).sort()}));
const dimensions=()=>page.evaluate(()=>{const c=document.getElementById('nextScene3d'),gl=c.getContext('webgl2');return {dpr:devicePixelRatio,css:[innerWidth,innerHeight],scale:D,canvas:[c.width,c.height],gl:[gl.drawingBufferWidth,gl.drawingBufferHeight],foreground:[canvas.width,canvas.height],antialias:gl.getContextAttributes().antialias,samples:gl.getParameter(gl.SAMPLES),sampleBuffers:gl.getParameter(gl.SAMPLE_BUFFERS),renderer:rampageRendererChoice.read().report?.gpu}});
const gate=(a,b,c)=>({within:b.raf.p95<=Math.max(a.raf.p95,c.raf.p95)*1.05+1&&b.raf.p99<=Math.max(a.raf.p99,c.raf.p99)*1.05+1&&b.raf.over100<=Math.max(a.raf.over100,c.raf.over100)+1&&b.cpu.p95<=Math.max(a.cpu.p95,c.cpu.p95)*1.05+1,aaAvailable:b.dimensions.antialias&&b.dimensions.samples>0&&b.dimensions.sampleBuffers>0,decision:'visual review and all shards required; never auto-activate'});
async function boot(){
 await freshPage();
 await page.goto('http://127.0.0.1:'+server.address().port+'/');await page.waitForFunction(()=>window.rampageRendererChoice&&document.querySelector('#bootScreen')?.dataset.state==='ready'&&!document.getElementById('endless').disabled,undefined,{timeout:90000});
 // Observe the actual complete Canvas gateVisual path, not the classic veil-only counter.
 // Test-only instrumentation forwards every original draw call and restores all methods.
 await page.evaluate(()=>{
  const original=gateVisual;window.__uhdGateEvidence=[];
  gateVisual=function(...args){
   const [context,,g,i,,, ,bad,,labelOnly]=args;
   const methods=['fillRect','stroke','fillText','strokeText'],saved=methods.map(k=>({k,own:Object.hasOwn(context,k),fn:context[k]}));
   const entry={id:g.ids[i],lane:i-1,bad:!!bad,labelOnly,fillRect:0,stroke:0,fillText:0,strokeText:0};
   for(const {k,fn} of saved)context[k]=function(...v){entry[k]++;return fn.apply(this,v)};
   try{return original.apply(this,args)}finally{
    for(const {k,own,fn} of saved){if(own)context[k]=fn;else delete context[k]}
    window.__uhdGateEvidence.push(entry);
   }
  };
 });
 await page.evaluate(()=>document.fonts.ready.then(()=>true));
}
try{
 await boot();
 await settings();await choose(engine);
 for(const q of ['low','medium','high']){await page.locator('#qualitySetting').selectOption(q);await page.waitForFunction(q=>rampageRendererChoice.read().report?.quality===q,q);const d=await dimensions();const expected=Math.min(dpr,{low:.75,medium:1.5,high:2}[q],Math.sqrt({low:2073600,medium:3110400,high:4147200}[q]/(width*height)));assert.equal(d.scale,expected);assert.deepEqual(d.gl,[Math.floor(width*expected),Math.floor(height*expected)]);assert.deepEqual(d.gl,d.foreground);assert.equal(d.antialias,false);report.qualityAudit.push({quality:q,...d});await photo('quality-'+q)}
 await choose('original');await page.locator('#qualitySetting').selectOption('medium');await write();
 for(const count of [24,140]){
  const scenario={count,world:count===24?'neon':'town',runs:[],decisions:{}};scenarios.push(scenario);const arms=[['A1',false,1.5],['AA',true,1.5],['A2',false,1.5],...(dpr>1.5?[['RES',false,2],['A3',false,1.5]]:[])];
  let baseline=null;
  for(const [arm,aa,scale] of arms){
   // Each arm starts with the same clean document, Canvas backing store and readback history.
   // Retain A/B/A order within one browser, not a different quality/renderer initialization path.
   await boot();await settings();await choose('original');
   await page.evaluate(({aa,scale})=>{window.__uhdAA=aa;graphicsPresets.medium.scale=scale;resize()},{aa,scale});
   await page.locator('#qualitySetting').selectOption('medium');
   await page.locator('#themeSetting').selectOption(count===140?'maoshan':'classic');await choose(engine);
   await page.evaluate(count=>{
    const random=Math.random;let seed=12345;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    try{start('endless');phase='pause';s.t=9;s.world=count===24?1:0;s.role=0;s.weapon=3;s.quality=2;s.enemies=[];s.defeated=[];s.bullets=[];s.hostile=[];s.loot=[];s.gates=[{z:.45,ids:[0,1,2,9],born:8,reveal:1}];s.banner=null;s.army=[1,0,0,0,0,0,0,0];s.team=1;s.support=[];s.supportIncoming=[];
     const kinds=[0,1,2,3,4,5,6,7,9,10,11,12,13,14];for(let i=0;i<count;i++){const z=.18+(i%28)*.027;enemy(false,kinds[i%kinds.length],i%4-1,z,false,false,false,false,true);const e=s.enemies.at(-1);e.elite=false;e.hp=e.max=1000;e.shot=100;e.hit=0}
     if(s.enemies.length!==count)throw Error('fixture crowd cap');s.x=.5;s.lane=0;document.getElementById('overlay').hidden=true;document.getElementById('sortieGuide').hidden=true;draw(0);drawBanner();
    }finally{Math.random=random}
   },count);
   await page.evaluate(()=>document.fonts.ready.then(()=>true));
   await page.waitForTimeout(350);const frozen=await snapshot(),d=await dimensions(),run={arm,requestedAA:aa,requestedScale:scale,dimensions:d,stateHash:sha(JSON.stringify(frozen)),foregroundContext:await page.evaluate(()=>({attributes:ctx.getContextAttributes?.(),fontStatus:document.fonts.status,transform:[ctx.getTransform().a,ctx.getTransform().d],projection:s.gates.flatMap(g=>g.ids.map((_,i)=>[renderer.project(i-1-.44,g.z,0),renderer.project(i-1+.44,g.z,2.13)]))}))};scenario.runs.push(run);await write();
   const expected=Math.min(dpr,scale,Math.sqrt(3110400/(width*height)));assert.equal(d.scale,expected);assert.deepEqual(d.gl,[Math.floor(width*expected),Math.floor(height*expected)]);assert.deepEqual(d.gl,d.canvas);assert.deepEqual(d.gl,d.foreground);if(!aa){assert.equal(d.antialias,false);assert.equal(d.samples,0)}
   // Read state only. Global game RAF remains in pause and does not advance simulation.
   const v=await page.evaluate(async()=>{const raw=[],cpu=[],triangles=[],calls=[],native=[],gateCounts=[],veilCounts=[],gateDraws=[],sizes=[];let last;
    for(let i=0;i<16+120+1;i++){const now=await new Promise(requestAnimationFrame);if(i>=17)raw.push(now-last);window.__uhdGateEvidence=[];const a=performance.now();draw(0);drawBanner();const r=rampageRendererChoice.read();if(i>=17){cpu.push(performance.now()-a);triangles.push(r.report?.triangles);calls.push(r.report?.calls);native.push(r.nativeDelta);const observed=window.__uhdGateEvidence;gateCounts.push(observed.filter(g=>g.labelOnly===false&&g.fillRect>0&&g.stroke>0&&g.fillText>0&&g.strokeText>0).length);veilCounts.push(foregroundGateCount);gateDraws.push(observed);sizes.push([r.report?.bufferWidth,r.report?.bufferHeight])}last=now}
    return {raw,cpu,triangles,calls,native,gateCounts,veilCounts,gateDraws,sizes,read:rampageRendererChoice.read(),foreground:document.getElementById('game').toDataURL('image/png')}
   });
   // Persist measurements before any validation can throw.
   const name=count+'-'+arm;run.raw=v.raw;run.cpuRaw=v.cpu;run.raf=v.raw.length&&v.raw.every(x=>Number.isFinite(x)&&x>=0)?stats(v.raw):null;run.cpu=v.cpu.length&&v.cpu.every(x=>Number.isFinite(x)&&x>=0)?stats(v.cpu):null;run.triangles=v.triangles;run.calls=v.calls;run.native=v.native;run.gates=v.gateCounts;run.veilCounts=v.veilCounts;run.gateDraws=v.gateDraws;run.sizes=v.sizes;run.actual=v.read.report;run.foregroundHash=sha(Buffer.from(v.foreground.split(',')[1],'base64'));
   // Exclude storage settings and fixture-initialization side effects from cross-arm gameplay identity; per-arm snapshot above includes storage.
   const {storage,...logical}=frozen;run.logicalHash=sha(JSON.stringify(logical));
   await photo(name);run.glImage=await raw(name+'-gl','nextScene3d');run.foregroundImage=await raw(name+'-foreground','game');run.foregroundReadbackStable=run.foregroundImage.sha256===run.foregroundHash;await write();
   assert.equal(v.raw.length,120);assert(v.raw.every(x=>x>0&&Number.isFinite(x)));assert.equal(v.cpu.length,120);assert(v.cpu.every(x=>x>=0&&Number.isFinite(x)));assert.equal(v.read.mode,engine);assert(v.native.every(n=>n===0));assert(v.triangles.every(n=>n===v.read.report.expectedTriangles));assert(v.sizes.every(x=>x[0]===d.gl[0]&&x[1]===d.gl[1]));
   assert(v.gateCounts.every(n=>n===4),'actual four complete Canvas gates must draw');assert(v.veilCounts.every(n=>n===0),'preview must use full Canvas path, not classic veil');assert(v.gateDraws.every(row=>row.length===4&&JSON.stringify(row.map(g=>g.id))==='[0,1,2,9]'&&row.filter(g=>g.bad).length===1),'mandatory negative gate and all four identities');assert.deepEqual(await snapshot(),frozen);
   assert.deepEqual([run.glImage.width,run.glImage.height],d.gl);assert.deepEqual([run.foregroundImage.width,run.foregroundImage.height],d.foreground);
   // Record disposal even if a subsequent cross-arm parity assertion fails.
   await page.evaluate(()=>menu());await settings();await choose('original');const closed=(await read()).closed.at(-1);assert(closed?.contextLost);assert.equal(closed.after.Buffer,0);run.disposed=closed;await write();
   if(!baseline)baseline=run;else{assert.equal(run.logicalHash,baseline.logicalHash);assert.equal(run.actual.expectedTriangles,baseline.actual.expectedTriangles);assert.deepEqual(run.actual.summary,baseline.actual.summary);assert.equal(run.gates[0],baseline.gates[0]);assert.deepEqual(run.foregroundContext.projection,baseline.foregroundContext.projection,'gate projection changed');if(scale===1.5){assert.deepEqual(run.dimensions.gl,baseline.dimensions.gl);assert.equal(run.foregroundHash,baseline.foregroundHash,'foreground changed at same resolution')}}
   if(arm==='A2'||arm==='A3')run.restoredRawPNG=run.glImage.sha256===baseline.glImage.sha256; // Independently inspect pixel restoration; no fabricated image hash equality.
   await write();
  }
  const [a,b,c,res,a3]=scenario.runs;scenario.decisions.AA=gate(a,b,c);if(res)scenario.decisions.RES=gate(c,res,a3);await write();
 }
 assert.deepEqual(errors,[]);console.log('PASS UHD I measurement, parity and lifecycle; candidate decisions require real visual review');
}catch(e){report.failures.push(String(e.stack??e));await photo('failure').catch(()=>{});throw e}finally{await write();if(ctx)await ctx.close();await browser.close();await new Promise(r=>server.close(r))}
