"""Real Chromium Canvas controlled boss encounter; not a Three GPU test."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
from io import BytesIO
import shutil,os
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
          start('campaign');s.t=88;s.spawn=s.gate=s.nestTimer=s.lootTimer=999;s.timers.fill(999);update(.01);const b=s.enemies.find(e=>e.fixed);s.enemies=[b];phase='pause';draw(0);const entry=canvas.toDataURL();
          b.z=.52;b.skillTimer=0;updateBossSkills(s,.01);const mask=bossDangerMask(s);const names=b.cast.name;draw(0);const cast=canvas.toDataURL();draw(0);const stable=canvas.toDataURL()===cast;
          s.x=[-1,0,1].find(l=>!b.cast.lanes.includes(l));for(let i=0;i<120&&b.cast;i++){s.t+=1/60;updateBossSkills(s,1/60)}draw(0);const impact=canvas.toDataURL();
          const ok=!!b.impact&&b.exposedUntil>s.t&&bossDangerMask(s)===0; b.impact=null;b.parts=bossParts(b);if(b.parts)b.parts.armor.hp=0; b.hiddenBoss=true;b.theme='sentinel';b.themeName='秘境守望者';b.themeColor='#d4a2ff';b.variant=1;b.skillTimer=0;updateBossSkills(s,.01);draw(0);const secret=canvas.toDataURL();
          return {mask,names,stable,ok,distinct:new Set([entry,cast,impact,secret]).size===4,hidden:b.cast?.name,buttons:!!document.querySelector('#left,#right,.controls'),entry,cast,impact,secret};
        }''')
        assert result['mask'] in range(1,7) and result['stable'] and result['ok'] and result['distinct'] and result['hidden']=='星界断层' and not result['buttons'] and not errors,({k:v for k,v in result.items() if len(str(v))<150},errors)
        if w==390 and os.getenv('BOSS_PREVIEW'):
            import base64
            images=[Image.open(BytesIO(base64.b64decode(result[k].split(',')[1]))).convert('RGB') for k in ('entry','cast','impact','secret')]
            sheet=Image.new('RGB',(w*2,h*2))
            for i,img in enumerate(images):sheet.paste(img,((i%2)*w,(i//2)*h))
            sheet.save(os.environ['BOSS_PREVIEW'])
        print(f'PASS: real Chromium Canvas {w}x{h}: entry, actual cast, dodge/impact, hidden sentinel, pause redraw, no buttons')
        page.close()
    browser.close()
