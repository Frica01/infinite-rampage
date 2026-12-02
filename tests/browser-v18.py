from pathlib import Path
from playwright.sync_api import sync_playwright
import re,base64,json
p=Path(__file__).resolve().parent.parent
html=(p/'index.html').read_text()
html=re.sub(r'<link rel="stylesheet" href="([^"]+)">',lambda m:'<style>'+ (p/m[1]).read_text()+'</style>',html)
html=re.sub(r'<script src="([^"]+)"></script>',lambda m:'<script>'+ (p/m[1]).read_text()+'</script>',html)
# Test harness provides actual GLB files to fetch without requiring network navigation.
assets={f'assets/glb/{x.name}':base64.b64encode(x.read_bytes()).decode() for x in (p/'assets/glb').glob('*.glb')}
for x in (p/'assets/portraits').glob('*.png'):
 html=html.replace('assets/portraits/'+x.name,'data:image/png;base64,'+base64.b64encode(x.read_bytes()).decode())
# Inline preview source for the harness only; production uses local PNG files.
html=html.replace("img.src='assets/portraits/hero'+i+'.png'", 'img.src='+json.dumps(['data:image/png;base64,'+base64.b64encode((p/'assets/portraits'/f'hero{i}.png').read_bytes()).decode() for i in range(4)])+'[i]')
html=html.replace('<script>', '<script>const embeddedAssets='+json.dumps(assets)+';const originalFetch=window.fetch;window.fetch=(url,...args)=>embeddedAssets[url]?Promise.resolve(new Response(Uint8Array.from(atob(embeddedAssets[url]),c=>c.charCodeAt(0)))):originalFetch(url,...args);</script><script>',1)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],timeout=8000)
 page=b.new_page(viewport={'width':1200,'height':850}); errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(html,timeout=12000,wait_until='domcontentloaded');page.wait_for_timeout(900);print('PREVIEW',page.locator('#previewStatus').inner_text(),flush=True);page.screenshot(path='/mnt/data/infinite-rampage-v1.8-lobby.png',timeout=5000);page.locator('#endless').click(timeout=4000);page.wait_for_timeout(1000);page.keyboard.press('ArrowRight');page.wait_for_timeout(300);assert page.evaluate('s.lane')==1;print('RENDER',page.locator('#perfInfo').inner_text(),page.evaluate('window.__battleRenderStats||null'),flush=True);page.screenshot(path='/mnt/data/infinite-rampage-v1.8-battle.png',timeout=5000);print('ERRORS',errors,flush=True);assert not errors;b.close()
