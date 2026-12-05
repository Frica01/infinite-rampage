import assert from 'node:assert/strict';
import {capture,createAssets,unsupported,HERO_SCALE} from '../render-next/projection.mjs';
const state={world:0,role:0,weapon:3,quality:4,x:0,t:3,team:1,enemies:[],gates:[{used:true,z:.3,ids:[0,1,2,3]}],bullets:[{lane:0,z:.4}],hostile:[],loot:[],defeated:[]};
const snapshot=JSON.stringify(state),frame=capture(state,3,{});assert.equal(JSON.stringify(state),snapshot);assert.equal(frame.summary.heroScale,HERO_SCALE);assert.equal(frame.summary.gates,0);assert.equal(frame.groups.friendly,undefined);assert.equal(frame.groups['dual-high'].length,32);
const assets=createAssets(),a=assets('city',false,0),b=assets('city',false,4);assert.deepEqual(a['dual-high'].positions,b['dual-high'].positions);assert.notDeepEqual(a['dual-high'].colors,b['dual-high'].colors);assert.equal(assets('city',false,4),b);
assert.equal(unsupported(state),'');for(const key of ['outfitTier','skin','heroRide'])assert(unsupported({...state,[key]:1}));assert(unsupported({...state,funCostume:99}));assert(unsupported({...state,enemies:[{boss:true}]}));assert.equal(unsupported({...state,enemies:[{boss:true,dead:true}]}),'');
console.log('PASS VIII read-only projection, hero/weapon anchoring, quality accent and guarded legacy coverage');

const ids=[0,1,2,3,4,5,6,7,9,10,11,12,13,14];
for(const theme of ['city','neon','abyss','alien','town']){
 const meshes=assets(theme,false,0),f=capture({...state,enemies:ids.map((kind,i)=>({kind,lane:i%4-1,z:.32,hp:100,max:100})),t:.2},.2,{world:['city','neon','abyss','alien'].indexOf(theme),maoshan:theme==='town'});
 assert.equal(f.summary.enemies,14);assert.equal(Object.keys(f.summary.enemyKinds).length,14);assert(f.summary.pose!==0);
 for(const id of ids){const hi=meshes['kind'+id+'-high'],lo=meshes['kind'+id+'-low'];assert(hi.triangles>lo.triangles);assert(f.groups['kind'+id+'-high']);assert.equal(unsupported({...state,enemies:[{kind:id}]}),'')}
 for(const key of Object.keys(f.groups))assert(meshes[key],key);
 assert(meshes[f.summary.heroKey]);
}
const idle=capture({...state,t:0},0,{}),walking=capture({...state,t:.2},.2,{});
assert.notEqual(idle.summary.heroKey,walking.summary.heroKey);
assert.deepEqual(assets('city',false,0)[idle.summary.heroKey].indices,assets('city',false,0)[walking.summary.heroKey].indices);
assert.notDeepEqual(assets('city',false,0)[idle.summary.heroKey].positions,assets('city',false,0)[walking.summary.heroKey].positions);
console.log('PASS VIII real gait variants, 14 kind-specific models and five worlds');

for(let id=1;id<=6;id++){const outfit={...state,funCostume:id};assert.equal(unsupported(outfit),'');const f=capture(outfit,3,{});assert.equal(f.summary.costume,id);assert(f.groups['costume-0-'+id]);assert(assets('city',false,0)['costume-0-'+id].triangles>0)}
const specialState={...state,army:[2,1,1,1,3,3,1,1],team:13,enemies:[{kind:8,boss:true,bossArt:'BossKeyboard',lane:0,z:.35},{kind:2,nest:true,lane:1,z:.6}]};
assert.equal(unsupported(specialState),'');const specialFrame=capture(specialState,3,{});assert.equal(specialFrame.summary.specialKinds['special-BossKeyboard'],1);assert.equal(specialFrame.summary.specialKinds.nest,1);assert.equal(Object.keys(specialFrame.summary.supportKinds).length,8);assert.equal(specialFrame.summary.allies,12);assert(specialFrame.groups['support4-evolved']);
const moving=capture({...state,t:4},4,{}),locked=capture({...state,t:4,lockedTime:1},4,{});
assert.notDeepEqual(moving.groups.worldDashes,frame.groups.worldDashes);assert.deepEqual(locked.groups.worldNear,frame.groups.worldNear);assert.deepEqual(locked.groups.worldDashes,frame.groups.worldDashes);
console.log('PASS VIII shared boss art, six fitted costumes, authoritative support roster and road scroll/lock');

const miniState={...state,enemies:[{kind:8,boss:true,mini:true,lane:0,z:.35}]};
assert(unsupported(miniState));assert.equal(unsupported(miniState,false,true),'');
assert(unsupported({...miniState,enemies:[{...miniState.enemies[0],fixed:true}]},false,true));
assert.equal(capture(miniState,3,{}).summary.specialKinds['special-mini'],1);
assert(specialFrame.summary.supportPositions.every(x=>x.z<=-48*.045-2.8+1e-9));
assert(specialFrame.summary.supportPositions.every(x=>Math.abs(x.x)<=4.3));
console.log('PASS VIII original mini guard and support clear corridor');
