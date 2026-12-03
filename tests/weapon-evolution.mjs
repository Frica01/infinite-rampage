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
for(const vehicle of [false,true])for(const turn of [-1,0,1])assert(Math.abs(heroWeaponYaw(turn,vehicle)-(Math.PI-turn*.20))<1e-10)
assert.equal(weaponVisualTier(4,1000).rank,3);assert.equal(weaponVisualTier(2,2).rank,0);assert.equal(weaponVisualTier(2,6).rank,2)
console.log('PASS: '+cases+' bounded nine-weapon quality/level geometry combinations, original rear-facing yaw and capped upgrades')
const signatures=new Set();
for(let index=0;index<9;index++){
 const group=createWeaponOrnament(index,new Vector3(.8,1,2),new Vector3(),4,3);
 signatures.add(JSON.stringify(group.children.map(m=>[m.geometry.type,...m.scale.toArray(),m.rotation.y])));
}
assert.equal(signatures.size,9,'nine distinct upgrade kit shapes');

const {createHeroIdentity,updateHeroIdentity}=await import('../hero-identity.mjs');
const {Group}=await import('three');
for(let role=0;role<4;role++){const actor={pose:new Group()},high=updateHeroIdentity(actor,role,'high'),identity=actor.heroIdentity;assert(high>=7&&high<=8);const low=updateHeroIdentity(actor,role,'low');assert(low>=5&&low<high);assert.equal(actor.pose.children.length,1);assert.equal(actor.heroIdentity,identity);assert.equal(updateHeroIdentity(actor,role,'high'),high);const size=new Box3().setFromObject(identity).getSize(new Vector3());assert(size.x<=.70&&size.y<=1.0&&size.z<=.5);assert.equal(createHeroIdentity(role).children[0].geometry,identity.children[0].geometry)}
console.log('PASS: four shared-resource identity kits, bounded dimensions, retained low-quality silhouettes, no duplicated actor attachments');

for(let role=0;role<4;role++){const actor={pose:new Group()};updateHeroIdentity(actor,role,'high',0);const g=actor.heroIdentity,base=g.children[1].material;updateHeroIdentity(actor,role,'high',1);const advanced=g.children[1].material;assert.notEqual(base,advanced);updateHeroIdentity(actor,role,'low',2);assert.notEqual(g.children[1].material,advanced);assert.equal(actor.pose.children.length,1);updateHeroIdentity(actor,role,'high',0);assert.equal(g.children[1].material,base)}

const {updateFunCostume,fitCostumeClearance,fittedCostumeParts}=await import('../fun-costumes.mjs');
const {Mesh,BoxGeometry,MeshBasicMaterial}=await import('three');
for(let role=0;role<4;role++){
 const pose=new Group(),old=new Group(),held=new Group();pose.add(old,held);
 const actor={pose,costumeOriginals:[{node:old,kind:'costume',visible:true},{node:held,kind:'held',visible:true}]};
 for(let id=1;id<=6;id++){
  const count=updateFunCostume(actor,id,role,true);assert.equal(count,fittedCostumeParts(id,role).length);
  assert(!old.visible&&!held.visible);assert.equal(actor.funCostumeGroups.length,2);
  const groups=actor.funCostumeGroups;assert.equal(updateFunCostume(actor,id,role,true),count);assert.equal(actor.funCostumeGroups,groups);
  const gun=new Mesh(new BoxGeometry(.22,.22,.22),new MeshBasicMaterial());gun.position.set(.18,.5,-.24);pose.add(gun);actor.weapon=gun;
  const fit=fitCostumeClearance(actor);assert.equal(fit.sideOverlap,0);assert.equal(fit.parts,count);pose.remove(gun);actor.weapon=null;gun.geometry.dispose();gun.material.dispose();
 }
 updateFunCostume(actor,0,role,true);assert(old.visible&&!held.visible);assert.equal(actor.funCostumeGroups.length,0);
 updateFunCostume(actor,0,role,false);assert(old.visible&&held.visible);
}
console.log('PASS: four heroes / six costumes, original layer isolation, reusable attachments, reversible visibility and bounded side clearance');
