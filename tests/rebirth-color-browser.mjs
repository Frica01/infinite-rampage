// Actual production-browser evidence: same legacy camera, four worlds, four roles and three viewport sizes.
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
export async function rebirthColorEvidence(browser,port,out,engine){
 const results=[]
 for(const [width,height] of [[390,844],[844,390],[1280,720]]){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1})
  const errors=[];page.on('pageerror',e=>errors.push(e.message))
  try{
   await page.goto('http://127.0.0.1:'+port+'/?view=0')
   await page.waitForFunction(e=>window.__battleRenderStats?.engine===e,engine,{timeout:60000})
   for(let world=0;world<4;world++){
    const result=await page.evaluate(({world,engine})=>{
     const old=Math.random;let seed=123456789;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
     try{
      selected=world;document.getElementById('world').value=String(world);start('endless');s.spawn=s.gate=s.nestTimer=s.lootTimer=999;s.timers.fill(999)
      s.t=3;s.x=s.lane=0;s.weapon=[0,3,6,8][world];s.quality=world+1;s.weaponLevel=6
      for(const [kind,lane,z] of [[2,-1,.28],[9,1,.31],[0,0,.48],[4,2,.42],[3,1,.72],[5,-1,.85]])enemy(false,kind,lane,z)
      s.gates=[{z:.18,ids:[9,0,[...rareEvolutionGates.keys()][0],1],born:0,reveal:1}]
      s.weatherWarn=true;s.weatherLane=2;phase='pause';draw(0);s.t=4;draw(0)
      const P=engine==='three-webgl2'?renderer.project:project,pts=battleLanes.map(l=>P(l,.18,1))
      const times=[];for(let i=0;i<6;i++){const begin=performance.now();draw(0);times.push(performance.now()-begin)}times.sort((a,b)=>a-b)
      const stats=window.__battleRenderStats;
      const R=engine==='three-webgl2'?P:(l,z)=>canvasVisualRoadPoint(P,l,z,innerWidth,innerHeight);
      const edges=z=>[R(laneCenter-laneCount/2,z),R(laneCenter+laneCount/2,z)];
      const near=edges(1.65),far=edges(4.5);
      const road={nearWidth:near[1].x-near[0].x,farWidth:far[1].x-far[0].x,nearY:near[0].y,farY:far[0].y,farVisible:far.every(p=>p.visible!==false&&Number.isFinite(p.x+p.y))};
      return {road,world:s.world,role:s.role,angle:rebirthAngle,engine:stats.engine,gateCount:stats.gateCount??s.gates[0].ids.length,visible:pts.every(p=>p.x>=0&&p.x<=innerWidth&&p.y>=0&&p.y<=innerHeight&&p.visible!==false),yaw:stats.heroEquipment?.yaw??null,calls:stats.calls??null,triangles:stats.triangles??null,medianMs:times[3],maxMs:times.at(-1),buffer:[canvas.width,canvas.height]}
     }finally{Math.random=old}
    },{world,engine})
    assert.equal(result.world,world);assert.equal(result.role,world);assert.equal(result.angle,0);assert.equal(result.engine,engine);assert.equal(result.gateCount,4);assert(result.visible,JSON.stringify(result))
    if(engine==='three-webgl2')assert(Math.abs(result.yaw-Math.PI)<.08,JSON.stringify(result))
    assert(result.road.farVisible&&result.road.farWidth>0&&result.road.farWidth<result.road.nearWidth&&result.road.farY<result.road.nearY,JSON.stringify(result.road))
    // Wait for real composite frames before storing the extended-road evidence.
    await page.evaluate(async()=>{for(let i=0;i<3;i++){await new Promise(resolve=>requestAnimationFrame(resolve));draw(0)}await new Promise(resolve=>requestAnimationFrame(resolve))})
    await page.screenshot({path:resolve(out,'rebirth-color-'+world+'-'+width+'x'+height+'.png')})
    results.push({width,height,mode:'REBIRTH II legacy view color evidence',...result})
   }
   assert.deepEqual(errors,[])
  }finally{await page.close()}
 }
 return results
}
