"""Actual Chromium Canvas fallback report layout and controls, no Vite/Three.js."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os, shutil
root=Path(__file__).resolve().parents[1]
html=(root/'index.html').read_text().replace('<script type="module" src="./main.mjs"></script>','').replace('<link rel="stylesheet" href="style.css">','<style>'+(root/'style.css').read_text()+'</style>')
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM') or shutil.which('chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
    for width,height in [(390,844),(320,568),(1280,720)]:
        page=browser.new_page(viewport={'width':width,'height':height},is_mobile=width<500,has_touch=width<500,device_scale_factor=1)
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_content(html)
        for file in ('audio.js','visuals.js','boss-skills.js','game.js'):page.add_script_tag(content=(root/file).read_text())
        page.wait_for_function('phase === "menu"')
        page.locator('#campaign').click();page.wait_for_function('phase === "play" && s.t > .1')
        # Inject a controlled sample result, not a genuine completed campaign.
        page.evaluate('s.t=125.8;s.wave=5;s.kills=123;s.coins=42;s.peakTeam=17;s.peakDps=530;s.peakCombo=22;s.intercepts=7;s.casualties=3;s.hp=s.maxHp*.72;s.defense=80;s.weapon=8;s.weaponLevel=3;s.quality=2;finish(true)')
        assert page.locator('#reportTime').inner_text()=='2:05'
        assert page.locator('#reportWave').inner_text()=='5/5'
        assert page.locator('#resultReport').is_visible() and page.locator('#nextStage').is_visible() and not page.locator('#hud').is_visible()
        assert page.evaluate('''(()=>{const el=document.querySelector('#overlay'),r=el.getBoundingClientRect();return r.left>=0 && r.right<=innerWidth+1 && r.top>=-1 && r.bottom<=innerHeight+1 && el.scrollWidth<=el.clientWidth+1})()''')
        if width==390 and os.environ.get('REPORT_SCREENSHOT'):page.screenshot(path=os.environ['REPORT_SCREENSHOT'])
        page.locator('#reportDiagnostics').click();assert page.locator('#perfInfo').is_visible()
        page.locator('#reportDiagnostics').click();assert not page.locator('#perfInfo').is_visible()
        page.locator('#retry').click();assert page.evaluate('phase === "play" && s.campaignStage===0 && s.coins===0')
        page.locator('#pause').click();assert not page.locator('#resultReport').is_visible();assert page.locator('#resume').is_visible()
        page.locator('#resume').click();assert page.evaluate('phase === "play"')
        assert not errors,errors
        print(f'PASS: real Chromium Canvas {width}x{height} report fits viewport, controls/diagnostics/retry/pause work; controlled sample, no JS errors')
        page.close()
    browser.close()
