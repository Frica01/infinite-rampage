// Real browser layout smoke; intentionally allows software rendering/Canvas fallback.
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {createReadStream} from 'node:fs'
import {mkdir,stat,writeFile} from 'node:fs/promises'
import {resolve,sep,extname} from 'node:path'
import {chromium} from 'playwright-core'
const root=resolve('dist'),out=resolve('tests/v246-ui-evidence')
await mkdir(out,{recursive:true})
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.png':'image/png','.glb':'model/gltf-binary','.svg':'image/svg+xml'}
const server=createServer(async(req,res)=>{
 const path=resolve(root,'.'+new URL(req.url,'http://localhost').pathname.replace(/^\/$/,'/index.html'))
 if(!path.startsWith(root+sep)){res.writeHead(403).end();return}
 try{if(!(await stat(path)).isFile())throw Error('not file');res.writeHead(200,{'content-type':mime[extname(path)]||'application/octet-stream'});createReadStream(path).pipe(res)}catch{res.writeHead(404).end()}
})
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser
const results=[]
try{
 browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'}),args:['--disable-webgl']})
 for(const [width,height] of [[320,568],[390,844],[1280,720]]){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:width===390?2:1,reducedMotion:'reduce'}),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto('http://127.0.0.1:'+server.address().port)
  await page.waitForFunction(()=>document.querySelectorAll('#characters button').length===4)
  await page.waitForFunction(()=>Array.from(document.querySelectorAll('#characters img')).every(i=>i.complete&&i.naturalWidth>0))
  const fit=async sel=>{const r=await page.locator(sel).evaluate(e=>{const b=e.getBoundingClientRect();return {x:b.x,y:b.y,w:b.width,h:b.height,scroll:e.scrollWidth,client:e.clientWidth}});assert(r.x>=-1&&r.x+r.w<=width+1&&r.y>=-1&&r.y+r.h<=height+1,sel+' '+JSON.stringify(r));assert(r.scroll<=r.client+2,sel+' horizontal overflow '+JSON.stringify(r));return r}
  if(width===390){
    for(const [preset,scale] of [['low',.75],['medium',1.5],['high',2]]){
      await page.locator('#qualitySetting').selectOption(preset);
      assert.equal(await page.locator('#game').evaluate(e=>e.width),Math.floor(width*scale));
    }
    await page.locator('#qualitySetting').selectOption('medium');
  }
  await fit('#menu');await page.screenshot({path:resolve(out,width+'-lobby.png')})
  await page.locator('#characters button').nth(3).click();assert.equal(await page.locator('#heroName').textContent(),'机甲战士')
  await page.locator('#endless').click();await page.waitForFunction(()=>phase==='play'&&s.t>.1)
  await page.evaluate(()=>{s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.buildPoints=[4,2,3,0,0,0];s.fusionMask=8;s.trapUntil=s.t+5;refreshTacticalStrip(s)})
  const compact=await fit('.combatHud');assert(compact.h<=145,'compact HUD too tall: '+compact.h)
  assert(await page.locator('#hudDetails').isHidden())
  await page.locator('#hudDetailsToggle').click();assert(await page.locator('#hudDetails').isVisible());const expanded=await fit('.combatHud');assert(expanded.h>compact.h)
  await page.locator('#hudDetailsToggle').click();assert(await page.locator('#hudDetails').isHidden())
  await page.evaluate(()=>{s.hp=s.maxHp*.25;s.lane=s.x=-1})
  await page.waitForFunction(()=>{const e=document.getElementById('heroHealth'),r=e.getBoundingClientRect();return !e.hidden&&e.getAttribute('aria-valuenow')==='25'&&r.x+r.width/2<innerWidth*.46})
  const left=await fit('#heroHealth')
  await page.evaluate(()=>{s.lane=s.x=1})
  await page.waitForFunction(()=>{const r=document.getElementById('heroHealth').getBoundingClientRect();return r.x+r.width/2>innerWidth*.54})
  const right=await fit('#heroHealth');assert(right.x>left.x+20);assert(await page.locator('#heroHealthPct').isVisible())
  await page.evaluate(()=>{lootHit({hp:1,z:.3,lane:0,quality:3},{damage:10});refreshGrowthHUD(s);bossBanner(s,'100 连杀','火力全开')});
  const opacity=await page.locator('#growthReward').evaluate(e=>{const c=getComputedStyle(e);return {bg:c.backgroundColor,shadow:c.boxShadow}});
  assert(/rgba\(.*0\.25(?:[01])?\)/.test(opacity.bg)&&opacity.shadow==='none',JSON.stringify(opacity));
  await page.screenshot({path:resolve(out,width+'-hud.png')})
  await page.locator('#pause').click();assert(await page.locator('#heroHealth').isHidden());await fit('#overlay');assert(await page.locator('#overlay').evaluate(e=>e.classList.contains('panelPause')))
  await page.screenshot({path:resolve(out,width+'-pause.png')})
  await page.locator('#resume').click();await page.evaluate(()=>finish(false));await fit('#overlay');assert(await page.locator('#overlay').evaluate(e=>e.classList.contains('panelDefeat')))
  await page.screenshot({path:resolve(out,width+'-defeat.png')})
  await page.locator('#retry').click();await page.evaluate(()=>finish(true));await fit('#overlay');assert(await page.locator('#overlay').evaluate(e=>e.classList.contains('panelVictory')))
  await page.screenshot({path:resolve(out,width+'-victory.png')})
  await page.locator('#home').click();await page.locator('#bestiaryOpen').click();await fit('#bestiaryPanel');await page.screenshot({path:resolve(out,width+'-bestiary.png')})
  if(width===390){
    await page.locator('#bestiaryClose').click();
    for(let i=0;i<4;i++){
      await page.evaluate(i=>{document.getElementById('world').value=String(i);start('endless');s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.enemies.length=0;},i);
      await page.waitForFunction(()=>s.t>.8);
      await page.screenshot({path:resolve(out,'world-'+i+'-canvas.png')});
      await page.evaluate(()=>menu());
    }
  }
  assert.deepEqual(errors,[]);results.push({width,height,errors,mode:'Canvas fallback layout'});await page.close()
 }
 console.log('PASS: production browser, 3 viewport sizes, six UI screens, real portraits, no page errors or horizontal overflow')
}finally{await writeFile(resolve(out,'report.json'),JSON.stringify(results,null,2));await browser?.close();server.close()}
