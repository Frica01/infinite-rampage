import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
const model=fs.readFileSync('battle-models.mjs','utf8'),visuals=fs.readFileSync('visuals.js','utf8'),game=fs.readFileSync('game.js','utf8')
const models=new Map(),enemyModels=Array.from({length:12},(_,i)=>'ChibiEnemy'+i)
for(let i=0;i<12;i++){
 const b=fs.readFileSync('assets/art/'+enemyModels[i]+'.glb'),len=b.readUInt32LE(12),g=JSON.parse(b.subarray(20,20+len)),p=g.accessors[g.meshes[0].primitives[0].attributes.POSITION]
 const size=p.max.map((n,j)=>n-p.min[j]);assert(size.every(n=>n>0));models.set(enemyModels[i],{footprint:Math.max(size[0],size[2])/size[1]})
}
const c=vm.createContext({models,enemyModels})
vm.runInContext(model.slice(model.indexOf('export function enemyAppearance'),model.indexOf('// Resolve world-facing aim')).replace('export ',''),c)
vm.runInContext(visuals.slice(visuals.indexOf('function enemyVisualGrowth'),visuals.indexOf('function drawChibiEnemy2d')),c)
const a=c.enemyAppearance,metrics=c.enemyCanvasMetrics,growth=c.enemyVisualGrowth;
const base=[1.96,1.62,2.48,1.55,1.24,1.85,1.85,1.92,2.4,2.48,1.94],factors=[1.22,1.16,1.35,1.24,1.14,1.25,1.21,1.20,1,1.34,1.23,1.22,1.24,1.32,1.24]
for(let kind=0;kind<11;kind++){
 assert.equal(a({kind}).height,base[kind]*factors[kind]);assert.equal(growth({kind}),factors[kind])
 for(const flags of [{},{elite:true},{small:true},{mutation:'巨型'},{mutation:'巨型',elite:true}]){
  const e={kind,...flags},m=a(e),footprint=models.get(m.key).footprint;
  assert(m.height>=m.baseHeight&&m.height<=4.6);assert(Math.abs(m.height-Math.min(4.6,m.baseHeight*growth(e)))<1e-8)
  assert(m.horizontal>=m.baseHeight&&m.horizontal<=m.baseHeight*1.12+.00001)
  assert(m.horizontal*footprint<=Math.max(1.86,m.baseHeight*footprint)+1e-6)
  for(const lanePixels of [24,48,100,240])for(const k of [.3,.7,1.3]){
   const q=metrics(e,k,lanePixels),oldRadius=q.r/growth(e);
   assert(Number.isFinite(q.r+q.horizontal)&&q.r>0&&q.horizontal>0)
   assert(q.r*q.horizontal>=oldRadius-1e-8)
   assert(q.r*q.horizontal*2.9<=Math.max(.88*lanePixels,2.9*oldRadius)+1e-6)
  }
 }
}
for(const [e,h] of [[{nest:true,kind:2},1.35],[{boss:true,kind:8},3.6],[{boss:true,fixed:true},5.1],[{boss:true,giant:true},5.5],[{boss:true,worldBoss:true},7.4]]){
 const m=a(e);assert.equal(m.height,h);assert.equal(m.horizontal,h);assert.equal(growth(e),1)
}
for(const kind of [0,1,4,5,6]){
 const normal=a({kind}),mid=a({kind,feeds:1,feedVisualScale:1.17}),stage2=a({kind,feeds:1}),stage3=a({kind,feeds:2});
 assert(Math.abs(mid.height/normal.height-1.17)<1e-8);assert(Math.abs(stage2.height/normal.height-1.35)<1e-8);assert(Math.abs(stage3.height/normal.height-1.75)<1e-8);
 assert.equal(stage3.horizontal,normal.horizontal);assert(Math.abs(growth({kind,feeds:2})/growth({kind})-1.75)<1e-8);
}
assert(a({kind:2}).height>a({kind:0}).height*1.3)
assert(a({kind:4,small:true}).height<a({kind:4}).height*.6)
console.log('PASS: all species and mutations, visual growth parity, authored rest bounds width guard, boss/nest isolation, no forced width shrink')
// Existing actor/body renderer and far instancing must share horizontal scaling.
const renderer=fs.readFileSync('battle-renderer.mjs','utf8'),effects=fs.readFileSync('battle-effects.mjs','utf8')
assert(renderer.includes('actor.root.scale.set(horizontal*deathScale,tall*deathScale,horizontal*deathScale)'))
assert(renderer.includes('tall,enemyFacing(enemy.lane,playerLane,enemy.z),color,horizontal,locomotion)'))
assert(model.includes('dummy.scale.set(horizontal,height,horizontal)'))
assert(effects.includes('horizontal*.53, h*.67, horizontal*.53'))
assert(renderer.includes('actor.root.position.y+actor.root.scale.y*(actor.pose.scale.y+actor.pose.position.y)'))
// Foreground labels follow bodies, then attack warnings retain top priority.
assert(game.includes('false,o.g.reveal,s.x,false)'))
assert(game.includes("drawGateLabels(P,worldEffects?'veil':false);drawRangedWarnings(P);updateHeroHealth"))
assert(game.includes('drawGateLabels(P);drawRangedWarnings(P)}if(s)'))
const labels=[],ctx=new Proxy({fillText(t){labels.push(t)},createLinearGradient(){return {addColorStop(){}}}},{get(o,k){return o[k]??(()=>{})}})
c.ctx=ctx;c.g={z:.18,reveal:1};c.P=(l,z,y=0)=>({x:180+l*120,y:450-y*45,k:1})
vm.runInContext(visuals.slice(visuals.indexOf('function gateVisual'),visuals.indexOf('function projectileVisual')),c)
vm.runInContext('gateVisual(ctx,P,g,1,1,"#39dc9c",{full:[{text:"攻击 +30%",kind:"main"}],compact:[{text:"攻击 +30%",kind:"main"}]},false,false,false,1,0,false)',c)
assert.equal(labels.length,0)
vm.runInContext('gateVisual(ctx,P,g,1,1,"#39dc9c",{full:[{text:"攻击 +30%",kind:"main"}],compact:[{text:"攻击 +30%",kind:"main"}]},false,false,true,1,0)',c)
assert.deepEqual(labels,['攻击 +30%'])
console.log('PASS: body/label passes separate and label rendered exactly once; warning layering and matching near/far scales')
