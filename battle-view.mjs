import { MathUtils, PerspectiveCamera, Matrix4, Vector3 } from 'three'
import { impactCameraOffset, battleFramingTargets } from './cartoon-style.mjs'
import { blinkCameraLane } from './gpu-performance.mjs'

export const laneWidth = 2.15
export const depthScale = 48
export const worldLaneCount=()=>4
export const worldLaneCenter=()=>.5
export const worldLaneX=lane=>(lane-worldLaneCenter())*laneWidth

export function battlePosition(target, lane, depth, height = 0) {
  return target.set(worldLaneX(lane), height, -depth * depthScale)
}

// 道路远端在世界 -Z 方向，怪物的模型正面 +Z 朝近端。
export function enemyFacing(lane, playerLane, depth) {
  const dx = (playerLane - lane) * laneWidth
  const dz = Math.max(1.7, (depth - .045) * depthScale)
  return MathUtils.clamp(Math.atan2(dx, dz), -.62, .62)
}

export function roadsideCenter(side, distance, bounds) {
  const innerExtent = side > 0 ? -bounds.min.x : bounds.max.x
  return side * Math.max(distance, 4.2 + worldLaneCenter()*laneWidth + innerExtent)
}

// One view-projection matrix per frame, instead of two matrix transforms per label.
export function projectBattlePoint(m, view, lane, depth, y, width, height, near) {
  const x = worldLaneX(lane), z = -depth * depthScale
  const cameraDepth = -(view[2]*x + view[10]*z + view[14])
  const w = m[3]*x + m[7]*y + m[11]*z + m[15]
  const nx = (m[0]*x + m[4]*y + m[8]*z + m[12]) / w
  const ny = (m[1]*x + m[5]*y + m[9]*z + m[13]) / w
  const nz = (m[2]*x + m[6]*y + m[10]*z + m[14]) / w
  return { x:(nx+1)*width/2, y:(1-ny)*height/2,
    k:10/Math.max(near,cameraDepth), visible:cameraDepth>near && nz<=1 }
}

export function createBattleView() {
  const camera = new PerspectiveCamera(49, 1, 0.2, 350)
  const clipMatrix = new Matrix4()
  const target = new Vector3()
  let state, previousTime, width, height
  let spread = 0, bossFraming = 0, shake = 0
  const framing = {}

  function update(next, time, w, h, heavyShake=0) {
    const fresh = state !== next || previousTime === undefined || time < previousTime
    const dt = fresh ? 0 : Math.min(0.12, time - previousTime)
    state = next
    previousTime = time
    width = w
    height = h
    const locked = next?.enemies.some(enemy => enemy.fixed && !enemy.dead)
    const easing = fresh ? 1 : 1 - Math.exp(-dt * 5)
    // 战斗坐标已平滑换道，同步跟随可避免角色到达后又被镜头拉回。
    const follow = ((next?blinkCameraLane(next,time):worldLaneCenter())-worldLaneCenter()) * 0.16
    const aspect = w / h
    battleFramingTargets(next?.team ?? 1, aspect, locked, framing)
    spread = MathUtils.lerp(spread, framing.spread, easing)
    bossFraming = MathUtils.lerp(bossFraming, framing.boss, easing)
    shake = fresh || !next ? 0 : impactCameraOffset(time - (next.lastImpact ?? -100), shake, dt)
    const portraitDistance = framing.portrait+Math.max(.5,2.8/Math.max(.45,aspect)-2)
    camera.position.set(follow, 9.2 + spread + shake + Math.max(-.026,Math.min(.026,heavyShake)) + portraitDistance * 0.65, 7.8 + spread + bossFraming + portraitDistance)
    target.set(follow, 0.5 + bossFraming * 0.6, -12.8 - bossFraming * 3)
    const experiment=globalThis.rebirthCameraSpec?.(w,h)
    if(experiment){
      // Fixed, world-aligned framing keeps all projected lane boundaries stable.
      camera.position.set(0,experiment.y,experiment.z)
      target.set(0,experiment.y-experiment.sin,experiment.z-experiment.cos)
    }
    camera.lookAt(target)
    const fov=experiment?.fov??49
    if(camera.aspect !== aspect||camera.fov!==fov){camera.aspect = aspect;camera.fov=fov;camera.updateProjectionMatrix()}
    camera.updateMatrixWorld()
    clipMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    return { dt, fresh, follow:experiment?0:follow }
  }

  function project(lane, depth, heightAboveGround = 0) {
    return projectBattlePoint(clipMatrix.elements, camera.matrixWorldInverse.elements,
      lane, depth, heightAboveGround, width, height, camera.near)
  }

  return { camera, update, project }
}
