import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import {createExoticAsset,exoticKeys} from '../exotic-models.mjs'
import {validateProgress} from '../save-backup.mjs'
const counts=[]
for(const key of exoticKeys){const a=createExoticAsset(key),mesh=a.frame.children[0],g=mesh.geometry;assert.equal(a.frame.children.length,1);assert(a.footprint>0&&Number.isFinite(a.footprint));g.computeBoundingBox();assert(Math.abs(g.boundingBox.min.y)<1e-5&&Math.abs(g.boundingBox.max.y-1)<1e-5);assert(g.attributes.color.count===g.attributes.position.count);counts.push(g.attributes.position.count);assert(g.attributes.position.count<18000);g.dispose();mesh.material.dispose()}
assert.equal(new Set(counts).size,4)
const els={},el=()=>({style:{setProperty(){}},value:'0',hidden:false,children:[],classList:{toggle(){}},append(x){this.children.push(x)},setAttribute(){},addEventListener(){},getContext(){return new Proxy({}, {get:()=>()=>{}})}})
const c=vm.createContext({document:{getElementById(id){return els[id]??=el()},createElement:el},innerWidth:390,innerHeight:844,devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},localStorage:{getItem(){return '{}'},setItem(){}},Math,console})
for(const f of ['visuals.js','boss-skills.js','game.js'])vm.runInContext(fs.readFileSync(f,'utf8'),c)
const run=x=>vm.runInContext(x,c)
run('globalThis.prep=()=>{start("endless");s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.crit=0;s.lane=s.x=0};prep()')
assert.equal(run('enemyCatalog.length'),18)
for(let k=11;k<=14;k++){
 run('prep();enemy(false,'+k+',0,.5)');assert.equal(run('catalogKey(s.enemies[0])'),k+3)
 assert.equal(run('s.enemies[0].kind'),k)
}
run('prep();enemy(false,11,0,.5);globalThis.e=s.enemies[0];e.shot=0;updateRangedAttack(s,e,.01)')
assert(run('e.rangedCast.total===.85'));run('updateRangedAttack(s,e,.86)');assert(run('s.hostile.length===1&&s.hostile[0].lane===0'))
const coins=run('s.coins');run('damage(e,1e12);damage(e,1e12);finish(false)');assert.equal(run('s.coins'),coins+3);assert.equal(run('catalogState()[14].kills'),1)
run('prep();enemy(false,12,1,.5);e=s.enemies[0];e.shot=0;s.x=-1;updateRangedAttack(s,e,.01);s.x=1;updateRangedAttack(s,e,1.06)')
assert(run('s.hostile.length===1&&s.hostile[0].lane===-1'))
run('prep();enemy(false,13,0,.2);e=s.enemies[0];meleeMotion(s,e,.01);meleeMotion(s,e,1.06);e.z=.11;s.x=1;resolveMelee(s,e)')
assert(run('e.melee.state==="recover"&&e.exoticWeakUntil>s.t'));let hp=run('e.hp');run('damage(e,100)');assert.equal(run('e.hp'),hp-125)
run('prep();enemy(false,14,0,.08);e=s.enemies[0];damage(e,1e12)');assert(run('s.sporeClouds.length===1&&s.sporeClouds[0].until-s.t===1.8'))
assert.equal(run('exoticKind({...s,wave:1},0,{rest:false})'),0)
assert.equal(run('exoticKind({...s,wave:3},0,{rest:true})'),0)
assert.equal(run('exoticKind({...s,wave:3,nextExoticAt:s.t+8},0,{rest:false})'),0)
for(let world=0;world<4;world++){const x=run('(()=>{const old=Math.random;try{Math.random=()=>0;return exoticKind({...s,enemies:[],wave:3,world:'+world+'},0,{rest:false})}finally{Math.random=old}})()');assert.equal(x,11+world)}
const old=Array.from({length:14},()=>({seen:false,kills:0,first:''}));assert.equal(validateProgress({bestiary:old}).bestiary.length,14);assert.equal(validateProgress({bestiary:[...old,...old.slice(0,4)]}).bestiary.length,18);assert.throws(()=>validateProgress({bestiary:[...old,...old.slice(0,5)]}))
console.log('PASS: four distinct single-mesh procedural models, real ranged/melee/death paths, spawn gates and 14/18-entry save compatibility')
