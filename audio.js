// User mix is independent of progression and combat RNG.
const audioPrefs=(()=>{
 const key='rampage-audio-v1',values={master:1,music:1,sfx:1,musicOn:true,sfxOn:true};
 try{const p=JSON.parse(localStorage.getItem(key)||'null');if(p&&typeof p==='object'){for(const k of ['master','music','sfx'])if(typeof p[k]==='number'&&Number.isFinite(p[k]))values[k]=Math.max(0,Math.min(1,p[k]));for(const k of ['musicOn','sfxOn'])if(typeof p[k]==='boolean')values[k]=p[k]}}catch{}
 function set(k,v){if(!Object.hasOwn(values,k)||typeof v!==typeof values[k])return false;if(typeof v==='number'){if(!Number.isFinite(v))return false;v=Math.max(0,Math.min(1,v))}values[k]=v;try{localStorage.setItem(key,JSON.stringify(values))}catch{}return true}
 return {values,set};
})();
// Explicit zero bypasses a pending ramp and remains zero even when the graph is idle.
// A nonzero level retains a short fade to avoid clicks.
function setMixGain(p,t,value,seconds){
 p.cancelScheduledValues?.(t);
 if(value===0){p.value=0;p.setValueAtTime(0,t);return}
 p.setValueAtTime(p.value,t);p.linearRampToValueAtTime(value,t+seconds);
}
/* V2.4.2 — original layered procedural audio, independent of combat RNG. */
const battleAudio=(()=>{
 let a=null,bus=null,muted=!audioPrefs.values.sfxOn,noise=null,voices=0,shotVoices=0,active=false,lastHaptic=-Infinity,hapticPriority=0;
 // Offline original Mandarin callouts; trimmed MPEG frames, no network or speech synthesis dependency.
 const calloutMP3={"playerBlink":"/+MYxAAMYkpAAUEQAP///xuMf8Y////////////+hGUhJ6EIoAIZTnO6HOhGOBi0AwMCHCZcPwQcGP/y7+H1/////7B//b///+MYxAkPQubQAYEoAP////2vVv3V+2RqEqZkZnEBAg0y6ocXORRwz//qdBQhjM7O8TD4UBRcecz0GGZ/0/00FBQf///+wAD//+MYxAcO0Ts2WcNgAv/9MOBvEd9KBiz6HFwg4G9w4s8nc+hxbIDA3nTsG5bYdEMd4pQgEAEUL2jA/f9gwPCf9XoVtstsUsAg/+MYxAYOKYcqWBBMxvXy8Gbq3IbidCmeQK2dDbWSE8+ZCwDtiVkTmmtu2fduKaFLKYwiktxYRGwzlv//////UppHIy0wJfTQ/+MYxAgNASsWWChMxiI9FtnQfxNu2gx9h+o11OwUQFgPxc1ah0bJzhUNI+VqPiYCLb//////99nrR5+eK5OqjMFRKxgDgtPj/+MYxA8NCNrICUoIAk4ljVki2tyj9vzTdTSUkDQFGhMJB0NK//HnYNPER3+FmCcBFAnV9D5ieVIpz/whWGYQ5RnWJPAaXJtt/+MYxBURqjq8AY8QAJYENYlOW4/4rQw5i6BCU7k///////////6lGM/8rmT37C5BZz4xP7AQLvEDoP/9/+9CAAKAAqggp////+MYxAkPSlrhkYEQAP/wT////////9v+zOtv6vR3KdHBm+jFnp97OdbOijwoZa4WBYETL3NOnDRcYEPo91xL+OVVm222AVAA/+MYxAYMicMCWccQAfo3NG/q79hHJOxoWAMONQ8BgRlZw6Kgk8////////0JoEAzvYDCCFYEFFuiKl/45gCATPo2kCMb4aKJ/+MYxA4NAML2WDrQIOm7AU36BufhgDJfJAi19F+3//4diwljzsXO////qvcREiRD///rv7wAxP//uJ84ocj/OIVR8LUfPsk7/+MYxBUM6JbhkU8QAO/jK88prE7FK4ShN3///1hqVBp6jf+moCHP/+DVQNX7rmlgX3XyRe+rDLpS5eRRZ9fjpM7NiT15Spj7/+MYxBwTQgqwAZg4AP64W7qcvCtx4YeiMOxlBx1qaldDjv/////////8ccLx7/JIM3ZYFTv4qJvjgD/R/hn9uh+y2U0oLADY/+MYxAoPGQ7IAYooAItz3lDRkRnACxDo/48c6EUTOCBMD+SSiKJHOkrt3QJVizWf9+aEIUBr/+WlhMhBz//9alQOP/L/9f+2/+MYxAgPCSLcKY8oAFPyEp2jW0f3SzWlHiGYcYx4tnX1iFRUGiwTFhNQsgAB9pBjIAD/g6j/gw4d//////X/v/TV/+f/b/Gs/+MYxAYNoSLYAY8oALJBK2RUq9NQoB0oiClV3klDfJhUpn5HoOCoTc0ecVWeCiZBa3gOxfuPR//////2/rX5zX/Ov84SaRNY/+MYxAoPqQLIAY9IAL8yJlChu9En8aSANJqjEwZ03c6s6w6bzrIMugmsKRu4qrPVFM5b/+gPBnJN//////4jMetCmctaarT3/+MYxAYNCP5MAcwYAda60ZHyGCIAJaKoik2Jpd9f2rK13rNVmzS6zJiJK7Vq1bXGlylszUKAlQXwo6FVTEFNRTMuMTAwVVVV","airstrike":"/+MYxAANKc48AUI4AP//qRlO6BCKACJzyEkb/////////mGMpjHnoIgPBIHwGA4ID43JvwQlHRA4EP/+CEMf//DC/tRVySuU/+MYxAYNuibcAYIQABo4oHI1Q6tES/v9f/////7/1YgP+6ITf/cYELHKMSYhKwk6Wd/LIKMXrDZGZZ///9MQAAnqg/6E35Pn/+MYxAoPUULuYcd4AISI1RY75du7+fmDwLAcFjxMAIAAGDkLMOdzT52ExGuQhTH6PocJjPWUtw+T9cJFUhsCNpU0AgTAx/lE/+MYxAcOmO7RsALMEH2TQdl8tAsKYJ67Q/BMlr6oebrzk9+4lEWcWxBAwcgUZgKwZF3lhaFPt3f/////49C0oQqUJAYYWj6e/+MYxAcNkNbZuBJGLIPnrlRU3dJB4C6qKIVMt7FCxP1Vi84+XQrBEFQHZLHnf/rfDH////y1xITLDYZk6iAEALQK/+IuN5/t/+MYxAsPSa7puAjMeKats6PqCBjlYIdPdz/RE/3f4V/y//+v+8QsOLauDjgQLtMu708Hz///////KeIHRBKV1WBw/9uqeJ8n/+MYxAgO6aLgyUJIAJX5G66GtlCiES6IU53Y5LOkD9y6RKeY80E7/jL/4+/h1RLKVJqbTXYk8LN//////6cXq0Lv24KVHvez/+MYxAcOMWbkAYIoABLpujSIHayMJkIwgVWFRJtg8EhwjxEqf/9luUYg//13cqCwsc65IFg2f9HpIEM/m3hGgMAbNCZ3+aKj/+MYxAkO2sLUyYc4AAbf57kQFftKBN////////////1mohId+qql66zjzDqmTes0xnHVNd/2+cxxIfG3f//9dRbIzaIahgf+/+MYxAgNQcMaecEYAjHgXjfMamN8YF+wAB5TKJ/GunUzr51PO+Zl8yNA46cJCdw4uboACKD4X//9a3sx/8d43yPwtNGFuJjR/+MYxA4LsarwyCgK5looM/f/+qLqLlNOECuymHCTlA60UBr///PNa58p///1LXiHZmiwfDf/d0wMDNEFC8tnf0PmMzwopnkn/+MYxBoNQJtLGBDEJsO8eCn/+VMvDRpBNIKzLf///1qY0VqaJf//68C//7jf/KRLg61huCFPYt75UzhSjUfqOcP2JROHzjc9/+MYxCANGKbAKU8QACRf////2v/6hCAhYIIa7//9WTsDigtkYBH4hjPPmKM/hlANQT4Z1l0xNXfEwBJR6D+c1eXHTH6PT//9/+MYxCYWc6K0yY04ACv////92PY+TKEPlB0ePt//EgqTB2cQGhCPkzP/rN//yBjIaTPOMfM//////zz7jhAgPk7//////+lq/+MYxAcOKxLcAYAQAGYH///qUMQxakBij6o5lan2/1RTFIUx3PYjmMelWdHZznL+jGNpzFOUV7Tq1lPOBldVG2222tAA/6Ny/+MYxAkNORs+WcVIA3iBdGfQUfRUuRjc7qggNIYoDkq1mEzRK0UAtRuKyBWw/8DP/4DniHyF9up2emV2zLcAv9PAduPyF0CC/+MYxA8NII8K+CiEJLDjlzhjTMVPRFIHi4iUZjgVaN5cqMGTglaAn///////9iULkTiKOShAvN4vUGfsp8J/VF62ftPpX1Io/+MYxBUM0VrlcACGBExVnJzCy+upw8+cuuo4OiQFBwuws////////9D7JCq0QcAeVPnoB5PigtZyGdmC7zynzNqZtD9Dtu2Y/+MYxBwMyXLVWDmERFf5W//M3VswC2agtU2zDIYf///////LVaWU6ALhv9U99PGVc0NJ+5kdJPfbg9FhsDOkgusUKiRinw67/+MYxCMM2G7puUsQAv///9H3OLJnhAAVf/////Jq2FC4cKNstmqdKkLgP//CH562w1vOa6R/MgjTJMID//8IGGXFEAhla3Wk/+MYxCoUCdqEAZpoAMCNa//8BiBvhPyWG41JIcxNoo/vq/////////0lF1AJ+e/////1VRFUEQpcEICQ7JQak6P//////6nl"};
 const calloutBuffers=new Map(),calloutPending=new Set(),calloutPlaying=new Set();
 let calloutCount=0;
 function warmCallouts(){
  if(!a?.decodeAudioData||typeof atob!=='function')return;
  for(const [type,encoded] of Object.entries(calloutMP3)){
   if(calloutBuffers.has(type)||calloutPending.has(type))continue;
   calloutPending.add(type);
   try{
    const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
    a.decodeAudioData(bytes.buffer,buffer=>{calloutPending.delete(type);if(buffer?.duration>0)calloutBuffers.set(type,buffer)},()=>{calloutPending.delete(type)});
   }catch{calloutPending.delete(type)}
  }
 }
 function playCallout(type,t){
  const buffer=calloutBuffers.get(type);
  if(!active||!buffer||voices>=24||calloutPlaying.size>=1||typeof document!=='undefined'&&document.hidden)return false;
  const source=a.createBufferSource(),gain=a.createGain();
  source.buffer=buffer;gain.gain.value=.78;source.connect(gain);gain.connect(bus);
  voices++;calloutPlaying.add(source);let released=false;
  const cleanup=()=>{if(released)return;released=true;voices--;calloutPlaying.delete(source);source.disconnect();gain.disconnect()};
  source.onended=cleanup;
  try{source.start(t);calloutCount++;return true}catch{cleanup();return false}
 }
 const last=Object.create(null),key='rampage-haptics-v1';
 let vibration=false;
 try{vibration=localStorage.getItem(key)==='1'}catch{}
 const supports=()=>typeof navigator!=='undefined'&&typeof navigator.vibrate==='function';
 const shots=new Set(['shot','bow','magic','dual','scatter','gatling','frost','thunder','laser','tank','charged']);
 // interval, priority, layers: start Hz, end Hz, seconds, amplitude, waveform, delay
 const specs={
  shot:[.082,0,[[240,80,.057,.075,'triangle'],[2500,550,.023,.045,'noise']]],
  bow:[.11,0,[[680,170,.10,.052,'triangle'],[3100,820,.045,.026,'noise']]],
  magic:[.115,0,[[420,840,.15,.056,'sine'],[840,1260,.17,.025,'sine',.025]]],
  dual:[.075,0,[[280,115,.045,.055,'triangle'],[235,90,.043,.045,'triangle',.032]]],
  scatter:[.15,0,[[125,40,.14,.085,'triangle'],[1950,190,.095,.056,'noise'],[80,42,.17,.045,'sine']]],
  gatling:[.065,0,[[110,65,.048,.048,'square'],[1150,340,.025,.023,'noise']]],
  frost:[.13,0,[[1050,620,.12,.045,'sine'],[1600,1180,.16,.03,'triangle',.025]]],
  thunder:[.12,0,[[880,90,.15,.065,'triangle'],[2400,300,.065,.035,'noise']]],
  laser:[.10,0,[[1620,480,.13,.052,'triangle'],[420,90,.14,.042,'sine'],[960,680,.09,.018,'sine',.015]]],
  tank:[.21,0,[[105,35,.25,.11,'sine'],[1700,110,.15,.065,'noise'],[210,55,.13,.06,'triangle']]],
  charged:[.22,1,[[155,38,.22,.10,'triangle'],[1800,220,.12,.055,'noise'],[720,280,.16,.04,'sine']]],
  kill:[.052,1,[[290,105,.09,.095,'triangle'],[1850,310,.055,.054,'noise'],[740,240,.075,.038,'triangle']]],
  killHeavy:[.13,1,[[180,48,.15,.083,'sine'],[1050,210,.09,.035,'noise'],[550,220,.12,.027,'triangle']]],
  killMetal:[.14,1,[[940,160,.12,.036,'triangle'],[260,90,.14,.035,'noise']]],
  killStone:[.16,1,[[155,46,.18,.075,'triangle'],[660,100,.15,.04,'noise']]],
  killJelly:[.13,1,[[230,620,.085,.055,'sine'],[440,120,.12,.038,'sine',.04]]],
  killDissolve:[.16,1,[[880,350,.23,.032,'sine'],[1240,620,.18,.025,'triangle']]],
  killBlast:[.16,1,[[145,40,.20,.073,'sine'],[1050,180,.12,.042,'noise']]],
  hitHeavy:[.10,1,[[155,55,.115,.115,'triangle'],[1600,220,.07,.07,'noise']]],
  hitMagic:[.085,1,[[740,1100,.09,.065,'sine'],[340,130,.08,.075,'triangle']]],
  hitLead:[.085,1,[[240,85,.065,.095,'triangle'],[2300,380,.038,.065,'noise']]],
  hitBow:[.11,1,[[530,160,.085,.085,'triangle'],[1900,380,.045,.06,'noise']]],
  hitFrost:[.12,1,[[1560,800,.09,.055,'triangle'],[2400,500,.055,.045,'noise']]],
  hitThunder:[.12,1,[[670,105,.09,.075,'triangle'],[2600,280,.05,.06,'noise']]],
  hitLaser:[.12,1,[[980,190,.12,.07,'triangle'],[260,90,.11,.065,'triangle']]],
  boss:[.28,3,[[105,35,.46,.12,'triangle'],[720,90,.19,.07,'noise'],[392,523,.22,.045,'triangle',.12],[523,784,.26,.045,'sine',.25]]],
  bossIntro:[.4,3,[[48,36,.72,.12,'triangle'],[110,55,.56,.07,'sawtooth'],[220,165,.42,.06,'triangle',.06],[880,90,.22,.04,'noise']]],
  airstrike:[2.30,3,[[1500,220,.32,.052,'triangle',.14],[92,32,.56,.145,'sine',.49],[3400,125,.25,.13,'noise',.50],[78,28,.48,.13,'triangle',.91],[2800,100,.25,.12,'noise',.93],[65,25,.57,.14,'sine',1.31],[2100,85,.25,.10,'noise',1.34],[380,48,.35,.055,'triangle',1.62]]],
  bossRage:[.4,2,[[85,48,.32,.09,'triangle'],[155,100,.23,.05,'sawtooth',.07]]],
  bossPhase:[.4,2,[[147,220,.24,.06,'triangle'],[294,440,.22,.045,'sine',.10]]],
  bossFinal:[.4,3,[[65,38,.42,.085,'triangle'],[196,98,.26,.045,'sawtooth',.08],[392,196,.21,.035,'triangle',.17]]],
  bossWeaponBreak:[.2,2,[[940,130,.15,.055,'noise'],[220,80,.17,.06,'triangle']]],
  bossArmorBreak:[.2,2,[[1600,320,.19,.045,'triangle'],[620,120,.20,.045,'noise'],[392,660,.16,.03,'sine',.07]]],
  gate:[.12,1,[[420,680,.15,.047,'triangle'],[720,1080,.19,.04,'sine',.065]]],
  gateRare:[.2,2,[[330,660,.2,.055,'triangle'],[494,988,.24,.045,'sine',.07],[740,1480,.28,.04,'sine',.16]]],
  reward0:[.15,1,[[440,660,.12,.045,'triangle'],[660,880,.13,.035,'sine',.07]]],
  rewardUpgrade:[.2,2,[[440,660,.16,.05,'triangle'],[660,880,.19,.045,'sine',.08],[880,1109,.22,.04,'sine',.16]]],
  heroEpic0:[.35,3,[[330,660,.18,.05,'triangle'],[440,880,.22,.05,'sine',.09],[660,1320,.32,.045,'triangle',.18]]],
  heroEpic1:[.35,3,[[110,55,.32,.08,'triangle'],[220,330,.23,.05,'triangle',.11],[440,660,.3,.05,'sine',.22]]],
  heroEpic2:[.35,3,[[392,784,.24,.05,'sine'],[587,1175,.26,.04,'triangle',.08],[784,1568,.35,.04,'sine',.18]]],
  heroEpic3:[.35,3,[[65,38,.38,.08,'sawtooth'],[180,90,.2,.06,'triangle',.08],[330,660,.32,.05,'triangle',.19]]],
  rewardLegend:[.3,3,[[196,294,.4,.06,'triangle'],[392,523,.25,.05,'triangle',.06],[523,784,.25,.045,'sine',.15],[784,1175,.35,.04,'sine',.25]]],
  hurt:[.12,1,[[180,55,.22,.06,'triangle']]],
  shieldBreak:[.14,1,[[1250,180,.24,.055,'triangle'],[1900,600,.11,.035,'noise']]],
  enemyDrone:[.12,0,[[760,310,.19,.032,'triangle']]],
  hunterBlink:[.18,1,[[240,1120,.14,.045,'triangle'],[880,330,.20,.025,'sine',.07]]],
  playerBlink:[.18,2,[[190,1450,.13,.055,'triangle'],[980,460,.18,.035,'sine',.05]]],
  blinkReady:[.25,2,[[660,880,.10,.043,'sine'],[880,1320,.16,.032,'triangle',.085]]],
  enemyMage:[.16,0,[[360,680,.28,.035,'sine']]],
  enemyBoss:[.22,1,[[110,45,.29,.055,'sawtooth']]],
  intercept:[.10,1,[[950,260,.10,.032,'triangle']]]
 };
 const roots=[330,494,659,392,196,262],motifs=[[262,311,392,523],[440,659,880,1175],[196,294,392,587],[392,523,784,1047],[220,330,660,1109],[330,440,587,880]],combos=[10,25,50,100,200,500,1000];
 function describe(type){
  if(Object.hasOwn(specs,type))return specs[type];
  const m=/^(awaken|evolve|fusion|combo)(\d+)$/.exec(type);if(!m)return null;
  const [,kind,raw]=m,i=Number(raw);
  if(kind==='combo'){if(!combos.includes(i))return null;const rank=combos.indexOf(i),root=350+rank*65;return [.1,2,Array.from({length:rank>=3?4:3},(_,j)=>[root*2**(j/4),root*2**((j+1)/4),.13+rank*.012,.045,'triangle',j*.064])]}
  if(kind==='fusion'&&motifs[i])return [.1,3,motifs[i].map((f,j)=>[f,f*1.5,.26,.05,j%2?'triangle':'sine',j*.083])];
  if((kind==='awaken'||kind==='evolve')&&roots[i]){const f=roots[i];return [.1,2,(kind==='evolve'?[1,1.25,1.5,2]:[1,1.5,2]).map((n,j)=>[f*n,f*n*1.06,.19,.046,j===0?'triangle':'sine',j*.08])]}
  return null;
 }
 function unlock(){try{
  a??=new(window.AudioContext||window.webkitAudioContext)();
  if(!bus){bus=a.createGain();bus.gain.value=muted?0:.72*audioPrefs.values.master*audioPrefs.values.sfx;const c=a.createDynamicsCompressor?.();if(c){c.threshold.value=-18;c.knee.value=18;c.ratio.value=4;c.attack.value=.003;c.release.value=.15;bus.connect(c);c.connect(a.destination)}else bus.connect(a.destination)}
  if(a.state!=='running')a.resume()?.catch?.(()=>{});
  warmCallouts();
 }catch{}}
 function noiseBuffer(){if(!noise&&a.createBuffer){const n=Math.ceil(a.sampleRate*.25);noise=a.createBuffer(1,n,a.sampleRate);const data=noise.getChannelData(0);let seed=72341;for(let i=0;i<n;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;data[i]=seed/2147483648-1}}return noise}
 function layer(spec,t,attenuation,lane,isShot){
  const [from,to,dur,volume,type,delay=0]=spec;t+=delay;
  const buffer=type==='noise'?noiseBuffer():null,o=buffer?a.createBufferSource():a.createOscillator(),g=a.createGain();
  let filter=null;
  if(buffer){o.buffer=buffer;filter=a.createBiquadFilter?.();if(filter){filter.type='lowpass';filter.frequency.setValueAtTime(from,t);filter.frequency.exponentialRampToValueAtTime(to,t+dur);o.connect(filter);filter.connect(g)}else o.connect(g)}
  else{o.type=type==='noise'?'triangle':type;o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(to,t+dur);o.connect(g)}
  g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(volume*attenuation,t+.005);g.gain.exponentialRampToValueAtTime(.001,t+dur);
  const pan=a.createStereoPanner?.();if(pan){pan.pan.value=Math.max(-.85,Math.min(.85,lane*.55));g.connect(pan);pan.connect(bus)}else g.connect(bus);
  voices++;if(isShot)shotVoices++;let released=false;
  o.onended=()=>{if(released)return;released=true;voices--;if(isShot)shotVoices--;o.disconnect();filter?.disconnect();g.disconnect();pan?.disconnect()};
  o.start(t);o.stop(t+dur);
 }
 function stopHaptics(){for(const source of calloutPlaying){try{source.stop()}catch{}}if(active&&supports()&&vibration){try{navigator.vibrate(0)}catch{}}active=false;lastHaptic=-Infinity;hapticPriority=0}
 function haptic(type){
  if(!active||!vibration||!supports()||document.hidden)return;
  let pattern=null,priority=1;
  if(type==='tank'||type==='charged')pattern=12;
  else if(type==='hitHeavy'||type==='shieldBreak'||type==='bossWeaponBreak'||type==='bossArmorBreak')pattern=18;
  else if(type==='airstrike'){pattern=[35,45,55,65,80];priority=3}
  else if(type==='bossIntro'||type==='boss'){pattern=[45,35,65];priority=3}
  else if(type.startsWith('heroEpic')||type.startsWith('fusion')||type.startsWith('evolve')){pattern=[25,30,40];priority=3}
  else if(type.startsWith('combo')||type.startsWith('awaken')){pattern=[15,25,24];priority=2}
  if(!pattern)return;
  const now=typeof performance!=='undefined'?performance.now():Date.now();
  if(now-lastHaptic<180&&priority<=hapticPriority)return;
  try{navigator.vibrate(pattern);lastHaptic=now;hapticPriority=priority}catch{}
 }
 function play(type,lane=0,depth=.045,quality=0,level=0){
  const spec=describe(type);if(!spec)return false;haptic(type);
  if(!a||muted||!audioPrefs.values.master||!audioPrefs.values.sfx||a.state!=='running')return false;
  const [interval,priority,layers]=spec,t=a.currentTime,isShot=shots.has(type);
  const ceiling=priority===3?24:priority===2?21:priority===1?18:14;
  const count=Math.min(layers.length,ceiling-voices,isShot?10-shotVoices:24);
  if(t-(last[type]??-100)<interval||count<=0)return false;
  last[type]=t;playCallout(type,t);const attenuation=1/(1+Math.max(0,(Number.isFinite(depth)?depth:.045)-.045)*(type.startsWith('hit')?1.4:2.6));
  // Upgrade existing layers rather than introducing extra voices or new cooldown keys.
  const q=isShot&&Number.isInteger(quality)?Math.max(0,Math.min(4,quality)):0,rank=isShot?Math.min(3,Math.floor(Math.max(0,Number.isFinite(level)?level:0)/3)):0;
  const layerCount=Math.min(count,Math.max(0,ceiling-voices));
  for(let i=0;i<layerCount;i++){
   const l=layers[i],pitch=1+q*.12+rank*.045,modified=(q||rank)?[l[0]*(i===0?1/pitch:pitch),l[1]*(i===0?1/pitch:pitch),l[2]*(1+q*.055+rank*.025),Math.min(.15,l[3]*(1+q*.06+rank*.025)),l[4],l[5]??0]:l;
   layer(modified,t,attenuation,Number.isFinite(lane)?lane:0,isShot)
  }
  return true;
 }
 function syncVibration(){const b=document.getElementById('vibration');if(!b)return;b.disabled=!supports();b.textContent=b.disabled?'震动不可用':'震动'+(vibration?'开':'关');b.setAttribute?.('aria-pressed',String(vibration&&!b.disabled))}
 function toggleVibration(){if(!supports())return false;vibration=!vibration;if(!vibration){try{navigator.vibrate(0)}catch{}}try{localStorage.setItem(key,vibration?'1':'0')}catch{}syncVibration();return vibration}
 return {unlock,play,begin(){if(!active){active=true;lastHaptic=-Infinity;hapticPriority=0}},stopHaptics,toggleVibration,syncVibration,stats(){return {voices,shotVoices,calloutReady:calloutBuffers.size,calloutPlaying:calloutPlaying.size,calloutCount}},syncVolume(){if(bus){const p=bus.gain,t=a.currentTime;setMixGain(p,t,muted?0:.72*audioPrefs.values.master*audioPrefs.values.sfx,.035)}},toggle(){muted=!muted;audioPrefs.set('sfxOn',!muted);this.syncVolume();return muted}};
})();
document.addEventListener('pointerdown',()=>battleAudio.unlock());document.addEventListener('keydown',()=>battleAudio.unlock());document.addEventListener('click',()=>battleAudio.unlock());
document.getElementById('sound').onclick=()=>{battleAudio.unlock();battleAudio.toggle();syncAudioControls()};
const vibrationButton=document.getElementById('vibration');if(vibrationButton){vibrationButton.onclick=()=>battleAudio.toggleVibration();battleAudio.syncVibration()}
// Original layered score: continuous battle clock, bounded voices and short fades.
const battleMusic=(()=>{
 let a=null,bus=null,enabled=audioPrefs.values.musicOn,next=0,step=0,scene='',run=null,tension=0,lastTick=0,target=0,nextScan=0,duckUntil=0,ducked=false;
 const musicLevel=.55,duckLevel=.17;
 const live=new Set(),patterns={menu:[0,4,7,11,7,4,2,7],battle:[0,0,7,3,5,0,10,7],boss:[0,0,1,7,0,6,3,1]};
 function fade(value){if(!bus)return;const t=a.currentTime,p=bus.gain;setMixGain(p,t,value*audioPrefs.values.master*audioPrefs.values.music,.12)}
 function unlock(){try{a??=new(window.AudioContext||window.webkitAudioContext)();if(!bus){bus=a.createGain();bus.gain.value=0;bus.connect(a.destination)}if(a.state!=='running')a.resume()?.catch?.(()=>{})}catch{}}
 function clear(){if(!a)return;for(const v of live){try{const t=a.currentTime;v.g.gain.cancelScheduledValues?.(t);v.g.gain.setValueAtTime(v.g.gain.value,t);v.g.gain.linearRampToValueAtTime(.0001,t+.06);v.o.stop(t+.07)}catch{}}next=0;step=0}
 function note(freq,t,dur,volume,type){if(live.size>=16)return;const o=a.createOscillator(),g=a.createGain(),v={o,g};o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(volume,t+.014);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g);g.connect(bus);live.add(v);o.onended=()=>{live.delete(v);o.disconnect();g.disconnect()};o.start(t);o.stop(t+dur+.01)}
 function intensity(s){if(!s)return 0;const enemies=s.enemies||[];let near=0;for(const e of enemies)if(!e.dead&&e.z<.55)near++;return Math.min(1,near/12+Math.min(.20,Math.max(0,(s.wave||1)-1)*.035)+(s.weatherActive?.12:0)+(s.hp/s.maxHp<.45?.28:0)+(s.defense<60?.20:0))}
 function tick(phase,s){if(!a||a.state!=='running')return;const t=a.currentTime;
  const mode=!enabled||!audioPrefs.values.master||!audioPrefs.values.music||phase==='pause'||phase==='end'?'silent':phase==='menu'?'menu':s?.enemies.some(e=>e.fixed&&!e.dead)?'boss':'battle';
  if(mode!==scene||run!==s&&mode!=='silent'){clear();scene=mode;run=s;tension=mode==='boss'?1:0;lastTick=t;nextScan=0;target=tension;duckUntil=mode==='boss'?t+.72:0;ducked=mode==='boss';fade(mode==='silent'?0:ducked?duckLevel:musicLevel);if(mode!=='silent')next=t+.08}
  if(mode==='silent')return;
  if(ducked&&t>=duckUntil){ducked=false;fade(musicLevel)}
  // A delayed callback skips elapsed beats rather than bursting old notes.
  if(next<t-.15)next=t+.03;
  const dt=Math.max(0,Math.min(.25,t-lastTick));lastTick=t;if(t>=nextScan){target=mode==='boss'?1:mode==='battle'?intensity(s):0;nextScan=t+.15}tension+=(target-tension)*(1-Math.exp(-dt*2.6));
  const beat=mode==='menu'?.42:mode==='boss'?.22:.34-.10*tension,baseRoot=mode==='menu'?130.81:mode==='boss'?82.41:110;
  const progression=mode==='menu'?[0,-5,-3,-7]:mode==='boss'?[0,-2,1,-5]:[0,3,-2,5];
  let budget=2;while(next<t+.10&&budget-->0){const root=baseRoot*2**(progression[Math.floor(step/8)%4]/12),n=patterns[mode][step%8],freq=root*2**(n/12);
   note(freq*2,next,beat*.82,.10,'triangle');if(step%2===0)note(root,next,beat*1.5,.11,'triangle');
   if(mode==='menu'&&step%4===2)note(freq*2,next,beat*.45,.026,'sine');
   // Add percussion and high ostinato only as local danger grows.
   if(mode!=='menu'&&tension>.22&&(step%2===0||tension>.75))note(root/3,next,.085,.035+tension*.045,'triangle');
   if(mode!=='menu'&&tension>.55&&step%2===1)note(freq*2,next,beat*.35,.035*tension,'sine');
   step++;next+=beat;
  }
 }
 return {unlock,tick,duck(){if(a&&enabled&&scene==='boss'){duckUntil=a.currentTime+.72;ducked=true;fade(duckLevel)}},syncVolume(){fade(!enabled||scene==='silent'||!scene?0:ducked?duckLevel:musicLevel)},toggle(){enabled=!enabled;audioPrefs.set('musicOn',enabled);clear();scene='';fade(0);return enabled}};
})();
document.addEventListener('pointerdown',()=>battleMusic.unlock());document.addEventListener('keydown',()=>battleMusic.unlock());document.addEventListener('click',()=>battleMusic.unlock());document.getElementById('music').onclick=()=>{battleMusic.unlock();battleMusic.toggle();syncAudioControls()};
const mixControls=[['master','Master'],['music','Music'],['sfx','Sfx']];
function syncAudioControls(){for(const [k,name] of mixControls)for(const loc of ['Lobby','Pause']){const id='audio'+name+loc,e=document.getElementById(id),out=document.getElementById(id+'Value'),v=Math.round(audioPrefs.values[k]*100);if(e)e.value=String(v);if(out)out.textContent=v+'%'}for(const [id,k,label] of [['music','musicOn','音乐'],['sound','sfxOn','音效']]){const e=document.getElementById(id);if(e){e.textContent=label+(audioPrefs.values[k]?'开':'关');e.setAttribute?.('aria-pressed',String(audioPrefs.values[k]))}}}
for(const [k,name] of mixControls)for(const loc of ['Lobby','Pause']){const e=document.getElementById('audio'+name+loc);if(e)e.oninput=()=>{audioPrefs.set(k,Number(e.value)/100);battleAudio.syncVolume();battleMusic.syncVolume();syncAudioControls()}}
syncAudioControls();
