const vm=require('node:vm'), fs=require('node:fs'), assert=require('node:assert/strict'), {performance}=require('node:perf_hooks');
const els={};function el(){return {style:{},children:[],value:'0',hidden:false,classList:{toggle(){}},append(x){this.children.push(x)},addEventListener(){},click(){this.onclick?.()},getContext(){return new Proxy({}, {get:()=>()=>{}})}}}
const doc={hidden:false,getElementById(id){return els[id]??=el()},createElement:el};
const c=vm.createContext({document:doc,innerWidth:800,innerHeight:900,devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},localStorage:{getItem(){return '{}'},setItem(){}},console,Math,performance});
for(const f of ['visuals.js','boss-skills.js','game.js'])vm.runInContext(fs.readFileSync(f,'utf8'),c);
const run=code=>vm.runInContext(code,c);
run('let draws=0,steps=0,dtSum=0,timingResets=0;draw=()=>draws++;drawBanner=()=>{};update=dt=>{steps++;dtSum+=dt;s.t+=dt};renderer={lost:false,stats:()=>({engine:"three-webgl2",calls:12,triangles:300,quality:"medium",frameCpuMs:3}),suspendTiming(){timingResets++}};');
run('for(let i=0;i<=60;i++)frame(i*1000/60)');assert(run('draws')>=19&&run('draws')<=21);assert.equal(run('steps'),0);console.log('PASS: menu background capped near 20 FPS without simulating gameplay');
run('start("endless");for(let i=61;i<=181;i++)frame(i*1000/60)');assert(run('perfHistory.length')>=1);assert.equal(run('latestPerf.calls'),12);assert(run('latestPerf.fps')>=58&&run('latestPerf.fps')<=62);assert.equal(els.livePerf.hidden,true);console.log('PASS: active gameplay samples include frame time, CPU, draw calls and triangles; diagnostic HUD hidden by default');
run('let beforePause=s.t;toggle();frame(182*1000/60);let frozenDraws=draws;let historyCount=perfHistory.length;for(let i=183;i<300;i++)frame(i*1000/60)');assert.equal(run('draws'),run('frozenDraws'));assert.equal(run('s.t'),run('beforePause'));assert.equal(run('perfHistory.length'),run('historyCount'));assert(run('latestPerf.fps')>=58);console.log('PASS: pause freezes rendering and simulation, preserves last gameplay FPS');
run('resize();frame(5000);frame(5017)');assert.equal(run('draws'),run('frozenDraws+1'));console.log('PASS: resize triggers exactly one paused redraw');
run('$("resume").click();frame(5034);for(let i=1;i<=65;i++)frame(5034+i*1000/60)');assert(run('latestPerf.p95')<20);assert(run('latestPerf.long')===0);console.log('PASS: resume excludes paused duration from frame interval samples');
run('document.hidden=true;let prior=s.t;frame(9000);document.hidden=false;frame(10000)');assert.equal(run('s.t'),run('prior'));console.log('PASS: hidden tab time does not advance battle on return');
run('$("perfToggle").click()');assert.equal(els.livePerf.hidden,false);run('$("perfToggle").click()');assert.equal(els.livePerf.hidden,true);console.log('PASS: diagnostics toggle updates HUD visibility');
let exported;
c.Blob=class {constructor(parts){exported=JSON.parse(parts.join(''))}};c.URL={createObjectURL(){return 'blob:test'},revokeObjectURL(){}};c.setTimeout=f=>f();
run('$("perfExport").click()');assert.equal(exported.version,JSON.parse(fs.readFileSync('package.json','utf8')).version);assert(exported.samples.length>0&&exported.samples[0].calls===12);assert(exported.samples.every(p=>Number.isFinite(p.drawP95)&&p.drawP95>=0));assert(!('save' in exported));console.log('PASS: JSON export contains recent performance samples and no game save');
run('finish(false);frame(10017);let endDraws=draws;frame(10034);frame(10051)');assert.equal(run('draws'),run('endDraws'));console.log('PASS: result screen freezes battle render');
run('start("endless");frame(10068)');assert.equal(run('perfHistory.length'),0);assert.equal(run('latestPerf'),null);console.log('PASS: new run resets diagnostics history');
