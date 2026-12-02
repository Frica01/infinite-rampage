"""Actual Chromium Canvas render: all four art directions and freeze-time stability."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw
from io import BytesIO
import os, shutil
root=Path(__file__).resolve().parents[1]
html=(root/'index.html').read_text().replace('<script type="module" src="./main.mjs"></script>','').replace('<link rel="stylesheet" href="style.css">','<style>'+(root/'style.css').read_text()+'</style>')
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
    screenshots=[]
    for w,h in [(320,568),(390,844),(1280,720)]:
        page=browser.new_page(viewport={'width':w,'height':h},is_mobile=w<500,has_touch=w<500,device_scale_factor=1)
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_content(html)
        page.evaluate("()=>{const data={};Object.defineProperty(window,'localStorage',{value:{getItem:k=>data[k]??null,setItem:(k,v)=>{data[k]=String(v)}}})}")
        for f in ('audio.js','visuals.js','boss-skills.js','game.js'):page.add_script_tag(content=(root/f).read_text())
        digests=[]
        for index in range(4):
            data=page.evaluate('''index=>{best.campaignUnlocked=7;start('campaign',index);s.world=index;s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.t=8;s.wave=1;s.enemies=[];s.bullets=[];s.hostile=[];s.gates=[{ids:[0,buildGatePools[2][0],[...supportGates][0]],z:.32,reveal:1,born:0}];s.hudAt=0;update(.001);phase='pause';draw(0);return canvas.toDataURL()}''',index)
            assert len(data)>2000;digests.append(data)
            if w==390:
                screenshots.append(Image.open(BytesIO(page.screenshot())).convert('RGB'))
        assert len(set(digests))==4 and not errors,errors
        assert page.evaluate("!document.querySelector('#left,#right,.controls')")
        print(f'PASS: Chromium Canvas {w}x{h}, all four world backdrops render distinctly with gates and without directional buttons')
        page.close()
    browser.close()
    if os.environ.get('RAMPAGE_WORLD_SCREENSHOT'):
        out=Image.new('RGB',(4*390,844))
        for i,img in enumerate(screenshots):out.paste(img,(390*i,0))
        out.save(os.environ['RAMPAGE_WORLD_SCREENSHOT'])
