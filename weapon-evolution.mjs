import { BoxGeometry, OctahedronGeometry, Mesh, MeshStandardMaterial, Group } from 'three'
const palette=['#b9c6d4','#69baff','#bf8aff','#ffd36a','#ff729d']
const box=new BoxGeometry(1,1,1), crystal=new OctahedronGeometry(.5,0)
const metal=new MeshStandardMaterial({color:'#33495f',metalness:.55,roughness:.48})
const gold=new MeshStandardMaterial({color:'#e5b768',metalness:.55,roughness:.40})
const energy=palette.map(color=>new MeshStandardMaterial({color,emissive:color,emissiveIntensity:.72,metalness:.25,roughness:.35}))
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
// animation loops, lights or gameplay RNG. Outer silhouettes are enlarged within bounded weapon-local extents; grip and muzzle stay fixed.
export function createWeaponOrnament(index,size,center,quality,rank){
 const group=new Group(),q=quality,staff=[2,6,7].includes(index),bow=index===1
 const x=Math.max(.025,size.x),y=Math.max(.025,size.y),z=Math.max(.025,size.z)
 const add=(geometry,material,px,py,pz,sx,sy,sz,yaw=0)=>{
  // Rotating a long, thin rail can violate the short-axis envelope on real GLBs.
  // Fit each component conservatively in the original 135% local envelope.
  const c=Math.abs(Math.cos(yaw)),s=Math.abs(Math.sin(yaw));
  const hx=(c*sx+s*sz)/2,hy=sy/2,hz=(s*sx+c*sz)/2;
  const fit=Math.min(1,.674*x/Math.max(.0001,hx),.674*y/Math.max(.0001,hy),.674*z/Math.max(.0001,hz));
  const clamp=(p,half,limit)=>Math.max(-limit+half,Math.min(limit-half,p));
  const m=new Mesh(geometry,material);m.position.set(center.x+clamp(px,hx*fit,.674*x),center.y+clamp(py,hy*fit,.674*y),center.z+clamp(pz,hz*fit,.674*z));m.scale.set(sx*fit,sy*fit,sz*fit);m.rotation.y=yaw;group.add(m)
 }
 // Each weapon keeps its authored silhouette and gets a distinct upgrade kit.
 const shape=[
  [.34,.30,.24,0], [.22,.40,.32,.22], [.28,.42,.28,.14],
  [.30,.26,.24,.07], [.45,.37,.32,.10], [.41,.26,.45,.04],
  [.30,.46,.30,.18], [.30,.41,.38,.24], [.42,.30,.48,.03]
 ][index]??[.34,.30,.24,0];
 const [bodyW,bodyH,railLength,sweep]=shape;
 if(q>=1){
  for(const side of [-1,1])add(box,metal,side*x*.48,y*.06,-z*.10,x*bodyW,y*bodyH,z*(staff?.31:.38),side*sweep);
 }
 if(q>=2){
  for(const side of [-1,1])add(box,energy[q],side*x*.53,y*.32,z*.08,x*.18,y*.23,z*(bow?.38:railLength+.20),side*sweep);
 }
 if(q>=3){
  for(const side of [-1,1])add(staff?crystal:box,gold,side*x*.47,-y*.18,z*.27,x*.24,y*.36,z*.38,side*sweep);
  add(crystal,energy[q],0,y*.50,staff?z*.25:0,x*.58,y*.45,z*.34);
 }
 if(q>=4){
  for(const side of [-1,1])add(crystal,energy[q],side*x*.46,y*.43,z*.29,x*.39,y*.44,z*.37,side*sweep);
 }
 for(let i=0;i<rank;i++)add(box,energy[q],0,y*.53,-z*.31+i*z*.19,x*.70,y*.11,z*.10);
 return group
}
