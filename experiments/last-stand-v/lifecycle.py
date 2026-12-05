from pathlib import Path
from playwright.sync_api import sync_playwright
import json
root=Path(__file__).resolve().parent
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox']);page=b.new_page(viewport={'width':667,'height':375},has_touch=True);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.clock.install();page.set_content((root/'index.html').read_text());page.clock.pause_at(page.evaluate('Date.now()')+100)
    page.locator('[data-mode=B]').tap();page.locator('#start').tap();page.clock.run_for(80)
    state=lambda:page.evaluate('()=>({mode:g.mode,status:g.status,time:g.time,hp:g.hp,kills:g.kills,escaped:g.escaped,choices:g.choices,held:g.held})')
    page.locator('#pause').tap();assert page.locator('#modes').is_hidden();frozen=state();page.clock.run_for(1000);assert frozen==state();page.locator('#start').tap()
    for i in range(25):
        page.clock.run_for(1000)
        if state()['status']=='lose':break
    lose=state();assert lose['status']=='lose' and lose['hp']==0;page.screenshot(path=str(root/'B-lifecycle-lose-667.png'))
    page.locator('[data-mode=A]').tap();page.locator('#start').tap();page.clock.run_for(35);retry=state();assert retry['mode']=='A' and retry['hp']==100 and retry['choices']==0 and retry['kills']==0
    assert not errors;result={'viewport':[667,375],'lose':lose,'retry':retry,'errors':errors};print(json.dumps(result,ensure_ascii=False,indent=2));b.close()
(root/'lifecycle-report.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
