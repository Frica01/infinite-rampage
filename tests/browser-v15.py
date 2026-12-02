from pathlib import Path
from playwright.sync_api import sync_playwright
import re
p=Path(__file__).resolve().parent.parent
html=(p/'index.html').read_text()
html=re.sub(r'<link rel="stylesheet" href="([^"]+)">',lambda m:'<style>'+ (p/m[1]).read_text()+'</style>',html)
html=re.sub(r'<script src="([^"]+)"></script>',lambda m:'<script>'+ (p/m[1]).read_text()+'</script>',html)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],timeout=8000)
 page=b.new_page(viewport={'width':1100,'height':800}); errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(html,timeout=8000,wait_until='domcontentloaded');page.locator('#qualitySetting').select_option('low',timeout=3000);page.locator('#fpsLimit').select_option('30',timeout=3000);page.locator('#endless').click(timeout=3000);page.wait_for_timeout(1800);print('LOW',page.locator('#perfInfo').inner_text(),page.evaluate('window.__battleRenderStats||null'),flush=True);page.keyboard.press('ArrowRight');page.wait_for_timeout(500);assert page.evaluate('s.lane')==1;page.screenshot(path='/mnt/data/infinite-rampage-v1.5-preview.png',timeout=4000);print('ERRORS',errors);assert not errors; b.close()
