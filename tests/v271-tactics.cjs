const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const src=['visuals.js','boss-skills.js','game.js'].map(p=>fs.readFileSync(p,'utf8')).join('\n');
for(const four of [false,true]){
 const els={},el=()=>({style:{},value:'0',hidden:false,children:[],classList:{toggle(){}},append(x){this.children.push(x)},setAttribute(){},addEventListener(){},getContext(){return new Proxy({}, {get:()=>()=>{}})}});
 const c=vm.createContext({__rampageFourLanes:four,document:{getElementById(id){return els[id]??=el()},createElement:el},innerWidth:390,innerHeight:844,devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},localStorage:{getItem(){return '{}'},setItem(){}},Math,console});
 vm.runInContext(src,c);const run=x=>vm.runInContext(x,c);
 run('start("endless");s.spawn=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.gateRows=6;s.gate=0;update(.01)');
 assert.equal(run('s.gates[0].debuffRow'),four);
 assert.equal(run('debuffGateIds(s,6,true)'),null);
 for(let i=0;i<40;i++)assert.equal(run('!!debuffGateIds(s,'+i+',false)'),four&&i>=6&&i%7===6);
 if(four){
  assert(run('var row=s.gates[0];row.ids.length===4&&new Set(row.ids).size===4&&row.ids.every(id=>negative.has(id))&&debuffGateStatus(row).cleanable===2'));
  run('var i=row.ids.findIndex(id=>!cursed.has(id));gateHit(row,i,{damage:1e9})');assert(run('!negative.has(row.ids[i])&&debuffGateStatus(row).left===3&&debuffGateStatus(row).cleanable===1'));
  run('var j=row.ids.findIndex(id=>cursed.has(id));var id=row.ids[j];gateHit(row,j,{damage:1e9})');assert(run('row.ids[j]===id'));
  run('row.ids=[9,10,20,id];row.z=.06001;s.lane=s.x=-1;var before=s.damage;update(.01)');assert(run('s.damage<before&&s.gates.length===0'));
  assert(run('flankLane({wave:3,x:2},1,[-1,0,1],1,0)===-1'));
  run('s.wave=3;s.x=2;var e={kind:3,lane:-1,z:.5,shot:0,hp:100,max:100};updateRangedAttack(s,e,.01)');assert(run('e.rangedCast.lane===0&&e.rangedCast.total>=.8'));run('s.x=-1;updateRangedAttack(s,e,.1)');assert(run('e.rangedCast.lane===0'));
  for(const l of [-1,0,1,2]){const lanes=Array.from(run('bossCastLanes({worldBoss:true},4,'+l+').lanes'));assert.equal(lanes.length,3);const safe=[-1,0,1,2].find(x=>!lanes.includes(x));assert.equal(Math.abs(safe-l),1)}
 }else assert(run('rangedTarget({wave:3,x:1},{kind:3,lane:-1})===-1&&bossCastLanes({worldBoss:true},4,1).lanes.length===2'));
}
console.log('PASS: real challenge generation, frequency, unique negative gates, purification and penalty, stable cross-lane aim, world boss escape, unchanged 3-lane mode');
