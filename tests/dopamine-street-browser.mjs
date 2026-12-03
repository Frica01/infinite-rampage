import assert from 'node:assert/strict'
import {resolve} from 'node:path'
export async function dopamineStreetEvidence(browser,port,out,engine){
 const results=[];
 for(const [width,height] of [[390,844],[844,390],[1280,720]]){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1}),errors=[];page.on('pageerror',e=>errors.push(e.message))
  try{
   await page.goto('http://127.0.0.1:'+port+'/?view=0');await page.waitForFunction(e=>window.__battleRenderStats?.engine===e,engine,{timeout:60000});
   for(const [world,time] of [[0,3],[1,12],[2,22],[3,32]]){
    const evidence=await page.evaluate(async ({world,time,engine})=>{
     document.getElementById('world').value=String(world);start('endless');s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.t=time;s.x=s.lane=0;
     for(const [k,l,z] of [[0,-1,.48],[2,1,.36],[5,2,.60]])enemy(false,k,l,z);
     phase='pause';for(let i=0;i<3;i++){await new Promise(r=>requestAnimationFrame(r));draw(0)}
     const st=window.__battleRenderStats;return {world:s.world,time:s.t,distance:roadDistance(s.t-s.lockedTime),engine:st.engine,streetInstances:st.streetInstances??null,streetBatches:st.streetBatches??null,streetPieces:st.streetPieces??null,calls:st.calls??null,triangles:st.triangles??null,lanes:laneCount,enemies:s.enemies.length}
    },{world,time,engine});
    assert.equal(evidence.engine,engine);assert.equal(evidence.world,world);assert.equal(evidence.lanes,4);assert.equal(evidence.enemies,3);
    if(engine==='three-webgl2'){assert.equal(evidence.streetBatches,2);assert(evidence.streetInstances>0&&evidence.streetInstances<300)}else assert(evidence.streetPieces>0&&evidence.streetPieces<100);
    await page.screenshot({path:resolve(out,'dopamine-street-'+world+'-'+width+'x'+height+'.png')});results.push({mode:'DOPAMINE V roadside',width,height,...evidence});
   }
   assert.deepEqual(errors,[])
  }finally{await page.close()}
 }
 return results
}
