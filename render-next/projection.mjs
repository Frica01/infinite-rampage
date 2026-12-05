// VIII presentation only: retain VII's tested geometry and conservative LOD.
import {createAssets as createVII,capture as captureVII,laneX,depthZ} from './frame.mjs';
import {ROLES,WEAPONS} from '../experiments/godlike-II/art.mjs';
import {specialKey} from './special-art.mjs';
export const HERO_SCALE=1.12;
const qualityColors=['d9e7ec','7ce6b0','85bdff','cfacff','ffcf79'];
export function unsupported(state,maoshan=false,miniAvailable=false){
 if(!state)return '';
 if((state.funCostume!=null&&(!Number.isInteger(state.funCostume)||state.funCostume<0||state.funCostume>6))||state.outfitTier||state.skin||state.heroEpic)return '当前战装尚未适配';
 if(state.heroRide)return '骑乘外观尚未适配';
 if(state.enemies.some(e=>!e.dead&&(!specialKey(e,maoshan)||(specialKey(e,maoshan)==='special-mini'&&!miniAvailable)||!Number.isInteger(e.kind)||e.kind<0||e.kind>14)))return '特殊敌人使用完整经典外观';
 return '';
}
export function createAssets(classicMini=null){
 const base=createVII(classicMini),cache=new WeakMap();
 return (theme,low,quality=0)=>{
  const src=base(theme,low);let versions=cache.get(src);if(!versions)cache.set(src,versions=new Map());
  const q=Math.max(0,Math.min(4,Math.trunc(quality)||0));if(versions.has(q))return versions.get(q);
  const result={...src};
  // Preserve geometry, add a controlled back-facing cloth rim and weapon-quality accents.
  for(const key of Object.keys(src).filter(k=>ROLES.some(role=>k===role+'-high'||k.startsWith(role+'-stride')))){
   const m=src[key];if(!m)continue;const colors=m.colors.slice();
   for(let i=0;i<colors.length;i+=4){const v=i/4*3,n=m.normals?.[v+2]??0,edge=.045*Math.max(0,-n);for(let j=0;j<3;j++)colors[i+j]=Math.min(1,colors[i+j]+edge)}
   result[key]={...m,colors};
  }
  if(q)for(const key of WEAPONS.map(k=>k+'-high')){
   const m=src[key];if(!m)continue;const colors=m.colors.slice(),hex=qualityColors[q],rgb=[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16)/255);
   for(let i=0;i<colors.length;i+=4){const strength=Math.max(colors[i],colors[i+1],colors[i+2])>.48?.16:.045;for(let j=0;j<3;j++)colors[i+j]=colors[i+j]*(1-strength)+rgb[j]*strength}
   result[key]={...m,colors};
  }
  versions.set(q,result);return result;
 }
}
export function capture(state,time,options){
 const visible=state?{...state,gates:(state.gates??[]).filter(g=>!g.used)}:null;
 const f=captureVII(visible,time,options);
 if(!state)return f;
 const role=f.summary.heroKey,weapon=f.summary.weapon+'-high',x=laneX(state.x),z=depthZ(.045),y=f.summary.heroBob;
 const scale=(arr,at)=>{for(let i=0;i<12;i++)arr[at+i]*=HERO_SCALE;arr[at+12]=x+(arr[at+12]-x)*HERO_SCALE;arr[at+13]=y+(arr[at+13]-y)*HERO_SCALE;arr[at+14]=z+(arr[at+14]-z)*HERO_SCALE};
 if(f.groups[role])scale(f.groups[role],0);
 const costume='costume-'+(state.role??0)+'-'+state.funCostume;if(f.groups[costume])scale(f.groups[costume],0);
 if(f.groups[weapon])for(let i=0;i<f.groups[weapon].length;i+=16)scale(f.groups[weapon],i);
 // Original Canvas owns detailed projectile cues; no second simplified friendly projectile layer.
 delete f.groups.friendly;
 f.summary.heroScale=HERO_SCALE;f.summary.weaponQuality=state.quality??0;
 return f;
}
