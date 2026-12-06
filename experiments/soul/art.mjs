import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const laneX=l=>(l-.5)*2.15, depth=z=>3-28*z, V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const M=(color,roughness=.78,metalness=.06)=>new T.MeshStandardMaterial({color,roughness,metalness});
const basic=color=>new T.MeshBasicMaterial({color});
const palette={ink:M(0x183b50),jade:M(0x278d86),gold:M(0xf6c86d,.42,.43),ivory:M(0xffe0a0),red:M(0xc44836),scarlet:M(0xef6c46),tile:M(0x226c79,.66),stone:M(0x8eb1a0),plaster:M(0xe6c591),skin:M(0xbda286),hair:M(0x202e3d),purple:M(0x66558c),corpse:M(0x9fca9a),dark:M(0x314253),amber:basic(0xffb95c),eye:basic(0xfdf6bc),white:basic(0xfff5c7),threat:basic(0xfb7056),cyan:basic(0xa3ffe7)};
const P=palette;
function mesh(group,geo,mat,x=0,y=0,z=0,sx=1,sy=1,sz=1){const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);group.add(m);return m}
const box=(g,m,x,y,z,w,h,d)=>mesh(g,new T.BoxGeometry(w,h,d),m,x,y,z);
const ball=(g,m,x,y,z,w,h,d,n=16)=>mesh(g,new T.SphereGeometry(1,n,10),m,x,y,z,w,h,d);
const lathe=(g,m,x,y,z,profile,zscale=1,n=32)=>mesh(g,new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),n),m,x,y,z,1,1,zscale);
function limb(g,m,a,b,r1,r2,n=12){a=V(...a);b=V(...b);const d=b.clone().sub(a),p=a.clone().add(b).multiplyScalar(.5),o=mesh(g,new T.CylinderGeometry(r2,r1,d.length(),n),m,p.x,p.y,p.z);o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return o}
function flatBatch(root){root.updateWorldMatrix(true,true);const inverse=root.matrixWorld.clone().invert(),mats=new Map(),source=new Set();root.traverse(o=>{if(!o.isMesh)return;source.add(o.geometry);let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(inverse.clone().multiply(o.matrixWorld));const arr=mats.get(o.material)??[];arr.push(g);mats.set(o.material,arr)});root.clear();for(const [mat,arr] of mats){const geo=mergeGeometries(arr,false);if(!geo)throw Error('geometry batch');for(const g of arr)g.dispose();root.add(new T.Mesh(geo,mat))}for(const g of source)g.dispose();return root}
function emblem(){const c=document.createElement('canvas');c.width=c.height=256;const p=c.getContext('2d');p.clearRect(0,0,256,256);p.translate(128,128);p.strokeStyle='#f7d483';p.fillStyle='#193849';p.lineWidth=6;p.beginPath();p.arc(0,0,108,0,Math.PI*2);p.fill();p.stroke();p.beginPath();p.arc(0,0,80,0,Math.PI*2);p.stroke();for(let i=0;i<8;i++){p.save();p.rotate(i*Math.PI/4);for(let j=0;j<3;j++){const y=-88+j*8;if((i>>j)&1){p.fillStyle='#f7d483';p.fillRect(-18,y,36,4)}else{p.fillStyle='#f7d483';p.fillRect(-18,y,15,4);p.fillRect(3,y,15,4)}}p.restore()}p.fillStyle='#f7d483';p.beginPath();p.arc(0,0,53,Math.PI/2,Math.PI*1.5);p.arc(0,-26.5,26.5,-Math.PI/2,Math.PI/2);p.arc(0,26.5,26.5,-Math.PI/2,Math.PI/2,true);p.fill();p.fillStyle='#193849';p.beginPath();p.arc(0,-26.5,6,0,Math.PI*2);p.fill();p.fillStyle='#f7d483';p.beginPath();p.arc(0,26.5,6,0,Math.PI*2);p.fill();const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
function robe(g,mat){return lathe(g,mat,0,.31,0,[[0,0],[.49,0],[.58,.11],[.52,.34],[.39,.75],[.35,1.02],[.48,1.28],[.43,1.47],[.26,1.62],[0,1.62]],.65)}
function heroModel(){const root=new T.Group(),torso=new T.Group();root.add(torso);
 robe(torso,P.ink);lathe(torso,P.gold,0,.32,0,[[.49,0],[.57,.06],[.58,.115],[.565,.14]],.65);lathe(torso,P.jade,0,.32,0,[[.565,.14],[.52,.29],[.51,.35]],.65);
 lathe(torso,P.red,0,1.35,0,[[.39,0],[.40,.13],[.38,.18]],.68);lathe(torso,P.gold,0,1.39,0,[[.40,0],[.40,.045]],.68);
 ball(torso,P.skin,0,2.04,0,.27,.33,.25);ball(torso,P.hair,0,2.10,.06,.278,.31,.26);
 // A dignified angular ritual crown instead of the rejected round chibi hat.
 lathe(torso,P.ink,0,2.27,0,[[0,0],[.39,0],[.39,.10],[.25,.17],[.23,.53],[.16,.59],[0,.59]],.78,16);
 lathe(torso,P.gold,0,2.27,0,[[.39,.02],[.40,.07],[.39,.11]],.78,16);
 box(torso,P.red,0,2.52,.193,.20,.27,.035);box(torso,P.gold,0,2.52,.216,.036,.20,.012);
 const seal=mesh(torso,new T.PlaneGeometry(.73,.73),new T.MeshStandardMaterial({map:emblem(),transparent:true,alphaTest:.07,roughness:.72,metalness:.16,side:T.DoubleSide}),0,1.47,.326);seal.rotation.x=-.08;
 const arms=[];for(const side of [-1,1]){const arm=new T.Group();arm.position.set(side*.40,1.72,0);torso.add(arm);limb(arm,P.ink,[0,0,0],[side*.15,-.40,-.06],.20,.25,20);limb(arm,P.jade,[side*.15,-.40,-.06],[side*.20,-.56,-.08],.25,.20,20);limb(arm,P.gold,[side*.19,-.52,-.08],[side*.20,-.57,-.08],.21,.20,20);ball(arm,P.skin,side*.20,-.65,-.08,.105,.13,.10);arms.push(arm)}
 // Peachwood sword held by the right hand; slim brass spine and jade tassel.
 const sword=new T.Group();sword.position.set(.20,-.65,-.08);sword.rotation.x=-.72;arms[1].add(sword);
 box(sword,P.red,0,.16,0,.10,.28,.12);box(sword,P.gold,0,.34,0,.37,.075,.13);
 const shape=new T.Shape();shape.moveTo(-.095,.38);shape.lineTo(.095,.38);shape.lineTo(.075,1.34);shape.lineTo(0,1.55);shape.lineTo(-.075,1.34);shape.closePath();mesh(sword,new T.ExtrudeGeometry(shape,{depth:.055,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.025,bevelThickness:.018}),P.gold,0,0,-.03);box(sword,P.ivory,0,.86,.057,.025,.85,.012);
 const feet=[];for(const side of [-1,1]){const foot=new T.Group();foot.position.set(side*.21,.22,0);root.add(foot);ball(foot,P.dark,0,-.075,-.07,.17,.14,.25);feet.push(foot)}
 // Bake only rigid same-material parts, retaining animated arm and torso pivots.
 for(const arm of arms)torso.remove(arm);flatBatch(torso);for(const arm of arms){flatBatch(arm);torso.add(arm)}
 return {root,torso,arms,feet};
}
function ghost(kind){const g=new T.Group(),boss=kind===2,heavy=kind===1,cloth=boss?P.red:heavy?P.purple:P.jade;
 const w=boss?1.05:heavy?.78:.62;
 lathe(g,cloth,0,.28,0,[[0,0],[w*.54,0],[w*.67,.16],[w*.53,.63],[w*.44,.90],[w*.65,1.17],[w*.5,1.38],[0,1.38]],.72,16);
 lathe(g,P.gold,0,.91,0,[[w*.48,0],[w*.49,.12],[w*.48,.16]],.76,16);
 ball(g,P.corpse,0,1.88,0,.28,.34,.26,12);ball(g,P.hair,0,2.04,-.06,.29,.23,.25,12);
 lathe(g,boss?P.gold:P.ink,0,2.11,0,[[0,0],[.37,0],[.38,.09],[.29,.16],[.24,.36],[0,.39]],.77,12);
 box(g,P.gold,0,1.92,.267,.15,.32,.021);box(g,P.red,0,1.94,.281,.04,.18,.014);
 for(const side of [-1,1]){ball(g,P.eye,side*.135,1.91,.235,.052,.046,.035,8);ball(g,P.dark,side*.18,.15,.05,.14,.16,.23,8);limb(g,cloth,[side*w*.47,1.51,0],[side*w*.55,1.47,.65],.17,.19);limb(g,P.gold,[side*w*.55,1.47,.60],[side*w*.55,1.47,.70],.195,.17);ball(g,P.corpse,side*w*.55,1.47,.79,.12,.11,.16,10);
 if(heavy||boss){ball(g,boss?P.gold:P.dark,side*w*.58,1.55,0,.31,.23,.32,12);if(boss)limb(g,P.ivory,[side*.25,2.36,0],[side*.55,2.85,-.08],.12,.012)}
 }
 if(boss){lathe(g,P.gold,0,.25,0,[[w*.54,0],[w*.68,.15],[w*.65,.2]],.72,16);box(g,P.ink,0,1.23,.40,.55,.68,.18);box(g,P.gold,0,1.23,.51,.12,.52,.035)}
 return flatBatch(g);
}
function roadTexture(){const c=document.createElement('canvas');c.width=512;c.height=512;const x=c.getContext('2d');x.fillStyle='#517d7e';x.fillRect(0,0,512,512);for(let j=0;j<8;j++)for(let i=-1;i<5;i++){const px=i*128+(j%2)*64,py=j*64;const k=(i*17+j*31+1024)%7;x.fillStyle=['#709a94','#638c89','#7ba29a','#6b938f','#688d87','#77988d','#73978f'][k];x.fillRect(px+2,py+2,124,60);x.fillStyle='#b0c4a64d';x.fillRect(px+3,py+3,122,2)}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(2,12);return t}
function roof(g,x,y,z,w,d,h){
 // Curved eaves and a strong ridge; original silhouette, double-sided tile.
 const pts=[],idx=[];for(let side of [-1,1]){const off=pts.length/3;for(let j=0;j<=8;j++)for(let i=0;i<=8;i++){const u=i/8*2-1,v=j/8;pts.push(x+u*w*.5,y+h*(1-v)**2+.22*Math.abs(u)**4*v,z+side*v*d*.5)}for(let j=0;j<8;j++)for(let i=0;i<8;i++){const k=off+j*9+i;idx.push(k,k+1,k+10,k,k+10,k+9)}}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setIndex(idx);geo.computeVertexNormals();geo.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pts.length/3*2),2));const mat=P.tile;mat.side=T.DoubleSide;mesh(g,geo,mat);limb(g,P.gold,[x-w*.51,y+h+.03,z],[x+w*.51,y+h+.03,z],.075,.075,8);for(const side of [-1,1])limb(g,P.ink,[x-w*.5,y+.22,z+side*d*.5],[x+w*.5,y+.22,z+side*d*.5],.07,.07,8);
}
function scenery(scene){const g=new T.Group();const stone=new T.MeshStandardMaterial({map:roadTexture(),roughness:.95});
 const road=mesh(g,new T.PlaneGeometry(8.6,62),stone,0,0,-22);road.rotation.x=-Math.PI/2;
 box(g,P.stone,0,-.25,-22,70,.45,70);for(const side of [-1,1]){box(g,P.ink,side*4.45,.05,-22,.32,.26,62);box(g,P.gold,side*4.25,.03,-22,.075,.045,62);for(let i=0;i<6;i++){const x=side*(7.1+(i%2)*1.2),z=-4-i*8;box(g,P.plaster,x,1.28,z,4.8,2.55,5.7);box(g,P.red,x,1.36,z+2.89,3.1,2.2,.12);for(const a of [-1,1])box(g,P.ink,x+a*1.53,1.4,z+2.99,.13,2.6,.13);roof(g,x,2.68,z,5.8,6.7,1.1);
 const pole=side*5.35;limb(g,P.red,[pole,0,z+2.2],[pole,3.1,z+2.2],.13,.13);limb(g,P.gold,[pole,3.1,z+2.2],[pole-side*.72,3.1,z+2.2],.055,.055);lathe(g,P.scarlet,pole-side*.72,2.35,z+2.2,[[0,0],[.18,.05],[.32,.18],[.33,.48],[.20,.66],[0,.70]],1,16);lathe(g,P.gold,pole-side*.72,2.29,z+2.2,[[.20,0],[.20,.10]],1,12);ball(g,P.amber,pole-side*.72,2.32,z+2.2,.13,.07,.13,10)}}
 for(const x of [-2.15,0,2.15]){for(let i=0;i<14;i++)box(g,P.ivory,x,.013,-49+i*4.1,.05,.025,2.0)}
 // Shrine arch at the end, not a fake gameplay gate.
 for(const x of [-4.8,4.8]){box(g,P.red,x,3.1,-40,.62,6.2,.62);box(g,P.gold,x,.32,-40,.96,.64,.96)}box(g,P.red,0,5.6,-40,10.2,.58,.62);roof(g,0,6.05,-40,11.1,2.9,1.3);box(g,P.ink,0,4.8,-39.63,2.9,.85,.17);box(g,P.gold,0,5.24,-39.52,3.1,.075,.10);
 // Sculpted distant karst silhouette; color bands from fog and lighting.
 const mountains=[M(0x4a8d91),M(0x6da9a4),M(0xb7c7a8)];for(let i=0;i<14;i++){const x=(i-6.5)*6.8,z=-52-(i%3)*8,hh=7+(i*13%9);lathe(g,mountains[i%3],x,-.1,z,[[0,0],[4.4,0],[3.6,hh*.28],[2.7,hh*.65],[1.4,hh*.87],[.5,hh],[0,hh+.25]],.8,7)}
 flatBatch(g);scene.add(g);return g;
}
function shadowTexture(){const c=document.createElement('canvas');c.width=c.height=64;const p=c.getContext('2d'),r=p.createRadialGradient(32,32,5,32,32,31);r.addColorStop(0,'rgba(15,32,39,.58)');r.addColorStop(1,'rgba(15,32,39,0)');p.fillStyle=r;p.fillRect(0,0,64,64);return new T.CanvasTexture(c)}
export function createView(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance'});if(!renderer.capabilities.isWebGL2&&!(renderer.getContext() instanceof WebGL2RenderingContext))throw Error('需要 WebGL2');
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.28;
 const scene=new T.Scene();scene.background=new T.Color(0x97c9c6);scene.fog=new T.Fog(0xa9cfc4,30,81);
 const camera=new T.PerspectiveCamera(48,1,.2,140);const hemi=new T.HemisphereLight(0xeaf7df,0x66868b,2.15);scene.add(hemi);const sun=new T.DirectionalLight(0xffd9a0,2.9);sun.position.set(-7,11,6);scene.add(sun);const rim=new T.DirectionalLight(0xc8fff3,1.0);rim.position.set(5,5,-7);scene.add(rim);
 scenery(scene);const hero=heroModel();scene.add(hero.root);let heroTriangles=0;hero.root.traverse(o=>{if(o.isMesh)heroTriangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3});
 const dummy=new T.Object3D(),batches=[];
 for(let kind=0;kind<3;kind++){const src=ghost(kind),parts=[];for(const m of src.children){const batch=new T.InstancedMesh(m.geometry,m.material,96);batch.instanceMatrix.setUsage(T.DynamicDrawUsage);batch.frustumCulled=false;batch.count=0;scene.add(batch);parts.push(batch)}batches.push(parts)}
 const shade=new T.MeshBasicMaterial({map:shadowTexture(),transparent:true,depthWrite:false});const shadow=new T.InstancedMesh(new T.PlaneGeometry(2,2),shade,100);shadow.frustumCulled=false;scene.add(shadow);
 const healthBack=new T.InstancedMesh(new T.BoxGeometry(1,.065,.04),basic(0x263d41),96),healthFill=new T.InstancedMesh(new T.BoxGeometry(1,.061,.05),P.threat,96);for(const m of [healthBack,healthFill]){m.frustumCulled=false;scene.add(m)}
 const warning=new T.InstancedMesh(new T.RingGeometry(.65,.78,32),new T.MeshBasicMaterial({color:0xfa7d50,transparent:true,opacity:.83,side:T.DoubleSide,depthWrite:false}),16);warning.frustumCulled=false;scene.add(warning);
 const ring=mesh(scene,new T.TorusGeometry(1.12,.045,8,48),P.gold,0,.065,3);ring.rotation.x=Math.PI/2;
 const castRing=mesh(scene,new T.TorusGeometry(1.5,.055,8,48),P.white,0,.08,3);castRing.rotation.x=Math.PI/2;castRing.visible=false;
 const glow=mesh(scene,new T.TorusGeometry(1.35,.035,6,48),P.cyan,0,.085,3);glow.rotation.x=Math.PI/2;
 const bolt=new T.InstancedMesh(new T.CylinderGeometry(.036,.065,1,6),P.white,320),boltGold=new T.InstancedMesh(new T.CylinderGeometry(.13,.17,1,6),P.amber,320),shotMesh=new T.InstancedMesh(new T.CylinderGeometry(.045,.09,1,6),P.cyan,32);for(const m of [bolt,boltGold,shotMesh]){m.count=0;m.frustumCulled=false;scene.add(m)}
 const sparks=new T.InstancedMesh(new T.OctahedronGeometry(.11),P.amber,320);sparks.count=0;sparks.frustumCulled=false;scene.add(sparks);
 let shots=[],hits=[],strikes=[],W=0,H=0,lastScale=0;const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function size(){const w=canvas.clientWidth,h=canvas.clientHeight,scale=Math.min(devicePixelRatio||1,1.5,Math.sqrt(950000/Math.max(1,w*h)));if(w===W&&h===H&&scale===lastScale)return;W=w;H=h;lastScale=scale;renderer.setPixelRatio(scale);renderer.setSize(w,h,false);camera.aspect=w/Math.max(1,h);const extra=Math.max(0,1/camera.aspect-.72);camera.position.set(0,8.3+extra*2.0,13.5+extra*6.1);camera.lookAt(0,1.05,-7.5);camera.updateProjectionMatrix();camera.updateMatrixWorld(true)}
 function matrix(x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0){dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(rx,ry,rz);dummy.updateMatrix();return dummy.matrix}
 function segment(m,i,a,b){const d=b.clone().sub(a);dummy.position.copy(a).add(b).multiplyScalar(.5);dummy.scale.set(1,d.length(),1);dummy.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix)}
 function reset(){shots=[];hits=[];strikes=[]}
 function event(e){if(e.type==='shot'){shots.push(e);if(shots.length>16)shots.shift()}if(e.type==='hit'||e.type==='kill'){hits.push(e);if(hits.length>60)hits.shift();if(e.thunder&&e.type==='hit'){strikes.push(e);if(strikes.length>40)strikes.shift()}}}
 function render(s,ambient=0){size();const t=s?.t??ambient,x=s?.x??0;hero.root.position.set(laneX(x),0,3);
 const age=s?t-s.castAt:100,casting=age>=0&&age<.62;
 hero.torso.position.y=.025*Math.sin(t*10);hero.torso.rotation.z=casting?-.045:.025*Math.sin(t*7);
 hero.arms[0].rotation.x=casting?-1.8:-.25+.11*Math.sin(t*9);hero.arms[1].rotation.x=casting?-1.9:-.66-.12*Math.sin(t*13);hero.feet.forEach((f,i)=>f.position.z=.08*Math.sin(t*10+i*Math.PI));
 ring.position.x=glow.position.x=castRing.position.x=laneX(x);ring.scale.setScalar(1);glow.scale.setScalar(1+.08*Math.sin(t*3));castRing.visible=casting;castRing.scale.setScalar(1+age*1.7);
 let n=0;shadow.setMatrixAt(n++,matrix(laneX(x),.02,3,1.25,1.25,1,-Math.PI/2));
 const counts=[0,0,0];let bars=0,warnings=0;for(const e of s?.enemies??[]){const k=e.kind,sc=k===2?1.75:k===1?1.13:.82,ex=laneX(e.lane),ez=depth(e.z),bob=reduced?0:Math.abs(Math.sin(t*(k===0?8:5)+e.id))*.11;
 const mm=matrix(ex,bob,ez,sc,sc,sc,0,0,reduced?0:Math.sin(t*5+e.id)*.045);for(const part of batches[k])part.setMatrixAt(counts[k],mm);counts[k]++;
 shadow.setMatrixAt(n++,matrix(ex,.02,ez,sc,sc,1,-Math.PI/2));
 if(e.hp<e.max||k===2||e.z<.20){const width=k===2?1.9:.8;healthBack.setMatrixAt(bars,matrix(ex,sc*2.9+.12,ez,width,1,1));const f=Math.max(0,e.hp/e.max);healthFill.setMatrixAt(bars++,matrix(ex-width*(1-f)*.5,sc*2.9+.12,ez+.028,width*f,1,1))}
 if(e.z<.20&&warnings<16)warning.setMatrixAt(warnings++,matrix(ex,.035,ez,sc,sc,1,-Math.PI/2))}
 for(let k=0;k<3;k++)for(const part of batches[k]){part.count=counts[k];part.instanceMatrix.needsUpdate=true}
 for(const [m,count] of [[shadow,n],[healthBack,bars],[healthFill,bars],[warning,warnings]]){m.count=count;m.instanceMatrix.needsUpdate=true}
 shots=shots.filter(e=>t-e.t<.14);hits=hits.filter(e=>t-e.t<.43);strikes=strikes.filter(e=>t-e.t<.62);
 let si=0,bi=0,pi=0;for(const e of shots){const p=(t-e.t)/.14,z=3-28*e.z*p;segment(shotMesh,si++,V(laneX(e.lane),1.55,z+.8),V(laneX(e.lane),1.4,z-.8))}
 for(const e of strikes){const z=depth(e.z),xx=laneX(e.lane),age=t-e.t;if(age>.28)continue;let a=V(xx,.18,z);for(let j=1;j<=7&&bi<320;j++){const b=V(xx+(j===7?0:Math.sin(e.id*7+j*11)*.48),j*1.25,z+Math.cos(e.id+j*6)*.25);segment(bolt,bi,a,b);segment(boltGold,bi++,a,b);a=b}}
 for(const e of hits){const age=t-e.t;for(let j=0;j<(e.type==='kill'?6:2)&&pi<320;j++){const q=e.id*4+j*2.4;const p=1+age*3;sparks.setMatrixAt(pi++,matrix(laneX(e.lane)+Math.cos(q)*age*2,1.3+Math.sin(age*5)*p,depth(e.z)+Math.sin(q)*age*2,1-age*1.8,1-age*1.8,1-age*1.8,age*4,q,age*8))}}
 for(const [m,count] of [[shotMesh,si],[bolt,bi],[boltGold,bi],[sparks,pi]]){m.count=count;m.instanceMatrix.needsUpdate=true}
 renderer.render(scene,camera);return {calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,buffer:[canvas.width,canvas.height],visibleEnemies:counts.reduce((a,b)=>a+b,0),heroTriangles,renderer:T.REVISION}
 }
 function laneAt(px){size();let best=0,d=Infinity;for(const l of [-1,0,1,2]){const q=V(laneX(l),0,3).project(camera),x=(q.x+1)*W/2;if(Math.abs(px-x)<d){best=l;d=Math.abs(px-x)}}return best}
 function laneScreen(l){size();const q=V(laneX(l),0,3).project(camera);return {x:(q.x+1)*W/2,y:(1-q.y)*H/2}}
 return {render,event,reset,laneAt,laneScreen,stats:()=>({geometry:renderer.info.memory.geometries,textures:renderer.info.memory.textures}),dispose(){scene.traverse(o=>{if(o.isMesh)o.geometry.dispose()});const materials=new Set();scene.traverse(o=>{if(o.material)materials.add(o.material)});for(const m of materials){m.map?.dispose();m.dispose()}renderer.dispose();renderer.forceContextLoss()}}
}
