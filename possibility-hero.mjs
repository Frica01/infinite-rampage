// Opt-in presentation experiment. No simulation, storage, RNG, extra canvas or clock.
import * as T from 'three';
const assetURL=lod=>new URL('possibility-assets/taoist-rig-'+lod+'.glb',document.baseURI).href;
const expected={high:33300,low:9204};
function releaseData(data){
 if(!data)return;
 data.mixer?.stopAllAction();if(data.mixer)data.mixer.uncacheRoot(data.model);
 const ge=new Set(),ma=new Set(),tx=new Set(),sk=new Set(),images=new Set();
 data.model?.traverse(o=>{if(o.geometry)ge.add(o.geometry);if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material])ma.add(m);if(o.skeleton)sk.add(o.skeleton)});
 for(const m of ma){for(const v of Object.values(m))if(v?.isTexture){tx.add(v);if(v.image?.close)images.add(v.image)}m.dispose()}
 for(const s of sk)s.dispose();for(const t of tx)t.dispose();for(const g of ge)g.dispose();for(const i of images)i.close();
 data.root?.removeFromParent();
}
export function createPossibilityHero(scene){
 let epoch=0,hidden=null,current=null,run=null,failed='',entries=new Map(),released=0,loads=0,phase='original',message='';
 const status=()=>document.getElementById('possibilityHeroStatus');
 function tell(s){if(s!==message){message=s;const el=status();if(el)el.textContent=s}}
 function restore(){if(hidden){hidden.visible=true;hidden=null}if(current)current.root.visible=false;current=null}
 function reset(){restore();epoch++;for(const e of entries.values()){if(e.data){releaseData(e.data);released++}}entries.clear();run=null;failed='';phase='original'}
 function request(lod){
  if(entries.has(lod))return entries.get(lod);
  const ticket=epoch,e={state:'loading',data:null};entries.set(lod,e);
  (async()=>{let d;try{
   const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
   const loaded=await new GLTFLoader().loadAsync(assetURL(lod));d={model:loaded.scene};
   const meshes=[];d.model.traverse(o=>{if(o.isSkinnedMesh)meshes.push(o)});
   const bones=new Set(meshes.flatMap(m=>m.skeleton.bones.map(b=>b.name))),tris=meshes.reduce((n,m)=>n+m.geometry.index.count/3,0);
   if(meshes.length!==7||bones.size!==15||tris!==expected[lod]||loaded.animations.map(a=>a.name).sort().join(',')!=='Cast,Idle,Run')throw Error('GLB contract mismatch');
   if(!meshes.every(m=>m.material.isMeshStandardMaterial)||!meshes.some(m=>m.material.map?.image&&m.material.roughnessMap?.image&&m.material.metalnessMap?.image))throw Error('PBR texture missing');
   const box=new T.Box3().setFromObject(d.model),size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());
   if(!Number.isFinite(size.y)||size.y<2||size.y>4)throw Error('GLB bounds');
   const normalized=new T.Group();normalized.scale.setScalar(1/size.y);normalized.position.set(-center.x/size.y,-box.min.y/size.y,-center.z/size.y);normalized.add(d.model);
   d.root=new T.Group();d.root.name='possibility-hero-'+lod;d.root.add(normalized);d.root.visible=false;
   d.model.traverse(o=>{if(o.isSkinnedMesh){o.frustumCulled=false;o.castShadow=true;o.receiveShadow=true}});
   d.mixer=new T.AnimationMixer(d.model);d.actions=Object.fromEntries(loaded.animations.map(a=>[a.name,d.mixer.clipAction(a)]));d.clip='';d.lod=lod;d.triangles=tris;d.bones=bones.size;d.meshes=meshes.length;
   if(ticket!==epoch){releaseData(d);released++;return}
   scene.add(d.root);e.data=d;e.state='ready';loads++;
  }catch(error){if(d)releaseData(d);if(ticket===epoch){e.state='failed';failed=String(error);tell('实验资源不可用，保留原版：'+failed)}}})();
  return e;
 }
 function update(actor,state,time,timing,quality,eligible){
  const selected=document.getElementById('possibilityHero')?.value==='rigged';
  if(!selected||!state){if(entries.size||run)reset();phase='original';tell(selected?'实验道士：下局茅山基础战装生效':'原版角色 · 默认');return}
  if(run!==state){reset();run=state}
  if(!eligible||!actor){restore();phase='ineligible';tell('当前装备/主题不适用，保留原版角色');return}
  const want=quality==='high'?'high':'low';const entry=request(want);
  if(entry.state==='failed'){restore();phase='failed';return}
  // Keep last ready LOD while the other loads; never render both simultaneously.
  const chosen=entry.data??current??entries.get(want==='high'?'low':'high')?.data;
  if(!chosen){restore();phase='loading';tell('正在加载实验道士，暂用原版');return}
  restore();
  const d=chosen;d.root.position.copy(actor.root.position);d.root.scale.copy(actor.root.scale);
  // Archive GLB faces -Z, original source actors face +Z before the original pi yaw.
  d.root.rotation.set(actor.root.rotation.x,actor.root.rotation.y-Math.PI,actor.root.rotation.z);
  const elapsed=state.airstrikeFX?time-state.airstrikeFX.at:Infinity;
  const clip=elapsed>=0&&elapsed<1?'Cast':actor.squadRate>.1?'Run':'Idle';
  if(d.clip!==clip){if(d.clip)d.actions[d.clip].stop();const a=d.actions[clip];a.reset();a.play();a.time=clip==='Cast'?elapsed:(time%a.getClip().duration);d.clip=clip}
  d.mixer.update(Math.max(0,timing.dt||0));d.root.visible=true;actor.root.visible=false;hidden=actor.root;current=d;phase='active';
  tell('实验道士 · '+(d.lod==='high'?'高模':'轻量')+' · 原玩法不变');
 }
 return {update,reset,restore,stats:()=>({phase,lod:current?.lod??null,clip:current?.clip??null,triangles:current?.triangles??0,bones:current?.bones??0,meshes:current?.meshes??0,visible:current?.root.visible??false,originalHidden:!!hidden,loads,released,resident:[...entries.values()].filter(e=>e.data).length,error:failed})};
}
