import assert from 'node:assert/strict'
import { farLodEligible, adaptiveQuality, nextRenderPressure, createGpuTimer, blinkCameraLane } from '../gpu-performance.mjs'
const e={kind:0,z:1.3}
assert(!farLodEligible(e,'high',false,12));assert(farLodEligible(e,'high',false,80))
assert(!farLodEligible({...e,z:1.2},'high',false,80));assert(farLodEligible({...e,z:1.2},'high',true,80))
assert(!farLodEligible({...e,z:1.1},'high',true,80))
assert(farLodEligible({...e,z:1.18},'medium',false,45));
assert(!farLodEligible(e,'high',false,64));assert(farLodEligible(e,'high',true,55));assert(!farLodEligible(e,'high',true,54));
assert(!farLodEligible(e,'medium',false,44));assert(farLodEligible(e,'medium',true,35));assert(!farLodEligible(e,'medium',true,34));
for(const flag of [{blinkCast:{}},{extremeVanguard:true},{rareHunt:true},{cast:{}}])assert(!farLodEligible({...e,...flag},'low',true,180));
const hero={x:2,playerBlinkFX:{from:0,to:2,at:10}};assert.equal(blinkCameraLane(hero,10),0);assert(Math.abs(blinkCameraLane(hero,10.08)-1)<1e-8);assert.equal(blinkCameraLane(hero,10.17),2);assert.equal(hero.x,2);assert.equal(blinkCameraLane({x:-1},10),-1);assert(farLodEligible({...e,z:1.08},'low',false,1))
for(const flag of [{boss:true},{nest:true},{shield:1},{kind:10},{kind:12},{elite:true},{mutation:'巨型'},{melee:{state:'armed'}},{rangedCast:{}},{dead:true}])assert(!farLodEligible({...e,...flag},'low',true,180))
assert.equal(adaptiveQuality('high',1),'high');assert.equal(adaptiveQuality('high',.88),'medium');assert.equal(adaptiveQuality('high',.76),'low')
const good={average:16.7,budget:1000/60,longFrames:0,cpuMs:3,gpuMs:5}
let p={pressure:1,stableWindows:0};p=nextRenderPressure(p.pressure,p.stableWindows,{...good,gpuMs:24});assert.equal(p.pressure,.88)
for(let i=0;i<3;i++)p=nextRenderPressure(p.pressure,p.stableWindows,good);assert.equal(p.pressure,.92)
assert.equal(nextRenderPressure(1,0,{...good,budget:1000/30,average:33.3,gpuMs:24}).pressure,1)
let created=0,deleted=0,available=false,disjoint=false,active=false,reads=0
const gl={QUERY_RESULT_AVAILABLE:1,QUERY_RESULT:2,getExtension:()=>({TIME_ELAPSED_EXT:3,GPU_DISJOINT_EXT:4}),getParameter:()=>disjoint,createQuery:()=>({id:++created}),beginQuery(){assert(!active);active=true},endQuery(){assert(active);active=false},deleteQuery(){deleted++},getQueryParameter(q,k){if(k===1)return available;assert(available);reads++;return 8e6}}
const timer=createGpuTimer(gl)
for(let i=0;i<48;i++){timer.poll();timer.begin();timer.end()}
assert.equal(created,3);assert.equal(reads,0);assert.equal(timer.stats().gpuPending,3)
available=true;timer.poll();assert.equal(timer.stats().gpuMs,8);assert.equal(timer.stats().gpuSamples,3);assert.equal(deleted,3)
available=false;for(let i=0;i<6;i++){timer.poll();timer.begin();timer.end()}
assert.equal(timer.stats().gpuPending,1)
disjoint=true;timer.poll();assert.equal(timer.stats().gpuMs,null);assert.equal(timer.stats().gpuPending,0);assert.equal(timer.stats().gpuSamples,0)
timer.reset();const stuck=createGpuTimer(gl);available=false;disjoint=false;const beforeDelete=deleted,beforeReads=reads;
for(let i=0;i<200;i++){stuck.poll();stuck.begin();stuck.end()}
assert.equal(stuck.stats().gpuTimerSupported,false);assert.equal(stuck.stats().gpuPending,0);assert.equal(stuck.stats().gpuMs,null);assert.equal(deleted-beforeDelete,3);assert.equal(reads,beforeReads);
const unsupported=createGpuTimer({getExtension:()=>null});unsupported.poll();unsupported.begin();unsupported.end();assert.equal(unsupported.stats().gpuMs,null);assert.equal(unsupported.stats().gpuTimerSupported,false)
console.log('PASS: distance/density hysteresis, protected enemies, adaptive quality, 30/60 budgets, async GPU query capacity/readiness/disjoint/fallback (mock only)')
