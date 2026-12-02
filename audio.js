/* Original synthesized game effects. No external recordings. */
const battleAudio=(()=>{
 let a=null,muted=false,bus=null,voices=0,shotVoices=0;
 const last=Object.create(null);
 const specs={
  shot:[160,70,.075,.025,'triangle',.10],bow:[430,155,.095,.022,'triangle',.13],
  magic:[540,920,.16,.024,'sine',.12],dual:[240,95,.062,.020,'triangle',.085],
  scatter:[125,42,.15,.036,'sawtooth',.15],gatling:[105,62,.055,.017,'square',.085],
  frost:[950,380,.15,.025,'sine',.13],thunder:[660,95,.12,.025,'triangle',.12],
  laser:[1250,620,.12,.023,'triangle',.105],tank:[85,35,.28,.085,'sawtooth',.20],
  kill:[390,140,.13,.035,'triangle',.09],boss:[65,38,.75,.09,'sawtooth',.4],
  gate:[540,880,.18,.045,'sine',.1],hurt:[180,55,.22,.06,'triangle',.12],
  shieldBreak:[1250,180,.24,.055,'triangle',.14],
  enemyDrone:[760,310,.19,.032,'triangle',.12],enemyMage:[360,680,.28,.035,'sine',.16],
  enemyBoss:[110,45,.29,.055,'sawtooth',.22],intercept:[950,260,.10,.032,'triangle',.10]
 };
 const shots=new Set(['shot','bow','magic','dual','scatter','gatling','frost','thunder','laser','tank']);
 function unlock(){try{a??=new(window.AudioContext||window.webkitAudioContext)();if(!bus){bus=a.createGain();bus.gain.value=muted?0:.8;bus.connect(a.destination)}a.resume()}catch{}}
 function play(type,lane=0,depth=.045){
  if(!a||muted||a.state!=='running')return;
  const spec=specs[type]??[220,110,.1,.03,'sine',.1],t=a.currentTime,isShot=shots.has(type);
  if(t-(last[type]??-100)<spec[5]||voices>=12||(isShot&&shotVoices>=7))return;
  last[type]=t;const o=a.createOscillator(),g=a.createGain();
  const attenuation=1/(1+Math.max(0,(Number.isFinite(depth)?depth:.045)-.045)*2.6);
  o.type=spec[4];o.frequency.setValueAtTime(spec[0],t);o.frequency.exponentialRampToValueAtTime(spec[1],t+spec[2]);
  g.gain.setValueAtTime(spec[3]*attenuation,t);g.gain.exponentialRampToValueAtTime(.001,t+spec[2]);o.connect(g);
  const pan=a.createStereoPanner?.();if(pan){pan.pan.value=Math.max(-.85,Math.min(.85,(Number.isFinite(lane)?lane:0)*.55));g.connect(pan);pan.connect(bus)}else g.connect(bus);
  voices++;if(isShot)shotVoices++;
  o.onended=()=>{voices--;if(isShot)shotVoices--;o.disconnect();g.disconnect();pan?.disconnect()};
  o.start(t);o.stop(t+spec[2]);
 }
 return {unlock,play,toggle(){muted=!muted;if(bus)bus.gain.value=muted?0:.8;return muted}};
})();
document.addEventListener('pointerdown',()=>battleAudio.unlock(),{once:true});document.getElementById('sound').onclick=()=>{document.getElementById('sound').textContent=battleAudio.toggle()?'音效关':'音效开'};
// Original layered score: continuous battle clock, bounded voices and short fades.
const battleMusic=(()=>{
 let a=null,bus=null,enabled=true,next=0,step=0,scene='',run=null,tension=0,lastTick=0,target=0,nextScan=0;
 const live=new Set(),patterns={menu:[0,4,7,11,7,4,2,7],battle:[0,0,7,3,5,0,10,7],boss:[0,0,1,7,0,6,3,1]};
 function fade(value){if(!bus)return;const t=a.currentTime,p=bus.gain;p.cancelScheduledValues?.(t);p.setValueAtTime(p.value,t);p.linearRampToValueAtTime(value,t+.12)}
 function unlock(){try{a??=new(window.AudioContext||window.webkitAudioContext)();if(!bus){bus=a.createGain();bus.gain.value=0;bus.connect(a.destination)}a.resume()}catch{}}
 function clear(){if(!a)return;for(const v of live){try{const t=a.currentTime;v.g.gain.cancelScheduledValues?.(t);v.g.gain.setValueAtTime(v.g.gain.value,t);v.g.gain.linearRampToValueAtTime(.0001,t+.06);v.o.stop(t+.07)}catch{}}next=0;step=0}
 function note(freq,t,dur,volume,type){if(live.size>=16)return;const o=a.createOscillator(),g=a.createGain(),v={o,g};o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(volume,t+.014);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g);g.connect(bus);live.add(v);o.onended=()=>{live.delete(v);o.disconnect();g.disconnect()};o.start(t);o.stop(t+dur+.01)}
 function intensity(s){if(!s)return 0;const enemies=s.enemies||[];let near=0;for(const e of enemies)if(!e.dead&&e.z<.55)near++;return Math.min(1,near/12+(s.weatherActive?.12:0)+(s.hp/s.maxHp<.45?.28:0)+(s.defense<60?.20:0))}
 function tick(phase,s){if(!a||a.state!=='running')return;const t=a.currentTime;
  const mode=!enabled||phase==='pause'||phase==='end'?'silent':phase==='menu'?'menu':s?.enemies.some(e=>e.fixed&&!e.dead)?'boss':'battle';
  if(mode!==scene||run!==s&&mode!=='silent'){clear();scene=mode;run=s;tension=mode==='boss'?1:0;lastTick=t;nextScan=0;target=tension;fade(mode==='silent'?0:.22);if(mode!=='silent')next=t+.08}
  if(mode==='silent')return;
  // A delayed callback skips elapsed beats rather than bursting old notes.
  if(next<t-.15)next=t+.03;
  const dt=Math.max(0,Math.min(.25,t-lastTick));lastTick=t;if(t>=nextScan){target=mode==='boss'?1:mode==='battle'?intensity(s):0;nextScan=t+.15}tension+=(target-tension)*(1-Math.exp(-dt*2.6));
  const beat=mode==='menu'?.42:mode==='boss'?.22:.30,root=mode==='menu'?130.81:mode==='boss'?82.41:110;
  let budget=2;while(next<t+.10&&budget-->0){const n=patterns[mode][step%8],freq=root*2**(n/12);
   note(freq,next,beat*.82,.075,'triangle');if(step%2===0)note(root/2,next,beat*1.5,.09,'sine');
   if(mode==='menu'&&step%4===2)note(freq*2,next,beat*.45,.026,'sine');
   // Add percussion and high ostinato only as local danger grows.
   if(mode!=='menu'&&tension>.22&&(step%2===0||tension>.75))note(root/3,next,.085,.035+tension*.045,'triangle');
   if(mode!=='menu'&&tension>.55&&step%2===1)note(freq*2,next,beat*.35,.035*tension,'sine');
   step++;next+=beat;
  }
 }
 return {unlock,tick,toggle(){enabled=!enabled;clear();scene='';fade(0);return enabled}};
})();
document.addEventListener('pointerdown',()=>battleMusic.unlock(),{once:true});document.getElementById('music').onclick=()=>{battleMusic.unlock();document.getElementById('music').textContent=battleMusic.toggle()?'音乐开':'音乐关'};
