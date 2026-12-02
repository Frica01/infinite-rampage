from pathlib import Path
from playwright.sync_api import sync_playwright
import mimetypes
p=Path(__file__).resolve().parent.parent
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],timeout=8000)
 page=b.new_page(viewport={'width':1100,'height':800}); errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 def route(r):
  path=p/r.request.url.split('rampage.test/',1)[-1].split('?')[0];path=path/'index.html' if path.is_dir() else path
  if path.is_file():r.fulfill(status=200,content_type=mimetypes.guess_type(str(path))[0] or 'application/octet-stream',body=path.read_bytes())
  else:r.fulfill(status=404,body='not found')
 page.route('http://rampage.test/**',route);page.goto('http://rampage.test/',wait_until='domcontentloaded',timeout=8000);page.wait_for_timeout(1500);print('PREVIEW',page.locator('#previewStatus').inner_text(),flush=True);page.locator('#characters button').nth(1).click(timeout=3000);page.wait_for_timeout(500);page.locator('#endless').click(timeout=3000);page.wait_for_timeout(1200);page.keyboard.press('ArrowRight');page.wait_for_timeout(300);assert page.evaluate('s.lane')==1;print('RENDER',page.locator('#perfInfo').inner_text(),page.evaluate('window.__battleRenderStats||null'),flush=True);print('ERRORS',errors,flush=True);assert not errors;b.close()
