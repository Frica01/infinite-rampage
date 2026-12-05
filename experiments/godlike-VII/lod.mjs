// Conservative screen-space LOD: never change simulation or cue geometry.
export const ENTER=22,EXIT=26,NEAR=.35;
export function eligible(e,dead=false){
 return !dead&&[0,1].includes(e.kind)&&e.z>=NEAR&&e.z<=.42&&!e.boss&&!e.worldBoss&&!e.giant&&!e.fixed&&!e.nest&&!e.hiddenBoss&&!e.elite&&!e.shield&&!e.rangedCast&&!e.feedCast&&!e.feeds&&!e.hit&&!e.mutation&&!e.melee;
}
export function choose(e,pixels,wasLow=false,dead=false){
 if(!eligible(e,dead)||!Number.isFinite(pixels))return 'high';
 return pixels<=(wasLow?EXIT:ENTER)?'low':'high';
}
export function makeLOD(view,assets){
 let prev=new WeakMap(),sizes=new Map();
 return {reset(){prev=new WeakMap()},classify(e,kind,scale,dead){
  if(!eligible(e,dead)){prev.delete(e);return 'high'}
  let b=sizes.get(kind);
  if(!b){const v=assets[kind+'-high'].positions;let min=Infinity,max=-Infinity;for(let i=1;i<v.length;i+=3){min=Math.min(min,v[i]);max=Math.max(max,v[i])}b=[min,max];sizes.set(kind,b)}
  const lo=view.project(e.lane,e.z,b[0]*scale),hi=view.project(e.lane,e.z,b[1]*scale),pixels=Math.abs(lo.y-hi.y);
  const next=choose(e,pixels,prev.get(e)===true,dead);prev.set(e,next==='low');return next;
 }};
}
export function comparePixels(a,b){
 if(a.width!==b.width||a.height!==b.height||a.data.length!==b.data.length)throw Error('pixel dimensions differ');
 let sum=0,large=0,nearChanged=0,changed=0,max=0;
 for(let i=0;i<a.data.length;i+=4){let d=0;for(let j=0;j<3;j++){const x=Math.abs(a.data[i+j]-b.data[i+j]);sum+=x;d=Math.max(d,x);max=Math.max(max,x)}if(d){changed++;if(Math.floor(i/4/a.width)<a.height*.35)nearChanged++;if(d>24)large++}}
 const n=a.width*a.height;return {meanAbs:sum/(n*3),largeFraction:large/n,changed,nearChanged,max,pixels:n};
}
export function stats(samples){if(!samples.length||samples.some(x=>!Number.isFinite(x)||x<0))throw Error('invalid timings');const a=[...samples].sort((x,y)=>x-y),q=p=>a[Math.max(0,Math.ceil(p*a.length)-1)];return {n:a.length,p50:q(.5),p95:q(.95),p99:q(.99),max:a.at(-1),over50:a.filter(x=>x>50).length,over100:a.filter(x=>x>100).length,over250:a.filter(x=>x>250).length}}
