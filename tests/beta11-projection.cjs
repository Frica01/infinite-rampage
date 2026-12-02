const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync('battle-view.mjs','utf8'),helper=src.slice(src.indexOf('export function projectBattlePoint'),src.indexOf('export function createBattleView')).replace('export function','function');
const mapping=src.slice(src.indexOf('export const worldLaneCount'),src.indexOf('export function battlePosition')).replaceAll('export ','');
const fast=vm.runInNewContext('const laneWidth=2.15,depthScale=48;'+mapping+helper+';projectBattlePoint');
// Independent column-major matrix multiplication and homogeneous projection, matching the old two-step implementation.
function mul(a,b){return Array.from({length:16},(_,i)=>{let c=i>>2,r=i%4;return a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3]})}
function apply(m,v){return Array.from({length:4},(_,r)=>m[r]*v[0]+m[4+r]*v[1]+m[8+r]*v[2]+m[12+r]*v[3])}
let n=0;const near=.2,far=350,f=1/Math.tan(49*Math.PI/360);
for(const aspect of [.35,.56,1,16/9,2.33])for(const tilt of [.25,.4,.7])for(const offset of [-.16,0,.16]){
 const c=Math.cos(tilt),s=Math.sin(tilt),view=[1,0,0,0,0,c,s,0,0,-s,c,0,-offset,-9*c+8*s,-9*s-8*c,1];
 const proj=[f/aspect,0,0,0,0,f,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0],m=mul(proj,view);
 for(const lane of [-1,-.7,0,.8,1,2])for(const z of [-.3,.045,.3,.52,1,1.52])for(const h of [0,.025,1,2.35,8]){
  const ground=apply(view,[(lane-.5)*2.15,0,-z*48,1]),clip=apply(proj,apply(view,[(lane-.5)*2.15,h,-z*48,1])),w=844*aspect,height=844;
  const expected={x:(clip[0]/clip[3]+1)*w/2,y:(1-clip[1]/clip[3])*height/2,k:10/Math.max(near,-ground[2]),visible:-ground[2]>near&&clip[2]/clip[3]<=1};
  const got=fast(m,view,lane,z,h,w,height,near);
  for(const k of ['x','y','k'])assert(Math.abs(got[k]-expected[k])<1e-8*Math.max(1,Math.abs(expected[k])),`${k}: ${got[k]} vs ${expected[k]}`);
  assert.equal(got.visible,expected.visible);n++;
 }
}
assert(src.includes('clipMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)'));
console.log(`PASS: ${n} projection cases match old two-stage reference including offscreen, ground scale and visibility`);
