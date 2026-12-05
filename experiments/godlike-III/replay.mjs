import {MONSTERS,generate} from './art.mjs';
import {snapshot as base,geometries as original,transform,totals,WIDTHS,TICKS,BACKGROUND,CAMERA} from './baseline.mjs';
export {totals,WIDTHS,TICKS,BACKGROUND};
export const SCENES=Object.freeze(Object.fromEntries(['lineup-high','lineup-low','lineup-gray','normal-high','normal-mixed','extreme-high','extreme-low','extreme-mixed','extreme-gray','original-extreme','original-noquery'].map(k=>[k,{}])));
export function cameraFor(scene){return scene.startsWith('lineup')?{position:[0,2.15,5.4],target:[0,.65,0],fov:43,near:.2,far:350}:CAMERA}
export function geometries(src){const authored=generate(),gray={};for(const [k,a] of Object.entries(authored)){const colors=a.colors.map((v,i)=>{if(i%4===3)return v;const j=i-i%4;return .2126*a.colors[j]+.7152*a.colors[j+1]+.0722*a.colors[j+2]});gray[k+'-gray']={...a,colors}}return {...original(src),...authored,...gray}}
// LOD classification is fixed at replay entry, based on actual initial depth; all variants use identical matrices.
// This isolates geometry cost and stable instance batch sizes; runtime dynamic switching is intentionally not claimed.
export function snapshot(name,tick){if(!SCENES[name]||!Number.isInteger(tick)||tick<0)throw Error('bad replay');const groups={};const push=(k,m)=>(groups[k]??=[]).push(...m);let mode=name.endsWith('low')?'low':name.endsWith('mixed')||name==='extreme-gray'?'mixed':'high',gray=name.endsWith('gray');
 if(name.startsWith('lineup')){push('ground',transform(0,-.10,0,11,.10,7));for(let i=0;i<MONSTERS.length;i++){const x=(i-2.5)*1.15;push('house',transform(x,-.07,0,1.08,.07,1.04));push(MONSTERS[i]+'-'+mode+(gray?'-gray':''),transform(x,0,0,1,1,1,0))}}
 else{const scene=name.startsWith('normal')?'normal':'extreme',f=base(scene,tick);if(name.startsWith('original'))return {...f,name};const initial=base(scene,0);for(const [k,v] of Object.entries(f.groups)){if(!k.startsWith('ChibiEnemy')){groups[k]=Array.from(v);continue}const kind=Number(k.at(-1));for(let j=0;j<v.length/16;j++){const i=j*3+kind,monster=MONSTERS[i%6],lod=mode==='mixed'?(initial.groups[k][j*16+14]>-15?'high':'low'):mode;push(monster+'-'+lod+(gray?'-gray':''),v.slice(j*16,j*16+16))}}}
 return {name,tick,seed:0x5eed1234,groups:Object.fromEntries(Object.entries(groups).map(([k,v])=>[k,Float32Array.from(v)]))}}
