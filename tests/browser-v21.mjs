import assert from 'node:assert/strict'
import { createReadStream } from 'node:fs'
import { mkdir, stat, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, resolve, sep } from 'node:path'
import { chromium } from 'playwright-core'

const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css',
  '.png': 'image/png', '.glb': 'model/gltf-binary' }
const directory = resolve('dist')
const evidence = resolve(process.env.RAMPAGE_BROWSER_EVIDENCE || 'tests/v21-campaign')
const soakSeconds = Number(process.env.RAMPAGE_SOAK_SECONDS || 0)
const errors = new Set()
const measurements = []
await mkdir(evidence, { recursive: true })
const externalOrigin = process.env.RAMPAGE_BROWSER_URL
const server = externalOrigin ? null : createServer(async (request, response) => {
  const path = resolve(directory, '.' + new URL(request.url, 'http://localhost').pathname.replace(/^\/$/, '/index.html'))
  if (!path.startsWith(directory + sep)) { response.writeHead(403).end(); return }
  try {
    const file = await stat(path)
    if (!file.isFile()) { response.writeHead(404).end(); return }
    response.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream' })
    createReadStream(path).pipe(response)
  } catch { response.writeHead(404).end() }
})
if (server) await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
const origin = externalOrigin ?? 'http://127.0.0.1:' + server.address().port
let browser
try {
  browser = await chromium.launch({
    channel: process.env.RAMPAGE_BROWSER || 'chrome',
    headless: !process.env.RAMPAGE_VISIBLE,
    ignoreDefaultArgs: ['--enable-unsafe-swiftshader', '--mute-audio'],
  })
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  page.on('pageerror', e => errors.add(e.message))
  page.on('console', e => { if (e.type() === 'error') errors.add(e.text()) })
  page.on('response', r => { if (r.status() >= 400) errors.add(r.status() + ' ' + r.url()) })
  await page.addInitScript(() => {
    if (!localStorage.getItem('rampage-v01')) localStorage.setItem('rampage-v01', JSON.stringify({ training: 1, coins: 250, wins: 2 }))
    window.gateTextDrawn = new Set()
    const fillText = CanvasRenderingContext2D.prototype.fillText
    CanvasRenderingContext2D.prototype.fillText = function (label, ...args) {
      if (window.captureGateText && this.canvas.id === 'game') window.gateTextDrawn.add(label)
      return fillText.call(this, label, ...args)
    }
  })
  await page.goto(origin)
  await page.waitForFunction(() => window.__battleRenderStats?.engine === 'three-webgl2')
  await page.waitForFunction(() => document.getElementById('previewStatus').textContent.includes('骨骼'))
  const gpu = await page.evaluate(() => {
    const gl = document.getElementById('scene3d').getContext('webgl2')
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    return { vendor: ext && gl.getParameter(ext.UNMASKED_VENDOR_WEBGL),
      renderer: ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL), userAgent: navigator.userAgent }
  })
  assert(gpu.renderer && !/swiftshader|llvmpipe|software/i.test(gpu.renderer), JSON.stringify(gpu))
  assert.match(await page.locator('#record').innerText(), /通关 2 次.*金币 250/)
  await page.selectOption('#world', '3')
  await page.waitForFunction(() => window.__battleRenderStats?.backdrop === 3, undefined, { timeout: 3500 })
  await page.selectOption('#world', '0')
  await page.locator('#lobbyTab-hero').click();await page.locator('#heroHallTab-training').click();await page.locator('#train').click();await page.locator('#lobbyTab-battle').click()
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('rampage-v01')).training), 2)
  await page.screenshot({ path: resolve(evidence, '01-lobby.png') })
  await page.locator('#lobbyTab-battle').click();await page.locator('#endless').click()
  const audio = await page.evaluate(async () => {
    const context = new AudioContext()
    try {
      await context.resume()
      return context.state
    } finally { await context.close() }
  })
  await page.keyboard.press('ArrowRight')
  assert.equal(await page.evaluate(() => s.lane), 1)
  await page.keyboard.press('ArrowLeft')
  await page.locator('#pause').click()
  await page.locator('#music').click()
  assert.match(await page.locator('#music').innerText(), /关/)
  await page.locator('#music').click()
  assert.match(await page.locator('#combatDetails').innerText(), /生命.*金币/)
  await page.locator('#resume').click()
  await page.waitForFunction(() => s.t > 4 && window.__battleRenderStats?.animated > 2)
  assert.doesNotMatch(await page.locator('#hud').innerText(), /理论DPS|金币|弹道|诅咒/)

  async function sample(name, seconds = 4) {
    const result = await page.evaluate(async seconds => {
      const frames = []
      const metrics = []
      let last, lastDraw = window.__battleRenderStats?.frame
      let draws = 0
      const started = performance.now()
      await new Promise(resolve => requestAnimationFrame(function frame(now) {
        if (last !== undefined) frames.push(now - last)
        last = now
        const draw = window.__battleRenderStats?.frame
        if (draw !== lastDraw) { draws++; lastDraw = draw }
        if (frames.length % 10 === 0) metrics.push(window.__battleRenderStats)
        if (performance.now() - started < seconds * 1000) requestAnimationFrame(frame)
        else resolve()
      }))
      frames.sort((a, b) => a - b)
      const mean = frames.reduce((a, b) => a + b, 0) / frames.length
      return { fps: 1000 / mean, renderFps: draws * 1000 / (performance.now() - started),
        p95Ms: frames[Math.floor(frames.length * .95)],
        hud: document.getElementById('perfInfo').textContent, viewport: [innerWidth, innerHeight],
        ...metrics.at(-1), peakCalls: Math.max(...metrics.map(stat => stat?.calls ?? 0)),
        peakEnemies: Math.max(...metrics.map(stat => stat?.enemies ?? 0)) }
    }, seconds)
    measurements.push({ name, ...result })
    console.log(name, JSON.stringify(result))
    assert.equal(result.engine, 'three-webgl2')
    assert.equal(result.glbFailed, 0)
    return result
  }

  await sample('普通实战 · 均衡')
  await page.screenshot({ path: resolve(evidence, '02-battle.png') })
  await page.evaluate(() => {
    start('endless')
    s.spawn = s.gate = 999
    s.timers.fill(999)
    enemy(false, 0, -1, .30)
    enemy(false, 1, 0, .27)
    enemy(false, 2, 1, .35)
  })
  await page.waitForFunction(() => s.t >= .4 && window.__battleRenderStats?.enemies === 3)
  assert(await page.evaluate(() => s.enemies[0].z < .30 && s.enemies[0].max >= 120))
  await page.screenshot({ path: resolve(evidence, '11-enemy-approach.png') })
  await page.evaluate(() => {
    start('endless')
    s.spawn = s.gate = 999
    grantSupport(s, 5)
  })
  assert.equal(await page.evaluate(() => s.team), 1)
  await page.waitForFunction(() => s.team > 1 && s.team < 6)
  await page.waitForFunction(() => s.team === 6)
  await page.screenshot({ path: resolve(evidence, '12-reinforcements.png') })
  if (soakSeconds) {
    await page.evaluate(() => {
      const timer = setInterval(() => {
        if (phase === 'end') document.getElementById('endless').click()
        else if (phase === 'play') move(Math.random() < .5 ? -1 : 1)
      }, 750)
      window.stopSoak = () => clearInterval(timer)
    })
    for (let elapsed = 0; elapsed < soakSeconds; elapsed += 30) {
      const seconds = Math.min(30, soakSeconds - elapsed)
      await sample('连续运行 ' + (elapsed + seconds) + ' 秒', seconds)
      assert.deepEqual([...errors], [])
    }
    await page.evaluate(() => window.stopSoak())
  }

  await page.locator('#pause').click()
  await page.evaluate(() => {
    s.enemies.length = 0
    for (let i = 0; i < 175; i++) enemy(false, i % 11, i % 3 - 1, .44 + Math.floor(i / 3) * .014)
    s.gates = [{ z: .25, ids: [0, 9, [...cursed][0]], charge: [0, 21, 0], target: 45 }]
  })
  const crowd = await sample('175 只怪物 · 均衡 · 暂停压力场景')
  assert.equal(crowd.enemies, 175)
  await page.locator('#overlay').evaluate(el => { el.style.visibility = 'hidden' })
  await page.screenshot({ path: resolve(evidence, '03-surge.png') })
  await page.evaluate(() => { s.enemies.length = 0; window.captureGateText = true })
  await page.waitForFunction(() => window.gateTextDrawn.has('攻击 −20%') && window.gateTextDrawn.has('人数 −5'))
  assert(!await page.evaluate(() => window.gateTextDrawn.has('不可净化')))
  await page.evaluate(() => { window.captureGateText = false })
  await page.screenshot({ path: resolve(evidence, '04-gates.png') })
  await page.evaluate(() => {
    window.gateTextDrawn.clear()
    window.captureGateText = true
    s.gates[0].ids[0] = buffs.findIndex(([name]) => name === '人数 +5')
  })
  await page.waitForFunction(() => window.gateTextDrawn.has('人数 +5') && window.gateTextDrawn.has('支援 20秒'))
  await page.screenshot({ path: resolve(evidence, '07-support.png') })
  await page.evaluate(() => { window.captureGateText = false })
  await page.evaluate(() => {
    s.gates.length = 0
    enemy(true, 8, -0.8, .52, false, true)
    enemy(true, 8, .8, .52, false, true)
    s.enemies[1].variant = 1
    s.enemies[1].cast = { lanes: [0, 1], left: .8, total: 1.5, color: '#75dcff', name: '冰晶封锁' }
  })
  await sample('固定双首领 · 均衡 · 暂停预警场景')
  await page.screenshot({ path: resolve(evidence, '05-boss.png') })
  await page.locator('#overlay').evaluate(el => { el.style.visibility = '' })

  await page.evaluate(() => {
    start('endless')
    s.spawn = s.gate = 999
    update(.01)
    toggle()
    document.getElementById('overlay').style.visibility = 'hidden'
  })
  for (let world = 0; world < 4; world++) {
    await page.evaluate(world => { s.world = world; update(.01) }, world)
    await page.waitForFunction(world => window.__battleRenderStats?.backdrop === world && window.__battleRenderStats.glbPending === 0, world)
    await page.screenshot({ path: resolve(evidence, `08-world-${world}.png`) })
  }
  await page.evaluate(() => { s.t = 32; update(.01) })
  await page.waitForFunction(() => window.__battleRenderStats?.backdrop === 3 && window.__battleRenderStats?.twilight > .98)
  await page.screenshot({ path: resolve(evidence, '09-world-twilight.png') })
  await page.locator('#overlay').evaluate(el => { el.style.visibility = '' })

  await page.evaluate(() => {
    start('endless')
    s.t = 146.2
    s.bossWave = 7
    s.damage = 25000
    s.gate = 999
    update(.01)
  })
  await page.waitForFunction(() => s.enemies.length >= 16 && s.surge)
  await page.waitForFunction(() => s.t >= 148.7)
  await page.screenshot({ path: resolve(evidence, '10-adaptive-surge.png') })

  await page.evaluate(() => {
    start('endless')
    for (let i = 0; i < 175; i++) enemy(false, i % 11, i % 3 - 1, .38 + Math.floor(i / 3) * .013)
    s.spawn = 9
  })
  const movingCrowd = await sample('175 只起始怪物 · 均衡 · 实时推进压力场景')
  assert(movingCrowd.peakEnemies >= 160)

  await page.evaluate(() => menu())
  await page.locator('#lobbyTab-settings').click();await page.selectOption('#qualitySetting', 'high')
  await page.selectOption('#fpsLimit', '0')
  await page.setViewportSize({ width: 1600, height: 900 })
  await page.locator('#lobbyTab-battle').click();await page.locator('#endless').click()
  await sample('精细 · 1600×900')
  await page.evaluate(() => menu())
  await page.locator('#lobbyTab-settings').click();await page.selectOption('#qualitySetting', 'low')
  await page.selectOption('#fpsLimit', '30')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.locator('#lobbyTab-battle').click();await page.locator('#campaign').click()
  assert.equal(await page.evaluate(() => s.campaignStage), 0)
  await page.locator('#game').dispatchEvent('pointerdown', { pointerType: 'touch', clientX: 80 })
  await page.locator('#game').dispatchEvent('pointerup', { pointerType: 'touch', clientX: 160 })
  assert.equal(await page.evaluate(() => s.lane), 1)
  const mobile = await sample('流畅 · 390×844 · 30 FPS')
  assert.equal(mobile.bloom, false)
  await page.screenshot({ path: resolve(evidence, '06-mobile.png') })
  await page.evaluate(() => {
    s.t = 88
    update(.01)
    damage(s.enemies.find(e => e.fixed), 1e12)
  })
  assert.equal(await page.locator('#result').innerText(), '通关成功！')
  assert.equal(await page.locator('#nextStage').isVisible(), true)
  assert.equal(await page.locator('#bossPanel').isHidden(), true)
  assert.equal(await page.locator('#notice').textContent(), '')
  await page.screenshot({ path: resolve(evidence, '13-campaign-complete.png') })
  await page.locator('#nextStage').click()
  assert.deepEqual(await page.evaluate(() => [s.campaignStage, s.world, s.wave, s.team]), [1, 1, 1, 1])
  await page.reload()
  await page.waitForFunction(() => document.getElementById('record').textContent.includes('通关 3 次'))
  assert.equal(await page.locator('#campaignStage').inputValue(), '1')
  assert.equal(await page.locator('#campaignStage option').nth(2).isDisabled(), true)
  const fallbackPage = await browser.newPage()
  await fallbackPage.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type.startsWith('webgl') ? null : getContext.call(this, type, ...args)
    }
  })
  await fallbackPage.goto(origin)
  await fallbackPage.locator('#endless').click()
  await fallbackPage.waitForFunction(() => document.getElementById('perfInfo').textContent.includes('Canvas'))
  await fallbackPage.close()
  await writeFile(resolve(evidence, 'measurements.json'), JSON.stringify({ gpu, audio, origin, soakSeconds, measurements, errors: [...errors] }, null, 2))
  assert.deepEqual([...errors], [])
} finally {
  await browser?.close()
  server?.close()
}
