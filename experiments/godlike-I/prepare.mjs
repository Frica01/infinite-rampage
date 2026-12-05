// The original GLBs remain immutable. This is a static bind-pose geometry comparison,
// not a production GLTFLoader/animation/material comparison. Both renderers use identical arrays.
import fs from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';
const root=process.argv[2]||path.resolve('../../assets/art'), out=process.argv[3]||'shared-assets.json';
const names=['ChibiEnemy0','ChibiEnemy1','ChibiEnemy2','HeroRole0'];
const sha=b=>createHash('sha256').update(b).digest('hex');
function extract(b,name){
 if(b.readUInt32LE(0)!==0x46546c67||b.readUInt32LE(4)!==2)throw Error('not GLB2 '+name);
 const len=b.readUInt32LE(12),g=JSON.parse(b.subarray(20,20+len)),bin=b.subarray(28+len);
 if(g.extensionsRequired?.length)throw Error('unsupported extensions');
 function acc(i){const a=g.accessors[i],v=g.bufferViews[a.bufferView],n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type],size={5126:4,5125:4,5123:2,5121:1}[a.componentType];if(!n||!size||a.sparse||v.buffer!==0)throw Error('unsupported accessor '+i);let r=[];for(let j=0;j<a.count;j++)for(let k=0;k<n;k++){let o=(v.byteOffset||0)+(a.byteOffset||0)+j*(v.byteStride||n*size)+k*size;let x=a.componentType===5126?bin.readFloatLE(o):a.componentType===5125?bin.readUInt32LE(o):a.componentType===5123?bin.readUInt16LE(o):bin.readUInt8(o);if(a.normalized)x/=size===1?255:size===2?65535:4294967295;r.push(x)}return r}
 // ChibiBody and Sam are identity mesh nodes in these actual original files; the hero's hand weapon and texture are excluded.
 const node=g.nodes.find(n=>n.mesh===0);if(!node||node.matrix||node.translation||node.rotation||node.scale)throw Error('unexpected mesh transform '+name);
 let positions=[],colors=[],indices=[];
 for(const p of g.meshes[0].primitives){if((p.mode??4)!==4||p.attributes.POSITION===undefined||p.attributes.NORMAL===undefined||p.attributes.COLOR_0===undefined)throw Error('expected indexed vertex-color triangle primitive '+name);const ps=acc(p.attributes.POSITION),ns=acc(p.attributes.NORMAL),cs=acc(p.attributes.COLOR_0),stride=cs.length/(ps.length/3),offset=positions.length/3;for(let i=0;i<ps.length/3;i++){let shade=.56+.44*Math.max(0,ns[3*i]*.38+ns[3*i+1]*.86+ns[3*i+2]*.34);positions.push(...ps.slice(i*3,i*3+3));for(let k=0;k<3;k++)colors.push(Math.min(1,Math.pow(Math.max(0,cs[i*stride+k]),1/2.2)*shade));colors.push(1)}indices.push(...acc(p.indices).map(x=>x+offset))}
 const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<positions.length;i++) {let j=i%3;min[j]=Math.min(min[j],positions[i]);max[j]=Math.max(max[j],positions[i])}const h=max[1]-min[1];if(!(h>0))throw Error('empty mesh');for(let i=0;i<positions.length;i++){let j=i%3;positions[i]=(positions[i]-(j===1?min[j]:(min[j]+max[j])/2))/h}if(indices.some(i=>i<0||i>=positions.length/3)||!positions.every(Number.isFinite)||!colors.every(Number.isFinite))throw Error('bad geometry');return {positions,colors,indices,sourceSha256:sha(b),vertices:positions.length/3,triangles:indices.length/3};
}
const data=Object.fromEntries(names.map(name=>[name,extract(fs.readFileSync(path.join(root,name+'.glb')),name)]));fs.writeFileSync(out,JSON.stringify(data));console.log(Object.fromEntries(Object.entries(data).map(([k,v])=>[k,{vertices:v.vertices,triangles:v.triangles,sourceSha256:v.sourceSha256}])));
