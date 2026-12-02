"""Real Chromium Canvas and bestiary DOM; portrait URLs injected from actual packaged assets."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import shutil,base64,os
root=Path(__file__).resolve().parents[1]
html=(root/'index.html').read_text().replace('<script type="module" src="./main.mjs"></script>','').replace('<link rel="stylesheet" href="style.css">','<style>'+(root/'style.css').read_text()+'</style>')
images={'./assets/portraits/'+p.name:'data:image/png;base64,'+base64.b64encode(p.read_bytes()).decode() for p in (root/'assets/portraits').glob('enemy*.png')}
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for w,h in [(320,568),(390,844),(1280,720)]:
  page=browser.new_page(viewport={'width':w,'height':h},is_mobile=w<500,has_touch=w<500,device_scale_factor=1);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(html)
  page.evaluate('data=>{window.rampageEnemyPortraits=data;const store={};Object.defineProperty(window,"localStorage",{value:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v)}}})}',images)
  for f in ('audio.js','visuals.js','boss-skills.js','game.js'):page.add_script_tag(content=(root/f).read_text())
  page.evaluate('''()=>{start('campaign');s.spawn=s.gate=s.nestTimer=s.lootTimer=999;s.timers.fill(999);for(let i=0;i<11;i++)enemy(false,i,i%3-1,.20+Math.floor(i/3)*.19);phase='pause';draw(0)}''')
  page.screenshot(path=os.environ['B7_BATTLE']) if w==390 and os.getenv('B7_BATTLE') else None
  page.evaluate('''()=>{for(const e of [...s.enemies]){catalogObserve(s,e);damage(e,1e9)}finish(false);menu();$('bestiaryOpen').click()}''')
  page.wait_for_function("[...document.querySelectorAll('#bestiaryContent img')].every(i=>i.complete&&i.naturalWidth>0)")
  result=page.evaluate('''()=>({count:document.querySelectorAll('.bestiaryCard').length,secret:document.querySelector('#bestiaryContent').textContent.includes('？？？'),progress:$('bestiaryProgress').textContent,overflow:$('bestiaryPanel').scrollWidth>$('bestiaryPanel').clientWidth+2,controls:!!document.querySelector('#left,#right,.controls')})''')
  assert result['count']==14 and result['secret'] and '11/14' in result['progress'] and not result['overflow'] and not result['controls'] and not errors,(result,errors)
  if w==390 and os.getenv('B7_CODEX'):page.screenshot(path=os.environ['B7_CODEX'])
  page.select_option('#bestiaryFilter',label='机械暴动');assert page.locator('.bestiaryCard').count()==3;page.click('#bestiaryClose');assert page.locator('#bestiaryPanel').is_hidden();print(f'PASS: real Chromium Canvas {w}x{h}: chibi battle, 14 catalog entries, secret concealed, actual portrait bytes, filter, no overflow')
  page.close()
 browser.close()
