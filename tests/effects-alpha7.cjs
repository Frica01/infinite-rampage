// CPU mock checks instance capacity and effect routing; this is NOT a GPU test.
const assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm');
class Vector { set(...values){this.values=values;return this;} }
class Object3D {constructor(){this.position=new Vector();this.rotation=new Vector();this.scale=new Vector();}updateMatrix(){this.matrix={position:this.position.values,scale:this.scale.values,rotation:this.rotation.values};}}
class Color { set(value){this.value=value;return this;}multiplyScalar(){return this;} }
class Attribute {constructor(count,itemSize){this.count=count;this.itemSize=itemSize;}setUsage(){}clearUpdateRanges(){this.ranges=[];}addUpdateRange(start,count){this.ranges.push([start,count]);}}
class InstancedMesh {constructor(geometry,material,count){this.material=material;this.instanceMatrix=new Attribute(count,16);this.instanceColor=new Attribute(count,3);this.matrices=[];this.colors=[];}setMatrixAt(i,m){this.matrices[i]=m;}setColorAt(i,c){this.colors[i]=c.value;}}
class Resource {constructor(...args){Object.assign(this,args[0]);}}
const T={Object3D,Color,InstancedMesh};for(const name of ['ShaderMaterial','MeshBasicMaterial','MeshStandardMaterial','PlaneGeometry','BoxGeometry','CylinderGeometry','OctahedronGeometry','RingGeometry','SphereGeometry','CircleGeometry'])T[name]=Resource;
const c=vm.createContext({T,depthScale:48,laneWidth:2.15,battlePosition:(p,l,z,y)=>p.set((l-.5)*2.15,y,-z*48),enemyAppearance:()=>({height:2})});
vm.runInContext(fs.readFileSync('cartoon-style.mjs','utf8').replace(/\bexport /g,''),c);
vm.runInContext(fs.readFileSync('battle-effects.mjs','utf8').replace(/^import .*$/gm,'').replace(/\bexport /g,'')+'\nthis.createBattleEffects=createBattleEffects;',c);
vm.runInContext(fs.readFileSync('visuals.js','utf8')+'\nthis.projectileDetail=projectileDetail;this.weaponVisualProfile=weaponVisualProfile;',c);
const batches=[], fx=c.createBattleEffects({add:x=>batches.push(x)},{projectileDetail:c.projectileDetail,weaponVisualProfile:c.weaponVisualProfile,bulletColor:()=> '#afffff',portalFlashes:()=>[],gateColor:()=> '#fff'});
const bolts=Array.from({length:350},(_,i)=>({lane:i%3-1,z:.4,weapon:7}));
const hostile=Array.from({length:150},(_,i)=>({lane:i%3-1,z:.4,kind:['drone','mage','boss'][i%3]}));
const state={enemies:[],gates:[],bullets:bolts,hostile,x:0};
const light={intensity:0};
fx.update(state,1,'medium',light);
const trails=batches.find(b=>b.name==='hostile-trails'),cores=batches.find(b=>b.name==='hostile-cores');
assert.equal(trails.count,150);assert.equal(cores.count,150);
assert.deepEqual(trails.colors.slice(0,3),['#ffad65','#c486ff','#ff4869']);
assert(trails.matrices[0].position[2]<cores.matrices[0].position[2]);
assert.equal(trails.instanceMatrix.ranges[0][1],150*16);
const full=fx.count;
fx.update(state,1,'low',light);assert.equal(trails.count,150);assert.equal(cores.count,150);assert(fx.count<full);
fx.update({...state,hostile:[]},2,'low',light);assert.equal(trails.count,0);assert.equal(cores.count,0);
console.log('PASS: 350 player shots + 150 hostile shots retain dedicated hostile core/trail, colors, correct trail direction, bounded upload, low-quality FX reduction and reset (mock only)');
// Alpha 8: separate batches preserve break feedback under projectile saturation.
const cracked={lane:0,z:.4,kind:9,shield:20,shieldMax:100,lastShieldHit:5};
const broken={lane:1,z:.4,kind:9,shield:0,shieldBreakAt:5,dead:true};
const injured={lane:-1,z:.4,kind:0,lastBodyHit:5};
const scene8={...state,enemies:[cracked,injured],defeated:[broken]};
fx.update(scene8,5.05,'medium',light);
const cracks=batches.find(b=>b.name==='shield-cracks'), bits=batches.find(b=>b.name==='impact-bits'), breaks=batches.find(b=>b.name==='shield-break-rings');
assert.equal(cracks.count,6);assert.equal(bits.count,12);assert.equal(breaks.count,1);assert.equal(cores.count,150);
fx.update(scene8,5.5,'low',light);assert.equal(breaks.count,0);assert.equal(bits.count,0);assert.equal(cracks.count,6);
fx.update({...state,enemies:[],defeated:[]},6,'low',light);assert.equal(cracks.count,0);assert.equal(breaks.count,0);
console.log('PASS: shield fracture, independent break/impact capacity, same-frame death effect, cleanup, hostile capacity preserved (mock only)');
// Beta 6: per-instance reveal, aligned frame geometry and independent ripple capacity.
const gateEnergy=batches.find(b=>b.name==='gate-energy'),gateRipples=batches.find(b=>b.name==='gate-ripples');
const rows=[{z:.48,ids:[0,1,3],reveal:0},{z:.2,ids:[0,1,3],reveal:1}];
fx.update({...state,gates:rows},8,'medium',light);
assert.equal(gateEnergy.count,6);assert.equal(gateEnergy.matrices[0].scale[1],2.13); // full geometry even at initial reveal
assert.equal(gateEnergy.matrices[3].scale[1],2.13);assert.deepEqual(gateEnergy.matrices[0].scale,gateEnergy.matrices[3].scale);assert(!('appear' in gateEnergy.material.uniforms));
assert.equal(gateRipples.count,0);
const rims=batches.find(b=>b.name==='gate-rims');assert.equal(rims.count,24);
for(let i=0;i<6;i++){const body=gateEnergy.matrices[i],base=rims.matrices[i*4+3];assert.equal(base.position[0],body.position[0]);assert.equal(base.position[2],body.position[2]);assert.equal(base.scale[0],body.scale[0]);assert.equal(base.scale[2],.384);}
console.log('PASS: full geometry at every reveal, aligned rectangular emitters, no idle floor rings (mock only)');
const flashList=Array.from({length:24},(_,i)=>({lane:i%3-1,z:.06,t:10,color:'#66ddaa',purify:i%2===0}));
const extraBatches=[];const fx6=c.createBattleEffects({add:x=>extraBatches.push(x)},{projectileDetail:c.projectileDetail,weaponVisualProfile:c.weaponVisualProfile,bulletColor:()=> '#afffff',portalFlashes:()=>flashList,gateColor:()=> '#fff'});
const ripples=extraBatches.find(b=>b.name==='gate-ripples');
fx6.update({...state,gates:[rows[0]]},10.1,'medium',light);
assert.equal(ripples.count,48);assert.equal(extraBatches.find(b=>b.name==='gate-shards').count,288);assert.equal(extraBatches.find(b=>b.name==='hostile-cores').count,150);assert.equal(ripples.instanceMatrix.ranges[0][1],48*16);
fx6.update({...state,gates:[rows[0]]},10.1,'low',light);assert.equal(ripples.count,24);assert.equal(extraBatches.find(b=>b.name==='gate-shards').count,120);
fx6.update({...state,gates:[]},10.66,'medium',light);assert.equal(ripples.count,0);assert.equal(extraBatches.find(b=>b.name==='gate-shards').count,0);
console.log('PASS: 24 gate flashes + active gate row survive 350 player/150 hostile projectiles, low-quality budget and expiry (mock only)');
// Beta 7: contact shadows reuse one batch, follow rendered squad transforms, retain attack FX.
const soft=batches.find(b=>b.name==='soft-contact-shadows');
const armyContacts=Array.from({length:24},(_,i)=>({root:{position:{x:i*.04,z:-2-i*.2},scale:{x:1.5}},contactVehicle:i%4===0}));
fx.update({...state,enemies:Array.from({length:180},(_,i)=>({lane:i%3-1,z:.7,kind:0}))},11,'low',light,armyContacts);
assert.equal(soft.count,204);assert.equal(soft.matrices[180].position[2],-2);assert(Math.abs(soft.matrices[181].position[0]-.04)<1e-9);assert.equal(cores.count,150);assert.equal(soft.instanceMatrix.ranges[0][1],204*16);
fx.update(state,12,'low',light,[]);assert.equal(soft.count,1);fx.update(null,12,'low',light);assert.equal(soft.count,0);
console.log('PASS: 180 enemies + 24 rendered squad shadows fit original batch; aligned transforms, hostile capacity and cleanup (mock only)');
// Beta 8: a maximum lightning volley used to fill the shared cylinder batch
// before later bullets had a chance to draw. Primary shots must be contiguous.
const playerBolts=batches.find(b=>b.name==='player-bolts');
const mixed=Array.from({length:350},(_,i)=>({lane:i===349?1:-1,z:.3+i*.001,weapon:i===349?0:7}));
fx.update({...state,bullets:mixed,ultimateFlash:{kind:'orbital',lane:0,z:.4,until:20.65}},20,'medium',light);
assert(playerBolts.count>=351&&playerBolts.count<=351+64*3);
assert.equal(playerBolts.matrices[349].position[0],1.075);
assert.equal(playerBolts.matrices[350].position[1],12); // orbital beam before decorative trails
assert.equal(cores.count,150);
fx.update({...state,bullets:mixed},20,'low',light);
assert.equal(playerBolts.count,350);assert.equal(playerBolts.matrices[349].position[0],1.075);
console.log('PASS: all 350 primary player shots and orbital beam precede bounded optional trails; 150 hostile cores retained (mock)');
// Beta 9: decoration stays behind the primary bolt and has bounded lateral sway.
const lightning={lane:0,z:.4,weapon:7};
for(let i=0;i<120;i++){
 fx.update({...state,bullets:[lightning],hostile:[]},i/120,'medium',light);
 assert.equal(playerBolts.count,4);
 for(const m of playerBolts.matrices.slice(1,4)){
  assert(Math.abs(m.position[0]+1.075)<=.035*2.15+1e-9);
  assert(m.position[2]>-.4*48);
 }
}
console.log('PASS: softened lightning decoration remains bounded behind actual projectile, preserves primary shot and original instance count (mock)');
// Beta 12: actual impact batch follows shared pulse, no extra instance capacity.
const pulseEnemy={lane:0,z:.5,kind:0,lastBodyHit:30,hitStrength:1};
fx.update({...state,enemies:[pulseEnemy]},30,'medium',light);
assert.equal(bits.count,4);const early=bits.matrices[0].scale[0];
fx.update({...state,enemies:[pulseEnemy]},30.08,'medium',light);
assert.equal(bits.count,4);assert(bits.matrices[0].scale[0]<early);assert.equal(cores.count,150);
fx.update({...state,enemies:[pulseEnemy]},30.17,'medium',light);assert.equal(bits.count,0);
console.log('PASS: body hit spark scales with shared pulse, expires and preserves hostile cores (mock only)');

// Real destruction routing in the CPU instance mock, independent of the projectile cap.
vm.runInContext('this.deathVisualEvents=deathVisualEvents;this.deathFragment=deathFragment;this.recordCombatDeath=recordCombatDeath;',c);
const destructionBatches=[],destruction=c.createBattleEffects({add:x=>destructionBatches.push(x)},{projectileDetail:c.projectileDetail,weaponVisualProfile:c.weaponVisualProfile,bulletColor:()=> '#afffff',portalFlashes:()=>[],gateColor:()=> '#fff',deathVisualEvents:c.deathVisualEvents,deathFragment:c.deathFragment});
const crowded={...state,t:5,enemies:Array.from({length:180},(_,i)=>({kind:i%15,lane:i%3-1,z:.4,dead:false}))};
for(let i=0;i<180;i++)c.recordCombatDeath(crowded,{kind:[3,4,2][i%3],lane:i%3-1,z:.4});
destruction.update(crowded,5.2,'high',light);
assert(destruction.deathFragmentCount>0&&destruction.deathFragmentCount<=24);
for(const name of ['death-plates','death-rocks','death-drops'])assert(destructionBatches.find(x=>x.name===name).count>0);
assert.equal(destructionBatches.find(x=>x.name==='hostile-cores').count,150);
destruction.update(crowded,7,'high',light);assert.equal(destruction.deathFragmentCount,0);
console.log('PASS: three independent destruction batches, stress cap and expiry, hostile projectiles preserved (mock)');
