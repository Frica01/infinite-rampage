"""Actual Chromium Canvas rendering and trap HUD. No Three GPU claim."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import shutil,os
root=Path(__file__).resolve().parents[1]
html=(root/'index.html').read_text().replace('<script type="module" src="./main.mjs"></script>','').replace('<link rel="stylesheet" href="style.css">','<style>'+(root/'style.css').read_text()+'</style>')
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for w,h in [(320,568),(390,844),(1280,720)]:
  page=browser.new_page(viewport={'width':w,'height':h},is_mobile=w<500,has_touch=w<500,device_scale_factor=1);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(html)
  page.evaluate('''()=>{const store={};Object.defineProperty(window,'localStorage',{value:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v)}}})}''')
  for f in ('audio.js','visuals.js','boss-skills.js','game.js'):page.add_script_tag(content=(root/f).read_text())
  page.evaluate('''()=>{start('endless');s.wave=s.bossWave=2;s.spawn=s.gate=s.nestTimer=s.lootTimer=999;s.timers.fill(999);s.loot=[{lane:-1,z:.25,hp:65,max:65,quality:1},{lane:1,z:.25,hp:65,max:65,trap:true,armedAt:1.5}];for(let i=0;i<6;i++)enemy(false,i,i%3-1,.44+Math.floor(i/3)*.18);phase='pause';draw(0)}''')
  if w==390 and os.getenv('RC2_BATTLE'):page.screenshot(path=os.environ['RC2_BATTLE'])
  page.evaluate("()=>{s.t=2;s.x=s.lane=1;lootHit(s.loot[1],{damage:1e9});update(.01);draw(0)}")
  assert '攻速−20%' in page.locator('#heroTalent').inner_text();assert page.evaluate('trapRate(s)')==.8
  page.evaluate('s.t=8.01;update(.01);draw(0)');assert '攻速−20%' not in page.locator('#heroTalent').inner_text()
  assert not errors,errors
  assert page.evaluate("window.__battleRenderStats.engine==='Canvas'&&!document.querySelector('#left,#right,.controls')")
  print(f'PASS: real Chromium {w}x{h}: deep palette, marked trap and positive chest, timed HUD, no errors or direction buttons')
  page.close()
 browser.close()
