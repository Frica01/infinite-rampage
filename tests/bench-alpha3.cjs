// CPU-only synthetic stress; not a GPU/FPS benchmark. Optional baseline dir.
const vm=require('vm'),fs=require('fs'),path=require('path'),{performance}=require('perf_hooks');
function run(dir){let seed=42;const math=Object.create(Math);math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const els={};const el=()=>({style:{},children:[],value:'0',hidden:false,classList:{toggle(){}},append(x){this.children.push(x)},addEventListener(){},getContext(){return new Proxy({}, {get:()=>()=>{}})}});
 const c=vm.createContext({document:{getElementById(id){return els[id]??=el()},createElement:el},innerWidth:800,innerHeight:900,devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},localStorage:{getItem(){return '{}'},setItem(){}},Math:math,console});
 for(const f of ['visuals.js','boss-skills.js','game.js'])vm.runInContext(fs.readFileSync(path.join(dir,f),'utf8'),c);
 const init=`start('endless');s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.crit=0;for(let i=0;i<180;i++){enemy(false,0,i%3-1,.65+(i%30)*.02);let e=s.enemies.at(-1);e.hp=e.max=1e12;e.speedBoost=0.001;}s.bullets=Array.from({length:350},(_,i)=>({lane:i%3-1,z:.07+(i%25)*.004,speed:.01,damage:10,pierce:1,hit:new Set()}));`;
 const loop=()=>vm.runInContext('for(let i=0;i<120;i++)update(1/60)',c);const values=[];
 for(let i=0;i<6;i++){vm.runInContext(init,c);const t=performance.now();loop();if(i)values.push(performance.now()-t)}
 values.sort((a,b)=>a-b);return values[2];}
if(process.argv[2])console.log('Baseline median ms/120 ticks:',run(process.argv[2]).toFixed(2));console.log('Current median ms/120 ticks:',run(process.cwd()).toFixed(2));
