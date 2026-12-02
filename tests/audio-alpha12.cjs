const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const oscillators=[],pans=[],gains=[];let audio;
const param=()=>({value:0,setValueAtTime(v){this.value=v;this.start=v},exponentialRampToValueAtTime(v){this.end=v},linearRampToValueAtTime(v){this.value=v}})
class Context{constructor(){audio=this;this.state='running';this.currentTime=0;this.destination={}}resume(){}createGain(){const g={gain:param(),connect(){},disconnect(){}};gains.push(g);return g}createStereoPanner(){const p={pan:param(),connect(){},disconnect(){}};pans.push(p);return p}createOscillator(){const o={frequency:param(),connect(){},disconnect(){},start(){},stop(){}};oscillators.push(o);return o}}
const el={};const c=vm.createContext({window:{AudioContext:Context},document:{addEventListener(){},getElementById(id){return el[id]??={}}}});vm.runInContext(fs.readFileSync('audio.js','utf8'),c);
const run=x=>vm.runInContext(x,c);run('battleAudio.unlock();battleAudio.play("enemyDrone",-1,.8);battleAudio.play("enemyDrone",1,.8)');assert.equal(oscillators.length,1);assert.equal(pans[0].pan.value,-.55);const far=gains.at(-1).gain.start;
audio.currentTime=1;run('battleAudio.play("enemyDrone",1,.045)');assert.equal(pans[1].pan.value,.55);assert(gains.at(-1).gain.start>far);
run('battleAudio.play("shot");battleAudio.play("bow");battleAudio.play("magic");battleAudio.play("dual");battleAudio.play("scatter");battleAudio.play("gatling");battleAudio.play("frost");battleAudio.play("laser");battleAudio.play("tank")');assert.equal(oscillators.length,9);
run('battleAudio.play("shieldBreak");battleAudio.play("intercept");battleAudio.play("hurt");battleAudio.play("kill")');assert.equal(oscillators.length,12);
for(const o of oscillators)o.onended();audio.currentTime=2;run('battleAudio.play("laser")');assert.equal(oscillators.length,13);run('battleAudio.toggle();battleAudio.play("boss")');assert.equal(oscillators.length,13);assert.equal(gains[0].gain.value,0);
console.log('PASS: spatial pan, distance gain, per-type rate limits, 7 shot/12 total voices, release, mute (mock audio context)');
