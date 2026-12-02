import assert from 'node:assert/strict';
import fs from 'node:fs';
import {bodyPoseTargets,chibiMotion,chibiDeathTilt} from '../cartoon-style.mjs';
let total=0;
for(let i=0;i<12;i++){
 const b=fs.readFileSync(`assets/art/ChibiEnemy${i}.glb`),l=b.readUInt32LE(12),g=JSON.parse(b.subarray(20,20+l)),bin=b.subarray(28+l),p=g.meshes[0].primitives[0],at=k=>g.accessors[k];
 const read=(a,k)=>bin.readFloatLE(g.bufferViews[a.bufferView].byteOffset+k*4);
 const n=at(p.attributes.NORMAL),c=at(p.attributes.COLOR_0);let min=1,max=0;
 for(let k=0;k<n.count;k++){const normal=[0,1,2].map(j=>read(n,k*3+j));assert(Math.abs(Math.hypot(...normal)-1)<1e-5);for(let j=0;j<3;j++){const v=read(c,k*3+j);assert(v>=0&&v<=1);min=Math.min(min,v);max=Math.max(max,v)}}
 assert(max-min>.1);assert.equal(g.materials.length,1);assert.equal(g.materials[0].pbrMetallicRoughness.roughnessFactor,.76);assert(at(p.indices).count/3<=2600);total+=at(p.indices).count/3;
}
console.log(`PASS: 12 refined GLBs have normalized analytic normals, bounded vertex colours, one material and <=2600 triangles; total ${total}`);
const scratch={};let checks=0;
for(let kind=0;kind<11;kind++)for(let phase=0;phase<1;phase+=.05)for(const mode of ['idle','walk','run','attack','death']){
 const dead=mode==='death',moving=mode==='walk'||mode==='run';const t=bodyPoseTargets(mode,phase,.75,.25,false,dead,scratch);assert.equal(chibiMotion(t,kind,moving,phase,.75,.25,false,mode==='attack',dead,false,false),scratch);assert(t.squash>=.82&&t.squash<=1.16&&t.width>=.95&&t.width<=1.08);assert(Number.isFinite(t.pitch+t.roll+t.lift));if(dead)assert.equal(t.width,1);checks++;
}
assert(chibiMotion(bodyPoseTargets('walk',.75,0,0,false,false),4,true,.75,0,0,false,false,false,false,false).width>1);
assert.equal(chibiMotion(bodyPoseTargets('walk',.75,0,0,false,false),4,true,.75,0,0,false,false,false,true,false).width,1);
assert.equal(chibiMotion(bodyPoseTargets('walk',.75,0,0,false,false),4,true,.75,0,0,false,false,false,false,true).width,1);
assert(chibiMotion(bodyPoseTargets('idle',0,1,0,false,false),1,false,0,1,0,true,false,false,false,false).squash<.9);
console.log(`PASS: ${checks} visual chibi pose cases, bounded squash/width, telegraph precedence and boss/nest isolation`);
let last=0;for(let i=0;i<=100;i++){const v=chibiDeathTilt(i/100);assert(v<=last+1e-9);assert(v>=-Math.PI/2);last=v}assert.equal(last,-Math.PI/2);assert.equal(chibiDeathTilt(-1),0);console.log('PASS: eased death tilt clamps to 90 degrees and never overshoots');
