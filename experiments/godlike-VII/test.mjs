import assert from 'node:assert/strict';
import {capture,createAssets,frameEvidence,laneX,depthZ} from './frame.mjs';
const assets=createAssets(),freeze=o=>{if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.freeze(o);for(const v of Object.values(o))freeze(v)}return o};
let checks=0;
for(const maoshan of [false,true])for(let world=0;world<4;world++)for(let role=0;role<4;role++)for(let weapon=0;weapon<9;weapon++){
 const state=freeze({world,role,weapon,t:3,x:1,team:3,laneVelocity:.5,lastFire:[2.94],lockedTime:0,enemies:[{kind:2,lane:-1,z:.2,walkSpeed:2,hit:.1},{kind:5,lane:2,z:.9,feeds:2}],defeated:[{kind:1,lane:1,z:.4,deathTime:2.7}],bullets:[{lane:1,z:.3},{dead:true}],hostile:[{lane:0,z:.6}],gates:[{z:.8,ids:[1,2,3,4]}],loot:[{lane:0,z:.5}],airstrikeFX:{at:2.3,marks:[{lane:-1,z:.2},{lane:2,z:.9}]}});
 const before=JSON.stringify(state),opt={maoshan,gateColor:()=> '#ff5266'};
 const a=capture(state,3,opt),b=capture(state,3,opt),lo=capture(state,3,{...opt,low:true});
 assert.equal(JSON.stringify(state),before);assert.deepEqual(frameEvidence(a),frameEvidence(b));
 assert.equal(a.summary.enemies,2);assert.equal(a.summary.defeated,1);assert.equal(a.summary.friendly,1);assert.equal(a.summary.hostile,1);assert.equal(a.summary.gates,4);assert.equal(a.summary.marks,2);assert.equal(a.summary.allies,2);
 assert.equal(a.groups[a.summary.role+'-high'][12],Math.fround(laneX(1)));assert.equal(a.groups[a.summary.role+'-high'][14],Math.fround(depthZ(.045)));
 assert(!a.groups.worldCue);assert.equal(lo.summary.marks,2);assert.equal(lo.summary.enemies,2);
 for(const f of [a,lo])for(const [key,g] of Object.entries(f.groups)){assert(assets(f.theme,f.low)[key],key);assert.equal(g.length%16,0);assert(g.every(Number.isFinite))}
 checks++;
}
const menu=capture(null,0,{world:2});assert.equal(menu.summary.enemies,0);assert(!menu.groups.worldCue);
console.log('PASS '+checks+' immutable real-state-shaped projection cases (fixtures, not natural play)');

import {choose,eligible,comparePixels,stats,makeLOD} from './lod.mjs';
import {capture as viCapture,frameEvidence as viEvidence} from '../godlike-VI/frame.mjs';
const e={kind:1,z:.38,lane:0};assert.equal(choose(e,22),'low');assert.equal(choose(e,23),'high');assert.equal(choose(e,25,true),'low');assert.equal(choose(e,27,true),'high');
for(const key of ['boss','elite','shield','rangedCast','feedCast','feeds','hit','mutation','melee','fixed','nest','worldBoss','giant','hiddenBoss'])assert.equal(choose({...e,[key]:1},1,true),'high',key);
assert.equal(choose({...e,z:.34},1,true),'high');assert.equal(choose({...e,kind:2},1,true),'high');assert.equal(choose(e,1,true,true),'high');
const state=freeze({world:0,role:0,weapon:0,t:4,x:0,team:1,enemies:[e,{kind:1,z:.37,lane:1,elite:true},{kind:0,z:.2,lane:-1}],defeated:[],bullets:[],hostile:[],gates:[],loot:[]});
const old=viEvidence(viCapture(state,4)),a=capture(state,4),b=capture(state,4,{enemyLOD:(e,k,sc,d)=>choose(e,1,false,d)});
assert.deepEqual(frameEvidence(a),old);assert.deepEqual(a.summary,b.summary);
assert.equal(a.groups['runner-high'].length,32);assert.equal(b.groups['runner-high'].length,16);assert.equal(b.groups['runner-low'].length,16);
assert.deepEqual(a.groups['walker-high'],b.groups['walker-high']);assert.deepEqual(a.groups['data-high'],b.groups['data-high']);
const policy=makeLOD({project:(l,z,y)=>({y:y*4})},assets('city'));assert.equal(policy.classify(e,'runner',1,false),'low');assert.equal(policy.classify({...e,elite:true},'runner',1,false),'high');
const pix={width:2,height:2,data:new Uint8Array(16)};assert.equal(comparePixels(pix,pix).changed,0);assert.equal(stats([1,2,3,200]).p99,200);assert.equal(stats([1,2,3,200]).over100,1);
console.log('PASS screen-space hysteresis, protected cues, baseline equality, matrix bucket and timing contracts');
