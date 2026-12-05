from pathlib import Path
from playwright.sync_api import sync_playwright
import json,sys,time
root=Path(__file__).resolve().parent
w=int(sys.argv[1]);h=390 if w==844 else 375
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
 p=b.new_page(viewport={'width':w,'height':h},has_touch=True);errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.set_content((root/'index.html').read_text());p.locator('[data-mode=C]').tap();p.locator('#start').tap();p.wait_for_function('sound.ready() && sound.live')
 p.evaluate('''()=>{window.probe=sound.ac.createAnalyser();probe.fftSize=2048;sound.graph.comp.connect(probe)}''')
 def energy():return p.evaluate('''()=>{const a=new Float32Array(probe.fftSize);probe.getFloatTimeDomainData(a);return Math.sqrt(a.reduce((s,x)=>s+x*x,0)/a.length)}''')
 def state():return p.evaluate('''()=>({status:g.status,wave:g.wave,hp:g.hp,kills:g.kills,escaped:g.escaped,choices:g.choices,time:g.time,build:g.build,mode:g.mode,range:g.range,volleys:g.volleys,multi:g.multi,peak:g.peak,active:g.enemies.length,held:g.held,blocked:g.blocked,shots:g.shots.length,effect:g.shots.some(s=>s.build===g.build&&s.count>1&&s.life>.08),target:(()=>{const es=g.enemies.filter(e=>reachable(g,e)).sort((a,b)=>b.s-a.s);return es.length?enemyPos(es[0]):null})(),audio:{live:sound.live,muted:sound.muted,voices:sound.voices.size,ambient:!!sound.ambient,master:sound.graph.master.gain.value,stats:JSON.parse(JSON.stringify(sound.stats)),failed:sound.failed}})''')
 box=p.locator('#field').bounding_box();cdp=p.context.new_cdp_session(p);held=False
 def release():
  global held
  if held:cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});held=False
 def move(t):
  global held
  cdp.send('Input.dispatchTouchEvent',{'type':'touchMove' if held else 'touchStart','touchPoints':[{'x':box['x']+(40+t['x']*.92)/1000*box['width'],'y':box['y']+(22.4+t['y']*.92)/560*box['height'],'id':1}]});held=True
 def silent(label):
  p.wait_for_timeout(230);s=state();r=energy();assert not s['audio']['live'] and not s['audio']['ambient'] and s['audio']['voices']==0 and s['audio']['master']==0 and r<1e-6,(label,s,r);return {'label':label,'state':s,'rms':r}
 captures=set();growth=[];maxrms={k:0 for k in ['rapid','pierce','blast']};density=0;last_shot=0;start=time.monotonic();pause_record=None
 p.wait_for_function('g.enemies.length>0');move(p.evaluate('enemyPos(g.enemies[0])'));p.wait_for_timeout(200);release();s=state();assert s['blocked']>0 and s['volleys']==0 and s['audio']['stats']['casts']==0
 while time.monotonic()-start<170:
  s=state();assert not s['audio']['failed']
  if s['status'] in ['win','lose']:break
  if s['status']=='choose':
   release();p.locator('#choices').wait_for(state='visible');q=silent('growth-'+str(s['wave']+1));growth.append(q);assert p.locator('#modes').is_hidden();p.screenshot(path=str(root/f'growth-{w}-{s["wave"]}.png'));p.locator('[data-build='+['pierce','blast'][s['choices']]+']').tap();p.wait_for_function('sound.live');assert state()['audio']['ambient'];print(w,'growth',s['wave']+1,flush=True);continue
  if pause_record is None and s['volleys']>=4:
   release();p.locator('#pause').tap();pause_record=silent('pause');frozen=state();p.wait_for_timeout(200);assert state()['time']==frozen['time'];p.locator('#start').tap();p.wait_for_function('sound.live')
  if s['target']:move(s['target'])
  else:release()
  if s['active']>=24 and density==0:
   density=s['active'];p.screenshot(path=str(root/f'density-{w}.png'))
  if s['effect'] and s['build'] not in captures:
   p.screenshot(path=str(root/f'{s["build"]}-{w}.png'));captures.add(s['build'])
  if s['volleys']>last_shot:
   maxrms[s['build']]=max(maxrms[s['build']],energy());last_shot=s['volleys']
  p.wait_for_timeout(120)
 release();win=state();assert win['status']=='win' and win['kills']+win['escaped']==138 and win['choices']==2,win
 assert len(growth)==2 and pause_record and captures=={'pierce','blast'} and density>=24 and all(x>1e-4 for x in maxrms.values()) and all(v>0 for v in win['audio']['stats']['by'].values()),(growth,captures,density,maxrms,win)
 terminal=silent('victory');assert p.locator('#intel span').all_inner_texts()==['入阵 0','折返 0','交汇 0','关前 0'];p.screenshot(path=str(root/f'win-{w}.png'));print(w,'victory',win,flush=True)
 p.locator('[data-mode=B]').tap();p.locator('#start').tap();p.wait_for_function('sound.live');retry=state();assert retry['range']==650 and retry['hp']==100 and retry['kills']==0 and retry['choices']==0
 p.wait_for_function("g.status==='lose'",timeout=45000);lost=silent('loss');assert lost['state']['hp']==0;p.screenshot(path=str(root/f'lose-{w}.png'))
 p.locator('[data-mode=A]').tap();p.locator('#start').tap();p.wait_for_function('sound.live');reset=state();assert reset['mode']=='A' and reset['hp']==100 and reset['kills']==0 and reset['choices']==0 and reset['shots']==0 and reset['audio']['voices']==0
 assert not errors,errors
 result={'viewport':[w,h],'scope':'natural game entry and CDP touch; real wall clock and actual AudioContext; read-only tracking; mixed-bus RMS includes ambience','win':win,'growth':growth,'pause':pause_record,'victory':terminal,'loss':lost,'reset':reset,'maxMixedRms':maxrms,'densityScreenshot':density,'errors':errors}
 (root/f'final-report-{w}.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n');print(w,'PASS',flush=True);b.close()
