// Read-only projection of the real game state. No simulation, RNG, input, storage or audio.
import {generate as heroes,ROLES,WEAPONS,GRIP,actor} from './hero-art.mjs';
import {generateEnemies} from './enemy-art.mjs';
import {createSpecialAssets,costumeAsset,supportAssets,specialKey} from './special-art.mjs';
import {createSupportVisuals,supportTravel} from '../support-visuals.mjs';
import {geometries as primitives,transform} from '../experiments/godlike-I/replay.mjs';
import {effectGeometry} from '../experiments/godlike-IV/effects.mjs';
import {worldAssets,worldFrame,backgroundFor} from './world-art.mjs';
export const THEMES=['city','neon','abyss','alien','town'];
export const laneX=l=>(l-.5)*2.15;
export const depthZ=z=>-48*z;
const roleName=s=>s.maoshan?'maoshan':ROLES[s.role]??'data';
const kindMap=Array.from({length:15},(_,i)=>'kind'+i);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const finite=(x,f=0)=>Number.isFinite(x)?x:f;
const live=a=>(a??[]).filter(e=>!e.dead);
export function createAssets(classicMini=null){
 const shared={...primitives({}),...heroes(),...effectGeometry()},classic=generateEnemies(false),maoshan=generateEnemies(true);
 for(const role of ROLES)for(const pose of [-2,-1,1,2])shared[role+'-stride'+pose]=actor(role,true,pose/2);
 Object.assign(shared,createSpecialAssets(),supportAssets(shared));if(classicMini)shared['special-mini']=classicMini;
 for(let role=0;role<4;role++)for(let id=1;id<=6;id++)shared['costume-'+role+'-'+id]=costumeAsset(id,role);
 // Derived colors are only presentation; use actual gate type from the game's gateColor.
 const recolor=(mesh,hex)=>({...mesh,colors:mesh.colors.map((v,i)=>i%4===3?v:parseInt(hex.slice((i%4)*2,(i%4)*2+2),16)/255*(.65+.35*v))});
 for(const [key,color] of Object.entries({gateGood:'41e2b2',gateBad:'ff5469',gateRare:'edbf62',gateRisk:'f8ad72',chest:'ffd96a',chestTrap:'ff4864'}))shared[key]=recolor(shared.friendly,color);
 const cache=new Map();
 return (theme,low=false)=>{const key=theme+':'+low;if(!cache.has(key))cache.set(key,{...shared,...(theme==='town'?maoshan:classic),...worldAssets(theme,low)});return cache.get(key)};
}
export function capture(state,time,options={}){
 const theme=options.maoshan?'town':THEMES[clamp(Math.trunc(state?.world??options.world??0),0,3)],low=!!options.low;
 const t=finite(state?.t,time),roadTime=Math.max(0,t-finite(state?.lockedTime)),groups={...worldFrame(theme,low,Math.floor(roadTime*60))};
 delete groups.worldCue; // Stage V cue is a fixture, never draw a fake gate in live play.
 const push=(k,...v)=>{(groups[k]??=[]).push(...transform(...v))};
 const place=(k,l,z,y,sx,sy,sz,yaw=0)=>push(k,laneX(l),y,depthZ(z),sx,sy,sz,yaw);
 const summary={theme,role:null,weapon:null,pose:0,enemyKinds:{},specialKinds:{},supportKinds:{},supportPhases:{},supportPositions:[],costume:0,roadDistance:roadTime*2.4,enemies:0,defeated:0,friendly:0,hostile:0,gates:0,loot:0,allies:0,marks:0,feeds:0,hits:0,heroBob:0,heroRecoil:0,t};
 if(state){
  const role=roleName({...state,maoshan:options.maoshan&&!state.funCostume}),weapon=WEAPONS[state.weapon]??'pistol',chosen=options.maoshan?(state.weapon>=6?'seal':'sword'):weapon;
  const x=finite(state.x),last=finite(state.lastFire?.[0],-100),age=t-last,recoil=age>=0&&age<.16?(.16-age)/.16:0;
  const bob=low?0:Math.sin(t*9)*.025+Math.min(.04,Math.abs(finite(state.laneVelocity))*.01);
  const yaw=Math.PI+clamp(finite(state.laneVelocity)*.04,-.18,.18),sx=laneX(x),z=depthZ(.045);
  const cy=Math.cos(yaw),sy=Math.sin(yaw);
  const pose=low?0:Math.round(Math.sin(roadTime*8)*2),heroKey=role+(pose?'-stride'+pose:'-high');
  push(heroKey,sx,bob,z,1,1-recoil*.018,1,yaw);
  if(state.funCostume>=1&&state.funCostume<=6){push('costume-'+(state.role??0)+'-'+state.funCostume,sx,bob,z,1,1-recoil*.018,1,yaw);summary.costume=state.funCostume}
  const grip=(gx,gy,gz)=>[sx+cy*gx+sy*gz,bob+gy,z-sy*gx+cy*gz+recoil*.07];
  push(chosen+'-high',...grip(...GRIP),1,1,1,yaw);
  if(weapon==='dual'&&!options.maoshan)push('dual-high',...grip(-GRIP[0],GRIP[1],GRIP[2]),1,1,1,yaw);
  Object.assign(summary,{role,heroKey,pose,weapon:chosen,heroBob:bob,heroRecoil:recoil});
  // Reuse authoritative visual roster: representative types, queued arrival, natural expiry.
  const roster=options.roster??createSupportVisuals(23).update({...state,army:state.army??[state.team??1,0,0,0,0,0,0,0]},t);
  const display=[...roster.active.map(e=>({e,phase:'active',progress:0})),...roster.pending.map(e=>({e,phase:'arriving',progress:1-(e.batch.at-t)/Math.max(.001,Math.min(.55,e.batch.at-(e.batch.issuedAt??e.batch.at-.55)))})),...roster.exits.map(e=>({e,phase:'leaving',progress:(t-e.at)/.8}))];
  for(const [i,item] of display.entries()){
   const type=item.e.type,vehicle=type===4||type===5,evolved=vehicle&&(state.army?.[type]??0)>=3;
   const o=options.formation?.(state,i,Math.max(1,display.length))??{x:((i%3)-1)*.65,z:Math.floor(i/3)*.62};
   const travel=item.phase==='active'?{x:0,z:0}:supportTravel(item.phase,item.progress,item.e.side??1);
   const key=(options.maoshan?'town-':'')+'support'+type+(evolved?'-evolved':''),size=options.maoshan?(vehicle?1.15:.96):1;
   // Keep the hero clear: the previous compact rear rows hid the entire torso.
   // Same original formation offsets and roster; spread presentation ahead of the hero.
   // All active rows stay inside the road; arrival/exit retain their lateral travel.
   const px=clamp(sx,-1.15,1.15)+finite(o.x)*2.65+travel.x,pz=z-2.8-Math.max(0,finite(o.z))*3.3+travel.z*48;
   push(key,px,0,pz,size,size,size,Math.PI);
   summary.supportPositions.push({type,phase:item.phase,x:px,z:pz});
   summary.allies++;summary.supportKinds[type]=(summary.supportKinds[type]??0)+1;summary.supportPhases[item.phase]=(summary.supportPhases[item.phase]??0)+1;
  }
  const enemy=(e,dead=false)=>{
   const special=specialKey(e,options.maoshan);if(!special)return;
   const kind=kindMap[e.kind]??'kind0';
   if(special!=='ordinary'){const size=e.nest?1.35:e.worldBoss?7.4:e.giant?5.5:e.fixed?5.1:3.6,fall=dead?clamp(1-(t-finite(e.deathTime,t))/1.65,.06,1):1;place(special,e.lane,e.z,0,size*fall,size*fall,size*fall,e.nest?0:clamp(Math.atan2((x-e.lane)*2.15,Math.max(1.7,(e.z-.045)*48)),-.62,.62));if(dead)summary.defeated++;else{summary.enemies++;summary.enemyKinds[e.kind]=(summary.enemyKinds[e.kind]??0)+1;summary.specialKinds[special]=(summary.specialKinds[special]??0)+1}return;}
   const base=e.worldBoss?3:e.giant?2.25:e.fixed?1.9:e.boss?1.55:e.kind===2?1.2:e.kind===1?.78:1;
   const growth=e.feedVisualScale??(e.feeds>=2?1.75:e.feeds===1?1.35:1),scale=base*growth*(e.small?.58:1)*(e.mutation==='巨型'?1.45:1)*(e.elite?1.15:1)*1.15;
   const lod=low||e.z>.42?'low':options.enemyLOD?.(e,kind,scale,dead)??'high';
   const stride=low?0:Math.sin(t*(4+Math.min(7,finite(e.walkSpeed)))+finite(e.lane)*1.7+finite(e.z)*10),motion=options.locomotion?.(e,t,low?'low':'medium')??null;
   const fall=dead?clamp(1-(t-finite(e.deathTime,t))/1.65,.06,1):1;
   const yaw=clamp(Math.atan2((x-e.lane)*2.15,Math.max(1.7,(e.z-.045)*48)),-.62,.62);
   place(kind+'-'+lod,e.lane,e.z,dead?0:motion?.lift??Math.abs(stride)*.055,scale*(motion?.width??1),scale*fall*(motion?.squash??1),scale,yaw);
   if(dead){summary.defeated++;return}summary.enemies++;summary.enemyKinds[e.kind]=(summary.enemyKinds[e.kind]??0)+1;
   if(e.hit>0){place('hitMark',e.lane,e.z,scale*.8,.4*scale,1,.4*scale);summary.hits++}
   if(e.feedCast){place('feedRing',e.lane,e.z,.08,.78*scale,1,.78*scale);summary.feeds++}
  };
  for(const e of live(state.enemies))enemy(e);
  for(const e of state.defeated??[])if(t-finite(e.deathTime,t)<1.65)enemy(e,true);
  for(const b of live(state.bullets)){place('friendly',b.lane,b.z,.8,.065,.09,.5);summary.friendly++}
  for(const b of live(state.hostile)){place('hostile',b.lane,b.z,.65,.13,.13,.42);summary.hostile++}
  for(const row of state.gates??[]){
   for(let i=0;i<(row.ids?.length??0);i++){
    const lane=i-1,color=options.gateColor?.(row.ids[i])??'',k=/ff5266|982c4b|bd78ff/i.test(color)?'gateBad':/ffd05b|d4a2ff|ffb75d/i.test(color)?'gateRare':/f5a86e/i.test(color)?'gateRisk':'gateGood';
    for(const side of [-1,1])push(k,laneX(lane)+side*.91,0,depthZ(row.z),.07,1.8,.07);
    push(k,laneX(lane),1.8,depthZ(row.z),1.89,.065,.07);summary.gates++;
   }
  }
  for(const o of live(state.loot)){place(o.trap?'chestTrap':'chest',o.lane,o.z,0,.65,.6,.65);summary.loot++}
  const f=state.airstrikeFX,ageFx=f?t-f.at:-1;
  if(f&&ageFx>=0&&ageFx<2.30)for(const [i,m] of (f.marks??[]).slice(0,12).entries()){
   const local=ageFx-(.62+Math.min(.28,i*.035)),key=options.maoshan?'thunderRing':'palmRing';
   place(key,m.lane,m.z,.045,1.12,1,1.12);summary.marks++;
   if(!low&&options.maoshan&&local>=-.13&&local<.22)for(let j=0;j<6;j++)push('thunderBolt',laneX(m.lane)+(j%2?.09:-.09),.15+j*.67,depthZ(m.z),.11,.75,.11);
   if(!low&&!options.maoshan&&local>=-.48&&local<.15)place('palmHand',m.lane,m.z,.32+3.1*clamp(-local/.48,0,1),.71,1,.71,Math.PI);
  }
 }
 return {theme,low,background:backgroundFor(theme),summary,groups:Object.fromEntries(Object.entries(groups).map(([k,v])=>[k,v instanceof Float32Array?v:Float32Array.from(v)]))};
}
export function frameEvidence(frame){
 return {summary:frame.summary,groups:Object.fromEntries(Object.entries(frame.groups).map(([k,v])=>[k,Array.from(v)]))};
}
