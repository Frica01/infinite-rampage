// Real browser layout smoke; intentionally allows software rendering/Canvas fallback.
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {createReadStream} from 'node:fs'
import {mkdir,stat,writeFile} from 'node:fs/promises'
import {resolve,sep,extname} from 'node:path'
import {chromium} from 'playwright-core'
import {rebirthColorEvidence} from './rebirth-color-browser.mjs'
import {rebirthAuraEvidence} from './rebirth-aura-browser.mjs'
import {rebirthHeroEvidence} from './rebirth-hero-browser.mjs'
import {lobbyFeedbackEvidence} from './lobby-feedback-browser.mjs'
import {locomotionFeedbackEvidence} from './locomotion-feedback-browser.mjs'
import {ecologyFeedbackEvidence} from './ecology-feedback-browser.mjs'
import {dopamineSurgeEvidence} from './dopamine-surge-browser.mjs'
import {dopamineAirstrikeEvidence} from './dopamine-airstrike-browser.mjs'
import {sensoryBattleEvidence} from './sensory-battle-browser.mjs'
import {weaponExperienceEvidence} from './weapon-experience-browser.mjs'
import {dopamineStreetEvidence} from './dopamine-street-browser.mjs'
import {dopamineCostumeEvidence} from './dopamine-costume-browser.mjs'
import {costumeFitEvidence} from './costume-fit-browser.mjs'
import {heroHallEvidence} from './hero-hall-browser.mjs'
import {themeEvidence} from './theme-browser.mjs'
const root=resolve('dist'),out=resolve('tests/v246-ui-evidence')
await mkdir(out,{recursive:true})
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary','.svg':'image/svg+xml'}
let bootAssetRequests=0
const server=createServer(async(req,res)=>{
 const path=resolve(root,'.'+new URL(req.url,'http://localhost').pathname.replace(/^\/$/,'/index.html'))
 if(!path.startsWith(root+sep)){res.writeHead(403).end();return}
 try{if(!(await stat(path)).isFile())throw Error('not file');const asset=path.startsWith(resolve(root,'assets')+sep);if(asset)bootAssetRequests++;res.writeHead(200,{'content-type':mime[extname(path)]||'application/octet-stream','cache-control':asset?'public, max-age=31536000, immutable':'no-cache'});createReadStream(path).pipe(res)}catch{res.writeHead(404).end()}
})
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser

async function verifyBoot(browser,port,out,assetRequests){
 const url='http://127.0.0.1:'+port+'/'
 const ready=page=>page.waitForFunction(()=>document.querySelector('#bootScreen')?.dataset.state==='ready'&&!document.querySelector('#menu').inert&&!document.querySelector('#endless').disabled&&!document.querySelector('#campaign').disabled,undefined,{timeout:65000})
 const snapshot=page=>page.evaluate(()=>({progress:document.querySelector('#bootProgress').value,state:document.querySelector('#bootScreen').dataset.state||'loading',inert:document.querySelector('#menu').inert,menuVisibility:getComputedStyle(document.querySelector('#menu')).visibility,screenHidden:document.querySelector('#bootScreen').hidden,status:document.querySelector('#bootStatus').textContent,ms:performance.now(),engine:globalThis.__battleRenderStats?.engine}))
 const report=[]
 // Real HTTP cold/warm navigation in the same browser context, with production-like immutable asset caching.
 const context=await browser.newContext({viewport:{width:844,height:390},reducedMotion:'reduce'})
 try{
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message))
  const before=assetRequests();await page.goto(url+'?boot=cold');await ready(page)
  const cold=await snapshot(page),coldRequests=assetRequests()-before
  assert.equal(cold.progress,100);assert(cold.screenHidden&&!cold.inert&&cold.menuVisibility==='visible');assert(coldRequests>0)
  await page.screenshot({path:resolve(out,'boot-cold-ready.png')})
  const hotBefore=assetRequests();await page.goto(url+'?boot=hot');await ready(page)
  const hot=await snapshot(page),hotRequests=assetRequests()-hotBefore
  assert.equal(hot.progress,100);assert(hotRequests<coldRequests,'immutable asset cache not reused: '+hotRequests+'/'+coldRequests)
  await page.locator('#endless').click();await page.waitForFunction(()=>phase==='play'&&s.t>.1&&globalThis.__battleRenderStats?.engine==='Canvas')
  const fallback=await page.evaluate(()=>globalThis.__battleRenderStats.fallbackReason);assert.equal(fallback,'webgl-unavailable')
  await page.screenshot({path:resolve(out,'boot-first-battle.png')})
  assert.deepEqual(errors,[])
  report.push({case:'cold/warm and first battle (Canvas)',cold,hot,coldRequests,hotRequests,fallback})
 }finally{await context.close()}
 for(const viewport of [{width:390,height:844},{width:844,height:390}]){
  const page=await browser.newPage({viewport,reducedMotion:'reduce'})
  let release;const held=new Promise(r=>release=r)
  const gameAsset=/\/assets\/game-[^/]+\.js(?:\?.*)?$/
  try{
   await page.route(gameAsset,async route=>{await held;await route.continue()})
   await page.goto(url+'?boot=slow',{waitUntil:'commit'})
   await page.waitForFunction(()=>document.querySelector('#bootProgress')?.value===55,undefined,{timeout:20000})
   const pending=await snapshot(page)
   assert.equal(pending.progress,55);assert(pending.inert&&!pending.screenHidden&&pending.menuVisibility==='hidden')
   assert(await page.locator('#bootScreen').isVisible());assert(await page.locator('#menu').isHidden())
   const geometry=await page.locator('#bootScreen .bootInner').boundingBox();assert(geometry&&geometry.x>=0&&geometry.y>=0&&geometry.x+geometry.width<=viewport.width+1&&geometry.y+geometry.height<=viewport.height+1)
   await page.screenshot({path:resolve(out,'boot-slow-'+viewport.width+'.png')})
   release();await ready(page)
   const complete=await snapshot(page);assert.equal(complete.progress,100)
   report.push({case:'held critical script',viewport,pending,complete})
  }finally{release();await page.close()}
 }
 // CSS is no longer a render-blocking dependency of the bootstrap HTML.
 const cssPage=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'})
 let releaseCss,seenCss;const cssHeld=new Promise(r=>releaseCss=r),cssSeen=new Promise(r=>seenCss=r)
 try{
  await cssPage.route(/\/assets\/[^/]+\.css(?:\?.*)?$/,async route=>{seenCss();await cssHeld;await route.continue()})
  await cssPage.goto(url+'?boot=css',{waitUntil:'commit'})
  await Promise.race([cssSeen,new Promise((_,reject)=>setTimeout(()=>reject(Error('stylesheet request not observed')),20000))])
  await cssPage.waitForFunction(()=>document.querySelector('#bootScreen')&&!document.querySelector('#bootScreen').hidden)
  const pending=await snapshot(cssPage);assert.equal(pending.progress,0);assert(pending.inert&&pending.menuVisibility==='hidden')
  const cdp=await cssPage.context().newCDPSession(cssPage);const {data}=await cdp.send('Page.captureScreenshot',{format:'png'});await writeFile(resolve(out,'boot-before-styles.png'),Buffer.from(data,'base64'));await cdp.detach()
  releaseCss();await ready(cssPage);report.push({case:'bootstrap visible before game CSS',pending,complete:await snapshot(cssPage)})
 }finally{releaseCss();await cssPage.close()}
 const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'})
 const gameAsset=/\/assets\/game-[^/]+\.js(?:\?.*)?$/
 try{
  await page.route(gameAsset,route=>route.abort('failed'))
  await page.goto(url+'?boot=failed')
  await page.waitForFunction(()=>document.querySelector('#bootScreen')?.dataset.state==='failed')
  const failed=await snapshot(page)
  assert(failed.inert&&!failed.screenHidden&&failed.progress<100);assert(await page.locator('#bootRetry').isVisible())
  await page.screenshot({path:resolve(out,'boot-failed.png')})
  await page.unroute(gameAsset)
  await page.locator('#bootRetry').click();await ready(page)
  const recovered=await snapshot(page);assert.equal(recovered.progress,100)
  await page.locator('#campaign').click();await page.waitForFunction(()=>phase==='play'&&s.t>.1)
  report.push({case:'critical failure and reload recovery',failed,recovered})
 }finally{await page.close()}
 const modulePage=await browser.newPage({viewport:{width:844,height:390},reducedMotion:'reduce'})
 try{
  await modulePage.route('**/*',route=>route.request().resourceType()==='script'?route.abort('failed'):route.continue())
  await modulePage.goto(url+'?boot=entry-failed')
  await modulePage.waitForFunction(()=>document.querySelector('#bootScreen')?.dataset.state==='failed',undefined,{timeout:20000})
  const failed=await snapshot(modulePage);assert.equal(failed.progress,0);assert(failed.inert&&!failed.screenHidden);assert(await modulePage.locator('#bootRetry').isVisible())
  await modulePage.screenshot({path:resolve(out,'boot-entry-failed.png')})
  report.push({case:'entry module unavailable',failed})
 }finally{await modulePage.close()}
 return report
}

const results=[]

async function verifyFixedSkillDock(browser,port,out){
 const reports=[];
 for(const [width,height] of [[320,568],[390,844],[844,390],[1280,720]]){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,hasTouch:width<900,reducedMotion:'reduce'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const tag=width+'x'+height;
  try{
   await page.goto('http://127.0.0.1:'+port+'/?hud=skill-dock');
   await page.waitForFunction(()=>document.querySelector('#bootScreen')?.dataset.state==='ready',undefined,{timeout:65000});
   const activate=async id=>width<900?page.locator('#'+id).tap():page.locator('#'+id).click();
   await activate('endless');await page.waitForFunction(()=>phase==='play'&&s.t>.1);
   const snapshot=()=>page.evaluate(()=>{
    const rect=e=>{const b=e.getBoundingClientRect();return {x:b.x,y:b.y,w:b.width,h:b.height,right:b.right,bottom:b.bottom}};
    const m=$('manualSurge'),a=$('airstrikeButton'),hud=$('hud'),dock=$('skillDock'),status=document.querySelector('.combatHud'),guide=$('sortieGuide');
    const h=rect(hud),style=getComputedStyle(hud),toast=document.querySelector('.battleToast'),hit=e=>{const b=e.getBoundingClientRect();return document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)?.closest('button')===e};
    return {manual:rect(m),palm:rect(a),dock:rect(dock),status:rect(status),toast:rect(toast),toastVisible:getComputedStyle(toast).display!=='none'&&rect(toast).h>0,readout:rect($('battleReadout')),anchor:{top:h.y+parseFloat(style.paddingTop),right:h.right-parseFloat(style.paddingRight)},manualHidden:m.hidden,manualDisabled:m.disabled,palmDisabled:a.disabled,manualHit:hit(m),palmHit:hit(a),guidePass:getComputedStyle(guide).pointerEvents==='none',road:[.125,.375,.625,.875].every(x=>document.elementFromPoint(innerWidth*x,innerHeight*.70)===$('game')),reminders:['lowDefense','tacticalAlert','weatherStatus','fieldEvent','bossPanel'].filter(id=>!$(id).hidden)};
   });
   const same=(x,y)=>Object.keys(x).every(k=>Math.abs(x[k]-y[k])<.75);
   const bounds=r=>r.x>=-1&&r.y>=-1&&r.right<=width+1&&r.bottom<=height+1&&r.h>=44;
   const stacked=width<640&&(height>460||height>=width);
   const check=(v,initial,checkRoad=true,allowExpandedGrowth=false)=>{
    // User corrected the former top-first order. Fixed slots in ordinary play;
    // allow only an explicitly expanded, overflowing readout to grow downward.
    if(!allowExpandedGrowth||!stacked){
     assert(same(v.palm,initial.palm),'palm moved '+tag+' '+JSON.stringify(v));
     if(!v.manualHidden)assert(same(v.manual,initial.manual),'manual moved '+tag);
    }else{
     assert(v.dock.y>=initial.dock.y-.75&&Math.abs(v.palm.x-initial.palm.x)<.75,'expanded dock moved sideways or upward '+tag);
    }
    assert(Math.abs(v.dock.right-v.anchor.right)<.75,'dock right anchor '+tag);
    if(stacked){
     assert(v.status.y>=v.anchor.top-.75&&v.status.bottom+3<=v.dock.y,'readout must be ABOVE skills '+tag);
     assert(v.dock.y>=Math.max(140,height*.26)+46-52-.75,'dock above adjusted readout reserve '+tag);
     if(v.toastVisible)assert(v.toast.bottom+3<=v.dock.y,'notice must be ABOVE skills '+tag);
     assert(v.dock.bottom<=height*.70,'dock blocks lower walking zone '+tag);
    }else assert(Math.abs(v.dock.y-v.anchor.top)<.75,'wide dock not anchored '+tag);
    assert(bounds(v.palm)&&(!v.manualHidden?bounds(v.manual):true),'skill hit size/bounds '+tag);
    assert(v.guidePass&&(!checkRoad||v.road),'noninteractive guide/road '+tag);
   };
   const initial=await snapshot();check(initial,initial);
   assert(initial.manual.bottom+3<=initial.palm.y&&Math.abs(initial.manual.right-initial.palm.right)<.75);
   if(stacked)assert(initial.status.bottom+3<=initial.dock.y,'readout must precede skills in portrait');
   await page.evaluate(()=>{s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.enemies=[];s.t=9;s.airstrikeEnergy=100;enemy(false,0,0,.45);s.defense=28;s.trapUntil=s.t+5;refreshTacticalStrip(s);refreshDefenseAlert(s);setGuideEnabled(true);updateSortieGuide();announce('护盾击破！');evolutionBanner(s,3,2);s.banner.started=s.t-.3;showGrowthReward(s,{lane:0,z:.3},s.quality,s.weapon);refreshGrowthHUD(s);refreshBattleNotice(s);draw(0)});
   const alerted=await snapshot();check(alerted,initial);
   assert(alerted.reminders.includes('lowDefense')&&alerted.reminders.includes('tacticalAlert')&&alerted.toastVisible,'fixture lacks real reminders/toast '+tag);
   assert(!alerted.manualDisabled&&!alerted.palmDisabled&&alerted.manualHit&&alerted.palmHit,'ready skill hit target '+tag);
   await page.screenshot({path:resolve(out,'hud-skill-dock-alerts-'+tag+'.png')});
   await activate('hudDetailsToggle');assert(await page.locator('#hudDetails').isVisible());
   const expanded=await snapshot();check(expanded,initial,false,true);
   assert(expanded.status.bottom<=height+1,'expanded HUD outside viewport '+tag);
   await page.screenshot({path:resolve(out,'hud-skill-dock-expanded-'+tag+'.png')});
   await activate('hudDetailsToggle');
   await page.evaluate(()=>{s.defense=100;s.trapUntil=0;s.noticeTime=0;s.banner=null;growthState(s).reward=null;refreshGrowthHUD(s);refreshBattleNotice(s);refreshDefenseAlert(s);refreshTacticalStrip(s);setGuideEnabled(false);s.x=s.lane=0;s.laneVelocity=0;draw(0)});
   const cleared=await snapshot();check(cleared,initial);
   if(width<900)await page.touchscreen.tap(Math.round(width*.875),Math.round(height*.70));else await page.mouse.click(width*.875,height*.70);
   assert.equal(await page.evaluate(()=>s.lane),2,'road tap did not move to outer lane '+tag);
   const lane=await page.evaluate(()=>s.lane);
   await activate('airstrikeButton');assert.equal(await page.evaluate(()=>s.airstrikeUses),1);assert.equal(await page.evaluate(()=>s.lane),lane);
   await activate('manualSurge');assert.equal(await page.evaluate(()=>s.manualSurges),1);assert.equal(await page.evaluate(()=>s.lane),lane);
   const used=await snapshot();check(used,initial);assert(used.manualDisabled&&used.palmDisabled);
   await page.evaluate(()=>{start('campaign');draw(0)});
   const campaign=await snapshot();assert(campaign.manualHidden);check(campaign,initial);
   await page.screenshot({path:resolve(out,'hud-skill-dock-campaign-'+tag+'.png')});
   await page.evaluate(()=>{start('endless');draw(0)});const returned=await snapshot();check(returned,initial);
   assert.deepEqual(errors,[]);reports.push({mode:'UX HOTFIX PATCH readout above lower portrait skills / fixed normal slots / real touch / campaign slot',width,height,initial,alerted,expanded,cleared,used,campaign,returned,roadLane:lane,errors});
  }finally{await page.close()}
 }
 return reports;
}

try{
 browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'}),args:['--disable-webgl']})
 results.push(...await verifyBoot(browser,server.address().port,out,()=>bootAssetRequests))
 results.push(...await verifyFixedSkillDock(browser,server.address().port,out))
 for(const [width,height] of [[320,568],[390,844],[1280,720]]){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:width===390?2:1,reducedMotion:'reduce'}),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto('http://127.0.0.1:'+server.address().port)
  await page.waitForFunction(()=>document.querySelectorAll('#characters button').length===4)
  await page.waitForFunction(()=>Array.from(document.querySelectorAll('#characters img')).every(i=>i.complete&&i.naturalWidth>0))
  const fit=async sel=>{const r=await page.locator(sel).evaluate(e=>{const b=e.getBoundingClientRect();return {x:b.x,y:b.y,w:b.width,h:b.height,scroll:e.scrollWidth,client:e.clientWidth}});assert(r.x>=-1&&r.x+r.w<=width+1&&r.y>=-1&&r.y+r.h<=height+1,sel+' '+JSON.stringify(r));assert(r.scroll<=r.client+2,sel+' horizontal overflow '+JSON.stringify(r));return r}
  if(width===390){
    await page.locator('#lobbyTab-settings').click();
    for(const [preset,scale] of [['low',.75],['medium',1.5],['high',2]]){
      await page.locator('#qualitySetting').selectOption(preset);
      assert.equal(await page.locator('#game').evaluate(e=>e.width),Math.floor(width*scale));
    }
    await page.locator('#qualitySetting').selectOption('medium');
  }
  await page.locator('#lobbyTab-battle').click();await fit('#menu');await page.screenshot({path:resolve(out,width+'-lobby.png')})
  await page.locator('#lobbyTab-hero').click();await page.locator('#characters button').nth(3).click();assert.equal(await page.locator('#heroName').textContent(),'机甲战士');await page.locator('#lobbyTab-battle').click()
  await page.locator('#endless').click();await page.waitForFunction(()=>phase==='play'&&s.t>.1)
  await page.evaluate(()=>{s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.buildPoints=[4,2,3,0,0,0];s.fusionMask=8;refreshTacticalStrip(s)})
  const compact=await fit('.combatHud');assert(compact.h<=52,'collapsed HUD too tall: '+compact.h)
  assert(await page.locator('#hudDetails').isHidden());assert(await page.locator('#build').isHidden());assert(await page.locator('#defenseText').isHidden());assert(await page.locator('#formation').isHidden());
  assert.match(await page.locator('#stage').textContent(),/无限 · 第 1 波/);assert.equal(await page.locator('#battleStatus').textContent(),'战斗中')
  await page.evaluate(()=>{s.lane=s.x=0});await page.locator('#stage').click();assert(await page.locator('#hudDetails').isVisible());const expanded=await fit('.combatHud');assert(expanded.h>compact.h+40)
  assert.equal(await page.evaluate(()=>s.lane),0);assert.equal(await page.evaluate(()=>phase),'play');
  assert(await page.locator('#build').isVisible());assert(await page.locator('#buildProgress').isVisible());assert(await page.locator('#heroEpicHUD').isVisible());assert(await page.locator('#formation').isVisible());
  await page.screenshot({path:resolve(out,width+'-hud-expanded.png')});
  await page.locator('#hudDetailsToggle').click();assert(await page.locator('#hudDetails').isHidden())
  await page.evaluate(()=>{s.defense=28;s.trapUntil=s.t+5;refreshTacticalStrip(s);refreshDefenseAlert(s);s.weatherWarn=true;s.weatherLane=-1;refreshWeatherStatus(s,false);s.eventKind='supply';s.eventLeft=8;refreshFieldHUD(s);$('bossPanel').hidden=false;$('bossText').textContent='首领测试';refreshBattleHeader(s,{surge:false,rest:false},true)})
  // Freeze one synchronous snapshot to inspect actual DOM visibility before next simulation tick.
  const urgent=await page.evaluate(()=>{s.weatherWarn=true;refreshWeatherStatus(s,false);$('bossPanel').hidden=false;refreshBattleHeader(s,{surge:false,rest:false},true);return ['lowDefense','tacticalAlert','weatherStatus','fieldEvent','bossPanel'].map(id=>!document.getElementById(id).hidden&&document.getElementById(id).getBoundingClientRect().height>0)})
  assert.deepEqual(urgent,[true,true,true,true,true]);
  await page.waitForFunction(()=>!document.getElementById('lowDefense').hidden)
  assert.match(await page.locator('#lowDefense').textContent(),/28%/)
  await page.locator('#hudDetailsToggle').click();assert(await page.locator('#lowDefense').isHidden());assert(await page.locator('#defenseText').isVisible());
  await page.locator('#hudDetailsToggle').click();assert(await page.locator('#lowDefense').isVisible())
  await page.evaluate(()=>{s.defense=100;s.eventKind=null;s.weatherWarn=false;s.trapUntil=0;refreshDefenseAlert(s);refreshFieldHUD(s);refreshWeatherStatus(s,false);refreshTacticalStrip(s);$('bossPanel').hidden=true})
  await page.mouse.click(width*.84,height*.70);assert.equal(await page.evaluate(()=>s.lane),2);
  await page.screenshot({path:resolve(out,width+'-hud-collapsed.png')});
  await page.evaluate(()=>{s.hp=s.maxHp*.25;s.lane=s.x=-1})
  await page.waitForFunction(()=>{const e=document.getElementById('heroHealth'),r=e.getBoundingClientRect();return !e.hidden&&e.getAttribute('aria-valuenow')==='25'&&r.x+r.width/2<innerWidth*.46})
  const left=await fit('#heroHealth')
  await page.evaluate(()=>{s.lane=s.x=2})
  await page.waitForFunction(()=>{const r=document.getElementById('heroHealth').getBoundingClientRect();return r.x+r.width/2>innerWidth*.54})
  const right=await fit('#heroHealth');assert(right.x>left.x+20);assert(await page.locator('#heroHealthPct').isVisible())
  await page.evaluate(()=>{lootHit({hp:1,z:.3,lane:0,quality:3},{damage:10});refreshGrowthHUD(s);bossBanner(s,'100 连杀','火力全开')});
  const opacity=await page.locator('#growthReward').evaluate(e=>{const c=getComputedStyle(e);return {bg:c.backgroundColor,shadow:c.boxShadow}});
  assert(/rgba\(.*0\.25(?:[01])?\)/.test(opacity.bg)&&opacity.shadow==='none',JSON.stringify(opacity));
  await page.screenshot({path:resolve(out,width+'-hud.png')})
  await page.locator('#pause').click();assert(await page.locator('#heroHealth').isHidden());await fit('#overlay');assert(await page.locator('#overlay').evaluate(e=>e.classList.contains('panelPause')))
  await page.screenshot({path:resolve(out,width+'-pause.png')})
  await page.locator('#resume').click();await page.evaluate(()=>finish(false));await fit('#overlay');assert(await page.locator('#overlay').evaluate(e=>e.classList.contains('panelDefeat')))
  assert(await page.locator('#reportTrainPanel').isVisible());assert(await page.locator('#reportTrainPanel').evaluate(e=>Boolean(e.compareDocumentPosition(document.querySelector('.reportBuildSummary'))&Node.DOCUMENT_POSITION_FOLLOWING)));assert(await page.locator('#reportBuild').isVisible());assert.equal(await page.locator('#reportMore').evaluate(e=>e.open),false);assert(await page.locator('#reportGrowthChart').isHidden());assert.equal(await page.locator('#reportSettings').evaluate(e=>e.open),false);
  await page.screenshot({path:resolve(out,width+'-defeat.png')})
  await page.locator('#reportMore>summary').click();assert(await page.locator('#reportGrowthText').isVisible());await fit('#overlay');await page.screenshot({path:resolve(out,width+'-glory-report-details.png')});
  await page.locator('#reportMore>summary').click();
  await page.locator('#retry').click();await page.evaluate(()=>finish(true));await fit('#overlay');assert(await page.locator('#overlay').evaluate(e=>e.classList.contains('panelVictory')))
  assert(await page.locator('#reportTrainPanel').isHidden());assert.equal(await page.locator('#reportMore').evaluate(e=>e.open),false);
  await page.screenshot({path:resolve(out,width+'-victory.png')})
  await page.locator('#home').click();await page.locator('#lobbyTab-collection').click();await page.locator('#codexOpen').click();await fit('#codexPanel');
  assert.equal(await page.locator('.codexTab').count(),7);assert.equal(await page.locator('.codexSection:not([hidden]) .codexCard').count(),6);assert.equal(await page.locator('.codexSection:not([hidden]) .codexGlyph').count(),6);
  assert.match(await page.locator('.codexSection:not([hidden])').textContent(),/极限火力.*2点.*4点/s);await page.screenshot({path:resolve(out,width+'-glory-codex-routes.png')});
  await page.locator('.codexTab').nth(1).click();assert.equal(await page.locator('.codexSection:not([hidden]) .codexCard').count(),4);assert.equal(await page.locator('.codexSection:not([hidden]) .codexIngredient').count(),8);assert.match(await page.locator('.codexSection:not([hidden])').textContent(),/任一4点、另一至少2点/);await fit('#codexPanel');await page.screenshot({path:resolve(out,width+'-glory-codex-fusion.png')});
  await page.locator('.codexTab').nth(3).click();assert.equal(await page.locator('.codexSection:not([hidden]) .codexCard').count(),9);assert.match(await page.locator('.codexSection:not([hidden])').textContent(),/巨兽破甲效率/);
  await page.locator('.codexTab').nth(5).click();assert.match(await page.locator('.codexSection:not([hidden])').textContent(),/未发现|已发现/);await page.locator('#codexClose').click();assert(await page.locator('#codexPanel').isHidden());await page.locator('#bestiaryOpen').click();await fit('#bestiaryPanel');await page.screenshot({path:resolve(out,width+'-bestiary.png')})
  if(width===390){
    await page.locator('#bestiaryClose').click();
    for(let i=0;i<4;i++){
      await page.evaluate(i=>{document.getElementById('world').value=String(i);start('endless');s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.enemies.length=0;},i);
      await page.waitForFunction(()=>s.t>.8);
      await page.screenshot({path:resolve(out,'world-'+i+'-canvas.png')});
      await page.evaluate(()=>menu());
    }
  }
  // Freeze simulation only for reproducible visual evidence; cross via real update().
  await page.evaluate(()=>{start('endless');s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.t=3;s.lane=s.x=0;s.gates=[{z:.18,ids:[9,0,[...rareEvolutionGates.keys()][0],1],born:0,reveal:1}];phase='pause';draw(0)})
  // Pixel-level check of the actual foreground gate, not merely instance counts.
  const veilPixels=await page.evaluate(()=>{
    const original=s.gates.slice(),P=renderer&&window.__battleRenderStats?.engine==='three-webgl2'?renderer.project:(l,z,y=0)=>{const p=project(l,z);return {...p,y:p.y-y*24*p.k}};
    const p=P(0,original[0].z,1.9),q=P(0,original[0].z,.1);
    const sx=Math.max(0,Math.floor(p.x*D-8*D)),sy=Math.max(0,Math.floor(Math.min(p.y,q.y)*D)),sw=Math.min(canvas.width-sx,Math.max(1,Math.floor(16*D))),sh=Math.min(canvas.height-sy,Math.max(1,Math.floor(Math.abs(q.y-p.y)*D)));
    if(sw<=0||sh<=0)return {changed:0,total:0};
    const before=ctx.getImageData(sx,sy,sw,sh).data;
    s.gates=[];draw(0);const without=ctx.getImageData(sx,sy,sw,sh).data;
    s.gates=original;draw(0);
    let changed=0;for(let i=0;i<before.length;i+=4)if(Math.abs(before[i]-without[i])+Math.abs(before[i+1]-without[i+1])+Math.abs(before[i+2]-without[i+2])+Math.abs(before[i+3]-without[i+3])>35)changed++;
    return {changed,total:sw*sh};
  });
  assert(veilPixels.total>0&&veilPixels.changed>veilPixels.total*.15,'Visible gate pixels missing '+JSON.stringify(veilPixels));
  await page.screenshot({path:resolve(out,width+'-energy-approach.png')})
  const crossed=await page.evaluate(()=>{phase='play';const before=s.damage;s.gates[0].z=.06001;update(.01);phase='pause';s.t+=.18;draw(0);return {buff:s.damage>before,kind:portalFlashes.at(-1)?.kind,gates:s.gates.length}})
  assert.deepEqual(crossed,{buff:true,kind:'normal',gates:0})
  await page.screenshot({path:resolve(out,width+'-energy-cross.png')})
  // Dense mixed-sized lineup immediately behind a choice row, frozen for reproducible evidence.
  await page.evaluate(()=>{start('endless');s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.t=3;s.lane=s.x=0;
    s.gates=[{z:.22,ids:[9,0,[...rareEvolutionGates.keys()][0],1],born:0,reveal:1}];
    for(const [kind,lane,z] of [[2,-1,.17],[9,1,.17],[0,0,.32],[4,-1,.37],[1,1,.37],[10,0,.55],[3,1,.67]]){enemy(false,kind,lane,z);const e=s.enemies.at(-1);e.elite=false;e.hp=e.max}
    s.enemies.find(e=>e.kind===4).small=true;phase='pause';draw(0)})
  await page.screenshot({path:resolve(out,width+'-monster-lineup.png')})
  await page.evaluate(()=>{start('endless');s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.t=3;s.lane=s.x=0;
    for(let i=0;i<4;i++){enemy(false,11+i,i%3-1,.24+i*.13);const e=s.enemies.at(-1);e.elite=false;e.shot=0}
    for(const e of s.enemies){if(e.kind!==13)updateRangedAttack(s,e,.01)}
    phase='pause';draw(0)})
  await page.screenshot({path:resolve(out,width+'-exotic-lineup.png')})
  await page.evaluate(()=>{start('endless');s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.t=3;s.lane=s.x=0;
    for(const [kind,lane,z] of [[3,-1,.24],[4,0,.27],[2,1,.30],[13,-1,.47],[14,0,.5],[12,1,.53]]){enemy(false,kind,lane,z);const e=s.enemies.at(-1);e.elite=false;e.shield=0;damage(e,1e12)}
    phase='pause';s.t+=.22;draw(0)})
  await page.screenshot({path:resolve(out,width+'-destruction.png')})
  assert.equal(await page.evaluate(()=>s.kills),6)
  // Controlled boss lineups; the battle simulation itself is not advanced for the screenshot.
  for(const themes of [['keyboard','chicken'],['cat','office'],['ball','ai'],['sentinel','world']]){
    await page.evaluate(themes=>{start('endless');s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.t=3;s.lane=s.x=0;
      themes.forEach((theme,i)=>{enemy(true,8,i===0?-.65:.65,.52+i*.13,false,true,false);const e=s.enemies.at(-1);e.theme=theme;e.worldBoss=theme==='world';e.hiddenBoss=theme==='sentinel';e.visualBornAt=2.3;e.bossAge=.7;e.themeColor=({keyboard:'#66d9ef',chicken:'#ffd16b',cat:'#ff9a45',office:'#bd91ff',ball:'#ff794e',ai:'#75f5c4',sentinel:'#d4a2ff',world:'#8ae8ff'})[theme];assignBossArt(e)});phase='play';draw(0);phase='pause'},themes)
    await page.screenshot({path:resolve(out,width+'-epoch-'+themes[0]+'.png')})
  }
  if(width===390){
    // Additional narrow-height landscape acceptance, without replacing portrait coverage.
    await page.setViewportSize({width:844,height:390});
    await page.evaluate(()=>{menu();start('endless');s.kills=15;finish(false)});
    const panel=await page.locator('#overlay').evaluate(e=>{const b=e.getBoundingClientRect();return {x:b.x,y:b.y,w:b.width,h:b.height,scroll:e.scrollWidth,client:e.clientWidth,top:e.scrollTop}});
    assert(panel.x>=-1&&panel.x+panel.w<=845&&panel.y>=-1&&panel.y+panel.h<=391&&panel.scroll<=panel.client+2&&panel.top===0,JSON.stringify(panel));
    assert.equal(await page.locator('#reportMore').evaluate(e=>e.open),false);await page.screenshot({path:resolve(out,'844-landscape-result.png')});
    await page.locator('#retry').click();assert.equal(await page.evaluate(()=>phase),'play');
    await page.evaluate(()=>{toggle();menu()});await page.locator('#lobbyTab-collection').click();await page.locator('#codexOpen').click();await page.locator('.codexTab').nth(1).click();const codeFit=await page.locator('#codexPanel').evaluate(e=>{const b=e.getBoundingClientRect();return b.x>=0&&b.y>=0&&b.right<=innerWidth+1&&b.bottom<=innerHeight+1&&e.scrollWidth<=e.clientWidth+2});assert(codeFit);await page.screenshot({path:resolve(out,'844-landscape-glory-codex.png')});await page.locator('#codexClose').click();
    const native=await page.locator('#qualitySetting').evaluate(e=>{const key=new KeyboardEvent('keydown',{key:'ArrowLeft',cancelable:true,bubbles:true});e.dispatchEvent(key);return !key.defaultPrevented});
    assert(native);results.push({width:844,height:390,mode:'Canvas landscape result/retry',errors:[]});
  }
  assert.deepEqual(errors,[]);results.push({width,height,errors,mode:'Canvas fallback layout'});await page.close()
 }
 // Four-lane fallback: four tap regions and full-height four-choice gate row.
 const fourPage=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});
 await fourPage.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){if(type==='webgl2'||type==='webgl')return null;return get.call(this,type,...args)}});
 await fourPage.goto('http://127.0.0.1:'+server.address().port+'/?lanes=4');
 await fourPage.waitForFunction(()=>typeof start==='function'&&window.__battleRenderStats?.engine==='Canvas');
 const four=await fourPage.evaluate(()=>{start('endless');s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.gates=[{z:.42,ids:evolutionGateIds(s),born:s.t,reveal:0}];phase='pause';draw(0);return {count:laneCount,ids:s.gates[0].ids.length,regions:[.125,.375,.625,.875].map(x=>laneAtScreen(x*innerWidth,innerWidth))}});
 assert.deepEqual(four,{count:4,ids:4,regions:[-1,0,1,2]});await fourPage.screenshot({path:resolve(out,'four-lanes-390-canvas.png')});
 await fourPage.evaluate(()=>{start('endless');s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.lane=s.x=0;draw(0)});
 await fourPage.keyboard.press('e');
 const right=await fourPage.evaluate(()=>({x:s.x,lane:s.lane,ready:s.playerBlinkReady> s.t}));
 assert.deepEqual(right,{x:2,lane:2,ready:true});
 assert.equal(await fourPage.locator('#blinkRight,#blinkLeft').count(),0);assert.match(await fourPage.locator('#blinkStatus').textContent(),/闪现 [1-8]s/);
 assert.equal(await fourPage.locator('#blinkChargeCount').textContent(),'0/1');
 assert.equal(await fourPage.locator('#blinkControls button').count(),0);
 assert.equal(await fourPage.locator('#blinkControls').evaluate(e=>getComputedStyle(e).pointerEvents),'none');
 await fourPage.evaluate(()=>{s.t=s.playerBlinkReady-4;draw(0)});
 const progress=Number(await fourPage.locator('#blinkChargeTrack').getAttribute('aria-valuenow'));assert(progress>=50&&progress<55);
 await fourPage.keyboard.press('q');assert(await fourPage.evaluate(()=>s.lane===1&&s.playerBlinkReady>s.t));
 await fourPage.evaluate(()=>{s.lane=s.x=2;s.laneVelocity=0});
 await fourPage.evaluate(()=>{s.t=s.playerBlinkReady;settleBlinkCharge(s);draw(0)});
 assert.equal(await fourPage.locator('#blinkChargeCount').textContent(),'1/1');
 assert.equal(await fourPage.locator('#blinkChargeTrack').getAttribute('aria-valuenow'),'100');
 await fourPage.keyboard.press('q');assert.equal(await fourPage.evaluate(()=>s.x),0);
 await fourPage.evaluate(()=>{toggle();draw(0)});assert(await fourPage.locator('#blinkControls').isHidden());
 await fourPage.keyboard.press('e');assert.equal(await fourPage.evaluate(()=>s.x),0);
 // Real mouse click: full three-interval blink and cooldown single-step fallback.
 await fourPage.evaluate(()=>{start('endless');s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.lane=s.x=-1;draw(0)});
 await fourPage.mouse.click(390*.875,844*.65);assert(await fourPage.evaluate(()=>s.x===2&&s.lane===2&&s.playerBlinkReady>s.t));
 const mouseDeadline=await fourPage.evaluate(()=>s.playerBlinkReady);
 await fourPage.mouse.click(390*.125,844*.65);assert(await fourPage.evaluate(deadline=>s.lane===1&&s.playerBlinkReady===deadline,mouseDeadline));
 await fourPage.close();
 // Real touch taps, mode switching and shared save, portrait and landscape.
 const touch=await browser.newPage({viewport:{width:320,height:568},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 const touchErrors=[];touch.on('pageerror',e=>touchErrors.push(e.message));
 await touch.goto('http://127.0.0.1:'+server.address().port+'/?qa=1');
 await touch.waitForFunction(()=>typeof start==='function'&&window.__battleRenderStats?.engine==='Canvas');
 await touch.evaluate(()=>localStorage.setItem('rampage-v01',JSON.stringify({coins:123,kills:5,level:2})));
 await touch.goto('http://127.0.0.1:'+server.address().port+'/?qa=1&lanes=4');await touch.waitForFunction(()=>typeof start==='function'&&window.__battleRenderStats?.engine==='Canvas'&&laneCount===4);
 assert.equal(await touch.locator('#laneSwitch').count(),0);
 assert.equal(new URL(touch.url()).searchParams.get('qa'),'1');
 assert.equal(await touch.evaluate(()=>JSON.parse(localStorage.getItem('rampage-v01')).coins),123);
 for(const [width,height] of [[320,568],[844,390]]){
   await touch.setViewportSize({width,height});
   await touch.evaluate(()=>{start('endless');s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.lane=s.x=0;draw(0)});
   assert.equal(await touch.locator('#blinkRight,#blinkLeft').count(),0);
   const near=Math.round(width*.625),far=Math.round(width*.875),left=Math.round(width*.125),y=Math.round(height*.65);
   await touch.touchscreen.tap(near,y);assert.equal(await touch.evaluate(()=>s.lane),1);
   await touch.touchscreen.tap(near,y);assert.equal(await touch.evaluate(()=>s.playerBlinkReady),undefined);
   await touch.evaluate(()=>{s.x=s.lane=-1;s.laneVelocity=0});
   await touch.touchscreen.tap(far,y);assert(await touch.evaluate(()=>s.x===2&&s.lane===2&&s.playerBlinkReady>s.t));
   const deadline=await touch.evaluate(()=>s.playerBlinkReady);
   await touch.touchscreen.tap(left,y);assert(await touch.evaluate(d=>s.lane===1&&s.playerBlinkReady===d,deadline));
   await touch.touchscreen.tap(left,y);assert(await touch.evaluate(d=>s.lane===0&&s.playerBlinkReady===d,deadline));
   assert.match(await touch.locator('#blinkStatus').textContent(),/闪现 [1-8]s/);
   assert.equal(await touch.locator('#blinkChargeCount').textContent(),'0/1');
   const fitCharge=await touch.locator('#blinkControls').evaluate(e=>{const b=e.getBoundingClientRect();return b.x>=0&&b.y>=0&&b.right<=innerWidth&&b.bottom<=innerHeight&&getComputedStyle(e).pointerEvents==='none'});assert(fitCharge);
   await touch.screenshot({path:resolve(out,'blink-charge-'+width+'x'+height+'.png')});
   await touch.locator('#pause').tap();assert(await touch.locator('#blinkControls').isHidden());
   await touch.locator('#resume').tap();assert.match(await touch.locator('#blinkStatus').textContent(),/闪现 [1-8]s/);
   await touch.evaluate(()=>{s.kills=8;finish(false)});
   await touch.locator('#retry').tap();assert(await touch.evaluate(()=>s.x===0&&s.playerBlinkReady==null));
   await touch.screenshot({path:resolve(out,'v277-touch-'+width+'.png')});
   // LIVE PLAY FINAL: existing alert and guide surfaces, no additional controls.
   await touch.evaluate(()=>{setGuideEnabled(true);s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.t=3;grantSupport(s,5);s.t=5;updateSupport(s);s.firstGateAt=3;s.weaponLevel=1;s.t=22;refreshTacticalStrip(s);updateSortieGuide();draw(0)});
   assert.match(await touch.locator('#tacticalAlert').textContent(),/3秒内撤离/);
   assert.match(await touch.locator('#sortieGuide').textContent(),/援军即将撤离/);
   await touch.evaluate(()=>{s.enemies=[];enemy(false,0,laneMax,.19);s.enemies[0].hp=s.enemies[0].max=1e9;refreshDefenseAlert(s);updateSortieGuide();draw(0)});
   assert.match(await touch.locator('#lowDefense').textContent(),/漏怪预警.*100%/);assert.match(await touch.locator('#sortieGuide').textContent(),/先拦截/);
   const coachFit=await touch.evaluate(()=>['lowDefense','tacticalAlert','sortieGuide'].every(id=>{const e=$(id),b=e.getBoundingClientRect();return !e.hidden&&b.width>0&&b.height>0&&b.x>=-1&&b.y>=-1&&b.right<=innerWidth+1&&b.bottom<=innerHeight+1}));assert(coachFit);
   await touch.screenshot({path:resolve(out,'live-play-coach-'+width+'x'+height+'.png')});
   await touch.evaluate(()=>{s.enemies=[];s.t=25;updateSupport(s);s.t=30;s.defense=0;s.breach={lane:laneMax,t:30};finish(false,'breach')});
   assert.match(await touch.locator('#reportAdvice').textContent(),/援军到期撤离/);
   assert.match(await touch.locator('#reportNextBuild').textContent(),/20秒/);
   await touch.screenshot({path:resolve(out,'live-play-defeat-'+width+'x'+height+'.png')});
   await touch.evaluate(()=>menu());
 }
 // A pointer started before rotation must not select a lane using stale coordinates.
 await touch.evaluate(()=>{start('endless');s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.lane=s.x=0;draw(0);canvas.dispatchEvent(new PointerEvent('pointerdown',{pointerId:7,isPrimary:true,button:0,clientX:200,clientY:150,pointerType:'touch'}))});
 await touch.setViewportSize({width:390,height:844});await touch.waitForFunction(()=>W===390&&H===844&&gesture===null);
 await touch.evaluate(()=>canvas.dispatchEvent(new PointerEvent('pointerup',{pointerId:7,isPrimary:true,button:0,clientX:380,clientY:150,pointerType:'touch'})));
 assert.equal(await touch.evaluate(()=>s.lane),0);await touch.evaluate(()=>menu());
 await touch.goto('http://127.0.0.1:'+server.address().port+'/?qa=1&lanes=3');await touch.waitForFunction(()=>typeof start==='function'&&window.__battleRenderStats?.engine==='Canvas'&&laneCount===4);
 assert.equal(await touch.locator('#laneSwitch').count(),0);assert.equal(await touch.evaluate(()=>JSON.parse(localStorage.getItem('rampage-v01')).coins),123);assert(await touch.locator('#blinkControls').isHidden());assert.deepEqual(touchErrors,[]);
 results.push({mode:'V2.7.7 actual touch / legacy links / shared progress',viewports:[[320,568],[844,390]],errors:touchErrors});await touch.close();
 // RELEASE CHECK: native controls and real AudioContext (not an audible-device test).
 for(const [four,width,height] of [[true,390,844],[true,844,390]]){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,hasTouch:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   if(!localStorage.getItem('rampage-v01'))localStorage.setItem('rampage-v01',JSON.stringify({coins:400,training:0,campaignUnlocked:7}));
   const Native=window.AudioContext||window.webkitAudioContext;window.__qaAudio=[];
   if(Native)window.AudioContext=class extends Native{
    constructor(...args){super(...args);this.qa={context:this,gains:[],notes:0};window.__qaAudio.push(this.qa)}
    createGain(){const node=super.createGain();this.qa.gains.push(node);return node}
    createOscillator(){const node=super.createOscillator();this.qa.notes++;return node}
   };
  });
  await page.goto('http://127.0.0.1:'+server.address().port+'/?qa=release'+(four?'&lanes=4':''));
  await page.waitForFunction(()=>typeof start==='function'&&window.__battleRenderStats?.engine==='Canvas');
  assert.equal(await page.locator('#blinkLeft,#blinkRight').count(),0);
  assert.match(await page.locator('#trainingHint').textContent(),/400\/100/);
  await page.locator('#lobbyTab-settings').click();await page.locator('#menu .volumePanel summary').click();
  await page.waitForFunction(()=>window.__qaAudio.length===2&&window.__qaAudio.every(a=>a.context.state==='running'&&a.gains.length>0));
  const set=async(id,value)=>{await page.locator('#'+id).evaluate((e,v)=>{e.value=String(v);e.dispatchEvent(new Event('input',{bubbles:true}))},value)};
  await set('audioMasterLobby',60);await set('audioMusicLobby',50);await set('audioSfxLobby',80);
  await page.waitForFunction(()=>Math.abs(__qaAudio[0].gains[0].gain.value-.3456)<.003&&Math.abs(__qaAudio[1].gains[0].gain.value-.165)<.003&&__qaAudio[1].notes>0);
  const checkSilent=async(label)=>{try{await page.waitForFunction(()=>__qaAudio.every(a=>Math.abs(a.gains[0].gain.value)<.001),null,{timeout:5000})}catch(error){console.error(label,await page.evaluate(()=>({prefs:JSON.parse(localStorage.getItem('rampage-audio-v1')),phase,audio:__qaAudio.map(a=>({gain:a.gains[0]?.gain.value,state:a.context.state,time:a.context.currentTime,notes:a.notes}))})));throw error}};
  await set('audioMasterLobby',0);
  assert.equal(await page.evaluate(()=>audioPrefs.values.master),0);
  await checkSilent('master zero');
  assert.equal(await page.locator('#audioMasterPause').inputValue(),'0');
  await set('audioMasterLobby',60);
  await page.locator('#lobbyTab-battle').click();await page.locator('#campaignStage').selectOption('7');
  await page.locator('#campaign').click();
  await page.waitForFunction(()=>phase==='play'&&s.campaignStage===7);
  await page.evaluate(()=>{s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.enemies=[]});
  const damage=await page.evaluate(()=>s.damage);
  await page.locator('#pause').click();await page.locator('#overlay .volumePanel summary').click();
  assert.equal(await page.locator('#audioMasterPause').inputValue(),'60');
  assert.equal(await page.locator('#audioMusicPause').inputValue(),'50');
  await set('audioSfxPause',0);assert.equal(await page.locator('#audioSfxLobby').inputValue(),'0');
  await checkSilent('pause and effects zero');
  await set('audioSfxPause',80);await page.locator('#resume').click();
  await page.waitForFunction(()=>phase==='play'&&Math.abs(__qaAudio[0].gains[0].gain.value-.3456)<.003&&Math.abs(__qaAudio[1].gains[0].gain.value-.165)<.003);
  await page.evaluate(()=>{s.hp=0;finish(false)});
  assert(await page.locator('#reportTrainPanel').isVisible());
  assert.match(await page.locator('#reportTrainHint').textContent(),/400\/100/);
  await page.locator('#reportTrain').click();
  assert.match(await page.locator('#reportTrainHint').textContent(),/300\/150/);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('rampage-v01')).training),1);
  await page.screenshot({path:resolve(out,'release-stage8-'+width+'x'+height+'.png')});
  await page.locator('#retry').click();
  assert(await page.evaluate(d=>phase==='play'&&s.campaignStage===7&&Math.abs(s.damage-d*1.05)<1e-8,damage));
  await page.evaluate(()=>{best.coins=0;s.hp=0;finish(false)});
  assert(await page.locator('#reportTrain').isDisabled());assert.match(await page.locator('#reportTrainHint').textContent(),/还差 150/);
  await page.reload();await page.waitForFunction(()=>typeof start==='function'&&phase==='menu');
  assert.equal(await page.locator('#audioMasterLobby').inputValue(),'60');assert.equal(await page.locator('#audioMusicLobby').inputValue(),'50');assert.equal(await page.locator('#audioSfxLobby').inputValue(),'80');
  assert.match(await page.locator('#trainingHint').textContent(),/Lv\.1/);
  assert.deepEqual(errors,[]);
  results.push({mode:'RELEASE CHECK native WebAudio/range/controlled stage8 defeat-upgrade-retry/reload',four,width,height,errors});await page.close();
 }
 results.push(...await rebirthColorEvidence(browser,server.address().port,out,'Canvas'))
 results.push(...await rebirthAuraEvidence(browser,server.address().port,out,'Canvas'))
 results.push(...await rebirthHeroEvidence(browser,server.address().port,out,'Canvas'))
 results.push(...await lobbyFeedbackEvidence(browser,server.address().port,out,'Canvas'))
 results.push(...await locomotionFeedbackEvidence(browser,server.address().port,out,'Canvas'))
 results.push(...await ecologyFeedbackEvidence(browser,server.address().port,out,'Canvas'))
 results.push(...await dopamineSurgeEvidence(browser,server.address().port,out,'Canvas'))
 results.push(...await dopamineAirstrikeEvidence(browser,server.address().port,out,'Canvas'))
 results.push(...await sensoryBattleEvidence(browser,server.address().port,out,'Canvas'))
 results.push(...await weaponExperienceEvidence(browser,server.address().port,out,'Canvas'))
 results.push(...await dopamineStreetEvidence(browser,server.address().port,out,'Canvas'))
 results.push(...await dopamineCostumeEvidence(browser,server.address().port,out,'Canvas'))
 results.push(...await costumeFitEvidence(browser,server.address().port,out,'Canvas'))
 results.push(...await heroHallEvidence(browser,server.address().port,out,'Canvas'))
 results.push(...await themeEvidence(browser,server.address().port,out,'Canvas'))
 console.log('PASS: RELEASE CHECK native Chromium WebAudio, volume synchronization/persistence and stage 8 defeat-upgrade-retry on both orientations');
 console.log('PASS: production browser, 3 full viewport checks plus landscape result/retry, six UI screens, real portraits, no page errors or horizontal overflow')
}finally{await writeFile(resolve(out,'report.json'),JSON.stringify(results,null,2));await browser?.close();server.close()}
