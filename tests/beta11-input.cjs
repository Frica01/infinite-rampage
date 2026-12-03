const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),{performance}=require('node:perf_hooks');
const els={},globalEvents={};
const el=()=>({style:{},children:[],value:'0',hidden:false,events:{},classList:{toggle(){}},append(x){this.children.push(x)},addEventListener(t,f){this.events[t]=f},click(){this.onclick?.({detail:0})},setPointerCapture(id){this.capture=id},hasPointerCapture(id){return this.capture===id},releasePointerCapture(id){if(this.capture===id){this.capture=null;this.released=id}},getContext(){return new Proxy({}, {get:()=>()=>{}})}});
const c=vm.createContext({document:{hidden:false,getElementById(id){return els[id]??=el()},createElement:el},innerWidth:390,innerHeight:844,devicePixelRatio:1,addEventListener(t,f){globalEvents[t]=f},requestAnimationFrame(){},localStorage:{getItem(){return '{}'},setItem(){}},console,Math,performance});
for(const f of ['visuals.js','boss-skills.js','game.js'])vm.runInContext(fs.readFileSync(f,'utf8'),c);
const run=code=>vm.runInContext(code,c),lane=()=>run('s.lane');
const emit=(id,t,x=200,y=400,more={})=>els[id].events[t]({pointerId:1,isPrimary:true,button:0,clientX:x,clientY:y,...more});
run('start("endless")');assert(!els.left&&!els.right);globalEvents.keydown({key:'d',preventDefault(){}});assert.equal(lane(),1);globalEvents.keydown({key:'a',preventDefault(){}});assert.equal(lane(),0);globalEvents.keydown({key:'ArrowLeft',preventDefault(){}});assert.equal(lane(),-1);
console.log('PASS: no lane button bindings; keyboard A/D and arrows remain supported');
run('s.lane=0');emit('game','pointerdown');assert.equal(els.game.capture,1);emit('game','pointermove',224);assert.equal(lane(),1);emit('game','pointermove',100);assert.equal(lane(),1);emit('game','pointerup',100);assert.equal(lane(),1);assert.equal(run('gesture'),null);
console.log('PASS: swipe commits at horizontal threshold without waiting for release, once per captured gesture');
run('s.lane=0');emit('game','pointerdown');emit('game','pointermove',206,460);emit('game','pointerup',206,460);assert.equal(lane(),0);emit('game','pointerdown',160);emit('game','pointerup',161,400);assert.equal(lane(),0);emit('game','pointerdown',340);emit('game','pointerup',340);assert.equal(lane(),2);
console.log('PASS: vertical drag ignored, short tap selects one of four screen regions');
run('s.lane=0');emit('game','pointerdown');emit('game','pointermove',250,400,{pointerId:2,isPrimary:false});emit('game','pointerup',250,400,{pointerId:2,isPrimary:false});assert.equal(lane(),0);emit('game','pointercancel');emit('game','pointerup',260);assert.equal(lane(),0);emit('game','pointerdown');emit('game','lostpointercapture');emit('game','pointerup',260);assert.equal(lane(),0);
console.log('PASS: additional pointers, cancellation and lost capture cannot cause stray movement');
for(const reset of ['toggle();toggle()','start("endless")','finish(false);start("endless")','menu();start("endless")']){run('s.lane=0');emit('game','pointerdown');run(reset);emit('game','pointerup',260);assert.equal(lane(),0)}
emit('game','pointerdown');globalEvents.blur();emit('game','pointerup',260);assert.equal(lane(),0);
console.log('PASS: pause/resume, new round, finish, menu and blur invalidate stale gestures');
run('s.lane=0');emit('game','pointerdown',200);c.innerWidth=844;c.innerHeight=390;globalEvents.resize();assert.equal(run('gesture'),null);assert.equal(els.game.released,1);emit('game','pointerup',700);assert.equal(lane(),0);emit('game','pointerdown',700);emit('game','pointerup',700);assert.equal(lane(),2);c.innerWidth=390;c.innerHeight=844;globalEvents.resize();console.log('PASS: rotation releases pointer capture and invalidates old taps; new gesture uses new width');
const css=fs.readFileSync('style.css','utf8');assert(css.includes('body{touch-action:auto}'));assert(css.includes('env(safe-area-inset-bottom)'));assert(css.includes('main,#overlay,#codexPanel{touch-action:pan-y'));
console.log('PASS: scrolling menus and safe-area HUD layout rules present (CSS source check)');

// Native lobby/form shortcuts, no repeat or IME side effects, and panel scroll lifecycle.
let prevented=0;const key=(key,extra={})=>globalEvents.keydown({key,preventDefault(){prevented++},...extra});
run('menu()');key('ArrowLeft',{target:{tagName:'SELECT'}});key('ArrowRight');assert.equal(prevented,0);
run('start("endless");s.lane=0');key('ArrowRight',{target:{tagName:'INPUT'}});key('d',{ctrlKey:true});key('d',{isComposing:true});assert.equal(lane(),0);assert.equal(prevented,0);
key('d');assert.equal(lane(),1);assert.equal(prevented,1);key('a',{repeat:true});assert.equal(lane(),1);
els.overlay.scrollTop=120;run('toggle()');assert.equal(els.overlay.scrollTop,0);key('Escape');assert.equal(run('phase'),'play');
els.overlay.scrollTop=150;run('finish(false)');assert.equal(els.overlay.scrollTop,0);assert.equal(run('phase'),'end');
key('ArrowLeft');assert.equal(lane(),1);console.log('PASS: native controls, modifier/IME isolation, pause/settlement scroll reset');
