const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const src=['visuals.js','boss-skills.js','game.js'].map(p=>fs.readFileSync(p,'utf8')).join('\n');
const html=fs.readFileSync('index.html','utf8');assert(!/id="blink(?:Left|Right)"/.test(html));assert.match(html,/id="blinkChargeTrack" role="progressbar"/);
for(const four of [false,true]){
 const els={},events=[],el=()=>({style:{},value:'0',hidden:false,children:[],attrs:{},classList:{toggle(){}},append(x){this.children.push(x)},setAttribute(k,v){this.attrs[k]=v},addEventListener(){},getContext(){return new Proxy({}, {get:()=>()=>{}})}});
 const c=vm.createContext({__rampageFourLanes:four,document:{getElementById(id){return els[id]??=el()},createElement:el},innerWidth:390,innerHeight:844,devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},localStorage:{getItem(){return '{}'},setItem(){}},Math,console,battleAudio:{play(t){events.push(t);return true}}});
 vm.runInContext(src,c);const run=x=>vm.runInContext(x,c),ready=()=>events.filter(t=>t==='blinkReady').length;
 run('start("endless");s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);refreshBlinkHUD(s)');
 if(!four){assert(els.blinkControls.hidden);assert.equal(run('playerBlink(s,1)'),false);assert.equal(ready(),0);continue}
 assert.equal(els.blinkChargeCount.textContent,'1/1');assert.equal(els.blinkChargeFill.style.width,'100%');assert.equal(ready(),0);
 assert(run('playerBlink(s,1)'));assert.equal(run('s.playerBlinkReady'),8);assert.equal(els.blinkChargeCount.textContent,'0/1');assert.equal(els.blinkChargeFill.style.width,'0%');
 run('s.t=4;refreshBlinkHUD(s)');assert.equal(els.blinkChargeFill.style.width,'50%');assert(!run('playerBlink(s,-1)'));run('move(-1)');assert.equal(run('s.lane'),1);assert.equal(run('s.playerBlinkReady'),8);
 run('s.buildPoints[5]=4;s.blinkRouteLock=5;refreshBlinkHUD(s)');assert.equal(els.blinkChargeFill.style.width,'50%');assert.equal(run('s.playerBlinkReady'),8);
 run('toggle()');assert(els.blinkControls.hidden);assert(!run('playerBlink(s,-1)'));assert.equal(ready(),0);run("$('resume').onclick()");assert.equal(els.blinkChargeFill.style.width,'50%');
 run('s.t=7.99;settleBlinkCharge(s);refreshBlinkHUD(s)');assert.equal(els.blinkChargeFill.style.width,'99%');assert.equal(ready(),0);assert(!run('playerBlink(s,-1)'));
 run('update(.02);refreshBlinkHUD(s);settleBlinkCharge(s);settleBlinkCharge(s)');assert.equal(els.blinkChargeCount.textContent,'1/1');assert.equal(ready(),1);
 assert(run('playerBlink(s,-1)'));assert.equal(run('s.playerBlinkDuration'),6);assert.equal(els.blinkChargeFill.style.width,'0%');
 run('s.t=s.playerBlinkReady-3;refreshBlinkHUD(s)');assert.equal(els.blinkChargeFill.style.width,'50%');
 run('s.t=s.playerBlinkReady;settleBlinkCharge(s);refreshBlinkHUD(s)');assert.equal(ready(),2);assert.equal(els.blinkChargeCount.textContent,'1/1');
 assert(run('playerBlink(s,1)'));assert(!run('playerBlink(s,-1)'));
 run('start("endless");refreshBlinkHUD(s)');assert.equal(els.blinkChargeCount.textContent,'1/1');assert.equal(ready(),2);assert.equal(run('s.playerBlinkReady'),undefined);
 run('playerBlink(s,1);finish(false)');assert(els.blinkControls.hidden);run('s.t=100;settleBlinkCharge(s)');assert.equal(ready(),2);
}
console.log('PASS: one charge, exact 8s/6s, stable in-progress duration, no early release or stacking, normal movement, one ready cue, pause/retry/end and three-lane isolation');
