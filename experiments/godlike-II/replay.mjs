import {ROLES,WEAPONS,GRIP,LOADOUT,generate} from './art.mjs';
import {snapshot as baseline,geometries as originalGeometry,transform,totals,WIDTHS,TICKS,BACKGROUND,CAMERA as BATTLE_CAMERA} from './baseline.mjs';
export {totals,WIDTHS,TICKS,BACKGROUND};
export const SCENES=Object.freeze(Object.fromEntries(['rear-high','rear-low','front-high','hero-detail','weapons','weapon-detail','battle-high','battle-low'].map(k=>[k,{}])));
export function cameraFor(scene){return scene.startsWith('battle')?BATTLE_CAMERA:scene==='weapons'?{position:[0,5.2,3.5],target:[0,.4,0],fov:43,near:.2,far:350}:scene==='hero-detail'?{position:[1.1,1.45,2.7],target:[0,.85,0],fov:44,near:.2,far:350}:scene==='weapon-detail'?{position:[0,3.2,2.5],target:[0,.25,0],fov:40,near:.2,far:350}:{position:[0,2.45,5.3],target:[0,.86,0],fov:42,near:.2,far:350}}
export function geometries(src){return {...originalGeometry(src),...generate()}}
export function snapshot(name,tick){if(!SCENES[name]||!Number.isInteger(tick)||tick<0)throw Error('bad preview input');let groups={},level=name.endsWith('low')?'low':'high',yaw=name==='front-high'?0:Math.PI;
 const put=(k,x,y,z,sx=1,sy=1,sz=1,a=0)=>{(groups[k]??=[]).push(...transform(x,y,z,sx,sy,sz,a))};
 const actor=(role,x,z,yaw)=>{put(role+'-'+level,x,0,z,1,1,1,yaw);const c=Math.cos(yaw),s=Math.sin(yaw);const attach=(w,p)=>put(w+'-'+level,x+c*p[0]+s*p[2],p[1],z-s*p[0]+c*p[2],1,1,1,yaw);if(role==='data'){attach('pistol',GRIP);attach('pistol',[-.37,.76,.04])}else attach(LOADOUT[role],GRIP)};
 if(name.startsWith('battle')){const f=baseline('normal',tick);for(const [k,v] of Object.entries(f.groups)){if(k!=='HeroRole0')groups[k]=Array.from(v)};const px=f.groups.HeroRole0[12],pz=f.groups.HeroRole0[14];actor('maoshan',px,pz,Math.PI)}
 else if(name==='hero-detail'){put('ground',0,-.12,0,8,.1,7);actor('maoshan',0,0,Math.PI)}
 else if(name==='weapon-detail'){put('ground',0,-.12,0,8,.1,7);for(const [i,k] of ['thunder','laser','sword','seal'].entries())put(k+'-high',(i-1.5)*.9,.3,0,1.25,1.25,1.25,Math.PI/3)}
 else if(name==='weapons'){put('ground',0,-.12,0,10,.1,7);for(let i=0;i<WEAPONS.length;i++){const x=(i%6-2.5)*1.12,z=(Math.floor(i/6)-.5)*1.65;put('house',x,-.02,z,.87,.12,1.12);put(WEAPONS[i]+'-high',x,.30,z,1.15,1.15,1.15,Math.PI/3)}}
 else{put('ground',0,-.12,0,12,.1,7);for(let i=0;i<ROLES.length;i++){const x=(i-2)*1.22;put('house',x,-.07,0,1.03,.07,.95);actor(ROLES[i],x,0,yaw)}}
 return {name,tick,seed:0x5eed1234,groups:Object.fromEntries(Object.entries(groups).map(([k,v])=>[k,Float32Array.from(v)]))}}
