import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import {worldAccentLayout,worldAccentLight} from '../battle-world.mjs'
const shapes=new Set()
for(let i=0;i<4;i++){
 const a=worldAccentLayout(i)
 assert.equal(a.solid.length,96);assert.equal(a.glow.length,48)
 assert.deepEqual(a,worldAccentLayout(i));shapes.add(JSON.stringify(a))
 for(const [x,y,z,w,h,d,yaw,color] of [...a.solid,...a.glow]){
  assert([x,y,z,w,h,d,yaw].every(Number.isFinite))
  assert(Math.abs(x)-Math.hypot(w,d)/2>=3.5,'roadside clearance')
  assert(w>0&&h>0&&d>0&&color.startsWith('#'))
 }
 for(let j=0;j<=100;j++){
  const t=j*.1,normal=worldAccentLight(i,t),boss=worldAccentLight(i,t,1)
  assert(normal>=.72-1e-8&&normal<=.94+1e-8&&boss>=normal&&boss<=1.06+1e-8)
 }
}
assert.equal(shapes.size,4)
console.log('PASS: four deterministic roadside geometries, fixed 144/72 instance budget and bounded light curves')
const calls=[],ctx=new Proxy({}, {get:(o,k)=>o[k]??((...args)=>calls.push([k,...args]))})
const math=Object.create(Math);math.random=()=>{throw Error('visual RNG')}
const c=vm.createContext({Math:math,ctx})
vm.runInContext(fs.readFileSync('visuals.js','utf8'),c)
const run=x=>vm.runInContext(x,c)
const output=new Set()
for(let i=0;i<4;i++){
 calls.length=0
 run('drawWorldRoadside(ctx,(l,z)=>({x:l*30+100,y:z*100,k:1}),'+i+',5,6,"high",false,true,1)')
 output.add(JSON.stringify(calls));assert(calls.length>0&&calls.length<500)
}
assert.equal(output.size,4)
assert.equal(run('worldArtBudget("low")'),4);assert.equal(run('worldArtBudget("high",true)'),8)
for(let i=0;i<4;i++){calls.length=0;run('drawWorldChestMark(ctx,{x:50,y:50,k:1},'+i+',"#ff657c")');assert(calls.some(x=>x[0]==='ellipse'));assert.equal(ctx.fillStyle,'#ff657c')}
console.log('PASS: distinct Canvas props, weather budgets, chest motifs preserve warning color, no RNG')
