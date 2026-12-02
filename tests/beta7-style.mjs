import assert from 'node:assert/strict';
import {chamferedFacade,softenActorMaterial,allowBloom,bodyPoseTargets} from '../cartoon-style.mjs';
const mesh=chamferedFacade();assert.equal(mesh.length/9,28);assert.equal(Math.max(...mesh),.5);assert.equal(Math.min(...mesh),-.5);
for(let i=0;i<mesh.length;i+=9){
 const [x,y,z,a,b,c,d,e,f]=mesh.slice(i,i+9),u=[a-x,b-y,c-z],v=[d-x,e-y,f-z];
 const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
 const center=[(x+a+d)/3,(y+b+e)/3,(z+c+f)/3];
 assert(n.reduce((sum,k,j)=>sum+k*center[j],0)>0,'face points outward and is nondegenerate');
}
console.log('PASS: 28-triangle chamfer facade retains unit bounds, no degenerate or inward-facing triangles');
let material={isMeshStandardMaterial:true,roughness:.3,metalness:.8,map:{}};let map=material.map;
softenActorMaterial(material);assert.equal(material.roughness,.74);assert.equal(material.metalness,.22);assert.equal(material.map,map);
material={isMeshStandardMaterial:true,roughness:.9,metalness:.1};softenActorMaterial(material);assert.equal(material.roughness,.9);assert.equal(material.metalness,.1);
console.log('PASS: matte material only changes roughness/metalness bounds, retains textures');
for(const pressure of [.62,.83,.92,1])assert.equal(allowBloom('low',true,pressure),false);
assert(allowBloom('medium',true,1));assert(!allowBloom('high',false,1));assert(!allowBloom('high',true,.91));
console.log('PASS: low quality never enables Bloom, other modes retain pressure/user controls');
const walk=bodyPoseTargets('walk',.25,0,0,false,false),run=bodyPoseTargets('run',.25,0,0,true,false),dead=bodyPoseTargets('death',.25,0,0,false,true);
assert(run.pitch>walk.pitch);assert.equal(dead.pitch,0);assert.equal(dead.lift,0);assert.equal(dead.squash,1);
assert(bodyPoseTargets('idle',0,1,0,false,false).pitch<0);assert(bodyPoseTargets('attack',0,0,1,false,false).pitch>0);
console.log('PASS: independent visual body targets for walk, dash, windup, release and death');
const {impactCameraOffset}=await import('../cartoon-style.mjs');
assert.equal(impactCameraOffset(0,0,1/60),0);
let shake=0,peak=0;
for(let i=0;i<240;i++){shake=impactCameraOffset(i/120,shake,1/120);peak=Math.max(peak,Math.abs(shake));assert(Math.abs(shake)<=.045)}
assert(peak>.005&&Math.abs(shake)<1e-10);
let before=impactCameraOffset(.04,0,1/60),after=impactCameraOffset(0,before,1/60);
assert(Math.abs(after)<Math.abs(before)&&after*before>0);
console.log('PASS: impact-relative camera impulse starts at zero, bounded peak, decays, repeated hit retains continuous offset');
