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
// SOUND REVOLUTION: original nonverbal martial-arts foley, not speech or sampled media.
// Deterministic mono 24 kHz, same skill durations and original visual impact timing.
// Mid-band harmonics, immediate transients, separated gust/impact/resonance, bounded soft saturation.
function martialSkillWave(type){
 const blink=type==='playerBlink';if(!blink&&type!=='airstrike')throw Error('unknown martial cue');
 const rate=24000,duration=blink?.42:2.18,n=Math.round(rate*duration),dry=new Float64Array(n);
 let seed=blink?18321:98417;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2147483648-1);
 const add=(at,length,fn)=>{const start=Math.round(at*rate),frames=Math.min(n-start,Math.round(length*rate));for(let i=0;i<frames;i++)dry[start+i]+=fn(i/rate,i/Math.max(1,frames-1))};
 const rush=(at,length,amp,fall=false)=>{let fast=0,slow=0;add(at,length,(t,u)=>{const x=random(),v=fall?1-u:u;fast+=(x-fast)*(.20+.45*v);slow+=(x-slow)*(.025+.08*v);return (fast-slow)*amp*Math.min(1,t/.009)*Math.pow(1-u,.65)})};
 const crack=(at,length,amp)=>{let lo=0;add(at,length,(t,u)=>{const x=random();lo+=(x-lo)*.13;return (x-lo)*amp*Math.min(1,t/.002)*Math.exp(-t*24)*(1-u)})};
 const sweep=(at,length,amp,f0,f1,decay)=>{let phase=0;add(at,length,(t,u)=>{phase+=2*Math.PI*(f1+(f0-f1)*Math.exp(-t*12))/rate;return amp*Math.min(1,t/.006)*Math.exp(-t*decay)*(1-u)*(.48*Math.sin(phase)+.30*Math.sin(2*phase)+.14*Math.sin(3*phase)+.08*Math.sin(5*phase))})};
 const ring=(at,length,amp,root,decay)=>{add(at,length,(t,u)=>amp*Math.min(1,t/.012)*Math.exp(-t*decay)*(1-u)*(.42*Math.sin(2*Math.PI*root*t)+.30*Math.sin(2*Math.PI*root*1.51*t)+.18*Math.sin(2*Math.PI*root*2.03*t)+.10*Math.sin(2*Math.PI*root*3.17*t)))};
 if(blink){
  // Immediate departure, fast descending wind cut, crisp arrival. No fake voice.
  crack(.004,.065,.68);rush(.003,.19,1.10);sweep(.006,.16,.52,1450,460,5);
  crack(.105,.075,.68);sweep(.106,.24,.72,620,215,5);rush(.11,.21,.90,true);
  ring(.115,.265,.32,470,4);sweep(.225,.15,.22,380,245,4);
 }else{
  // Audible cast immediately; first palm lands at .62s; subsequent pulses echo the existing salvo.
  crack(.006,.12,.52);sweep(.008,.26,.60,510,245,3);ring(.015,.58,.36,310,1.8);
  rush(.035,.58,.95);sweep(.18,.44,.35,340,920,1.1);
  crack(.62,.16,1.05);sweep(.62,.70,1.18,310,112,3);rush(.62,.44,.88,true);ring(.625,.96,.52,350,1.7);
  for(const [at,amp] of [[.77,.50],[.91,.43],[1.10,.32],[1.31,.24]]){
   crack(at,.11,amp*.70);sweep(at,.39,amp,260,138,3.7);ring(at,.57,amp*.56,420,2.5);
  }
  ring(.96,1.18,.29,270,1.4);rush(1.15,.78,.20,true);
 }
 // Band-limit nonlinear transients before normalization to avoid decode intersample clipping.
 const w=2*Math.PI*5000/rate,c=Math.cos(w),alpha=Math.sin(w)/Math.sqrt(2),b0=(1-c)/2/(1+alpha),b1=2*b0,a1=-2*c/(1+alpha),a2=(1-alpha)/(1+alpha);let x1=0,x2=0,y1=0,y2=0;
 const mix=new Float64Array(n);let peak=0;
 const taps=blink?[[.031,.12],[.068,.07]]:[[.063,.14],[.127,.10],[.214,.065],[.316,.04]];
 // Soft knee reduces crest factor without hard clipping; normalize filtered peak below the prior .86 ceiling.
 for(let i=0;i<n;i++){let x=dry[i];for(const [delay,gain] of taps){const j=i-Math.round(delay*rate);if(j>=0)x+=dry[j]*gain}x=Math.tanh(x*2.3)*Math.min(1,i/(rate*.003),(n-1-i)/(rate*.035));const y=b0*x+b1*x1+b0*x2-a1*y1-a2*y2;x2=x1;x1=x;y2=y1;y1=y;mix[i]=y;peak=Math.max(peak,Math.abs(y))}
 const bytes=new ArrayBuffer(44+n*2),v=new DataView(bytes),str=(at,s)=>{for(let i=0;i<s.length;i++)v.setUint8(at+i,s.charCodeAt(i))};
 str(0,'RIFF');v.setUint32(4,36+n*2,true);str(8,'WAVE');str(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);str(36,'data');v.setUint32(40,n*2,true);
 for(let i=0;i<n;i++)v.setInt16(44+i*2,Math.round(32767*.82*mix[i]/Math.max(.01,peak)),true);
 return bytes;
}

/* V2.4.2 — original layered procedural audio, independent of combat RNG. */
const battleAudio=(()=>{
 let a=null,bus=null,ordinaryBus=null,skillBus=null,muted=!audioPrefs.values.sfxOn,noise=null,voices=0,shotVoices=0,active=false,lastHaptic=-Infinity,hapticPriority=0;
 // Keep the prior callout counters as an unchanged browser-test contract; buffers are now nonverbal foley.
 const calloutBuffers=new Map(),calloutPending=new Set(),calloutPlaying=new Set(),calloutMeta=new Map();
 let calloutCount=0,skillEpoch=0,ordinaryMix=1,shotStarts=0,skillStarts=0;
 const skillLive=new Map(),pendingSkills=new Set();
 const isSkill=type=>type==='playerBlink'||type==='airstrike';
 function updateSkillMix(){const next=skillLive.size?.26:1;if(next===ordinaryMix)return;ordinaryMix=next;if(ordinaryBus)setMixGain(ordinaryBus.gain,a.currentTime,next,next<1?.018:.12);if(typeof battleMusic!=='undefined')battleMusic.setSkillDuck(next<1)}
 function warmCallouts(){
  if(!a?.decodeAudioData)return;
  for(const type of ['playerBlink','airstrike']){
   if(calloutBuffers.has(type)||calloutPending.has(type))continue;
   calloutPending.add(type);
   try{
    a.decodeAudioData(martialSkillWave(type),buffer=>{
     calloutPending.delete(type);if(!buffer?.duration)return;
     const samples=buffer.getChannelData(0);let peak=0,power=0;for(const x of samples){peak=Math.max(peak,Math.abs(x));power+=x*x}
     if(!Number.isFinite(peak)||peak<=0)return;
     calloutBuffers.set(type,buffer);calloutMeta.set(type,{type,duration:buffer.duration,sampleRate:buffer.sampleRate,peak,rms:Math.sqrt(power/samples.length)});
    },()=>{calloutPending.delete(type)});
   }catch{calloutPending.delete(type)}
  }
 }
 function playCallout(type,t){
  const buffer=calloutBuffers.get(type);
  if(!active||!buffer||voices>=24||[...skillLive.values()].includes(type)||typeof document!=='undefined'&&document.hidden)return false;
  const source=a.createBufferSource(),gain=a.createGain();
  source.buffer=buffer;gain.gain.value=.98;source.connect(gain);gain.connect(skillBus||bus);
  voices++;calloutPlaying.add(source);skillLive.set(source,type);let released=false;
  const cleanup=()=>{if(released)return;released=true;voices--;calloutPlaying.delete(source);skillLive.delete(source);source.disconnect();gain.disconnect();updateSkillMix()};
  source.onended=cleanup;
  try{source.start(t);calloutCount++;skillStarts++;updateSkillMix();return true}catch{cleanup();return false}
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
  airstrike:[2.30,3,[[510,245,.40,.18,'triangle'],[310,112,.56,.14,'triangle',.62],[3200,180,.25,.13,'noise',.62],[78,28,.48,.13,'triangle',.91],[1800,100,.23,.075,'noise',.93],[65,25,.57,.10,'sine',1.31],[1200,85,.25,.065,'noise',1.34],[190,48,.35,.035,'triangle',1.62]]],
  fusionFeed:[.18,2,[[1100,220,.13,.065,'noise'],[180,64,.22,.09,'triangle',.08]]],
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
  playerBlink:[.18,2,[[2100,420,.19,.17,'noise'],[620,215,.24,.13,'triangle',.105]]],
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
  if(!ordinaryBus){ordinaryBus=a.createGain();ordinaryBus.gain.value=ordinaryMix;ordinaryBus.connect(bus);skillBus=a.createGain();skillBus.gain.value=1;skillBus.connect(bus)}
  const resume=a.state!=='running'?a.resume():null;resume?.catch?.(()=>{});
  warmCallouts();return resume;
 }catch{}}
 function noiseBuffer(){if(!noise&&a.createBuffer){const n=Math.ceil(a.sampleRate*.25);noise=a.createBuffer(1,n,a.sampleRate);const data=noise.getChannelData(0);let seed=72341;for(let i=0;i<n;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;data[i]=seed/2147483648-1}}return noise}
 function layer(spec,t,attenuation,lane,isShot,skillType=null){
  const [from,to,dur,volume,type,delay=0]=spec;t+=delay;
  const buffer=type==='noise'?noiseBuffer():null,o=buffer?a.createBufferSource():a.createOscillator(),g=a.createGain();
  let filter=null;
  if(buffer){o.buffer=buffer;filter=a.createBiquadFilter?.();if(filter){filter.type='lowpass';filter.frequency.setValueAtTime(from,t);filter.frequency.exponentialRampToValueAtTime(to,t+dur);o.connect(filter);filter.connect(g)}else o.connect(g)}
  else{o.type=type==='noise'?'triangle':type;o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(to,t+dur);o.connect(g)}
  g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(volume*attenuation,t+.005);g.gain.exponentialRampToValueAtTime(.001,t+dur);
  const pan=a.createStereoPanner?.();const destination=skillType?(skillBus||bus):(ordinaryBus||bus);if(pan){pan.pan.value=Math.max(-.85,Math.min(.85,lane*.55));g.connect(pan);pan.connect(destination)}else g.connect(destination);
  voices++;if(isShot){shotVoices++;shotStarts++}if(skillType){skillLive.set(o,skillType);updateSkillMix()}let released=false;
  o.onended=()=>{if(released)return;released=true;voices--;if(isShot)shotVoices--;if(skillType)skillLive.delete(o);o.disconnect();filter?.disconnect();g.disconnect();pan?.disconnect();if(skillType)updateSkillMix()};
  o.start(t);o.stop(t+dur);
 }
 function stopHaptics(){skillEpoch++;pendingSkills.clear();for(const source of skillLive.keys()){try{source.stop()}catch{}}if(active&&supports()&&vibration){try{navigator.vibrate(0)}catch{}}active=false;lastHaptic=-Infinity;hapticPriority=0}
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
  if(muted||!audioPrefs.values.master||!audioPrefs.values.sfx)return false;
  const skill=isSkill(type);
  if(!a||a.state!=='running'){
   if(skill&&active&&!pendingSkills.has(type)&&!document.hidden){const epoch=skillEpoch,requested=Date.now();pendingSkills.add(type);const resume=unlock();if(resume?.then)resume.then(()=>{if(epoch!==skillEpoch)return;pendingSkills.delete(type);if(active&&Date.now()-requested<=450&&!document.hidden&&a.state==='running')play(type,lane,depth,quality,level)}).catch(()=>{if(epoch===skillEpoch)pendingSkills.delete(type)});else pendingSkills.delete(type)}
   return false;
  }
  const [interval,priority,layers]=spec,t=a.currentTime,isShot=shots.has(type);
  if(t-(last[type]??-100)<interval)return false;
  if(skill&&active&&playCallout(type,t)){last[type]=t;return true}
  if(skill&&active&&[...skillLive.values()].includes(type))return false;
  // Reserve two of the original 24 voices for independent active skills. Fallback keeps one slot for the other skill.
  const ceiling=skill?([...skillLive.values()].some(x=>x!==type)?24:23):priority===3?22:priority===2?21:priority===1?18:14;
  const count=Math.min(layers.length,ceiling-voices,isShot?10-shotVoices:24);
  if(count<=0)return false;
  last[type]=t;const attenuation=1/(1+Math.max(0,(Number.isFinite(depth)?depth:.045)-.045)*(type.startsWith('hit')?1.4:2.6));
  // Upgrade existing layers rather than introducing extra voices or new cooldown keys.
  const q=isShot&&Number.isInteger(quality)?Math.max(0,Math.min(4,quality)):0,rank=isShot?Math.min(3,Math.floor(Math.max(0,Number.isFinite(level)?level:0)/3)):0;
  const layerCount=Math.min(count,Math.max(0,ceiling-voices));
  for(let i=0;i<layerCount;i++){
   const l=layers[i],pitch=1+q*.12+rank*.045,modified=(q||rank)?[l[0]*(i===0?1/pitch:pitch),l[1]*(i===0?1/pitch:pitch),l[2]*(1+q*.055+rank*.025),Math.min(.15,l[3]*(1+q*.06+rank*.025)),l[4],l[5]??0]:l;
   layer(modified,t,skill?1:attenuation,Number.isFinite(lane)?lane:0,isShot,skill?type:null)
  }
  if(skill)skillStarts++;
  return true;
 }
 function syncVibration(){const b=document.getElementById('vibration');if(!b)return;b.disabled=!supports();b.textContent=b.disabled?'震动不可用':'震动'+(vibration?'开':'关');b.setAttribute?.('aria-pressed',String(vibration&&!b.disabled))}
 function toggleVibration(){if(!supports())return false;vibration=!vibration;if(!vibration){try{navigator.vibrate(0)}catch{}}try{localStorage.setItem(key,vibration?'1':'0')}catch{}syncVibration();return vibration}
 return {unlock,play,begin(){if(!active){active=true;lastHaptic=-Infinity;hapticPriority=0}},stopHaptics,toggleVibration,syncVibration,stats(){return {voices,shotVoices,calloutReady:calloutBuffers.size,calloutPlaying:calloutPlaying.size,calloutCount,skillEffects:[...calloutMeta.values()],skillStarts,shotStarts,ordinaryMix,skillTypes:[...new Set(skillLive.values())],contextState:a?.state??'uninitialized'}},syncVolume(){if(bus){const p=bus.gain,t=a.currentTime;setMixGain(p,t,muted?0:.72*audioPrefs.values.master*audioPrefs.values.sfx,.035)}},toggle(){muted=!muted;audioPrefs.set('sfxOn',!muted);this.syncVolume();return muted}};
})();
for(const event of ['pointerdown','pointerup','touchend','keydown','click'])document.addEventListener(event,()=>battleAudio.unlock(),{capture:true,passive:true});
document.getElementById('sound').onclick=()=>{battleAudio.unlock();battleAudio.toggle();syncAudioControls()};
const vibrationButton=document.getElementById('vibration');if(vibrationButton){vibrationButton.onclick=()=>battleAudio.toggleVibration();battleAudio.syncVibration()}
// Original layered score: continuous battle clock, bounded voices and short fades.
const battleMusic=(()=>{
 let a=null,bus=null,enabled=audioPrefs.values.musicOn,next=0,step=0,scene='',run=null,tension=0,lastTick=0,target=0,nextScan=0,duckUntil=0,ducked=false,skillDucked=false;
 const musicLevel=.55,duckLevel=.17;
 const live=new Set(),patterns={menu:[0,4,7,11,7,4,2,7],battle:[0,0,7,3,5,0,10,7],boss:[0,0,1,7,0,6,3,1]};
 function fade(value){if(!bus)return;const t=a.currentTime,p=bus.gain;setMixGain(p,t,value*(skillDucked?.32:1)*audioPrefs.values.master*audioPrefs.values.music,.12)}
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
 return {unlock,tick,setSkillDuck(on){if(skillDucked===on)return;skillDucked=on;this.syncVolume()},duck(){if(a&&enabled&&scene==='boss'){duckUntil=a.currentTime+.72;ducked=true;fade(duckLevel)}},syncVolume(){fade(!enabled||scene==='silent'||!scene?0:ducked?duckLevel:musicLevel)},toggle(){enabled=!enabled;audioPrefs.set('musicOn',enabled);clear();scene='';fade(0);return enabled}};
})();
for(const event of ['pointerdown','pointerup','touchend','keydown','click'])document.addEventListener(event,()=>battleMusic.unlock(),{capture:true,passive:true});document.getElementById('music').onclick=()=>{battleMusic.unlock();battleMusic.toggle();syncAudioControls()};
const mixControls=[['master','Master'],['music','Music'],['sfx','Sfx']];
function syncAudioControls(){for(const [k,name] of mixControls)for(const loc of ['Lobby','Pause']){const id='audio'+name+loc,e=document.getElementById(id),out=document.getElementById(id+'Value'),v=Math.round(audioPrefs.values[k]*100);if(e)e.value=String(v);if(out)out.textContent=v+'%'}for(const [id,k,label] of [['music','musicOn','音乐'],['sound','sfxOn','音效']]){const e=document.getElementById(id);if(e){e.textContent=label+(audioPrefs.values[k]?'开':'关');e.setAttribute?.('aria-pressed',String(audioPrefs.values[k]))}}}
for(const [k,name] of mixControls)for(const loc of ['Lobby','Pause']){const e=document.getElementById('audio'+name+loc);if(e)e.oninput=()=>{audioPrefs.set(k,Number(e.value)/100);battleAudio.syncVolume();battleMusic.syncVolume();syncAudioControls()}}
syncAudioControls();
