import * as T from 'three'
import {themeWeaponId} from './theme-runtime.mjs'
const cube=new T.BoxGeometry(1,1,1),bell=new T.CylinderGeometry(.28,.50,1,8),gem=new T.OctahedronGeometry(1)
const colors=['#FFE5A1','#A74936','#F5C04C','#986D43','#20343F','#8DDBFF','#B6A5E0','#81E1D2'].map(color=>new T.MeshStandardMaterial({color,roughness:.78,metalness:.05}))
const part=(g,geo,i,x,y,z,w,h,d)=>{const m=new T.Mesh(geo,colors[i]);m.position.set(x,y,z);m.scale.set(w,h,d);g.add(m);return m}
export function themeWeaponShell(index,size,center,normalizer){
 const g=new T.Group();g.name='maoshan-weapon-shell';g.scale.setScalar(1/Math.max(.001,normalizer));g.position.copy(center).multiplyScalar(1/Math.max(.001,normalizer));
 // Design around the source bounds in the existing local +Z muzzle direction, not a new projectile origin.
 const w=Math.max(.035,size.x),h=Math.max(.035,size.y),d=Math.max(.035,size.z);
 if(index===0){part(g,cube,0,0,0,0,w*.82,h*.18,d*.88);part(g,cube,1,0,h*.11,0,w*.13,h*.06,d*.62);for(const f of [-.22,.16])part(g,cube,1,0,h*.11,d*f,w*.61,h*.06,d*.055);part(g,cube,2,0,0,-d*.40,w,h*.26,d*.12);part(g,cube,3,0,-h*.16,-d*.20,w*.44,h*.38,d*.28)}
 else if(index===2){part(g,cube,3,0,0,-d*.10,w*.25,h*.28,d*.78);const cap=part(g,bell,2,0,0,d*.28,w*.86,h*.86,d*.26);cap.rotation.x=Math.PI/2;part(g,gem,0,0,0,d*.43,w*.24,h*.24,d*.09)}
 else if(index===1){part(g,cube,3,0,0,0,w*.16,h*.38,d*.85);for(const side of [-1,1]){const arm=part(g,cube,2,side*w*.25,0,d*.18,w*.48,h*.24,d*.18);arm.rotation.y=side*.38}part(g,cube,0,0,h*.12,d*.12,w*.09,h*.09,d*.70)}
 else if(index===3){part(g,gem,0,0,0,d*.06,w*.47,h*.33,d*.40);part(g,cube,2,0,0,-d*.32,w*.90,h*.28,d*.16);part(g,cube,3,0,-h*.15,-d*.22,w*.32,h*.32,d*.35)}
 else if(index===4||index===5){part(g,cube,3,0,0,-d*.12,w*.65,h*.55,d*.65);const n=index===4?3:5;for(let i=0;i<n;i++){const angle=i*Math.PI*2/n;part(g,cube,0,Math.cos(angle)*w*.27,Math.sin(angle)*h*.27,d*.12,w*.19,h*.22,d*.65)}part(g,bell,2,0,0,d*.35,w*.90,h*.75,d*.22).rotation.x=Math.PI/2}
 else if(index===6||index===7){part(g,cube,3,0,0,-d*.10,w*.24,h*.24,d*.77);part(g,gem,index===6?5:6,0,0,d*.34,w*.43,h*.43,d*.14);part(g,bell,2,0,0,d*.17,w*.72,h*.72,d*.18).rotation.x=Math.PI/2}
 else if(index===8){part(g,cube,4,0,0,0,w*.70,h*.72,d*.86);for(const side of [-1,1])part(g,cube,2,side*w*.38,0,0,w*.15,h*.80,d*.90);part(g,cube,7,0,h*.38,d*.05,w*.40,h*.12,d*.70);part(g,bell,2,0,0,d*.38,w*.90,h*.82,d*.18).rotation.x=Math.PI/2}
 else return null;
 return g;
}
export function applyThemeWeapon(actor,state){
 const id=actor.key.startsWith('MaoshanHero')||actor.key.startsWith('MaoshanSupport')?themeWeaponId(state,actor.weaponIndex):null;
 if(id===null||!actor.weaponBounds)return false;
 for(const root of [actor.weapon,actor.secondWeapon]){
  if(!root||root.getObjectByName('maoshan-weapon-shell'))continue;
  const b=actor.weaponBounds,shell=themeWeaponShell(id,b.size,b.center,b.normalizer);if(!shell)continue;
  // Every actor owns a cloned model hierarchy. Hide only its visual source meshes, never its sockets/quality ornament.
  const original=root.children.filter(n=>n.name!=='weapon-ornament');
  for(const n of original)n.visible=false;root.add(shell)
 }
 return Boolean(actor.weapon?.getObjectByName('maoshan-weapon-shell'));
}
