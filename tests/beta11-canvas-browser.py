"""Real Chromium touch/Canvas fallback smoke; deliberately bypasses Vite/Three.js.
Requires Python playwright and Chromium. No network or production source changes.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os, shutil

root = Path(__file__).resolve().parents[1]
html = (root / 'index.html').read_text().replace(
    '<script type="module" src="./main.mjs"></script>',
    '')
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM') or shutil.which('chromium'), args=['--no-sandbox','--disable-dev-shm-usage'])
    page = browser.new_page(viewport={'width':390,'height':844}, is_mobile=True, has_touch=True, device_scale_factor=1)
    errors=[]
    page.on('pageerror', lambda e: errors.append(str(e)))
    # Inline only test-page assets; avoid navigation/network in restricted environments.
    page.set_content(html.replace('<link rel="stylesheet" href="style.css">', '<style>'+ (root/'style.css').read_text()+'</style>'))
    for name in ('audio.js','visuals.js','boss-skills.js','game.js'):
        page.add_script_tag(content=(root/name).read_text())
    page.wait_for_function('typeof start === "function" && phase === "menu"')
    assert page.evaluate('getComputedStyle(document.body).touchAction') == 'auto'
    assert page.evaluate('getComputedStyle(document.querySelector("main")).touchAction') == 'pan-y'
    page.locator('#endless').tap()
    page.wait_for_function('phase === "play" && s.t > .1')
    assert page.evaluate('renderer===null && canvas.width>0 && canvas.height>0')
    page.touchscreen.tap(350, 600); assert page.evaluate('s.lane')==1
    page.touchscreen.tap(195, 600); assert page.evaluate('s.lane')==0
    print('PASS: real Chromium mobile touch regions select lanes; Canvas fallback starts and draws')
    cdp=page.context.new_cdp_session(page)
    def touch(typ, points):
        cdp.send('Input.dispatchTouchEvent', {'type':typ,'touchPoints':[{'x':x,'y':y,'id':1} for x,y in points]})
    touch('touchStart',[(195,430)]);touch('touchMove',[(250,430)])
    page.wait_for_function('s.lane === 1')
    touch('touchEnd',[]);assert page.evaluate('s.lane')==1
    touch('touchStart',[(195,430)]);touch('touchMove',[(140,430)])
    page.wait_for_function('s.lane === 0');touch('touchEnd',[]);assert page.evaluate('s.lane')==0
    touch('touchStart',[(195,430)]);touch('touchCancel',[]);assert page.evaluate('s.lane')==0
    print('PASS: real Chromium touch swipes commit before release; cancel does not move lane')
    page.locator('#pause').tap(); assert page.evaluate('phase')=='pause'
    page.locator('#resume').tap();assert page.evaluate('phase')=='play'
    page.wait_for_timeout(1200)
    assert page.evaluate('latestPerf && Number.isFinite(latestPerf.drawP95)')
    assert not errors,errors
    print('PASS: real Canvas pause/resume, performance sample and no page errors during short mobile smoke')
    browser.close()
