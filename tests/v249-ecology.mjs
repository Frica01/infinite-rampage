import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import {encodeBackup,parseBackup} from '../save-backup.mjs'
const els={},store={},el=()=>({style:{},children:[],value:'0',hidden:false,classList:{toggle(){}},append(x){this.children.push(x)},setAttribute(){},addEventListener(){},getContext(){return new Proxy({}, {get:()=>()=>{}})}})
const math=Object.create(Math);let seed=42;math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
const c=vm.createContext({document:{getElementById(id){return els[id]??=el()},createElement:el},innerWidth:390,innerHeight:844,devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},localStorage:{getItem:k=>store[k]??'{}',setItem(k,v){store[k]=v}},Math:math,console})
for(const f of ['visuals.js','boss-skills.js','game.js'])vm.runInContext(fs.readFileSync(f,'utf8'),c)
const run=x=>vm.runInContext(x,c)
run('globalThis.prepare=()=>{start("endless");s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.crit=0};prepare()')
const groups=new Set()
for(let w=0;w<4;w++){
 run('prepare();s.world='+w+';s.wave=6;s.t=120')
 const types=run('(()=>{const rng=Math.random;try{Math.random=()=>.1;return endlessEcologySquad(s,3,{rest:false,surge:false})}finally{Math.random=rng}})()')
 groups.add(JSON.stringify(types));assert.equal(types.length,3)
 assert.equal(run('spawnCampaignSquad(s,endlessEcologySquad(s,3,{}),[-1,0,1],.05)'),3)
 assert(run('s.enemies.length===3&&s.enemies.every(e=>e.squadId===1)&&s.enemies.every((e,i)=>e.squadRank===i)'))
 assert.equal(run('endlessEcologySquad(s,9,{})'),null)
 run('s.enemies[0].dead=true');assert(run('!squadPredecessors(s.enemies).has(s.enemies[1])'))
 run('s.enemies=[];s.nextEcologyAt=s.t+18');assert.equal(run('endlessEcologySquad(s,3,{})'),null)
 run('s.nextEcologyAt=0');for(const expr of ['endlessEcologySquad(s,2,{})','endlessEcologySquad(s,5,{rest:true})','endlessEcologySquad(s,5,{surge:true})'])assert.equal(run(expr),null)
}
assert.equal(groups.size,4)
run('prepare();s.wave=5');assert.equal(run('endlessEcologySquad(s,9,{})'),null)
run('start("campaign");s.wave=8');assert.equal(run('endlessEcologySquad(s,9,{})'),null)
console.log('PASS: four endless formations, same spawn slots, cap and cooldown, no early-wave or campaign changes')
run('prepare();enemy(false,9,0,.55);enemy(false,0,0,.5);globalThis.guard=s.enemies[0];globalThis.target=s.enemies[1];target.shield=0;guard.auraTimer=0;shieldAllies(s,guard,.01)')
assert(run('target.shield===target.max*.15&&ecologyRuns.get(s).at(-1).kind==="shield"'))
run('guard.auraTimer=0;shieldAllies(s,guard,.01)');assert.equal(run('ecologyRuns.get(s).length'),1)
run('enemy(false,10,0,.55);s.enemies.at(-1).healTimer=0;target.hp=target.max*.5;update(.01)')
assert(run('Math.abs(target.hp-target.max*.57)<1e-8&&ecologyRuns.get(s).some(f=>f.kind==="heal")'))
run('prepare();s.wave=6;enemy(false,5,0,.5);enemy(false,0,0,.51);s.enemies[1].elite=false;globalThis.pred=s.enemies[0];globalThis.prey=s.enemies[1];pred.feedTimer=0;globalThis.before=pred.max;updatePredator(s,pred,.01)')
assert(run('pred.feedCast&&pred.feeds==null&&!prey.dead'))
run('s.t+=.2;damage(pred,1);updatePredator(s,pred,.01)')
assert(run('!pred.feedCast&&!prey.dead&&pred.max===before'))
run('pred.feedTimer=0;updatePredator(s,pred,.01);updatePredator(s,pred,.89)')
assert(run('pred.feedCast&&!prey.dead'))
run('s.t+=.9;updatePredator(s,pred,.02)')
assert(run('pred.feeds===1&&prey.dead&&Math.abs(pred.max-before*1.2)<1e-8&&ecologyRuns.get(s).at(-1).kind==="feed"&&s.kills===0'))
run('enemy(false,0,0,.51);s.enemies.at(-1).elite=false;pred.feedTimer=0;updatePredator(s,pred,.01);updatePredator(s,pred,1)')
assert(run('pred.feeds===2&&Math.abs(pred.max-before*1.4)<1e-8'))
run('enemy(false,0,0,.51);s.enemies.at(-1).elite=false;pred.feedTimer=0;updatePredator(s,pred,10)')
assert(run('pred.feeds===2&&!pred.feedCast&&!s.enemies.at(-1).dead&&pred.max<=before*1.4'))
run('prepare();s.wave=6;s.t=10;enemy(false,5,-1,.55);pred=s.enemies[0];pred.nextHuntAt=0;pred.feedTimer=999;s.x=2;updatePredator(s,pred,.01)')
assert(run('pred.huntCast.to===0&&pred.lane===-1'));run('s.x=-1;updatePredator(s,pred,.79)');assert(run('pred.lane===-1&&pred.huntCast.to===0'));run('updatePredator(s,pred,.02)');assert(run('pred.targetLane===0&&pred.lane===-1&&!pred.huntCast'))
run('pred.targetLane=null;pred.nextHuntAt=0;s.x=2;updatePredator(s,pred,.01);enemy(false,0,0,.55);updatePredator(s,pred,1)');assert(run('pred.targetLane==null&&!pred.huntCast'))
run('prepare();s.wave=5;enemy(false,5,0,.5);pred=s.enemies[0];pred.feedTimer=0;updatePredator(s,pred,1)');assert(run('!pred.feedCast&&!pred.huntCast'))
console.log('PASS: real feed warning, damage interrupt, two-stage cap, no fake kill, stable adjacent hunt and occupied destination cancellation')
run('prepare();for(let i=0;i<5;i++){enemy(false,0,0,.4);let e=s.enemies.at(-1);e.elite=i===0;e.mutation=[null,"巨型","狂暴","晶化",null][i];e.rareHunt=i===4;damage(e,1e12);damage(e,1e12)}')
assert.equal(run('variantAtlas()'),0);assert.equal(run('variantRuns.get(s)'),31);run('finish(false)');assert.equal(run('variantAtlas()'),31);assert.equal(JSON.parse(store['rampage-v01']).variantAtlas,31)
run('prepare();menu()');assert.equal(run('variantAtlas()'),31)
assert.equal(parseBackup(encodeBackup({variantAtlas:31})).variantAtlas,31);assert.throws(()=>encodeBackup({variantAtlas:32}))
assert.deepEqual(parseBackup(encodeBackup({coins:4})),{coins:4})
console.log('PASS: real variant kills only, settlement collection, backward-compatible backup')
run('prepare();for(let i=0;i<100;i++)recordEcology(s,{lane:0,z:.5},{lane:1,z:.4},"heal")');assert.equal(run('ecologyRuns.get(s).length'),24)
run('s.t+=1;drawEcology(ctx,()=>({x:100,y:100,k:1}),s,"low")');assert.equal(run('ecologyRuns.get(s).length'),0)
run('(()=>{const rng=Math.random;try{Math.random=()=>{throw Error("visual RNG")};drawEcology(ctx,()=>({x:100,y:100,k:1}),s,"high")}finally{Math.random=rng}})()')
assert.equal(run('new Set([{elite:true},{mutation:"巨型"},{mutation:"狂暴"},{mutation:"晶化"},{rareHunt:true}].map(e=>ecologyMark(e)[0])).size'),5)
assert.equal(run('ecologyMark({boss:true,elite:true})'),null)
console.log('PASS: bounded cosmetic records, five variant palettes, cleanup and RNG isolation')

// DOPAMINE II: actual depth and canonical formation ETA; no extra reward farming.
run('prepare();s.t=10;enemy(false,0,0,1.18);globalThis.entry=s.enemies[0];globalThis.base=entry.z;beginRoadEntry(entry)')
assert(run('entry.z>3.8&&entry.z<4.5&&formationDepth(entry)===base'))
run('advanceRoadEntry(entry,null,.02,.36)')
assert(run('entry.z>2&&entry.z<3&&Math.abs(formationDepth(entry)-(base-.02))<1e-8'))
run('advanceRoadEntry(entry,null,.02,.36)')
assert(run('!entry.roadEntry&&Math.abs(entry.z-(base-.04))<1e-8'))
run('prepare();s.t=8;globalThis.priorSpawn=s.spawn;globalThis.priorWave=s.wave;globalThis.priorCoins=best.coins||0;globalThis.priorXp=s.xp;globalThis.priorKills=s.kills')
assert(run('callManualSurge()&&s.enemies.length===20&&s.manualSurgeSpawned===20&&s.enemies.every(e=>e.bonusWave&&e.roadEntry&&!e.elite&&!e.mutation)&&new Set(s.enemies.map(e=>e.lane)).size===4'))
assert(run('!callManualSurge()&&s.spawn===priorSpawn&&s.wave===priorWave&&s.manualSurgeAt===38'))
run('for(const e of s.enemies)damage(e,1e12)')
assert(run('s.manualSurgeKills===20&&s.kills===priorKills&&s.xp===priorXp&&(best.coins||0)===priorCoins'))
run('s.enemies=[];s.t=37.99');assert(run('!callManualSurge()'))
run('s.t=38;enemy(true,8,0,.5)');assert(run('!callManualSurge()'))
run('s.enemies=[];for(let i=0;i<5;i++)enemy(false,0,0,.5)');assert(run('!callManualSurge()'))
run('s.enemies=[];s.mysteryTrial={status:"active"}');assert(run('!callManualSurge()'))
run('s.mysteryTrial=null;phase="pause"');assert(run('!callManualSurge()'))
run('start("campaign");s.t=50');assert(run('!callManualSurge()'))
run('prepare();s.t=8;callManualSurge();s.bullets=[{lane:s.enemies[0].lane,z:1.1,speed:1,damage:1e12,pierce:1,hit:new Set()}];update(.01)')
assert(run('s.manualSurgeKills==null&&s.enemies[0].z>3.7&&s.bullets.length===1'))
run('prepare()');for(const [seconds,count] of [[8,20],[59.99,20],[60,24],[120,28],[180,32],[240,36],[300,40],[999,40]]){run('s.t='+seconds);assert.equal(run('manualSurgeSize(s)'),count)}
run('prepare();s.t=300');assert(run('callManualSurge()&&s.enemies.length===40&&s.manualSurgeSpawned===40&&new Set(s.enemies.map(e=>e.lane)).size===4&&s.enemies.every(e=>e.z<=4.5&&e.roadEntry&&e.bonusWave)'))
assert(run('battleLanes.every(l=>s.enemies.filter(e=>e.lane===l).length===10)'))
run('prepare();s.t=300;enemy(false,0,0,1.65)');assert(run('!manualSurgeState(s).ready&&!callManualSurge()&&s.enemies.length===1&&!s.manualSurges'))
run('prepare();s.t=300;for(let i=0;i<150;i++)s.enemies.push({dead:true});');assert(run('!callManualSurge()&&!s.manualSurges'))
console.log('PASS: time-scaled 20-40 surge, exact wave size, capacity and all-or-nothing')
console.log('PASS: road entry physical depth, exact handoff ETA, manual challenge cooldown/cap/boss/mode guards, no progression reward or invisible bullet hits')
// DOPAMINE III: charge is a single, bounded per-round value; real kill path only.
run('prepare();globalThis.normalKill=()=>{enemy(false,0,0,.5);damage(s.enemies.at(-1),1e12)};for(let i=0;i<24;i++)normalKill()')
assert(run('s.airstrikeEnergy===96&&!launchAirstrike()'))
run('normalKill();normalKill()');assert(run('s.airstrikeEnergy===100&&s.kills===26'))
assert(run('!launchAirstrike()&&s.airstrikeEnergy===100'))
run('s.enemies=[];s.t=8;callManualSurge();for(const e of s.enemies)damage(e,1e12)')
assert(run('s.airstrikeEnergy===100&&s.manualSurgeKills===20&&s.kills===26'))
run('prepare();s.airstrikeEnergy=100;s.crit=.8;s.leech=.8;s.hp=s.maxHp*.5;globalThis.beforeHealth=s.hp;globalThis.targets=[];for(const [k,l] of [[0,-1],[4,0],[5,1],[2,2],[8,0],[0,1]]){enemy(k===8,k,l,.5);let e=s.enemies.at(-1);e.elite=false;e.shield=0;e.hp=e.max=1000;e.armorBroken=true;targets.push(e)}targets[5].elite=true;targets[4].hp=20;globalThis.beforeCoins=best.coins||0;globalThis.beforeXp=s.xp')
assert(run('launchAirstrike()&&s.airstrikeEnergy===0&&s.airstrikeUses===1&&targets[0].dead&&targets[1].dead&&targets[2].hp===700&&targets[3].hp===850&&targets[4].hp===1&&targets[5].hp===850'))
assert(run('s.kills===2&&s.xp===beforeXp+24&&(best.coins||0)===beforeCoins&&s.hp===beforeHealth&&s.enemies.length===6&&s.airstrikeFX.kills===2&&s.airstrikeFX.marks.length<=12&&!launchAirstrike()'))
run('prepare();s.airstrikeEnergy=100;enemy(true,8,0,1.18,false,true);globalThis.guard=s.enemies[0];guard.hp=guard.max*.75;guard.siegeGuard={at:null,budget:0,duel:true};globalThis.guardHP=guard.hp')
assert(run('launchAirstrike()&&guard.hp===guardHP&&guard.siegeGuard.blockedAt===s.t'))
run('prepare();s.airstrikeEnergy=0;s.t=8;callManualSurge();for(const e of s.enemies)damage(e,1e12)');assert(run('!s.airstrikeEnergy&&s.kills===0&&s.manualSurgeKills===20'))
run('prepare();s.airstrikeEnergy=100;s.t=8;callManualSurge();s.enemies.forEach(e=>{e.z=.5;delete e.roadEntry});globalThis.preXp=s.xp;launchAirstrike()')
assert(run('s.airstrikeEnergy===0&&s.manualSurgeKills===20&&s.kills===0&&s.xp===preXp'))
run('prepare();s.airstrikeEnergy=100;enemy(false,0,0,.5);phase="pause"');assert(run('!launchAirstrike()&&s.airstrikeEnergy===100&&!s.enemies[0].dead'))
run('start("campaign");s.airstrikeEnergy=100;enemy(false,0,0,.5)');assert(run('launchAirstrike()&&s.enemies[0].dead&&s.airstrikeEnergy===0'))
run('prepare()');assert(run('!s.airstrikeEnergy&&!s.airstrikeFX'))
console.log('PASS: real 25-kill charge, no bonus/strike recharge, light clear, fixed ratios/nonlethal floor, boss approach guard, no extra coins/heal/split, pause and new round isolation')

run('prepare();s.wave=2');assert(run('naturalPredatorSquad(s,3,{})===null'))
run('s.wave=3');assert(run('naturalPredatorSquad(s,2,{})===predatorPair&&naturalPredatorSquad(s,3,{})===predatorTrio&&naturalPredatorSquad(s,3,{rest:true})===null'))
run('prepare();s.t=44;s.wave=3;s.bossWave=3;s.spawn=0;s.x=s.lane=2;update(1/60)')
assert(run('s.predatorPacks===1&&s.enemies.filter(e=>e.predatorPack).length===2&&s.enemies.filter(e=>e.predatorPack&&e.kind===0).every(e=>!e.elite&&!e.mutation)'))
run('for(let i=0;i<300&&!(s.feedCompleted>0);i++)update(1/60)')
assert(run('s.feedAttempts>=1&&s.feedCompleted===1&&s.kills===0&&s.enemies.some(e=>e.kind===5&&e.feeds===1&&e.max<=e.feedBase*1.4+1e-8)'))
run('prepare();s.wave=3;s.t=44;enemy(false,5,0,.9);enemy(false,0,0,.96);globalThis.p4=s.enemies[0];globalThis.prey4=s.enemies[1];p4.predatorPack=prey4.predatorPack=1;prey4.elite=false;p4.feedTimer=0;updatePredator(s,p4,.01);damage(prey4,1);updatePredator(s,p4,.01)')
assert(run('s.feedAttempts===1&&s.feedInterrupted===1&&!p4.feedCast&&!prey4.dead'))
console.log('PASS: natural wave-three spawn replacement and real update feed, same-frame prey damage interrupts')
run('prepare();s.wave=3;s.t=44;s.predatorPacks=1');assert(run('naturalPredatorSquad(s,2,{})===fusionPairs[1]&&naturalPredatorSquad(s,3,{})===fusionTrios[1]'))
run('prepare();s.wave=3;s.t=44;s.predatorPacks=2;spawnCampaignSquad(s,naturalPredatorSquad(s,2,{}),[0],.10);globalThis.absorber=s.enemies[1];globalThis.meal=s.enemies[0];absorber.z=.65;meal.z=.52;absorber.feedTimer=0;globalThis.maxBefore=absorber.max;globalThis.coinsBefore=s.coins;globalThis.xpBefore=s.xp;updatePredator(s,absorber,.01)')
assert(run('absorber.kind===1&&meal.kind===3&&absorber.fusionPredator&&absorber.feedCast?.prey===meal&&!meal.dead'))
run('globalThis.distanceBefore=Math.abs(absorber.z-meal.z);updatePredator(s,absorber,.3)')
assert(run('Math.abs(absorber.z-meal.z)<distanceBefore&&!meal.dead&&absorber.max===maxBefore'))
run('s.t+=.7;updatePredator(s,absorber,.61)')
assert(run('meal.dead&&absorber.feeds===1&&absorber.feedKinds[0]===3&&Math.abs(absorber.max-maxBefore*1.2)<1e-8&&absorber.feedVisualScale===1&&s.crossSpeciesFeeds===1&&s.kills===0&&s.coins===coinsBefore&&s.xp===xpBefore&&!s.airstrikeEnergy'))
run('refreshFusionGrowth(absorber,.15)');assert(run('absorber.feedVisualScale>1&&absorber.feedVisualScale<1.35'))
run('refreshFusionGrowth(absorber,1);enemy(false,2,0,.66,false,false,false,false,true);absorber.feedTimer=0;updatePredator(s,absorber,.01);s.t+=1;updatePredator(s,absorber,1);refreshFusionGrowth(absorber,1)')
assert(run('absorber.feeds===2&&absorber.feedKinds.join()==="3,2"&&absorber.feedVisualScale===1.75&&Math.abs(absorber.max-maxBefore*1.4)<1e-8&&s.feedMatured===1&&s.crossSpeciesFeeds===2'))
run('prepare();s.wave=6;s.t=110;enemy(false,5,0,.5,false,false,false,true);enemy(false,0,0,.51,false,false,false,false,true);s.enemies[0].feedTimer=0;updatePredator(s,s.enemies[0],1)')
assert(run('!s.enemies[0].feedCast&&!s.enemies[1].dead'))
run('prepare();s.wave=6;s.t=110;enemy(false,5,0,.5,false,false,false,false,true);enemy(false,0,0,.51,false,false,false,true);s.enemies[0].feedTimer=0;updatePredator(s,s.enemies[0],1)')
assert(run('!s.enemies[0].feedCast&&!s.enemies[1].dead'))
console.log('PASS: cross-species absorption, physical convergence, smooth 135/175% visual growth, independent 140% HP cap and bonus isolation')

// DOPAMINE VI: old saves, preview/ownership isolation and real write failure.
run('menu();best={coins:300};globalThis.oldSave=JSON.stringify(best);localStorage.setItem("rampage-v01",oldSave)')
assert(run('funCostumeState().mask===0&&funCostumeState().equipped===0&&previewFunCostume(1)&&JSON.stringify(best)===oldSave&&localStorage.getItem("rampage-v01")===oldSave'))
assert(run('equipFunCostume(1)&&best.coins===120&&funCostumeOwned(1)&&funCostumeState().equipped===1'))
assert(run('equipFunCostume(1)&&best.coins===120&&!equipFunCostume(3)&&!equipFunCostume(5)&&!equipFunCostume(6)'))
assert(run('equipFunCostume(2)&&best.coins===0&&funCostumeState().mask===3&&equipFunCostume(0)&&equipFunCostume(1)&&best.coins===0'))
run('best.wins=3;best.kills=200')
assert(run('equipFunCostume(5)&&equipFunCostume(6)&&best.coins===0&&funCostumeState().mask===51'))
run('globalThis.oldWrite=localStorage.setItem;localStorage.setItem=()=>{throw Error("quota")}');assert(run('!equipFunCostume(0)&&funCostumeState().equipped===6'));run('localStorage.setItem=oldWrite')
run('start("endless");globalThis.stats=[s.damage,s.rate,s.hp,s.maxHp,s.armor,s.weapon,s.team];globalThis.cos=s.funCostume')
assert(run('cos===6&&!equipFunCostume(0)'))
run('menu();equipFunCostume(0);start("endless")')
assert(run('s.funCostume===0&&JSON.stringify([s.damage,s.rate,s.hp,s.maxHp,s.armor,s.weapon,s.team])===JSON.stringify(stats)'))
console.log('PASS: six costume ownership, preview-only, repeat unlock, achievements, failed write rollback, no combat stats change')

// Target-only presentation, original damage assertions above remain.
assert.equal(run('airstrikeDuration'),2.30)
run('prepare();s.airstrikeEnergy=100;enemy(false,0,2,.22);enemy(false,5,2,.63);enemy(false,2,2,.9);launchAirstrike()')
assert(run('s.airstrikeFX.marks.length===3&&s.airstrikeFX.marks.every(m=>m.lane===2)&&s.airstrikeFX.marks.map(m=>m.z).join()==="0.22,0.63,0.9"'))
for(const age of [-1,0,.34,.70,.96,1.35,1.52,1.90,2.29,2.30,3]){
 const frames=JSON.parse(run('JSON.stringify(airstrikeFramePlan('+age+',false,false,s.airstrikeFX.marks))'));assert.equal(frames.length,age<0||age>=2.30?0:3);
 assert(frames.every(f=>f.lane===2&&f.sparks===8));
}
assert(run('airstrikeFramePlan(.34,false,false,s.airstrikeFX.marks).some(f=>f.fall)&&airstrikeFramePlan(.70,false,false,s.airstrikeFX.marks).some(f=>f.fire)&&airstrikeFramePlan(1.90,false,false,s.airstrikeFX.marks).some(f=>f.scar)'))
assert(run('airstrikeFramePlan(1,true,false,s.airstrikeFX.marks).every(f=>!f.fall&&!f.fire&&!f.scar)&&airstrikeFramePlan(1,false,true,s.airstrikeFX.marks).every(f=>f.sparks===4)&&airstrikeFramePlan(1).length===0'))
console.log('PASS: target-only palm clusters, bounded reduced motion and low detail')

// 破界显形 III: visual states only, natural mechanics retain previous assertions.
run('globalThis.cueEnemy={kind:1,feedCast:{prey:{kind:3,lane:0,z:.65},left:.45,total:.9},lane:0,z:.8}')
assert(run('fusionCuePlan(cueEnemy,10).mode==="lock"&&fusionCuePlan(cueEnemy,10).progress===.5'))
run('delete cueEnemy.feedCast;cueEnemy.feeds=1;cueEnemy.feedVisualScale=1.17;cueEnemy.feedEvolvedAt=10')
assert(run('fusionCuePlan(cueEnemy,10.1).mode==="burst"&&fusionCuePlan(cueEnemy,10.4).mode==="grow"&&fusionCuePlan(cueEnemy,10.4,"low").particles===4&&fusionCuePlan(cueEnemy,10.4,"low",true).particles===0'))
run('refreshFusionGrowth(cueEnemy,.1)');assert(run('Math.abs(cueEnemy.feedVisualScale-1.25)<1e-8'))
run('refreshFusionGrowth(cueEnemy,1)');assert(run('cueEnemy.feedVisualScale===1.35&&fusionCuePlan(cueEnemy,10.7).mode==="complete"&&fusionCuePlan(cueEnemy,12.3).mode==="mature"'))
for(const flag of ['dead','boss','nest','bonusWave'])assert(run('fusionCuePlan({...cueEnemy,'+flag+':true},10)===null'))
console.log('PASS: read-only fusion cue phases, continuous 135% growth, reduced motion and exclusions')

// Martial ecology: faster pack cast, wider same-pack-only match, retained interrupt/cap/reward rules.
run('prepare();s.wave=6;s.t=120;enemy(false,5,0,.70,false,false,false,false,true);enemy(false,0,0,.38,false,false,false,false,true);globalThis.fastPred=s.enemies[0];globalThis.fastPrey=s.enemies[1];fastPred.predatorPack=fastPrey.predatorPack=1;fastPred.feedTimer=0;fastPrey.elite=false;fastPrey.mutation=null;updatePredator(s,fastPred,.01)');
assert(run('fastPred.feedCast?.total===.45&&fastPred.feedCast.prey===fastPrey&&!fastPrey.dead'));
run('updatePredator(s,fastPred,.44)');assert(run('fastPred.feedCast&&!fastPrey.dead'));
run('updatePredator(s,fastPred,.02)');assert(run('fastPred.feeds===1&&fastPrey.dead&&fastPred.speedBoost===1.4&&fastPred.max<=fastPred.feedBase*1.4+1e-8&&s.kills===0&&s.coins===0'));
run('prepare();s.t=8');assert(run('callManualSurge()&&s.noticeTone==="manual"&&s.notice.includes("无成长奖励")'));
assert(run('!callManualSurge()&&s.manualSurges===1'));
run('prepare();s.wave=9;s.noticeTime=0');assert(run('announceSurge(s,"fusion")&&!announceSurge(s,"fusion")&&s.noticeTone==="fusion"'));
run('announce("防线告急")');assert(run('s.noticeTone===""'));
console.log('PASS: accelerated natural pack, bounded evolution speed, unchanged reward/cast and real manual warning');

// Sensory: orphaned or fully matured packs no longer prevent the next eligible pack.
run('prepare();s.wave=3;s.t=44;spawnCampaignSquad(s,predatorPair,[0],.05);globalThis.sensPred=s.enemies[1];globalThis.sensPrey=s.enemies[0];sensPred.roadEntry=null;sensPrey.roadEntry=null');
assert(run('naturalPredatorSquad(s,2,{})===null'));run('sensPred.feeds=2');assert(run('naturalPredatorSquad(s,2,{})!==null'));run('sensPred.feeds=0;sensPred.dead=true');assert(run('naturalPredatorSquad(s,2,{})!==null'));
run('prepare();s.wave=3;s.t=44;enemy(false,5,0,.8,false,false,false,false,true);enemy(false,0,0,.85,false,false,false,false,true);globalThis.sensPred=s.enemies[0];globalThis.sensPrey=s.enemies[1];sensPred.predatorPack=sensPrey.predatorPack=1;sensPred.feedTimer=0;updatePredator(s,sensPred,.01);cancelPredatorFeed(s,sensPred)');
assert(run('sensPred.feedTimer===1.2&&!sensPrey.dead'));
run('sensPred.feedTimer=0;updatePredator(s,sensPred,.01);updatePredator(s,sensPred,.46);refreshBattleNotice(s)');
assert(run('s.feedCompleted===1&&s.fusionNoticeText.includes("异种进化")&&s.fusionNoticeUntil===s.t+4&&s.kills===0&&s.coins===0'));
console.log('PASS: sensory pack release, bounded retry, real success notice, no reward inflation');
