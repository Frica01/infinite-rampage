import assert from 'node:assert/strict'
import {resolve} from 'node:path'
export async function dopamineAirstrikeEvidence(browser,port,out,engine){
 const results=[];
 for(const [width,height] of [[390,844],[844,390],[1280,720]]){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,hasTouch:width<900,reducedMotion:height===390?'reduce':'no-preference'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  try{
   await page.goto('http://127.0.0.1:'+port+'/?view=0');await page.waitForFunction(e=>window.__battleRenderStats?.engine===e,engine,{timeout:60000});
   await page.evaluate(()=>{start('endless');s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.t=9;s.crit=0;
    for(let i=0;i<25;i++){enemy(false,0,0,.4);damage(s.enemies.at(-1),1e12)}s.enemies=[];s.defeated=[];
    for(const [k,l,z] of [[0,-1,.42],[4,0,.45],[5,1,.51],[2,2,.55]]){enemy(false,k,l,z);let e=s.enemies.at(-1);e.elite=false;e.shield=0;e.hp=e.max=1000;e.armorBroken=true}
    draw(0)
   });
   const b=page.locator('#airstrikeButton');assert(await b.isEnabled());assert.match(await b.getAttribute('aria-label'),/100%/);
   const layout=await page.evaluate(()=>{const a=$('airstrikeButton').getBoundingClientRect(),b=$('blinkControls').getBoundingClientRect(),m=$('manualSurge').getBoundingClientRect();const overlaps=(x,y)=>x.left<y.right&&x.right>y.left&&x.top<y.bottom&&x.bottom>y.top;return a.left>=0&&a.right<=innerWidth&&a.top>=0&&a.bottom<=innerHeight&&!overlaps(a,b)&&!overlaps(a,m)});assert(layout,'skill HUD overlaps');
   await page.screenshot({path:resolve(out,'dopamine-airstrike-ready-'+width+'x'+height+'.png')});
   if(width<900)await b.tap();else await b.click();
   const result=await page.evaluate(()=>{phase='pause';s.t=s.airstrikeFX.at+.24;draw(0);return {kills:s.airstrikeFX.kills,energy:s.airstrikeEnergy,uses:s.airstrikeUses,survivors:s.enemies.filter(e=>!e.dead).map(e=>({kind:e.kind,hp:e.hp})),engine:window.__battleRenderStats.engine}});
   assert.equal(result.engine,engine);assert.equal(result.kills,2);assert.equal(result.energy,0);assert.equal(result.uses,1);assert.deepEqual(result.survivors,[{kind:5,hp:700},{kind:2,hp:850}]);
   await page.evaluate(async()=>{for(let i=0;i<3;i++){await new Promise(r=>requestAnimationFrame(r));draw(0)}});
   await page.screenshot({path:resolve(out,'dopamine-airstrike-impact-'+width+'x'+height+'.png')});
   await page.evaluate(()=>{s.t=s.airstrikeFX.at+.81;draw(0)});
   await page.screenshot({path:resolve(out,'dopamine-airstrike-after-'+width+'x'+height+'.png')});
   await page.evaluate(()=>{start('campaign');draw(0)});assert(await b.isVisible());assert(await b.isDisabled());assert.match(await b.getAttribute('aria-label'),/0%/);
   assert.deepEqual(errors,[]);results.push({mode:'DOPAMINE III actual charge/airstrike',engine,width,height,...result})
  }finally{await page.close()}
 }
 return results
}
