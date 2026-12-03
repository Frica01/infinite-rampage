import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import {heroShowcasePose} from '../cartoon-style.mjs'
const els={},el=()=>({style:{},value:'0',hidden:false,children:[],classList:{toggle(){}},append(x){this.children.push(x)},setAttribute(){},addEventListener(){},getContext(){return new Proxy({}, {get:()=>()=>{}})}})
const c=vm.createContext({document:{getElementById(id){return els[id]??=el()},createElement:el},innerWidth:390,innerHeight:844,devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},localStorage:{getItem(){return '{}'},setItem(){}},Math:Object.create(Math),console})
for(const f of ['visuals.js','boss-skills.js','game.js'])vm.runInContext(fs.readFileSync(f,'utf8'),c)
const run=x=>vm.runInContext(x,c)
const signatures=new Set();let samples=0
for(let k=0;k<11;k++){
 signatures.add(JSON.stringify(run('lifePose({kind:'+k+',z:.4},2,.2,true,"high")')))
 for(let j=0;j<=20;j++)for(const q of ['high','low'])for(const moving of [true,false]){
  const p=run('lifePose({kind:'+k+',z:.5},2,'+j/20+','+moving+',"'+q+'")')
  assert(Object.values(p).every(Number.isFinite));assert(Math.abs(p.pitch)<=.08&&Math.abs(p.roll)<=.06&&Math.abs(p.squash)<=.09&&p.lift<=.06);samples++
 }
}
assert.equal(signatures.size,11)
assert.equal(run('lifePose({kind:4,z:1.2},2,.25,true,"low").squash'),0)
assert.equal(run('lifePose({kind:4,z:.5,dead:true},2,.25,true,"high").lift'),0)
const warn=run('lifePose({kind:4,z:.5,melee:{state:"windup",left:.1,total:1}},2,.25,true,"high")');assert(warn.squash<0&&warn.stride===0)
assert(run('lifePose({kind:8,boss:true,visualBornAt:0,z:1.18},.3,.2,true,"low").pitch<0'))
assert.equal(run('lifePose({kind:8,boss:true,visualBornAt:0,z:1.18},1,.2,true,"high").pitch'),0)
assert.equal(run('lifePose({kind:8,boss:true,visualBornAt:0,z:1.18,cast:{left:.1,total:1}},.3,.2,true,"high").pitch'),0)
console.log('PASS: '+samples+' bounded enemy samples, 11 signatures, warning precedence, distant/dead isolation and boss intro')
const hero=new Set()
for(let i=0;i<4;i++){
 const p=heroShowcasePose(i,.7);hero.add(JSON.stringify(p));assert(Math.abs(p.lift)<=.016&&Math.abs(p.pitch)<=.024&&Math.abs(p.roll)<=.023)
 assert.equal(run('combatPose('+i+',0,null,.5,2.4,0).idleScale'),1)
 assert.notEqual(run('combatPose('+i+',0,null,.5,0,0).idleScale'),1)
 assert.equal(run('combatPose('+i+',0,null,.5,0,0,true).idleLift'),0)
}
assert.equal(hero.size,4)
run('start("endless");grantSupport(s,2,0);s.t=.24;updateSupport(s)')
assert(run('supportLife.get(s).length===1&&supportLife.get(s)[0].kind==="in"&&s.team===2'))
run('s.t=.48;updateSupport(s);s.t=20.24;updateSupport(s)')
assert(run('supportLife.get(s).at(-1).kind==="out"&&s.team===2'))
run('s.t=20.48;updateSupport(s)');assert.equal(run('s.team'),1)
run('for(let i=0;i<100;i++)recordSupportLife(s,{type:0,count:1},"in")');assert.equal(run('supportLife.get(s).length'),12)
run('s.t+=1;drawLifeDetails(ctx,()=>({x:100,y:100,k:1}),s,"low")');assert.equal(run('supportLife.get(s).length'),0)
run('start("endless")');assert.equal(run('supportLife.has(s)'),false)
run('Math.random=()=>{throw Error("visual RNG")};lifePose({kind:4,z:.5},1,.25,true,"high");drawLifeDetails(ctx,()=>({x:100,y:100,k:1}),s,"high")')
console.log('PASS: four hero idle profiles, exact support lifecycle, bounded visual effects, fresh run and RNG isolation')

// PLAYER FEEDBACK III: shared pure locomotion, bounded and deterministic for all species.
const modes=new Set();
for(let k=0;k<15;k++)for(const q of ['low','high'])for(let j=0;j<40;j++){
 const p=run('enemyLocomotion({kind:'+k+',z:.5,walkSpeed:2,visualBornAt:0},'+j/10+',"'+q+'")');
 modes.add(p.mode);assert(Object.entries(p).every(([k,v])=>k==='mode'||Number.isFinite(v)));
 assert(p.lift>=0&&p.lift<=.70&&p.squash>=.70&&p.squash<=1.15&&Math.abs(p.pitch)<=.19&&Math.abs(p.bank)<=.13);
}
for(const mode of ['walk','run','roll','fly','hop','crawl','hover','heavy'])assert(modes.has(mode));
for(let k=0;k<15;k++){
 const p=run('enemyLocomotion({kind:'+k+',z:.5,walkSpeed:2,melee:{state:"windup"}},2,"high")');assert.equal(p.mode,'warning');assert.equal(p.turn,0);assert.equal(p.lift,0);
 const d=run('enemyLocomotion({kind:'+k+',z:.5,dead:true},2,"high")');assert.equal(d.mode,'neutral');
}
assert.equal(run('enemyLocomotion({kind:13,melee:{state:"dash"}},2).mode'),'charge');
assert(run('enemyLocomotion({kind:3,walkSpeed:2},1).lift>.3'));
assert(run('enemyLocomotion({kind:2,walkSpeed:2},1).turn>0'));
assert.equal(run('enemyLocomotion({kind:2,walkSpeed:0},1).turn'),0);
assert(run('(()=>{const e={kind:4,z:.4,lane:1,walkSpeed:2,hp:50},before=JSON.stringify(e);enemyLocomotion(e,2);return before===JSON.stringify(e)})()'));
console.log('PASS: shared species locomotion, warning/death precedence, bounds, deterministic and no combat mutation');
