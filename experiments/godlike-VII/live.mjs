// Loaded only by the dedicated localhost experiment server, never by production Vite.
import {createBattleView} from '/source/battle-view.mjs';
import {createAssets,capture,frameEvidence} from './frame.mjs';
import {createAdapter} from './adapter.mjs';
import {makeLOD,comparePixels,stats} from './lod.mjs';
const assets=createAssets();
const wait=ms=>new Promise(r=>setTimeout(r,ms));
while(typeof renderer==='undefined'||typeof phase==='undefined'||!document.querySelector('#bootScreen')?.hidden)await wait(100);
const original=renderer;
if(!original)throw Error('original WebGL renderer unavailable');
const native=original.render.bind(original),source=document.getElementById('scene3d'),foreground=document.getElementById('game'),sourceDisplay=source.style.display;
let nativeCalls=0,nativeGL=0,baselineNative=0,baselineGL=0,policy='A',lod=null,lodTheme=null,baselinePixels=null;
original.render=(...a)=>{nativeCalls++;return native(...a)};
const sourceGL=source.getContext('webgl2');if(!sourceGL)throw Error('original WebGL2 unavailable');
for(const key of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){const f=sourceGL[key].bind(sourceGL);sourceGL[key]=(...a)=>{nativeGL++;return f(...a)}}
let adapter=null,canvas=null,view=null,previous=null,last=null,report=null,mode='original',error=null,sequence=0,closed=[];
let busy=false;
const controls=document.createElement('div');controls.id='godlike-controls';
const controlBase='background:#0d2236ed;color:white;padding:6px;border-radius:8px;display:flex;gap:5px;align-items:center;flex-wrap:wrap;font:12px system-ui;box-sizing:border-box';
const menuStyle=controlBase+';position:fixed;bottom:8px;left:8px;z-index:10000',pauseStyle=controlBase+';position:static;width:100%;margin:8px 0 0;justify-content:center';
const overlay=document.getElementById('overlay'),roundActions=overlay.querySelector('.roundActions');controls.style.cssText=menuStyle;
const status=document.createElement('span');status.textContent='实验视图';controls.append(status);
const buttons=[];
for(const [name,label] of [['original','原版'],['three','Three'],['babylon','Babylon']]){
 const b=document.createElement('button');b.type='button';b.dataset.engine=name;b.textContent=label;b.style.cssText='min-height:44px;padding:4px 9px;border:1px solid #65879d;border-radius:6px;background:#15364a;color:white';b.onclick=()=>{enable(name).catch(e=>{error=String(e);status.textContent='已回退原版'})};buttons.push(b);controls.append(b);
}
document.body.append(controls);
function close(){
 renderer=original;source.style.display=sourceDisplay;
 if(adapter){const evidence=adapter.dispose();if(evidence)closed.push(evidence);if(closed.length>12)closed.shift()}
 adapter=null;canvas?.remove();canvas=null;view=null;previous=null;last=null;report=null;mode='original';lod=null;lodTheme=null;baselinePixels=null;policy='A';
}
const exclusive=()=>({nativeDelta:nativeCalls-baselineNative,glDelta:nativeGL-baselineGL,selected:renderer===facade,sourceHidden:source.style.display==='none'});
function render(state,time,active){
 if(!adapter)return original.render(state,time,active);
 try{
  const w=innerWidth,h=innerHeight,started=performance.now();
  if(previous!==state){adapter.clear();previous=state;lod=null;lodTheme=null}
  view.update(state,time,w,h,state?combatShake(state,time):0);
  const maoshan=globalThis.rampageTheme?.forRun(state)==='maoshan',low=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const theme=maoshan?'town':['city','neon','abyss','alien'][Math.max(0,Math.min(3,state?.world??selectedWorld()))];
  if(!lod||lodTheme!==theme+':'+low){lod=makeLOD(view,assets(theme,low));lodTheme=theme+':'+low}
  const frame=capture(state,time,{world:selectedWorld(),maoshan,low,formation:formationOffset,gateColor,enemyLOD:policy==='L'?lod.classify:undefined});
  const projectionMs=performance.now()-started,submit=performance.now();
  const result=adapter.draw(frame,assets(frame.theme,frame.low),view,w,h,policy!=='A');
  report={...result,engine:'godlike-'+mode,quality:globalThis.rampageGraphics?.preset??'medium',scale:1,bufferWidth:w,bufferHeight:h,policy,projectionMs,submitMs:performance.now()-submit,sequence:++sequence,sourceTime:state?.t??null,sourcePhase:phase,exclusive:exclusive()};
  last=frame;canvas.style.visibility='visible';
 }catch(e){error=String(e);close();status.textContent='实验异常 · 原版';return original.render(state,time,active)}
}
const facade={render,readiness:()=> 'ready',suspendTiming:()=>{},project:(...a)=>view.project(...a),projectHero:state=>view.project(state.x,.045,state.heroRide?2.15:1.95),stats:()=>report,get lost(){return !adapter||adapter.inspect().contextLost},worldEffects:false};
// The original renderer remains available for fallback, but its render() is not invoked by this path.
// Canvas foreground retains the original warnings, projectile/skill and gate cues.
function controlsUpdate(){
 // Pause controls belong to the dialog's scrollable normal flow, never a viewport-fixed overlay.
 const inPause=phase==='pause'&&!overlay.hidden;
 if(inPause&&controls.parentNode!==overlay){roundActions.before(controls);controls.style.cssText=pauseStyle}
 else if(!inPause&&controls.parentNode!==document.body){document.body.append(controls);controls.style.cssText=menuStyle}
 controls.style.display=phase==='menu'||inPause?'flex':'none';
 for(const b of buttons)b.disabled=busy;
}
const controlTimer=setInterval(controlsUpdate,150);
async function enable(name){
 if(busy)throw Error('switch in progress');busy=true;controlsUpdate();
 try{
  close();error=null;
  if(name==='original'){status.textContent='原版画面';return}
  canvas=document.createElement('canvas');canvas.id='godlike-preview';canvas.setAttribute('aria-hidden','true');canvas.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;visibility:hidden';
  foreground.before(canvas);view=createBattleView();adapter=await createAdapter(name,canvas);mode=name;
  canvas.addEventListener('webglcontextlost',()=>{if(renderer===facade&&canvas?.id==='godlike-preview'&&adapter?.inspect().contextLost){error='experimental context lost';close();status.textContent='已回退原版'}});
  baselineNative=nativeCalls;baselineGL=nativeGL;renderer=facade;source.style.display='none';
  status.textContent='实验 · '+name;render(s,s?.t??ambient,false);
  if(error)throw Error(error);
 }catch(e){error=String(e);close();throw e}finally{busy=false;controlsUpdate()}
}
const nextFrame=()=>new Promise(r=>requestAnimationFrame(r));
function assertExclusive(){const e=exclusive();if(!e.selected||!e.sourceHidden||e.nativeDelta||e.glDelta||!report||report.calls<=0||report.triangles!==report.expectedTriangles)throw Error('exclusive or draw parity failure '+JSON.stringify({e,report,error}))}
function setPolicy(p){if(!['A','U','L'].includes(p))throw Error('policy');policy=p;lod?.reset()}
async function sample(p,warm=16,n=120){
 if(phase!=='pause'||!adapter||document.hidden)throw Error('measurement requires visible frozen battle');
 setPolicy(p);const initial=s,t=s.t;const longTasks=[];let obs;
 if(globalThis.PerformanceObserver?.supportedEntryTypes?.includes('longtask')){obs=new PerformanceObserver(list=>{for(const e of list.getEntries())longTasks.push({start:e.startTime,duration:e.duration})});obs.observe({type:'longtask'})}
 for(let i=0;i<warm;i++){await nextFrame();render(s,t,false)}assertExclusive();
 const raw=[],cpu=[],projection=[],submit=[],buffers=[],uploads=[],skipped=[],calls=[],triangles=[],heapBefore=performance.memory?.usedJSHeapSize??null;
 let prior=await nextFrame(),start=prior;
 for(let i=0;i<n;i++){
  render(s,t,false);assertExclusive();if(s!==initial||s.t!==t||phase!=='pause')throw Error('frozen state changed');
  cpu.push(report.projectionMs+report.submitMs);projection.push(report.projectionMs);submit.push(report.submitMs);buffers.push(report.bufferBytes);uploads.push(report.uploads);skipped.push(report.skippedUploads);calls.push(report.calls);triangles.push(report.triangles);
  const now=await nextFrame();raw.push(now-prior);prior=now;
 }
 if(obs){for(const e of obs.takeRecords())longTasks.push({start:e.startTime,duration:e.duration});obs.disconnect()}
 return {policy:p,raw,cpu,projection,submit,buffers,uploads,skipped,calls,triangles,raf:stats(raw),cpuStats:stats(cpu),projectionStats:stats(projection),submitStats:stats(submit),longTasks:longTasks.filter(e=>e.start>=start),heapBefore,heapAfter:performance.memory?.usedJSHeapSize??null,report,elapsed:prior-start};
}
async function lifecycle(cycles=12){
 if(phase!=='pause'||!adapter)throw Error('lifecycle requires pause');
 setPolicy('U');const active=adapter,initialCanvas=canvas,rows=[];
 for(let i=0;i<cycles;i++){
  active.clear();const cleared=active.inspect();if(cleared.batches||cleared.capacity||cleared.contextLost||canvas!==initialCanvas||adapter!==active)throw Error('same-context clear failed');
  for(let j=0;j<4;j++){await nextFrame();render(s,s.t,false)}
  assertExclusive();rows.push({cycle:i,cleared,rebuilt:active.inspect(),triangles:report.triangles});
 }
 active.clear();const final=active.inspect();if(final.batches||final.capacity||final.contextLost||canvas!==initialCanvas)throw Error('final clear failed');
 return {rows,final,sameContext:adapter===active&&canvas===initialCanvas};
}
globalThis.godlikeVII={enable,read:()=>({mode,error,report,summary:last?.summary??null,closed:[...closed],exclusive:exclusive()}),frame:()=>last?frameEvidence(last):null,original:()=>original.stats?.(),draw:()=>render(s,s?.t??ambient,false),sample,lifecycle,pixelBaseline(){baselinePixels=adapter.pixels();return {width:baselinePixels.width,height:baselinePixels.height}},pixelCompare(){if(!baselinePixels)throw Error('no baseline');return comparePixels(baselinePixels,adapter.pixels())}};
addEventListener('pagehide',()=>{clearInterval(controlTimer);close();original.render=native},{once:true});
