import assert from 'node:assert/strict'
import { createReadStream } from 'node:fs'
import { mkdir, stat, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, resolve, sep } from 'node:path'
import { chromium } from 'playwright-core'

const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.glb': 'model/gltf-binary' }
const directory = resolve('dist')
const evidence = resolve(process.env.RAMPAGE_BROWSER_EVIDENCE || 'tests/v22-alpha2')
const errors = []
const frames = []
await mkdir(evidence, { recursive: true })
const server = createServer(async (request, response) => {
  const path = resolve(directory, '.' + new URL(request.url, 'http://localhost').pathname.replace(/^\/$/, '/index.html'))
  if (!path.startsWith(directory + sep)) { response.writeHead(403).end(); return }
  try {
    const file = await stat(path)
    if (!file.isFile()) { response.writeHead(404).end(); return }
    response.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream' })
    createReadStream(path).pipe(response)
  } catch { response.writeHead(404).end() }
})
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
const origin = 'http://127.0.0.1:' + server.address().port
let browser
try {
  browser = await chromium.launch({ channel: 'chrome', headless: true, ignoreDefaultArgs: ['--enable-unsafe-swiftshader', '--mute-audio'] })
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  page.on('pageerror', error => errors.push('pageerror ' + error.message))
  page.on('console', message => { if (message.type() === 'error') errors.push('console ' + message.text()) })
  await page.addInitScript(() => {
    localStorage.setItem('rampage-v01', JSON.stringify({ training: 0, coins: 0 }))
    window.__debugWeapon = true
  })
  await page.goto(origin)
  await page.waitForFunction(() => window.__battleRenderStats?.engine === 'three-webgl2', undefined, { timeout: 20000 })
  const gpu = await page.evaluate(() => {
    const gl = document.getElementById('scene3d').getContext('webgl2')
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    return { vendor: ext && gl.getParameter(ext.UNMASKED_VENDOR_WEBGL), renderer: ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) }
  })
  assert(gpu.renderer && !/swiftshader|llvmpipe|software/i.test(gpu.renderer), JSON.stringify(gpu))
  await page.screenshot({ path: resolve(evidence, '00-lobby.png') })

  // 光幕入场：生成于远景并淡入，逐步接近，最后穿过后结算。
  await page.locator('#endless').click()
  await page.evaluate(() => { s.gate = .05 })
  await page.waitForFunction(() => s.gates.length === 1 && s.gates[0].z > .44, undefined, { timeout: 8000 })
  const spawned = await page.evaluate(() => ({ t: +s.t.toFixed(2), z: +s.gates[0].z.toFixed(3), reveal: +s.gates[0].reveal.toFixed(3) }))
  assert(spawned.reveal < .35)
  assert(spawned.z > .44)
  frames.push(spawned)
  await page.screenshot({ path: resolve(evidence, '01-gate-spawn.png') })
  let shot = 2
  while (shot <= 8) {
    await page.waitForTimeout(650)
    const state = await page.evaluate(() => s.gates[0] ? { t: +s.t.toFixed(2), z: +s.gates[0].z.toFixed(3), reveal: +s.gates[0].reveal.toFixed(3), used: !!s.gates[0].used } : null)
    if (!state) break
    frames.push(state)
    await page.screenshot({ path: resolve(evidence, `0${shot}-gate-approach.png`) })
    shot++
    if (state.used || state.z < .1) break
  }
  await page.waitForTimeout(1200)
  await page.screenshot({ path: resolve(evidence, '09-gate-crossed.png') })
  assert(frames.length >= 4)
  for (let i = 1; i < frames.length; i++) {
    assert(frames[i].z < frames[i - 1].z, '光幕必须逐帧接近')
    assert(frames[i].reveal >= frames[i - 1].reveal - .001)
  }
  assert(frames.at(-1).reveal >= .95)

  // 支援 20 秒：先分批到场，再整体撤离，主角始终常驻。
  const supportArrived = await page.evaluate(async () => {
    start('endless'); s.spawn = s.gate = 999
    grantSupport(s, 5)
    const before = s.team
    await new Promise(resolve => setTimeout(resolve, 2200))
    return { before, team: s.team, army: [...s.army], support: s.support.length, hud: document.getElementById('build').textContent }
  })
  assert.equal(supportArrived.before, 1)
  assert(supportArrived.team > 1)
  assert.match(supportArrived.hud, /人数 1 · 支援 5/)
  await page.screenshot({ path: resolve(evidence, '10-support-active.png') })
  const supportExpired = await page.evaluate(() => {
    s.t += 21
    update(.01)
    return { team: s.team, army: [...s.army], support: s.support.length }
  })
  assert.equal(supportExpired.team, 1)
  assert.deepEqual(supportExpired.army.slice(1), [0, 0, 0, 0, 0, 0, 0])
  assert.equal(supportExpired.support, 0)
  await page.screenshot({ path: resolve(evidence, '10-support-expired.png') })

  // 普通怪物越线扣除防线，归零才失败。
  await page.evaluate(() => {
    start('endless'); s.spawn = s.gate = 999
    enemy(false, 0, -1, .044); s.enemies.at(-1).elite = false
  })
  await page.waitForFunction(() => s.defense === 80)
  await page.evaluate(() => { for (let i=0;i<4;i++) { enemy(false,0,-1,.044); s.enemies.at(-1).elite=false } })
  await page.waitForFunction(() => phase === 'end', undefined, { timeout: 4000 })
  const breach = await page.evaluate(() => ({ result: document.getElementById('result').textContent, summary: document.getElementById('summary').textContent, breach: s.breach }))
  assert.equal(breach.result, '防线失守')
  assert.match(breach.summary, /防线完整度耗尽/)
  assert.equal(breach.breach.lane, -1)
  await page.screenshot({ path: resolve(evidence, '11-breach.png') })

  // 车道锁定：站在左道只打左道，右侧目标不会被命中。
  const aim = await page.evaluate(() => {
    start('endless'); s.spawn = s.gate = 999; s.timers.fill(999); s.lane = s.x = -1
    enemy(false, 0, 1, .6)
    s.timers[0] = 0
    update(.01)
    return { bullets: s.bullets.map(bullet => ({ lane: bullet.lane, weapon: bullet.weapon })), hp: s.enemies[0].hp, max: s.enemies[0].max }
  })
  assert(aim.bullets.length > 0)
  assert(aim.bullets.every(bullet => Math.abs(bullet.lane + 1) < .05))
  assert.equal(aim.hp, aim.max)
  const aimHit = await page.evaluate(() => {
    s.lane = s.x = 1
    for (let i = 0; i < 60; i++) { s.timers[0] = 0; update(1 / 60) }
    return { kills: s.kills, alive: s.enemies.length }
  })
  assert(aimHit.kills > 0)

  // 多道同时出怪：新一波至少落在两条车道上。
  const lanes = await page.evaluate(() => {
    start('endless'); s.spawn = 0; s.gate = 999; s.t = 0; update(.01)
    return { count: s.enemies.length, lanes: [...new Set(s.enemies.map(enemy => Math.round(enemy.lane)))], far: s.enemies.every(enemy => enemy.z >= 1.1) }
  })
  assert(lanes.count >= 2 && lanes.lanes.length >= 2)
  assert(lanes.far)

  await page.evaluate(() => {
    start('endless'); s.spawn = s.gate = 999; s.timers.fill(999)
    enemy(false, 0, 1, .34)
    enemy(false, 0, -1, .34)
  })
  await page.waitForFunction(() => s.enemies.length === 2 && s.enemies.every(enemy => window.__battleDebug.actors.has(enemy)))
  await page.evaluate(() => { window.enemyRestScale = window.__battleDebug.actors.get(s.enemies[0]).model.scale.x })
  await page.waitForFunction(() => s.t > .5)
  const facing = await page.evaluate(() => {
    const [right, left] = s.enemies.map(enemy => window.__battleDebug.actors.get(enemy))
    return { right: right.root.rotation.y, left: left.root.rotation.y, z: s.enemies[0].z,
      scale: right.model.scale.x, restScale: window.enemyRestScale }
  })
  assert(facing.right < 0 && facing.left > 0, JSON.stringify(facing))
  assert(facing.z < .34)
  assert.equal(facing.scale, facing.restScale)
  await page.screenshot({ path: resolve(evidence, '17-enemies-facing-player.png') })
  const transition = await page.evaluate(() => {
    const enemy = s.enemies[0]
    const before = window.__battleDebug.actors.get(enemy)
    const lean = before.pose.rotation.x
    enemy.hit = .13
    s.t += 1 / 60
    draw(0)
    const hitLean = before.pose.rotation.x
    damage(enemy, 1e9)
    s.t += 1 / 60
    draw(0)
    const corpseActor = window.__battleDebug.actors.get(s.defeated.at(-1))
    return { lean, hitLean, retained: corpseActor === before }
  })
  assert(transition.hitLean > transition.lean * .65, JSON.stringify(transition))
  assert(transition.retained)

  await page.evaluate(() => {
    start('endless'); s.spawn = s.gate = 999; s.timers.fill(999)
    enemy(false, 0, 1, .48)
  })
  await page.waitForFunction(() => window.__battleDebug.actors.has(s.enemies[0]) && s.t > .2)
  const approachSample = () => page.evaluate(() => {
    const { actors, shoulderPosts } = window.__battleDebug
    return { time: s.t, enemyZ: actors.get(s.enemies[0]).root.position.z, postZ: shoulderPosts.matrixWorld.elements[14] }
  })
  const beforeApproach = await approachSample()
  await page.screenshot({ path: resolve(evidence, '22-road-reference-before.png') })
  await page.waitForFunction(t => s.t >= t + .8, beforeApproach.time)
  const afterApproach = await approachSample()
  const relativeApproach = {
    enemy: afterApproach.enemyZ - beforeApproach.enemyZ,
    road: afterApproach.postZ - beforeApproach.postZ,
    seconds: afterApproach.time - beforeApproach.time,
  }
  assert(relativeApproach.road > 0 && relativeApproach.enemy > relativeApproach.road, JSON.stringify(relativeApproach))
  console.log('敌人与路肩参照位移', JSON.stringify(relativeApproach))
  await page.screenshot({ path: resolve(evidence, '23-road-reference-after.png') })

  // 脚着地时应随路面移动，路面暂停后则保持站姿。
  await page.evaluate(() => { start('endless'); s.spawn = s.gate = 999; s.timers.fill(999); draw(0) })
  await page.waitForFunction(() => {
    const { actors, slots } = window.__battleDebug
    return actors.get(slots[0])?.model.getObjectByName('FootL')
  })
  const gait = await page.evaluate(() => {
    const { actors, slots } = window.__battleDebug
    const foot = actors.get(slots[0]).model.getObjectByName('FootL')
    const point = foot.position.clone()
    const dt = 1 / 30
    function sample(locked) {
      const positions = []
      for (let i = 0; i < 76; i++) {
        s.t += dt
        if (locked) s.lockedTime += dt
        draw(0)
        if (i >= 10) {
          foot.getWorldPosition(point)
          positions.push({ y: point.y, z: point.z })
        }
      }
      return positions
    }
    const moving = sample(false)
    const low = Math.min(...moving.map(point => point.y))
    const planted = moving.slice(1)
      .map((point, i) => ({ ...point, speed: (point.z - moving[i].z) / dt }))
      .filter(point => point.y - low < .066 && point.speed > .04)
      .map(point => point.speed).sort((a, b) => a - b)
    const stopped = sample(true).map(point => point.z)
    return { plantedSpeed: planted[Math.floor(planted.length / 2)], stoppedSpan: Math.max(...stopped) - Math.min(...stopped) }
  })
  assert(gait.plantedSpeed > 1.2 && gait.plantedSpeed < 3.8, JSON.stringify(gait))
  assert(gait.stoppedSpan < .06, JSON.stringify(gait))
  console.log('主角脚步与路面', JSON.stringify(gait))

  await page.waitForFunction(() => {
    const { actors, slots } = window.__battleDebug
    return actors.get(slots[0])?.weaponIndex === 0
  })
  const firing = await page.evaluate(() => {
    const { actors, slots, muzzleLight } = window.__battleDebug
    const weapon = actors.get(slots[0]).weapon
    s.timers[0] = 0
    update(1 / 60)
    draw(0)
    const weaponPosition = weapon.getWorldPosition(weapon.position.clone())
    const waveDirection = weapon.getWorldDirection(weapon.position.clone())
    const lightDistance = muzzleLight?.position.distanceTo(weaponPosition)
    return { weaponDirection: waveDirection.z, lightDistance, lightIntensity: muzzleLight?.intensity }
  })
  assert(firing.lightIntensity > 0 && firing.lightDistance < .75 && firing.weaponDirection < -.9, JSON.stringify(firing))

  // 头顶血条常驻：远处怪物也保留血条，不需要先挨打。
  const healthBar = await page.evaluate(async () => {
    start('endless'); s.spawn = s.gate = 999
    enemy(false, 0, 0, 1.2)
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    return { z: s.enemies[0].z, hit: s.enemies[0].hit }
  })
  assert(healthBar.z > .85 && healthBar.hit <= 0)
  await page.screenshot({ path: resolve(evidence, '17-far-healthbar.png') })

  // 主角坐装甲车：HUD 显示乘车状态，主角不再步行持械。
  await page.evaluate(() => {
    start('endless'); s.spawn = s.gate = 999; s.timers.fill(999)
    enemy(true, 8, 0, 1.18, false, true)
    const boss = s.enemies.find(item => item.fixed)
    boss.z = .52
    update(.01)
    draw(0)
  })
  await page.waitForFunction(() => window.__battleDebug.actors.has(window.__battleDebug.slots[0]))
  const riding = await page.evaluate(() => {
    const { actors, slots } = window.__battleDebug
    const actor = actors.get(slots[0])
    return { heroRide: s.heroRide, build: document.getElementById('build').textContent,
      riding: document.getElementById('hud').classList.contains('riding'), model: actor.key, armed: Boolean(actor.weapon) }
  })
  assert.equal(riding.heroRide, true)
  assert(riding.riding)
  assert.match(riding.build, /人数 1/)
  assert.match(riding.model, /^Vehicle_.*_Armored$/)
  assert.equal(riding.armed, false)
  await page.screenshot({ path: resolve(evidence, '18-hero-ride.png') })

  await page.screenshot({ path: resolve(evidence, '21-road-markings.png') })
  await page.evaluate(() => { s.enemies.length = 0; update(1 / 60); draw(0) })
  await page.waitForFunction(() => {
    const { actors, slots } = window.__battleDebug
    return !s.heroRide && actors.get(slots[0])?.key.startsWith('Characters_')
  })

  // 武器变化：各单位手持自身装备，不受其它单位的旧弹道影响。
  await page.evaluate(() => {
    window.__weaponLog = []
    const log = console.log
    setInterval(() => {}, 1000)
  })
  await page.evaluate(() => {
    start('endless'); s.spawn = s.gate = 999; s.timers.fill(999)
    enemy(false, 0, 0, .6)
    s.weapon = 1; s.timers[0] = 0; update(.01)
  })
  await page.waitForTimeout(400)
  const weaponView = await page.evaluate(() => {
    const renderer = document.getElementById('scene3d')
    let heroWeapon = null
    window.__heroWeaponProbe = true
    return { weapon: s.weapon, bulletWeapon: s.bullets.at(-1)?.weaponId, stats: window.__battleRenderStats }
  })
  assert.equal(weaponView.bulletWeapon, 1)
  await page.screenshot({ path: resolve(evidence, '14-weapon-bow.png') })
  await page.evaluate(() => {
    s.weapon = 6; s.bullets.length = 0; s.timers[0] = 0; update(.01)
  })
  await page.waitForTimeout(400)
  const frost = await page.evaluate(() => ({ weapon: s.weapon, bulletWeapon: s.bullets.at(-1)?.weaponId, frame: window.__battleRenderStats?.frame }))
  assert.equal(frost.bulletWeapon, 6)
  await page.screenshot({ path: resolve(evidence, '15-weapon-frost.png') })

  // 魔法师弹道比主角更远时，两者仍保持各自装备。
  await page.evaluate(() => {
    start('endless'); s.spawn = s.gate = 999; s.timers.fill(999);
    s.weapon = 0; grantSupport(s, 1, 2); s.supportIncoming.forEach(b => b.at = s.t); update(.01);
    s.bullets = [{lane: 0, z: .6, weaponId: 2, weapon: 2, unit: 2, damage: 1, pierce: 1, hit: new Set()}]; draw(0)
  })
  await page.waitForFunction(() => { const {actors,slots}=window.__battleDebug; return actors.get(slots[0])?.weaponIndex===0 && actors.get(slots[1])?.weaponIndex===2 })

  // 光幕抽取：debuff 占比提高。
  const rolls = await page.evaluate(() => {
    const buckets = wave => {
      const counts = [0, 0, 0, 0]
      for (let i = 0; i < 20000; i++) counts[gateIds(wave).filter(id => negative.has(id)).length]++
      return counts.map(count => +(count / 20000).toFixed(3))
    }
    return { wave1: buckets(1), wave15: buckets(15) }
  })
  assert(rolls.wave1[0] < .08)
  assert(rolls.wave1[2] + rolls.wave1[3] > .6)
  assert.equal(rolls.wave15[0], 0)
  assert(rolls.wave15[3] > .6)

  // 一段真实战斗的帧率与人数快照。
  await page.evaluate(() => { start('endless'); s.gate = 0 })
  const sample = await page.evaluate(async () => {
    const started = performance.now()
    let drawn = 0, lastDraw = window.__battleRenderStats?.frame
    const stats = []
    await new Promise(resolve => requestAnimationFrame(function frame() {
      const draw = window.__battleRenderStats?.frame
      if (draw !== lastDraw) { drawn++; lastDraw = draw }
      if (stats.length < 240) stats.push(window.__battleRenderStats)
      if (performance.now() - started < 6000) requestAnimationFrame(frame)
      else resolve()
    }))
    return {
      fps: +(drawn * 1000 / (performance.now() - started)).toFixed(1),
      engine: window.__battleRenderStats.engine,
      calls: window.__battleRenderStats.calls,
      enemies: window.__battleRenderStats.enemies,
      team: s.team,
      gateZ: s.gates[0]?.z ?? null,
      gateReveal: s.gates[0]?.reveal ?? null,
    }
  })
  assert.equal(sample.engine, 'three-webgl2')
  assert(sample.fps > 20)
  await page.screenshot({ path: resolve(evidence, '12-combat.png') })

  assert.deepEqual(errors, [])
  await writeFile(resolve(evidence, 'measurements.json'), JSON.stringify({ gpu, viewport: [1280, 800], frames, supportArrived, supportExpired, breach, aim, rolls, sample, errors }, null, 2))
  console.log('BROWSER V22 PASS', JSON.stringify({ gpu, sample, rolls, frames: frames.length }))
} finally {
  await browser?.close()
  server.close()
}
