import assert from 'node:assert/strict';
import fs from 'node:fs';
import {battleFramingTargets,portraitFraming,facadeTint} from '../cartoon-style.mjs';
const normal=battleFramingTargets(1,16/9,false);
assert.equal(normal.spread,0);assert.equal(normal.portrait,0);assert.equal(normal.boss,0);
const full=battleFramingTargets(24,16/9,false);
assert.deepEqual(full,battleFramingTargets(100000,16/9,false));
assert(full.spread<1.5&&full.spread>1.4);assert.equal(battleFramingTargets(1,1,true).boss,1);
console.log('PASS: camera framing bounded by 24 visible squad members, no further zoom for oversized roster');
// Independent pinhole projection of the actual battle camera position and target formula.
const viewSource=fs.readFileSync('battle-view.mjs','utf8');
assert(viewSource.includes('battleFramingTargets(next?.team ?? 1, aspect, locked, framing)'));
const tan=Math.tan(49*Math.PI/360);
for(const a of [.35,.4,.46,.56,.75,1,16/9,21/9])for(const team of [1,24,1000])for(const locked of [false,true])for(const lane of [-1,0,1]){
 const f=battleFramingTargets(team,a,locked),cy=9.2+f.spread+f.portrait*.65,cz=7.8+f.spread+f.boss+f.portrait,ty=.5+f.boss*.6,tz=-12.8-f.boss*3;
 const dy=ty-cy,dz=tz-cz,len=Math.hypot(dy,dz),fy=dy/len,fz=dz/len;
 for(const x of [-2.65,2.65]){const y=0,z=-.045*48,depth=(y-cy)*fy+(z-cz)*fz;const nx=(x-lane*.16)/(depth*tan*a),ny=((y-cy)*-fz+(z-cz)*fy)/(depth*tan);assert(Math.abs(nx)<.98&&Math.abs(ny)<.98,`viewport ${a} ${team} ${lane}: ${nx},${ny}`);}
}
console.log('PASS: analytical projection keeps both outer player lanes inside 0.35–2.33 aspect ratios, including boss and full roster');
const wide=portraitFraming(2),narrow=portraitFraming(.65);
assert(Math.hypot(wide.x,wide.y-wide.targetY,wide.z)<2.56);
assert(Math.hypot(narrow.x,narrow.y-narrow.targetY,narrow.z)>3.9);
// Unit-height normalized hero, bounding cylinder radius .43. Check full rotation envelope.
for(const a of [.5,.65,1,1.5,2,3]){
 const f=portraitFraming(a),dx=-f.x,dy=f.targetY-f.y,dz=-f.z,len=Math.hypot(dx,dy,dz),forward=[dx/len,dy/len,dz/len];
 const right=[-forward[2],0,forward[0]],r=Math.hypot(...right);right[0]/=r;right[2]/=r;
 const up=[right[1]*forward[2]-right[2]*forward[1],right[2]*forward[0]-right[0]*forward[2],right[0]*forward[1]-right[1]*forward[0]].map(x=>-x);
 const dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0);
 for(let i=0;i<16;i++)for(const y of [0,1]){const angle=i*Math.PI/8,p=[.43*Math.cos(angle)-f.x,y-f.y,.43*Math.sin(angle)-f.z],d=dot(p,forward),t=Math.tan(32*Math.PI/360);assert(Math.abs(dot(p,right)/(d*t*a))<1);assert(Math.abs(dot(p,up)/(d*t))<1);}
}
console.log('PASS: adaptive portrait framing keeps a normalized unit-height hero envelope in view across 0.5–3 aspect ratios (analytical)');
for(const v of [.58,.75,1]){const near=facadeTint(v,false),far=facadeTint(v,true);assert([...near,...far].every(x=>x>=0&&x<=1));assert(far[2]>=near[2]);assert(near[0]<=near[1]&&near[1]<=near[2]);}
const world=fs.readFileSync('battle-world.mjs','utf8');assert(world.includes('facadeTint(shadeValue,true)'));assert.equal((world.match(/batch\(outskirts, structures/g)||[]).length,1);
console.log('PASS: bounded cool facade tints, distant skyline uses existing single facade batch');
const preview=fs.readFileSync('preview-three.mjs','utf8');assert(preview.includes('framePortrait(w/h)'));assert(preview.includes('targetAngle-angle'));assert(preview.includes('now-last<28'));
console.log('PASS: portrait camera resize, damped rotation and existing 30 Hz preview budget wired in source');
