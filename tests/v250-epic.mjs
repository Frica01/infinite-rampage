import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import {Float32BufferAttribute} from 'three'
import {boostEnemyVertexColors} from '../cartoon-style.mjs'
import {encodeBackup,parseBackup} from '../save-backup.mjs'
const els={},store={},sounds=[],el=()=>({style:{setProperty(){}},children:[],value:'0',hidden:false,classList:{toggle(){}},append(x){this.children.push(x)},setAttribute(){},addEventListener(){},getContext(){return new Proxy({}, {get:()=>()=>{}})}})
const math=Object.create(Math);math.random=()=>.5
const c=vm.createContext({document:{getElementById(id){return els[id]??=el()},createElement:el},innerWidth:390,innerHeight:844,devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},localStorage:{getItem:k=>store[k]??'{}',setItem(k,v){store[k]=v}},Math:math,console,battleAudio:{play(t){sounds.push(t);return true}}})
for(const f of ['visuals.js','boss-skills.js','game.js'])vm.runInContext(fs.readFileSync(f,'utf8'),c)
const run=x=>vm.runInContext(x,c)
run('globalThis.prepare=i=>{selected=i;start("endless");s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.crit=0};prepare(0)')
for(let i=0;i<4;i++){
 run('prepare('+i+');s.buildPoints[heroEpics[s.role].routes[0]]=4;s.buildPoints[heroEpics[s.role].routes[1]]=1')
 assert.equal(run('tryHeroEpic(s)'),false)
 // Real gate-crossing path, including ordinary build/fusion effects.
 run('globalThis.route=heroEpics[s.role].routes[1];globalThis.id=buildGatePools[route][0];s.x=s.lane=0;s.gates=[{z:.06001,ids:[id,id,id],born:-2,reveal:1,row:5}];update(.01)')
 assert(run('s.heroEpic===true&&s.heroEpicAt===s.t'))
 assert.equal(run('tryHeroEpic(s)'),false)
 assert.equal(sounds.filter(x=>x==='heroEpic'+i).length,1)
 assert.equal(run('heroEpicCount('+i+')'),0)
 if(i===0){
  run('s.enemies=[];enemy(false,0,0,.5);let target=s.enemies[0];target.hp=target.max=1e9;buildVoidPulse(s,target,{damage:1})')
  assert(run('Math.abs(s.voidReady-s.t-3.4)<1e-8'))
 }
 if(i===1){run('heroCounter(s)');assert.equal(run('heroFirePower(s)'),1.28);run('s.t+=3.1');assert.equal(run('heroFirePower(s)'),1)}
 if(i===2){
  run('s.enemies=[];enemy(false,0,0,.5);enemy(false,0,0,.51);s.enemies.forEach(e=>{e.hp=e.max=1000;e.shield=0});fusionIceStorm(s,s.enemies[0],{damage:100},true)')
  assert.equal(run('s.enemies[1].hp'),958)
 }
 if(i===3){
  run('s.talentCharge=0;s.bullets=[]')
  for(let j=0;j<9;j++)assert.equal(run('heroCharge(s,0)'),false)
  assert.equal(run('heroCharge(s,0)'),true)
 }
 run('finish(false);finish(false)');assert.equal(run('heroEpicCount('+i+')'),1)
 run('menu()');assert.equal(els.heroEpicPreview.hidden,false);els.heroEpicPreview.onclick();assert.equal(run('globalThis.rampageEpicPreview'),true)
 run('prepare('+i+')');assert(!run('s.heroEpic'));assert.equal(run('heroEpicCount('+i+')'),1)
}
assert.deepEqual(JSON.parse(store['rampage-v01']).heroMastery,[1,1,1,1])
run('s.buildPoints=[4,0,0,0,2,0];tryHeroEpic(s);menu()');assert.equal(run('heroEpicCount(3)'),1)
assert.deepEqual(parseBackup(encodeBackup({heroMastery:[1,2,3,4]})).heroMastery,[1,2,3,4]);assert.throws(()=>encodeBackup({heroMastery:[1,2,3]}));assert.throws(()=>encodeBackup({heroMastery:[0,0,0,-1]}))
assert.deepEqual(parseBackup(encodeBackup({coins:4})),{coins:4})
console.log('PASS: four real gate awakenings, four bounded perks, single settlement, fresh run, abandoned run, preview and old save compatibility')
const color=new Float32BufferAttribute([.65,.22,.12,.93,.93,.93,.02,.02,.02],3),old=Array.from(color.array)
assert.equal(boostEnemyVertexColors(color),1);assert(color.getX(0)-color.getZ(0)>old[0]-old[2]);assert.deepEqual(Array.from(color.array).slice(3),old.slice(3))
for(let i=0;i<12;i++){
 const b=fs.readFileSync('assets/art/ChibiEnemy'+i+'.glb'),l=b.readUInt32LE(12),g=JSON.parse(b.subarray(20,20+l)),bin=b.subarray(28+l),p=g.meshes[0].primitives[0],a=g.accessors[p.attributes.COLOR_0],offset=(g.bufferViews[a.bufferView].byteOffset||0)+(a.byteOffset||0),data=[]
 for(let k=0;k<a.count*3;k++)data.push(bin.readFloatLE(offset+k*4))
 const attr=new Float32BufferAttribute(data,3);assert(boostEnemyVertexColors(attr)>0);assert(Array.from(attr.array).every(v=>Number.isFinite(v)&&v>=0&&v<=1))
}
console.log('PASS: all 12 actual model palettes strengthened, bounded, neutral details preserved')

// Real finish path: independent cosmetic progression, one settlement, no reward for abandon or short runs.
run('delete best.heroWardrobe;prepare(0);finish(false)');assert.equal(run('best.heroWardrobe'),undefined);
run('prepare(0);s.t=60;s.kills=10;s.wave=5;finish(false);finish(false)');assert.equal(run('wardrobeEntry(0).score'),2);assert.equal(run('wardrobeEntry(1).score'),0);
run('menu();globalThis.locked=selectHeroOutfit(1)');assert.equal(run('locked'),false);
run('prepare(0);s.t=61;s.kills=10;s.wave=5;finish(false);menu()');assert.equal(run('wardrobeEntry(0).score'),3);assert(run('selectHeroOutfit(1)'));assert.equal(run('wardrobeEntry(0).outfit'),1);
run('prepare(0)');assert.equal(run('s.outfitTier'),1);run('s.t=600;s.kills=100;menu()');assert.equal(run('wardrobeEntry(0).score'),3);
run('prepare(1);s.t=70;s.kills=12;finish(false)');assert.equal(run('wardrobeEntry(1).score'),1);assert.equal(run('wardrobeEntry(0).score'),3);
run('menu();selected=0;showRole();selectHeroOutfit(0)');assert.equal(run('wardrobeEntry(0).outfit'),0);
const saved=JSON.parse(store['rampage-v01']);assert.deepEqual(parseBackup(encodeBackup(saved)).heroWardrobe,saved.heroWardrobe);
for(const bad of [[{score:0,flags:0,outfit:1}],Array.from({length:4},()=>({score:0,flags:0,outfit:2})),Array.from({length:4},()=>({score:2,flags:8,outfit:0}))])assert.throws(()=>encodeBackup({heroWardrobe:bad}));
assert.deepEqual(parseBackup(encodeBackup({coins:4,heroMastery:[1,2,3,4]})),{coins:4,heroMastery:[1,2,3,4]});
run('best.heroWardrobe=[{score:8,flags:7,outfit:2},null,null,null];selected=0;menu();prepare(0)');assert.equal(run('s.outfitTier'),2);assert.equal(run('s.damage'),run('roles[0].damage*trainingAttackMultiplier(s.mode,s.campaignStage,best.training||0)'));
console.log('PASS: cosmetic-only per-role settlement, first milestone bonus, locked choice, abandon, backup validation and old save');
