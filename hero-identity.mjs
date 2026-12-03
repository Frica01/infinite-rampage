// Original normalized-height costume accents. Shared geometry/materials, no textures or per-frame allocations.
// Model faces local +Z; the rear equipment sits at negative Z. Attached to the existing animated pose.
import {BoxGeometry,CylinderGeometry,OctahedronGeometry,Group,Mesh,MeshStandardMaterial} from 'three'
const box=new BoxGeometry(1,1,1),disc=new CylinderGeometry(.5,.5,1,8),gem=new OctahedronGeometry(.5)
export const heroIdentityNames=['数据行者','黑金特工','御剑行者','星核重装']
const palettes=[['#163547','#38ecd1','#9cfff1'],['#252734','#f5bb50','#fff0b0'],['#56427d','#d8c3ff','#95f6e6'],['#244d79','#37bfff','#ffb44c']]
const materials=palettes.map(p=>p.map((color,i)=>new MeshStandardMaterial({color,roughness:i===0?.76:.48,metalness:i===0?.12:.22,emissive:color,emissiveIntensity:i===0?0:i===1?.16:.23})))
// [geometry, palette index, position, size, optional rotation Z, decorative flag].
const specs=[
 [['box',0,0,.49,-.19,.30,.29,.15],['box',1,0,.50,-.28,.23,.18,.036],['box',2,0,.52,-.304,.17,.034,.018],['disc',1,-.19,.83,-.025,.10,.10,.14,1.57],['disc',1,.19,.83,-.025,.10,.10,.14,1.57],['box',0,0,.91,-.02,.30,.045,.12,0,1],['box',2,-.07,.44,-.304,.035,.035,.018,0,1],['box',2,.07,.44,-.304,.035,.035,.018,0,1]],
 [['box',0,0,.52,-.17,.34,.29,.075],['box',1,-.125,.62,-.22,.045,.19,.036,-.22],['box',1,.125,.62,-.22,.045,.19,.036,.22],['gem',1,0,.55,-.24,.10,.12,.08],['box',0,-.15,.66,-.01,.16,.12,.20,-.14],['box',0,.15,.66,-.01,.16,.12,.20,.14],['box',2,0,.43,-.23,.16,.035,.035,0,1]],
 [['box',0,0,.49,-.18,.19,.36,.065],['box',1,-.13,.48,-.20,.14,.37,.05,-.32],['box',1,.13,.48,-.20,.14,.37,.05,.32],['box',2,0,.53,-.27,.075,.56,.07,-.38],['gem',2,0,.88,-.025,.13,.13,.12],['box',2,-.17,.34,-.20,.045,.23,.035,-.24,1],['box',2,.17,.34,-.20,.045,.23,.035,.24,1]],
 [['box',0,0,.49,-.19,.32,.28,.15],['gem',1,0,.50,-.30,.19,.19,.11],['box',1,-.23,.64,-.025,.19,.17,.23,-.16],['box',1,.23,.64,-.025,.19,.17,.23,.16],['box',2,-.17,.44,-.25,.09,.24,.075],['box',2,.17,.44,-.25,.09,.24,.075],['box',1,-.17,.30,-.25,.07,.06,.08,0,1],['box',1,.17,.30,-.25,.07,.06,.08,0,1]]
]
const stageMaterials=palettes.map(p=>[new MeshStandardMaterial({color:p[2],emissive:p[2],emissiveIntensity:.22,roughness:.42}),new MeshStandardMaterial({color:'#fff1ae',emissive:p[1],emissiveIntensity:.35,roughness:.38})]);
const geometries={box,disc,gem}
export function createHeroIdentity(role){
 const rows=specs[role];if(!rows)return null
 const group=new Group();group.name='hero-identity-'+role
 for(const [kind,c,x,y,z,sx,sy,sz,rz=0,detail=0] of rows){const m=new Mesh(geometries[kind],materials[role][c]);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.z=rz;m.userData.detail=Boolean(detail);m.castShadow=false;m.receiveShadow=false;group.add(m)}
 return group
}
// Stage changes reuse the same geometry and attachments; only material/visibility changes.
export function updateHeroIdentity(actor,role,quality='medium',tier=0){
 if(!actor.heroIdentity){actor.heroIdentity=createHeroIdentity(role);if(actor.heroIdentity)actor.pose.add(actor.heroIdentity)}
 const g=actor.heroIdentity;if(!g)return 0
 tier=tier===1||tier===2?tier:0;
 let count=0;for(const [i,m] of g.children.entries()){m.visible=quality!=='low'||!m.userData.detail;if(m.visible)count++;m.material=tier&&specs[role][i][1]!==0?stageMaterials[role][tier-1]:materials[role][specs[role][i][1]];m.scale.set(specs[role][i][5],specs[role][i][6],specs[role][i][7]);if(tier&&specs[role][i][1]!==0){m.scale.x*=1+tier*.10;m.scale.y*=1+tier*.08}}
 return count
}
