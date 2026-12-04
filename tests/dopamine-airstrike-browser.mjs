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
   await page.goto('http://127.0.0.1:'+port+'/?view=0');
   // Dynamic boot no longer makes page.load imply that the classic audio script is installed.
   // Keep a real user gesture and the original decode deadline; wait for the actual lobby gate first.
   await page.waitForFunction(()=>document.querySelector('#bootScreen')?.dataset.state==='ready'&&document.querySelector('#bootScreen').hidden&&!document.querySelector('#menu').inert,undefined,{timeout:65000});
   await page.mouse.click(3,3);await page.waitForFunction(()=>battleAudio.stats().calloutReady===2,undefined,{timeout:15000});await page.waitForFunction(e=>window.__battleRenderStats?.engine===e,engine,{timeout:60000});
   const effects=await page.evaluate(()=>battleAudio.stats().skillEffects);assert.equal(effects.length,2);assert(effects.every(x=>Number.isFinite(x.rms)&&x.rms>.025&&x.peak>.25&&x.peak<=1&&x.sampleRate>=22050));assert(effects.some(x=>x.type==='playerBlink'&&Math.abs(x.duration-.66)<.01)&&effects.some(x=>x.type==='airstrike'&&Math.abs(x.duration-2.18)<.01));
   if(width===390){for(const type of ['playerBlink','airstrike']){const bytes=await page.evaluate(type=>Array.from(new Uint8Array(martialSkillWave(type))),type);await writeFile(resolve(out,'martial-'+type+'.wav'),Buffer.from(bytes))}}
   await page.evaluate(()=>{start('endless');s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.t=9;s.crit=0;
    for(let i=0;i<25;i++){enemy(false,0,0,.4);damage(s.enemies.at(-1),1e12)}s.enemies=[];s.defeated=[];
    for(const [k,l,z] of [[0,-1,.42],[4,0,.45],[5,1,.51],[2,2,.55]]){enemy(false,k,l,z);let e=s.enemies.at(-1);e.elite=false;e.shield=0;e.hp=e.max=1000;e.armorBroken=true}
    draw(0)
   });
   const b=page.locator('#airstrikeButton');assert(await b.isEnabled());assert.match(await b.getAttribute('aria-label'),/100%/);
   const layout=await page.evaluate(()=>{const a=$('airstrikeButton').getBoundingClientRect(),b=$('blinkControls').getBoundingClientRect(),m=$('manualSurge').getBoundingClientRect();const overlaps=(x,y)=>x.left<y.right&&x.right>y.left&&x.top<y.bottom&&x.bottom>y.top;const h=document.querySelector('.combatHud').getBoundingClientRect();return Math.abs(a.right-m.right)<=1&&m.bottom+3<=a.top&&!overlaps(a,h)&&!overlaps(m,h)&&a.left>=0&&a.right<=innerWidth&&a.top>=0&&a.bottom<=innerHeight&&!overlaps(a,b)&&!overlaps(a,m)&&a.bottom<=innerHeight*.60&&m.bottom<=innerHeight*.60&&[a,m].every(r=>r.height>=44)&&[.125,.375,.625,.875].every(x=>document.elementFromPoint(innerWidth*x,innerHeight*.70)===$('game'))});assert(layout,'skill HUD overlaps or intercepts walking');
   await page.screenshot({path:resolve(out,'dopamine-airstrike-ready-'+tag+'.png')});
   if(width<900)await b.tap();else await b.click();
   const result=await page.evaluate(()=>{const audio=battleAudio.stats();phase='pause';s.t=s.airstrikeFX.at+.24;draw(0);return {audio,kills:s.airstrikeFX.kills,energy:s.airstrikeEnergy,uses:s.airstrikeUses,survivors:s.enemies.filter(e=>!e.dead).map(e=>({kind:e.kind,hp:e.hp})),engine:window.__battleRenderStats.engine}});
   assert.equal(result.engine,engine);assert.equal(result.audio.calloutReady,2);assert.equal(result.audio.calloutCount,1);assert(result.audio.voices<=24);assert.equal(result.kills,2);assert.equal(result.energy,0);assert.equal(result.uses,1);assert.deepEqual(result.survivors,[{kind:5,hp:700},{kind:2,hp:850}]);
   // Same frozen battle, advance only presentation time; compare actual composed PNGs.
   const paint=async age=>{await page.evaluate(async age=>{s.airstrikeFX.at=s.t-age;for(let i=0;i<3;i++){await new Promise(r=>requestAnimationFrame(r));draw(0)}},age);assert.equal(await page.evaluate(()=>window.__battleRenderStats.engine),engine)};
   const duration=await page.evaluate(()=>airstrikeDuration);assert.equal(duration,2.30);await paint(duration+.10);const base=await page.screenshot({path:resolve(out,'dopamine-airstrike-after-'+tag+'.png')});
   const samples=[];let previousFrame=base;
   for(const [name,age] of [['lock',.12],['fall',.34],['impact',.56],['salvo',.96],['last-salvo',1.35],['shockwave',1.52],['embers',1.90],['fade',2.12]]){
    await paint(age);const png=await page.screenshot({path:resolve(out,'dopamine-airstrike-'+name+'-'+tag+'.png')});
    const evidence=await page.evaluate(async({base,frame,previous})=>{
     const decode=async data=>{const img=new Image();img.src='data:image/png;base64,'+data;await img.decode();const c=document.createElement('canvas');c.width=img.width;c.height=img.height;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0);return {w:c.width,h:c.height,p:g.getImageData(0,0,c.width,c.height).data}};
     const a=await decode(base),b=await decode(frame),p=await decode(previous),changed=[0,0,0,0],strong=[0,0,0,0],hot=[0,0,0,0];let temporal=0;
     for(let i=0;i<4;i++)for(let x=0;x<12;x++)for(let y=0;y<20;y++){const px=Math.floor(a.w*(i+(x+.5)/12)/4),py=Math.floor(a.h*(.25+.60*(y+.5)/20)),k=(py*a.w+px)*4;const d=Math.abs(a.p[k]-b.p[k])+Math.abs(a.p[k+1]-b.p[k+1])+Math.abs(a.p[k+2]-b.p[k+2]);if(d>30)changed[i]++;if(d>100)strong[i]++;if(d>100&&b.p[k]>180&&b.p[k+1]>65&&b.p[k]-b.p[k+2]>65)hot[i]++;if(Math.abs(p.p[k]-b.p[k])+Math.abs(p.p[k+1]-b.p[k+1])+Math.abs(p.p[k+2]-b.p[k+2])>60)temporal++}
     const marks=(s.airstrikeFX.visualMarks||[]).map(m=>{let changed=0,warm=0,total=0,localTemporal=0;for(let dx=-1;dx<=1;dx+=.12)for(let dy=-1.6;dy<=.65;dy+=.12){const x=Math.round(m.x+dx*m.r),y=Math.round(m.y+dy*m.r);if(x<0||x>=a.w||y<0||y>=a.h)continue;const k=(y*a.w+x)*4,d=Math.abs(a.p[k]-b.p[k])+Math.abs(a.p[k+1]-b.p[k+1])+Math.abs(a.p[k+2]-b.p[k+2]);total++;if(Math.abs(p.p[k]-b.p[k])+Math.abs(p.p[k+1]-b.p[k+1])+Math.abs(p.p[k+2]-b.p[k+2])>60)localTemporal++;if(d>60)changed++;if(d>60&&b.p[k]>150&&b.p[k+1]>85&&b.p[k]-b.p[k+2]>35)warm++}return {...m,changed,warm,total,localTemporal}});return {coverage:changed.map(n=>n/240),strong,hot,temporal,marks}
    },{base:base.toString('base64'),frame:png.toString('base64'),previous:previousFrame.toString('base64')});samples.push({name,age,...evidence});previousFrame=png;
   }
   const impact=samples.find(x=>x.name==='salvo');assert(impact.marks.length===4,'four real fixture targets must be projected');
   assert(impact.marks.every(m=>m.changed>=4&&m.warm>=2),'target-local golden palm pixels missing '+JSON.stringify(impact));
   if(!reduce){assert(samples.filter(f=>['fall','impact','salvo','last-salvo'].includes(f.name)).some(f=>f.temporal>=8),'palm must visibly animate');const residual=samples.find(f=>f.name==='embers');assert(residual.marks.length===4&&residual.marks.every(m=>m.localTemporal>=4),'each target-local residual mark must change at original RGB threshold '+JSON.stringify(residual));}
   await page.evaluate(()=>{start('endless');s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.t=9;s.airstrikeEnergy=100;enemy(false,2,2,.55);let e=s.enemies.at(-1);e.hp=e.max=1e8;e.armorBroken=true;launchAirstrike();phase='pause';draw(0)});
   await paint(.85);const targetOnly=await page.evaluate(()=>({marks:s.airstrikeFX.marks,visible:s.airstrikeFX.visualMarks}));
   assert(targetOnly.marks.length===1&&targetOnly.visible.length===1&&targetOnly.marks[0].lane===2&&targetOnly.marks[0].z===.55&&targetOnly.visible[0].lane===2,'single target must not paint other lanes');
   await page.screenshot({path:resolve(out,'player-revolution-palm-single-'+tag+'.png')});
   let natural=[];
   if(width===390){
    await page.evaluate(()=>{start('endless');s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.t=9;s.airstrikeEnergy=100;enemy(false,2,2,.80);s.enemies.at(-1).hp=s.enemies.at(-1).max=1e8;draw(0)});
    await b.tap();
    natural=await page.evaluate(async()=>{const ages=[];const start=performance.now();let last=-1;while(performance.now()-start<20000){await new Promise(r=>requestAnimationFrame(r));const age=s.t-s.airstrikeFX.at;if(age>last){ages.push(age);last=age}if(age>=2.35)break}phase='pause';draw(0);return ages});
    assert(natural.length>=8&&natural.some(a=>a>.17&&a<.49)&&natural.some(a=>a>=.49&&a<.95)&&natural.some(a=>a>=.95&&a<1.46)&&natural.some(a=>a>=1.46&&a<2.30)&&natural.at(-1)>=2.35,'live strike sequence did not finish');
   }
   await page.evaluate(()=>{start('endless');s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.x=s.lane=-1;s.playerBlinkReady=0;draw(0)});
   await page.waitForFunction(()=>battleAudio.stats().calloutPlaying===0,undefined,{timeout:10000});
   const blink=await page.evaluate(()=>{const before=battleAudio.stats().calloutCount;const first=playerBlink(s,1,1),second=playerBlink(s,1,2);return {first,second,before,after:battleAudio.stats().calloutCount}});assert(blink.first&&!blink.second&&blink.after===blink.before+1,JSON.stringify(blink));
   await page.evaluate(()=>{start('campaign');draw(0)});assert(await b.isVisible());assert(await b.isDisabled());assert.match(await b.getAttribute('aria-label'),/0%/);
   assert.deepEqual(errors,[]);const report={mode:'PLAYER REVOLUTION IV target-only divine palm',engine,width,height,reduce,duration,...result,effects,samples,targetOnly,natural,blink};await writeFile(resolve(out,'player-experience-airstrike-'+tag+'.json'),JSON.stringify(report,null,2));results.push(report)
  }finally{await page.close()}
 }
 return results
}
