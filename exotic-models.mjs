// Original procedural low-poly creatures. Each species owns one merged vertex-colour mesh.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
export const exoticKeys=['ExoticCourier','ExoticSpider','ExoticBull','ExoticSpore']
export const bossKeys=['BossKeyboard','BossChicken','BossCat','BossOffice','BossBall','BossAI','BossSentinel','BossWorld']
export function createExoticAsset(key){
 const i=[...exoticKeys,...bossKeys].indexOf(key);if(i<0)return null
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
 }else if(i===3){
  ball('#00d7a3',0,.96,0,.53,.48,.52);ball('#148678',0,.68,0,.36,.25,.36)
  for(let j=0;j<5;j++){const a=j*Math.PI*2/5;const x=Math.cos(a)*.36,z=Math.sin(a)*.36;ball('#d3ff63',x,1.24,z,.12,.15,.12);rod('#0ca693',[x,.69,z],[x*.8,.28,z*.8],.075,.05);ball('#55edbd',x*.8,.25,z*.8,.07,.1,.07)}
  for(const a of [-1,1])eye('#eaffbd',a*.17,.94,.48);ball('#244c51',0,.78,.49,.12,.05,.045)
 }else{
  // Eight original boss silhouettes, authored at ground level and normalized once.
  const palette=[['#344e72','#66d9ef'],['#fff0bd','#ffb72e'],['#f48b36','#ffe4a7'],['#55436d','#bd91ff'],['#b44437','#ff944f'],['#205e60','#75f5c4'],['#54418f','#d4a2ff'],['#284064','#8ae8ff']][i-4], [base,accent]=palette;
  const dark='#243044';
  const feet=()=>{for(const sign of [-1,1]){box(dark,sign*.28,.18,.08,.42,.35,.57);box(base,sign*.28,.55,0,.43,.49,.40)}};
  const arms=()=>{for(const sign of [-1,1]){ball(base,sign*.58,1.02,0,.28,.34,.30);ball(dark,sign*.76,.72,.10,.23,.24,.26)}};
  const visor=(y,z)=>{box(dark,0,y,z,.70,.25,.13);for(const sign of [-1,1])box(accent,sign*.16,y,z+.075,.19,.07,.045)};
  if(i===4){
   feet();box(base,0,1,0,.91,.73,.58);arms();box(base,0,1.60,.03,1.02,.60,.60);visor(1.64,.36);
   box(dark,0,1.02,.40,1.12,.43,.15);for(let row=0;row<3;row++)for(let col=0;col<6;col++)box((col+row)%4===0?accent:'#91b1cf',-.43+col*.17,.91+row*.13,.49,.12,.08,.035);
   gem(accent,0,2.03,.03,.19,.21,.18)
  }else if(i===5){
   ball(base,0,.81,0,.62,.69,.59);ball(base,0,1.42,.18,.46,.44,.42);for(const sign of [-1,1]){ball(accent,sign*.53,.90,0,.26,.42,.33);box('#d96b27',sign*.24,.10,.18,.30,.19,.47);eye(dark,sign*.19,1.49,.54)}
   gem('#ff9930',0,1.32,.65,.21,.13,.27);for(let j=0;j<3;j++)ball('#f14558',0,1.85+j*.045,-.14+j*.15,.15,.23,.12);for(let j=0;j<3;j++)gem(accent,(j-1)*.22,.95,-.57,.17,.48,.24)
  }else if(i===6){
   ball(base,0,.73,0,.57,.62,.48);ball(base,0,1.43,.11,.58,.48,.48);
   for(const sign of [-1,1]){gem(base,sign*.37,1.89,0,.24,.38,.22);gem('#ffd19a',sign*.37,1.91,.10,.10,.18,.10);ball(accent,sign*.29,.16,.16,.30,.18,.37);eye('#91ee96',sign*.21,1.48,.55);ball(accent,sign*.17,1.24,.53,.23,.16,.13);rod(dark,[sign*.37,1.24,.58],[sign*.64,1.31,.58],.025)}
   rod(base,[.36,.62,-.39],[.77,.88,-.56],.12);rod(base,[.77,.88,-.56],[.75,1.38,-.49],.12,.09)
  }else if(i===7){
   feet();box(base,0,.99,0,.88,.76,.55);arms();box('#d4c4e0',0,1.07,.33,.36,.53,.08);gem(accent,0,1.07,.42,.11,.30,.065);ball('#e5c5a9',0,1.66,.05,.38,.40,.34);visor(1.67,.36);
   for(const sign of [-1,1]){gem(accent,sign*.29,2.03,0,.13,.30,.15);box(dark,sign*.76,.77,.18,.45,.46,.25);box(accent,sign*.76,.77,.33,.31,.31,.04)}
  }else if(i===8){
   feet();ball(base,0,1.02,0,.53,.56,.42);arms();ball('#e3ad83',0,1.67,.10,.34,.36,.31);box(accent,0,1.79,.14,.71,.13,.61);visor(1.67,.40);
   ball('#ff9140',.74,.88,.35,.38,.38,.38);for(const y of [-.10,.10])rod('#513342',[.46,.88+y,.53],[1.02,.88+y,.53],.025);rod('#513342',[.74,.51,.53],[.74,1.25,.53],.025);box('#ffdf94',0,1.08,.42,.38,.18,.07)
  }else if(i===9){
   box(base,0,.24,0,.65,.45,.65);gem(base,0,1.02,0,.57,.78,.50);gem(accent,0,1.02,.47,.28,.32,.19);box(dark,0,1.61,.02,.84,.44,.52);visor(1.61,.30);
   for(const sign of [-1,1]){rod(base,[sign*.30,1.25,0],[sign*.73,1.18,0],.13);gem(accent,sign*.78,1.19,0,.24,.45,.24);rod(accent,[sign*.25,1.76,0],[sign*.43,2.04,0],.065)}
  }else if(i===10){
   gem(base,0,.86,0,.51,.84,.45);gem(accent,0,1.11,.40,.24,.39,.16);gem(base,0,1.68,.02,.42,.47,.37);visor(1.68,.36);
   for(const sign of [-1,1]){gem(base,sign*.57,1.18,0,.24,.58,.31);gem(accent,sign*.72,1.34,.10,.12,.61,.16);rod(accent,[sign*.18,1.92,0],[sign*.45,2.20,0],.055)}
  }else{
   feet();box(base,0,1.05,0,1.15,.85,.70);box(dark,0,1.72,0,.79,.49,.57);visor(1.72,.32);
   for(const sign of [-1,1]){box(base,sign*.72,1.25,0,.45,.57,.67);box(accent,sign*.72,1.62,0,.28,.20,.42);box(dark,sign*.85,.73,.19,.37,.58,.52);rod(accent,[sign*.42,1.75,-.18],[sign*.52,2.22,-.18],.08,.04)}
   gem(accent,0,1.10,.43,.31,.36,.16);box('#6f94b8',0,.58,.32,.62,.16,.09)
  }
 }
 const geometry=mergeGeometries(parts,false);for(const g of parts)g.dispose();geometry.computeBoundingBox()
 const b=geometry.boundingBox,size=b.getSize(new T.Vector3()),center=b.getCenter(new T.Vector3());geometry.translate(-center.x,-b.min.y,-center.z);geometry.scale(1/size.y,1/size.y,1/size.y);geometry.computeBoundingSphere()
 const frame=new T.Group(),mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:.76,metalness:.02}));mesh.castShadow=mesh.receiveShadow=true;frame.add(mesh)
 return {frame,animations:[],footprint:Math.max(size.x,size.z)/size.y}
}
