import assert from 'node:assert/strict'
import {resolve} from 'node:path'
export async function locomotionFeedbackEvidence(browser,port,out,engine){
 const results=[];
 for(const [width,height] of [[390,844],[844,390],[1280,720]]){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,reducedMotion:'reduce'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  try{
   await page.goto('http://127.0.0.1:'+port+'/?view=0');
   await page.waitForFunction(e=>window.__battleRenderStats?.engine===e,engine,{timeout:60000});
   for(const [name,kinds] of [['motion',[0,1,2,3]],['creatures',[4,5,12,14]],['charge',[13,7,9,6]]]){
    await page.evaluate(({name,kinds})=>{
     start('endless');s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.t=3;
     kinds.forEach((k,i)=>{enemy(false,k,battleLanes[i],.32+i%2*.07);const e=s.enemies.at(-1);e.elite=false;e.walkSpeed=2;e.visualBornAt=0;if(name==='charge'&&i===0)e.melee={state:'dash',lane:e.lane,total:1,left:.7};if(name==='charge'&&i===1)e.melee={state:'armed',lane:e.lane,total:1,left:.7}});
     phase='pause';draw(0);
    },{name,kinds});
    const frames=[];
    for(const t of [3.1,3.45]){
     const info=await page.evaluate(async t=>{
      const before=s.enemies.map(e=>[e.lane,e.z,e.hp]);s.t=t;
      for(let i=0;i<3;i++){await new Promise(resolve=>requestAnimationFrame(resolve));draw(0)}
      await new Promise(resolve=>requestAnimationFrame(resolve));
      return {engine:window.__battleRenderStats.engine,poses:s.enemies.map(e=>enemyLocomotion(e,s.t)),unchanged:JSON.stringify(before)===JSON.stringify(s.enemies.map(e=>[e.lane,e.z,e.hp]))}
     },t);
     assert.equal(info.engine,engine);assert(info.unchanged);frames.push(info.poses);
     await page.screenshot({path:resolve(out,'feedback-motion-'+name+'-'+width+'x'+height+'-'+t+'.png')});
    }
    assert.notDeepEqual(frames[0],frames[1]);
    if(name==='motion')assert.deepEqual(frames[0].map(p=>p.mode),['walk','run','roll','fly']);
    if(name==='creatures')assert.deepEqual(frames[0].map(p=>p.mode),['hop','prowl','crawl','hover']);
    if(name==='charge')assert.deepEqual(frames[0].slice(0,2).map(p=>p.mode),['charge','warning']);
    results.push({mode:'PLAYER FEEDBACK III motion evidence',engine,width,height,name,frames});
   }
   assert.deepEqual(errors,[]);
  }finally{await page.close()}
 }
 return results;
}
