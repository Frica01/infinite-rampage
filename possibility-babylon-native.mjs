// One-map native Babylon scene. Read-only consumer of the original combat clock.
import babylonURL from 'babylonjs/babylon.js?url&no-inline';
import {battleFramingTargets,impactCameraOffset} from './cartoon-style.mjs';
import {blinkCameraLane} from './gpu-performance.mjs';
import {createSupportVisuals,supportTravel} from './support-visuals.mjs';
const rootURL=()=>new URL('./possibility-native-assets/',document.baseURI);
let loading;
function script(url){return new Promise((resolve,reject)=>{const node=document.createElement('script');const timer=setTimeout(()=>{node.remove();reject(Error('script timeout '+url))},20000);node.src=url;node.onload=()=>{clearTimeout(timer);resolve()};node.onerror=()=>{clearTimeout(timer);node.remove();reject(Error('script unavailable '+url))};document.head.append(node)})}
async function loadEngine(){
 if(!loading)loading=(async()=>{if(!globalThis.BABYLON)await script(babylonURL);const B=globalThis.BABYLON;if(B?.Engine.Version!=='8.0.0')throw Error('Babylon version mismatch');if(!B.SceneLoader.IsPluginForExtensionAvailable('.glb'))await script(new URL('babylonjs.loaders.min.js',rootURL()).href);if(!B.SceneLoader.IsPluginForExtensionAvailable('.glb'))throw Error('official GLB loader unavailable');return B})().catch(e=>{loading=null;throw e});
 return loading;
}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),finite=(v,d=0)=>Number.isFinite(v)?v:d;
const laneX=x=>(x-.5)*2.15,zOf=z=>-48*z;
export function nativeUnsupported(state,world,theme){
 if(!state)return '';
 if(state.mode!=='endless'||state.world!==0)return '样板仅支持失控都市·茅山伏魔无限模式';
 if(theme!=='maoshan')return '请在大厅选择茅山伏魔主题';
 if(state.heroRide||state.heroEpic||state.funCostume||state.skin||state.outfitTier)return '特殊战装、觉醒或载具使用原版';
 if(state.enemies.some(e=>!e.dead&&(e.fixed||e.nest||e.worldBoss||e.hiddenBoss||e.giant||e.bossArt||e.boss||!Number.isInteger(e.kind)||e.kind<0||e.kind>14)))return '特殊首领与巢穴尚未适配，回到原版战场';
 return '';
}
export async function prepareNative(canvas,bridge,onFallback){
 const begin=performance.now(),B=await loadEngine();
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:true,stencil:false,preserveDrawingBuffer:false});
 if(!gl)throw Error('WebGL2 unavailable');
 const dbg=gl.getExtension('WEBGL_debug_renderer_info'),gpu=dbg?gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL):null;
 let calls=0,triangles=0;
 for(const [key,n,instances] of [['drawElements',1,-1],['drawArrays',2,-1],['drawElementsInstanced',1,4],['drawArraysInstanced',2,3],['drawRangeElements',3,-1]]){
  const original=gl[key];if(typeof original!=='function')throw Error('missing draw '+key);
  gl[key]=function(...args){calls++;if(args[0]===gl.TRIANGLES)triangles+=args[n]/3*(instances<0?1:args[instances]);return original.apply(this,args)};
 }
 let engine,scene,closed=false;const cleanup=()=>{if(closed)return null;closed=true;const before=scene?{meshes:scene.meshes.length,textures:scene.textures.length,materials:scene.materials.length,skeletons:scene.skeletons.length}:null;
  try{scene?.dispose()}finally{try{engine?.dispose()}finally{if(!gl.isContextLost())gl.getExtension('WEBGL_lose_context')?.loseContext()}}
  return {name:'babylon-native',before,after:scene?{meshes:scene.meshes.length,textures:scene.textures.length,materials:scene.materials.length,skeletons:scene.skeletons.length}:null,contextLost:gl.isContextLost()};
 };
 try{
 engine=new B.Engine(gl,false,{preserveDrawingBuffer:false,stencil:false,disableWebGL2Support:false},false);
 if(engine.webGLVersion!==2)throw Error('Babylon WebGL2 required');
 engine.setHardwareScalingLevel(1);scene=new B.Scene(engine);scene.useRightHandedSystem=true;
 scene.clearColor=B.Color4.FromHexString('#233744ff');scene.fogMode=B.Scene.FOGMODE_LINEAR;scene.fogColor=B.Color3.FromHexString('#233744');scene.fogStart=24;scene.fogEnd=85;
 const ip=scene.imageProcessingConfiguration;ip.toneMappingEnabled=true;ip.toneMappingType=B.ImageProcessingConfiguration.TONEMAPPING_ACES;ip.exposure=1;ip.contrast=1.13;
 const V=(x=0,y=0,z=0)=>new B.Vector3(x,y,z),camera=new B.FreeCamera('native-battle-camera',V(0,10,9),scene);
 camera.fov=49*Math.PI/180;camera.minZ=.2;camera.maxZ=350;scene.activeCamera=camera;
 const hemi=new B.HemisphericLight('jade-sky',V(0,1,0),scene);hemi.diffuse=B.Color3.FromHexString('#c9e6eb');hemi.groundColor=B.Color3.FromHexString('#654b50');hemi.intensity=.86;
 const key=new B.DirectionalLight('amber-key',V(3,-6,-4),scene);key.diffuse=B.Color3.FromHexString('#ffe1ad');key.intensity=1.35;
 const rim=new B.DirectionalLight('teal-rim',V(-3,-3,4),scene);rim.diffuse=B.Color3.FromHexString('#82e5e8');rim.intensity=.8;
 const color=h=>B.Color3.FromHexString(h).toLinearSpace(),mats=new Map();
 function mat(name,hex,roughness=.72,metallic=.05,emissive=null){if(mats.has(name))return mats.get(name);const m=new B.PBRMaterial(name,scene);m.albedoColor=color(hex);m.roughness=roughness;m.metallic=metallic;if(emissive)m.emissiveColor=color(emissive);mats.set(name,m);return m}
 const road=mat('ink-stone','#384b58',.91),earth=mat('night-earth','#182c36',.93),edge=mat('jade-edge','#3c8882'),line=mat('gold-inlay','#bfb27c',.55,.2),wall=mat('ink-plaster','#37525d'),roof=mat('blue-tile','#1d3548',.55),wood=mat('vermilion','#9b4c3e'),gold=mat('amber-brass','#e1a859',.44,.32),lamp=mat('lantern','#ffc66a',.65,.0,'#b9621a'),eye=mat('warning-eyes','#ff805e',.6,0,'#f63821');
 const box=(n,w,h,d,x,y,z,m,parent)=>{const o=B.MeshBuilder.CreateBox(n,{width:w,height:h,depth:d},scene);o.position.set(x,y,z);o.material=m;if(parent)o.parent=parent;return o};
 const cylinder=(n,h,top,bottom,tess,x,y,z,m,parent)=>{const o=B.MeshBuilder.CreateCylinder(n,{height:h,diameterTop:top,diameterBottom:bottom,tessellation:tess},scene);o.position.set(x,y,z);o.material=m;if(parent)o.parent=parent;return o};
 box('road',8.6,.22,109,0,-.14,-43,road);box('terrain',40,.3,112,0,-.42,-43,earth);
 for(const x of [-4.45,4.45]){box('curb',.25,.25,109,x,.03,-43,edge);box('edge-inlay',.06,.03,109,x*.955,.012,-43,line)}
 for(const x of [-2.15,0,2.15])box('lane-divider',.055,.022,100,x,.012,-40,line);
 // One original dusk-town scene, bounded repeating structures, no gameplay objects.
 const scenery=new B.TransformNode('town-scenery',scene);
 for(let i=0;i<8;i++)for(const side of [-1,1]){
  const z=-4-i*10,x=side*6.25;
  box('courtyard-wall',2.5,1.8,6,x,.9,z,wall,scenery);
  const top=cylinder('roof',.85,.7,4.2,4,x,2.23,z,roof,scenery);top.rotation.y=Math.PI/4;top.scaling.z=1.65;
  box('red-column',.22,2.8,.22,side*4.95,1.4,z+2.7,wood,scenery);
  box('beam',.6,.18,.24,side*5.1,2.78,z+2.7,gold,scenery);
  cylinder('lantern',.48,.39,.39,10,side*4.89,2.41,z+2.7,lamp,scenery);
  cylinder('lantern-cap',.09,.44,.44,8,side*4.89,2.70,z+2.7,gold,scenery);
 }
 const mark=B.MeshBuilder.CreateTorus('shrine-seal',{diameter:2.5,thickness:.04,tessellation:32},scene);mark.position.set(0,.025,-10);mark.material=gold;
 // Merge only static town meshes that share a material: no per-building render submissions.
 const staticGroups=new Map();for(const m of scene.meshes.slice()){const list=staticGroups.get(m.material)??[];list.push(m);staticGroups.set(m.material,list)}
 for(const [m,list] of staticGroups){if(list.length>1){for(const o of list)o.computeWorldMatrix(true);const combined=B.Mesh.MergeMeshes(list,true,true);if(!combined)throw Error('static material merge failed');combined.name='town-'+m.name;combined.material=m;combined.freezeWorldMatrix()}else list[0].freezeWorldMatrix()}
 scenery.dispose();
 // Deterministic Babylon SolidParticleSystem; no second simulation or random stream.
 const seedMesh=B.MeshBuilder.CreatePolyhedron('spark-template',{type:1,size:.05},scene),sparks=new B.SolidParticleSystem('lantern-sparks',scene,{isPickable:false});
 sparks.addShape(seedMesh,32);const sparkMesh=sparks.buildMesh();seedMesh.dispose();sparkMesh.material=lamp;sparkMesh.alwaysSelectAsActiveMesh=true;
 let sparkTime=0,reduced=false,spell=null;
 sparks.updateParticle=p=>{const i=p.idx,t=sparkTime,cast=spell&&i<12&&spell.marks?.length,point=cast?spell.marks[i%spell.marks.length]:null;
  if(point){p.position.set(laneX(point.lane)+Math.cos(t*8+i)*.45,.2+((t*3+i*.13)%1)*2.8,zOf(point.z)+Math.sin(t*8+i)*.45)}
  else p.position.set((i%2?1:-1)*(4.7+.35*Math.sin(i*2+t)),.5+((i*.37+t*.18)%2.8),-4-(i%16)*3.7);
  p.scaling.setAll(reduced?0:cast?1.5:.55);return p};
 // Two byte-identical, previously audited GLBs. Use official loader, native skeletons.
 const heroes={};
 for(const lod of ['low','high']){
  const data=await B.SceneLoader.ImportMeshAsync(null,rootURL().href,'taoist-rig-'+lod+'.glb',scene,undefined,'.glb');
  const skinned=data.meshes.filter(m=>m.skeleton&&m.getTotalIndices()>0),bones=new Set(data.skeletons.flatMap(s=>s.bones.map(b=>b.name)));
  const tr=skinned.reduce((n,m)=>n+m.getTotalIndices()/3,0),expected=lod==='high'?33300:9204;
  if(tr!==expected||skinned.length!==7||bones.size!==15||data.animationGroups.map(g=>g.name).sort().join(',')!=='Cast,Idle,Run'||!skinned.every(m=>m.material instanceof B.PBRMaterial)||!skinned.some(m=>m.material.albedoTexture)||!skinned.some(m=>m.material.metallicTexture))throw Error('GLB contract '+lod);
  const parent=new B.TransformNode('taoist-'+lod,scene);for(const m of [...data.meshes,...data.transformNodes])if(!m.parent)m.parent=parent;
  const rotations=new Map();for(const s of data.skeletons)for(const b of s.bones){const n=b.getTransformNode?.();if(n?.rotationQuaternion)rotations.set(n,n.rotationQuaternion.clone())}
  for(const g of data.animationGroups)g.stop();parent.scaling.setAll(1.9/2.68);parent.setEnabled(false);
  heroes[lod]={parent,groups:data.animationGroups,rotations,skinned,bones:bones.size,tr,active:null};
 }
 await scene.whenReadyAsync();
 const assetReadyMs=performance.now()-begin;
 let previousState,previousTime,spread=0,bossFraming=0,shake=0,width=1,height=1,bw=0,bh=0,report=null,selectedLOD='low';
 const identity=B.Matrix.Identity(),viewport=new B.Viewport(0,0,1,1),roster=createSupportVisuals(23),framing={};
 function project(lane,z,y=0){const point=V(laneX(lane),y,zOf(z)),p=B.Vector3.Project(point,identity,scene.getTransformMatrix(),new B.Viewport(0,0,width,height)),depth=Math.abs(B.Vector3.TransformCoordinates(point,camera.getViewMatrix()).z);
  return {x:p.x,y:p.y,k:10/Math.max(.2,depth),visible:depth>.2&&p.z>=0&&p.z<=1}}
 // Native instanced bodies, reuse across frames; every live ordinary enemy retained.
 const palettes=['#537e63','#8b9965','#907153','#6e7ab4','#7e928b','#d4a15c','#677e9d','#91677d','#9f8161','#629a87','#ab9cc4','#c3a05a','#567a88','#a26d60','#7c8d54'];
 const templates=new Map(),pool=new Map();
 function prototype(kind,low,ally=false){
  const id=(ally?'ally':'enemy')+':'+kind+':'+low;if(templates.has(id))return templates.get(id);
  const m=mat(id,ally?'#357a87':palettes[kind%palettes.length]),skin=mat('corpse','#b1bf89'),head=ally?gold:skin;
  const n=low?6:12,parts=[];
  function part(o,x,y,z){o.isVisible=false;o.position.set(0,0,0);parts.push({o,x,y,z});return o}
  const torso=B.MeshBuilder.CreateCapsule(id+'-torso',{height:.84,radius:.28,tessellation:n,subdivisions:low?2:5},scene);torso.material=m;part(torso,0,.73,0);
  const skull=B.MeshBuilder.CreateSphere(id+'-head',{diameter:.49,segments:n},scene);skull.material=head;part(skull,0,1.34,.01);
  for(const side of [-1,1]){
   const arm=B.MeshBuilder.CreateCapsule(id+'-arm'+side,{height:.58,radius:.105,tessellation:n,subdivisions:2},scene);arm.rotation.x=ally?0:-.7;arm.material=m;part(arm,side*.32,.78,.14);
   const boot=B.MeshBuilder.CreateCapsule(id+'-foot'+side,{height:.47,radius:.12,tessellation:n,subdivisions:2},scene);boot.material=roof;part(boot,side*.14,.24,0);
  }
  const seal=B.MeshBuilder.CreateBox(id+'-seal',{width:.15,height:.28,depth:.025},scene);seal.material=gold;part(seal,0,1.37,.24);
  if(!ally){for(const x of [-.11,.11]){const o=B.MeshBuilder.CreateSphere(id+'-eye',{diameter:.08,segments:6},scene);o.material=eye;part(o,x,1.40,.225)}}
  // Low LOD uses the same fixed-pose geometry, merged by exact material.
  // No vertex/texture/resolution reduction; only fewer submissions for static limbs.
  if(low){
   const groups=new Map();for(const p of parts){const list=groups.get(p.o.material)??[];list.push(p);groups.set(p.o.material,list)}
   const merged=[];for(const [material,list] of groups){
    if(list.length===1){merged.push(list[0]);continue}
    for(const p of list){p.o.position.set(p.x,p.y,p.z);p.o.computeWorldMatrix(true)}
    const expected=list.reduce((n,p)=>n+p.o.getTotalIndices(),0),m=B.Mesh.MergeMeshes(list.map(p=>p.o),true,true);
    if(!m||m.getTotalIndices()!==expected)throw Error('low actor merge changed topology '+id);
    m.name=id+'-batch-'+material.name;m.material=material;m.isVisible=false;
    merged.push({o:m,x:m.position.x,y:m.position.y,z:m.position.z});
   }
   templates.set(id,merged);return merged;
  }
  templates.set(id,parts);return parts;
 }
 function beginPool(){for(const p of pool.values())p.used=0}
 function instance(id,parts){let p=pool.get(id);if(!p){p={used:0,items:[]};pool.set(id,p)}let item=p.items[p.used++];
  if(!item){const node=new B.TransformNode(id+'-'+p.items.length,scene);const meshes=parts.map(({o,x,y,z},i)=>{const c=o.createInstance(node.name+'-'+i);c.parent=node;c.position.set(x,y,z);c.rotation.copyFrom(o.rotation);c.isVisible=true;return c});item={node,meshes};p.items.push(item)}item.node.setEnabled(true);return item}
 function endPool(){for(const p of pool.values())for(let i=p.used;i<p.items.length;i++)p.items[i].node.setEnabled(false)}
 const chestTemplate=B.MeshBuilder.CreateBox('chest-prototype',{width:.65,height:.55,depth:.65},scene);chestTemplate.material=gold;chestTemplate.isVisible=false;
 const trapTemplate=chestTemplate.clone('trap-prototype');trapTemplate.material=eye;trapTemplate.isVisible=false;
 function visualActor(e,time,low,dead=false,ally=false,pos=null){
  const kind=clamp(Math.trunc(finite(e.kind??e.type)),0,14),id=(ally?'ally':'enemy')+':'+kind+':'+low,parts=prototype(kind,low,ally),a=instance(id,parts);
  const scale=ally?.88:(kind===2?1.38:kind===1?.76:1)*(e.small?.58:1)*(e.elite?1.15:1)*(e.mutation==='巨型'?1.45:1)*finite(e.feedVisualScale,e.feeds>=2?1.75:e.feeds===1?1.35:1);
  const age=dead?Math.max(0,time-finite(e.deathTime,time)):0;
  a.node.position.set(pos?.x??laneX(e.lane),dead?0:Math.abs(Math.sin(time*7+kind+finite(e.z)))*.035,pos?.z??zOf(e.z));
  a.node.scaling.set(scale,scale*Math.max(.06,1-age/1.3),scale);a.node.rotation.set(dead?-Math.min(1.3,age*2):0,ally?Math.PI:clamp(Math.atan2((previousState.x-e.lane)*2.15,Math.max(1.7,(e.z-.045)*48)),-.62,.62),0);
  if(!low&&!dead){const swing=Math.sin(time*7+finite(e.z))* .13;for(let i=2;i<6;i++)a.meshes[i].rotation.x=parts[i].o.rotation.x+swing*(i%2?1:-1)}
  else if(!low)for(let i=2;i<6;i++)a.meshes[i].rotation.x=parts[i].o.rotation.x;
 }
 function animateHero(lod,clip,time,phase){const a=heroes[lod];for(const [k,h] of Object.entries(heroes))h.parent.setEnabled(k===lod);
  if(a.active!==clip){for(const g of a.groups)g.stop();for(const [n,q] of a.rotations)n.rotationQuaternion.copyFrom(q);const g=a.groups.find(g=>g.name===clip);g.start(true);g.pause();a.active=clip}
  const g=a.groups.find(g=>g.name===clip);g.goToFrame(g.from+(g.to-g.from)*phase);return a}
 function render(state,time,active=true){
  if(closed)return;
  const reason=nativeUnsupported(state,bridge.world(),globalThis.rampageTheme?.forRun(state));
  if(reason){onFallback(reason,state,time,active);return}
  try{
   const start=performance.now(),v=bridge.viewport(),quality=bridge.quality(),fresh=state!==previousState||previousTime===undefined||time<previousTime,dt=fresh?0:clamp(time-previousTime,0,.12);
   if(fresh){roster.reset();selectedLOD='low';for(const h of Object.values(heroes)){for(const g of h.groups)g.stop();h.active=null}}
   previousState=state;previousTime=time;width=Math.max(1,v.width);height=Math.max(1,v.height);
   const w=Math.max(1,Math.floor(width*v.scale)),h=Math.max(1,Math.floor(height*v.scale));
   if(w!==bw||h!==bh){bw=w;bh=h;engine.setSize(w,h,true)}
   const follow=((state?blinkCameraLane(state,time):.5)-.5)*.16,aspect=width/height;
   battleFramingTargets(state?.team??1,aspect,false,framing);const ease=fresh?1:1-Math.exp(-dt*5);spread+=(framing.spread-spread)*ease;bossFraming+=(framing.boss-bossFraming)*ease;
   shake=fresh||!state?0:impactCameraOffset(time-(state.lastImpact??-100),shake,dt);
   const distance=framing.portrait+Math.max(.5,2.8/Math.max(.45,aspect)-2);
   camera.position.set(follow,9.2+spread+shake+clamp(state?bridge.shake(state,time):0,-.026,.026)+distance*.65,7.8+spread+bossFraming+distance);
   camera.setTarget(V(follow,.5+bossFraming*.6,-12.8-bossFraming*3));
   scene.updateTransformMatrix(true);
   reduced=Boolean(matchMedia('(prefers-reduced-motion: reduce)').matches)||quality==='low';
   sparkTime=time;spell=state?.airstrikeFX&&time-state.airstrikeFX.at<1?state.airstrikeFX:null;sparkMesh.setEnabled(!reduced);if(!reduced)sparks.setParticles();
   beginPool();let liveEnemies=0,allies=0,clip='Idle';
   if(state){
    const pixels=Math.abs(project(state.x,.045,1.9).y-project(state.x,.045,0).y);
    selectedLOD=quality==='high'&&!reduced&&pixels>=(selectedLOD==='high'?35:42)?'high':'low';
    const age=state.airstrikeFX?time-state.airstrikeFX.at:Infinity;clip=age>=0&&age<1?'Cast':'Run';
    const phase=clip==='Cast'?clamp(age,0,.999):(time/.8)%1,hero=animateHero(selectedLOD,clip,time,phase);
    hero.parent.position.set(laneX(state.x),0,zOf(.045));hero.parent.rotation.y=-clamp(finite(state.laneVelocity)*.025,-.18,.18);
    for(const e of state.enemies)if(!e.dead){visualActor(e,time,reduced||e.z>.42);liveEnemies++}
    for(const e of state.defeated??[])if(time-finite(e.deathTime,time)<1.3&&!e.boss&&!e.fixed&&!e.nest&&!e.giant&&!e.worldBoss)visualActor(e,time,true,true);
    const r=roster.update(state,time),items=[...r.active.map(e=>({e,phase:'active',progress:0})),...r.pending.map(e=>({e,phase:'arriving',progress:1-(e.batch.at-time)/Math.max(.001,Math.min(.55,e.batch.at-(e.batch.issuedAt??e.batch.at-.55)))})),...r.exits.map(e=>({e,phase:'leaving',progress:(time-e.at)/.8}))];
    for(const [i,item] of items.entries()){const off=bridge.formation(state,i,Math.max(1,items.length)),travel=item.phase==='active'?{x:0,z:0}:supportTravel(item.phase,item.progress,item.e.side??1);visualActor(item.e,time,true,false,true,{x:laneX(state.x)+finite(off.x)*1.2+travel.x,z:zOf(.045)+.8+finite(off.z)*1.08+travel.z*48});allies++}
    for(const o of state.loot)if(!o.dead){const a=instance(o.trap?'trap':'chest',[{o:o.trap?trapTemplate:chestTemplate,x:0,y:0,z:0}]);a.node.position.set(laneX(o.lane),.28,zOf(o.z))}
   }else{for(const hero of Object.values(heroes))hero.parent.setEnabled(false);selectedLOD='low'}
   endPool();calls=triangles=0;scene.render();
   if(!calls)throw Error('native scene blank');
   const a=heroes[selectedLOD];
   report={engine:'babylon-native',quality,scale:v.scale,bufferWidth:bw,bufferHeight:bh,calls,triangles,objects:scene.getActiveMeshes().length,enemies:liveEnemies,allies,frameCpuMs:performance.now()-start,renderer:gpu,software:!!gpu&&/swiftshader|llvmpipe|software/i.test(gpu),assetReadyMs,heroLOD:state?selectedLOD:null,heroTriangles:state?a.tr:0,heroBones:a.bones,heroSkinnedMeshes:a.skinned.length,heroClip:state?clip:null,heroPose:state?Array.from(a.skinned[0].skeleton.getTransformMatrices(a.skinned[0])):null,nativeParticles:reduced?0:32,geometries:scene.geometries.length,textures:scene.textures.length,poolSize:[...pool.values()].reduce((n,p)=>n+p.items.length,0),summary:{enemies:liveEnemies,allies,theme:'town',t:time}};
   canvas.style.visibility='visible';
  }catch(e){onFallback(String(e),state,time,active)}
 }
 const facade={render,readiness:()=> 'ready',suspendTiming:()=>{previousTime=undefined},project,projectHero:s=>project(s.x,.045,2.08),stats:()=>report,get lost(){return closed||gl.isContextLost()},worldEffects:false};
 return {facade,dispose:cleanup,report:()=>report};
 }catch(e){cleanup();throw e}
}
