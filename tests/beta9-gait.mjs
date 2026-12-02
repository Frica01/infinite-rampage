import assert from 'node:assert/strict';
import fs from 'node:fs';
import {advanceEnemyGait,squadGait} from '../cartoon-style.mjs';
const g={phase:.25};advanceEnemyGait(g,1.75,false,0);assert.equal(g.phase,.25);assert.equal(g.rate,1);
for(let i=0;i<120;i++)advanceEnemyGait(g,1.75,false,1/120);
assert(Math.abs(g.phase-.05)<1e-9);
const before=g.phase;advanceEnemyGait(g,3.2,false,0);assert.equal(g.phase,before);assert.equal(g.speed,1.75);
for(let i=0;i<120;i++)advanceEnemyGait(g,0,false,1/120);
assert(!g.moving);assert.equal(g.rate,0);const stopped=g.phase;advanceEnemyGait(g,0,false,1/60);assert.equal(g.phase,stopped);
console.log('PASS: integrated enemy gait retains phase at speed changes, slows smoothly and stops when stationary');
for(const hz of [30,60,120,144]){const g={phase:.2};for(let i=0;i<hz;i++)advanceEnemyGait(g,3.2,true,1/hz);assert(Math.abs(g.phase-.6)<1e-9);}
console.log('PASS: constant-speed gait phase consistent at 30/60/120/144 Hz');
assert.equal(squadGait(2.4,0,false).motion,'armed');assert.equal(squadGait(2.4,8,false).motion,'armed');assert.equal(squadGait(0,0,false).motion,'armedIdle');assert.equal(squadGait(0,2,false).motion,'armedStrafe');assert.equal(squadGait(0,.5,true).motion,'armedStrafe');assert.equal(squadGait(0,.5,false).motion,'armedIdle');assert.equal(squadGait(0,.3,true).motion,'armedIdle');
console.log('PASS: squad retains running while road advances, switches to armed walk only on stationary-road strafe, hysteresis prevents flicker');
for(const name of ['Matt','Sam','Lis','Shaun']){const b=fs.readFileSync(`assets/art/Characters_${name}_SingleWeapon.glb`);const j=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString('utf8'));const clips=new Set(j.animations.map(a=>a.name));for(const c of ['Walk_Gun','Run_Gun','Idle_Gun'])assert(clips.has(c));assert(!clips.has('Strafe_Gun'));}
const source=fs.readFileSync('battle-models.mjs','utf8');assert(source.includes("armedStrafe: ['Strafe_Gun', 'Walk_Gun', 'Run_Gun', 'Run']"));
console.log('PASS: all four actual GLBs supply armed walk/run/idle; missing strafe falls back to walk, not run');
