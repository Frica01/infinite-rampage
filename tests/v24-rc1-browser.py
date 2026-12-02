"""Chromium Canvas recovery path with a deliberately faulted Three adapter.
No real Three, GLB loading, GPU or actual device performance is measured here.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import shutil,os
root=Path(__file__).resolve().parents[1]
html=(root/'index.html').read_text().replace('<script type="module" src="./main.mjs"></script>','').replace('<link rel="stylesheet" href="style.css">','<style>'+(root/'style.css').read_text()+'</style>')
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for w,h in [(320,568),(390,844),(1280,720)]:
  page=browser.new_page(viewport={'width':w,'height':h},is_mobile=w<500,has_touch=w<500,device_scale_factor=1);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(html)
  page.evaluate('''()=>{const store={};Object.defineProperty(window,'localStorage',{value:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v)}}});window.testModelState='asset-loading';window.testRenders=0;window.createBattleRenderer=()=>({lost:false,readiness:()=>window.testModelState,render(){window.testRenders++;throw Error('injected render error')},stats:()=>({engine:'three-webgl2',calls:42,triangles:1000}),suspendTiming(){}})}''')
  for f in ('audio.js','visuals.js','boss-skills.js','game.js'):page.add_script_tag(content=(root/f).read_text())
  page.wait_for_function("window.__battleRenderStats?.fallbackReason==='asset-loading'")
  assert '资源加载中' in page.locator('#battleEngine').inner_text();assert page.evaluate('testRenders')==0
  page.evaluate("()=>{start('endless');s.spawn=s.gate=s.nestTimer=s.lootTimer=999;enemy(false,0,0,.8);window.testModelState='ready'}")
  page.wait_for_function("window.__battleRenderStats?.fallbackReason==='render-error'")
  page.wait_for_function("s.t>1.2&&perfHistory.length>0",timeout=10000)
  result=page.evaluate("()=>({samples:perfHistory.slice(),calls:testRenders,time:s.t,engine:window.__battleRenderStats.engine,scene:getComputedStyle($('scene3d')).visibility})")
  assert result['calls']==1 and result['engine']=='Canvas' and result['scene']=='hidden' and all(x['engine']=='Canvas' and x['calls'] is None and x['triangles'] is None for x in result['samples']),result
  page.evaluate('toggle()');page.wait_for_timeout(100);before=page.evaluate('s.t');page.wait_for_timeout(250);assert page.evaluate('s.t')==before
  page.evaluate('menu()');page.wait_for_function("$('battleEngine').textContent.includes('三维绘制异常')")
  if w==390 and os.getenv('RC1_LOBBY'):page.screenshot(path=os.environ['RC1_LOBBY'])
  assert page.locator('#menu').is_visible() and not errors,errors
  print(f'PASS: real Chromium {w}x{h}: loading notice, injected render exception, Canvas continues, stale stats cleared, pause and lobby usable')
  page.close()
 browser.close()
