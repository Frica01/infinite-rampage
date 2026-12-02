const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const c=vm.createContext({Math,console});
vm.runInContext(fs.readFileSync('visuals.js','utf8'),c);
const {drawElementalSignals:signals,drawElementalEffects:effects}=c;
const P=(l,z,y=0)=>({x:200+l*60,y:400-z*300-y*20,k:1,visible:z<1});
const calls=[],stack=[];
const ctx={globalAlpha:1,strokeStyle:'default',lineWidth:1,save(){stack.push([this.globalAlpha,this.strokeStyle,this.lineWidth]);},restore(){[this.globalAlpha,this.strokeStyle,this.lineWidth]=stack.pop();},beginPath(){},ellipse(...args){assert(args.every(Number.isFinite));},moveTo(...args){assert(args.every(Number.isFinite));},lineTo(...args){assert(args.every(Number.isFinite));},stroke(){assert(this.globalAlpha>=0&&this.globalAlpha<=1);calls.push(this.strokeStyle);}};
const a={t:10,x:0,buildPoints:[4,4,4,4,4,4],fusionMask:15,team:2,overclockUntil:11,lastImpact:9.9,support:[{at:9.9,until:29.9,count:1}],bullets:[{lane:0,z:.08}],enemies:Array.from({length:180},(_,i)=>({lane:i%3-1,z:.45,slow:1}))};
const frozen=JSON.stringify(a);assert.equal(signals(ctx,P,a,'medium'),10);assert.equal(signals(ctx,P,a,'low'),7);signals(ctx,P,{...a,fusionMask:11},'low');assert.equal(JSON.stringify(a),frozen);assert.equal(stack.length,0);assert.equal(ctx.globalAlpha,1);
for(const color of ['#ffd36a','#83e6b5','#78d5c9','#8ee5ff'])assert(calls.includes(color));
console.log('PASS: elemental signals capped at 10/7 (combined steel and guard); six/three slowed cues, actual shot/arrival/guard/steel/overclock; no simulation mutation');
const idle={...a,team:1,overclockUntil:10,lastImpact:8,support:[],supportIncoming:[{at:10.1,count:5}],bullets:[],enemies:[{lane:0,z:.3,slow:0},{lane:0,z:.3,slow:3,fixed:true},{lane:0,z:.3,slow:3,dead:true}]};
assert.equal(signals(ctx,P,idle),0);assert.equal(signals(ctx,P,{...a,buildPoints:[],fusionMask:0}),0);
console.log('PASS: no queued-only support, expired overclock, missing projectile, no damage, dead/fixed/unslowed or unawakened feedback');
const make=()=>Array.from({length:70},(_,i)=>({a:0,b:1,z:.4,z2:.5,life:.18,style:i===0?'iceStorm':i===1?'voidSecret':'thunder',ring:i<2,color:i===0?'#8ee5ff':i===1?'#f0c5ff':undefined}));
for(const [quality,n] of [['low',12],['medium',22],['high',32]]){const list=make();calls.length=0;assert.equal(effects(ctx,P,list,.1,true,quality),n);assert(calls.includes('#8ee5ff')&&calls.includes('#f0c5ff')&&calls.includes('#bfadff'));assert(list.every(f=>Math.abs(f.life-.08)<1e-8));const copy=JSON.stringify(list);effects(ctx,P,list,2,false,quality);assert.equal(JSON.stringify(list),copy);effects(ctx,P,list,.09,true,quality);assert.equal(list.length,0);assert.equal(stack.length,0);}
console.log('PASS: effect budgets 12/22/32, fusion ring priority under 70-record saturation, all records age including skipped, pause frozen and cleanup');
// Actual source hooks remain inside successful procs; historic simulation tests verify their damage/cooldown paths.
const queue=make(),record={ring:true,style:'voidFusion',life:.3,a:0,z:.4};c.pushElementalProc(queue,record);assert.equal(queue.length,70);assert.equal(queue.at(-1),record);assert(queue.some(f=>f.style==='iceStorm')&&queue.some(f=>f.style==='voidSecret'));console.log('PASS: newly triggered fusion survives a saturated cosmetic queue without expanding capacity');
const game=fs.readFileSync('game.js','utf8');assert.equal((game.match(/drawElementalEffects\(ctx,/g)||[]).length,2);assert.equal((game.match(/drawElementalSignals\(ctx,/g)||[]).length,2);assert(game.includes("style:'iceStorm'")&&game.includes("style:secret?'voidSecret':fused?'voidFusion':'void'"));
console.log('PASS: both render paths share the same effect painter and proc tags');
