const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),{performance}=require('node:perf_hooks');
const els={};const el=()=>({style:{},children:[],value:'0',hidden:false,classList:{toggle(){}},append(x){this.children.push(x)},addEventListener(){},getContext(){return new Proxy({}, {get:()=>()=>{}})}});
const c=vm.createContext({document:{hidden:false,getElementById(id){return els[id]??=el()},createElement:el},innerWidth:800,innerHeight:900,devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},localStorage:{getItem(){return '{}'},setItem(){}},console,Math,performance});
for(const f of ['visuals.js','boss-skills.js','game.js'])vm.runInContext(fs.readFileSync(f,'utf8'),c);
const run=x=>vm.runInContext(x,c);
const simulate=(dt,n)=>run(`(()=>{const a={x:0,lane:1,laneVelocity:0};for(let i=0;i<${n};i++)advanceLane(a,${dt});return a})()`);
const first=simulate(1/60,1),second=simulate(1/60,2),last=simulate(1/60,12);
assert(first.x>0&&first.x<.10);assert(second.x-first.x>first.x);assert(last.x>.95);assert(last.laneVelocity<second.laneVelocity);
assert.equal(simulate(1/60,60).x,1);assert.equal(simulate(1/60,60).laneVelocity,0);
console.log('PASS: critically damped lane motion accelerates then brakes; >95% in 200ms, settles exactly');
for(const hz of [30,60,120,144]){const a=simulate(1/hz,Math.round(hz*.5));assert(a.x>.999&&Math.abs(a.laneVelocity)<.025)}
const a=simulate(.1,2),b=simulate(.01,20);assert(Math.abs(a.x-b.x)<1e-12&&Math.abs(a.laneVelocity-b.laneVelocity)<1e-12);
console.log('PASS: analytic movement is invariant under timestep subdivision; 30/60/120/144Hz');
run('var reversal={x:0,lane:1,laneVelocity:0};for(let i=0;i<5;i++)advanceLane(reversal,1/60);var velocityBefore=reversal.laneVelocity;reversal.lane=-1;advanceLane(reversal,1/600)');assert(run('reversal.laneVelocity>0&&reversal.laneVelocity<velocityBefore'));run('for(let i=0;i<600;i++){if(i%11===0)reversal.lane=i%22===0?1:-1;advanceLane(reversal,1/120);if(!Number.isFinite(reversal.x)||Math.abs(reversal.x)>1)throw Error("out of bounds")}reversal.lane=-1;for(let i=0;i<120;i++)advanceLane(reversal,1/120)');assert.equal(run('reversal.x'),-1);assert.equal(run('reversal.laneVelocity'),0);console.log('PASS: rapid reversals retain momentum, remain in bounds and settle at latest target');
run('start("endless");move(1);update(.1)');assert(run('s.x>.7&&s.x<1&&s.laneVelocity>0'));run('start("campaign");');assert.equal(run('s.laneVelocity'),0);assert.equal(run('s.x'),0);console.log('PASS: actual combat update uses smooth position, new round resets lateral velocity');
run('let draws=0;draw=()=>draws++;drawBanner=()=>{};update=dt=>{s.t+=dt};');
// Alternating 15.2/18.13ms intervals are realistic RAF jitter around 60Hz.
run('start("endless");frame(0);for(let i=1;i<=240;i++)frame(i*1000/60+(i%2?-1.45:0));');assert(run('draws')>=240&&run('draws')<=241);assert(run('latestPerf.p95')<20);console.log('PASS: jittered 60Hz RAF draws every refresh without artificial 33ms gaps');
run('start("endless");draws=0;frame(5000);for(let i=1;i<=240;i++)frame(5000+i*1000/120)');assert(run('draws')>=120&&run('draws')<=122);console.log('PASS: 120Hz display with 60FPS cap renders near 60FPS');
run('graphics.fps=0;start("endless");draws=0;frame(8000);for(let i=1;i<=144;i++)frame(8000+i*1000/144)');assert.equal(run('draws'),145);console.log('PASS: screen-refresh mode follows 144Hz callbacks without cap');
