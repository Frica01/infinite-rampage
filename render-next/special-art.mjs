// Production preview presentation. Reuse existing authored procedural boss and costume art.
import * as T from 'three';
import {bossKeys,createExoticAsset} from '../exotic-models.mjs';
import {createThemeAsset} from '../theme-models.mjs';
import {fittedCostumeParts} from '../fun-costumes.mjs';
import {GRIP} from './hero-art.mjs';
const rgb=h=>new T.Color(h);
const empty=()=>({positions:[],normals:[],colors:[],indices:[]});
const finish=m=>({...m,vertices:m.positions.length/3,triangles:m.indices.length/3});
const p=new T.Vector3(),n=new T.Vector3(),c=new T.Color(),normal=new T.Matrix3(),light=new T.Vector3(-.45,.8,.55).normalize();
function appendGeo(m,g,matrix,color=null){
 const pos=g.attributes.position,ns=g.attributes.normal,col=g.attributes.color,offset=m.positions.length/3;
 normal.getNormalMatrix(matrix);
 for(let i=0;i<pos.count;i++){
  p.fromBufferAttribute(pos,i).applyMatrix4(matrix);
  if(ns)n.fromBufferAttribute(ns,i).applyMatrix3(normal).normalize();else n.set(0,1,0);
  if(color)c.copy(color);else if(col)c.setRGB(col.getX(i),col.getY(i),col.getZ(i));else c.setRGB(.5,.5,.5);
  c.convertLinearToSRGB();const shade=.72+.28*Math.max(0,n.dot(light));
  m.positions.push(p.x,p.y,p.z);m.normals.push(n.x,n.y,n.z);m.colors.push(c.r*shade,c.g*shade,c.b*shade,1);
 }
 if(g.index)for(let i=0;i<g.index.count;i++)m.indices.push(offset+g.index.getX(i));else for(let i=0;i<pos.count;i++)m.indices.push(offset+i);
}
function bake(asset){
 const m=empty(),geos=new Set(),mats=new Set();asset.frame.updateMatrixWorld(true);
 try{asset.frame.traverse(o=>{if(!o.isMesh)return;geos.add(o.geometry);for(const material of Array.isArray(o.material)?o.material:[o.material])mats.add(material);if(o.isSkinnedMesh||o.material.map)throw Error('unsupported nonprocedural asset');appendGeo(m,o.geometry,o.matrixWorld,o.geometry.attributes.color?null:o.material.color)});return finish(m)}
 finally{for(const g of geos)g.dispose();for(const mat of mats)mat.dispose()}
}
function part(m,shape,color,x,y,z,w,h,d){
 const g=shape==='round'?new T.SphereGeometry(.5,12,8):shape==='gem'?new T.OctahedronGeometry(.5):new T.BoxGeometry(1,1,1);
 const matrix=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion(),new T.Vector3(w,h,d));
 try{appendGeo(m,g,matrix,rgb(color))}finally{g.dispose()}
}
// The existing ChibiEnemy8 GLB is vertex-colored, untextured, single mesh.
 // Preserve its actual normalized bind-pose vertices; do not dispose shared classic assets.
 // No animation equivalence is claimed. Reject a changed material/asset contract.
export function bakeClassicMini(frame){
 if(!frame)return null;
 const m=empty();let count=0,valid=true;frame.updateMatrixWorld(true);
 frame.traverse(o=>{
  if(!o.isMesh)return;count++;
  const g=o.geometry,mat=o.material;
  if(!o.isSkinnedMesh||Array.isArray(mat)||mat?.map||!g.attributes.position||!g.attributes.normal||!g.attributes.color||g.attributes.position.count!==1260||g.index?.count!==7260){valid=false;return}
  appendGeo(m,g,o.matrixWorld);
 });
 return valid&&count===1&&m.positions.length===3780&&m.indices.length===7260?finish(m):null;
}
export function specialKey(e,maoshan=false){
 if(e.nest)return 'nest';
 if(e.bossArt&&bossKeys.includes(e.bossArt))return 'special-'+e.bossArt;
 if(e.worldBoss)return 'special-BossWorld';
 if(e.hiddenBoss)return 'special-BossSentinel';
 if(e.boss&&maoshan&&!e.fixed&&!e.giant)return 'special-maoshan';
 if(e.boss&&e.mini&&!e.fixed&&!e.giant&&!e.bossArt&&e.kind===8)return 'special-mini';
 if(e.boss||e.fixed||e.giant||e.kind===8)return null;
 return 'ordinary';
}
export function createSpecialAssets(){
 const out={};for(const key of bossKeys)out['special-'+key]=bake(createExoticAsset(key));
 out['special-maoshan']=bake(createThemeAsset('MaoshanEnemy8'));
 const nest=empty();part(nest,'box','#785147',0,.31,0,1.0,.62,.82);part(nest,'box','#ce9f53',0,.68,0,1.08,.18,.88);for(const x of [-.37,.37])part(nest,'box','#e8bd65',x,.34,.43,.10,.64,.045);part(nest,'gem','#ffe49a',0,.48,.48,.23,.23,.13);out.nest=finish(nest);
 return out;
}
// Reuse all six canonical fitted costume descriptions; scale normalized art to the preview rig.
export function costumeAsset(id,role){
 const m=empty(),rows=fittedCostumeParts(id,role);
 for(const [shape,color,x,y,z,w,h,d,slot,side] of rows){
  const scale=1.7,px=x*scale,py=y*scale,pz=z*scale;
  // The right-hand corridor is reserved. Side trim stays behind the torso.
  part(m,shape,color,px,py,side?Math.min(-.42,pz):pz,w*scale,h*scale,d*scale);
 }
 return finish(m);
}
const supportColors=['#65b9ee','#80d49b','#b69aff','#e8ac60','#90a77e','#e87898','#72ffad','#8abfff'];
export function supportAssets(shared){
 const out={};for(let type=0;type<8;type++){
  // Original themed supports preserve their class-specific geometry.
  out['town-support'+type]=bake(createThemeAsset('MaoshanSupport'+type));
  if(type===4||type===5)out['town-support'+type+'-evolved']=bake(createThemeAsset('MaoshanSupport'+(type+4)));
  const m=empty(),color=supportColors[type],dark='#273e50';
  if(type===4){part(m,'box',color,0,.32,0,1.0,.40,1.25);part(m,'box',dark,0,.62,0,.74,.32,.68);part(m,'box','#a6c5a3',0,.77,.48,.14,.14,.90);for(const q of [-1,1])part(m,'box',dark,q*.52,.19,0,.24,.36,1.23)}
  else if(type===5){part(m,'box',color,0,.86,0,.66,.64,.43);part(m,'round','#d3e3f0',0,1.30,.02,.46,.42,.40);for(const q of [-1,1]){part(m,'box',dark,q*.22,.31,0,.24,.62,.32);part(m,'round',color,q*.44,.97,0,.36,.41,.36);part(m,'box',dark,q*.44,.62,.08,.22,.38,.36)}}
  else{
   const body=shared[['data','agent','immortal','mech','data','mech','immortal','agent'][type]+'-low'],tint=rgb(color).convertLinearToSRGB();
   for(let i=0;i<body.positions.length;i++)m.positions.push(body.positions[i]*.62);
   m.normals.push(...body.normals);m.indices.push(...body.indices);
   for(let i=0;i<body.colors.length;i+=4)m.colors.push(body.colors[i]*.52+tint.r*.48,body.colors[i+1]*.52+tint.g*.48,body.colors[i+2]*.52+tint.b*.48,1);
   const [x,y,z]=GRIP.map(v=>v*.62);
   if(type===1){part(m,'box',dark,x,y,z+.13,.12,.09,.35);part(m,'box',color,x,y,z+.20,.40,.08,.08)}
   else if(type===2||type===6){part(m,'box',dark,x,y,z+.16,.075,.075,.50);part(m,'gem',color,x,y,z+.43,.18,.18,.21);if(type===6){part(m,'box','#e8fff3',0,.63,-.20,.23,.07,.045);part(m,'box','#e8fff3',0,.63,-.20,.07,.23,.045)}}
   else{part(m,'box',dark,x,y,z+.14,type===3?.18:.12,.11,type===3?.46:.28);if(type===7)part(m,'box',color,-.26,.56,.18,.26,.45,.11)}
  }
  out['support'+type]=finish(m);
  if(type===4||type===5){const evolved={positions:m.positions.slice(),normals:m.normals.slice(),colors:m.colors.slice(),indices:m.indices.slice()};for(const q of [-1,1])part(evolved,'box','#ffd36a',q*.41,.57,-.34,.19,.20,.45);out['support'+type+'-evolved']=finish(evolved)}
 }
 return out;
}
