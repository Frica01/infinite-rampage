import assert from 'node:assert/strict';
import fs from 'node:fs';
import {simplifyFarIndices} from '../far-lod.mjs';
// Test real GLB source geometry attributes (bind pose, not GPU-skinned pose).
function load(file){const b=fs.readFileSync(file),n=b.readUInt32LE(12),d=JSON.parse(b.subarray(20,20+n)),bin=28+n;
 function attr(i){if(i===undefined)return null;const a=d.accessors[i],v=d.bufferViews[a.bufferView],components={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type],size={5126:4,5123:2,5125:4,5121:1}[a.componentType],offset=bin+(v.byteOffset||0)+(a.byteOffset||0),stride=v.byteStride||size*components;
 const value=(i,k)=>{const o=offset+i*stride+k*size;return a.componentType===5126?b.readFloatLE(o):a.componentType===5123?b.readUInt16LE(o):a.componentType===5125?b.readUInt32LE(o):b.readUInt8(o)};
 return {count:a.count,getX:i=>value(i,0),getY:i=>value(i,1),getZ:i=>value(i,2)};}
 return d.meshes.flatMap(m=>m.primitives.map(p=>({pos:attr(p.attributes.POSITION),uv:attr(p.attributes.TEXCOORD_0),normal:attr(p.attributes.NORMAL),index:attr(p.indices)})));}
let before=0,after=0,changed=0;
for(const name of ['Zombie_Basic','Zombie_Chubby','Zombie_Ribcage','Zombie_Arm','Characters_GermanShepherd','Enemy_Flying','Enemy_ExtraSmall','Enemy_Small','Mech_FinnTheFrog']){
 let orig=0,result=0;
 for(const {pos,uv,normal,index} of load(`assets/art/${name}.glb`)){
  const out=simplifyFarIndices(pos,index,uv,normal);orig+=index.count/3;result+=(out?.length??index.count)/3;
  if(!out)continue;changed++;assert(out.length%3===0&&out.length<=index.count*.85&&out.length>=index.count*.35);
  for(let i=0;i<out.length;i+=3){const [a,b,c]=out.slice(i,i+3);assert(a!==b&&a!==c&&b!==c);assert([a,b,c].every(x=>Number.isInteger(x)&&x>=0&&x<pos.count));}
 }
 before+=orig;after+=result;console.log(`${name}: ${orig} -> ${result} triangles (source bind-pose geometry)`);
}
assert(changed>0);assert(after<before);console.log(`PASS: ${changed} mesh primitives reduced, ${before} -> ${after} triangles; original assets untouched (bind-pose CPU test only)`);
