const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const sources=[],pans=[],gains=[],contexts=[],vibrations=[],store={};let now=0;
const param=()=>({value:0,setValueAtTime(v,t){this.value=v;this.start=v;this.at=t},exponentialRampToValueAtTime(v){this.end=v},linearRampToValueAtTime(v){this.peak=v;this.value=v},cancelScheduledValues(){}});
class Context{constructor(){contexts.push(this);this.currentTime=0;this.state='running';this.destination={}}resume(){}createGain(){const g={gain:param(),connect(){},disconnect(){}};gains.push(g);return g}createStereoPanner(){const p={pan:param(),connect(){},disconnect(){}};pans.push(p);return p}createOscillator(){const o={frequency:param(),connect(){},disconnect(){this.done=true},start(t){this.startAt=t},stop(t){this.endAt=t}};sources.push(o);return o}}
const el={};const c=vm.createContext({atob:globalThis.atob,window:{AudioContext:Context},document:{addEventListener(){},getElementById(id){return el[id]??={}}},navigator:{vibrate(p){vibrations.push(p);return true}},performance:{now:()=>now},localStorage:{getItem:k=>store[k],setItem:(k,v)=>store[k]=v}});
vm.runInContext(fs.readFileSync('audio.js','utf8'),c);
const run=x=>vm.runInContext(x,c);run('battleAudio.unlock()');const a=contexts[0];
function advance(t){a.currentTime=t;now=t*1000;for(const o of sources)if(!o.done&&o.endAt<=t)o.onended()}
run('battleAudio.play("enemyDrone",-1,.8);battleAudio.play("enemyDrone",1,.8)');assert.equal(sources.length,1);assert.equal(pans[0].pan.value,-.55);const far=gains.at(-1).gain.peak;
advance(1);run('battleAudio.play("enemyDrone",1,.045)');assert.equal(pans.at(-1).pan.value,.55);assert(gains.at(-1).gain.peak>far);
const names=['shot','bow','magic','dual','scatter','gatling','frost','thunder','laser','tank','charged'],signatures=new Set();
for(const [i,name] of names.entries()){advance(3+i);const start=sources.length;assert(run('battleAudio.play('+JSON.stringify(name)+')'));assert(sources.length-start>=2);signatures.add(JSON.stringify(sources.slice(start).map(o=>[o.type,o.frequency.start,o.frequency.end,o.endAt-o.startAt])))}
assert.equal(signatures.size,names.length);
advance(20);for(let i=0;i<100;i++)for(const n of names)run('battleAudio.play('+JSON.stringify(n)+')');
assert(run('battleAudio.stats().shotVoices<=10&&battleAudio.stats().voices<=14'));
for(let i=0;i<100;i++)run('battleAudio.play("kill");battleAudio.play("enemyDrone");battleAudio.play("enemyMage")');
assert(run('battleAudio.stats().voices<=18'));assert(run('battleAudio.play("bossIntro")'));assert(run('battleAudio.play("fusion0")'));assert(run('battleAudio.stats().voices<=24'));
advance(22);assert(run('battleAudio.stats().voices===0&&battleAudio.stats().shotVoices===0'));
const motifs=new Set();for(let i=0;i<6;i++){advance(30+i);const start=sources.length;run('battleAudio.play("awaken'+i+'");battleAudio.play("evolve'+i+'")');motifs.add(sources[start].frequency.start)}assert.equal(motifs.size,6);
for(const [i,n] of [10,25,50,100,200,500,1000].entries()){advance(40+i);const start=sources.length;assert(run('battleAudio.play("combo'+n+'")'));assert.equal(sources[start].frequency.start,350+i*65)}
advance(50);run('battleAudio.begin();battleAudio.play("tank")');assert.equal(vibrations.length,0);
run('battleAudio.toggleVibration();battleAudio.toggle();battleAudio.play("tank");battleAudio.play("tank");battleAudio.play("bossIntro")');assert.equal(store['rampage-haptics-v1'],'1');assert.equal(vibrations.length,2);assert.equal(gains[0].gain.value,0);run('battleAudio.stopHaptics();battleAudio.play("tank")');assert.equal(vibrations.at(-1),0);assert.equal(vibrations.length,3);run('battleAudio.toggleVibration()');assert.equal(store['rampage-haptics-v1'],'0');
console.log('PASS: layered weapon sounds, pan/distance, bounded priority reserve, cleanup, route/combo motifs, opt-in haptics and mute (mock audio)');

run('audioPrefs.set("master",.5);audioPrefs.set("sfx",.4);battleAudio.toggle();battleAudio.syncVolume();syncAudioControls()');assert(Math.abs(gains[0].gain.value-.144)<1e-8);assert.equal(el.audioMasterLobby.value,'50');assert.equal(el.audioMasterPause.value,'50');assert.equal(JSON.parse(store['rampage-audio-v1']).sfx,.4);el.audioSfxPause.value='0';el.audioSfxPause.oninput();assert.equal(gains[0].gain.value,0);assert.equal(el.audioSfxLobby.value,'0');assert(!run('battleAudio.play("bossIntro")'));console.log('PASS: persistent master/effects mix, linked controls and zero-volume silence');

run('audioPrefs.set("master",0);battleAudio.syncVolume()');assert.equal(gains[0].gain.value,0);run('audioPrefs.set("sfx",1);battleAudio.syncVolume()');assert.equal(gains[0].gain.value,0);run('audioPrefs.set("master",1);battleAudio.syncVolume()');assert.equal(gains[0].gain.value,.72);console.log('PASS: master zero overrides channel changes and unmute restores gain');

advance(60);const cueStart=sources.length;assert(run('battleAudio.play("blinkReady")'));assert.equal(sources.length-cueStart,2);assert(!run('battleAudio.play("blinkReady")'));advance(61);run('audioPrefs.set("sfx",0);battleAudio.syncVolume()');assert(!run('battleAudio.play("blinkReady")'));run('audioPrefs.set("sfx",1);battleAudio.syncVolume()');console.log('PASS: short blink ready cue obeys voice budget, rate limit and sound volume');

advance(63);const strikeStart=sources.length;assert(run('battleAudio.play("airstrike")'));assert.equal(sources.length-strikeStart,8);assert(sources.slice(strikeStart).some(o=>o.startAt>=64.31));assert(sources.slice(strikeStart).every(o=>o.endAt<=65.30));assert(!run('battleAudio.play("airstrike")'));assert(run('battleAudio.stats().voices<=24'));advance(65.35);assert(run('battleAudio.stats().voices===0'));run('audioPrefs.set("sfx",0);battleAudio.syncVolume()');assert(!run('battleAudio.play("airstrike")'));console.log('PASS: dedicated staggered airstrike sound, bounded voices, cleanup and mute');

run('audioPrefs.set("sfx",1);battleAudio.syncVolume()');advance(67);const baseShot=sources.length;assert(run('battleAudio.play("shot",0,.045,0,0)'));const basePitch=sources[baseShot].frequency.start;advance(68);const mythicShot=sources.length;assert(run('battleAudio.play("shot",0,.045,4,9)'));assert(sources[mythicShot].frequency.start<basePitch&&sources.length-mythicShot===2);assert(!run('battleAudio.play("shot",0,.045,2,3)'));assert(run('battleAudio.stats().shotVoices<=10'));advance(70);assert(run('battleAudio.stats().voices===0'));console.log('PASS: quality and rank change shot timbre with same voice and rate limits');

// Saturated ordinary audio must leave both skills available, even without decoded buffers.
advance(80);run('battleAudio.begin()');for(const type of ['shot','bow','magic','dual','scatter','gatling','frost','thunder','laser','tank','charged','kill','killHeavy','killMetal','killStone','bossIntro','fusion0','fusion1','fusion2'])run('battleAudio.play('+JSON.stringify(type)+')');
assert.equal(run('battleAudio.stats().voices'),22);
assert(run('battleAudio.play("playerBlink")'));assert(run('battleAudio.play("airstrike")'));
assert(run('battleAudio.stats().voices===24&&battleAudio.stats().skillTypes.length===2&&battleAudio.stats().ordinaryMix===.26'));
advance(83);assert(run('battleAudio.stats().voices===0&&battleAudio.stats().ordinaryMix===1'));
console.log('PASS: saturated real fallback graph reserves both skills and restores ordinary mix');

// SOUND REVOLUTION: actual generator bytes, not browser mock or physical speaker certification.
for(const [type,fn] of [['playerBlink','martialFoleyWave'],['playerBlink','martialSkillWave'],['airstrike','martialFoleyWave'],['airstrike','martialSkillWave']]){
 const b=run(fn+'('+JSON.stringify(type)+')'),v=new DataView(b),rate=v.getUint32(24,true),samples=Array.from({length:(b.byteLength-44)/2},(_,i)=>v.getInt16(44+i*2,true)/32768);
 const tag=at=>String.fromCharCode(...new Uint8Array(b,at,4));assert.equal(tag(0),'RIFF');assert.equal(tag(8),'WAVE');assert.equal(tag(12),'fmt ');assert.equal(tag(36),'data');assert.equal(v.getUint32(4,true),b.byteLength-8);assert.equal(v.getUint32(40,true),b.byteLength-44);assert.equal(v.getUint16(20,true),1);
 assert.equal(rate,24000);assert.equal(v.getUint16(22,true),1);assert.equal(v.getUint16(34,true),16);assert.equal(samples.length/rate,type==='playerBlink'?(fn==='martialSkillWave'?.66:.42):2.18);
 assert(samples.every(Number.isFinite));const peak=samples.reduce((m,x)=>Math.max(m,Math.abs(x)),0);assert(peak>.8&&peak<.86);
 // 4x windowed-sinc interpolation is a conservative local intersample-peak proxy; browser decode gate remains unchanged.
 let interpolated=peak;for(const frac of [.25,.5,.75]){const taps=Array.from({length:16},(_,k)=>{const d=k-7-frac;return Math.sin(Math.PI*d)/(Math.PI*d)*(.5+.5*Math.cos(Math.PI*d/8))});const sum=taps.reduce((a,b)=>a+b,0);for(let i=0;i<samples.length;i++){let y=0;for(let k=0;k<16;k++)y+=(samples[i+k-7]||0)*taps[k]/sum;interpolated=Math.max(interpolated,Math.abs(y))}}assert(interpolated<.97,'intersample overshoot '+type+' '+interpolated);
 const w=2*Math.PI*500/rate,c=Math.cos(w),alpha=Math.sin(w)/Math.sqrt(2),b0=(1+c)/2/(1+alpha),b1=-(1+c)/(1+alpha),a1=-2*c/(1+alpha),a2=(1-alpha)/(1+alpha);let x1=0,x2=0,y1=0,y2=0;
 const mid=samples.map(x=>{const y=b0*x+b1*x1+b0*x2-a1*y1-a2*y2;x2=x1;x1=x;y2=y1;y1=y;return y});
 const rms=(start,end)=>{const a=mid.slice(Math.round(start*rate),Math.round(end*rate));return Math.sqrt(a.reduce((s,x)=>s+x*x,0)/a.length)};
 const blink=type==='playerBlink',voice=type==='airstrike'&&fn==='martialSkillWave',blinkVoice=blink&&fn==='martialSkillWave';assert(rms(0,.1)>(blinkVoice?.20:voice?.05:blink?.24:.21),'weak initial cue '+type);assert(rms(blink?.1:.62,blink?.23:.92)>(blinkVoice?.18:blink?.26:.22),'weak impact '+type);assert(rms(blink?.23:1,blink?.39:1.6)>(blinkVoice?.15:voice?.11:blink?.08:.09),'weak arrival/aftershock '+type);
 if(blinkVoice){assert.equal(require('node:crypto').createHash('sha256').update(Buffer.from(b)).digest('hex'),'1b28c624c876c03775357ac630bf03a06cd030dcff89100a0d8880b9c865fb66');assert(rms(.02,.60)>.18,'weak sustained blink voice mix');assert(rms(.39,.60)>.18,'truncated blink voice tail');}
 if(voice){assert.equal(require('node:crypto').createHash('sha256').update(Buffer.from(b)).digest('hex'),'90661dc711467ed457a2506ae45da8013b340cf28ab8ac08a8a3a0e4aeaa8259');assert(rms(.2,1.8)>.14,'weak sustained voice mix');}
 assert.deepEqual(Array.from(new Uint8Array(b)),Array.from(new Uint8Array(run(fn+'('+JSON.stringify(type)+')'))),'deterministic original source');
}
console.log('PASS: original foley gates plus exact approved voice WAV SHA256, format, headroom, intersample, onset/impact/aftershock and sustained PCM (speaker proxy only)');
