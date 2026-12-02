const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const src=['visuals.js','boss-skills.js','game.js'].map(p=>fs.readFileSync(p,'utf8')).join('\n');
assert(!/id="blink(?:Left|Right)"/.test(fs.readFileSync('index.html','utf8')));
for(const four of [false,true]){
 const els={},globalEvents={},audio=[],el=()=>({style:{},value:'0',hidden:false,children:[],events:{},classList:{toggle(){}},append(x){this.children.push(x)},setAttribute(){},click(){this.onclick?.({detail:0})},addEventListener(t,fn){this.events[t]=fn},getContext(){return new Proxy({}, {get:()=>()=>{}})}});
 const c=vm.createContext({__rampageFourLanes:four,document:{getElementById(id){return els[id]??=el()},createElement:el},innerWidth:390,innerHeight:844,devicePixelRatio:1,addEventListener(t,fn){globalEvents[t]=fn},requestAnimationFrame(){},localStorage:{getItem(){return '{}'},setItem(){}},Math,console,battleAudio:{play(t){audio.push(t);return true}}});
 vm.runInContext(src,c);
 const run=x=>vm.runInContext(x,c),n=four?4:3,at=i=>(i+.5)*390/n;
 const emit=(type,x,y=400,pointerType='touch',extra={})=>els.game.events[type]({pointerId:1,isPrimary:true,button:0,clientX:x,clientY:y,pointerType,...extra});
 const tap=(i,type='touch')=>{emit('pointerdown',at(i),400,type);emit('pointerup',at(i),400,type)};
 const key=(k,extra={})=>globalEvents.keydown({key:k,preventDefault(){},...extra});
 const reset=(i=1,cooldown=false)=>{run('start("endless");s.x=s.lane='+ (i-1)+';'+(cooldown?'s.playerBlinkReady=8;s.playerBlinkDuration=8;':''));audio.length=0};
 for(const type of ['touch','mouse'])for(const cd of [false,true])for(let from=0;from<n;from++)for(let to=0;to<n;to++){
  reset(from,cd);tap(to,type);const delta=to-from,blink=four&&!cd&&Math.abs(delta)>=2,expected=four&&cd&&Math.abs(delta)>=2?from+Math.sign(delta):to;
  assert.equal(run('s.lane'),expected-1,JSON.stringify({four,type,cd,from,to}));
  assert.equal(run('s.x'),blink?to-1:from-1);assert.equal(run('s.playerBlinkReady'),blink||cd?8:undefined);
  assert.equal(audio.filter(x=>x==='playerBlink').length,blink?1:0);
  assert.equal(Boolean(run('s.playerBlinkFX')),blink);
 }
 if(four){
  reset(0);tap(3);assert.equal(run('s.x'),2);tap(0);assert.equal(run('s.lane'),1);assert.equal(run('s.x'),2);tap(0);assert.equal(run('s.lane'),0);tap(0);assert.equal(run('s.lane'),-1);assert.equal(audio.filter(x=>x==='playerBlink').length,1);assert.equal(run('s.playerBlinkReady'),8);
  reset(1);tap(2);tap(2);assert.equal(run('s.lane'),1);assert.equal(run('s.playerBlinkReady'),undefined); // repeated same target, even before interpolation
  reset(0);key('d');key('ArrowRight');key('d');assert.equal(run('s.lane'),2);assert.equal(run('s.playerBlinkReady'),undefined); // three distinct ordinary moves
  reset(0);key('e');assert.equal(run('s.x'),1);key('q');assert.equal(run('s.lane'),0);assert.equal(run('s.playerBlinkReady'),8);
  reset(2);key('e');assert.equal(run('s.lane'),2);assert.equal(run('s.playerBlinkReady'),undefined);key('e');assert.equal(run('s.playerBlinkReady'),undefined); // clamped adjacent / edge
  reset(3,true);run('s.t=7.99');tap(0);assert.equal(run('s.lane'),1);run('s.t=8');tap(0);assert.equal(run('s.x'),-1);assert.equal(run('s.playerBlinkReady'),16);
  reset(0);run('s.buildPoints[5]=4');tap(3);assert.equal(run('s.playerBlinkReady'),6);assert.equal(run('s.playerBlinkDuration'),6);
  reset(0);emit('pointerdown',at(0));emit('pointermove',at(3));emit('pointerup',at(3));assert.equal(run('s.lane'),0);assert.equal(run('s.playerBlinkReady'),undefined); // swipes remain single-step
  reset(0);key('e',{repeat:true});assert.equal(run('s.lane'),-1);assert.equal(run('s.playerBlinkReady'),undefined);
 }else{reset(0);tap(2);assert.equal(run('s.lane'),1);assert.equal(run('s.playerBlinkReady'),undefined);reset(1);key('e');assert.equal(run('s.lane'),0)}
 for(const cancel of ['toggle();toggle()','start("endless")','cancelGesture()','menu();start("endless")']){
  reset(1);emit('pointerdown',at(n-1));run(cancel);emit('pointerup',at(n-1));assert.equal(run('s.lane'),0);assert.equal(run('s.playerBlinkReady'),undefined);
 }
 console.log('PASS: '+n+' lanes, touch/mouse origin-target matrix, ready/cooldown, exact destination, repeat, keyboard, swipe, lifecycle');
}
