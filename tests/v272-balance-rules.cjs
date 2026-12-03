const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const src=['visuals.js','boss-skills.js','game.js'].map(f=>fs.readFileSync(f,'utf8')).join('\n');
{const four=true;
 const els={},el=()=>({style:{},value:'0',hidden:false,children:[],classList:{toggle(){}},append(x){this.children.push(x)},setAttribute(){},addEventListener(){},getContext(){return new Proxy({}, {get:()=>()=>{}})}});
 const c=vm.createContext({document:{getElementById(id){return els[id]??=el()},createElement:el},innerWidth:390,innerHeight:844,devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},localStorage:{getItem(){return '{}'},setItem(){}},Math,console});
 vm.runInContext(src,c);const run=x=>vm.runInContext(x,c);
 assert.equal(run('breachLoss({mode:"endless",wave:1},{kind:0})'),four?10:20);
 assert.equal(run('breachLoss({mode:"endless",wave:2},{kind:0})'),four?15:20);
 assert.equal(run('breachLoss({mode:"endless",wave:3},{kind:0})'),20);
 assert.equal(run('breachLoss({mode:"campaign",wave:1},{kind:0})'),16);
 assert.equal(run('endlessPressure({mode:"endless",wave:5})'),1);
 assert.equal(run('endlessPressure({mode:"endless",wave:6})'),four?1.19:1);
 assert.equal(run('endlessPressure({mode:"campaign",wave:13})'),1);
 assert(run('endlessPressure({mode:"endless",wave:13})===endlessPressure({mode:"endless",wave:13,damage:1e9})'));
 assert(run('endlessPressure({mode:"endless",wave:10})>Math.pow(1.19,5)'));
 assert(run('arrivalSpeed({mode:"endless",wave:10,world:0,t:0},0,{speed:1})>arrivalSpeed({mode:"campaign",wave:10,world:0,t:0},0,{speed:1})'));
 assert(run('arrivalSpeed({mode:"endless",wave:3,world:0,t:0},0,{speed:1})===arrivalSpeed({mode:"campaign",wave:3,world:0,t:0},0,{speed:1})'));
 assert(run('!extremeSurge({mode:"endless",wave:8},{surge:true})&&extremeSurge({mode:"endless",wave:9},{surge:true})&&!extremeSurge({mode:"endless",wave:9},{surge:true,rest:true})&&!extremeSurge({mode:"campaign",wave:15},{surge:true})'));
 run('start("endless");s.wave=5;s.t=88;s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);update(.01);var e=s.enemies.find(e=>e.fixed)');
 assert.equal(run('!!e.siegeGuard'),four);
 if(four){
  assert(run('e.siegeGuard.duel===true'));
  run('e.z=.9;var d=bossSiegeDamage(s,e,1e15);e.hp-=d');assert(run('Math.abs(e.hp/e.max-.75)<1e-8'));
  assert.equal(run('bossSiegeDamage(s,e,1e15)'),0);
  run('e.z=.52;var d=bossSiegeDamage(s,e,1e15)');assert(run('Math.abs(d/e.max-.10)<1e-8'));
  assert.equal(run('bossSiegeDamage(s,e,1e15)'),0);
  run('s.t+=1/60;var d=bossSiegeDamage(s,e,1e15)');assert(run('Math.abs(d/e.max-.12/60)<1e-8'));
  run('e.exposedUntil=s.t+2; s.t+=1/60;var d=bossSiegeDamage(s,e,1e15)');assert(run('Math.abs(d/e.max-.18/60)<1e-8'));
 }
}
console.log('PASS: actual fixed boss guard assignment, entry cap, bounded refill and exposure, early breach and wave pressure; campaign and 3-lane unchanged');
