import audio from './audio.js?url&no-inline'
import visuals from './visuals.js?url&no-inline'
import bossSkills from './boss-skills.js?url&no-inline'
import game from './game.js?url&no-inline'
import { createBattleRenderer } from './battle-renderer.mjs'
import { startHeroPreview } from './preview-three.mjs'
import { installSaveBackup } from './save-backup.mjs'
import { paintStreet } from './dopamine-street.mjs'
import { paintFunCostume, costumePortrait } from './fun-costumes.mjs'
globalThis.rampagePaintCostume=paintFunCostume;globalThis.rampageCostumePortrait=costumePortrait
globalThis.rampagePaintStreet=paintStreet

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
  // Delegated feedback: one short animation per real activation, no timers/DOM overlays.
  // Never intercept input or trigger a second click; works for keyboard and touch.
  const uiAnimations=new WeakMap()
  document.addEventListener('click',event=>{
    const button=event.target instanceof Element?event.target.closest('button'):null
    if(!button||button.disabled||button.hidden||!button.closest('#menu,#overlay,#hud,#codexPanel,#achievementsPanel,#bestiaryPanel'))return
    if(typeof button.animate!=='function')return
    uiAnimations.get(button)?.cancel()
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
    const a=button.animate(reduced?[{filter:'brightness(1.18)'},{filter:'none'}]:[
      {filter:'brightness(1.25)',boxShadow:'inset 0 0 12px #ffffff55, 0 0 0 0 #8cf5df88'},
      {filter:'brightness(1.12)',boxShadow:'inset 0 0 5px #ffffff20, 0 0 0 5px #8cf5df22'},
      {filter:'none',boxShadow:getComputedStyle(button).boxShadow}
    ],{duration:reduced?110:260,easing:'ease-out'})
    uiAnimations.set(button,a)
  },true)
  try { installSaveBackup() } catch (error) { console.warn(error) }
  try { startHeroPreview() } catch (error) {
    document.getElementById('previewStatus').textContent = '角色预览不可用 · 战斗不受影响'
    console.warn(error)
  }
} catch (error) {
  document.getElementById('previewStatus').textContent = '启动失败，请重新加载页面'
  console.error(error)
}
