import audio from './audio.js?url&no-inline'
import visuals from './visuals.js?url&no-inline'
import bossSkills from './boss-skills.js?url&no-inline'
import game from './game.js?url&no-inline'
import { createBattleRenderer } from './battle-renderer.mjs'
import { startHeroPreview } from './preview-three.mjs'
import { installSaveBackup } from './save-backup.mjs'

// Four lanes are the sole battle layout; legacy query strings are intentionally ignored.
globalThis.createBattleRenderer = createBattleRenderer
globalThis.rampageHeroPortraits = import.meta.glob('./assets/portraits/hero*.png',{eager:true,import:'default',query:'?url'})
globalThis.rampageEnemyPortraits = import.meta.glob(['./assets/portraits/enemy*.png','./assets/portraits/enemy*.svg'],{eager:true,import:'default',query:'?url'})

function loadClassic(src) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.async = false
    script.src = src
    script.onload = resolve
    script.onerror = () => reject(new Error(`游戏脚本加载失败 ${src}`))
    document.head.append(script)
  })
}

try {
  for (const src of [audio, visuals, bossSkills, game]) await loadClassic(src)
  try { installSaveBackup() } catch (error) { console.warn(error) }
  try { startHeroPreview() } catch (error) {
    document.getElementById('previewStatus').textContent = '角色预览不可用 · 战斗不受影响'
    console.warn(error)
  }
} catch (error) {
  document.getElementById('previewStatus').textContent = '启动失败，请重新加载页面'
  console.error(error)
}
