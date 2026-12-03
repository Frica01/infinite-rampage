// Real production-browser crossing, not a manually injected aura.
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
export async function rebirthAuraEvidence(browser,port,out,engine){
 const results=[]
 for(const [width,height] of [[390,844],[844,390]]){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1})
  const errors=[];page.on('pageerror',e=>errors.push(e.message))
  try{
   await page.goto('http://127.0.0.1:'+port+'/?view=0')
   await page.waitForFunction(e=>window.__battleRenderStats?.engine===e,engine,{timeout:60000})
   for(const route of [0,1,2,3,4,5,-1]){
    const result=await page.evaluate(({route,engine})=>{
     start('endless');s.spawn=s.gate=s.nestTimer=s.lootTimer=999;s.timers.fill(999);s.x=s.lane=0;s.t=3;
     const id=route<0?9:[...rareEvolutionGates.keys()][route];
     s.gates=[{z:.06001,ids:[id,id,id,id],born:0,reveal:1}];update(.01);phase='pause';s.t+=.18;draw(0)
     const anchors=engine==='three-webgl2'?renderer.auraAnchors(s):legacyAuraAnchors(s);
     const aura=heroAuraState(s,s.t);
     const times=[];for(let i=0;i<6;i++){const t=performance.now();draw(0);times.push(performance.now()-t)}
     const stats=window.__battleRenderStats;
     return {aura,flashColor:portalFlashes.at(-1)?.color,gates:s.gates.length,weapon:!!anchors?.weapon,engine:stats.engine,calls:stats.calls??null,triangles:stats.triangles??null,drawMs:times}
    },{route,engine})
    assert.equal(result.engine,engine);assert.equal(result.gates,0);assert.equal(result.aura.kind,route<0?'bad':'rare');assert(result.aura.strength>0);if(route>=0)assert.equal(result.aura.route,route)
    assert.equal(result.flashColor,result.aura.color);assert(result.weapon,JSON.stringify(result));
    await page.screenshot({path:resolve(out,'rebirth-aura-'+route+'-'+width+'x'+height+'.png')})
    const after=await page.evaluate(()=>{s.t+=2;draw(0);return heroAuraState(s,s.t)})
    if(route>=0){assert.equal(after.kind,'steady');assert.equal(after.route,route)}else assert.equal(after,null)
    results.push({width,height,mode:'REBIRTH III actual gate crossing',route,...result,after})
   }
   assert.deepEqual(errors,[])
  }finally{await page.close()}
 }
 return results
}
