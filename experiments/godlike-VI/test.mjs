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
