import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { chromium } from 'playwright-core'

const evidence = resolve('tests/v22')
await mkdir(evidence, { recursive: true })
const errors = []
const browser = await chromium.launch({ channel: 'chrome', headless: true, ignoreDefaultArgs: ['--enable-unsafe-swiftshader', '--mute-audio'] })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
  await page.goto('http://127.0.0.1:8088', { waitUntil: 'networkidle' })
  await page.waitForFunction(() => window.__battleRenderStats?.engine === 'three-webgl2', undefined, { timeout: 20000 })
  await page.locator('#endless').click()
  await page.waitForFunction(() => s && s.t > 1)
  await page.evaluate(() => { s.gate = .05 })
  await page.waitForFunction(() => s.gates.length === 1 && s.gates[0].z > .44)
  await page.screenshot({ path: resolve(evidence, '13-docker-gate.png') })
  const state = await page.evaluate(() => ({ engine: window.__battleRenderStats.engine, z: s.gates[0].z, reveal: s.gates[0].reveal, team: s.team, hud: document.getElementById('build').textContent }))
  assert.equal(state.engine, 'three-webgl2')
  assert(state.z > 1.2 && state.reveal < 1)
  assert.match(state.hud, /人数 1/)
  assert.deepEqual(errors, [])
  console.log('DOCKER BROWSER PASS', JSON.stringify(state))
} finally {
  await browser.close()
}
