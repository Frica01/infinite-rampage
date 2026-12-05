from pathlib import Path
from playwright.sync_api import sync_playwright
import json
p=Path(__file__).parent
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);page=b.new_page(viewport={'width':844,'height':390});page.set_content((p/'possibility-i.html').read_text());page.wait_for_function('typeof labSnapshot==="function"')
 result=page.evaluate('''()=>{const rows=[];for(const sd of [20261206,20261207,20261208,20261209,20261210])for(const movement of ['nearest','fixed'])for(const policy of ['auto','immediate','hold']){reset(policy==='auto'?'A':'B');seed=sd;for(let steps=0;steps<5401&&state==='battle';steps++){let es=run.enemies.filter(e=>!e.dead),nearest=es.slice().sort((a,b)=>b.z-a.z)[0];if(movement==='nearest'&&steps%12===0&&nearest)move(run.lane+Math.sign(nearest.l-run.lane));heroX=xs[run.lane];if(policy!=='auto'&&run.energy===100&&(policy==='immediate'||es.filter(e=>e.z>-18).length>=4||es.some(e=>e.z>-.5)))blast();tick(1/60)}rows.push({seed:sd,movement,policy,t:run.t,hp:run.hp,kills:run.kills,level:run.level,bursts:run.bursts,spawned:run.spawned,moves:run.moves})}return rows}''')
 (p/'strategy-report.json').write_text(json.dumps(result,indent=2));b.close();print('rows',len(result))
 for movement in ['nearest','fixed']:
  for policy in ['auto','immediate','hold']:
   a=[x for x in result if x['movement']==movement and x['policy']==policy];print(movement,policy, 'mean kills',sum(x['kills'] for x in a)/5,'mean time',round(sum(x['t'] for x in a)/5,2),'mean hp',sum(x['hp'] for x in a)/5,'mean bursts',sum(x['bursts'] for x in a)/5)
