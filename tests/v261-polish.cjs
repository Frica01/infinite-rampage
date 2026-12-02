const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const els={},el=()=>({style:{},value:'0',hidden:false,children:[],events:{},classList:{toggle(){}},append(x){this.children.push(x)},setAttribute(){},addEventListener(t,f){this.events[t]=f},getContext(){return new Proxy({}, {get:()=>()=>{}})}});
const c=vm.createContext({document:{getElementById(id){return els[id]??=el()},createElement:el},innerWidth:390,innerHeight:844,devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},localStorage:{getItem(){return '{}'},setItem(){}},Math,console});
for(const f of ['visuals.js','boss-skills.js','game.js'])vm.runInContext(fs.readFileSync(f,'utf8'),c);
const run=x=>vm.runInContext(x,c);
for(const [quality,enemies,expected] of [['low',0,0],['medium',0,64],['high',0,96],['medium',80,48],['high',180,48]]){
 assert.equal(run(`Array.from({length:350},(_,i)=>projectileDetail(i,350,"${quality}",${enemies})).filter(Boolean).length`),expected);
}
assert.equal(run('projectileDetail(0,1,"medium",0)'),true);
assert.equal(run('projectileDetail(0,0,"high",0)'),false);
run('start("endless");var target={lane:0,z:.3};recordDamageFloat(s,target,12,false,false);s.t=.04;recordDamageFloat(s,target,8,false,false);recordDamageFloat(s,target,3,true,false)');
assert.equal(run('floats.length'),2);assert.equal(run('floats[0].n'),20);
run('s.t=.11;recordDamageFloat(s,target,2,false,false)');assert.equal(run('floats.length'),3);
run('for(let i=0;i<70;i++)recordDamageFloat(s,{lane:i%3-1,z:.4},1,false,false);recordDamageFloat(s,{boss:true,lane:0,z:.5},100,false,true)');
assert.equal(run('floats.length'),48);assert.equal(run('visibleDamageFloats(s,"low").length'),12);assert(run('visibleDamageFloats(s,"low").some(f=>f.major)'));
run('ageDamageFloats(.7)');assert.equal(run('floats.length'),0);
const emit=(t,x,extra={})=>els.game.events[t]({pointerId:1,isPrimary:true,button:0,clientX:x,clientY:400,...extra});
emit('pointerdown',200,{pointerType:'touch'});emit('pointermove',217,{pointerType:'touch'});assert.equal(run('s.lane'),1);emit('pointerup',217);
run('s.lane=0');emit('pointerdown',200,{pointerType:'mouse'});emit('pointermove',217,{pointerType:'mouse'});assert.equal(run('s.lane'),0);emit('pointercancel',217);
for(const hz of [30,60,120])assert(run(`(()=>{let a={x:0,lane:1,laneVelocity:0};for(let i=0;i<${hz/2};i++)advanceLane(a,1/${hz});return a.x>.999&&a.x<=1})()`));
run('start("endless")');assert.equal(run('floats.length'),0);
console.log('PASS: trail budget, float priority and lifetime, input thresholds and lane motion (CPU only)');
