from pathlib import Path
from playwright.sync_api import sync_playwright
import json,sys
root=Path(__file__).resolve().parent
html=(root/'index.html').read_text()
results=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
    for width,height,builds in [(int(sys.argv[1]),390 if int(sys.argv[1])==844 else 375,['pierce','blast'])]:
        page=browser.new_page(viewport={'width':width,'height':height},has_touch=True,device_scale_factor=1)
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.clock.install();page.set_content(html);page.clock.pause_at(page.evaluate('Date.now()')+100)
        page.locator('#start').tap();page.clock.run_for(80)
        cdp=page.context.new_cdp_session(page);box=page.locator('#field').bounding_box();held=False;choices=0;captured=set()
        def release():
            global held
            if held:
                cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});held=False
        def move(target):
            global held
            x=box['x']+(40+target['x']*.92)/1000*box['width'];y=box['y']+(22.4+target['y']*.92)/560*box['height']
            cdp.send('Input.dispatchTouchEvent',{'type':'touchMove' if held else 'touchStart','touchPoints':[{'x':x,'y':y,'id':1}]});held=True
        def state():return page.evaluate('''()=>({status:g.status,wave:g.wave,hp:g.hp,kills:g.kills,escaped:g.escaped,multi:g.multi,choices:g.choices,build:g.build,peak:g.peak,held:g.held,active:g.enemies.length,urgent:g.enemies.filter(e=>eta(e)<=2.8).length,effect:g.shots.some(s=>s.build===g.build&&s.count>1&&s.life>.08),target:g.enemies.length?enemyPos(g.enemies.reduce((a,b)=>a.s>b.s?a:b)):null})''')
        for i in range(800):
            a=state()
            if a['status'] in ('win','lose'):break
            if a['status']=='choose':
                release();page.clock.run_for(20)
                assert page.locator('#choices').is_visible()
                for button in page.locator('#choices button').all():
                    r=button.bounding_box();assert r['height']>=44 and r['x']>=0 and r['x']+r['width']<=width
                if choices==0:page.screenshot(path=str(root/f'choices-{width}.png'))
                page.locator('[data-build='+builds[choices]+']').tap();choices+=1
            elif a['target']:
                move(a['target'])
                if a['effect'] and a['build'] not in captured and a['build']!='rapid':
                    page.screenshot(path=str(root/f'{a["build"]}-{width}.png'));captured.add(a['build'])
            else:release()
            if a['active']>=24 and not (root/f'density-{width}.png').exists():page.screenshot(path=str(root/f'density-{width}.png'))
            page.clock.run_for(200)
        release();page.clock.run_for(34);win=state();assert win['status']=='win',win;assert win['kills']+win['escaped']==138 and win['choices']==2 and win['multi']>0,win
        assert page.locator('#title').inner_text()=='运筹帷幄';assert page.locator('#intel span').all_inner_texts()==['入阵 0','折返 0','交汇 0','关前 0'];page.screenshot(path=str(root/f'win-{width}.png'))
        page.locator('#start').tap();page.clock.run_for(35);assert state()['hp']==100 and state()['choices']==0 and state()['build']=='rapid'
        page.locator('#pause').tap();frozen=state();page.clock.run_for(1000);assert state()==frozen;page.locator('#start').tap()
        for i in range(35):
            page.clock.run_for(1000)
            if state()['urgent'] and state()['status']=='play' and not (root/f'danger-{width}.png').exists():
                assert page.locator('#danger').is_visible();assert '秒破门' in page.locator('#danger').inner_text();page.screenshot(path=str(root/f'danger-{width}.png'))
            if state()['status']=='lose':break
        lose=state();assert lose['status']=='lose' and lose['hp']==0,lose;page.screenshot(path=str(root/f'lose-{width}.png'));page.locator('#start').tap();page.clock.run_for(20);assert state()['hp']==100 and state()['choices']==0
        assert (root/f'danger-{width}.png').exists();assert captured=={'pierce','blast'},captured;assert not errors,errors;results.append({'viewport':[width,height],'builds':builds,'win':win,'lose':lose,'errors':errors,'input':'CDP touch, virtual clock, read-only target tracking'});page.close()
    browser.close()
(root/f'browser-report-{sys.argv[1]}.json').write_text(json.dumps(results,ensure_ascii=False,indent=2));print(json.dumps(results,ensure_ascii=False,indent=2))
