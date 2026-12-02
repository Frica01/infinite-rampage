"""Real Chromium Canvas fallback; guide lifecycle, gate label rendering and small-screen layout."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import shutil, os
root=Path(__file__).resolve().parents[1]
html=(root/'index.html').read_text().replace('<script type="module" src="./main.mjs"></script>','').replace('<link rel="stylesheet" href="style.css">','<style>'+(root/'style.css').read_text()+'</style>')
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
    for w,h in [(320,568),(390,844),(1280,720)]:
        page=browser.new_page(viewport={'width':w,'height':h},is_mobile=w<500,has_touch=w<500,device_scale_factor=1)
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_content(html)
        page.evaluate("()=>{const data={};Object.defineProperty(window,'localStorage',{value:{getItem:k=>data[k]??null,setItem:(k,v)=>{data[k]=String(v)}}});window.testStorage=data}")
        for f in ('audio.js','visuals.js','boss-skills.js','game.js'):page.add_script_tag(content=(root/f).read_text())
        page.locator('.quickGuide summary').click();assert page.locator('#guideToggle').is_visible()
        page.locator('#guideToggle').click();assert page.locator('#guideToggle').inner_text().endswith('关')
        page.locator('#guideToggle').click();assert page.locator('#guideToggle').inner_text().endswith('开')
        page.locator('#endless').click();assert page.locator('#sortieGuide').is_visible()
        assert page.evaluate('''()=>{const a=document.querySelector('#sortieGuide').getBoundingClientRect();return !document.querySelector('#left,#right,.controls')&&a.left>=0&&a.right<=innerWidth&&a.bottom<=innerHeight&&getComputedStyle(document.querySelector('#sortieGuide')).pointerEvents==='none'}''')
        if w>=500:
            page.evaluate('s.lane=0')
            page.mouse.move(w/2,h*.70);page.mouse.down();page.mouse.move(w/2+65,h*.70,steps=5)
            assert page.evaluate('s.lane')==1
            page.mouse.up();page.mouse.click(w/2,h*.70);assert page.evaluate('s.lane')==0
            page.keyboard.press('ArrowLeft');assert page.evaluate('s.lane')==-1
            page.keyboard.press('d');assert page.evaluate('s.lane')==0
            print('PASS: desktop mouse drag commits before release, click selects lane, arrows and A/D supported without direction buttons')
        page.locator('#pause').click();assert page.locator('#sortieGuide').is_hidden();page.locator('#resume').click()
        # Controlled actual draw call; freeze the RAF to avoid changing fixture while capturing.
        page.evaluate('''()=>{start('campaign',0);s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.t=56;s.wave=3;s.buildPoints=[4,1,0,0,0,0];s.firstGateAt=7.7;s.firstAwakenAt=16.4;s.gates=[{ids:[...riskGates].slice(0,1).concat([buildGatePools[1][0],[...mysteryGates.keys()][2]]),z:.12,reveal:1,born:0}];s.enemies=[];s.bullets=[];s.hostile=[];s.hudAt=0;update(.001);phase='pause';window.testText=[];const original=ctx.fillText.bind(ctx);ctx.fillText=(text,...args)=>{testText.push(text);return original(text,...args)};draw(0);ctx.fillText=original}''')
        assert page.evaluate('''testText.some(t=>t.includes('攻击 +40%'))&&testText.some(t=>t.includes('当前生命 −25%'))&&testText.some(t=>t.includes('须击破才算通关'))&&testText.some(t=>t.includes('超频风暴')||t.includes('可融合'))''')
        if w==390 and os.environ.get('RAMPAGE_SCREENSHOT'):
            page.screenshot(path=os.environ['RAMPAGE_SCREENSHOT'])
        page.evaluate("phase='play';s.t=43;updateSortieGuide()")
        assert page.locator('#sortieGuide').is_hidden() and page.evaluate("testStorage['rampage-guide-v24']==='off'")
        assert not errors,errors
        print(f'PASS: Chromium Canvas {w}x{h}: collapsible guide, toggle, no control overlap, pause lifecycle, live gate draw with costs/hidden condition/fusion hint, persistent completion')
        page.close()
    browser.close()
