from pathlib import Path
from playwright.sync_api import sync_playwright
import json,sys
root=Path(__file__).resolve().parent
w=int(sys.argv[1]);h=390 if w==844 else 375
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox']);page=b.new_page(viewport={'width':w,'height':h},has_touch=True);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.clock.install();page.set_content((root/'index.html').read_text());page.clock.pause_at(page.evaluate('Date.now()')+100);page.locator('[data-mode=C]').tap();page.locator('#start').tap();page.clock.run_for(80)
    state=lambda:page.evaluate('()=>({mode:g.mode,range:g.range,status:g.status,time:g.time,hp:g.hp,kills:g.kills,escaped:g.escaped,choices:g.choices,held:g.held,shots:g.shots.length})')
    page.locator('#pause').tap();assert page.locator('#modes').is_hidden();frozen=state();page.clock.run_for(1000);assert frozen==state();page.locator('#start').tap()
    for i in range(25):
        page.clock.run_for(1000)
        if state()['status']=='lose':break
    lose=state();assert lose['status']=='lose' and lose['hp']==0;page.screenshot(path=str(root/f'lifecycle-lose-{w}.png'))
    page.locator('[data-mode=A]').tap();page.locator('#start').tap();page.clock.run_for(35);retry=state();assert retry['mode']=='A' and retry['hp']==100 and retry['choices']==0 and retry['kills']==0 and retry['shots']==0
    assert not errors;result={'viewport':[w,h],'lose':lose,'retry':retry,'errors':errors};print(json.dumps(result,ensure_ascii=False,indent=2));b.close()
(root/f'lifecycle-report-{w}.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
