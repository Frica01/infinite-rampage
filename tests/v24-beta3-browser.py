"""Real Chromium Canvas-only controlled combat cues, not WebGL or gameplay balance."""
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
          start('endless');s.spawn=s.gate=s.nestTimer=s.lootTimer=999;s.timers.fill(999);s.crit=0;s.t=10;s.world=1;s.buildPoints=[4,4,4,4,4,4];unlockFusions(s);s.secretFusion=true;
          s.enemies=[];for(let i=0;i<6;i++){enemy(false,0,i%3-1,.35+Math.floor(i/3)*.09);let e=s.enemies.at(-1);e.hp=e.max=10000;e.shield=0;e.elite=false;}
          grantSupport(s,4);s.t=10.5;updateSupport(s);hurtArmy(s,2);fusionOverclock(s);const target=s.enemies[1];target.slow=2;const ice=fusionIceStorm(s,target,{damage:100},true);const pulse=buildVoidPulse(s,target,{damage:100});
          // Real fusion procs above; a controlled real-shape chain record for the painter.
          effects.push({a:-1,b:1,z:.4,z2:.45,life:.18,style:'thunder'});s.bullets=[{lane:0,z:.082,weapon:7,element:'lightning'}];s.gates=[{ids:[0,buildGatePools[2][0],[...supportGates][0]],z:.62,reveal:1,born:0}];
          s.hudAt=0;update(.001);phase='pause';const tags=effects.map(f=>f.style);draw(0);const before=canvas.toDataURL(),frozen=JSON.stringify(effects);draw(0);const unchanged=JSON.stringify(effects)===frozen;
          const save=effects.slice();effects.length=0;const points=s.buildPoints,mask=s.fusionMask;s.buildPoints=[];s.fusionMask=0;draw(0);const off=canvas.toDataURL();s.buildPoints=points;s.fusionMask=mask;effects.push(...save);draw(0);
          return {ice,pulse,tags,unchanged,different:before!==off,team:s.team,buttons:!!document.querySelector('#left,#right,.controls')};
        }''')
        assert result['ice']>0 and result['pulse']>0 and 'iceStorm' in result['tags'] and 'voidSecret' in result['tags'] and result['different'] and result['unchanged'] and result['team']>1 and not result['buttons'] and not errors,(result,errors)
        print(f'PASS: Chromium Canvas {w}x{h}, actual fusion proc tags, visible shared elemental painter, pause freeze, no direction buttons')
        if w==390 and os.environ.get('RAMPAGE_ELEMENTS_SCREENSHOT'):page.screenshot(path=os.environ['RAMPAGE_ELEMENTS_SCREENSHOT'])
        page.close()
    browser.close()
