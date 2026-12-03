const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const els={},events=[],store={};const el=()=>({style:{},value:'0',hidden:false,children:[],classList:{toggle(){}},append(x){this.children.push(x)},setAttribute(){},addEventListener(){},getContext(){return new Proxy({}, {get:()=>()=>{}})}});
const c=vm.createContext({document:{getElementById(id){return els[id]??=el()},createElement:el},innerWidth:390,innerHeight:844,devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},localStorage:{getItem:k=>store[k]??'{}',setItem(k,v){store[k]=v}},Math:Object.create(Math),console,battleAudio:{play(t){events.push(t);return true}}});
for(const f of ['visuals.js','boss-skills.js','game.js'])vm.runInContext(fs.readFileSync(f,'utf8'),c);
const run=x=>vm.runInContext(x,c);
run('best.kills=2;start("endless");s.t=10;globalThis.box={hp:1,z:.3,lane:0,quality:3};lootHit(box,{damage:10});refreshGrowthHUD(s)');
assert(run('s.quality===3&&s.weapon===1&&s.weaponLevel===1&&growthState(s).reward.style==="legend"'));
assert(els.growthReward.textContent.includes('传说')&&els.growthReward.textContent.includes('弓弩'));
assert(events.includes('rewardLegend'));const count=events.length;run('lootHit(box,{damage:10})');assert.equal(events.length,count);
run('s.t=13;lootHit({hp:1,z:.3,lane:0,quality:0},{damage:10})');
assert(run('s.quality===3&&s.weapon===2&&s.weaponLevel===2&&growthState(s).reward.title==="武器强化"'));
assert(run('growthState(s).reward.detail.includes("传说 魔杖")'));
run('s.t=15;s.x=0;lootHit({hp:1,z:.3,lane:0,trap:true,armedAt:0},{damage:10});refreshGrowthHUD(s)');
assert(run('s.trapUntil===21&&s.weaponLevel===2&&growthState(s).reward.style==="trap"'));
assert(els.growthReward.textContent.includes('−20%'));
run('s.t=17;lootHit({hp:1,z:.3,lane:0,rescue:true},{damage:10})');assert(run('growthState(s).reward.style==="rescue"&&s.weaponLevel===2'));
run('s.t=19;refreshGrowthHUD(s)');assert(els.growthReward.hidden);
console.log('PASS: actual quality jumps, legendary cue, duplicate prevention, no false downgrade, trap/rescue separation and expiry');
run('s.buildPoints=[1,0,0,0,0,0];refreshGrowthHUD(s)');assert(els.growthHint.textContent.includes('觉醒'));
run('s.buildPoints=[4,1,0,0,0,0];refreshGrowthHUD(s)');assert(els.growthHint.textContent.includes('超频风暴'));
run('s.buildPoints=[4,4,0,0,0,2];refreshGrowthHUD(s)');assert(els.growthHint.textContent.includes('命运之门'));
run('s.secretFusion=true;refreshGrowthHUD(s)');assert(!els.growthHint.textContent.includes('命运之门'));
run('s.kills=2;recordGrowthBest(s);s.kills=3;recordGrowthBest(s)');assert(run('growthState(s).record&&growthState(s).reward.style==="record"'));
const n=events.length;run('s.kills=4;recordGrowthBest(s)');assert.equal(events.length,n);
run('toggle()');assert(els.growthReward.hidden&&els.growthHint.hidden);
run('start("endless")');assert(run('!growthState(s).record&&growthState(s).reward===null&&growthState(s).baseline===2'));
assert(els.growthReward.hidden&&els.growthHint.hidden);
console.log('PASS: actionable route/fusion hints, mystery prerequisite, strict existing record crossing, pause and restart isolation');
// Density review: the presentation hooks do not change chest rolls, spawn intervals or trap rules.
run('start("endless");s.wave=2;s.spawn=s.gate=s.nestTimer=s.lootTimer=999;s.timers.fill(999);Math.random=()=>.5;spawnLoot();s.lootTimer=0;update(1/60)');
assert(run('s.loot.length===2&&s.lootTimer===15.5&&s.loot.every(o=>!o.trap)'));
run('Math.random=()=>.99;spawnLoot();spawnLoot();spawnLoot(true)');
assert.equal(run('s.loot.slice(-3).map(o=>Number(o.trap)).join()'),'1,0,0');
console.log('PASS: existing 13-18s cadence, no consecutive traps, positive event loot unchanged');
const source=fs.readFileSync('battle-models.mjs','utf8'),start=source.indexOf('const qualityMaterials='),end=source.length;
assert(start>=0&&end>start);
class Color{constructor(v){this.value=v}lerp(t){this.value=t.value;return this}copy(t){this.value=t.value;return this}}
class Resource{constructor(options){this.options=options}}
class Group{constructor(){this.children=[];this.scale={setScalar(v){this.value=v}}}add(o){o.parent=this;this.children.push(o)}removeFromParent(){this.parent.children=this.parent.children.filter(o=>o!==this)}}
class Mesh{constructor(geometry,material){this.geometry=geometry;this.material=material;this.position={set(){}};this.scale={set(){}};this.rotation={}}}
const m=vm.createContext({Color,Group,Mesh,BoxGeometry:Resource,OctahedronGeometry:Resource,MeshStandardMaterial:Resource});
vm.runInContext(fs.readFileSync('weapon-evolution.mjs','utf8').replace(/^import .*$/gm,'').replace(/\bexport /g,'')+'\n'+source.slice(start,end).replace('export function','function'),m);
const base={color:new Color('original'),emissive:new Color('black'),clone(){return {color:new Color(this.color.value),emissive:new Color(this.emissive.value)}}};
const node={isMesh:true,material:base},weapon=new Group();weapon.traverse=cb=>cb(node);weapon.getObjectByName=name=>weapon.children.find(o=>o.name===name);
const actor={weapon,weaponIndex:1,weaponBounds:{size:{x:1,y:1,z:1},center:{x:0,y:0,z:0},normalizer:1}};m.actor=actor;m.base=base;m.node=node;
const mr=x=>vm.runInContext(x,m);
mr('applyWeaponQuality(actor,3)');assert.equal(weapon.children.length,1);assert.equal(weapon.children[0].children.length,7);const variant=node.material;assert.equal(base.color.value,'original');assert.equal(variant.color.value,'#ffd36a');
mr('applyWeaponQuality(actor,1);applyWeaponQuality(actor,3)');assert.equal(node.material,variant);assert.equal(weapon.children.length,1);
mr('applyWeaponQuality(actor,0)');assert.equal(node.material,base);assert.equal(weapon.children.length,1);assert.equal(weapon.children[0].children.length,0);
console.log('PASS: quality material cache reuses variants, restores original and never mutates source material');
