import assert from 'node:assert/strict';
import {capture,createAssets,unsupported,HERO_SCALE} from '../render-next/projection.mjs';
const state={world:0,role:0,weapon:3,quality:4,x:0,t:3,team:1,enemies:[],gates:[{used:true,z:.3,ids:[0,1,2,3]}],bullets:[{lane:0,z:.4}],hostile:[],loot:[],defeated:[]};
const snapshot=JSON.stringify(state),frame=capture(state,3,{});assert.equal(JSON.stringify(state),snapshot);assert.equal(frame.summary.heroScale,HERO_SCALE);assert.equal(frame.summary.gates,0);assert.equal(frame.groups.friendly,undefined);assert.equal(frame.groups['dual-high'].length,32);
const assets=createAssets(),a=assets('city',false,0),b=assets('city',false,4);assert.deepEqual(a['dual-high'].positions,b['dual-high'].positions);assert.notDeepEqual(a['dual-high'].colors,b['dual-high'].colors);assert.equal(assets('city',false,4),b);
assert.equal(unsupported(state),'');for(const key of ['funCostume','outfitTier','skin','heroRide'])assert(unsupported({...state,[key]:1}));assert(unsupported({...state,enemies:[{boss:true}]}));assert.equal(unsupported({...state,enemies:[{boss:true,dead:true}]}),'');
console.log('PASS VIII read-only projection, hero/weapon anchoring, quality accent and guarded legacy coverage');
