import { BoxGeometry, OctahedronGeometry, Mesh, MeshStandardMaterial, Group } from 'three'
const palette=['#b9c6d4','#69baff','#bf8aff','#ffd36a','#ff729d']
const box=new BoxGeometry(1,1,1), crystal=new OctahedronGeometry(.5,0)
const metal=new MeshStandardMaterial({color:'#33495f',metalness:.55,roughness:.48})
const gold=new MeshStandardMaterial({color:'#e5b768',metalness:.55,roughness:.40})
const energy=palette.map(color=>new MeshStandardMaterial({color,emissive:color,emissiveIntensity:.40,metalness:.25,roughness:.35}))
const limits=[.42,.43,.48,.42,.57,.58,.65,.68,.66]
export function mountedWeaponScale(index,size){
 const staff={2:.48,6:.65,7:.68}[index]
 const preferred=staff?staff/Math.max(.001,size.z):([.10,.16,.44,.13,.14,.13,.44,.44,.30][index]??.23)
 return Math.min(preferred, (limits[index]??.58)/Math.max(.001,size.x,size.y,size.z))
}
export function heroWeaponYaw(turn,vehicle=false){
 // Original back-facing stance; only transient steering follows lateral velocity.
 return Math.PI-Math.max(-1,Math.min(1,turn))*.20
}
export function weaponVisualTier(quality,level){
 return {quality:Number.isInteger(quality)?Math.max(0,Math.min(4,quality)):0,rank:Math.min(3,Math.floor(Math.max(0,Number.isFinite(level)?level:0)/3))}
}
// Every quality adds a recognizable silhouette detail, not just tint. No new textures,
// animation loops, lights or gameplay RNG. Components stay within 12% of base extents.
export function createWeaponOrnament(index,size,center,quality,rank){
 const group=new Group(),q=quality,staff=[2,6,7].includes(index),bow=index===1
 const x=Math.max(.025,size.x),y=Math.max(.025,size.y),z=Math.max(.025,size.z)
 const add=(geometry,material,px,py,pz,sx,sy,sz,yaw=0)=>{
  const m=new Mesh(geometry,material);m.position.set(center.x+px,center.y+py,center.z+pz);m.scale.set(sx,sy,sz);m.rotation.y=yaw;group.add(m)
 }
 if(q>=1){
  // Reinforced housing / bow limb fittings / staff collar.
  for(const side of [-1,1])add(box,metal,side*x*.42,0,-z*.12,x*.17,y*.36,z*.30)
 }
 if(q>=2){
  // Visible paired energy rails along the sides or staff shaft.
  for(const side of [-1,1])add(box,energy[q],side*x*.47,y*.27,z*.04,x*.12,y*.14,z*(bow?.30:.56),staff?side*.08:0)
 }
 if(q>=3){
  // Gold armor fins and a faceted core, aligned to the weapon's existing silhouette.
  for(const side of [-1,1])add(box,gold,side*x*.45,-y*.20,z*.23,x*.16,y*.26,z*.28,side*.12)
  add(crystal,energy[q],0,y*.46,staff?z*.28:0,x*.37,y*.28,z*.22)
 }
 if(q>=4){
  // Twin mythic crystals: no enlarged whole weapon or particle spam.
  for(const side of [-1,1])add(crystal,energy[q],side*x*.44,y*.43,z*.31,x*.26,y*.30,z*.25)
 }
 for(let i=0;i<rank;i++)add(box,energy[q],0,y*.51,-z*.30+i*z*.13,x*.44,y*.045,z*.05)
 return group
}
