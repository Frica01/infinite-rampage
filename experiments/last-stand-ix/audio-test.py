from pathlib import Path
from playwright.sync_api import sync_playwright
import json,base64,math,sys
root=Path(__file__).resolve().parent
w=int(sys.argv[1]);h=390 if w==844 else 375
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
 page=b.new_page(viewport={'width':w,'height':h},has_touch=True);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content((root/'index.html').read_text())
 # Real wall clock, real AudioContext, no fake WebAudio objects.
 assert page.evaluate('sound.ac===null');page.locator('[data-mode=C]').tap();page.locator('#start').tap();page.wait_for_function('sound.ready() && sound.live');page.evaluate('''()=>{window.probe=sound.ac.createAnalyser();probe.fftSize=2048;sound.graph.comp.connect(probe)}''')
 state=lambda:page.evaluate('''()=>({context:sound.ac.state,live:sound.live,muted:sound.muted,voices:sound.voices.size,ambient:!!sound.ambient,master:sound.graph.master.gain.value,stats:JSON.parse(JSON.stringify(sound.stats)),volleys:g.volleys,mode:g.mode,range:g.range,hp:g.hp,status:g.status,choices:g.choices})''')
 energy=lambda:page.evaluate('''()=>{const a=new Float32Array(probe.fftSize);probe.getFloatTimeDomainData(a);return Math.sqrt(a.reduce((s,x)=>s+x*x,0)/a.length)}''')
 box=page.locator('#field').bounding_box();cdp=page.context.new_cdp_session(page)
 def touch(p):cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':box['x']+(40+p['x']*.92)/1000*box['width'],'y':box['y']+(22.4+p['y']*.92)/560*box['height'],'id':1}]})
 def release():cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
 # Natural entrance: touch an out-of-range target, no phantom cast.
 page.wait_for_function('g.enemies.length>0');far=page.evaluate('enemyPos(g.enemies[0])');touch(far);page.wait_for_timeout(260);blocked=state();assert blocked['volleys']==0 and blocked['stats']['casts']==0 and page.evaluate('g.blocked>0');release()
 # Natural rapid fire using actual touch, not writing game state.
 page.wait_for_function('g.enemies.some(e=>reachable(g,e))',timeout=10000);p=page.evaluate('enemyPos(g.enemies.find(e=>reachable(g,e)))');touch(p);page.wait_for_timeout(460);rapid=state();rapid_rms=energy();release();assert rapid['stats']['by']['rapid']>0 and rapid['stats']['casts']>0 and rapid_rms>0.0001,rapid
 # Explicit controlled fixtures for the other two real volley events. No production test hooks.
 fixture=[]
 for kind in ['pierce','blast']:
  page.evaluate('''kind=>{g.build=kind;g.enemies=Array.from({length:8},(_,i)=>({id:100+i,type:0,s:LENGTH-270+i*10,offset:[-7,7,0][i%3],hp:500,max:500}));g.held=false;g.lock=null;g.fire=0}''',kind)
  before=state();p=page.evaluate('enemyPos(g.enemies[2])');touch(p);page.wait_for_timeout(340);after=state();rms=energy();release();assert after['stats']['by'][kind]>before['stats']['by'][kind] and after['stats']['hits']>before['stats']['hits'] and rms>.0001,(kind,after,rms);fixture.append({'kind':kind,'state':after,'rms':rms})
 page.locator('#audioToggle').tap();page.wait_for_timeout(180);muted=state();muted_rms=energy();assert muted['muted'] and muted['master']==0 and muted['voices']==0 and not muted['ambient'] and muted_rms<.000001, (muted,muted_rms)
 page.evaluate('''()=>{g.enemies=Array.from({length:8},(_,i)=>({id:200+i,type:0,s:LENGTH-350+i*10,offset:0,hp:500,max:500}));g.fire=0}''');p=page.evaluate('enemyPos(g.enemies[0])');touch(p);page.wait_for_timeout(350);release();m2=state();assert m2['volleys']>muted['volleys'] and m2['stats']==muted['stats']
 page.locator('#audioToggle').tap();page.wait_for_function('sound.live');page.locator('#pause').tap();page.wait_for_timeout(180);paused=state();paused_rms=energy();assert paused['master']==0 and paused['voices']==0 and not paused['ambient'] and paused_rms<.000001
 page.locator('#start').tap();page.wait_for_function('sound.live');assert state()['ambient'];page.evaluate("window.dispatchEvent(new Event('blur'))");page.wait_for_timeout(170);blurred=state();assert blurred['voices']==0 and not blurred['ambient'] and energy()<.000001
 page.evaluate("window.dispatchEvent(new Event('focus'))");page.wait_for_function('sound.live')
 # Controlled actual-event stress: cap and reset checked in live audio graph.
 stress=page.evaluate('''()=>{for(let i=0;i<30;i++){g.build=['rapid','pierce','blast'][i%3];g.enemies=Array.from({length:8},(_,j)=>({id:300+j,type:0,s:LENGTH-300+j*8,offset:0,hp:500,max:500}));volley(g,g.enemies[0])}return {voices:sound.voices.size,ambient:!!sound.ambient,stats:JSON.parse(JSON.stringify(sound.stats))}}''');assert stress['voices']<=11 and stress['stats']['peak']<=12 and stress['stats']['dropped']>0
 # End transition via controlled terminal HP/position fixture, normal frame/overlay.
 page.evaluate('''()=>{g.hp=1;g.enemies=[{id:999,type:1,s:LENGTH-1,offset:0,hp:32,max:32}];g.held=false}''');page.wait_for_function("g.status==='lose' && !document.querySelector('#screen').hidden");page.wait_for_timeout(180);lost=state();assert lost['voices']==0 and not lost['ambient'] and lost['master']==0 and energy()<.000001
 page.locator('[data-mode=A]').tap();page.locator('#start').tap();page.wait_for_function('sound.live');retry=state();assert retry['mode']=='A' and retry['hp']==100 and retry['choices']==0 and retry['voices']==0 and retry['volleys']==0 and retry['ambient']
 # Capture screenshot after mute: controls remain reachable and >=44 px.
 page.locator('#audioToggle').tap();page.wait_for_timeout(100);page.screenshot(path=str(root/f'audio-{w}.png'));r=page.locator('#audioToggle').bounding_box();assert r['height']>=44 and r['width']>=44 and r['x']>=0 and r['x']+r['width']<=w
 # Same bank and graph on real OfflineAudioContext; PCM sample evidence, including overlap stress.
 output=page.evaluate('''async()=>{const kinds=Object.keys(SOUND_LENGTH),metrics={};function wav(a,rate){let b=new ArrayBuffer(44+a.length*2),v=new DataView(b);function txt(o,s){for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i))}txt(0,'RIFF');v.setUint32(4,36+a.length*2,true);txt(8,'WAVE');txt(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);txt(36,'data');v.setUint32(40,a.length*2,true);for(let i=0;i<a.length;i++)v.setInt16(44+i*2,Math.round(Math.max(-1,Math.min(1,a[i]))*32767),true);let s='';for(const x of new Uint8Array(b))s+=String.fromCharCode(x);return btoa(s)}function stat(a){let peak=0,ss=0;for(const x of a){peak=Math.max(peak,Math.abs(x));ss+=x*x}return {frames:a.length,peak,rms:Math.sqrt(ss/a.length),finite:a.every(Number.isFinite)}}const files={};for(const kind of kinds){const pcm=soundPCM(kind);metrics[kind]=stat(pcm);files[kind]=wav(pcm,SOUND_RATE)}const ac=new OfflineAudioContext(1,SOUND_RATE*5,SOUND_RATE),graph=soundGraph(ac,ac.destination);graph.master.gain.value=.68;const buffers=Object.fromEntries(kinds.map(k=>[k,soundBuffer(ac,k)]));soundSource(ac,graph.master,buffers.ambience,.20,0,true);for(let i=0;i<26;i++){let k=i<10?'rapid':i<18?'pierce':'blast',t=.2+i*.13;soundSource(ac,graph.master,buffers[k],{rapid:.74,pierce:.85,blast:1}[k],t);soundSource(ac,graph.master,buffers[i<10?'hit':'clash'],.62,t+.018)}const mixed=(await ac.startRendering()).getChannelData(0);metrics.mix=stat(mixed);files.mix=wav(mixed,SOUND_RATE);return {metrics,files}}''')
 for k,v in output['metrics'].items():assert v['finite'] and 0.0001<v['rms'] and v['peak']<1,(k,v)
 assert not errors,errors
 for k,v in output['files'].items():(root/f'{k}.wav').write_bytes(base64.b64decode(v))
 result={'viewport':[w,h],'blocked':blocked,'rapid':rapid,'rapidRms':rapid_rms,'fixture':fixture,'mutedRms':muted_rms,'pausedRms':paused_rms,'stress':stress,'lost':lost,'retry':retry,'pcm':output['metrics'],'errors':errors,'scope':'natural rapid/blocked; explicit other-build/stress/loss fixtures; real AudioContext wall clock; offline rendered PCM'}
 (root/f'audio-report-{w}.json').write_text(json.dumps(result,indent=2,ensure_ascii=False));print(json.dumps(result,indent=2,ensure_ascii=False));b.close()
