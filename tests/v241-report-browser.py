"""Actual Chromium Canvas report, small-screen layout, replay and reset."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import shutil
root=Path(__file__).resolve().parents[1]
html=(root/'index.html').read_text().replace('<script type="module" src="./main.mjs"></script>','').replace('<link rel="stylesheet" href="style.css">','<style>'+(root/'style.css').read_text()+'</style>')
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for w,h in [(320,568),(390,844),(1280,720)]:
  page=browser.new_page(viewport={'width':w,'height':h},is_mobile=w<500,has_touch=w<500);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(html)
  page.evaluate("()=>{const store=new Map();Object.defineProperty(window,'localStorage',{value:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)}})}")
  for f in ('audio.js','visuals.js','boss-skills.js','game.js'):page.add_script_tag(content=(root/f).read_text())
  page.evaluate('''start('campaign');s.spawn=s.gate=s.nestTimer=s.lootTimer=999;s.timers.fill(999);for(let i=1;i<11;i++){s.damage=19+i*20;update(2);}s.t=22;s.damage=140;s.kills=36;s.buildPoints=[4,1,0,0,0,0];s.defense=0;finish(false,'breach')''')
  assert page.locator('#reportGrowthChart').is_visible()
  assert '防线耗尽' in page.locator('#reportAdvice').inner_text()
  assert '超频风暴' in page.locator('#reportNextBuild').inner_text()
  assert not page.evaluate('document.querySelector("#overlay").scrollWidth>document.querySelector("#overlay").clientWidth+1')
  rect=page.locator('#retry').bounding_box();assert rect and rect['y']>=0 and rect['y']+rect['height']<=h+1,rect
  if w==390:page.screenshot(path='/mnt/data/rampage-v241-report.png')
  page.locator('#retry').click();assert page.evaluate('phase==="play"&&roundRecord(s).samples.length===1')
  page.evaluate('s.hp=0;finish(false)');assert '生命耗尽' in page.locator('#reportAdvice').inner_text()
  assert '超频风暴' not in page.locator('#reportNextBuild').inner_text()
  assert not errors,errors
  print(f'PASS: Chromium {w}x{h} growth report, no horizontal overflow, visible replay, fresh run')
  page.close()
 browser.close()
