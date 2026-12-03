const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const els={},el=()=>({style:{},children:[],value:'0',hidden:false,classList:{toggle(){}},append(x){this.children.push(x)},setAttribute(){},addEventListener(){},getContext(){return new Proxy({}, {get:()=>()=>{}})}});
const c=vm.createContext({document:{getElementById(id){return els[id]??=el()},createElement:el},innerWidth:800,innerHeight:900,devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},localStorage:{getItem(){return '{"campaignUnlocked":7,"exploration":{"clears":255}}'},setItem(){}},Math,console});
for(const f of ['visuals.js','boss-skills.js','game.js'])vm.runInContext(fs.readFileSync(f,'utf8'),c);
const run=x=>vm.runInContext(x,c);
assert(run(`(()=>{const a={t:0},e={z:1,hp:1000,max:1000,siegeGuard:{}};let d=bossSiegeDamage(a,e,9999);e.hp-=d;if(d!==250||bossSiegeDamage(a,e,9999)!==0)return false;e.z=.52;let first=bossSiegeDamage(a,e,9999);if(first!==150||bossSiegeDamage(a,e,9999)!==0)return false;a.t=1;return bossSiegeDamage(a,e,9999)===200&&bossSiegeDamage(a,e,9999)===0;})()`));
console.log('PASS: entry 75% floor, 15% initial budget, shared overflow 5% HP/s, no same-time refill');
assert(run(`(()=>{const sim=d=>{const a={t:0},e={z:.52,max:1000,hp:1000,siegeGuard:{}};let sum=bossSiegeDamage(a,e,150);for(let i=1;i<=60;i++){a.t=i/60;sum+=bossSiegeDamage(a,e,d/60);}return sum};const low=sim(100),medium=sim(250),high=sim(1000);return Math.abs(low-250)<1e-6&&medium>300&&high>medium&&high<=350+1e-6;})()`));
console.log('PASS: low output unchanged, medium and high overflow distinguished, capped maximum');
assert(run(`(()=>{const a={t:0},e={z:.52,max:1000,siegeGuard:{}};bossSiegeDamage(a,e,150);a.t=999;let n=bossSiegeDamage(a,e,999999);return n===200&&bossSiegeDamage(a,e,9999)===0;})()`));
console.log('PASS: idle reserves bounded, no accumulated unlimited burst');
run(`start('campaign',0);s.t=88;update(.01);globalThis.b=s.enemies.find(e=>e.fixed);b.z=.52;b.hp=b.max*.99;b.skillTimer=undefined;updateBossSkills(s,.01)`);
assert(run('Math.abs(b.skillTimer-1.19)<1e-8'));run('updateBossSkills(s,1.2)');assert(run('!!b.cast&&b.cast.total>=1.25&&bossDangerMask(s)>0&&bossDangerMask(s)<7'));
run('s.x=[-1,0,1].find(l=>!b.cast.lanes.includes(l));for(let i=0;i<120&&b.cast;i++){s.t+=1/60;updateBossSkills(s,1/60)}');assert(run('!b.cast&&!!b.impact&&b.exposedUntil>s.t&&bossDangerMask(s)===0'));
console.log('PASS: actual guarded boss first cast sooner, original warning duration, safe dodge and impact residue not danger');
assert(run(`bossDangerMask({enemies:[{fixed:true,cast:{lanes:[-1]}},{fixed:true,cast:{lanes:[0]}},{fixed:true,dead:true,cast:{lanes:[1]}},{fixed:true,impact:{lanes:[1]}}]})===3`));
console.log('PASS: multi-boss danger union ignores defeated and resolved casts');
// Execute the actual overlay with a recording canvas, including labelOnly Three HUD path.
const records=[];const ctx=new Proxy({}, {get(o,k){if(k==='fillText')return (t,x,y)=>records.push(t);return o[k]??(()=>{})},set(o,k,v){o[k]=v;return true}});c.mock=ctx;
for(const labels of [false,true]){records.length=0;run(`drawBossSkills(mock,(l,z,y=0)=>({x:400+l*100,y:600-z*200-y*20,k:1,visible:true}),{t:2,enemies:[{fixed:true,lane:0,z:.52,cast:{lanes:[-1,0],left:.5,total:1.25,color:'#ffaabb',name:'星界断层'}}],defeated:[]},${labels})`);assert.equal(records.filter(x=>x==='技能安全道').length,2);assert.equal(records.filter(x=>x==='星界断层').length,1);assert.equal(records.filter(x=>x==='0.5s').length,2);}
console.log('PASS: shared Canvas/Three HUD overlay, one skill title and two safe-lane markers, exact timers');

assert(run("gateTiming({mode:'campaign'},true,8).rest===7&&gateTiming({mode:'endless'},true,8).rest===9&&gateTiming({mode:'campaign'},false,8).rest===3&&gateTiming({mode:'campaign'},true,8).z===gateSpawnZ"));
console.log('PASS: campaign boss gate rest 7s, endless 9s, same travel distance and normal rhythm');
