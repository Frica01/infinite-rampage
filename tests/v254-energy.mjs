import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import {Vector3,Scene,Matrix4} from 'three'
import * as T from 'three'
import {hitPulse} from '../cartoon-style.mjs'
import {roadSpan,roadTextureOffset,buildRoadMarkings} from '../battle-world.mjs'
import {createBattleView,laneWidth,battlePosition,depthScale} from '../battle-view.mjs'
const els={},el=()=>({style:{setProperty(){}},value:'0',hidden:false,children:[],classList:{toggle(){}},append(x){this.children.push(x)},setAttribute(){},addEventListener(){},getContext(){return new Proxy({}, {get:()=>()=>{}})}})
const c=vm.createContext({document:{getElementById(id){return els[id]??=el()},createElement:el},innerWidth:390,innerHeight:844,devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},localStorage:{getItem(){return '{}'},setItem(){}},Math,console})
for(const f of ['visuals.js','boss-skills.js','game.js'])vm.runInContext(fs.readFileSync(f,'utf8'),c)
const run=x=>vm.runInContext(x,c)
for(const [w,h] of [[320,568],[390,844],[1280,720],[2560,1080]])for(const lane of [-1.5,-.5,.5,1.5]){
 const pts=[1.52,.8,.3,.04,0,-.02,-.06,-.11].map(z=>run('canvasRoadPoint('+[lane,z,w,h].join(',')+')'))
 const a=pts[0],b=pts.at(-1),slope=(b.x-a.x)/(b.y-a.y)
 assert(b.y>h)
 for(let i=1;i<pts.length;i++){assert(pts[i].y>pts[i-1].y);assert(Math.abs(pts[i].x-a.x-slope*(pts[i].y-a.y))<1e-6)}
}
const span=roadSpan();assert.equal(span.near,50);assert.equal(span.far,-4.5*48);assert(span.far<-1.65*48);assert(Math.abs(roadTextureOffset(150)-21)<1e-9)
for(const [w,h] of [[320,568],[390,844],[1280,720],[2560,1080]])for(const team of [1,24])for(const boss of [false,true]){
 const view=createBattleView();view.update({x:1,team,enemies:boss?[{fixed:true,dead:false}]:[]},0,w,h)
 const p=new Vector3(0,-1,.5).unproject(view.camera),d=p.sub(view.camera.position);const z=view.camera.position.z+d.z*(-view.camera.position.y/d.y)
 assert(z<span.near&&z>span.far,'bottom road intersection outside span')
}
const marks=buildRoadMarkings().filter(m=>m[0]===-laneWidth)
assert(marks.length>=40);for(const shift of [0,1.5,2.999]){assert(marks[0][2]+shift>=42&&marks.every(m=>m[2]+shift-.575>=span.far&&m[2]+shift+.575<=span.near));assert(Math.abs(marks.at(-1)[2]+shift-span.far)<7)}
console.log('PASS: continuous Canvas perspective, road extends beyond bottom, Three road span and marking coverage across camera and loop states')
run('globalThis.prep=()=>{start("endless");s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.lane=s.x=0};globalThis.cross=id=>{s.gates=[{z:.06001,ids:[id,id,id],born:s.t-2,reveal:1}];update(.01)};prep()')
const damage=run('s.damage');run('cross(0)');assert(run('s.damage')>damage);assert.equal(run('portalFlashes.at(-1).kind'),'normal');assert.equal(run('portalFlashes.at(-1).duration'),.95)
run('prep();cross([...rareEvolutionGates.keys()][0])');assert.equal(run('s.buildPoints[0]'),2);assert.equal(run('portalFlashes.at(-1).kind'),'rare');assert.equal(run('portalFlashes.at(-1).duration'),1.15)
run('prep();cross(9)');assert.equal(run('portalFlashes.at(-1).kind'),'bad');assert.equal(run('portalFlashes.at(-1).duration'),.8)
run('prep();portalFlash(0,.5,0,"#61fbd4",true)');assert.equal(run('portalFlashes.at(-1).duration'),.65)
run('for(let i=0;i<100;i++)portalFlash(0,.06,0,"#39dc9c",false,"rare","强化")');assert.equal(run('portalFlashes.length'),24)
run('drawPortalFlashes(ctx,(l,z,y)=>({x:100,y:100,k:1}),1.16,s,"low",true)');assert.equal(run('portalFlashes.length'),0)
console.log('PASS: actual positive, rare, negative crossings, distinct lifetimes, bounded records and expiration')

// Real Three geometry/matrices, load the actual effect module source without Vite's GLB asset loader.
// The fixture has no enemies, so enemyAppearance is not needed for this isolated effect test.
const effectContext=vm.createContext({T,laneWidth,depthScale,battlePosition,hitPulse,enemyAppearance:()=>{throw Error('unexpected enemy fixture')}});
vm.runInContext(fs.readFileSync('battle-effects.mjs','utf8').replace(/^import .*$/gm,'').replace(/\bexport /g,'')+'\nthis.effectModule={createBattleEffects,gateWidth,gateBaseDepth}',effectContext);
const {createBattleEffects,gateWidth,gateBaseDepth}=effectContext.effectModule;
const scene=new Scene(),hits=[],fx=createBattleEffects(scene,{gateColor:()=> '#39dc9c',portalFlashes:()=>hits}),state={x:0,enemies:[],defeated:[],gates:[{z:.18,ids:[0,1,2,3],reveal:0}],bullets:[],hostile:[]};
const rims=scene.getObjectByName('gate-rims'),portals=scene.getObjectByName('gate-energy'),ripples=scene.getObjectByName('gate-ripples'),m=new Matrix4();
for(const reveal of [0,.5,1])for(const quality of ['low','medium','high']){
 state.gates[0].reveal=reveal;fx.update(state,3,quality,{intensity:0});assert.equal(portals.count,4);assert.equal(rims.count,16);assert.equal(ripples.count,0);
 for(let i=0;i<4;i++){portals.getMatrixAt(i,m);const a=m.clone();rims.getMatrixAt(i*4+3,m);assert(Math.abs(m.elements[12]-a.elements[12])<1e-6);assert(Math.abs(m.elements[14]-a.elements[14])<1e-6);assert(Math.abs(m.elements[0]-gateWidth)<1e-6);assert(Math.abs(m.elements[0]-a.elements[0])<1e-6);assert(Math.abs(m.elements[10]-gateBaseDepth)<1e-6);assert(Math.abs(m.elements[13]-m.elements[5]/2)<1e-6)}
}
state.gates=[];hits.push({lane:0,z:.06,t:3,duration:.95,color:'#39dc9c',kind:'normal'});fx.update(state,3.18,'medium',{intensity:0});assert.equal(rims.count,0);assert.equal(ripples.count,2);assert(fx.gateShardCount>0);fx.update(state,4,'medium',{intensity:0});assert.equal(ripples.count,0);assert.equal(fx.gateShardCount,0);
console.log('PASS: full-width aligned gate emitter at all quality/reveal states; no idle rings; real crossing ripples and shards retained');

// Real crossing route identity, no record on approach/purification; one latest event, no stacked emitters.
run('prep()');assert.equal(run('heroAuraState(s,s.t)'),null);
for(let i=0;i<6;i++){
 run('prep();globalThis.auraId=[...rareEvolutionGates.keys()]['+i+'];s.gates=[{z:.3,ids:[auraId,auraId,auraId,auraId],born:0,reveal:1}];update(.01)');
 assert.equal(run('heroAuraState(s,s.t)'),null);
 run('cross(auraId)');assert.equal(run('heroAuraState(s,s.t).route'),i);assert.equal(run('heroAuraState(s,s.t).kind'),'rare');
 assert.equal(run('portalFlashes.at(-1).color'),run('heroAuraColors['+i+']'));assert.equal(run('portalFlashes.at(-1).color'),run('heroAuraState(s,s.t).color'));
 assert(run('heroAuraState(s,s.t).strength>0'));assert.equal(run('heroAuraState(s,s.t+2).kind'),'steady');
 assert.equal(run('heroAuraState(s,s.t+2).route'),i);
}
run('prep();cross(9)');assert.equal(run('portalFlashes.at(-1).color'),'#ff657c');assert.equal(run('heroAuraState(s,s.t).kind'),'bad');assert.equal(run('heroAuraState(s,s.t+2)'),null);
run('prep();portalFlash(0,.3,s.t,"#61fbd4",true)');assert.equal(run('heroAuraState(s,s.t)'),null);
run('cross(0);globalThis.oldHero=s;prep()');assert.equal(run('heroAuraState(s,s.t)'),null);assert(run('heroAuraState(oldHero,oldHero.t).strength>0'));
run('s.buildPoints=[4,2,0,0,0,0];s.fusionMask=8');assert(run('heroAuraState(s,s.t).fusion'));
console.log('PASS: real six-route crossings, negative/purify distinction, run reset, bounded latest event and persistent rank/fusion');
