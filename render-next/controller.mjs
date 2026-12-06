// Normal built entry, no experiment server, no alternate simulation or save.
export function installRendererChoice(bridge){
 const select=document.getElementById('rendererChoice'),status=document.getElementById('rendererChoiceStatus'),hud=document.getElementById('rendererBattleStatus');
 if(!select||!status||!hud)return;
 const original=bridge.original(),originalCanvas=document.getElementById('scene3d'),foreground=document.getElementById('game'),oldDisplay=originalCanvas.style.display;
 let current=null,canvas=null,mode='original',busy=false,token=0,originalFault=bridge.fault(),closed=[],reason='',nativeCalls=0,baseline=0;
 const native=original?.render?.bind(original);
 // Count real original facade calls while the preview is selected.
 if(native)original.render=(...args)=>{nativeCalls++;return native(...args)};
 const labels={original:'经典模式',three:'Three.js 预览',babylon:'Babylon.js 预览',native:'Babylon 原生 · 茅山实验'};
 function message(value){status.textContent=value;hud.textContent=value;hud.hidden=mode==='original'&&!reason}
 function dispose(preview,target){
  try{const evidence=preview?.dispose();if(evidence){closed.push(evidence);if(closed.length>12)closed.shift()}}
  catch(error){reason='资源释放异常：'+String(error);try{target?.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext()}catch{}}
  finally{target?.remove()}
 }
 function restore(detail=''){
  token++;const old=current,target=canvas;current=null;canvas=null;mode='original';reason=detail;
  bridge.restore(original,originalFault);originalCanvas.style.display=oldDisplay;
  select.value='original';dispose(old,target);
  message(reason?'已回退经典 · '+reason:labels.original);
 }
 function fallback(detail,state,time,active){
  restore(detail);
  if(!bridge.reason())original?.render(state,time,active);
 }
 async function change(name){
  if(busy||bridge.phase()!=='menu'||!Object.hasOwn(labels,name)){select.value=mode;return}
  if(name===mode){select.value=mode;return}
  if(name==='original'){restore();return}
  busy=true;select.disabled=true;
  const ticket=++token;let nextCanvas,prepared,nextError='';
  message('正在准备 '+labels[name]+'…');
  try{
   const prepare=name==='native'?(async(_name,canvas,bridge,fallback)=>(await import('../possibility-babylon-native.mjs')).prepareNative(canvas,bridge,fallback)):(await import('./runtime.mjs')).prepare;
   if(ticket!==token||bridge.phase()!=='menu')throw Error('已进入战斗，本次切换取消');
   nextCanvas=document.createElement('canvas');nextCanvas.id='nextScene3d-pending';nextCanvas.setAttribute('aria-hidden','true');nextCanvas.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;visibility:hidden';
   foreground.before(nextCanvas);
   const candidateCanvas=nextCanvas;
   prepared=await prepare(name,candidateCanvas,bridge,(detail,state,time,active)=>{
    if(current&&canvas===candidateCanvas)fallback(detail,state,time,active);else nextError=detail;
   });
   if(ticket!==token||bridge.phase()!=='menu')throw Error('已进入战斗，本次切换取消');
   prepared.facade.render(null,bridge.time(),false);
   if(nextError||!prepared.report()?.calls)throw Error(nextError||'引擎未就绪');
   if(mode==='original')originalFault=bridge.fault();
   const old=current,target=canvas;current=prepared;canvas=nextCanvas;prepared=null;nextCanvas=null;
   canvas.id='nextScene3d';mode=name;reason='';baseline=nativeCalls;bridge.bind(current.facade);originalCanvas.style.display='none';select.value=mode;
   // Bind before retiring the old context; a disposal failure must not lose the classic fallback.
   dispose(old,target);message(labels[mode]+' · 动态LOD'+(reason?' · '+reason:''));
   const selected=current,selectedCanvas=canvas;
   selectedCanvas.addEventListener('webglcontextlost',event=>{event.preventDefault();if(current===selected)restore('图形上下文中断')});
  }catch(error){dispose(prepared,nextCanvas);select.value=mode;reason=String(error);message(labels[mode]+' · 切换未完成：'+reason)}
  finally{busy=false;select.disabled=false}
 }
 select.value='original';select.addEventListener('change',()=>{void change(select.value)});
 message(labels.original);
 // Diagnostic snapshots are read-only. No test state or gameplay actions are exposed here.
 globalThis.rampageRendererChoice=Object.freeze({read:()=>({mode,busy,reason,nativeDelta:mode==='original'?null:nativeCalls-baseline,report:current?.report()??null,closed:closed.slice()})});
 addEventListener('pagehide',event=>{if(!event.persisted&&current)restore()});
}
