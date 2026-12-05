from pathlib import Path
from playwright.sync_api import sync_playwright
import json,sys
from PIL import Image,ImageOps
root=Path(__file__).resolve().parent
width=int(sys.argv[1]);height=390 if width==844 else 375
reports=[]
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
    for variant in ['VII','VIII','VIII-low']:
        page=b.new_page(viewport={'width':width,'height':height},has_touch=True,reduced_motion='reduce' if variant.endswith('low') else 'no-preference');errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.clock.install();page.set_content((root.parent/'last-stand-VII'/'index.html' if variant=='VII' else root/'index.html').read_text());page.clock.pause_at(page.evaluate('Date.now()')+100);page.locator('#start').tap();page.clock.run_for(40)
        # Controlled visual fixture, not a natural player run. Same state and positions in all variants.
        info=page.evaluate('''()=>{g=createGame('B',740);g.time=12;g.wave=1;g.spawn=25;g.build='pierce';g.enemies=Array.from({length:30},(_,i)=>({id:i+1,type:i%3,s:200+i*34,offset:[-15,15,0][i%3],hp:TYPES[i%3].hp,max:TYPES[i%3].hp}));g.lock=22;const target=g.enemies[21];g.held=true;g.aim=enemyPos(target);volley(g,target);g.build='blast';volley(g,g.enemies[24]);g.held=false;const before=JSON.stringify(g);paused=true;frame(performance.now());const after=JSON.stringify(g);return {pure:before===after,active:g.enemies.length,shots:g.shots.map(s=>({build:s.build,count:s.count,life:s.life,impacts:s.impacts})),state:JSON.parse(after)}}''')
        assert info['pure'] and info['active']==30 and all(s['count']==len(s['impacts']) for s in info['shots'])
        page.screenshot(path=str(root/f'fixture-{variant}-{width}.png'));ImageOps.grayscale(Image.open(root/f'fixture-{variant}-{width}.png')).save(root/f'fixture-{variant}-{width}-gray.png')
        assert not errors,errors;reports.append({'variant':variant,'pure':info['pure'],'active':info['active'],'shots':info['shots'],'state':info['state'],'errors':errors});page.close()
    b.close()
assert reports[0]['state']==reports[1]['state']==reports[2]['state']
for r in reports:r.pop('state')
(root/f'visual-report-{width}.json').write_text(json.dumps(reports,indent=2));print(width,[(r['variant'],r['active'],[s['count'] for s in r['shots']]) for r in reports])
