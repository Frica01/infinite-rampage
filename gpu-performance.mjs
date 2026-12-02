// Presentation only: no synchronous GPU waits and no simulation dependencies.
export function farLodEligible(e,quality,wasFar,enemyCount){
 if(e.dead||e.boss||e.nest||e.rangedCast||e.cast||e.impact||e.blinkCast||e.extremeVanguard||e.shield>0||e.elite||e.mutation||e.rareHunt||e.kind>=9||['windup','dash','armed'].includes(e.melee?.state))return false
 if(quality==='high'&&enemyCount<(wasFar?55:65)||quality==='medium'&&enemyCount<(wasFar?35:45))return false
 const enter=quality==='high'?1.28:quality==='medium'?1.17:1.08
 const exit=quality==='high'?1.16:quality==='medium'?1.05:.99
 return e.z>=(wasFar?exit:enter)
}
// Only camera offset eases; the hero model and collision remain at the real blink destination.
export function blinkCameraLane(state,time){
 const x=state?.x??0,fx=state?.playerBlinkFX;
 if(!fx||!Number.isFinite(time-fx.at)||time<fx.at||time-fx.at>=.16)return x;
 const q=Math.max(0,Math.min(1,(time-fx.at)/.16)),ease=q*q*(3-2*q);
 return x+(fx.from-fx.to)*(1-ease);
}
export function adaptiveQuality(selected,pressure){
 return pressure<.83?'low':selected==='high'&&pressure<.95?'medium':selected
}
export function nextRenderPressure(pressure,stableWindows,{average,budget,longFrames,cpuMs,gpuMs}){
 if(average>budget*1.22||longFrames>=5||(gpuMs!=null&&gpuMs>budget*1.15))return {pressure:Math.max(.62,+(pressure-.12).toFixed(2)),stableWindows:0}
 if(average<budget*1.08&&longFrames<=1&&cpuMs<budget*.55&&(gpuMs==null||gpuMs<budget*.75)){
  if(++stableWindows>=3)return {pressure:Math.min(1,+(pressure+.04).toFixed(2)),stableWindows:0}
  return {pressure,stableWindows}
 }
 return {pressure,stableWindows:0}
}
// Optional timer: bounded pending queries, only read available results, no finish().
export function createGpuTimer(gl){
 let ext=null
 try{ext=gl.getExtension('EXT_disjoint_timer_query_webgl2')}catch{}
 let pending=[],active=null,frame=0,ms=null,samples=0,lastSample=-Infinity
 function reset(lost=false){
  if(!lost&&ext){
   if(active){try{gl.endQuery(ext.TIME_ELAPSED_EXT)}catch{};try{gl.deleteQuery(active)}catch{}}
   for(const item of pending)try{gl.deleteQuery(item.query)}catch{}
  }
  active=null;pending=[];frame=0;ms=null;samples=0;lastSample=-Infinity
 }
 function disable(){reset();ext=null}
 function poll(){
  if(!ext)return
  frame++
  if(!pending.length)return
  try{
   if(gl.getParameter(ext.GPU_DISJOINT_EXT)){reset();return}
   // A stuck driver must not hold all three slots forever. Fall back for this context.
   if(frame-pending[0].at>180){disable();return}
   while(pending.length&&gl.getQueryParameter(pending[0].query,gl.QUERY_RESULT_AVAILABLE)){
    const q=pending.shift().query
    let value
    try{value=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6}finally{gl.deleteQuery(q)}
    if(Number.isFinite(value)&&value>=0&&value<=1000){ms=ms===null?value:ms*.75+value*.25;samples++;lastSample=frame}
   }
  }catch{disable()}
 }
 function begin(){
  if(!ext||active||pending.length>=3||frame%6!==0)return
  try{
   if(gl.getQuery?.(ext.TIME_ELAPSED_EXT,gl.CURRENT_QUERY))return
   const q=gl.createQuery();if(!q)return
   try{gl.beginQuery(ext.TIME_ELAPSED_EXT,q);active=q}catch(error){gl.deleteQuery(q);throw error}
  }catch{disable()}
 }
 function end(){
  if(!ext||!active)return
  try{gl.endQuery(ext.TIME_ELAPSED_EXT);pending.push({query:active,at:frame});active=null}catch{disable()}
 }
 function stats(){return {gpuTimerSupported:!!ext,gpuMs:frame-lastSample<=90&&ms!==null?+ms.toFixed(2):null,gpuSamples:samples,gpuPending:pending.length}}
 return {poll,begin,end,reset,stats}
}
