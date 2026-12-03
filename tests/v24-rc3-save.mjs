import assert from 'node:assert/strict';
import {encodeBackup,parseBackup,validateProgress,replaceProgress,SAVE_KEY,RECOVERY_KEY,MAX_BACKUP_BYTES} from '../save-backup.mjs';
const old={coins:99,training:1,campaignUnlocked:0};
const next={coins:1234,kills:321,level:8,wins:3,training:4,campaignUnlocked:3,exploration:{secretFusion:true,sentinel:false,trial:true,untouched:false,elementalist:true,fusions:15,clears:7,eliteClears:0,intercepts:50},bestiary:[{seen:true,kills:20,first:'第1关 · 失控都市'}]};
assert.deepEqual(parseBackup(encodeBackup(next)),next);
assert.deepEqual(parseBackup(encodeBackup({})),{});
assert.deepEqual(parseBackup(encodeBackup(old)),old);
for (const p of [null,[],{coins:-1},{training:1.2},{campaignUnlocked:8},{coins:Infinity},{exploration:{fusions:16}},{exploration:{trial:'true'}},{bestiary:Array(19).fill({seen:false,kills:0,first:''})},{bestiary:[{seen:true,kills:-1,first:''}]},JSON.parse('{"__proto__":{"polluted":true}}')]) assert.throws(()=>validateProgress(p));
for (const raw of ['{','{}',JSON.stringify({...JSON.parse(encodeBackup(next)),schema:2}),' '.repeat(MAX_BACKUP_BYTES+1)]) assert.throws(()=>parseBackup(raw));
assert.equal({}.polluted,undefined);
console.log('PASS: save round-trip, legacy/empty save, malformed/future/oversized data and prototype keys rejected');
const values=new Map([[SAVE_KEY,JSON.stringify(old)]]);
let failKey=null;
const storage={getItem:k=>values.get(k)??null,setItem(k,v){if(k===failKey)throw Error('quota');values.set(k,v)},removeItem:k=>values.delete(k)};
replaceProgress(storage,next);
assert.deepEqual(JSON.parse(storage.getItem(SAVE_KEY)),next);
assert.deepEqual(JSON.parse(storage.getItem(RECOVERY_KEY)),old);
replaceProgress(storage,JSON.parse(storage.getItem(RECOVERY_KEY)));
assert.deepEqual(JSON.parse(storage.getItem(SAVE_KEY)),old);
assert.deepEqual(JSON.parse(storage.getItem(RECOVERY_KEY)),next);
for(const k of [RECOVERY_KEY,SAVE_KEY]){
  failKey=k;assert.throws(()=>replaceProgress(storage,next));
  assert.deepEqual(JSON.parse(storage.getItem(SAVE_KEY)),old);
  assert.deepEqual(JSON.parse(storage.getItem(RECOVERY_KEY)),next);
}
console.log('PASS: replace/restore swap previous save; failed storage writes preserve current progress');

const costumes={coins:7,funCostumes:{mask:33,equipped:6}};
assert.deepEqual(parseBackup(encodeBackup(costumes)),costumes);
for(const funCostumes of [{mask:64,equipped:0},{mask:0,equipped:2},{mask:1,equipped:7},{mask:1,equipped:1,other:1},{mask:1}])assert.throws(()=>validateProgress({funCostumes}));
console.log('PASS: optional costume save mask and owned-only equipment, old schema unchanged');
