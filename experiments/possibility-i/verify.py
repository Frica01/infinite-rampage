from playwright.sync_api import sync_playwright
from pathlib import Path
import json,time,math,hashlib,trimesh
P=Path(__file__).parent
h=(P/'possibility-i.html').read_text(); report={'html_sha256':hashlib.sha256(h.encode()).hexdigest(),'glb_sha256':hashlib.sha256((P/'taoist-hero.glb').read_bytes()).hexdigest()}
scene=trimesh.load(P/'taoist-hero.glb',force='scene');report['glb']={'parts':list(scene.geometry.keys()),'triangles':sum(len(g.faces) for g in scene.geometry.values()),'bounds':scene.bounds.tolist(),'finite':all(g.vertices.shape[1]==3 and __import__('numpy').isfinite(g.vertices).all() for g in scene.geometry.values())}
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);errors=[]
 page=b.new_page(viewport={'width':844,'height':390},has_touch=True,is_mobile=True);page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(h);page.wait_for_function('typeof labSnapshot==="function"');page.locator('#art').click();page.wait_for_timeout(250);page.screenshot(path=P/'art-back.png');page.locator('#turn').click();page.locator('#turn').click();page.wait_for_timeout(200);page.screenshot(path=P/'art-front.png');page.locator('#compare').click();page.wait_for_timeout(200);page.screenshot(path=P/'art-primitive.png');page.locator('#menu').click();assert page.evaluate('labSnapshot().state')=='menu'
 report['natural']={};report['controlled']={}
 for mode in ['A','B']:
  page.goto('about:blank');page.set_content(h);page.locator('#'+mode.lower()).click();st=time.monotonic();shot=False;burst=False
  # browser animation clock + ordinary touch/keyboard events, no time injection
  while time.monotonic()-st<12:
   s=page.evaluate('labSnapshot()');r=s['run'];e=sorted(r['enemies'],key=lambda e:-e['z']);target=e[0]['l'] if e else 1
   if target!=r['lane']:page.locator('#rightBtn' if target>r['lane'] else '#left').tap()
   if mode=='B' and r['energy']>=100 and not page.locator('#burst').is_disabled():
    page.locator('#burst').tap()
    if not burst:page.screenshot(path=P/'burst.png');burst=True
   if r['t']>5 and not shot:page.screenshot(path=P/f'battle-{mode.lower()}.png');shot=True
   if s['state']=='end':break
   page.wait_for_timeout(150)
  s=page.evaluate('labSnapshot()');report['natural'][mode]=s;print('natural',mode,s['state'],s['run']['t'],s['run']['kills'],s['run']['bursts'],s['run']['growth'] if 'growth' in s['run'] else s['run']['level'],flush=True)
  assert s['run']['moves']>0 and s['run']['hits']>0 and s['run']['level']>1 and s['run']['bursts']>0
  # Controlled replay in one synchronous JS evaluation (RAF cannot interleave). Same fixed seed and nearest-threat strategy.
  out=page.evaluate('''mode=>{reset(mode);let steps=0;for(;steps<5401&&state==='battle';steps++){let nearest=run.enemies.filter(e=>!e.dead).sort((a,b)=>b.z-a.z)[0];if(steps%12===0&&nearest)move(run.lane+Math.sign(nearest.l-run.lane));heroX=xs[run.lane];if(mode==='B'&&run.energy===100)blast();tick(1/60)}render();return {steps,snapshot:labSnapshot()}}''',mode)
  assert out['snapshot']['state']=='end';assert out['snapshot']['run']['bursts']>0;assert out['snapshot']['run']['level']>1
  report['controlled'][mode]=out;page.screenshot(path=P/f'end-{mode.lower()}.png');page.get_by_text('再战',exact=True).click();assert page.evaluate('labSnapshot().state')=='battle';print('controlled',mode,out['snapshot']['run']['t'],out['snapshot']['run']['hp'],out['snapshot']['run']['kills'],flush=True)
  (P/'verified-report.json').write_text(json.dumps(report,ensure_ascii=False))
 report['errors']=errors;assert not errors;report['checks']='passed';(P/'verified-report.json').write_text(json.dumps(report,ensure_ascii=False));b.close()
