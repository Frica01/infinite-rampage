// Controlled A/B evidence in both existing production-browser suites.
import assert from 'node:assert/strict'
import {resolve} from 'node:path'

export async function rebirthCameraEvidence(browser,port,out,engine){
 const results=[]
 for(const angle of [0,55,65,75]){
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,deviceScaleFactor:1})
  const errors=[];page.on('pageerror',e=>errors.push(e.message))
  try{
   await page.goto('http://127.0.0.1:'+port+'/?view='+angle)
   await page.waitForFunction(e=>window.__battleRenderStats?.engine===e,engine,{timeout:60000})
   for(const [width,height] of [[320,568],[390,844],[844,390],[1280,720]]){
    await page.setViewportSize({width,height})
    await page.waitForFunction(([w,h])=>innerWidth===w&&innerHeight===h&&W===w&&H===h,[width,height])
    const state=await page.evaluate(({angle,engine})=>{
     const original=Math.random;let seed=123456789;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
     try{
      start('endless');s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.wave=20;s.t=418;s.bossWave=19;update(.01)
      const boss=s.enemies.find(e=>e.worldBoss);if(!boss)throw Error('missing world boss')
      boss.z=.52;boss.hp=boss.max*.35;boss.skillTimer=0;s.lane=s.x=0;updateBossSkills(s,.01)
      for(const [kind,lane,z] of [[2,-1,.17],[9,1,.17],[0,0,.32],[4,2,.37],[3,1,1.18]])enemy(false,kind,lane,z)
      s.gates=[{z:.26,ids:[9,0,[...rareEvolutionGates.keys()][0],1],born:0,reveal:1}];phase='pause';draw(0)
      const P=engine==='three-webgl2'?renderer.project:project
      const points=battleLanes.map(l=>({hero:P(l,.04,0),spawn:P(l,1.18,0),gate:P(l,.26,1.8),tap:P(l,.12,0)}))
      const fit=p=>Number.isFinite(p.x+p.y)&&p.x>=0&&p.x<=innerWidth&&p.y>=0&&p.y<=innerHeight&&p.visible!==false
      const camera=angle?rebirthCameraSpec(innerWidth,innerHeight):null
      const projectionDelta=angle?Math.max(...points.flatMap((p,i)=>[Math.abs(p.hero.x-rebirthCanvasPoint(battleLanes[i],.04,innerWidth,innerHeight).x),Math.abs(p.hero.y-rebirthCanvasPoint(battleLanes[i],.04,innerWidth,innerHeight).y)])):0
      const times=[];for(let i=0;i<6;i++){const start=performance.now();draw(0);times.push(performance.now()-start)}times.sort((a,b)=>a-b)
      const stats=window.__battleRenderStats
      return {angle:rebirthAngle,fit:points.every(p=>fit(p.hero)&&fit(p.spawn)&&fit(p.gate)),projectionDelta,heroWidth:Math.abs(points[3].hero.x-points[0].hero.x)/innerWidth,heroHeight:Math.abs(P(0,.04,0).y-P(0,.04,1.68).y),points,cast:boss.cast?.lanes,engine:stats.engine,calls:stats.calls??null,triangles:stats.triangles??null,buffer:[canvas.width,canvas.height],drawMs:times,medianMs:times[3],maxMs:times.at(-1),camera:camera?{angle:camera.angle,fov:camera.fov}:null}
     }finally{Math.random=original}
    },{angle,engine})
    assert.equal(state.angle,angle);assert.equal(state.engine,engine);assert(state.cast?.length>0)
    if(angle){assert(state.fit,JSON.stringify(state));assert(state.projectionDelta<.1,JSON.stringify(state))}
    const name='rebirth-'+(angle||'legacy')+'-'+width+'x'+height
    await page.screenshot({path:resolve(out,name+'.png')})
    // Actual touch on all four projected lanes (legacy keeps its full-screen quarters).
    for(let i=0;i<4;i++){
     const target=await page.evaluate(({i,angle,engine})=>{
      phase='play';s.x=s.lane=battleLanes[i===0?1:i-1];s.playerBlinkReady=null;draw(0)
      const p=(engine==='three-webgl2'?renderer.project:project)(battleLanes[i],.12,0)
      return angle?{x:p.x,y:p.y}:{x:innerWidth*(i+.5)/4,y:innerHeight*.72}
     },{i,angle,engine})
     await page.touchscreen.tap(target.x,target.y)
     assert.equal(await page.evaluate(()=>s.lane),i-1,JSON.stringify({name,i,target}))
     await page.evaluate(()=>{phase='pause';draw(0)})
    }
    assert.deepEqual(errors,[])
    results.push({width,height,...state,touch:'four real taps passed'})
   }
  }finally{await page.close()}
 }
 return results
}
