"""Real Chromium Canvas-only controlled motion cues, not WebGL or gameplay balance."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
from io import BytesIO
import os, shutil
root=Path(__file__).resolve().parents[1]
html=(root/'index.html').read_text().replace('<script type="module" src="./main.mjs"></script>','').replace('<link rel="stylesheet" href="style.css">','<style>'+(root/'style.css').read_text()+'</style>')
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
    for w,h in [(320,568),(390,844),(1280,720)]:
        page=browser.new_page(viewport={'width':w,'height':h},is_mobile=w<500,has_touch=w<500,device_scale_factor=1)
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_content(html)
        page.evaluate("()=>{const data={};Object.defineProperty(window,'localStorage',{value:{getItem:k=>data[k]??null,setItem:(k,v)=>{data[k]=String(v)}}})}")
        for f in ('audio.js','visuals.js','boss-skills.js','game.js'):page.add_script_tag(content=(root/f).read_text())
        result=page.evaluate('''()=>{
          let output=[];
          for(let role=0;role<4;role++){
            start('endless');s.role=role;s.weapon=[0,3,6,5][role];s.spawn=s.gate=s.nestTimer=s.lootTimer=999;s.timers.fill(999);s.timers[0]=0;update(.01);s.bullets.length=0;
            phase='pause';draw(0);const active=canvas.toDataURL(),shot=visualShot(s,0,s.weapon),frame=JSON.stringify(shot);draw(0);const stable=canvas.toDataURL()===active&&JSON.stringify(shot)===frame;
            shot.at-=1;draw(0);const distinct=canvas.toDataURL()!==active;output.push({role,stable,distinct,serial:shot.serial});
          }
          start('endless');s.weapon=3;s.spawn=s.gate=s.nestTimer=s.lootTimer=999;s.timers.fill(999);s.timers[0]=0;update(.01);s.bullets.length=0;phase='pause';draw(0);const right=canvas.toDataURL();visualShot(s,0,3).serial=2;draw(0);const left=canvas.toDataURL();
          return {output,dual:right!==left,buttons:!!document.querySelector('#left,#right,.controls')};
        }''')
        assert all(x['stable'] and x['distinct'] and x['serial']==1 for x in result['output']) and result['dual'] and not result['buttons'] and not errors,(result,errors)
        print(f'PASS: real Chromium Canvas {w}x{h}, four role firing/idle states, dual side rendering, pause stability, no direction buttons')
        page.close()
    browser.close()
