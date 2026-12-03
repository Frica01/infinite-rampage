import assert from 'node:assert/strict'
import {resolve} from 'node:path'
export async function ecologyFeedbackEvidence(browser,port,out,engine){
 const results=[];
 for(const [width,height] of [[390,844],[844,390],[1280,720]]){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  try{
   await page.goto('http://127.0.0.1:'+port+'/?view=0');await page.waitForFunction(e=>window.__battleRenderStats?.engine===e,engine,{timeout:60000});
   const initial=await page.evaluate(()=>{
    start('endless');s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.wave=6;s.t=10;s.x=s.lane=2;
    for(const [k,l,z] of [[5,-1,.45],[0,-1,.53],[5,0,.6],[9,1,.50],[10,2,.52],[0,1,.46]]){enemy(false,k,l,z);const e=s.enemies.at(-1);e.elite=false;e.walkSpeed=2;e.visualBornAt=0}
    const [pred,prey,hunter,guard,priest,ally]=s.enemies;pred.feedTimer=0;hunter.feedTimer=999;hunter.nextHuntAt=0;ally.hp=ally.max*.5;guard.auraTimer=0;priest.healTimer=0;
    updatePredator(s,pred,.01);updatePredator(s,hunter,.01);shieldAllies(s,guard,.01);healAllies(s,priest,.01);phase='pause';draw(0);
    return {feed:!!pred.feedCast,hunt:hunter.huntCast?.to,heal:ally.hp>ally.max*.5,shield:ally.shield>0,base:pred.max}
   });
   assert(initial.feed&&initial.hunt===1&&initial.heal&&initial.shield,JSON.stringify(initial));
   const snap=async name=>{await page.evaluate(async()=>{for(let i=0;i<3;i++){await new Promise(resolve=>requestAnimationFrame(resolve));draw(0)}await new Promise(resolve=>requestAnimationFrame(resolve))});await page.screenshot({path:resolve(out,'feedback-ecology-'+name+'-'+width+'x'+height+'.png')})};
   await snap('warning');
   const first=await page.evaluate(()=>{const pred=s.enemies[0];s.t+=1;updatePredator(s,pred,1);return {feeds:pred.feeds,max:pred.max,kills:s.kills}});
   assert.equal(first.feeds,1);assert.equal(first.kills,0);assert(Math.abs(first.max-initial.base*1.2)<1e-7);
   await snap('stage2');
   const final=await page.evaluate(()=>{const pred=s.enemies[0];enemy(false,0,-1,.53);s.enemies.at(-1).elite=false;pred.feedTimer=0;updatePredator(s,pred,.01);s.t+=1;updatePredator(s,pred,1);return {feeds:pred.feeds,max:pred.max,kills:s.kills}});
   assert.equal(final.feeds,2);assert.equal(final.kills,0);assert(Math.abs(final.max-initial.base*1.4)<1e-7);
   await snap('stage3');
   const natural=await page.evaluate(()=>{
    start('endless');s.t=44;s.wave=3;s.bossWave=3;s.spawn=0;s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.x=s.lane=2;
    for(let i=0;i<300&&!s.feedAttempts;i++)update(1/60);
    phase='pause';draw(0);return {packs:s.predatorPacks||0,attempts:s.feedAttempts||0,wave:s.wave}
   });
   assert(natural.packs>=1&&natural.attempts>=1&&natural.wave===3,JSON.stringify(natural));await snap('natural-wave3');
   const naturalDone=await page.evaluate(()=>{for(let i=0;i<90&&!s.feedCompleted;i++)update(1/60);draw(0);return s.feedCompleted||0});
   assert(naturalDone>=1);await snap('natural-complete');
   assert.deepEqual(errors,[]);results.push({mode:'PLAYER FEEDBACK IV ecology',engine,width,height,initial,first,final,natural,naturalDone});
  }finally{await page.close()}
 }
 return results
}
