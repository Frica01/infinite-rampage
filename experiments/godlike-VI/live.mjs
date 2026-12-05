// Loaded only by the dedicated localhost experiment server, never by production Vite.
import {createBattleView} from '/source/battle-view.mjs';
import {createAssets,capture,frameEvidence} from './frame.mjs';
import {createAdapter} from './adapter.mjs';
const assets=createAssets();
const wait=ms=>new Promise(r=>setTimeout(r,ms));
while(typeof renderer==='undefined'||typeof phase==='undefined'||!document.querySelector('#bootScreen')?.hidden)await wait(100);
const original=renderer;
if(!original)throw Error('original WebGL renderer unavailable');
const native=original.render.bind(original),source=document.getElementById('scene3d'),foreground=document.getElementById('game');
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
 if(adapter){const evidence=adapter.dispose();if(evidence)closed.push(evidence);if(closed.length>12)closed.shift()}
 adapter=null;canvas?.remove();canvas=null;view=null;previous=null;last=null;report=null;mode='original';
}
function render(state,time,active){
 native(state,time,active);
 if(!adapter)return;
 try{
  if(source.style.visibility==='hidden'||original.lost){canvas.style.visibility='hidden';return}
  const w=innerWidth,h=innerHeight;
  if(previous!==state){adapter.clear();previous=state}
  view.update(state,time,w,h,state?combatShake(state,time):0);
  const town=globalThis.rampageTheme?.town(state)===true;
  const frame=capture(state,time,{world:selectedWorld(),maoshan:town||globalThis.rampageTheme?.forRun(state)==='maoshan',low:matchMedia('(prefers-reduced-motion: reduce)').matches,formation:formationOffset,gateColor});
  // Only the town backdrop follows the actual town rule; hero theme is independent.
  if(frame.theme==='town'&&!town&&state&&globalThis.rampageTheme?.forRun(state)==='maoshan'){
   // capture already records actual theme; this isolated visual intentionally uses town for Maoshan.
  }
  const started=performance.now();
  report={...adapter.draw(frame,assets(frame.theme,frame.low),view,w,h),submitMs:performance.now()-started,sequence:++sequence,sourceTime:state?.t??null,sourcePhase:phase};
  last=frame;
  canvas.style.visibility='visible';
 }catch(e){error=String(e);close();status.textContent='实验异常 · 原版'}
}
original.render=render;
const observer=new MutationObserver(()=>{if(canvas&&(source.style.visibility==='hidden'||original.lost))canvas.style.visibility='hidden'});
observer.observe(source,{attributes:true,attributeFilter:['style']});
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
  status.textContent='实验 · '+name;render(s,s?.t??ambient,false);
  if(error)throw Error(error);
 }catch(e){error=String(e);close();throw e}finally{busy=false;controlsUpdate()}
}
globalThis.godlikeLive={enable,read:()=>({mode,error,report,summary:last?.summary??null,closed:[...closed]}),frame:()=>last?frameEvidence(last):null,original:()=>original.stats?.(),draw:()=>render(s,s?.t??ambient,false)};
addEventListener('pagehide',()=>{clearInterval(controlTimer);observer.disconnect();original.render=native;close()},{once:true});
