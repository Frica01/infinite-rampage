import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {writeFile} from 'node:fs/promises'
export async function sensoryBattleEvidence(browser,port,out,engine){
 const page=await browser.newPage({viewport:{width:844,height:390},deviceScaleFactor:1,hasTouch:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 try{
  // Test-only analyser taps at the actual ordinary/skill buses, no production graph overhead.
  await page.addInitScript(()=>{const Native=window.AudioContext||window.webkitAudioContext;window.__sensoryGraphs=[];class Observed extends Native{constructor(...args){super(...args);this.qaGains=[];window.__sensoryGraphs.push(this)}createGain(){const gain=super.createGain();this.qaGains.push(gain);return gain}}window.AudioContext=Observed;const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=cb=>raf(t=>{if(window.__sensoryManual&&cb===window.frame){window.__sensorySkippedRAF=(window.__sensorySkippedRAF||0)+1;return}cb(t)})});
  await page.goto('http://127.0.0.1:'+port+'/?view=0');await page.waitForFunction(e=>window.__battleRenderStats?.engine===e,engine,{timeout:60000});await page.mouse.click(3,3);await page.waitForFunction(()=>battleAudio.stats().calloutReady===2,undefined,{timeout:15000});
  await page.evaluate(()=>{const graph=__sensoryGraphs[0];window.__sensoryMeters=[graph.qaGains[1],graph.qaGains[2]].map(g=>{const a=graph.createAnalyser();a.fftSize=512;g.connect(a);return a});window.__sensoryRead=()=>__sensoryMeters.map(a=>{const b=new Float32Array(a.fftSize);a.getFloatTimeDomainData(b);return Math.sqrt(b.reduce((s,v)=>s+v*v,0)/b.length)});
   let seed=25100;const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);window.__sensoryWithRandom=fn=>{const prior=Math.random;Math.random=random;try{return fn()}finally{Math.random=prior}};
   window.__sensoryManual=true;selected=0;window.__sensoryWithRandom(()=>start('endless'));window.__sensoryStep=0;
   window.__sensoryAdvance=limit=>{__sensoryWithRandom(()=>{let frames=0;for(;frames<limit&&phase==='play';frames++){const i=__sensoryStep++;if(i%9===0){let desired=s.lane;const row=s.gates.find(g=>!g.used&&g.z<.26);if(row){let best=-Infinity,lane=0;for(let j=0;j<row.ids.length;j++){const id=row.ids[j],r=buildGateRoute[id],p=s.buildPoints[r]||0;let score=negative.has(id)?(cursed.has(id)?-100:-10):riskGates.has(id)?-20:2;if(s.weaponLevel<1&&buffs[id][0]==='武器进阶')score+=35;if(s.defense<65&&p===1)score+=18;if(heroEpics[0].routes.includes(r)&&p<(heroEpics[0].routes[0]===r?4:2))score+=25;if(buffs[id][0].includes('回复')&&s.hp<s.maxHp*.4)score+=50;if(score>best){best=score;lane=j-1}}desired=lane}else{const e=s.enemies.filter(e=>!e.dead).sort((a,b)=>a.z-b.z)[0];if(e)desired=laneNearest(e.lane);const unsafe=l=>s.enemies.some(e=>e.fixed&&e.cast?.lanes?.includes(l))||s.weatherActive&&s.weatherLane===l;if(unsafe(desired))desired=battleLanes.filter(l=>!unsafe(l)).sort((a,b)=>Math.abs(a-s.x)-Math.abs(b-s.x))[0]??desired}moveToLane(desired)}update(1/60);
    if(!window.__sensorySkillDone&&s.airstrikeEnergy>=100&&s.enemies.filter(airstrikeTarget).length>=4&&s.t>=s.playerBlinkReady)break;
    if(!window.__sensoryLock&&s.enemies.some(e=>!e.dead&&e.feedCast))break;
    if(!window.__sensoryMerge&&s.feedCompleted>0)break;
   }});draw(0);return {t:s.t,wave:s.wave,kills:s.kills,shots:s.shots,enemies:s.enemies.filter(e=>!e.dead).length,phase,energy:s.airstrikeEnergy,ready:s.t>=s.playerBlinkReady,targets:s.enemies.filter(airstrikeTarget).length,cast:s.enemies.some(e=>!e.dead&&e.feedCast),completed:s.feedCompleted||0,notice:s.fusionNoticeText||'',audio:battleAudio.stats()}};
  });
  await page.waitForFunction(()=>window.__sensorySkippedRAF>0,undefined,{timeout:5000});
  const stable=await page.evaluate(()=>s.t);await page.waitForTimeout(100);assert.equal(await page.evaluate(()=>s.t),stable,'accelerated test must have exactly one simulation clock');
  const frames=[];let skill=null,lock=null,merge=null;
  // Normal start, actual fixed-step update loop, no injected enemies/energy/timer disabling.
  // Accelerated CPU simulation, yielding to real browser/audio frames between batches.
  for(let batch=0;batch<170&&!merge;batch++){
   const state=await page.evaluate(()=>__sensoryAdvance(60));if(batch%10===0)frames.push(state);
   if(!skill&&state.energy>=100&&state.ready&&state.targets>=4){
    const before=await page.evaluate(()=>battleAudio.stats());await page.waitForFunction(()=>battleAudio.stats().skillTypes.length===0,undefined,{timeout:10000});
    const armed=await page.evaluate(()=>phase==='play'&&s.airstrikeEnergy>=100&&s.t>=s.playerBlinkReady&&s.enemies.some(airstrikeTarget));if(!armed)continue;
    const launch=await page.evaluate(()=>{const before=battleAudio.stats(),target=s.lane>=1?-1:2;const [blink,palm]=__sensoryWithRandom(()=>[moveToLane(target),launchAirstrike()]);return {before,blink,palm,after:battleAudio.stats(),t:s.t,lastFire:Math.max(-100,...(s.lastFire||[])),projectilesPerVolley:s.shots,kills:s.kills,enemies:s.enemies.length}});
    assert(launch.blink&&launch.palm&&launch.after.skillTypes.includes('playerBlink')&&launch.after.skillTypes.includes('airstrike')&&launch.after.voices<=24&&launch.after.ordinaryMix===.26,JSON.stringify(launch));
    await page.evaluate(()=>{window.__sensorySkillDone=true});
    const meters=[];for(let i=0;i<15;i++){await page.evaluate(()=>__sensoryAdvance(4));await page.waitForTimeout(60);meters.push(await page.evaluate(()=>({rms:__sensoryRead(),audio:battleAudio.stats(),t:s.t,lastFire:Math.max(-100,...(s.lastFire||[])),projectilesPerVolley:s.shots})))}
    // s.shots is projectiles per volley, not a monotonically increasing fire counter.
    // Require a new real weapon emission AND a new weapon audio source during the skill mix.
    // Preserve raw evidence even if a later assertion fails.
    skill={before,launch,meters};await writeFile(resolve(out,'sensory-live-skill-meters.json'),JSON.stringify({engine,...skill},null,2));
    await page.screenshot({path:resolve(out,'sensory-live-skills.png')});
    assert(meters.some(x=>x.rms[1]>.015),'no measured skill-bus PCM');assert(meters.some(x=>x.rms[0]>.001),'ordinary combat bus did not produce PCM');
    assert(meters.some(x=>x.lastFire>launch.t&&x.audio.shotStarts>launch.after.shotStarts&&x.audio.skillTypes.length>0&&x.audio.ordinaryMix===.26),'no new actual weapon fire and weapon audio while active skill mix: '+JSON.stringify({launch,meters}));
   }
   if(!lock&&state.cast){lock=state;await page.screenshot({path:resolve(out,'sensory-natural-lock.png')});await page.evaluate(()=>{window.__sensoryLock=true})}
   if(state.completed>0&&!merge){merge=state;await page.screenshot({path:resolve(out,'sensory-natural-evolution.png')});await page.evaluate(()=>{window.__sensoryMerge=true})}
   if(state.phase!=='play')break;
  }
  const result={engine,clock:'single fixed-step simulation; native audio wall clock',frames,skill,lock,merge};await writeFile(resolve(out,'sensory-live-battle.json'),JSON.stringify(result,null,2));
  assert(skill&&lock&&merge&&merge.completed>=1&&merge.shots>0&&merge.notice.includes('异种进化'),JSON.stringify({skill:!!skill,lock,merge,frames}));
  assert.deepEqual(errors,[]);return [{mode:'sensory continuous normal battle',...result}];
 }finally{await page.close()}
}
