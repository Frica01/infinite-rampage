import assert from 'node:assert/strict'
import {weatherProfiles,weatherCapacity,weatherBudget,sampleWeather} from '../weather-visuals.mjs'
assert.equal(new Set(weatherProfiles.map(p=>p.name)).size,4)
assert.equal(new Set(weatherProfiles.map(p=>p.color)).size,4)
console.log('PASS: four distinct decorative weather profiles')
for(const [quality,base,active] of [['low',16,24],['medium',40,64],['high',72,96]]) {
 assert.equal(weatherBudget(quality),base);assert.equal(weatherBudget(quality,true),active);assert.equal(weatherBudget(quality,true,true),0)
}
console.log('PASS: quality budgets, weather intensity and boss/menu suppression')
const p=new Float32Array(weatherCapacity*3),s=new Float32Array(weatherCapacity*6)
for(let world=0;world<4;world++)for(const time of [0,1,15.25,100,9999]) {
 assert.equal(sampleWeather(world,time,time*2.4,96,p,s),96)
 for(let i=0;i<96;i++) {
  assert(Math.abs(p[i*3])>=3.59&&Math.abs(p[i*3])<=9.31)
  assert(p[i*3+1]>=.25&&p[i*3+1]<=7.25)
  assert(p[i*3+2]>=-68&&p[i*3+2]<=-4)
  assert.equal(Math.sign(s[i*6]),Math.sign(s[i*6+3]))
  assert(s[i*6+4]>s[i*6+1]);assert(s[i*6+5]<s[i*6+2])
 }
}
console.log('PASS: 1920 particle positions bounded to roadside, vertical range and world depth')
sampleWeather(0,5,12,96,p,s);const snapshot=p.slice(),segmentSnapshot=s.slice()
sampleWeather(0,5,12,96,p,s);assert.deepEqual(p,snapshot);assert.deepEqual(s,segmentSnapshot)
sampleWeather(0,6,14.4,96,p,s);assert.notDeepEqual(p,snapshot)
console.log('PASS: deterministic playback and continuous time-dependent weather without gameplay RNG')
const small=new Float32Array(6),short=new Float32Array(12)
assert.equal(sampleWeather(0,5,12,1000,small,short),2)
assert.equal(sampleWeather(0,5,12,-1,small,short),0)
console.log('PASS: fixed buffer capacity and invalid count clamp')
// Exercise the actual renderer's weather update with lightweight CPU stand-ins.
// This checks visibility, draw ranges and uploads, not WebGL output.
import fs from 'node:fs'
import vm from 'node:vm'
const source=fs.readFileSync(new URL('../battle-world.mjs',import.meta.url),'utf8')
const start=source.indexOf('  function updateWeather('), end=source.indexOf('  const outskirts',start)
assert(start>=0&&end>start)
const obj=()=>({visible:false,material:{color:{set(v){this.value=v}}},geometry:{setDrawRange(start,count){this.range=[start,count]}}})
const attr=()=>({clearUpdateRanges(){this.range=null},addUpdateRange(start,count){this.range=[start,count]}})
const rain=obj(),dust=obj(),rainAttr=attr(),pointAttr=attr()
const context=vm.createContext({weatherProfiles,weatherBudget,sampleWeather,rain,dust,rainAttr,pointAttr,weatherPositions:p,weatherSegments:s})
vm.runInContext(source.slice(start,end)+'\nthis.weatherUpdate=updateWeather;',context)
assert.equal(context.weatherUpdate(0,10,24,'high',true,false),96)
assert.equal(rain.visible,true);assert.equal(dust.visible,false);assert.deepEqual(rain.geometry.range,[0,192]);assert.deepEqual(rainAttr.range,[0,576])
assert.equal(context.weatherUpdate(2,11,26,'low',false,false),16)
assert.equal(rain.visible,false);assert.equal(dust.visible,true);assert.deepEqual(dust.geometry.range,[0,16]);assert.deepEqual(pointAttr.range,[0,48])
assert.equal(context.weatherUpdate(1,12,29,'high',true,true),0);assert.equal(rain.visible,false);assert.equal(dust.visible,false)
console.log('PASS: renderer weather routing, one visible batch, bounded attribute updates and boss suppression (CPU mock)')
