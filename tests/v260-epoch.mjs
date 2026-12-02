import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import {bossKeys,createExoticAsset} from '../exotic-models.mjs'
const shapes=new Set()
for(const key of bossKeys){
 const a=createExoticAsset(key),mesh=a.frame.children[0],g=mesh.geometry;g.computeBoundingBox();
 assert.equal(a.frame.children.length,1);assert(g.attributes.position.count<24000&&g.attributes.position.count===g.attributes.color.count)
 assert(Math.abs(g.boundingBox.min.y)<1e-5&&Math.abs(g.boundingBox.max.y-1)<1e-5&&Number.isFinite(a.footprint))
 shapes.add(JSON.stringify([g.attributes.position.count,a.footprint]));g.dispose();mesh.material.dispose()
}
assert.equal(shapes.size,8)
const els={},el=()=>({style:{},value:'0',hidden:false,children:[],classList:{toggle(){}},append(x){this.children.push(x)},setAttribute(){},addEventListener(){},getContext(){return new Proxy({}, {get:()=>()=>{}})}})
const c=vm.createContext({document:{getElementById(id){return els[id]??=el()},createElement:el},innerWidth:390,innerHeight:844,devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},localStorage:{getItem(){return '{}'},setItem(){}},Math,console})
for(const f of ['visuals.js','boss-skills.js','game.js'])vm.runInContext(fs.readFileSync(f,'utf8'),c)
const run=x=>vm.runInContext(x,c)
const model=fs.readFileSync('battle-models.mjs','utf8'),m=vm.createContext({models:new Map(),enemyModels:Array.from({length:12},(_,i)=>'ChibiEnemy'+i)})
vm.runInContext(model.slice(model.indexOf('export function enemyAppearance'),model.indexOf('// Resolve world-facing aim')).replace('export ',''),m)
const a=m.enemyAppearance
for(const [i,theme] of ['keyboard','chicken','cat','office','ball','ai','sentinel','world'].entries()){
 const e={boss:true,fixed:true,theme,worldBoss:theme==='world',hiddenBoss:theme==='sentinel',hp:123,max:123,z:.52,bossAge:.7,visualBornAt:0};
 c.e=e;run('assignBossArt(e)');assert.equal(a(e).key,bossKeys[i]);assert.equal(a(e).height,theme==='world'?7.4:5.1);assert.equal(e.hp,123);assert(run('bossEpochArrival(e,2)>0'))
 e.bossAge=2;assert.equal(run('bossEpochArrival(e,2)'),0)
}
assert.equal(a({boss:true}).key,'ChibiEnemy8')
run('start("campaign");s.t=88;update(.01)')
assert(run('s.enemies.some(e=>e.fixed&&e.bossArt==="BossKeyboard")'))
run('start("endless");s.hiddenAccepted=true;startHiddenBoss(s)')
assert(run('s.enemies.some(e=>e.hiddenBoss&&e.bossArt==="BossSentinel")'))
const groups=new Set()
for(let world=0;world<4;world++){
 run('start("endless");s.world='+world+';s.wave=6;s.t=120;globalThis.base=endlessEcologySquad(s,3,{})')
 const types=run('epochSquad(s,base,{})');groups.add(JSON.stringify(types));assert.equal(types.length,3);assert.equal(types.filter(k=>k>=11).length,1);assert(types.includes(11+world))
 assert.equal(run('epochSquad(s,base,{rest:true})===base'),true)
 assert.equal(run('epochSquad(s,base,{surge:true})===base'),true)
 run('s.epochTurns=1');assert(run('epochSquad(s,base,{})===base'))
 run('s.epochTurns=0;s.nextExoticAt=s.t+8');assert(run('epochSquad(s,base,{})===base'))
 run('s.nextExoticAt=0;enemy(false,11,0,.5)');assert(run('epochSquad(s,base,{})===base'))
}
assert.equal(groups.size,4)
run('start("endless");s.world=0;s.t=110;s.wave=6;s.bossWave=6;s.spawn=0;s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);update(.01)')
assert(run('s.enemies.filter(e=>e.epochName==="街头车队").length===3&&s.enemies.filter(e=>e.kind>=11).length===1&&s.nextExoticAt>s.t&&s.nextEcologyAt>s.t&&s.epochTurns===1'))
console.log('PASS: eight distinct normalized boss assets, actual fixed/hidden boss routing, unchanged base dimensions and HP, four world squad choices, real bounded spawn replacement and cooldown')
