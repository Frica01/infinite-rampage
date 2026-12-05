import { mountedWeaponScale, weaponVisualTier, createWeaponOrnament } from './weapon-evolution.mjs'
import {exoticKeys,bossKeys,createExoticAsset} from './exotic-models.mjs'
import {createThemeAsset} from './theme-models.mjs'
import {themeModelKeys} from './theme-runtime.mjs'
import { softenActorMaterial, boostEnemyVertexColors } from './cartoon-style.mjs'
import { simplifyFarIndices } from './far-lod.mjs'
import { AnimationMixer, Box3, Color, DynamicDrawUsage, Float32BufferAttribute, Group, InstancedMesh, LoopOnce, LoopRepeat, Object3D, Quaternion, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'

const urls = import.meta.glob(['./assets/art/*.glb', './assets/glb/weapon{1,2,6,7,8}.glb'], { eager: true, import: 'default', query: '?url&no-inline' })
const loader = new GLTFLoader()
const models = new Map(), candyGeometries=new WeakSet()
const queued = new Set(), failedKeys = new Set()
const queue = []
let pending = 0, failed = 0

function pump() {
  while (pending < 4 && queue.length) {
    const key = queue.shift()
    if(themeModelKeys.includes(key)){try{const asset=createThemeAsset(key);if(!asset)throw Error('missing theme model');models.set(key,asset)}catch(error){failedKeys.add(key);console.warn('Theme model fallback',key,error)}continue}
    if(exoticKeys.includes(key)||bossKeys.includes(key)){try{models.set(key,createExoticAsset(key))}catch(error){failed++;failedKeys.add(key);console.warn('Exotic model failed',key,error)}continue}
    pending++
    const url = urls[`./assets/art/${key}.glb`] ?? urls[`./assets/glb/${key}.glb`]
    loader.loadAsync(url).then(gltf => {
      const { scene, animations } = gltf
      const cartoonActor = heroModels.includes(key) || supportHumanModels.includes(key) || enemyModels.includes(key)
      scene.traverse(node => {
        if (node.isMesh) {
          node.castShadow = node.receiveShadow = true
          if (node.isSkinnedMesh) node.frustumCulled = false
          if(cartoonActor&&node.geometry&&!candyGeometries.has(node.geometry)){boostEnemyVertexColors(node.geometry.attributes.color,heroModels.includes(key)?.65:enemyModels.includes(key)?1:.35);candyGeometries.add(node.geometry)}
          if (cartoonActor) for (const material of Array.isArray(node.material)?node.material:[node.material]) softenActorMaterial(material)
        }
      })
      if(heroModels.includes(key)){
        const role=heroModels.indexOf(key),body=scene.getObjectByName(['Sam','Matt','Lis','Shaun'][role]),parts=[];
        body?.traverse(n=>{if(n.isSkinnedMesh)parts.push(n)});
        // Never hide the base skinned body. Only the second, independently authored costume primitive.
        if(parts.length===2)parts[1].userData.rampageOriginalLayer='costume';
        for(const name of ['Pistol','Knife','WoodenBat_Saw','Guitar','SMG','Shoulder']){
          const node=scene.getObjectByName(name);
          if(node)node.userData.rampageOriginalLayer=name==='Shoulder'?'costume':'held';
        }
      }
      if (key.startsWith('Characters_') && key.endsWith('_SingleWeapon')) {
        for (const name of ['Knife', 'WoodenBat_Saw', 'Guitar', 'Pistol', 'SMG']) scene.getObjectByName(name)?.removeFromParent()
      }
      const bounds = new Box3().setFromObject(scene)
      const size = bounds.getSize(new Vector3())
      const center = bounds.getCenter(new Vector3())
      const normalizingScale = Math.max(size.y, 0.001)
      scene.position.x -= center.x
      scene.position.y -= bounds.min.y
      scene.position.z -= center.z
      const frame = new Group()
      frame.scale.setScalar(1 / normalizingScale)
      frame.add(scene)
      models.set(key, { frame, animations, footprint: Math.max(size.x,size.z)/normalizingScale })
    }).catch(error => {
      failed++; failedKeys.add(key)
      console.warn('GLB 加载失败', key, error)
    }).finally(() => { pending--; pump() })
  }
}

function preload(...keys) {
  for (const key of keys) if (!queued.has(key)) { queued.add(key); queue.push(key) }
  pump()
}

export const supportHumanModels = ['Characters_Matt_SingleWeapon', 'Characters_Sam_SingleWeapon', 'Characters_Lis_SingleWeapon', 'Characters_Shaun_SingleWeapon']
export const heroModels = ['HeroRole0', 'HeroRole1', 'HeroRole2', 'HeroRole3']
const enemyModels = Array.from({length:12},(_,i)=>'ChibiEnemy'+i)
const weaponModels = ['Pistol', 'weapon1', 'weapon2', 'Pistol', 'Shotgun', 'Rifle', 'weapon6', 'weapon7', 'weapon8']
const firearmModels = new Set([0, 3, 4, 5, 8])
const fireForward = new Quaternion(0, 1, 0, 0)
const barrelPitchAxis = new Vector3(1, 0, 0)
const aimWorld = new Quaternion(), aimLocal = new Quaternion(), recoilAxis = new Vector3()
const clipNames = {
  idle: ['Idle', 'Flying_Idle'],
  hover: ['Flying_Idle', 'Idle'],
  fly: ['Fast_Flying', 'Run', 'Flying_Idle'],
  run: ['Run', 'Fast_Flying', 'Walk'],
  armed: ['Run_Gun', 'Run', 'Walk'],
  armedWalk: ['Walk_Gun', 'Walk'],
  armedStrafe: ['Strafe_Gun', 'Walk_Gun', 'Run_Gun', 'Run'],
  armedIdle: ['Idle_Gun', 'Idle'],
  walk: ['Walk', 'Crawl', 'Flying_Idle', 'Run'],
  crawl: ['Crawl', 'Walk'],
  attack: ['Shoot_Big', 'Attack', 'Run_Attack', 'Idle_Attack', 'Headbutt', 'Punch'],
  hit: ['HitReact', 'HitReact_Left', 'HitRecieve_1'],
  death: ['Death'],
}

// Only combat-critical assets gate the 3D renderer; missing scenery is nonfatal.
const requiredBattleModels = [...new Set([...heroModels, ...supportHumanModels, ...enemyModels, ...exoticKeys, ...bossKeys,
  'Chest', 'Vehicle_Pickup_Armored', 'Vehicle_Truck_Armored', 'Mech_FinnTheFrog', ...weaponModels])]
let battleReadiness = 'asset-loading'
export function battleModelReadiness() {
  if (battleReadiness !== 'asset-loading') return battleReadiness
  if (requiredBattleModels.some(key => failedKeys.has(key))) battleReadiness = 'asset-failed'
  else if (requiredBattleModels.every(key => models.has(key))) battleReadiness = 'ready'
  return battleReadiness
}

export const battleAssets = {
  preload,
  ready(key) { return models.has(key) },
  failed(key) { return failedKeys.has(key) },
  staticModel(key) {
    preload(key)
    return models.get(key)?.frame.clone()
  },
  stats: () => ({ glbLoaded: models.size, glbFailed: failed, glbPending: pending + queue.length }),
}

export function createModelActor(key, animated = true) {
  preload(key)
  const asset = models.get(key)
  if (!asset) return null
  const root = new Group()
  const pose = new Group()
  const model = clone(asset.frame)
  root.add(pose)
  pose.add(model)
  const materials = new Map()
  model.traverse(node => {
    if (!node.isMesh) return
    const copy = source => {
      if (!materials.has(source)) {
        const material=source.clone()
        // Keep shader variants stable across living/dead and player skin transitions.
        if(material.emissive && !source.emissiveMap && source.map && source.emissive.getHex()===0) material.emissiveMap=source.map
        materials.set(source,material)
      }
      return materials.get(source)
    }
    node.material=Array.isArray(node.material)?node.material.map(copy):copy(node.material)
  })
  const mixer = animated && asset.animations.length ? new AnimationMixer(model) : null
  let active, activeName, transition
  const blending=new Set()
  const tint = new Color()
  let previousTint, previousIllumination = 0
  function color(value, illumination = 0) {
    if (previousTint === value && previousIllumination === illumination) return
    previousTint = value
    previousIllumination = illumination
    tint.set(value)
    for (const [source, material] of materials) {
      material.color.copy(source.color).multiply(tint)
      if (!material.emissive) continue
      if (illumination) material.emissive.set('#d5e2f2')
      else material.emissive.copy(source.emissive)
      material.emissiveIntensity = illumination || source.emissiveIntensity
    }
  }
  function animate(name, dt, speed, phase = 0) {
    if (!mixer) return
    if (activeName !== name) {
      const clip = clipNames[name].map(candidate => asset.animations.find(item => item.name === candidate)).find(Boolean)
        ?? (name === 'attack' ? clipNames.idle.map(candidate => asset.animations.find(item => item.name === candidate)).find(Boolean) : undefined)
      if (clip) {
        const next = mixer.clipAction(clip)
        if (next !== active) {
          const locomotion = /^(armed|armedWalk|armedStrafe|walk|run|crawl|fly)$/
          const inheritedPhase = active && locomotion.test(activeName) && locomotion.test(name)
            ? (active.time / Math.max(.001,active.getClip().duration)) % 1 : phase
          const rejoining=blending.has(next) && next.getEffectiveWeight()>.001 && locomotion.test(name)
          if(!rejoining) {next.reset();next.time=inheritedPhase*clip.duration}
          next.enabled=true
          next.setEffectiveWeight(rejoining?next.getEffectiveWeight():active?0:1)
          if (name === 'death' || name === 'hit' || (name === 'attack' && clipNames.attack.includes(clip.name))) {
            next.setLoop(LoopOnce, 1)
            next.clampWhenFinished = true
          } else {
            next.setLoop(LoopRepeat, Infinity)
            next.clampWhenFinished = false
          }
          next.play()
          blending.add(next)
          if (active) transition={elapsed:0,duration:name==='death'?.18:.16,weights:[...blending].map(action=>[action,action.getEffectiveWeight()])}
          active = next
        }
      }
      activeName = name
    }
    active?.setEffectiveTimeScale(speed)
    if(transition) {
      transition.elapsed+=Math.max(0,dt)
      const t=Math.min(1,transition.elapsed/transition.duration),ease=t*t*(3-2*t)
      for(const [action,weight] of transition.weights) action.setEffectiveWeight(weight+((action===active?1:0)-weight)*ease)
      if(t===1) {
        for(const action of blending) if(action!==active){action.stop();blending.delete(action)}
        transition=undefined
      }
    }
    mixer.update(dt)
  }
  let shadowState = true
  function shadows(enabled) {
    if (shadowState === enabled) return
    shadowState = enabled
    model.traverse(node => { if (node.isMesh) node.castShadow = enabled })
  }
  function reset() {
    shadows(true)
    mixer?.stopAllAction()
    active = activeName = transition = undefined
    blending.clear()
    root.visible = true
    pose.position.set(0, 0, 0)
    pose.rotation.set(0, 0, 0)
    pose.scale.setScalar(1)
  }
  function dispose() {
    reset()
    mixer?.uncacheRoot(model)
    for (const material of materials.values()) material.dispose()
    model.traverse(node => { if (node.isSkinnedMesh) node.skeleton.dispose() })
    root.removeFromParent()
  }
  const actor={ root, pose, model, key, color, animate, shadows, reset, dispose, animated: Boolean(mixer), hasDeath:Boolean(mixer&&asset.animations.some(a=>a.name==='Death')), weapon: null, weaponIndex: -1 };
  if(heroModels.includes(key)){
    pose.updateWorldMatrix(true,true);
    actor.costumeAnchors={};
    for(const [slot,name] of [['head','Head'],['back','Spine1']]){
      const bone=model.getObjectByName(name);
      if(bone?.isBone)actor.costumeAnchors[slot]={bone,bind:bone.matrixWorld.clone().invert().multiply(pose.matrixWorld)};
    }
    actor.costumeOriginals=[];
    model.traverse(n=>{if(n.userData.rampageOriginalLayer)actor.costumeOriginals.push({node:n,kind:n.userData.rampageOriginalLayer,visible:n.visible})});
  }
  return actor
}

// Low-quality far-field fallback: bake two poses of the ORIGINAL asset, then instance them.
// This reduces skeleton and draw-call work, not the original triangle count. Never used for bosses.
export function createFarModelBatch(key, scene, capacity = 180) {
  const asset = models.get(key)
  if (!asset) return null
  const model = clone(asset.frame), dummy = new Object3D(), tint = new Color(), point = new Vector3(), pivot=new Vector3()
  const mixer = asset.animations.length ? new AnimationMixer(model) : null
  const order=key==='ChibiEnemy3'?['Fast_Flying','Flying_Idle','Run','Idle']:['Walk','Run','Fast_Flying','Flying_Idle','Crawl','Idle']
  const clip = order.map(name => asset.animations.find(a => a.name === name)).find(Boolean)
  if (mixer && clip) mixer.clipAction(clip).play()
  const poses = [[], []]
  try {
    for (let phase=0; phase<2; phase++) {
      if (mixer && clip) mixer.setTime(clip.duration*(.20+phase*.50))
      model.updateMatrixWorld(true)
      model.traverse(node => {
        if (!node.isMesh || !node.geometry?.attributes?.position) return
        const geometry = node.geometry.clone(), positions = new Float32BufferAttribute(new Float32Array(node.geometry.attributes.position.count*3),3)
        for (let i=0; i<positions.count; i++) {
          node.getVertexPosition(i, point).applyMatrix4(node.matrixWorld)
          positions.setXYZ(i, point.x, point.y, point.z)
        }
        geometry.setAttribute('position',positions);
        // Only the distant pose batch is simplified; retain original texture coordinates and near model.
        const originalTriangles=(geometry.index?.count??positions.count)/3;
        if (geometry.index && !Array.isArray(node.material) && (geometry.groups?.length??0)<=1) {
          const reduced=simplifyFarIndices(positions,geometry.index,geometry.attributes.uv,geometry.attributes.normal);
          if(reduced){geometry.setIndex(reduced);geometry.clearGroups();geometry.setDrawRange(0,reduced.length);}
        }
        geometry.deleteAttribute('normal'); geometry.deleteAttribute('tangent')
        geometry.deleteAttribute('skinIndex'); geometry.deleteAttribute('skinWeight'); geometry.morphAttributes = {}
        geometry.computeVertexNormals(); geometry.computeBoundingSphere()
        const batch = new InstancedMesh(geometry, node.material, capacity)
        batch.instanceMatrix.setUsage(DynamicDrawUsage)
        batch.setColorAt(0, tint.set('#ffffff'))
        batch.instanceColor?.setUsage(DynamicDrawUsage)
        batch.count=0; batch.frustumCulled=false; batch.castShadow=false; batch.receiveShadow=false
        batch.name='far-enemy-'+key+'-'+phase
        batch.originalTriangles=originalTriangles
        poses[phase].push(batch)
      })
    }
    if (!poses[0].length || !poses[1].length) throw new Error('Empty far model')
    for (const group of poses) for (const batch of group) scene.add(batch)
  } catch (error) {
    for (const group of poses) for (const batch of group) { batch.removeFromParent(); batch.geometry.dispose(); batch.dispose() }
    throw error
  } finally {
    mixer?.stopAllAction(); mixer?.uncacheRoot(model)
    const skeletons = new Set()
    model.traverse(node => { if (node.isSkinnedMesh) skeletons.add(node.skeleton) })
    for (const skeleton of skeletons) skeleton.dispose()
  }
  return {
    clear() { for (const group of poses) for (const batch of group) batch.count=0 },
    add(phase, x, y, z, height, heading, color, horizontal=height, locomotion=null) {
      const group=poses[phase&1]
      if (group[0].count>=capacity) return false
      dummy.position.set(x,y,z); dummy.scale.set(horizontal,height,horizontal); dummy.rotation.set(0,heading,0);
      if(locomotion){
        dummy.scale.y*=locomotion.squash;dummy.scale.x*=locomotion.width;dummy.scale.z*=locomotion.width;
        if(locomotion.mode==='roll'&&locomotion.turn!==0){
          dummy.rotation.set(locomotion.turn,heading,0,'YXZ');
          pivot.set(0,-dummy.scale.y*.5,0).applyEuler(dummy.rotation);
          dummy.position.add(pivot);dummy.position.y+=height*.58;
        }else dummy.rotation.set(locomotion.pitch,heading,locomotion.bank,'YXZ');
      }
      dummy.updateMatrix()
      tint.set(color)
      for (const batch of group) { const i=batch.count++; batch.setMatrixAt(i,dummy.matrix); batch.setColorAt(i,tint) }
      return true
    },
    triangleCounts() {
      let original=0,actual=0;
      for(const group of poses)for(const batch of group){original+=batch.count*batch.originalTriangles;actual+=batch.count*(batch.geometry.index?.count??batch.geometry.attributes.position.count)/3;}
      return {original,actual};
    },
    flush() {
      for (const group of poses) for (const batch of group) if (batch.count) {
        for (const attribute of [batch.instanceMatrix,batch.instanceColor]) {
          attribute.clearUpdateRanges?.(); attribute.addUpdateRange?.(0,batch.count*attribute.itemSize); attribute.needsUpdate=true
        }
      }
    }
  }
}

export function enemyAppearance(enemy) {
  const key = enemy.nest ? 'Chest' : enemy.boss&&enemy.bossArt ? enemy.bossArt : enemy.hiddenBoss || enemy.worldBoss || (enemy.variant === 1 && enemy.fixed) ? 'ChibiEnemy11'
    : enemy.boss ? 'ChibiEnemy8' : (enemy.kind>=11?['ExoticCourier','ExoticSpider','ExoticBull','ExoticSpore'][enemy.kind-11]:enemyModels[enemy.kind]) ?? 'ChibiEnemy0'
  let height = enemy.worldBoss ? 7.4 : enemy.giant ? 5.5 : enemy.fixed ? 5.1 : enemy.boss ? 3.6 :
    [1.96, 1.62, 2.48, 1.55, 1.24, 1.85, 1.85, 1.92, 2.4, 2.48, 1.94, 2.05, 1.78, 2.65, 1.95][enemy.kind] ?? 1.9
  if (enemy.small) height *= 0.58
  if (enemy.elite && !enemy.boss) height *= 1.15
  if (enemy.mutation === '巨型') height *= 1.45
  if(enemy.nest)return {key,height:1.35,horizontal:1.35,baseHeight:1.35}
  const baseHeight=height;
  if(enemy.boss||enemy.giant||enemy.worldBoss||enemy.fixed)return {key,height,horizontal:height,baseHeight};
  const growth=enemy.small?1.05:enemy.mutation==='巨型'?1.10:([1.22,1.16,1.35,1.24,1.14,1.25,1.21,1.20,1,1.34,1.23,1.22,1.24,1.32,1.24][enemy.kind]??1.15);
  height=Math.min(4.6,baseHeight*growth*(enemy.feedVisualScale??(enemy.feeds>=2?1.75:enemy.feeds===1?1.35:1)));
  const desired=enemy.small?1.05:enemy.mutation==='巨型'?1.04:[2,9,13].includes(enemy.kind)?1.12:1.08;
  // Width growth is bounded by model footprint; never make the previous silhouette narrower.
  const footprint=models.get(key)?.footprint??1;
  const horizontal=baseHeight*Math.min(desired,Math.max(1,1.86/Math.max(.01,footprint*baseHeight)));
  return {key,height,horizontal,baseHeight}
}

// Resolve world-facing aim into the animated hand's local coordinates. No per-frame allocation.
function aimMountedWeapon(weapon,active,recoil,pose){
  if(!weapon)return;
  const pulse=active?recoil:0;
  const angle=pose?.staff?-.55-pose.cast*.28:pose?.kick!==undefined?.10-pulse*.14:.23*(1-pulse);
  aimWorld.setFromAxisAngle(barrelPitchAxis,angle).premultiply(fireForward);
  weapon.parent.getWorldQuaternion(aimLocal).invert();
  weapon.quaternion.multiplyQuaternions(aimLocal,aimWorld);
  if(pose&&active&&pose.kick>0)weapon.position.addScaledVector(recoilAxis.set(0,0,1).applyQuaternion(weapon.quaternion),-pose.kick);
}

export function setWeapon(actor, index, recoil, alternate, pose) {
  if (actor.weaponIndex !== index) {
    const primary = battleAssets.staticModel(weaponModels[index] ?? weaponModels[0])
    const left = actor.model.getObjectByName('Middle1L')
    const right = actor.model.getObjectByName('Middle1R') ?? actor.model.getObjectByName('Middle1r')
    const hand = right ?? left
    if (!primary || !hand) return
    actor.weapon?.removeFromParent()
    actor.secondWeapon?.removeFromParent()
    actor.weapon = primary
    actor.weaponIndex = index
    const bounds = new Box3().setFromObject(primary)
    actor.weaponBounds={size:bounds.getSize(new Vector3()),center:bounds.getCenter(new Vector3()),normalizer:primary.scale.x}
    actor.muzzleLocal = bounds.getCenter(new Vector3())
    const staffLength = {2:.48,6:.65,7:.68}[index]
    if (staffLength) actor.muzzleLocal.z = bounds.max.z
    else {
      actor.muzzleLocal.z = bounds.max.z
      if (firearmModels.has(index)) actor.muzzleLocal.y = bounds.min.y + (bounds.max.y - bounds.min.y) * .78
    }
    primary.worldToLocal(actor.muzzleLocal)
    primary.quaternion.set(.43332, .55689, .43981, .55559)
    // Staff geometry is long along Z; its normalized height is not its length.
    const mounted=mountedWeaponScale(index,actor.weaponBounds.size)
    primary.scale.multiplyScalar(mounted)
    actor.weaponExtent=Math.max(...actor.weaponBounds.size.toArray())*mounted
    if ([2, 6, 7].includes(index)) primary.rotateX(-Math.PI * .42)
    hand.add(primary)
    if (index === 3 && left && right) {
      actor.secondWeapon = primary.clone()
      left.add(actor.secondWeapon)
    } else actor.secondWeapon = null
  }
  if (actor.weapon) actor.weapon.position.set(.046, .078, -.045 + (pose ? 0 : !actor.secondWeapon||!alternate ? recoil * .035 : 0))
  if (actor.secondWeapon) actor.secondWeapon.position.set(-.046, .078, -.045 + (!pose&&alternate ? recoil * .035 : 0))
  if(actor.weaponIndex===1&&actor.weapon&&pose)actor.weapon.position.y+=Math.min(.018,pose.recoil*.018);
  if (firearmModels.has(actor.weaponIndex) || actor.weaponIndex===1 || pose?.staff) {
    aimMountedWeapon(actor.weapon,!actor.secondWeapon||!alternate,recoil,pose);
    aimMountedWeapon(actor.secondWeapon,alternate,recoil,pose);
  }
}


export function preloadBattleModels() {
  preload(...requiredBattleModels, 'StreetLights', 'TrafficBarrier_1', 'Container_Green', 'WaterTower')
}

// Shared finite quality palette: never mutate source GLB materials or per-frame clone.
// Weak keys retain at most four variants per source material. Hero/support can share safely.
const qualityMaterials=new WeakMap(),qualityOriginals=new WeakMap();
const qualityPalette=['#b9c6d4','#69baff','#bf8aff','#ffd36a','#ff729d'];
function weaponQualityMaterial(material,quality,epic=-1){
 const base=qualityOriginals.get(material)??material;
 if((!quality&&epic<0)||!base.color)return base;
 const index=quality+(epic+1)*5;
 let variants=qualityMaterials.get(base);if(!variants)qualityMaterials.set(base,variants=[]);
 if(!variants[index]){
  const m=base.clone(),tint=new Color(qualityPalette[quality]);
  if(quality)m.color.lerp(tint,.50+.075*quality);
  if(epic>=0){tint.copy(new Color(['#25f1bd','#ffad40','#b67aff','#30caff'][epic]));m.color.lerp(tint,.36);}
  if(m.emissive){m.emissive.copy(tint);m.emissiveIntensity=.035+quality*.10+(epic>=0?.12:0)}
  variants[index]=m;qualityOriginals.set(m,base);
 }
 return variants[index];
}
export function applyWeaponQuality(actor,quality,heroEpicRole=-1,level=0){
 const q=Number.isInteger(quality)&&quality>=0&&quality<=4?quality:0;
 const epic=Number.isInteger(heroEpicRole)&&heroEpicRole>=0&&heroEpicRole<4?heroEpicRole:-1;
 const {rank}=weaponVisualTier(q,level);
 if(!actor.weapon||!actor.weaponBounds||actor.weaponQualityModel===actor.weapon&&actor.weaponQuality===q&&actor.weaponEpic===epic&&actor.weaponRank===rank)return;
 actor.weaponQualityModel=actor.weapon;actor.weaponQuality=q;actor.weaponEpic=epic;actor.weaponRank=rank;
 // Remove old ornaments before traversing the source materials. Shared meshes need no disposal.
 for(const root of [actor.weapon,actor.secondWeapon])root?.getObjectByName('weapon-ornament')?.removeFromParent();
 for(const root of [actor.weapon,actor.secondWeapon])root?.traverse(node=>{
  if(!node.isMesh)return;
  node.material=Array.isArray(node.material)?node.material.map(m=>weaponQualityMaterial(m,q,epic)):weaponQualityMaterial(node.material,q,epic);
 });
 for(const root of [actor.weapon,actor.secondWeapon])if(root){
  const {size,center,normalizer}=actor.weaponBounds,ornament=createWeaponOrnament(actor.weaponIndex,size,center,q,rank);
  ornament.name='weapon-ornament';ornament.scale.setScalar(1/normalizer);root.add(ornament);
 }
}

