import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {writeFile} from 'node:fs/promises'
export async function weaponExperienceEvidence(browser,port,out,engine){
 const results=[];
 for(const [width,height] of [[390,844],[844,390],[320,568]]){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  try{
   await page.goto('http://127.0.0.1:'+port+'/?view=0');await page.waitForFunction(e=>window.__battleRenderStats?.engine===e,engine,{timeout:60000});
   const frames=[];
   const snap=async(name)=>{await page.evaluate(async()=>{for(let i=0;i<2;i++){await new Promise(r=>requestAnimationFrame(r));draw(0)}});return page.screenshot({path:resolve(out,'experience-weapon-'+name+'-'+width+'x'+height+'.png')})};
   for(const w of width===390?[0,1,2,3,4,5,6,7,8]:[1,2,8]){
    let previous=null;
    for(const [q,level] of width===390?[[0,0],[1,0],[2,0],[3,0],[4,0],[4,9]]:[[0,0],[4,9]]){
     const state=await page.evaluate(({w,q,level})=>{
      start('endless');s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.t=2;s.weapon=w;s.quality=q;s.weaponLevel=level;s.lane=s.x=0;s.crit=0;phase='pause';s.timers[0]=0;update(.01);
      const b=s.bullets.find(x=>x.unit===0);if(!b)throw Error('missing real hero projectile');
      // Advance presentation position only for a visible trail sample. Damage properties are sampled first.
      const actual={weapon:b.weapon,quality:b.visualQuality,level:b.visualLevel,damage:b.damage,speed:b.speed,pierce:b.pierce,lane:b.lane};
      const p=weaponVisualProfile(b.weapon,b.unit,b.visualQuality,b.visualLevel);draw(0);
      return {engine:window.__battleRenderStats.engine,actual,profile:{width:p.width,length:p.length,core:p.core,muzzle:p.muzzle},equipment:window.__battleRenderStats.heroEquipment??null}
     },{w,q,level});
     assert.equal(state.engine,engine);assert.equal(state.actual.weapon,w);assert.equal(state.actual.quality,q);assert.equal(state.actual.level,level);
     if(engine==='three-webgl2')assert(state.equipment?.index===w&&state.equipment.quality===q&&state.equipment.extent<=.681,JSON.stringify(state.equipment));
     const shot=await snap(w+'-q'+q+'-l'+level+'-shot');
     await page.evaluate(()=>{s.timers.fill(999);update(.10);draw(0)});const flight=await snap(w+'-q'+q+'-l'+level+'-flight');
     const change=previous?await page.evaluate(async({a,b})=>{
      const decode=async s=>{const im=new Image();im.src='data:image/png;base64,'+s;await im.decode();const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d');g.drawImage(im,0,0);return {w:c.width,h:c.height,p:g.getImageData(0,0,c.width,c.height).data}};
      const x=await decode(a),y=await decode(b);let changed=0,total=0;
      for(let j=Math.floor(x.h*.35);j<x.h*.95;j+=2)for(let i=0;i<x.w;i+=2){const k=(j*x.w+i)*4;total++;if(Math.abs(x.p[k]-y.p[k])+Math.abs(x.p[k+1]-y.p[k+1])+Math.abs(x.p[k+2]-y.p[k+2])>30)changed++}
      return {changed,total};
     },{a:previous.toString('base64'),b:shot.toString('base64')}):null;
     if(change)assert(change.changed>=8,'quality/level composed screenshot has no visible change');
     previous=shot;frames.push({w,q,level,...state,change});
    }
   }
   // Low-quality actual firing/hit, not simulated visual flags.
   const hit=await page.evaluate(()=>{start('endless');s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.t=2;s.weapon=8;s.quality=4;s.weaponLevel=9;s.x=s.lane=0;s.crit=0;enemy(false,0,0,.20,false,false,false,false,true);const e=s.enemies[0];e.hp=e.max=1e7;s.timers[0]=0;phase='pause';update(.01);s.timers.fill(999);for(let i=0;i<20&&e.hp===e.max;i++)update(1/60);draw(0);return {damage:e.max-e.hp,impact:impactRuns.get(s)?.hits.some(f=>f.quality===4),engine:window.__battleRenderStats.engine}});
   assert(hit.damage>0&&hit.impact&&hit.engine===engine,JSON.stringify(hit));await snap('mythic-hit');
   assert.deepEqual(errors,[]);const report={mode:'PLAYER EXPERIENCE III real weapon fire, quality and level',engine,width,height,frames,hit};
   await writeFile(resolve(out,'experience-weapon-'+width+'x'+height+'.json'),JSON.stringify(report,null,2));results.push(report)
  }finally{await page.close()}
 }
 return results
}
