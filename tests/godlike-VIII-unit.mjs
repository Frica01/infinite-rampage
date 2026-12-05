import assert from 'node:assert/strict';
import {capture,createAssets,unsupported,HERO_SCALE} from '../render-next/projection.mjs';
const state={world:0,role:0,weapon:3,quality:4,x:0,t:3,team:1,enemies:[],gates:[{used:true,z:.3,ids:[0,1,2,3]}],bullets:[{lane:0,z:.4}],hostile:[],loot:[],defeated:[]};
const snapshot=JSON.stringify(state),frame=capture(state,3,{});assert.equal(JSON.stringify(state),snapshot);assert.equal(frame.summary.heroScale,HERO_SCALE);assert.equal(frame.summary.gates,0);assert.equal(frame.groups.friendly,undefined);assert.equal(frame.groups['dual-high'].length,32);
const assets=createAssets(),a=assets('city',false,0),b=assets('city',false,4);assert.deepEqual(a['dual-high'].positions,b['dual-high'].positions);assert.notDeepEqual(a['dual-high'].colors,b['dual-high'].colors);assert.equal(assets('city',false,4),b);
assert.equal(unsupported(state),'');for(const key of ['funCostume','outfitTier','skin','heroRide'])assert(unsupported({...state,[key]:1}));assert(unsupported({...state,enemies:[{boss:true}]}));assert.equal(unsupported({...state,enemies:[{boss:true,dead:true}]}),'');
console.log('PASS VIII read-only projection, hero/weapon anchoring, quality accent and guarded legacy coverage');

const ids=[0,1,2,3,4,5,6,7,9,10,11,12,13,14];
for(const theme of ['city','neon','abyss','alien','town']){
 const meshes=assets(theme,false,0),f=capture({...state,enemies:ids.map((kind,i)=>({kind,lane:i%4-1,z:.32,hp:100,max:100})),t:.2},.2,{world:['city','neon','abyss','alien'].indexOf(theme),maoshan:theme==='town'});
 assert.equal(f.summary.enemies,14);assert.equal(Object.keys(f.summary.enemyKinds).length,14);assert(f.summary.pose!==0);
 for(const id of ids){const hi=meshes['kind'+id+'-high'],lo=meshes['kind'+id+'-low'];assert(hi.triangles>lo.triangles);assert(f.groups['kind'+id+'-high']);assert.equal(unsupported({...state,enemies:[{kind}]}),'')}
 for(const key of Object.keys(f.groups))assert(meshes[key],key);
 assert(meshes[f.summary.heroKey]);
}
const idle=capture({...state,t:0},0,{}),walking=capture({...state,t:.2},.2,{});
assert.notEqual(idle.summary.heroKey,walking.summary.heroKey);
assert.deepEqual(assets('city',false,0)[idle.summary.heroKey].indices,assets('city',false,0)[walking.summary.heroKey].indices);
assert.notDeepEqual(assets('city',false,0)[idle.summary.heroKey].positions,assets('city',false,0)[walking.summary.heroKey].positions);
console.log('PASS VIII real gait variants, 14 kind-specific models and five worlds');
