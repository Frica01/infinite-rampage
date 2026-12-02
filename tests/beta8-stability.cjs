const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const {performance}=require('node:perf_hooks');
function boot(dir){let seed=42;const math=Object.create(Math);math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const els={};const el=()=>({style:{},children:[],value:'0',hidden:false,classList:{toggle(){}},append(x){this.children.push(x)},addEventListener(){},getContext(){return new Proxy({}, {get:()=>()=>{}})}});
 const c=vm.createContext({document:{getElementById(id){return els[id]??=el()},createElement:el},innerWidth:800,innerHeight:900,devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},localStorage:{getItem(){return '{}'},setItem(){}},Math:math,console,performance});
 for(const f of ['visuals.js','boss-skills.js','game.js'])vm.runInContext(fs.readFileSync(path.join(dir,f),'utf8'),c);
 return code=>vm.runInContext(code,c);
}
const run=boot(process.cwd());
run(`let keepTest=[{i:1},{i:2,dead:true},{i:3},{i:4},{i:5,dead:true}];let refTest=keepTest;compactLive(keepTest,x=>!x.dead,2)`);
assert(run('keepTest===refTest&&keepTest.map(x=>x.i).join()===\'3,4\''));
run(`start('endless');burst(0,.2,'#fff');start('endless')`);assert.equal(run('particles.length'),0);
console.log('PASS: stable in-place compaction preserves newest survivors and new run clears old particles');
run(`start('endless');s.spawn=s.gate=s.nestTimer=s.lootTimer=999;s.timers.fill(999);var eRef=s.enemies,bRef=s.bullets,hRef=s.hostile;for(let i=0;i<180;i++){enemy(false,0,i%3-1,.65+(i%30)*.02);s.enemies.at(-1).hp=1e9;}s.hostile.push(...Array.from({length:160},(_,i)=>({lane:i%3-1,z:.8,speed:0,hp:100,maxHp:100,tag:i})));for(let i=0;i<350;i++)s.bullets.push({lane:i%3-1,z:.07,speed:.01,damage:1,pierce:1,hit:new Set()});update(1/60)`);
assert(run('eRef===s.enemies&&bRef===s.bullets&&hRef===s.hostile&&s.hostile.length===150&&s.hostile[0].tag===10'));assert(run('enemyBins.every(x=>x.length===0)&&hostileBins.every(x=>x.length===0)'));
console.log('PASS: 180 enemies, 350 player/160 incoming bolts: stable arrays, newest 150 retained, all scratch references cleared');
// Exercise real updates across repeated new runs rather than merely testing the helper.
run(`for(let round=0;round<12;round++){start('endless');s.hp=s.maxHp=1e6;s.damage=450;s.rate=20;for(let tick=0;tick<900&&phase==='play';tick++){if(tick%75===0){s.lane=(tick/75)%3-1}update(1/60);if(s.enemies.length>182||s.bullets.length>350||s.hostile.length>150||enemyBins.some(x=>x.length)||hostileBins.some(x=>x.length))throw Error('capacity or scratch leak');}}`);
console.log('PASS: 12 repeated combat sessions up to 900 ticks each; bounded live lists and cleared collision scratch');
if(process.argv[2]){
 const baseline=boot(process.argv[2]),current=boot(process.cwd());
 const script=`start('endless');s.hp=s.maxHp=1e6;s.damage=180;s.rate=12;for(let i=0;i<2400&&phase==='play';i++){if(i%90===0)s.lane=(i/90)%3-1;update(1/60)}JSON.stringify(s,(key,value)=>value instanceof Set?[...value].map(x=>x.kind??x.z):value)`;
 assert.equal(current(script),baseline(script));console.log('PASS: seeded 2400-tick combat state identical to supplied baseline (no drawing)');
}
// Execute actual release/obtain/resetRun source against fake actors and scene.
const src=fs.readFileSync('battle-renderer.mjs','utf8');const extract=(from,to)=>src.slice(src.indexOf(from),src.indexOf(to));let disposed=0,created=0;
const ctx=vm.createContext({actors:new Map(),pools:new Map(),pooledActors:0,maxPooledActors:48,serial:0,generation:1,scene:{add(){}},createModelActor:key=>{created++;return {key,root:{removeFromParent(){}},reset(){},dispose(){disposed++}}},bins:new Map(),squadVisuals:{reset(){}},lights:{},farMembers:new WeakSet(),farSeeds:new WeakMap()});
vm.runInContext(extract('  function release','  function buildBins')+extract('  function resetRun','  function startBloom')+'\nthis.release=release;this.obtain=obtain;this.resetRun=resetRun;',ctx);
for(let i=0;i<100;i++)ctx.obtain(i,'kind'+(i%10));for(let i=0;i<100;i++)ctx.release(i);
assert.equal(ctx.pooledActors,48);assert.equal(disposed,52);assert.equal(ctx.actors.size,0);
const reused=ctx.obtain('new','kind0');assert.equal(ctx.pooledActors,47);assert.equal(created,100);assert.equal(reused.separation,0);
ctx.resetRun();assert.equal(ctx.pooledActors,0);assert.equal(disposed,100);assert.equal(ctx.pools.size,0);
console.log('PASS: actual pool lifecycle with 100 mock actors across 10 types: cap 48, reuse, reset disposes all');
