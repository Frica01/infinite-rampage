import * as T from 'three'
import { updateHeroIdentity } from './hero-identity.mjs'
import { updateFunCostume,fitCostumeClearance } from './fun-costumes.mjs'
import { portraitFraming, heroShowcasePose } from './cartoon-style.mjs'
import { battleAssets, createModelActor, heroModels } from './battle-models.mjs'

const portraits = import.meta.glob('./assets/portraits/*.png', { eager: true, import: 'default', query: '?url&no-inline' })

export function startHeroPreview() {
  const canvas = document.getElementById('heroPreview')
  const menu = document.getElementById('menu')
  const heroPage = document.getElementById('lobbyPage-hero')
  const hidden=()=>menu.hidden||heroPage.hidden
  const status = document.getElementById('previewStatus')
  const button = document.getElementById('rotatePreview')
  const characters = document.getElementById('characters')
  const skin = document.getElementById('skin')
  const context = canvas.getContext('webgl2', { antialias: true, alpha: false })
  const selected = () => Math.max(0, Array.from(characters.children).findIndex(item => item.classList.contains('active')))
  function staticPreview() {
    const image = document.createElement('img')
    image.className = 'portraitFallback'
    image.alt = '角色预览'
    canvas.style.display = 'none'
    button.hidden = true
    canvas.after(image)
    const choose = () => { image.src = portraits[`./assets/portraits/hero${selected()}.png`] }
    choose()
    characters.addEventListener('click', choose)
    status.textContent = '静态角色预览'
  }
  if (!context) { staticPreview(); return }
  let renderer
  try { renderer = new T.WebGLRenderer({ canvas, context, antialias: true }) } catch(error) { console.warn('Hero preview fallback',error); staticPreview(); return }
  renderer.toneMapping = T.ACESFilmicToneMapping
  const scene = new T.Scene()
  scene.background = new T.Color('#233c49')
  const camera = new T.PerspectiveCamera(32, 1, .1, 25)
  function framePortrait(aspect) {
    const f=portraitFraming(aspect)
    camera.position.set(f.x,f.y,f.z)
    camera.lookAt(0,f.targetY,0)
    camera.aspect=aspect
    camera.updateProjectionMatrix()
  }
  framePortrait(1)
  scene.add(new T.HemisphereLight('#c6e1e8', '#526272', 2.4))
  for (const [color, intensity, x, y, z] of [['#ffe8cf', 2.2, -2, 4, 3], ['#9dd9e8', 2.3, 2, 2, -3]]) {
    const light = new T.DirectionalLight(color, intensity)
    light.position.set(x, y, z)
    scene.add(light)
  }
  const stage = new T.Mesh(new T.CylinderGeometry(.62, .68, .09, 40),
    new T.MeshStandardMaterial({ color: '#5b7b86', roughness: .85, metalness: .12 }))
  stage.position.y = -.058
  scene.add(stage)
  let actor, role = -1, rotating = true, angle = -.42, targetAngle = -.42, pointer, last, lastTick
  button.onclick = () => { rotating = !rotating; button.textContent = '旋转预览：' + (rotating ? '开' : '关') }
  const fingers=new Map();let zoom=1,pinch=0
  const distance=()=>{const [a,b]=[...fingers.values()];return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0}
  const zoomTo=v=>{zoom=Math.max(1,Math.min(1.5,v));camera.zoom=zoom;camera.updateProjectionMatrix();canvas.dataset.previewZoom=String(zoom)}
  canvas.addEventListener('pointerdown', event => {
    if(fingers.size>=2)return;fingers.set(event.pointerId,{x:event.clientX,y:event.clientY});pointer=event.clientX;pinch=distance();canvas.setPointerCapture(event.pointerId)
  })
  canvas.addEventListener('pointermove', event => {
    const before=fingers.get(event.pointerId);if(!before)return;
    fingers.set(event.pointerId,{x:event.clientX,y:event.clientY});
    if(fingers.size===2){const d=distance();if(pinch>0&&d>0)zoomTo(zoom*d/pinch);pinch=d}
    else targetAngle+=(event.clientX-before.x)*.012;
  })
  for (const event of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(event,e=>{fingers.delete(e.pointerId);pointer=fingers.size?[...fingers.values()][0].x:undefined;pinch=distance()})
  canvas.addEventListener('wheel',e=>{e.preventDefault();zoomTo(zoom*Math.exp(-e.deltaY*.0015))},{passive:false})
  let nextFrame, fallback=false, poseClock=0;const poseScratch={};const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
  function failPreview(error) {
    if(fallback)return; fallback=true;
    console.warn('Hero preview fallback',error);
    actor?.dispose(); actor=null; renderer.dispose(); staticPreview();
  }
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();failPreview('context lost')})
  function frame(now) {
    nextFrame = undefined
    if (hidden() || fallback) return
    // Preview simulation and drawing share the same 30 Hz budget; no hidden extra mixer updates.
    if (document.hidden || (last !== undefined && now-last<28)) {
      if(document.hidden)lastTick=undefined
      nextFrame=requestAnimationFrame(frame)
      return
    }
    const dt = Math.min(.05, (now - (lastTick ?? now)) / 1000)
    lastTick = now
    const i = selected()
    if (i !== role || !actor) {
      if (i !== role) {
        actor?.dispose()
        actor = null
        role = i
        poseClock=0
        battleAssets.preload(heroModels[role])
        status.textContent = '正在加载角色模型'
      }
      if(battleAssets.failed(heroModels[role])) { failPreview('asset failed'); return }
      actor = createModelActor(heroModels[role])
      if (actor) {
        updateHeroIdentity(actor,role,'high')
        scene.add(actor.root)
        status.textContent = '角色模型 · 骨骼动画'
      }
    }
    if (actor) {
      if (rotating && pointer === undefined&&!reduced?.matches) targetAngle += dt * .48
      angle += (targetAngle-angle)*(1-Math.exp(-dt*16))
      actor.root.rotation.y = angle
      const tier=globalThis.rampageOutfitTier??0;updateHeroIdentity(actor,role,'high',tier);canvas.dataset.outfitTier=String(tier);
      const fun=globalThis.rampageFunPreview??0;const count=updateFunCostume(actor,fun,role,false);if(actor.heroIdentity)actor.heroIdentity.visible=!fun;canvas.dataset.funCostume=String(fun);canvas.dataset.funParts=String(count);
      const epic=Boolean(globalThis.rampageEpicPreview),epicColors=['#25f1bd','#ffad40','#b67aff','#30caff'];
      actor.color(epic?epicColors[role]:['#ffffff', '#f4adef', '#ffdc9e', '#89dfff', '#c5a4ff', '#83e6c6', '#d69be9'][+skin.value],epic?.23:0)
      stage.material.color.set(epic?epicColors[role]:'#5b7b86')
      poseClock+=reduced?.matches?0:dt
      const p=heroShowcasePose(role,poseClock,poseScratch)
      actor.animate('idle', reduced?.matches?0:dt, p.speed)
      actor.pose.position.y=reduced?.matches?0:p.lift
      actor.pose.rotation.x=reduced?.matches?0:p.pitch
      actor.pose.rotation.z=reduced?.matches?0:p.roll
      actor.pose.scale.y=reduced?.matches?1:p.scale
      if(fun){const fit=fitCostumeClearance(actor);canvas.dataset.costumeFit=JSON.stringify(fit)}else delete canvas.dataset.costumeFit;
      canvas.dataset.previewAngle=String(angle)
    }
    const w = Math.max(1, canvas.clientWidth), h = Math.max(1, canvas.clientHeight)
    const dpr=Math.min(2,globalThis.devicePixelRatio||1)
    if (canvas.width !== Math.floor(w*dpr) || canvas.height !== Math.floor(h*dpr) || camera.aspect !== w/h) {
      renderer.setPixelRatio(dpr)
      renderer.setSize(w, h, false)
      framePortrait(w/h)
    }
    try { renderer.render(scene, camera); canvas.dataset.identityRole=actor?String(role):'' } catch(error) { failPreview(error); return }
    last = now
    nextFrame = requestAnimationFrame(frame)
  }
  const observeMenu = new MutationObserver(() => {
    if (hidden()) {
      if (nextFrame !== undefined) cancelAnimationFrame(nextFrame)
      nextFrame = undefined
      actor?.dispose()
      actor = null
      delete canvas.dataset.identityRole;delete canvas.dataset.outfitTier;delete canvas.dataset.funCostume;delete canvas.dataset.funParts;delete canvas.dataset.costumeFit;delete canvas.dataset.previewAngle;
      last = lastTick = undefined
      angle=targetAngle=-.42;pointer=undefined;poseClock=0;fingers.clear();pinch=0;zoomTo(1)
    } else if (!fallback && nextFrame === undefined) nextFrame = requestAnimationFrame(frame)
  })
  observeMenu.observe(menu, { attributes: true, attributeFilter: ['hidden'] })
  observeMenu.observe(heroPage, { attributes: true, attributeFilter: ['hidden'] })
  if(!hidden())nextFrame = requestAnimationFrame(frame)
}
