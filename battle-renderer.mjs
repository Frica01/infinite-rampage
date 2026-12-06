import { heroWeaponYaw } from './weapon-evolution.mjs'
import { createPossibilityHero } from './possibility-hero.mjs'
import { runTheme, heroThemeKey, enemyThemeKey, supportThemeKey, themeTown } from './theme-runtime.mjs'
import {applyThemeWeapon} from './theme-weapon.mjs'
import { updateHeroIdentity } from './hero-identity.mjs'
import { updateFunCostume,fitCostumeClearance } from './fun-costumes.mjs'
import * as T from 'three'
import { allowBloom, bodyPoseTargets, advanceEnemyGait, squadGait, hitPulse, chibiMotion, chibiDeathTilt } from './cartoon-style.mjs'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { battlePosition, createBattleView, depthScale, enemyFacing, laneWidth, worldLaneCenter } from './battle-view.mjs'
import { battleAssets, createFarModelBatch, createModelActor, enemyAppearance, heroModels, supportHumanModels, preloadBattleModels, battleModelReadiness, setWeapon, applyWeaponQuality } from './battle-models.mjs'
import { createBattleWorld } from './battle-world.mjs'
import { createSupportVisuals, supportTravel } from './support-visuals.mjs'
import { createBattleEffects } from './battle-effects.mjs'
import { farLodEligible, adaptiveQuality, nextRenderPressure, createGpuTimer } from './gpu-performance.mjs'

const squadTints = ['#ffffff', '#c8ead3', '#d2c5f6', '#e9c696', '#bfcdac', '#edc1cb', '#b3ecd5', '#afd6f3']
const skinTints = [null, '#ff9ae9', '#ffe299', '#8de9ff', '#c8a4ff', '#80f0c7', '#f2a0c9']
// Restrained identity tint for original costumes, preserving dark trim and actual model textures.
const heroIdentityTints=['#b2fff1','#fff1c3','#eadbff','#b9e6ff']
const unitModels = [null, supportHumanModels[0], supportHumanModels[2], supportHumanModels[3], 'Vehicle_Pickup_Armored', 'Mech_FinnTheFrog', supportHumanModels[2], supportHumanModels[1]]
// Shared low-poly inherited traits; pooled actors reuse meshes.
const fusionTraitGeometries=[new T.BoxGeometry(.24,.32,.16),new T.OctahedronGeometry(.20,0),new T.ConeGeometry(.13,.34,5)]
const fusionTraitMaterials=['#78c4ec','#66ffda','#ffce7c'].map(color=>new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.60,roughness:.65}))
const blockedContext = { alpha: false, antialias: false, powerPreference: 'high-performance', stencil: false }

export function createBattleRenderer(canvas, adapters) {
  const context = canvas.getContext('webgl2', blockedContext)
  if (!context) return null
  const gl = new T.WebGLRenderer({ canvas, context, ...blockedContext })
  let gpuTimer=createGpuTimer(context), bufferResizes=0, renderEnemyCount=0
  gl.toneMapping = T.ACESFilmicToneMapping
  gl.toneMappingExposure = 1.08
  gl.shadowMap.type = T.PCFShadowMap
  gl.info.autoReset = false
  const scene = new T.Scene()
  const possibilityHero=createPossibilityHero(scene)
  const view = createBattleView()
  const world = createBattleWorld(scene, battleAssets, adapters.roadDistance)
  const effects = createBattleEffects(scene, adapters)
  const actors = new Map(), pools = new Map(), farBatches = new Map()
  const farFailed = new Set(), farPending = new Set()
  let farMembers = new WeakSet(), farSeeds = new WeakMap(), farCount = 0
  const viewFrustum = new T.Frustum(), viewProjection = new T.Matrix4(), actorBounds = new T.Sphere()
  const squadContacts=[], auraPoint=new T.Vector3()
  const slots = Array.from({ length: 24 }, () => ({}))
  const squadVisuals = createSupportVisuals(slots.length-1)
  const styles = { .75: 'low', 1: 'medium', 1.5: 'medium', 2: 'high' }
  let previousGraphicsKey='', cameraBlinkOffset=0
  let generation = 0, serial = 0, pooledActors = 0
  const maxPooledActors = 48
  let distantAnimationUpdates = 0
  let composer, bloomPass
  let width = 0, height = 0, renderedSize = 0, scale = 1
  let previousSquadDistance = 0, previousSquadX = 0
  let pressure = 1, renderCost = 0, perfCount = 0, totalCost = 0, longFrames = 0, stableWindows = 0, lastFrame, lost = false
  let report = { engine: 'three-webgl2', calls: 0, objects: 0, bloom: false }
  const bins = new Map()
  const lights = new T.PointLight('#ffc886', 0, 3.2, 2)
  scene.add(lights)
  preloadBattleModels()
  if (adapters.debugWeapon) globalThis.__battleDebug = { actors, slots, shoulderPosts: world.shoulderPosts, muzzleLight: lights }

  function release(id, pooled = true) {
    const actor = actors.get(id)
    if (!actor) return
    actors.delete(id)
    if(actor.fusionDecor)actor.fusionDecor.visible=false
    if (!pooled) { actor.dispose(); return }
    actor.root.removeFromParent()
    actor.reset()
    let pool = pools.get(actor.key)
    if (!pool) pools.set(actor.key, pool = [])
    if (pool.length < 14 && pooledActors < maxPooledActors) { pool.push(actor); pooledActors++ }
    else actor.dispose()
  }

  function obtain(id, key) {
    let actor = actors.get(id)
    if (actor?.key !== key) {
      release(id)
      actor = pools.get(key)?.pop()
      if (actor) pooledActors--
      else actor = createModelActor(key)
      if (!actor) return null
      actors.set(id, actor)
      scene.add(actor.root)
      actor.sequence = ++serial
      actor.start = true
      actor.animationLag = 0
      actor.hitAnimationUntil = actor.nextHitReaction = -1
      actor.phase = (actor.sequence * .37) % 1
      actor.recoilDepth = 0
      actor.separation = 0
      actor.poseTarget ??= {}
      actor.lastMotion=undefined
      actor.squadPhase=0
      actor.exitX=actor.exitZ=undefined
    }
    actor.seen = generation
    return actor
  }

  function buildBins(state) {
    for (const bucket of bins.values()) bucket.length = 0
    if (!state) return
    for (const enemy of state.enemies) {
      if (enemy.boss || enemy.nest || enemy.dead) continue
      const cell = Math.round(enemy.lane) * 100 + Math.floor(enemy.z * 40)
      let bucket = bins.get(cell)
      if (!bucket) bins.set(cell, bucket = [])
      bucket.push(enemy)
    }
  }

  function avoid(enemy, actor, timing) {
    let separation = 0
    if (!enemy.boss && !enemy.nest && !enemy.dead) {
      const cell = Math.round(enemy.lane) * 100 + Math.floor(enemy.z * 40)
      for (let i = -1; i <= 1; i++) {
        const peers = bins.get(cell + i)
        if (!peers) continue
        for (const other of peers) {
          if (other === enemy) continue
          const overlap = Math.max(0, 1 - Math.abs(enemy.z - other.z) / .024)
          const difference = enemy.lane - other.lane
          const direction = Math.abs(difference) > .025 ? Math.sign(difference) : actor.sequence % 2 ? -1 : 1
          separation += direction * overlap * Math.max(0, .20 - Math.abs(difference))
        }
      }
    }
    return T.MathUtils.lerp(actor.separation ?? 0, T.MathUtils.clamp(separation, -.155, .155), actor.start ? 1 : 1 - Math.exp(-timing.dt * 5))
  }

  const locomotionScratch={};
  function drawFar(enemy, key, tall, horizontal, playerLane, time, quality, gait) {
    // Dense high/medium scenes may batch distant ordinary actors too.
    if (!farLodEligible(enemy,quality,farMembers.has(enemy),renderEnemyCount)) {
      farMembers.delete(enemy); return false
    }
    const batch=farBatches.get(key)
    if (!batch) {
      if (battleAssets.ready(key) && !farFailed.has(key) && !farPending.size) {
        farPending.add(key)
        const bake=()=>{
          try { const result=createFarModelBatch(key,scene); if(result) farBatches.set(key,result); else farFailed.add(key) }
          catch(error){ farFailed.add(key); console.warn('Far model fallback',key,error) }
          finally { farPending.delete(key) }
        }
        if (typeof requestIdleCallback==='function') requestIdleCallback(bake,{timeout:1000}); else setTimeout(bake,0)
      }
      return false
    }
    const phase=gait.phase*2
    const locomotion=adapters.enemyLocomotion?.(enemy,time,quality,locomotionScratch)
    const hover=locomotion?.lift??([3,4,5,14].includes(enemy.kind) ? .26+Math.sin(time*4+gait.seed*6)*.14 : Math.sin(phase*Math.PI)*.018)
    let color=key.startsWith('MaoshanEnemy')&&!enemy.feeds&&!enemy.mutation&&!enemy.elite&&!enemy.rareHunt?'#ffffff':enemy.themeColor || variantTint(enemy)
    if(enemy.slow>0)color='#a0e2ff'
    if(time-(enemy.lastShieldHit??-100)<.12)color='#a9e8ff'
    if(time-(enemy.lastBodyHit??-100)<.16)color='#ffc7bd'
    const ok=batch.add(Math.floor(phase),(enemy.lane-worldLaneCenter())*laneWidth,hover,-enemy.z*depthScale,tall,enemyFacing(enemy.lane,playerLane,enemy.z),color,horizontal,locomotion)
    if(ok){farMembers.add(enemy);farCount++;if(key.startsWith('MaoshanEnemy'))themeEnemyCount++}
    return ok
  }

  function variantTint(e){if(e.boss||e.nest||e.small)return '#ffffff';return e.feeds>=2?'#e8a0ff':e.feeds===1?'#c69bff':e.rareHunt?'#e6a4ff':e.mutation==='晶化'?'#86e9ff':e.mutation==='狂暴'?'#ff9a83':e.mutation==='巨型'?'#edc18a':e.elite?'#ffd36a':(['#a6ff81','#ffc287','#ffac80','#a3bcff','#80ffd4','#e7a4ff','#ffe2a2','#ff9a7d','#ffffff','#8bd9ff','#8bffcb','#ffd477','#c0a2ff','#ffab86','#81ffe3'][e.kind]??'#ffffff')}
  function updateFusionTraits(actor,enemy,dead){
    const kinds=enemy.feedKinds;
    if(dead||!kinds?.length){if(actor.fusionDecor)actor.fusionDecor.visible=false;return}
    if(!actor.fusionDecor){actor.fusionDecor=new T.Group();for(let i=0;i<2;i++)actor.fusionDecor.add(new T.Mesh(fusionTraitGeometries[0],fusionTraitMaterials[0]));actor.root.add(actor.fusionDecor)}
    actor.fusionDecor.visible=true;
    for(let i=0;i<2;i++){const mesh=actor.fusionDecor.children[i],k=kinds[i];mesh.visible=k!=null;if(k==null)continue;
      const type=[2,9].includes(k)?0:[3,6,10].includes(k)?1:2;
      mesh.geometry=fusionTraitGeometries[type];mesh.material=fusionTraitMaterials[type];mesh.position.set((i===0?-1:1)*.27,.76,.14);mesh.scale.set(1.08,1.14,1);mesh.rotation.z=type===2?(i===0?.38:-.38):0;
    }
  }
  let themeState=null, themeEnemyCount=0;
  function availableThemeKey(candidate,classic){if(!candidate)return classic;battleAssets.preload(candidate);return battleAssets.ready(candidate)?candidate:classic}
  function drawEnemy(enemy, playerLane, time, timing, dead = false, quality='medium') {
    if(dead&&!enemy.boss&&!enemy.nest&&time-enemy.deathTime>=(adapters.deathBodyPose?.(enemy,0).duration??.58))return
    const { key:classicKey, height: tall, horizontal } = enemyAppearance(enemy)
    const key=availableThemeKey(enemyThemeKey(themeState,enemy),classicKey)
    // Conservative culling on a bounding sphere, not the screen-space label position.
    battlePosition(actorBounds.center, enemy.lane, enemy.z, tall*.55)
    actorBounds.radius=tall*1.65+1
    if (!viewFrustum.intersectsSphere(actorBounds)) return
    let gait=farSeeds.get(enemy)
    if(!gait){const seed=(++serial*.618)%1;gait={seed,phase:seed};farSeeds.set(enemy,gait)}
    const fast=[1,3,4,5].includes(enemy.kind)
    if(!dead)advanceEnemyGait(gait,enemy.walkSpeed,fast,timing.dt)
    if (!dead && !(enemy.feeds&&enemy.z<=1.12) && !enemy.feedCast && drawFar(enemy,key,tall,horizontal,playerLane,time,quality,gait)) return
    const actor = obtain(enemy, key)
    if (!actor) return
    if(key.startsWith('MaoshanEnemy'))themeEnemyCount++;
    actor.shadows?.(enemy.boss || enemy.z < .65)
    actor.separation = avoid(enemy, actor, timing)
    const bodyAge = time - (enemy.lastBodyHit ?? -100)
    const reaction = hitPulse(bodyAge,enemy.hitStrength ?? .5)
    const shieldFlash = Math.max(0, 1-(time-(enemy.lastShieldHit ?? -100))/.12)
    const age = dead ? time - enemy.deathTime : 0
    const meleeState=enemy.melee?.state, winding=meleeState==='windup', dashing=meleeState==='dash', recovering=meleeState==='recover'
    const attacking = Boolean(enemy.cast || enemy.rangedCast || winding || recovering) || time - (enemy.lastAttack ?? -100) < .35 || Boolean(enemy.impact)
    if (!dead && reaction > .15 && time >= actor.nextHitReaction) {
      actor.hitAnimationUntil = time + .19
      actor.nextHitReaction = time + .7
    }
    const stopped = enemy.nest || (enemy.boss && enemy.z <= (enemy.fixed ? .521 : .231))
    const motion = dead ? (actor.hasDeath?'death':'idle') : dashing ? 'run' : (enemy.cast || enemy.rangedCast || winding) ? 'idle' : attacking ? 'attack' : time < actor.hitAnimationUntil ? 'hit'
      : !enemy.boss && enemy.kind===3 ? (gait.moving?'fly':'hover') : stopped || !gait.moving ? 'idle' : enemy.kind === 6 ? 'crawl' : fast ? 'run' : 'walk'
    actor.recoilDepth = T.MathUtils.damp(actor.recoilDepth, dead ? 0 : Math.max(0, reaction) * (enemy.boss ? .0018 : .0045), 18, timing.dt)
    const visualDepth = enemy.z + actor.recoilDepth
    const locomotion=adapters.enemyLocomotion?.(enemy,time,quality,locomotionScratch)
    const hover = !dead?(locomotion?.lift??([3,4,5,14].includes(enemy.kind)&&!enemy.boss?.26+Math.sin(time*4+actor.sequence)*.14:0)):0
    battlePosition(actor.root.position, enemy.lane + actor.separation, visualDepth, hover)
    // 倒向远离镜头的方向：被击杀的怪物朝画面远端倒下，而不是朝镜头扑倒。
    if (dead) actor.root.position.y += Math.min(.09, age * .25) * tall * .12
    const deathScale=dead?(adapters.elasticDeath?.(age,enemy.boss||enemy.nest)??Math.max(.01,1-T.MathUtils.smoothstep(age,1.30,1.64))):1;
    actor.root.scale.set(horizontal*deathScale,tall*deathScale,horizontal*deathScale)
    updateFusionTraits(actor,enemy,dead)
    const destruction=dead&&adapters.deathBodyPose?.(enemy,age)
    if(destruction&&!enemy.boss&&!enemy.nest){actor.root.scale.set(horizontal*destruction.scale*destruction.width,tall*destruction.scale*destruction.height,horizontal*destruction.scale*destruction.width);actor.root.position.y+=destruction.lift}
    if (!dead || actor.start) {
      const heading = enemy.nest ? 0 : enemyFacing(enemy.lane + actor.separation, winding || dashing ? enemy.melee.lane : playerLane, enemy.z)
      actor.yaw = actor.start ? heading : T.MathUtils.lerp(actor.yaw, heading, 1 - Math.exp(-timing.dt * 8))
    }
    // 没有死亡骨骼动作的怪物向后仰倒（远离镜头），不要朝镜头正面扑倒。
    actor.root.rotation.set(dead && !actor.hasDeath ? chibiDeathTilt(age) : dead || attacking || dashing ? 0 : -reaction * (enemy.boss ? .035 : .10), actor.yaw, 0)
    if(destruction&&!enemy.boss&&!enemy.nest)actor.root.rotation.x=destruction.tilt
    let color = key.startsWith('MaoshanEnemy')&&!enemy.feeds&&!enemy.mutation&&!enemy.elite&&!enemy.rareHunt?'#ffffff':enemy.themeColor || variantTint(enemy)
    if (enemy.combatPhase >= 3) color = enemy.variant === 1 ? '#87d9ff' : '#ff9578'
    if (enemy.slow > 0) color = '#a0e2ff'
    if (winding || dashing || meleeState==='armed') color = '#ff9578'
    if (enemy.cast || enemy.impact) color = enemy.themeColor || (enemy.cast??enemy.impact).color
    if (enemy.rangedCast) color = enemy.kind === 6 ? '#d4a2ff' : '#ffb065'
    if (!winding && !dashing && meleeState!=='armed' && !enemy.rangedCast && !enemy.cast && !enemy.impact) {
      if (shieldFlash > .15) color = '#a9e8ff'
      if (reaction > .10) color = '#ffd2a0'
    }
    actor.color(color, dead || enemy.nest ? 0 : (color==='#ffffff'?0:enemy.feeds?.32:.20))
    actor.animationLag += timing.dt
    const interval = !enemy.boss && !dead ? (enemy.z > 1 ? (pressure < .83 ? .25 : .18) : enemy.z > .72 ? (pressure < .83 ? .15 : .10) : enemy.z > .40 ? .05 : pressure < .83 ? .033 : 0) : 0
    const distant = !enemy.boss && !dead && !enemy.rangedCast && !winding && !dashing && enemy.z > .72
    // Spread expensive far skeleton updates across frames, rather than updating an entire wave at once.
    const budget = pressure < .83 ? 12 : 24
    const due = actor.animationLag >= interval || dead || enemy.cast || enemy.rangedCast || winding || dashing || (!distant && actor.lastMotion!==motion)
    const speed = motion==='idle' || motion==='hover' ? 1 : dashing ? T.MathUtils.clamp((enemy.walkSpeed??1.8)/3.2,.28,1.65) : Math.max(.10,gait.rate)
    actor.phase = gait.phase
    const cast=enemy.cast??enemy.rangedCast??(winding?enemy.melee:null)
    const charge = cast ? 1-Math.max(0,cast.left/cast.total) : 0
    const release = dead ? 0 : enemy.impact ? Math.max(0,Math.min(1,enemy.impact.left/.3)) : (enemy.kind===3||enemy.kind===6) ? Math.max(0,1-(time-(enemy.lastAttack??-100))/.25) : 0
    const target=bodyPoseTargets(motion,actor.phase,charge,release,dashing,dead,actor.poseTarget)
    chibiMotion(target,enemy.kind,gait.moving,gait.phase,charge,release,winding,Boolean(enemy.rangedCast),dead,enemy.boss,enemy.nest)
    if(!dead&&!enemy.boss&&!enemy.nest&&enemy.kind===10)target.lift+=.045*Math.sin(time*3+gait.seed*6)
    const life=adapters.lifePose?.(enemy,time,gait.phase,gait.moving,quality,actor.lifePose??={})
    if(life){target.pitch=Math.max(-.25,Math.min(.28,target.pitch+life.pitch));target.roll=Math.max(-.11,Math.min(.11,target.roll+life.roll));target.lift=Math.max(-.02,Math.min(.18,target.lift+life.lift));target.squash=Math.max(.82,Math.min(1.16,target.squash+life.squash));if(!enemy.boss&&!enemy.nest&&!dead)target.width=Math.max(.95,Math.min(1.08,1/Math.sqrt(target.squash)))}
    // Tiny visual compression, never override attack anticipation or move collision bounds.
    if(!dead&&!attacking&&!dashing&&!enemy.nest){target.pitch+=reaction*(enemy.boss?.018:.055);const v=(adapters.elasticImpact?.(bodyAge,enemy.hitStrength??.5)??reaction)*(enemy.boss?.035:.17);target.squash=Math.max(.78,Math.min(1.19,target.squash-v));target.width=Math.max(.91,Math.min(1.13,target.width+v*.55))}
    const { position, rotation, scale } = actor.pose
    const poseDt=timing.dt
    rotation.x=T.MathUtils.damp(rotation.x,target.pitch,11,poseDt)
    rotation.z=T.MathUtils.damp(rotation.z,target.roll,13,poseDt)
    position.y=T.MathUtils.damp(position.y,target.lift,14,poseDt)
    scale.y=T.MathUtils.damp(scale.y,target.squash,14,poseDt)
    scale.x=scale.z=T.MathUtils.damp(scale.x,target.width,14,poseDt)
    // Body transforms only; never move enemy.lane/z or the collision box.
    // Roll around the normalized model's middle rather than burying its feet in the road.
    actor.rolling=false;position.z=0;
    if(locomotion&&!dead&&!enemy.boss&&!enemy.nest){
      if(locomotion.mode==='roll'&&gait.moving){
        actor.rolling=true;rotation.x=locomotion.turn;rotation.z=0;
        scale.y=locomotion.squash;scale.x=scale.z=locomotion.width;
        position.y=.58-.5*scale.y*Math.cos(locomotion.turn);
        position.z=-.5*scale.y*Math.sin(locomotion.turn);
      }else if(locomotion.mode!=='warning'){
        rotation.x=target.pitch+locomotion.pitch;rotation.z=target.roll+locomotion.bank;
        scale.y=Math.max(.78,Math.min(1.22,target.squash*locomotion.squash));
        scale.x=scale.z=Math.max(.92,Math.min(1.12,target.width*locomotion.width));
      }else{rotation.x=target.pitch;rotation.z=target.roll;position.y=target.lift;scale.y=target.squash;scale.x=scale.z=target.width}
    }
    if (actor.start || (timing.dt > 0 && due && (!distant || distantAnimationUpdates < budget || actor.animationLag > .5))) {
      if (distant) distantAnimationUpdates++
      actor.animate(motion, actor.start && dead ? Math.max(0, age) : Math.max(0,actor.animationLag), dead || attacking || stopped ? 1 : speed,
        actor.start && !dead ? gait.phase : 0)
      actor.lastMotion=motion
      actor.animationLag = actor.start && distant ? -(actor.sequence % 7) * .012 : 0
    }
    actor.start = false
  }

  // 车队座位：车与机甲占两格长度，人物一格；主角固定走在最前面。
  const spot = (offset, vehicle) => ({ x: (offset?.x ?? 0) * (vehicle ? 1.16 : 1),
    z: .034 - ((offset.z * 1.08) + .63 + (vehicle ? .28 : 0)) / depthScale })

  function drawSquad(state, time, timing, roadTime, quality) {
    const distance = adapters.roadDistance(roadTime)
    const advance = distance - previousSquadDistance
    const sideways = (state.x - previousSquadX) * laneWidth
    previousSquadDistance = distance
    previousSquadX = state.x
    const forwardSpeed = !timing.fresh && timing.dt > 0 ? Math.max(0, advance / timing.dt) : 0
    const lateralVelocity = Number.isFinite(state.laneVelocity) ? state.laneVelocity*laneWidth : !timing.fresh && timing.dt > 0 ? sideways/timing.dt : 0
    const lateralSpeed = Math.abs(lateralVelocity)
    const roster=squadVisuals.update(state,time)
    const display=[{id:slots[0],type:state.heroRide?4:0,phase:'active'},
      ...roster.active.map(e=>({id:e,type:e.type,phase:'active'})),
      ...roster.pending.map(e=>({id:e,type:e.type,phase:'arriving',progress:1-(e.batch.at-time)/Math.max(.001,Math.min(.55,e.batch.at-(e.batch.issuedAt??e.batch.at-.55)))})),
      ...roster.exits.map(e=>({id:e.id,type:e.type,phase:'leaving',progress:(time-e.at)/.8}))]
    for(let i=1;i<slots.length;i++)slots[i]=display[i]?.id??null
    let cursor = 1
    for (let i = 0; i < display.length; i++) {
      const item=display[i], isHero=i===0, type=item.type, traveling=item.phase!=='active'
      const tank = type === 4, vehicle = tank || type === 5
      const evolved = item.phase==='leaving' ? Boolean(actors.get(item.id)?.squadEvolved) : vehicle && state.army[type] >= 3
      const classicKey = tank && evolved ? 'Vehicle_Truck_Armored' : unitModels[type] ?? heroModels[state.role]
      const baseKey=availableThemeKey(isHero?(vehicle?null:heroThemeKey(state)):supportThemeKey(state,type,evolved),classicKey)
      const themedHero=baseKey.startsWith('MaoshanHero'),themedSupport=baseKey.startsWith('MaoshanSupport')
      const actor = obtain(item.id, baseKey)
      if (!actor) continue
      actor.squadEvolved=evolved
      actor.contactVehicle=vehicle
      if(isHero&&!vehicle&&!themedHero){actor.identityParts=updateHeroIdentity(actor,state.role,quality,state.outfitTier);actor.funParts=updateFunCostume(actor,state.funCostume??0,state.role,true);if(actor.heroIdentity)actor.heroIdentity.visible=!state.funCostume}
      squadContacts.push(actor)
      let position
      if (isHero) position = { x: 0, z: .045 }
      else {
        const rowOffset = adapters.formationOffset(state, cursor - 1, Math.max(1, item.phase==='active'?roster.active.length:roster.active.length+roster.pending.length))
        position = spot(rowOffset, vehicle)
        if (state.heroRide) position.z -= .036
        cursor++
      }
      if(item.phase==='leaving'&&Number.isFinite(actor.exitX)){position.x=actor.exitX;position.z=actor.exitZ}
      else if(item.phase==='leaving'){actor.exitX=actor.offsetX??position.x;actor.exitZ=actor.offsetZ??position.z;position.x=actor.exitX;position.z=actor.exitZ}
      else {actor.exitX=undefined;actor.exitZ=undefined}
      const travel=traveling?supportTravel(item.phase,item.progress,item.id.side):{x:0,z:0}
      const x = position.x+travel.x, z = position.z+travel.z
      if (actor.start) {
        actor.offsetX = x
        actor.offsetZ = z - (isHero || traveling ? 0 : .025)
      }
      const ease = traveling ? 1 : 1 - Math.exp(-timing.dt * 6.5)
      actor.offsetX = T.MathUtils.lerp(actor.offsetX, x, ease)
      actor.offsetZ = T.MathUtils.lerp(actor.offsetZ, z, ease)
      battlePosition(actor.root.position, state.x + actor.offsetX / laneWidth, actor.offsetZ)
      const equipped=adapters.units[type]?.weapon ?? state.weapon
      const shot=adapters.visualShot(state,isHero?0:type,isHero?state.weapon:equipped)
      const pose=adapters.combatPose(isHero?state.role:4,equipped,shot,time,forwardSpeed,lateralVelocity,traveling,vehicle,actor.combatPose??={})
      const recoil=pose.recoil
      // Lean with physical lateral velocity, not target distance: no abrupt lean on input or reversal.
      const turn=T.MathUtils.clamp(lateralVelocity/8,-1,1)
      const heading = -turn * .20
      const gait=squadGait(forwardSpeed,lateralSpeed,!actor.start&&actor.squadStrafing,actor.squadGait??={})
      actor.squadStrafing=gait.strafing
      actor.squadRate=actor.start?gait.rate:T.MathUtils.damp(actor.squadRate,gait.rate,12,timing.dt)
      const targetRoll=pose.roll+(pose.idleRoll??0)+(traveling?item.id.side*.045*Math.sin(Math.PI*Math.max(0,Math.min(1,item.progress))):0)
      actor.squadRoll=actor.start?targetRoll:T.MathUtils.damp(actor.squadRoll,targetRoll,15,timing.dt)
      const targetYaw=(isHero?heroWeaponYaw(turn,vehicle):Math.PI+heading)+(traveling?item.id.side*(item.phase==='leaving'?-1.8:.48):0)
      actor.squadYaw=actor.start?targetYaw:T.MathUtils.damp(actor.squadYaw,targetYaw,10,timing.dt)
      actor.squadPitch=actor.start?pose.pitch:T.MathUtils.damp(actor.squadPitch,pose.pitch,22,timing.dt)
      actor.root.rotation.set(actor.squadPitch, actor.squadYaw, actor.squadRoll)
      // Integrated visual stride; no time*speed jump on lane reversal. Keep offset small.
      actor.squadPhase=(actor.squadPhase+timing.dt*actor.squadRate*pose.rate)%1
      const travelLift=traveling&&!vehicle?.065*Math.sin(Math.PI*Math.max(0,Math.min(1,item.progress))):0
      actor.pose.position.y=T.MathUtils.damp(actor.pose.position.y,pose.bob*Math.abs(Math.sin(actor.squadPhase*Math.PI*2))+(pose.idleLift??0)+travelLift,16,timing.dt)
      actor.pose.scale.y=T.MathUtils.damp(actor.pose.scale.y,pose.idleScale??1,12,timing.dt)
      actor.root.scale.setScalar((isHero ? 1.68 : tank ? (evolved ? 1.60 : 1.25) : type === 5 ? (evolved ? 2.65 : 1.98) : 1.46) * (vehicle && isHero ? 1.12 : 1))
      actor.color(themedHero||themedSupport?'#ffffff':(isHero&&state.heroEpic?['#25f1bd','#ffad40','#b67aff','#30caff'][state.role]:isHero&&(skinTints[state.skin]??heroIdentityTints[state.role])) || (evolved ? '#ffdc93' : squadTints[type]), isHero ? state.heroEpic?.23:.07 : 0)
      // 每个兵种独立使用实际装备；不能被其他单位的旧弹道改变。
      if (!vehicle && (!actor.start || actor.weaponIndex == null) && actor.weaponIndex !== equipped) setWeapon(actor, equipped, 0, true)
      if (actor.start || timing.dt > 0) {
        const motion = traveling ? (vehicle ? 'run' : 'armed') : vehicle ? (type === 5 && recoil > .4 ? 'attack' : isHero ? 'armed' : 'run')
          : pose.staff&&gait.marching?'armedWalk':gait.motion
        actor.animate(motion, timing.dt, traveling ? 1.2 : vehicle ? .96 : actor.squadRate*pose.rate, actor.start ? (i * .271) % 1 : 0)
      }
      if (!vehicle) {setWeapon(actor, equipped, recoil, pose.left, pose);applyWeaponQuality(actor,isHero?state.quality:0,isHero&&state.heroEpic?state.role:-1,isHero?state.weaponLevel:0);actor.themeWeapon=applyThemeWeapon(actor,state)}
      if(isHero&&!vehicle&&state.funCostume)actor.costumeFit=fitCostumeClearance(actor);
      else if(isHero)actor.costumeFit=null;
      actor.start = false
    }
    const hero = actors.get(slots[0])
    const flash=hero?.combatPose?.flash??0
    lights.intensity = 0
    if (flash > 0 && hero?.seen === generation) {
      const gun = hero.combatPose.left ? hero.secondWeapon ?? hero.weapon : hero.weapon
      if (gun && !state.heroRide && hero.weaponIndex===state.weapon) {
        gun.localToWorld(lights.position.copy(hero.muzzleLocal))
        const shot=adapters.visualShot(state,0,state.weapon)
        const visual=adapters.weaponVisualProfile(state.weapon,0,shot?.quality,shot?.level)
        lights.color.set(visual.core)
        lights.intensity = flash * visual.muzzle * (1+.24*(visual.rank||0))
      } else if (state.heroRide) {
        hero.root.localToWorld(lights.position.set(0, .81, .88))
        lights.color.set("#ffc886")
        lights.intensity = flash * 4.5
      }
    }
  }

  function resetRun() {
    possibilityHero.reset()
    for (const id of actors.keys()) release(id, false)
    for (const pool of pools.values()) for (const actor of pool) actor.dispose()
    pools.clear()
    pooledActors = 0
    bins.clear()
    squadVisuals.reset()
    farMembers=new WeakSet();farSeeds=new WeakMap()
    lights.intensity = 0
    serial = 0
  }

  function startBloom() {
    if (composer) return
    composer = new EffectComposer(gl)
    composer.addPass(new RenderPass(scene, view.camera))
    bloomPass = new UnrealBloomPass(new T.Vector2(width, height), .48, .55, .82)
    composer.addPass(bloomPass)
    composer.addPass(new OutputPass())
    composer.setPixelRatio(scale)
    composer.setSize(width, height)
  }

  function animatedCount(){let n=0;for(const actor of actors.values())if(actor.animated)n++;return n}

  function suspendTiming(){lastFrame=undefined;perfCount=totalCost=longFrames=stableWindows=0;gpuTimer.reset(lost)}

  function render(state, time, active = true) {
    if (lost) return
    const started = performance.now()
    const settings = globalThis.rampageGraphics
    const selectedQuality = settings?.preset??styles[settings?.scale ?? 1]??'medium'
    const requested = Math.min(globalThis.devicePixelRatio || 1, settings?.scale ?? 1)
    const targetFps = settings?.fps || 60
    const graphicsKey=selectedQuality+':'+targetFps
    if(graphicsKey!==previousGraphicsKey){previousGraphicsKey=graphicsKey;pressure=1;suspendTiming()}
    const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight)
    if (!active) suspendTiming()
    if (active) {
      gpuTimer.poll()
      if (lastFrame !== undefined) { const elapsed=started-lastFrame; totalCost += Math.min(250,elapsed); if(elapsed>1000/targetFps*1.5)longFrames++; perfCount++ }
      lastFrame = started
    }
    if (perfCount >= 45) {
      const average = totalCost / perfCount
      const budget = 1000 / targetFps
      if(state){
        const timing=gpuTimer.stats()
        const next=nextRenderPressure(pressure,stableWindows,{average,budget,longFrames,cpuMs:renderCost,gpuMs:timing.gpuSamples>=3?timing.gpuMs:null})
        pressure=next.pressure;stableWindows=next.stableWindows
      }else stableWindows=0
      perfCount = totalCost = longFrames = 0
    }
    const quality = adaptiveQuality(selectedQuality,pressure)
    renderEnemyCount=state?.enemies.length??0
    const wantsBloom = allowBloom(quality,settings?.bloom,pressure)
    // Preserve edge definition before sacrificing resolution; high is a clarity-first preset.
    scale = adapters.renderScaleBudget(w,h,requested,settings?.pixels) * Math.max(selectedQuality==='high'?.90:selectedQuality==='medium'?.85:.62,pressure)
    if (w !== width || h !== height || renderedSize !== scale) {
      width = w; height = h; renderedSize = scale; bufferResizes++
      gl.setDrawingBufferSize(w, h, scale)
      // EffectComposer.setPixelRatio itself calls setSize. Avoid duplicate target allocations.
      if(composer){if(composer._pixelRatio!==scale)composer.setPixelRatio(scale);if(composer._width!==w||composer._height!==h)composer.setSize(w,h)}
    }
    const timing = view.update(state, time, w, h, state?adapters.combatShake?.(state,time)??0:0)
    cameraBlinkOffset=state?timing.follow-(state.x-worldLaneCenter())*.16:0
    if (timing.fresh) resetRun()
    possibilityHero.restore()
    generation++
    viewProjection.multiplyMatrices(view.camera.projectionMatrix,view.camera.matrixWorldInverse)
    viewFrustum.setFromProjectionMatrix(viewProjection)
    farCount=0;for(const batch of farBatches.values())batch.clear()
    distantAnimationUpdates = 0
    const shadows = quality === 'high'
    if (gl.shadowMap.enabled !== shadows) {
      gl.shadowMap.enabled = shadows
      const materials=new Set();scene.traverse(node=>{if(node.isMesh&&node.material)for(const m of Array.isArray(node.material)?node.material:[node.material])materials.add(m)});for(const m of materials)m.needsUpdate=true
    }
    const roadTime = state ? time - state.lockedTime : time
    const bossActive=Boolean(state?.enemies.some(e=>e.fixed&&!e.dead))
    const atmosphere = world.update(state?.world ?? adapters.selectedWorld(), roadTime, quality, {time,active:state?.weatherActive,locked:!state||bossActive,boss:bossActive,maoshan:themeTown(state)})
    themeState=state;themeEnemyCount=0;
    buildBins(state)
    squadContacts.length=0
    if (state) {
      drawSquad(state, time, timing, roadTime, quality)
      for (const enemy of state.enemies) if (!enemy.dead) drawEnemy(enemy, state.x, time, timing, false, quality)
      for (const enemy of state.defeated) drawEnemy(enemy, state.x, time, timing, true, quality)
      for (const item of state.loot) {
        if (item.dead) continue
        const box = obtain(item, 'Chest')
        if (!box) continue
        battlePosition(box.root.position, item.lane, item.z)
        box.root.scale.setScalar(item.rescue ? 1.05 : .66)
        box.root.rotation.set(0, Math.PI, 0)
        box.color(item.trap ? '#ff4864' : item.rescue ? '#bdf4e4' : '#ffdb9d')
      }
    }
    const labActor=state?actors.get(slots[0]):null;
    possibilityHero.update(labActor,state,time,timing,quality,Boolean(state&&heroThemeKey(state)&&labActor?.seen===generation));
    for (const [id, actor] of actors) if (actor.seen !== generation) release(id)
    let farTriangles=0,farOriginalTriangles=0;
    for(const batch of farBatches.values()){batch.flush();const counts=batch.triangleCounts();farTriangles+=counts.actual;farOriginalTriangles+=counts.original}
    effects.update(state, time, quality, lights,squadContacts)
    gl.info.reset()
    if(active)gpuTimer.begin()
    try{
      if (wantsBloom) {
        startBloom()
        composer.render(timing.dt)
      } else gl.render(scene, view.camera)
    }finally{if(active)gpuTimer.end()}
    renderCost += (performance.now() - started - renderCost) * .05
    const equippedHero=state&&!state.heroRide?actors.get(slots[0]):null;
    report = { possibilityHero:possibilityHero.stats(), theme:runTheme(state),themeTown:themeTown(state),themeWeapon:equippedHero?.themeWeapon?equippedHero.weaponIndex:null,themeSupportCount:squadContacts.filter(a=>a.key.startsWith('MaoshanSupport')).length,themeHero:Boolean(equippedHero?.key.startsWith('MaoshanHero')),themeHeroKey:equippedHero?.key??null,themeEnemyCount,funCostume:equippedHero?.funCostumeId??0,funParts:equippedHero?.funParts??0,costumeFit:equippedHero?.costumeFit??null,heroIdentity:equippedHero?.heroIdentity?{role:state.role,parts:equippedHero.identityParts,tier:state.outfitTier??0}:null, heroEquipment:equippedHero?.weapon?{index:equippedHero.weaponIndex,quality:equippedHero.weaponQuality,rank:equippedHero.weaponRank,extent:equippedHero.weaponExtent,yaw:equippedHero.squadYaw,parts:equippedHero.weapon.getObjectByName('weapon-ornament')?.children.length??0}:null, engine: 'three-webgl2', quality, backdrop: atmosphere.profile, twilight: atmosphere.twilight, visibleProps:atmosphere.visibleProps, weatherCount:atmosphere.weatherCount, weatherName:atmosphere.weatherName, worldAccents:atmosphere.accentCount,streetInstances:atmosphere.streetInstances,streetBatches:atmosphere.streetBatches,bossAtmosphere:atmosphere.bossMix,
      frame: generation, calls: gl.info.render.calls, triangles: gl.info.render.triangles,
      playerTrailCount:effects.playerTrailCount,hostileCoreCount:effects.hostileCoreCount,gateCount:effects.gateCount,warningCount:effects.warningCount,gateShardCount:effects.gateShardCount,deathFragmentCount:effects.deathFragmentCount,objects: actors.size + effects.count + farCount, enemies: state?.enemies.length ?? 0, bloom: wantsBloom, shadows,
      frameCpuMs: renderCost, ...gpuTimer.stats(), bufferResizes, selectedQuality, scale, pressure, bufferWidth:canvas.width,bufferHeight:canvas.height, instanced: true, geometries: gl.info.memory.geometries, textures: gl.info.memory.textures,
      animated: animatedCount(), pooledActors, activeActors:actors.size,farBatchCount:farBatches.size,cameraBlinkOffset,farInstanced:farCount,farTriangles,farOriginalTriangles,distantAnimationUpdates, ...battleAssets.stats() }
  }

  canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); lost = true; possibilityHero.reset(); gpuTimer.reset(true) })
  canvas.addEventListener('webglcontextrestored', () => { lost = false; gpuTimer=createGpuTimer(context);suspendTiming();renderedSize=0 })
  return {
    render,
    readiness: battleModelReadiness,
    suspendTiming,
    project: view.project,
    projectHero(state) {
      const actor=actors.get(slots[0]);
      const height=(actor?.root.scale.y??(state.heroRide?1.88:1.68))*(actor?.pose.scale.y??1)+(actor?.pose.position.y??0)+.18;
      return view.project(state.x+(actor?.offsetX??0)/laneWidth,actor?.offsetZ??.045,height)
    },
    auraAnchors(state) {
      const actor=actors.get(slots[0]);if(!actor||actor.seen!==generation)return null;
      const root=actor.root, lane=root.position.x/laneWidth+worldLaneCenter(),z=-root.position.z/depthScale;
      const h=root.scale.y*(actor.pose.scale.y+actor.pose.position.y);
      const gun=actor.combatPose?.left?actor.secondWeapon??actor.weapon:actor.weapon;
      let weapon=null;
      if(gun&&!state.heroRide&&actor.weaponIndex===state.weapon&&actor.muzzleLocal){
        gun.localToWorld(auraPoint.copy(actor.muzzleLocal));
        weapon=view.project(auraPoint.x/laneWidth+worldLaneCenter(),-auraPoint.z/depthScale,auraPoint.y)
      }
      return {foot:view.project(lane,z,0),head:view.project(lane,z,h),middle:view.project(lane,z,h*.52),weapon}
    },
    projectEnemy(enemy) {
      const actor=actors.get(enemy),shape=enemyAppearance(enemy);
      const anchor=actor?view.project(actor.root.position.x/laneWidth+worldLaneCenter(),-actor.root.position.z/depthScale,actor.root.position.y+actor.root.scale.y*(actor.pose.scale.y+actor.pose.position.y)+.25):view.project(enemy.lane,enemy.z,shape.height+.25);
      const label=actor?.rolling?view.project(enemy.lane,enemy.z,shape.height*1.05+.25):anchor;
      return {...label,bodyWidth:shape.horizontal,bodyHeight:shape.height,baseHeight:shape.baseHeight,modelKey:actor?.key??null}
    },
    stats: () => report,
    get lost() { return lost },
    worldEffects: true,
  }
}
