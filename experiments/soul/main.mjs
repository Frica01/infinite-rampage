import {createRound,moveLane,castThunder,step} from './rules.mjs';
import {createView} from './art.mjs';
import {battleAudio,battleMusic} from 'virtual:soul-audio';
const $=id=>document.getElementById(id),canvas=$('world');
let view;try{view=createView(canvas)}catch(e){$('error').hidden=false;$('error').textContent='三维战场无法初始化：'+String(e);$('start').disabled=true;throw e}
let s=null,phase='menu',last=null,acc=0,ambient=0,gesture=null,round=0,stats=null,feedback='',feedbackUntil=0,frameCount=0,eventsSeen=0,startedAt=0,raf=[],renderCpu=[],lastMeasured=null,playMs=0;
const bootAt=performance.now();
function panel(title,subtitle,button,explain){$('heading').textContent=title;$('subtitle').textContent=subtitle;$('start').textContent=button;$('explain').textContent=explain;$('panel').hidden=false}
function notice(txt,dur=1.5){feedback=txt;feedbackUntil=(s?.t??0)+dur}
function begin(){
 if(phase==='pause'){phase='play';$('panel').hidden=true;last=null;lastMeasured=null;acc=0;battleAudio.begin();return}
 s=createRound(12777+round++);view.reset();raf=[];renderCpu=[];lastMeasured=null;frameCount=0;eventsSeen=0;playMs=0;startedAt=performance.now();last=null;acc=0;phase='play';feedback='';feedbackUntil=0;gesture=null;battleAudio.begin();battleAudio.unlock();battleMusic.unlock();$('panel').hidden=true;$('hud').hidden=false;$('battle').hidden=false;notice('第一阵 · 镇魂',1.8);hud()
}
function pause(){if(phase!=='play')return;phase='pause';last=null;lastMeasured=null;gesture=null;battleAudio.stopHaptics();battleMusic.tick('pause',s);panel('阵中暂歇','战斗已暂停','继续降妖','时间与战斗状态保持不变。')}
function finish(){phase='end';lastMeasured=null;gesture=null;battleAudio.stopHaptics();battleMusic.tick('end',s);$('battle').hidden=true;$('cue').hidden=true;panel(s.result==='win'?'镇魂成功':'镇魂阵失守',s.result==='win'?'尸王已灭，百鬼退散。':'重新读阵，找准神雷的释放时机。','再战一局','斩妖 '+s.kills+' · 神雷 '+s.casts+' 次 · 防线 '+s.defense+'/'+s.maxDefense+' · '+s.t.toFixed(1)+'秒')}
$('start').addEventListener('click',begin);$('pause').addEventListener('click',pause);
function move(target){if(phase==='play'){moveLane(s,target);consume();hud()}}
function cast(){if(phase==='play'&&castThunder(s)){consume();hud()}}
$('thunder').addEventListener('click',cast);
function consume(){for(const e of s.events){eventsSeen++;view.event(e);
 if(e.type==='shot')battleAudio.play('magic',e.lane-s.x,e.z);
 else if(e.type==='blink'){battleAudio.play('playerBlink');notice('闪身步',.45)}
 else if(e.type==='cast'){battleAudio.play('airstrike');notice('天降神雷',2.18)}
 else if(e.type==='impact'){notice('雷破百鬼 · '+e.count+' 只命中',1.2)}
 else if(e.type==='hit'&&!e.thunder)battleAudio.play('hitMagic',e.lane-s.x,e.z);
 else if(e.type==='breach'){battleAudio.play('danger');notice('镇魂阵受损',1)}
 else if(e.type==='spawn'&&e.kind===2){notice('尸王临阵 · 留意神雷',2.5);battleAudio.play('bossIntro')}
 }s.events.length=0}
function hud(){if(!s)return;$('time').textContent=Math.ceil(60-s.t);$('hp').textContent=s.defense+'/'+s.maxDefense;$('health').style.width=s.defense/s.maxDefense*100+'%';$('kills').textContent=s.kills;$('charge').textContent=s.energy+'%';const ready=s.energy>=100&&s.t-s.castAt>=2.18;$('thunder').disabled=!ready;$('thunder').classList.toggle('ready',ready);$('blink').textContent=s.t>=s.blinkAt?'闪身步 · 就绪':'闪身步 · '+Math.ceil(s.blinkAt-s.t)+'秒';
 let cue=s.t<feedbackUntil?feedback:'';if(!cue&&s.enemies.some(e=>e.kind===2))cue='尸王 · '+Math.max(0,Math.ceil(s.enemies.find(e=>e.kind===2).hp))+' / 42';
 if(!cue&&s.enemies.some(e=>e.z<.18))cue='危险 · 怪物逼近镇魂阵';if(!cue&&ready&&s.enemies.length>=5)cue='百鬼合围 · 神雷就绪';if(!cue&&s.t>=30&&s.t<32)cue='第三阵 · 百鬼合围';
 $('cue').textContent=cue;$('cue').hidden=phase!=='play'||!cue;
}
canvas.addEventListener('pointerdown',e=>{if(phase!=='play'||e.isPrimary===false||gesture||e.button!==0)return;gesture={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};try{canvas.setPointerCapture(e.pointerId)}catch{}});
canvas.addEventListener('pointermove',e=>{if(!gesture||gesture.id!==e.pointerId||gesture.moved||phase!=='play')return;const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;if(Math.abs(dx)>22&&Math.abs(dx)>Math.abs(dy)*1.2){gesture.moved=true;move(s.lane+Math.sign(dx))}});
canvas.addEventListener('pointerup',e=>{if(!gesture||gesture.id!==e.pointerId)return;const g=gesture;gesture=null;try{canvas.releasePointerCapture(e.pointerId)}catch{}if(phase!=='play'||g.moved)return;const dx=e.clientX-g.x,dy=e.clientY-g.y;if(Math.abs(dx)>22&&Math.abs(dx)>Math.abs(dy)*1.2)move(s.lane+Math.sign(dx));else if(Math.hypot(dx,dy)<22)move(view.laneAt(e.clientX))});
for(const type of ['pointercancel','lostpointercapture'])canvas.addEventListener(type,()=>gesture=null);
addEventListener('keydown',e=>{if(e.repeat||['INPUT','BUTTON','SELECT'].includes(e.target?.tagName))return;if(e.key==='Escape'){if(phase==='play')pause();else if(phase==='pause')begin();return}if(phase!=='play')return;const k=e.key.toLowerCase();if(['arrowleft','a','arrowright','d','q','e',' '].includes(k)){e.preventDefault();if(k===' ')cast();else move(s.lane+(['arrowleft','a'].includes(k)?-1:['arrowright','d'].includes(k)?1:k==='q'?-2:2))}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&phase==='play')pause()});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();pause();$('error').hidden=false;$('error').textContent='图形上下文已中断，请刷新重试。';$('start').disabled=true});
function frame(now){
 const raw=last===null?0:Math.max(0,(now-last)/1000);last=now;
 if(!document.hidden){ambient+=Math.min(.1,raw);
  if(phase==='play'){playMs+=raw*1000;acc+=Math.min(.25,raw);while(acc>=1/60&&!s.result){step(s,1/60);acc-=1/60;consume()}hud();if(s.result)finish()}
  const started=performance.now();stats=view.render(s,ambient);const cost=performance.now()-started;frameCount++;
  if(phase==='play'){if(lastMeasured!==null){raf.push(now-lastMeasured);renderCpu.push(cost)}lastMeasured=now}else lastMeasured=null;
  const musicState=s?{...s,hp:s.defense,maxHp:s.maxDefense,wave:1+Math.floor(s.t/15),enemies:s.enemies.map(e=>({...e,fixed:e.kind===2}))}:null;
  // Preserve a stable object identity for the existing score scheduler.
  if(s){s.hp=s.defense;s.maxHp=s.maxDefense;s.wave=1+Math.floor(s.t/15);for(const e of s.enemies)e.fixed=e.kind===2}
  battleMusic.tick(phase,s);
 }
 requestAnimationFrame(frame)
}
window.__soul=Object.freeze({read:()=>({phase,round,ready:!!stats,bootMs:performance.now()-bootAt,elapsed:s?.t??0,lane:s?.lane??0,x:s?.x??0,energy:s?.energy??0,castAt:s?.castAt??-100,blinkAt:s?.blinkAt??0,defense:s?.defense??10,kills:s?.kills??0,casts:s?.casts??0,breaches:s?.breaches??0,bossDead:!!s?.bossDead,result:s?.result??null,enemies:s?.enemies.map(e=>({id:e.id,lane:e.lane,z:e.z,kind:e.kind,hp:e.hp,max:e.max}))??[],maxLive:s?.maxLive??0,shots:s?.shots??0,eventsSeen,frameCount,stats,resources:view.stats(),audio:battleAudio.stats(),laneScreens:[-1,0,1,2].map(l=>({lane:l,...view.laneScreen(l)})),playMs}),samples:()=>({raf:raf.slice(),cpu:renderCpu.slice()})});
requestAnimationFrame(frame);
