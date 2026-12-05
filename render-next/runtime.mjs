import {createBattleView} from '../battle-view.mjs';
import {makeLOD} from '../experiments/godlike-VII/lod.mjs';
import {createAssets,capture,unsupported,HERO_SCALE} from './projection.mjs';
import {createAdapter} from './adapter.mjs';
import {createSupportVisuals} from '../support-visuals.mjs';
import {battleAssets} from '../battle-models.mjs';
import {bakeClassicMini} from './special-art.mjs';
const worlds=['city','neon','abyss','alien'];
export async function prepare(name,canvas,bridge,onFallback){
 const mini=bakeClassicMini(battleAssets.staticModel('ChibiEnemy8'));
 const adapter=await createAdapter(name,canvas),view=createBattleView(),assets=createAssets(mini);
 let lastState,themeKey,lod,report,closed=false;const support=createSupportVisuals(23);
 const render=(state,time,active)=>{
  if(closed)return;
  const maoshan=globalThis.rampageTheme?.forRun(state)==='maoshan',reason=unsupported(state,maoshan,!!mini);if(reason){onFallback(reason,state,time,active);return}
  try{
   const {width,height,scale}=bridge.viewport(),started=performance.now();
   if(state!==lastState){adapter.clear();support.reset();lastState=state;themeKey=null}
   view.update(state,time,width,height,state?bridge.shake(state,time):0);
   const low=matchMedia('(prefers-reduced-motion: reduce)').matches||bridge.quality()==='low';
   const world=state?.world??bridge.world(),theme=maoshan?'town':worlds[world]??'city',q=state?.quality??0;
   const meshes=assets(theme,low,q),key=theme+':'+low+':'+q;if(key!==themeKey){lod=makeLOD(view,meshes);themeKey=key}
   const frame=capture(state,time,{world,maoshan,low,formation:bridge.formation,gateColor:bridge.gateColor,enemyLOD:lod.classify,locomotion:bridge.locomotion,roster:state?support.update(state,time):undefined});
   const projectionMs=performance.now()-started,w=Math.max(1,Math.floor(width*scale)),h=Math.max(1,Math.floor(height*scale)),submit=performance.now();
   const result=adapter.draw(frame,meshes,view,w,h,false);
   if(!result.calls||result.triangles!==result.expectedTriangles)throw Error('actual draw/triangle parity');
   report={...result,engine:'godlike-'+name,quality:bridge.quality(),scale,bufferWidth:w,bufferHeight:h,projectionMs,frameCpuMs:performance.now()-submit+projectionMs,summary:frame.summary,policy:'LOD without upload reuse'};
   canvas.style.visibility='visible';
  }catch(error){onFallback(String(error),state,time,active)}
 };
 const facade={render,readiness:()=> 'ready',suspendTiming:()=>{},project:(...a)=>view.project(...a),projectHero:state=>view.project(state.x,.045,1.95*HERO_SCALE),stats:()=>report,get lost(){return false},worldEffects:false};
 return {facade,dispose(){if(closed)return null;closed=true;return adapter.dispose()},report:()=>report};
}
