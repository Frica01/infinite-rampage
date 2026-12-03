const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const els={},events=[],el=()=>({style:{},value:'0',hidden:false,children:[],classList:{toggle(){}},append(x){this.children.push(x)},setAttribute(){},addEventListener(){},getContext(){return new Proxy({}, {get:()=>()=>{}})}});
const c=vm.createContext({document:{getElementById(id){return els[id]??=el()},createElement:el},innerWidth:800,innerHeight:900,devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},localStorage:{getItem(){return '{}'},setItem(){}},Math,console,battleAudio:{play(t){events.push(t);return true},begin(){},stopHaptics(){}}});
for(const f of ['visuals.js','boss-skills.js','game.js'])vm.runInContext(fs.readFileSync(f,'utf8'),c);
const run=x=>vm.runInContext(x,c);
const profiles=JSON.parse(run('JSON.stringify(Array.from({length:9},(_,i)=>weaponVisualProfile(i)))'));
assert.equal(new Set(profiles.map(p=>[p.width,p.length,p.core].join(','))).size,9);
assert(profiles[8].length>profiles[0].length&&profiles[4].kick>profiles[0].kick&&profiles[5].duration<profiles[0].duration);
assert.equal(run('weaponVisualProfile(99)===weaponVisualProfile(0)'),true);
assert.equal(run('weaponVisualProfile(0,4)===weaponVisualProfile(8,5)'),true);
assert.equal(run('Object.isFrozen(weaponVisualProfile(0))'),true);
const names=['shot','bow','magic','dual','scatter','gatling','frost','thunder','laser'];
const hits=['hitLead','hitBow','hitMagic','hitLead','hitHeavy','hitLead','hitFrost','hitThunder','hitLaser'];
for(let i=0;i<9;i++){
 run('start("endless");s.spawn=s.gate=s.nestTimer=s.lootTimer=999;s.timers.fill(999);s.weapon='+i+';s.timers[0]=0;update(.01)');
 assert(events.includes(names[i]));assert(run('s.bullets.some(b=>b.weapon==='+i+')'));events.length=0;
 run('s.crit=0;var e={kind:0,lane:0,z:.3,hp:1000,max:1000};damage(e,5,'+i+');');
 assert.equal(run('e.hp'),995);assert(events.includes(hits[i]));events.length=0;
}
console.log('PASS: nine distinct immutable presentation profiles, actual firing and nonlethal hit audio routing, unchanged damage, vehicle fallback (CPU only)');

for(let w=0;w<9;w++)for(let q=0;q<5;q++)for(const level of [0,3,6,9]){const base=JSON.parse(run('JSON.stringify(weaponVisualProfile('+w+'))')),p=JSON.parse(run('JSON.stringify(weaponVisualProfile('+w+',0,'+q+','+level+'))'));assert(p.width>=base.width&&p.width<=base.width*1.73+1e-8&&p.length>=base.length&&p.length<=base.length*1.65+1e-8);if(q||level)assert(p.width>base.width&&p.length>base.length)}
run('start("endless");s.spawn=s.gate=s.nestTimer=s.lootTimer=999;s.timers.fill(999);s.quality=1;s.weaponLevel=3;s.timers[0]=0;update(.01)');assert(run('s.bullets.some(b=>b.unit===0&&b.visualQuality===1&&b.visualLevel===3)'));run('s.quality=4;s.weaponLevel=9');assert(run('s.bullets.some(b=>b.unit===0&&b.visualQuality===1&&b.visualLevel===3)'));console.log('PASS: immutable nine-weapon presentation profile matrix, bounded traces, actual projectile snapshot survives upgrade');
