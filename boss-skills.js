// Themed casts share the existing lane-safety scheduler.
const themedSkills={keyboard:['键帽风暴','#66d9ef',.22],chicken:['鸡群冲锋','#ffd16b',.18],cat:['吞噬冲击','#ff9a45',.24],office:['加班诅咒','#bd91ff',.16],ball:['弹跳篮球','#ff794e',.23],ai:['激光扫射','#75f5c4',.25],sentinel:['星界断层','#d4a2ff',.22]};
function themedCast(e,c,state){const spec=themedSkills[e.theme];if(!spec||e.worldBoss)return c; c.name=spec[0];c.color=spec[1];c.power*=spec[2]/(e.variant===1?.18:.25);c.theme=e.theme;return c;}
function themedImpact(e,c,state,hit){switch(c.theme){case 'chicken':case 'ai':for(const l of c.lanes)enemy(false,c.theme==='ai'?3:1,l,Math.min(1.05,e.z+.17));break;case 'cat':{const prey=state.enemies.find(o=>!o.dead&&!o.boss&&!o.nest&&Math.abs(o.z-e.z)<.3);if(prey&&(e.themeFeeds||0)<4){prey.dead=true;e.themeFeeds=(e.themeFeeds||0)+1;const gain=e.max*.05;e.max+=gain;e.hp=Math.min(e.max,e.hp+gain)}break;}case 'office':if(hit)state.officeUntil=Math.max(state.officeUntil||0,state.t+5);break;case 'keyboard':case 'ball':case 'ai':break;}}
// Duel presentation is a sidecar of the existing phase/part transitions.
const bossDuelPhases=['','序幕','援军召唤','狂暴领域','终极攻势'];
const bossDuelThemes=Object.freeze({
 keyboard:[4,'#66d9ef',.10],chicken:[5,'#ffd16b',-.12],cat:[3,'#ff9a45',.08],
 office:[4,'#bd91ff',.23],ball:[6,'#ff794e',-.18],ai:[8,'#75f5c4',.12],
 sentinel:[6,'#d4a2ff',.05],world:[8,'#ffcf83',-.08]
});
function bossDuelTheme(e){return bossDuelThemes[e.worldBoss?'world':e.theme]??bossDuelThemes.world}
const bossDuelRuns=new WeakMap();
function recordBossDuel(state,e,phase){
 if(!e.fixed||e.dead||phase<2||phase>4)return false;
 let map=bossDuelRuns.get(state);if(!map){map=new WeakMap();bossDuelRuns.set(state,map)}
 const prev=map.get(e);if(prev&&prev.phase>=phase)return false;
 map.set(e,{phase,at:state.t});return true;
}
function bossDuelPulse(state,e){
 const event=bossDuelRuns.get(state)?.get(e);if(!event)return 0;
 const age=state.t-event.at;return age>=0&&age<1.15?Math.sin(Math.PI*age/1.15):0;
}
function bossDuelStatus(e,t){
 if(e.z>.520001)return '入场';
 if(e.exposedUntil>t)return '虚弱 '+(e.exposedUntil-t).toFixed(1)+'s';
 return bossDuelPhases[e.combatPhase||1]||bossDuelPhases[1];
}
function drawBossDuel(ctx,P,state){
 let count=0;
 for(const e of state.enemies){
  if(e.dead||!e.fixed||e.z>.520001||count>=2)continue;
  const p=P(e.lane,e.z,.06);if(p.visible===false||!Number.isFinite(p.x+p.y+p.k))continue;
  count++;
  const [sides,color,rotation]=bossDuelTheme(e),tier=e.combatPhase||1,pulse=bossDuelPulse(state,e),exposed=e.exposedUntil>state.t;
  const radius=Math.max(12,Math.min(66,54*p.k))*(1+pulse*.32),theta=rotation+state.t*(tier===4?.9:.28);
  // Thin themed glyphs only: no lane fills, no flashing or additional light.
  ctx.save();ctx.strokeStyle=exposed?'#ffe2a0':color;ctx.lineWidth=tier===4?2.2:1.5;ctx.globalAlpha=Math.min(.9,.40+pulse*.45+(tier===4?.20:0));
  ctx.beginPath();for(let i=0;i<=sides;i++){const angle=theta+i*Math.PI*2/sides,x=p.x+Math.cos(angle)*radius,y=p.y+Math.sin(angle)*radius*.33;i?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.closePath();ctx.stroke();
  if(pulse>0){ctx.globalAlpha=pulse*.58;ctx.beginPath();ctx.ellipse(p.x,p.y,radius*(1.12+pulse*.32),radius*.4,0,0,Math.PI*2);ctx.stroke()}
  if(exposed){const r=radius*.58;ctx.globalAlpha=.85;ctx.beginPath();ctx.moveTo(p.x-r,p.y);ctx.lineTo(p.x,p.y-r*.36);ctx.lineTo(p.x+r,p.y);ctx.lineTo(p.x,p.y+r*.36);ctx.closePath();ctx.stroke()}
  ctx.restore();
 }
 return count;
}
/* Telegraphs are simulation-time events, owned by each living fixed boss. */
function bossLanes(){return typeof battleLanes!=='undefined'?battleLanes:[-1,0,1,2]}
function bossCastLanes(e,tier,x){
 const all=bossLanes(),last=all.at(-1),lane=Math.max(-1,Math.min(last,Math.round(x))),ice=e.variant===1;
 const pair=[lane,lane===last?lane-1:lane+1];
 let lanes=ice?all.filter(l=>l!==lane).sort((a,b)=>Math.abs(b-lane)-Math.abs(a-lane)).slice(0,2):[lane];
 if(tier>=3||e.worldBoss||e.theme==='keyboard'||e.theme==='ai')lanes=pair;
 if(e.theme==='ball')lanes=[all[0],last];
 if(['chicken','office','cat'].includes(e.theme))lanes=tier>=3?pair:[lane];
 // World boss final phase locks three lanes, leaving the nearest adjacent escape.
 if(e.worldBoss&&tier===4){const safe=lane===last?last-1:lane+1;lanes=all.filter(l=>l!==safe)}
 return {lane,ice,lanes};
}
// Independently telegraphed raid strikes. Reserve a reachable adjacent safe lane.
function raidCastProfile(e,tier,x){
 const all=bossLanes(),lane=Math.max(all[0],Math.min(all.at(-1),Math.round(x))),adj=lane===all.at(-1)?lane-1:lane+1;
 const pair=[lane,all.find(l=>l!==lane&&l!==adj)],triple=all.filter(l=>l!==adj),follow=!!e.raidFollow;
 if(tier===1)return {lanes:pair,name:'裂界震荡',color:'#ffae74',total:1.6,raidFollow:false};
 if(tier===2)return {lanes:lane===all[0]||lane===all.at(-1)?[all[0],all.at(-1)]:all.slice(1,-1),name:'双域封锁',color:'#ff9575',total:1.7,raidFollow:false};
 if(tier===3)return follow?{lanes:triple,name:'裂界追击',color:'#ef9bff',total:1.8,raidFollow:true}:{lanes:pair,name:'裂界连震 · 第一击',color:'#ffb17c',total:1.6,raidFollow:false};
 return follow?{lanes:pair,name:'终焉连击 · 第二击',color:'#ef9bff',total:1.7,raidFollow:true}:{lanes:triple,name:'终焉封锁 · 第一击',color:'#ff756b',total:1.9,raidFollow:false};
}
// Late campaign: two independently telegraphed attacks, never require flash to escape.
function campaignCastProfile(a,e,tier){
 if(a.mode!=='campaign'||a.campaignStage<4||!e.fixed||e.hiddenBoss)return null;
 const late=a.campaignStage>=6,combo=tier>=(late?2:3);
 const all=bossLanes(),lane=all.reduce((best,l)=>Math.abs(l-a.x)<Math.abs(best-a.x)?l:best,all[0]);
 const safe=lane===all.at(-1)?lane-1:lane+1;
 const opposite=all.filter(l=>l!==lane&&l!==safe).sort((x,y)=>Math.abs(y-lane)-Math.abs(x-lane))[0];
 const follow=combo&&!!e.campaignFollow;
 const lanes=follow&&late?all.filter(l=>l!==safe):[lane,opposite];
 return {lanes,total:follow?1.7:1.55,combo,follow,safe,power:late?1.23:1.12};
}
function updateBossSkills(state,dt){
 for(const e of state.enemies){if(!e.fixed||e.dead||e.z>.520001)continue;
  const ratio=e.hp/e.max, next=ratio<=.1?4:ratio<=.4?3:ratio<=.7?2:1;
  if(next>(e.combatPhase||1)){e.combatPhase=next;if(recordBossDuel(state,e,next))sound(next===2?'bossPhase':next===3?'bossRage':'bossFinal',e.lane,e.z);announce(['','', '首领 · 召唤援军','首领 · 狂暴领域','首领 · 终极攻势'][next]);if(next===2){for(const l of bossLanes().slice(0,3))enemy(false,0,l,Math.min(1.1,e.z+.22));}}
  const tier=e.combatPhase||1;
  if(e.cast){e.cast.left-=dt;if(e.cast.left<=0){const c=e.cast;const hit=c.lanes.some(l=>Math.abs(state.x-l)<.47);if(!c.campaignFollow)themedImpact(e,c,state,hit);if(hit){if(c.campaignCombo)e.exposedUntil=0;hurtArmy(state,state.maxHp*c.power*(1-state.armor)*(1+.08*(state.vulnerability||0)));burst(state.x,.05,c.color,15);sound('hurt')}else if(typeof bossWindow==='function'){const window=e.raid?3.5:c.campaignCombo&&!c.campaignFollow?.8:2.5;bossWindow(state,e,window);if(typeof heroCounter==='function')heroCounter(state);announce(c.campaignCombo&&!c.campaignFollow?'闪避成功 · 注意下一击':e.raid?'闪避成功 · 世界首领虚弱 3.5秒':'闪避成功 · 首领虚弱 2.5秒')}e.impact={...c,left:.3};e.cast=null;e.skillTimer=Math.min(e.stage===2?2.8:4.2,[4.2,3.5,2.8,2.1][tier-1]);if(e.raid){e.raidFollow=tier>=3&&!c.raidFollow;e.skillTimer=e.raidFollow?.45:e.skillTimer;}if(c.campaignCombo){e.campaignFollow=!c.campaignFollow;e.skillTimer=e.campaignFollow?.65:e.skillTimer;}}}
  else{e.skillTimer=(e.skillTimer??(e.siegeGuard?1.2:2.5))-dt;if(e.skillTimer<=0){const {lane,ice,lanes:baseLanes}=bossCastLanes(e,tier,state.x);let lanes=baseLanes;
 if(bossLanes().length===4&&!e.worldBoss&&tier>=2&&baseLanes.length===2&&Math.random()<.35){const options=bossLanes().filter(l=>l!==lane&&Math.abs(l-lane)===1);if(options.length)lanes=[lane,options[Math.floor(Math.random()*options.length)]]}
 const raid=e.raid&&bossLanes().length===4?raidCastProfile(e,tier,state.x):null;if(raid)lanes=raid.lanes;
 const trial=campaignCastProfile(state,e,tier);if(trial)lanes=trial.lanes;
 const occupied=new Set(state.enemies.filter(o=>o!==e&&o.fixed&&!o.dead&&o.cast).flatMap(o=>o.cast.lanes)); if(new Set([...occupied,...lanes]).size>=bossLanes().length){e.skillTimer=.25;continue;} e.cast=themedCast(e,{lane:ice?99:lane,lanes,left:lanes.length===3?1.8:ice?1.5:1.25,total:lanes.length===3?1.8:ice?1.5:1.25,color:ice?'#75dcff':'#ff704e',name:e.worldBoss?'世界震荡':tier===4?'终极冲击':ice?'冰晶封锁':'深渊烈焰',power:(e.worldBoss?.32:ice?.18:.25)*[1,1.1,1.2,1.35][tier-1]*Math.min(3,1+Math.floor(e.bossAge/15)*.25)},state);if(raid){Object.assign(e.cast,raid,{left:raid.total,power:e.cast.power*(raid.raidFollow?.6:1)});}if(trial){Object.assign(e.cast,{left:trial.total,total:trial.total,power:e.cast.power*trial.power*(trial.follow?.82:1),campaignCombo:trial.combo,campaignFollow:trial.follow,name:e.cast.name+(trial.combo?(trial.follow?' · 第二击':' · 第一击'):'')});}}}
  if(e.impact){e.impact.left-=dt;if(e.impact.left<=0)e.impact=null}
 }
}
// Only active casts define danger; impact residue and other enemies are independent.
function bossDangerMask(state){let mask=0;for(const e of state.enemies){if(e.dead||!e.fixed||!e.cast)continue;for(const l of e.cast.lanes)mask|=1<<(l+1)}return mask;}
function drawBossSkills(ctx,P,state,labelOnly=false){
 const mask=bossDangerMask(state);
 const visible=p=>p.visible!==false&&Number.isFinite(p.x)&&Number.isFinite(p.y);
 const text=(p,value,color,size=12)=>{if(!visible(p))return;ctx.font=`bold ${size}px system-ui`;ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#10202a';ctx.strokeText(value,p.x,p.y);ctx.fillStyle=color;ctx.fillText(value,p.x,p.y)};
 ctx.save();
 drawBossDuel(ctx,P,state);
 for(const e of state.enemies){if(e.dead||!e.fixed)continue;
  const c=e.cast||e.impact,guard=e.siegeGuard,entry=guard&&e.z>.520001,exposed=e.exposedUntil>state.t;
  const at=P(e.lane,e.z,1.25);
  if(visible(at)&&(entry||exposed||e.hiddenBoss||guard&&state.t-(guard.blockedAt??-100)<.18)){
   const color=entry?'#a8dfff':exposed?'#ffe2a0':e.hiddenBoss?'#d4a2ff':'#8fbfd8';
   const r=Math.max(12,Math.min(52,32*at.k));ctx.strokeStyle=color;ctx.lineWidth=2;ctx.globalAlpha=entry?.75:exposed?.85:.55;
   ctx.beginPath();ctx.arc(at.x,at.y,r,-Math.PI*.82,Math.PI*.82);ctx.stroke();ctx.globalAlpha=1;
   if(entry)text({x:at.x,y:at.y-r-3},'入场装甲',color,11);
  }
  if(!c)continue;
  const hit=!e.cast,progress=hit?Math.max(0,c.left/.3):Math.max(0,Math.min(1,1-c.left/c.total));
  for(const lane of c.lanes){
   const pts=[P(lane-.47,.035,0),P(lane+.47,.035,0),P(lane+.47,e.z,0),P(lane-.47,e.z,0)];
   if(!pts.every(visible))continue;
   if(!labelOnly){ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.fillStyle=c.color;ctx.globalAlpha=hit?.40*progress:.12+.24*progress;ctx.fill();ctx.globalAlpha=.85;ctx.strokeStyle=c.color;ctx.lineWidth=2;ctx.stroke();}
   // Screen-space warning chevron is shared by both renderers; no new world batches.
   const p=P(lane,.018,.025);if(!visible(p))continue;const r=Math.max(8,Math.min(16,12*p.k));ctx.globalAlpha=hit?progress:1;
   ctx.strokeStyle=c.color;ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(p.x-r,p.y-r);ctx.lineTo(p.x,p.y);ctx.lineTo(p.x+r,p.y-r);ctx.stroke();
   text({x:p.x,y:p.y+r+11},hit?'冲击':Math.max(0,c.left).toFixed(1)+'s',hit?c.color:'#fff3e8');ctx.globalAlpha=1;
  }
  if(!hit){const title=P(c.lanes[0],.105,.025);text(title,c.name,c.color,11);}
 }
 // Mark the lane safe from active boss casts only, never imply immunity to bullets/monsters.
 if(mask&&mask!==(1<<bossLanes().length)-1){for(const lane of bossLanes()){if(mask&(1<<(lane+1)))continue;const p=P(lane,.018,.025);if(!visible(p))continue;ctx.globalAlpha=.86;ctx.strokeStyle='#a1e8d2';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(p.x-7,p.y-5);ctx.lineTo(p.x,p.y-12);ctx.lineTo(p.x+7,p.y-5);ctx.stroke();text({x:p.x,y:p.y+18},'技能安全道','#b9efdf',10);}}
 // Short deterministic victory halo for defeated fixed bosses; no simulation or settlement delay.
 let victories=0;
 for(const e of state.defeated||[]){if(!e.fixed||victories>=2)continue;const age=state.t-e.deathTime;if(age<0||age>.65)continue;const p=P(e.lane,e.z,.1);if(!visible(p))continue;victories++;const [sides,color]=bossDuelTheme(e),q=age/.65,r=Math.max(8,(24+age*82)*p.k);ctx.globalAlpha=(1-q)*.85;ctx.strokeStyle=e.themeColor||color;ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(p.x,p.y,r,r*.34,0,0,Math.PI*2);ctx.stroke();ctx.beginPath();for(let i=0;i<sides;i++){const angle=i*Math.PI*2/sides,x=Math.cos(angle)*r,y=Math.sin(angle)*r*.34;ctx.moveTo(p.x+x*.65,p.y+y*.65);ctx.lineTo(p.x+x*1.2,p.y+y*1.2)}ctx.stroke();}
 ctx.restore();
}
