import audio from './audio.js?url&no-inline'
import visuals from './visuals.js?url&no-inline'
import bossSkills from './boss-skills.js?url&no-inline'
import game from './game.js?url&no-inline'
import { createBattleRenderer } from './battle-renderer.mjs'
import { startHeroPreview } from './preview-three.mjs'
import { installSaveBackup } from './save-backup.mjs'

// Opt-in experiment; same URL without the parameter preserves the stable three-lane rules.
globalThis.__rampageFourLanes = new URLSearchParams(location.search).get('lanes')==='4'
globalThis.createBattleRenderer = createBattleRenderer
const laneIntro=document.getElementById('laneIntro')
if(laneIntro)laneIntro.textContent=(globalThis.__rampageFourLanes?'四轨实验':'三轨射击')+' · 流派构筑 · 无限进化'
const laneSwitch=document.getElementById('laneSwitch')
if(laneSwitch){
 const url=new URL(location.href)
 if(globalThis.__rampageFourLanes)url.searchParams.delete('lanes')
 else url.searchParams.set('lanes','4')
 laneSwitch.href=url.href
 laneSwitch.textContent=globalThis.__rampageFourLanes?'返回三轨经典':'体验四轨战场'
 laneSwitch.hidden=false
}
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
