import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {chamferedFacade,facadeTint} from '../cartoon-style.mjs';
import {weatherProfiles,weatherCapacity,weatherBudget,sampleWeather} from '../weather-visuals.mjs';
import {streetLayout,streetShift,streetCounts} from '../dopamine-street.mjs';
// Run real world construction/update against CPU stand-ins. No GLSL compilation or GPU claim.
class Color {
 constructor(x='#ffffff'){this.set(x)}
 set(x){if(x instanceof Color)return this.copy(x);const n=parseInt(x.slice(1),16);return this.setRGB((n>>16)/255,((n>>8)&255)/255,(n&255)/255)}
 setRGB(r,g,b){Object.assign(this,{r,g,b});return this} setScalar(v){return this.setRGB(v,v,v)} copy(c){return this.setRGB(c.r,c.g,c.b)}
 lerp(c,t){return this.setRGB(this.r+(c.r-this.r)*t,this.g+(c.g-this.g)*t,this.b+(c.b-this.b)*t)} multiplyScalar(t){return this.setRGB(this.r*t,this.g*t,this.b*t)}
}
class Vec {set(x,y,z){Object.assign(this,{x,y,z});return this} setScalar(v){return this.set(v,v,v)}}
class Obj {constructor(){this.position=new Vec();this.rotation=new Vec();this.scale=new Vec();this.visible=true;this.children=[]} add(...items){for(const i of items){i.removeFromParent();i.parent=this;this.children.push(i)}} removeFromParent(){if(this.parent){this.parent.children.splice(this.parent.children.indexOf(this),1);this.parent=null}} updateMatrix(){this.matrix={p:{...this.position},s:{...this.scale}}}}
class Geo {setAttribute(k,v){this[k]=v} computeVertexNormals(){} setDrawRange(a,b){this.range=[a,b]}}
class Attr {setUsage(){return this}clearUpdateRanges(){}addUpdateRange(){}}
class Material {constructor(o){Object.assign(this,o);this.color=new Color(o.color||'#ffffff')}}
class Mesh extends Obj {constructor(g,m,n){super();this.geometry=g;this.material=m;this.count=n;this.matrices=[]}setMatrixAt(i,m){this.matrices[i]=m}setColorAt(){}}
class Light extends Obj {constructor(c,a,b){super();this.color=new Color(c);this.intensity=b??a;this.target=new Obj();this.shadow={camera:{},mapSize:new Vec()}}}
class Fog {constructor(c,d){this.color=new Color(c);this.density=d}}
const T={Color,Object3D:Obj,BoxGeometry:Geo,BufferGeometry:Geo,BufferAttribute:Attr,MeshStandardMaterial:Material,MeshBasicMaterial:Material,DirectionalLight:Light,HemisphereLight:Light,FogExp2:Fog,Mesh,SphereGeometry:Geo,ShaderMaterial:Material,PlaneGeometry:Geo,Points:Mesh,LineSegments:Mesh,PointsMaterial:Material,LineBasicMaterial:Material,Group:Obj,InstancedMesh:Mesh,Box3:class {setFromObject(){this.min={x:-1};this.max={x:1};return this}},CanvasTexture:class{constructor(){this.repeat=new Vec();this.offset=new Vec()}}};
let rngCalls=0;const math=Object.create(Math);math.random=()=>{rngCalls++;throw Error('visual consumed gameplay RNG')};
const fakeCtx=new Proxy({createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)}}},{get(o,k){return o[k]??(()=>{})}});
const doc={createElement:()=>({getContext:()=>fakeCtx})};
const ctx=vm.createContext({T,Math:math,document:doc,chamferedFacade,facadeTint,laneWidth:2.15,worldLaneCount:()=>4,worldLaneCenter:()=>.5,roadsideCenter:(side,x,b)=>side*Math.max(x,4.2+(side>0?-b.min.x:b.max.x)),weatherProfiles,weatherCapacity,weatherBudget,sampleWeather,streetLayout,streetShift});
vm.runInContext(fs.readFileSync('battle-world.mjs','utf8').replace(/^import .*$/gm,'').replace(/export function /g,'function ')+'\nthis.createBattleWorld=createBattleWorld;this.battleAtmosphere=battleAtmosphere;this.roadTextureOffset=roadTextureOffset;',ctx);
const scene=new Obj(),assets={staticModel:()=>new Obj()},world=ctx.createBattleWorld(scene,assets,t=>t*2.4);
const groups=scene.children.filter(o=>o.constructor===Obj&&o.children.length>0),outskirts=groups.find(o=>o.children.length===2);assert(outskirts);const [city,windows]=outskirts.children;assert(city.count>0&&windows.count>0);
let previousChildren=0;
for(let index=0;index<4;index++){
 const lighting=world.update(index,8,'high',{active:true});assert.equal(lighting.profile,index);assert.equal(lighting.visibleProps,32);assert.equal(lighting.weatherCount,96);assert.equal(lighting.accentCount,144);assert.equal(lighting.streetBatches,2);assert.equal(lighting.streetInstances,streetCounts(index,'high').reduce((a,b)=>a+b,0));
 assert.equal(city.visible,index<2);assert.equal(windows.visible,index<2);assert(scene.fog.density>=.010&&scene.fog.density<=.012);
 const models=scene.children.filter(x=>x.constructor===Obj&&x.children.length===0&&Math.abs(x.position.x??0)>4.2);assert.equal(models.length,32);assert(models.every(x=>Math.abs(x.position.x)>=5.2));
 if(index)assert.equal(scene.children.length,previousChildren);previousChildren=scene.children.length;
 const frozen=world.update(index,8,'low',{active:true,locked:true});assert.equal(frozen.weatherCount,0);assert.equal(frozen.visibleProps,16);assert.equal(frozen.accentCount,72);assert.equal(frozen.streetBatches,2);assert.equal(frozen.streetInstances,streetCounts(index,'low').reduce((a,b)=>a+b,0));
}
assert.equal(rngCalls,0);assert(Math.abs(ctx.roadTextureOffset(150)-21)<1e-9);
console.log('PASS: actual world construction/update (CPU mock), four palettes, city batches only on urban maps, 32/16 props, no leaked scene children, roadside clearance and boss weather suppression');
const a=ctx.battleAtmosphere(0,0),b=ctx.battleAtmosphere(0,32),c=ctx.battleAtmosphere(0,32.1);assert(b.fog.r<a.fog.r&&Math.abs(c.fog.r-b.fog.r)<.005);assert.equal(ctx.battleAtmosphere(1,64).twilight,0);
console.log('PASS: 64-second atmosphere cycle continuous, road texture period unchanged, no gameplay RNG');
// Same city geometry on both city maps; no additional batch or post-processing pass.
assert.equal(outskirts.children.length,2);console.log(`PASS: world batch counts fixed (facades ${city.count}, panes ${windows.count}), no additional city draw batch`);

let first=world.update(3,20,'high',{time:20,boss:false});assert.equal(first.bossMix,0);for(let i=1;i<=30;i++)world.update(3,20,'high',{time:20+i*.05,boss:true,locked:true});assert(first.bossMix>.9);assert.equal(first.weatherCount,0);for(let i=31;i<=60;i++)world.update(3,20,'high',{time:20+i*.05,boss:false});assert(first.bossMix<.01);console.log('PASS: fixed world accent budget, smooth boss light recovery and weather suppression');
