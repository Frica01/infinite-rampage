"""Actual Chromium Canvas fallback; controlled gate crossing and report, not full campaign."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import shutil
root=Path(__file__).resolve().parents[1]
html=(root/'index.html').read_text().replace('<script type="module" src="./main.mjs"></script>','').replace('<link rel="stylesheet" href="style.css">','<style>'+(root/'style.css').read_text()+'</style>')
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
    for w,h in [(320,568),(390,844),(1280,720)]:
        page=browser.new_page(viewport={'width':w,'height':h},is_mobile=w<500,has_touch=w<500,device_scale_factor=1)
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_content(html)
        for f in ('audio.js','visuals.js','boss-skills.js','game.js'):page.add_script_tag(content=(root/f).read_text())
        page.locator('#endless').click()
        page.wait_for_function('phase === "play" && s.t > .1')
        page.evaluate('''()=>{s.spawn=s.lootTimer=s.nestTimer=s.gate=999;s.enemies=[];s.timers.fill(999);for(const id of [5,6,5,6]){s.x=s.lane=s.laneVelocity=0;s.gates=[{z:.06001,ids:[0,id,13]}];update(.001)}s.hudAt=0;update(.02)}''')
        assert '雷霆 4/4' in page.locator('#buildProgress').inner_text()
        assert page.evaluate('s.fusion && s.buildPoints[1]===4')
        assert page.evaluate('''()=>{const e=document.querySelector('#buildProgress'),r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight}''')
        page.locator('#pause').click();assert '雷霆连锁 4/4' in page.locator('#combatDetails').inner_text()
        page.locator('#resume').click()
        page.evaluate('finish(false)');assert '雷霆连锁 4/4' in page.locator('#reportEvolution').inner_text()
        assert page.evaluate('''()=>{const e=document.querySelector('#overlay');return e.scrollWidth<=e.clientWidth+1}''')
        page.locator('#retry').click();assert page.evaluate('s.buildPoints.every(x=>x===0)')
        assert not errors,errors
        print(f'PASS: Chromium Canvas {w}x{h}: actual controlled gate selection, HUD, pause details, report, reset, no page errors')
        page.close()
    browser.close()
