import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {writeFile} from 'node:fs/promises'
export async function dopamineAirstrikeEvidence(browser,port,out,engine){
 const results=[];
 for(const [width,height,reduce] of [[320,568,false],[390,844,false],[844,390,false],[844,390,true],[1280,720,false]]){
  const tag=width+'x'+height+(reduce?'-reduced':'');
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,hasTouch:width<900,reducedMotion:reduce?'reduce':'no-preference'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  try{
   await page.goto('http://127.0.0.1:'+port+'/?view=0');await page.waitForFunction(e=>window.__battleRenderStats?.engine===e,engine,{timeout:60000});
   await page.evaluate(()=>{start('endless');s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.t=9;s.crit=0;
    for(let i=0;i<25;i++){enemy(false,0,0,.4);damage(s.enemies.at(-1),1e12)}s.enemies=[];s.defeated=[];
    for(const [k,l,z] of [[0,-1,.42],[4,0,.45],[5,1,.51],[2,2,.55]]){enemy(false,k,l,z);let e=s.enemies.at(-1);e.elite=false;e.shield=0;e.hp=e.max=1000;e.armorBroken=true}
    draw(0)
   });
   const b=page.locator('#airstrikeButton');assert(await b.isEnabled());assert.match(await b.getAttribute('aria-label'),/100%/);
   const layout=await page.evaluate(()=>{const a=$('airstrikeButton').getBoundingClientRect(),b=$('blinkControls').getBoundingClientRect(),m=$('manualSurge').getBoundingClientRect();const overlaps=(x,y)=>x.left<y.right&&x.right>y.left&&x.top<y.bottom&&x.bottom>y.top;const h=document.querySelector('.combatHud').getBoundingClientRect();return Math.abs(a.right-m.right)<=1&&m.bottom+3<=a.top&&!overlaps(a,h)&&!overlaps(m,h)&&a.left>=0&&a.right<=innerWidth&&a.top>=0&&a.bottom<=innerHeight&&!overlaps(a,b)&&!overlaps(a,m)&&a.bottom<=innerHeight*.60&&m.bottom<=innerHeight*.60&&[a,m].every(r=>r.height>=44)&&[.125,.375,.625,.875].every(x=>document.elementFromPoint(innerWidth*x,innerHeight*.70)===$('game'))});assert(layout,'skill HUD overlaps or intercepts walking');
   await page.screenshot({path:resolve(out,'dopamine-airstrike-ready-'+tag+'.png')});
   if(width<900)await b.tap();else await b.click();
   const result=await page.evaluate(()=>{phase='pause';s.t=s.airstrikeFX.at+.24;draw(0);return {kills:s.airstrikeFX.kills,energy:s.airstrikeEnergy,uses:s.airstrikeUses,survivors:s.enemies.filter(e=>!e.dead).map(e=>({kind:e.kind,hp:e.hp})),engine:window.__battleRenderStats.engine}});
   assert.equal(result.engine,engine);assert.equal(result.kills,2);assert.equal(result.energy,0);assert.equal(result.uses,1);assert.deepEqual(result.survivors,[{kind:5,hp:700},{kind:2,hp:850}]);
   // Same frozen battle, advance only presentation time; compare actual composed PNGs.
   const paint=async age=>{await page.evaluate(async age=>{s.airstrikeFX.at=s.t-age;for(let i=0;i<3;i++){await new Promise(r=>requestAnimationFrame(r));draw(0)}},age);assert.equal(await page.evaluate(()=>window.__battleRenderStats.engine),engine)};
   await paint(1.65);const base=await page.screenshot({path:resolve(out,'dopamine-airstrike-after-'+tag+'.png')});
   const samples=[];
   for(const [name,age] of [['lock',.12],['impact',.48],['salvo',.76],['shockwave',1.10],['fade',1.37]]){
    await paint(age);const png=await page.screenshot({path:resolve(out,'dopamine-airstrike-'+name+'-'+tag+'.png')});
    const coverage=await page.evaluate(async({base,frame})=>{
     const decode=async data=>{const img=new Image();img.src='data:image/png;base64,'+data;await img.decode();const c=document.createElement('canvas');c.width=img.width;c.height=img.height;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0);return {w:c.width,h:c.height,p:g.getImageData(0,0,c.width,c.height).data}};
     const a=await decode(base),b=await decode(frame),changed=[0,0,0,0];
     for(let i=0;i<4;i++)for(let x=0;x<12;x++)for(let y=0;y<20;y++){const px=Math.floor(a.w*(i+(x+.5)/12)/4),py=Math.floor(a.h*(.25+.60*(y+.5)/20)),k=(py*a.w+px)*4;if(Math.abs(a.p[k]-b.p[k])+Math.abs(a.p[k+1]-b.p[k+1])+Math.abs(a.p[k+2]-b.p[k+2])>30)changed[i]++}
     return changed.map(n=>n/240)
    },{base:base.toString('base64'),frame:png.toString('base64')});samples.push({name,age,coverage});
   }
   const impact=samples.find(x=>x.name==='salvo');assert(impact.coverage.every(v=>v>=.035),'full-screen strike invisible '+JSON.stringify(samples));
   if(!reduce){const lock=samples.find(x=>x.name==='lock').coverage.reduce((a,b)=>a+b,0);assert(impact.coverage.reduce((a,b)=>a+b,0)>lock,'salvo must differ from lock')}
   let natural=[];
   if(width===390){
    await page.evaluate(()=>{start('endless');s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.t=9;s.airstrikeEnergy=100;enemy(false,2,2,.80);s.enemies.at(-1).hp=s.enemies.at(-1).max=1e8;draw(0)});
    await b.tap();
    natural=await page.evaluate(async()=>{const ages=[];const start=performance.now();let last=-1;while(performance.now()-start<20000){await new Promise(r=>requestAnimationFrame(r));const age=s.t-s.airstrikeFX.at;if(age>last){ages.push(age);last=age}if(age>=1.60)break}phase='pause';draw(0);return ages});
    assert(natural.length>=8&&natural.some(a=>a>.22&&a<1.06)&&natural.some(a=>a>=1.06&&a<1.55)&&natural.at(-1)>=1.60,'live strike sequence did not finish');
   }
   await page.evaluate(()=>{start('campaign');draw(0)});assert(await b.isVisible());assert(await b.isDisabled());assert.match(await b.getAttribute('aria-label'),/0%/);
   assert.deepEqual(errors,[]);const report={mode:'PLAYER EXPERIENCE I full-screen continuous strike',engine,width,height,reduce,...result,samples,natural};await writeFile(resolve(out,'player-experience-airstrike-'+tag+'.json'),JSON.stringify(report,null,2));results.push(report)
  }finally{await page.close()}
 }
 return results
}
