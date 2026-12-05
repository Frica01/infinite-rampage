from pathlib import Path
from playwright.sync_api import sync_playwright
import json, math, os
p=Path(__file__).parent
report={}
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 for w,h,mode in [(844,390,'B'),(390,844,'A')]:
  page=b.new_page(viewport={'width':w,'height':h},has_touch=True,is_mobile=True,device_scale_factor=1)
  errors=[];page.on('pageerror',lambda err:errors.append(str(err)))
  page.set_content((p/'possibility-ii.html').read_text());page.wait_for_function('typeof labSnapshot==="function" && labSnapshot().draws>0')
  if mode=='B':
   page.locator('#art').tap();page.wait_for_timeout(200);page.screenshot(path=str(p/'art-back.png'));page.locator('#turn').tap();page.locator('#turn').tap();page.wait_for_timeout(200);page.screenshot(path=str(p/'art-front.png'));page.locator('#menu').tap();page.get_by_role('button',name='B 双阶雷法').tap()
  else:page.locator('#a').tap()
  prev=page.evaluate('labSnapshot().run.lane');page.locator('#left').tap();assert page.evaluate('labSnapshot().run.lane')==prev-1
  page.locator('#rightBtn').tap();assert page.evaluate('labSnapshot().run.lane')==prev
  for _ in range(16):
   snap=page.evaluate('labSnapshot()');r=snap['run'];es=sorted(r['enemies'],key=lambda e:e['z'],reverse=True)
   if es and es[0]['l']!=r['lane']:page.locator('#rightBtn' if es[0]['l']>r['lane'] else '#left').tap()
   page.wait_for_timeout(250)
  s=page.evaluate('labSnapshot()');r=s['run'];page.screenshot(path=str(p/f'battle-{mode}.png'))
  assert not errors,errors;assert r['t']>1
  raf=s['raf'];q=lambda p: sorted(raf)[math.ceil(p*len(raf))-1] if raf else None
  report[mode]={'viewport':[w,h],'renderer':s['renderer'],'webgl':s['webgl'],'browser':b.version,'natural_snapshot':s,'p95':q(.95),'p99':q(.99),'errors':errors}
  # Explicit controlled scene. Check real buttons and effects, NOT a natural journey.
  if mode=='B':
   page.evaluate('''()=>{run.energy=100;run.enemies=[{l:run.lane,z:-3,hp:3,elite:false,v:0,hit:0},{l:(run.lane+1)%4,z:-5,hp:3,elite:false,v:0,hit:0}]}''');page.wait_for_function('!document.querySelector("#pulse").disabled');page.locator('#pulse').tap();sp=page.evaluate('labSnapshot()');assert sp['run']['pulses']==1 and sp['run']['energy']<100;assert page.locator('#burst').is_disabled();page.screenshot(path=str(p/'pulse.png'))
   page.evaluate('''()=>{run.energy=100;run.enemies=[0,1,2,3].map(l=>({l,z:-6,hp:3,elite:false,v:0,hit:0}))}''');page.wait_for_function('!document.querySelector("#burst").disabled');page.locator('#burst').tap();ss=page.evaluate('labSnapshot()');assert ss['run']['storms']==1;page.screenshot(path=str(p/'storm.png'));report[mode]['injected_pulse']=sp;report[mode]['injected_storm']=ss
  # Natural UI retry following explicit deterministic end fixture, no claim of complete normal-clock run.
  page.evaluate('''()=>{run.step=5399;run.hp=100}''');page.wait_for_function('labSnapshot().state==="end"');page.screenshot(path=str(p/f'end-{mode}.png'));page.get_by_role('button',name='再战').tap();assert page.evaluate('labSnapshot().run.kills')==0
  report[mode]['errors']=errors;assert not errors;page.close();(p/'browser-report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2));print(mode, {k:r[k] for k in ('t','hp','kills','pulses','storms','level')},'RAF',len(raf),q(.95),q(.99),s['renderer'],flush=True)
 b.close()
