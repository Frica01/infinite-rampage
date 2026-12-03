import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PerspectiveCamera, Vector3 } from 'three'

const view = await import('../battle-view.mjs').catch(error => {
  if (error.code !== 'ERR_MODULE_NOT_FOUND') throw error
  return {}
})

test('战斗坐标、画布投影与三维透视使用同一个相机', () => {
  assert.equal(typeof view.createBattleView, 'function')
  const battle = view.createBattleView()
  assert(battle.camera instanceof PerspectiveCamera)
  battle.update({ team: 1, x: 0, enemies: [] }, 0, 1280, 720)
  const near = battle.project(1, 0.06, 1)
  const far = battle.project(1, 1.18, 1)
  const position = view.battlePosition(new Vector3(), 1, 0.06, 1).project(battle.camera)
  // Equivalent projection paths can differ by a few floating-point ULPs.
  assert(Math.abs(near.x - (position.x + 1) * 640) < 1e-9)
  assert(Math.abs(near.y - (1 - position.y) * 360) < 1e-9)
  assert(near.x > far.x && near.y > far.y && near.k > far.k)
  battle.update({team:1,x:.5,enemies:[]},0,1280,720)
  assert(Math.abs(battle.project(.5,.06).x-640)<1e-8)
})

test('换道平滑跟随，重新开局清除上局的镜头偏移', () => {
  assert.equal(typeof view.createBattleView, 'function')
  const battle = view.createBattleView()
  const state = { team: 1, x: .5, enemies: [] }
  battle.update(state, 0, 1280, 720)
  state.x = 1
  const { dt } = battle.update(state, 1 / 60, 1280, 720)
  assert(dt > 0)
  assert(battle.camera.position.x > 0 && battle.camera.position.x < 1)
  battle.update({ team: 1, x: .5, enemies: [] }, 0, 720, 1280)
  assert.equal(battle.camera.position.x, 0)
  assert(Math.abs(battle.project(.5, 0.06).x-360)<1e-8)
})

test('单次换道时主角在画面上连续向目标移动', () => {
  const battle = view.createBattleView()
  const state = { team: 1, x: 0, enemies: [] }
  battle.update(state, 0, 1280, 720)
  let previous = battle.project(0, .045, .8).x
  for (let frame = 1; frame <= 60; frame++) {
    state.x += (1 - state.x) * (15 / 60)
    battle.update(state, frame / 60, 1280, 720)
    const x = battle.project(state.x, .045, .8).x
    assert(x >= previous - .01, `第 ${frame} 帧主角回滑了 ${(previous - x).toFixed(2)} 像素`)
    previous = x
  }
  assert(previous > battle.project(0,.045,.8).x + 20)
})

test('旋转后的路边资产包围盒保留可通行道路', () => {
  assert.equal(typeof view.roadsideCenter, 'function')
  assert.equal(view.roadsideCenter(-1, 4.9, { min: { x: -3 }, max: { x: 6 } }), -11.275)
  assert.equal(view.roadsideCenter(1, 4.9, { min: { x: -3 }, max: { x: 6 } }), 8.275)
  assert.equal(view.roadsideCenter(1, 8, { min: { x: -1 }, max: { x: 1 } }), 8)
})

test('四个战区有独立天际线，战斗推进时平滑改变同一战区的环境光', async () => {
  const world = await import('../battle-world.mjs')
  assert.equal(typeof world.battleAtmosphere, 'function')
  const entries = [0, 1, 2, 3].map(index => world.battleAtmosphere(index, 0))
  assert.equal(new Set(entries.map(entry => entry.profile)).size, 4)
  assert.equal(new Set(entries.map(entry => entry.fog.getHex())).size, 4)
  const early = entries[0], midpoint = world.battleAtmosphere(0, 32)
  const next = world.battleAtmosphere(0, 32.1)
  assert.notEqual(early.fog.getHex(), midpoint.fog.getHex())
  assert.equal(midpoint.profile, early.profile)
  assert(Math.abs(midpoint.fog.r - next.fog.r) < .005)
})

test('怪物靠近时面向玩家，道路纹理和路标同向滚动', async () => {
  const axis = new Vector3(0, 1, 0)
  for (const [lane, playerLane] of [[0, 0], [1, -1], [-1, 1]]) {
    const enemy = view.battlePosition(new Vector3(), lane, .28)
    const player = view.battlePosition(new Vector3(), playerLane, .045)
    const targetDirection = player.sub(enemy).normalize()
    const front = new Vector3(0, 0, 1).applyAxisAngle(axis, view.enemyFacing(lane, playerLane, .28))
    assert(front.z > .8 && front.dot(targetDirection) > .99)
  }
  const world = await import('../battle-world.mjs')
  assert(Math.abs(world.roadTextureOffset(150)-21)<1e-9)
})

test('常驻路标只占用车道分隔线，滚动接缝连续', async () => {
  const world = await import('../battle-world.mjs')
  const laneDashes = world.buildRoadMarkings()
  assert(Array.isArray(laneDashes), '常驻路标应只包含车道虚线')
  assert.deepEqual([...new Set(laneDashes.map(([x]) => x))], [-2.15,0,2.15])
  const firstLine = laneDashes.filter(([x]) => x === -2.15)
  assert.equal(firstLine[0][2] - firstLine[1][2], 3)
  const span=world.roadSpan();assert.equal(span.far,-4.5*48);assert.equal(span.near,50);assert.equal(span.width,2.15*4.19);assert(firstLine.some(([, ,z])=>z<-1.65*48));assert(firstLine.every(([, , z])=>z-.575>=span.far&&z+3+.575<=span.near));
  assert(firstLine.length>=85&&firstLine.length<=90); // fixed, extended instance budget
  assert(laneDashes.length<=270);
})
