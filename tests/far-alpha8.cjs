// CPU mock only: verifies pose sampling, baked position writes, batching, limits and reset.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
class V {set(x,y,z){Object.assign(this,{x,y,z});return this}applyMatrix4(m){this.x+=m.x;return this}setScalar(v){return this.set(v,v,v)}}
class Attr {constructor(arr,n){this.array=arr;this.itemSize=n;this.count=arr.length/n}setXYZ(i,x,y,z){this.array.set([x,y,z],i*3)}setUsage(){}clearUpdateRanges(){this.ranges=[]}addUpdateRange(s,n){this.ranges.push([s,n])}}
class Geometry {constructor(){this.attributes={position:new Attr(new Float32Array(9),3),skinIndex:{},skinWeight:{},normal:{}};this.morphAttributes={position:[]}}clone(){return new Geometry()}setAttribute(k,v){this.attributes[k]=v}deleteAttribute(k){delete this.attributes[k]}computeVertexNormals(){}computeBoundingSphere(){}dispose(){}}
class Object3D {constructor(){this.position=new V;this.rotation=new V;this.scale=new V}updateMatrix(){this.matrix={x:this.position.x,y:this.position.y,z:this.position.z,s:this.scale.x}}}
class Color {set(v){this.value=v;return this}}
class InstancedMesh {constructor(g,m,n){this.geometry=g;this.material=m;this.instanceMatrix=new Attr(new Float32Array(n*16),16);this.instanceColor=new Attr(new Float32Array(n*3),3);this.entries=[]}setMatrixAt(i,m){this.entries[i]=m}setColorAt(){}removeFromParent(){}dispose(){}}
let sample=0, disposed=0;class AnimationMixer{clipAction(){return {play(){}}}setTime(t){sample=t}stopAllAction(){}uncacheRoot(){}}
const node={isMesh:true,isSkinnedMesh:true,geometry:new Geometry(),material:{},matrixWorld:{x:3},getVertexPosition(i,p){return p.set(i+sample,1,2)},skeleton:{dispose(){disposed++}}};
const clone=()=>({updateMatrixWorld(){},traverse(f){f(node)}}),models=new Map([['zombie',{frame:{},animations:[{name:'Walk',duration:2}]}]]);
const c=vm.createContext({models,clone,AnimationMixer,Object3D,Color,Vector3:V,Float32BufferAttribute:Attr,InstancedMesh,DynamicDrawUsage:1});
const source=fs.readFileSync('battle-models.mjs','utf8');const code=source.slice(source.indexOf('export function createFarModelBatch'),source.indexOf('export function enemyAppearance')).replace('export ','');
vm.runInContext(code+'\nthis.createFarModelBatch=createFarModelBatch;',c);
const meshes=[],batch=c.createFarModelBatch('zombie',{add:m=>meshes.push(m)},2);
assert.equal(meshes.length,2);assert.equal(disposed,1);assert.equal(meshes[0].castShadow,false);
assert(Math.abs(meshes[0].geometry.attributes.position.array[0]-3.4)<1e-5);assert(Math.abs(meshes[1].geometry.attributes.position.array[0]-4.4)<1e-5);
assert(!meshes[0].geometry.attributes.skinIndex&&!meshes[0].geometry.attributes.skinWeight);assert(batch.add(0,1,2,3,1,0,'#fff'));assert(batch.add(0,2,3,4,2,0,'#fff'));assert(!batch.add(0,3,4,5,2,0,'#fff'));assert(batch.add(1,0,0,0,1,0,'#fff'));
batch.flush();assert.equal(meshes[0].instanceMatrix.ranges[0][1],32);assert.equal(meshes[1].instanceMatrix.ranges[0][1],16);batch.clear();assert(meshes.every(m=>m.count===0));assert.equal(c.createFarModelBatch('missing',{add(){}}),null);
console.log('PASS: far pose baking, skin attribute removal, independent pose batches, capacity, partial upload and reset (mock only)');
