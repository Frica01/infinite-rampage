// Original lightweight actor models; one merged mesh per rigid animated body group.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {heroArt,enemyArt,SUPPORT_ART} from './theme-lab/spec.mjs'
import {themeModelKeys} from './theme-runtime.mjs'
export function createThemeAsset(key){
 if(!themeModelKeys.includes(key))return null;
 const support=key.startsWith('MaoshanSupport'),hero=key.startsWith('MaoshanHero')||support,raw=Number(key.match(/\d+$/)[0]),evolved=support&&raw>=8,id=evolved?raw-4:raw,a=support?SUPPORT_ART[id]:hero?heroArt(id):enemyArt(id),heavy=!hero&&[2,5,8,9,13].includes(id),flying=!hero&&[3,14].includes(id),vehicle=support&&[4,5].includes(id),unusual=!hero&&[4,11,12,14].includes(id);
 const ink='#20343F',paper='#FFE5A1',gold='#F5C04C',skin=hero?'#BE9577':a.skin,cloth=a.cloth,frame=new T.Group(),color=new T.Color(),material=new T.MeshStandardMaterial({vertexColors:true,roughness:.76,metalness:.04});
 const q=new T.Quaternion(),m=new T.Matrix4(),pos=new T.Vector3(),scale=new T.Vector3();
 const parts=[];const put=(geometry,c,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0)=>{
  const g=geometry.index?geometry.toNonIndexed():geometry.clone();geometry.dispose();g.deleteAttribute('uv');g.clearGroups();q.setFromEuler(new T.Euler(rx,ry,rz));m.compose(pos.set(x,y,z),q,scale.set(sx,sy,sz));g.applyMatrix4(m);const arr=new Float32Array(g.attributes.position.count*3);color.set(c);for(let i=0;i<arr.length;i+=3){arr[i]=color.r;arr[i+1]=color.g;arr[i+2]=color.b}g.setAttribute('color',new T.BufferAttribute(arr,3));parts.push(g);
 };
 const box=(c,x,y,z,w,h,d,rx=0,rz=0)=>put(new T.BoxGeometry(1,1,1),c,x,y,z,w,h,d,rx,0,rz);
 const ball=(c,x,y,z,w,h,d)=>put(new T.SphereGeometry(1,10,6),c,x,y,z,w,h,d);
 const taper=(c,x,y,z,top,bottom,h,sz=1)=>put(new T.CylinderGeometry(top,bottom,h,8),c,x,y,z,1,1,sz);
 const gem=(c,x,y,z,w,h,d)=>put(new T.OctahedronGeometry(1),c,x,y,z,w,h,d);
 function flush(group){const geo=mergeGeometries(parts.splice(0).map(g=>g),false);if(!geo)throw Error('theme geometry merge failed');geo.computeBoundingBox();geo.computeBoundingSphere();const object=new T.Mesh(geo,material);object.castShadow=object.receiveShadow=true;group.add(object);return geo;}
 // Dispose source geometries immediately after merge, never dispose shared model assets on per-actor release.
 function finish(group){const source=parts.slice();try{return flush(group)}finally{for(const g of source)g.dispose()}}
 const body=new T.Group();body.name='ThemeBody';frame.add(body);
 const shoulder=heavy?.44:!hero&&id===1?.24:.32;
 if(vehicle){if(id===4){box(cloth,0,.47,0,1.30,.55,1.56);box(a.trim,0,.85,-.14,.92,.24,.88);taper(a.accent,0,1.04,0,.18,.40,.28);box(a.trim,0,1.12,.49,.20,.24,.98);if(evolved)box(a.accent,0,.66,.02,1.34,.17,1.60)}else{box(cloth,0,.96,0,1.04,.78,.65);ball(a.trim,0,1.57,0,.36,.28,.29);gem(a.accent,0,1.14,-.37,.23,.30,.10);for(const side of [-1,1]){box(a.trim,side*.68,1.18,0,.48,.42,.57);gem(a.accent,side*.68,1.49,0,.24,.14,.24)}if(evolved)gem('#D4E6EC',0,1.92,0,.24,.16,.19)}}
 else if(unusual){if(id===4){ball(cloth,0,.91,0,.68,.67,.62);ball(a.skin,0,1.02,.52,.28,.32,.15);gem(ink,0,1.02,.65,.13,.17,.07)}else if(id===14){gem(cloth,0,.85,0,.57,.85,.45);ball(a.skin,0,1.24,.24,.43,.44,.30);gem(ink,0,1.29,.53,.12,.21,.06);for(const side of [-1,1])gem(cloth,side*.42,.65,-.08,.24,.40,.15)}else if(id===12){ball(cloth,0,.78,-.14,.66,.38,.65);ball(a.skin,0,1.06,.45,.41,.32,.31);box(paper,0,1.09,.74,.24,.18,.04);for(const side of [-1,1])for(let j=0;j<4;j++){box(cloth,side*.77,.68,.44-j*.32,.80,.14,.17,0,side*.35);box(a.skin,side*1.14,.37,.44-j*.32,.14,.55,.17,0,-side*.42)}}else{box(cloth,0,.65,0,.62,.58,1.15);box(a.skin,0,1.09,.44,.42,.79,.42,-.21);gem(cloth,0,1.53,.66,.30,.24,.32);box(a.skin,0,1.21,-.20,.44,.57,.34);box(paper,0,1.22,-.39,.15,.37,.04)}}
 else{
 taper(cloth,0,.88,0,shoulder,.42,.83,.68);taper(hero?a.trim:'#39485A',0,.67,0,.43,.45,.09,.70);
 ball(skin,0,1.46,.01,.29,.29,.25);taper(ink,0,1.70,0,.23,.37,.17,.80);box(hero?gold:a.skin,0,1.63,.01,hero?.63:.65,hero?.045:.085,hero?.49:.51);
 if(hero){
  box(a.trim,0,1.05,-.27,.40,.34,.07);
  if(support){taper(a.accent,0,1.75,0,id===1?.055:.20,id===1?.39:.34,id===2||id===6?.39:.28,.86);box(paper,0,1.06,-.33,.16,.36,.05);if(id===3||id===7)for(const side of [-1,1])gem(a.trim,side*.46,1.21,0,.25,.20,.30);if(id===6){box(a.accent,0,1.05,-.36,.39,.09,.04);box(a.accent,0,1.05,-.36,.09,.39,.04)}if(id===7)gem(a.accent,0,1.0,-.38,.29,.31,.08)}
  else if(id===0){put(new T.CylinderGeometry(.155,.155,.032,12),ink,0,1.08,-.32,1,1,1,Math.PI/2);gem(paper,0,1.08,-.36,.11,.13,.035);ball(gold,0,1.13,-.39,.035,.035,.018)}
  if(!support&&id===1){box(gold,0,1.05,-.32,.09,.51,.05,0,.60);box(paper,0,1.05,-.33,.09,.51,.05,0,-.60)}
  if(id===2){box('#9D7141',.03,1.03,-.34,.085,.92,.07,0,-.56);box(paper,.17,1.29,-.35,.20,.06,.08,0,-.56)}
  if(id===3){for(const s of [-1,1])gem(a.trim,s*.42,1.23,0,.22,.19,.29);gem(a.accent,0,1.06,-.34,.13,.21,.04)}
 }else{
  for(const s of [-1,1])box(ink,s*.10,1.49,.248,.09,.045,.028);
  box(paper,0,1.51,.28,.11,.27,.035);box('#A94E3B',0,1.52,.302,.035,.12,.016);
  if(heavy)for(const s of [-1,1])gem(id===2?'#D7D0C5':'#B3A5CA',s*.50,1.17,0,.26,.24,.34);
  if(id===2)box('#E0D8C7',0,1.10,.26,.43,.23,.08);
  if(id===6||id===10)gem(id===6?'#E4CEFA':'#DBF3C9',0,1.09,.28,.19,.26,.07);
  if(id===8){for(const s of [-1,0,1])gem('#7768AA',s*.19,1.88,0,.10,s===0?.22:.15,.11);box(gold,0,1.10,.26,.21,.26,.06)}
  if(flying)for(const s of [-1,1]){gem(cloth,s*.64,.99,-.08,.48,.40,.16);gem('#D4C9F2',s*.76,1.08,-.06,.27,.21,.17);}
  if(id===6||id===10){box('#8E6B4A',.57,.87,.10,.09,1.30,.09);if(id===6){gem('#A88DDA',.57,1.63,.10,.19,.25,.18);box(paper,.57,1.63,.29,.11,.17,.03)}else{put(new T.TorusGeometry(.17,.043,6,12),'#79C6A4',.57,1.66,.10);gem(paper,.57,1.66,.10,.06,.06,.06)}}
  if(id===1)taper(a.skin,0,1.88,0,.025,.30,.39,.82);
  if(id===5||id===13){for(const side of [-1,1]){gem(id===13?'#E7D5B5':cloth,side*(id===13?.55:.38),1.78,0,id===13?.34:.18,id===13?.38:.24,.13);if(id===5)gem('#D5C3D9',side*.36,1.26,.06,.28,.16,.30)}}
  if(id===7){gem('#F25A49',0,.94,.27,.15,.27,.08);box(ink,0,.95,.35,.035,.25,.018,0,.42)}
  if(id===9){put(new T.CylinderGeometry(.34,.34,.10,6),'#456B86',.48,.91,.38,1,1,1,Math.PI/2);gem('#8DDBFF',.48,.91,.45,.17,.22,.04)}
 }
 }
 finish(body);
 for(const [side,s] of [['L',-1],['R',1]]){
  const leg=new T.Group();leg.name='ThemeLeg'+side;leg.position.set(s*(vehicle?.48:unusual?.28:.19),.55,0);frame.add(leg);if(vehicle&&id===4){box(ink,0,-.30,0,.29,.48,1.55);box(a.trim,0,-.30,0,.33,.25,1.28)}else if(vehicle&&id===5){box(a.trim,0,-.16,0,.32,.51,.36);box(cloth,0,-.45,.13,.39,.23,.58)}else if(unusual&&id===11){for(const z of [-.39,.39])box(a.trim,0,-.25,z,.14,.56,.18)}else if(!unusual){box(ink,0,-.22,0,.24,.43,.25);box('#344757',0,-.47,.06,.26,.15,.35)}if(parts.length)finish(leg);
  const arm=new T.Group();arm.name='ThemeArm'+side;arm.position.set(s*(shoulder+.035),1.22,0);frame.add(arm);
  if(hero&&!vehicle){taper(cloth,0,-.19,0,.14,.20,.38,.90);ball(skin,0,-.43,.06,.11,.12,.11)}
  else if(!unusual&&!vehicle){box(cloth,0,-.08,.21,.23,.24,.48);ball(skin,0,-.08,.50,.12,.12,.15)}
  if(parts.length)finish(arm);if(hero){const hand=new T.Group();hand.name='Middle1'+side;hand.position.set(0,-.43,.06);arm.add(hand)}
 }
 frame.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(frame),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());const normalized=new T.Group();frame.position.set(-center.x,-bounds.min.y,-center.z);normalized.add(frame);normalized.scale.setScalar(1/size.y);
 // Hand anchors remain in normalized units for the existing weapon mount.
 if(hero)for(const side of ['L','R'])frame.getObjectByName('Middle1'+side).scale.setScalar(size.y);
 const track=(name,values)=>new T.NumberKeyframeTrack(name+'.rotation[x]',[0,.25,.5,.75,1],values);
 const moving=(name,amp)=>new T.AnimationClip(name,1,[track('ThemeLegL',[0,amp,0,-amp,0]),track('ThemeLegR',[0,-amp,0,amp,0]),track('ThemeArmL',[0,-amp*.45,0,amp*.45,0]),track('ThemeArmR',[0,amp*.45,0,-amp*.45,0])]);
 const idle=(name)=>new T.AnimationClip(name,1,[track('ThemeArmL',[0,.045,0,-.045,0]),track('ThemeArmR',[0,-.045,0,.045,0])]);
 const animations=[...['Idle','Flying_Idle','Idle_Gun'].map(idle),...['Walk','Run','Run_Gun','Walk_Gun','Strafe_Gun','Fast_Flying','Crawl'].map(n=>moving(n,flying?.12:vehicle?.10:.38)),idle('Attack'),idle('HitReact')];
 return {frame:normalized,animations,footprint:Math.max(size.x,size.z)/size.y}
}
