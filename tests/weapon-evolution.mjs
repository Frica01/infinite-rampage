import assert from 'node:assert/strict'
import {Vector3,Box3} from 'three'
import {mountedWeaponScale,heroWeaponYaw,weaponVisualTier,createWeaponOrnament} from '../weapon-evolution.mjs'
let cases=0
for(let index=0;index<9;index++)for(const size of [new Vector3(.6,1,3),new Vector3(3,1,.4),new Vector3(.8,1,.8)]){
 const scale=mountedWeaponScale(index,size);assert(scale>0&&scale*Math.max(...size.toArray())<=.681)
 for(let q=0;q<5;q++)for(const rank of [0,1,2,3]){
  const group=createWeaponOrnament(index,size,new Vector3(0,.5,0),q,rank)
  assert.equal(group.children.length,[0,2,4,7,9][q]+rank)
  if(group.children.length){const bounds=new Box3().setFromObject(group),extent=bounds.getSize(new Vector3());assert(extent.x<=size.x*1.35&&extent.y<=size.y*1.35&&extent.z<=size.z*1.35)}
  cases++
 }
}
for(const turn of [-1,0,1])assert(Math.abs(heroWeaponYaw(turn)-Math.PI)*180/Math.PI>=20&&Math.abs(heroWeaponYaw(turn)-Math.PI)*180/Math.PI<=30)
assert.equal(weaponVisualTier(4,1000).rank,3);assert.equal(weaponVisualTier(2,2).rank,0);assert.equal(weaponVisualTier(2,6).rank,2)
console.log('PASS: '+cases+' bounded nine-weapon quality/level geometry combinations, 20–30 degree yaw and capped upgrades')
