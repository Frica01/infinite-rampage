import './style.css'
import './arcade-ui.css'
import audio from './audio.js?url&no-inline'
import visuals from './visuals.js?url&no-inline'
import bossSkills from './boss-skills.js?url&no-inline'
import game from './game.js?url&no-inline'
import { createBattleRenderer } from './battle-renderer.mjs'
import { startHeroPreview } from './preview-three.mjs'
import { installSaveBackup } from './save-backup.mjs'
import { paintStreet } from './dopamine-street.mjs'
import { paintFunCostume, costumePortrait } from './fun-costumes.mjs'
import { installThemeSelector, lockTheme, runTheme, paintThemeHero, paintThemeEnemy, paintThemeWeapon, paintThemeSupport, themeTown, themeSupportTypes, paintThemeThunder } from './theme-runtime.mjs'
import {worldArt} from './theme-lab/spec.mjs'
import {installRendererChoice} from './render-next/controller.mjs'
// Theme state is independent of save data; install before classic scripts.
installThemeSelector(document.getElementById('themeSetting'))
globalThis.rampageTheme=Object.freeze({lock:lockTheme,forRun:runTheme,paintHero:paintThemeHero,paintEnemy:paintThemeEnemy,paintWeapon:paintThemeWeapon,paintSupport:paintThemeSupport,town:themeTown,supportTypes:themeSupportTypes,worldArt,paintThunder:paintThemeThunder})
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
    let executionError
    const onError=event=>{if(event.filename===new URL(src,document.baseURI).href)executionError=event.error||new Error(event.message)}
    window.addEventListener('error',onError)
    const cleanup=()=>window.removeEventListener('error',onError)
    script.onload=()=>{cleanup();executionError?reject(executionError):resolve()}
    script.onerror=()=>{cleanup();reject(new Error('游戏脚本加载失败 '+src))}
    document.head.append(script)
  })
}

export async function startGame(report) {
  report(15,'游戏引擎模块已就绪')
  for (const [src,percent,label] of [[audio,30,'音效模块已就绪'],[visuals,45,'视觉模块已就绪'],[bossSkills,55,'技能模块已就绪'],[game,70,'大厅与存档已就绪']]) {
    await loadClassic(src)
    report(percent,label)
  }
  if(typeof phase==='undefined'||phase!=='menu'||typeof syncLaunchReadiness!=='function'||typeof document.getElementById('endless').onclick!=='function')throw new Error('大厅初始化未完成')
  // Classic scripts own the game clock and state; the opt-in renderer replaces only its facade.
  installRendererChoice({phase:()=>phase,state:()=>s,time:()=>s?.t??ambient,original:()=>renderer,bind:value=>{renderer=value;rendererFault=false;lastEngineStatus=undefined},reason:()=>renderFallbackReason(),fault:()=>rendererFault,restore:(value,fault)=>{renderer=value;rendererFault=fault;lastEngineStatus=undefined},world:()=>selectedWorld(),formation:formationOffset,gateColor,locomotion:enemyLocomotion,shake:combatShake,quality:()=>graphics.preset,viewport:()=>({width:W,height:H,scale:D})})
  const labSelect=document.getElementById('possibilityHero');
  labSelect?.addEventListener('change',()=>{
    if(phase!=='menu'){labSelect.value='original';return}
    if(labSelect.value==='rigged'){
      const theme=document.getElementById('themeSetting'),engine=document.getElementById('rendererChoice');
      if(theme){theme.value='maoshan';theme.dispatchEvent(new Event('change',{bubbles:true}))}
      if(engine&&!engine.disabled&&engine.value!=='original'){engine.value='original';engine.dispatchEvent(new Event('change',{bubbles:true}))}
    }
  });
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
  report(80,'正在准备战斗资源…')
  // Only the current portrait is awaited; other portraits and scenery keep their existing loading paths.
  const portrait=document.getElementById('homeHeroPortrait')
  const portraitReady=portrait?.decode ? Promise.race([portrait.decode().catch(()=>{}),new Promise(resolve=>setTimeout(resolve,3000))]) : Promise.resolve()
  // Reuse the actual launch gate (including its existing 20-second Canvas fallback); never unlock before the real buttons can launch.
  while(!syncLaunchReadiness()) await new Promise(resolve=>setTimeout(resolve,100))
  await portraitReady
  report(95,'战斗入口已就绪')
}
