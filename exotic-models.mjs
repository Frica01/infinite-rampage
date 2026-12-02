// Original procedural low-poly creatures. Each species owns one merged vertex-colour mesh.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
export const exoticKeys=['ExoticCourier','ExoticSpider','ExoticBull','ExoticSpore']
export function createExoticAsset(key){
 const i=exoticKeys.indexOf(key);if(i<0)return null
 const parts=[],color=new T.Color(),m=new T.Matrix4(),q=new T.Quaternion(),p=new T.Vector3(),s=new T.Vector3(),axis=new T.Vector3(0,1,0)
 const add=(g,c,x,y,z,sx=1,sy=1,sz=1,rotation=null)=>{
  const geo=g.index?g.toNonIndexed():g.clone();g.dispose();geo.deleteAttribute('uv');geo.clearGroups()
  m.compose(p.set(x,y,z),rotation??q.identity(),s.set(sx,sy,sz));geo.applyMatrix4(m)
  const count=geo.attributes.position.count,arr=new Float32Array(count*3);color.set(c)
  for(let j=0;j<count;j++){arr[j*3]=color.r;arr[j*3+1]=color.g;arr[j*3+2]=color.b}
  geo.setAttribute('color',new T.BufferAttribute(arr,3));parts.push(geo)
 }
 const ball=(c,x,y,z,sx,sy,sz)=>add(new T.SphereGeometry(1,10,6),c,x,y,z,sx,sy,sz)
 const box=(c,x,y,z,sx,sy,sz)=>add(new T.BoxGeometry(1,1,1),c,x,y,z,sx,sy,sz)
 const gem=(c,x,y,z,sx,sy,sz)=>add(new T.OctahedronGeometry(1),c,x,y,z,sx,sy,sz)
 const rod=(c,a,b,r1,r2=r1)=>{const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A),mid=A.clone().add(B).multiplyScalar(.5);add(new T.CylinderGeometry(r2,r1,d.length(),7),c,mid.x,mid.y,mid.z,1,1,1,new T.Quaternion().setFromUnitVectors(axis,d.normalize()))}
 const eye=(c,x,y,z)=>{ball('#253044',x,y,z,.12,.12,.06);ball(c,x,y+.015,z+.05,.065,.065,.035)}
 if(i===0){
  box('#ff9b21',0,.42,0,1.12,.53,.97);box('#ffca42',0,.65,-.14,.94,.48,.66);box('#fff0a8',0,.58,.52,.78,.23,.12)
  for(const a of [-1,1])for(const z of [-.35,.35]){add(new T.CylinderGeometry(.22,.22,.18,10),'#35435d',a*.58,.22,z,1,1,1,new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),Math.PI/2));ball('#a0d6e5',a*.68,.22,z,.045,.10,.10)}
  ball('#e8bf8b',0,1.03,.13,.32,.34,.29);ball('#ff9b21',0,1.24,.13,.37,.18,.31);box('#334659',0,1.07,.40,.49,.12,.08);for(const a of [-1,1])box('#ffe880',a*.4,.46,.52,.16,.11,.08)
 }else if(i===1){
  ball('#7943e9',0,.64,0,.49,.42,.55);ball('#43278a',0,.76,.39,.35,.27,.25);for(const a of [-1,1]){eye('#4affef',a*.14,.79,.60);for(let j=0;j<3;j++){const z=-.34+j*.34;rod('#7943e9',[a*.34,.66,z],[a*.69,.83,z+.06],.075);rod('#b797ff',[a*.69,.83,z+.06],[a*.80,.06,z+.17],.065,.04)}}
  gem('#6affe6',0,1.04,-.13,.20,.20,.23);box('#2c3966',0,.62,.64,.4,.10,.04)
 }else if(i===2){
  ball('#a43e36',0,.72,-.10,.56,.59,.65);ball('#df5331',0,1.16,.31,.43,.39,.40);ball('#753435',0,.99,.59,.29,.18,.22);gem('#ffb127',0,.83,.48,.21,.29,.16)
  for(const a of [-1,1]){rod('#ffb43b',[a*.30,1.31,.34],[a*.62,1.52,.35],.14,.08);rod('#ffdd7b',[a*.62,1.52,.35],[a*.67,1.75,.42],.08,.015);eye('#ffed5c',a*.16,1.22,.64);for(const z of [-.41,.36]){box('#773631',a*.34,.24,z,.28,.47,.28);box('#3c2d39',a*.34,.08,z+.04,.31,.15,.36)}}
  for(let j=0;j<3;j++)gem('#ff8c26',0,1.15-j*.13,-.32-j*.10,.12,.18,.15)
 }else{
  ball('#00d7a3',0,.96,0,.53,.48,.52);ball('#148678',0,.68,0,.36,.25,.36)
  for(let j=0;j<5;j++){const a=j*Math.PI*2/5;const x=Math.cos(a)*.36,z=Math.sin(a)*.36;ball('#d3ff63',x,1.24,z,.12,.15,.12);rod('#0ca693',[x,.69,z],[x*.8,.28,z*.8],.075,.05);ball('#55edbd',x*.8,.25,z*.8,.07,.1,.07)}
  for(const a of [-1,1])eye('#eaffbd',a*.17,.94,.48);ball('#244c51',0,.78,.49,.12,.05,.045)
 }
 const geometry=mergeGeometries(parts,false);for(const g of parts)g.dispose();geometry.computeBoundingBox()
 const b=geometry.boundingBox,size=b.getSize(new T.Vector3()),center=b.getCenter(new T.Vector3());geometry.translate(-center.x,-b.min.y,-center.z);geometry.scale(1/size.y,1/size.y,1/size.y);geometry.computeBoundingSphere()
 const frame=new T.Group(),mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:.76,metalness:.02}));mesh.castShadow=mesh.receiveShadow=true;frame.add(mesh)
 return {frame,animations:[],footprint:Math.max(size.x,size.z)/size.y}
}
