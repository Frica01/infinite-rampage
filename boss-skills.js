// Themed casts share the existing lane-safety scheduler.
const themedSkills={keyboard:['键帽风暴','#66d9ef',.22],chicken:['鸡群冲锋','#ffd16b',.18],cat:['吞噬冲击','#ff9a45',.24],office:['加班诅咒','#bd91ff',.16],ball:['弹跳篮球','#ff794e',.23],ai:['激光扫射','#75f5c4',.25],sentinel:['星界断层','#d4a2ff',.22]};
function themedCast(e,c,state){const spec=themedSkills[e.theme];if(!spec||e.worldBoss)return c; c.name=spec[0];c.color=spec[1];c.power*=spec[2]/(e.variant===1?.18:.25);c.theme=e.theme;return c;}
function themedImpact(e,c,state,hit){switch(c.theme){case 'chicken':case 'ai':for(const l of c.lanes)enemy(false,c.theme==='ai'?3:1,l,Math.min(1.05,e.z+.17));break;case 'cat':{const prey=state.enemies.find(o=>!o.dead&&!o.boss&&!o.nest&&Math.abs(o.z-e.z)<.3);if(prey&&(e.themeFeeds||0)<4){prey.dead=true;e.themeFeeds=(e.themeFeeds||0)+1;const gain=e.max*.05;e.max+=gain;e.hp=Math.min(e.max,e.hp+gain)}break;}case 'office':if(hit)state.officeUntil=Math.max(state.officeUntil||0,state.t+5);break;case 'keyboard':case 'ball':case 'ai':break;}}
/* Telegraphs are simulation-time events, owned by each living fixed boss. */
function updateBossSkills(state,dt){
 for(const e of state.enemies){if(!e.fixed||e.dead||e.z>.520001)continue;
  const ratio=e.hp/e.max, next=ratio<=.1?4:ratio<=.4?3:ratio<=.7?2:1;
  if(next>(e.combatPhase||1)){e.combatPhase=next;announce(['','', '首领 · 召唤援军','首领 · 狂暴领域','首领 · 终极攻势'][next]);if(next===2){for(let j=0;j<3;j++)enemy(false,0,j-1,Math.min(1.1,e.z+.22));}}
  const tier=e.combatPhase||1;
  if(e.cast){e.cast.left-=dt;if(e.cast.left<=0){const c=e.cast;const hit=c.lanes.some(l=>Math.abs(state.x-l)<.47);themedImpact(e,c,state,hit);if(hit){hurtArmy(state,state.maxHp*c.power*(1-state.armor)*(1+.08*(state.vulnerability||0)));burst(state.x,.05,c.color,15);sound('hurt')}else if(typeof bossWindow==='function'){bossWindow(state,e);if(typeof heroCounter==='function')heroCounter(state);announce('闪避成功 · 首领虚弱 2.5秒')}e.impact={...c,left:.3};e.cast=null;e.skillTimer=Math.min(e.stage===2?2.8:4.2,[4.2,3.5,2.8,2.1][tier-1]);}}
  else{e.skillTimer=(e.skillTimer??(e.siegeGuard?1.2:2.5))-dt;if(e.skillTimer<=0){let lane=Math.max(-1,Math.min(1,Math.round(state.x))),ice=e.variant===1,lanes=ice?[lane===-1?0:-1,lane===1?0:1]:[lane];if(ice&&lanes.includes(lane))lanes=[-1,0,1].filter(l=>l!==lane);if(tier>=3||e.worldBoss){lanes=[lane,lane===1?0:lane+1];}if(e.theme==='keyboard'||e.theme==='ai')lanes=[lane,lane===1?0:lane+1];if(e.theme==='ball')lanes=[-1,1];if(e.theme==='chicken'||e.theme==='office'||e.theme==='cat')lanes=tier>=3?[lane,lane===1?0:lane+1]:[lane];const occupied=new Set(state.enemies.filter(o=>o!==e&&o.fixed&&!o.dead&&o.cast).flatMap(o=>o.cast.lanes)); if(new Set([...occupied,...lanes]).size>=3){e.skillTimer=.25;continue;} e.cast=themedCast(e,{lane:ice?99:lane,lanes,left:ice?1.5:1.25,total:ice?1.5:1.25,color:ice?'#75dcff':'#ff704e',name:e.worldBoss?'世界震荡':tier===4?'终极冲击':ice?'冰晶封锁':'深渊烈焰',power:(e.worldBoss?.32:ice?.18:.25)*[1,1.1,1.2,1.35][tier-1]*Math.min(3,1+Math.floor(e.bossAge/15)*.25)},state);}}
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
 if(mask&&mask!==7){for(const lane of [-1,0,1]){if(mask&(1<<(lane+1)))continue;const p=P(lane,.018,.025);if(!visible(p))continue;ctx.globalAlpha=.86;ctx.strokeStyle='#a1e8d2';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(p.x-7,p.y-5);ctx.lineTo(p.x,p.y-12);ctx.lineTo(p.x+7,p.y-5);ctx.stroke();text({x:p.x,y:p.y+18},'技能安全道','#b9efdf',10);}}
 // Short deterministic victory halo for defeated fixed bosses; no simulation or settlement delay.
 for(const e of state.defeated||[]){if(!e.fixed)continue;const age=state.t-e.deathTime;if(age<0||age>.65)continue;const p=P(e.lane,e.z,.1);if(!visible(p))continue;ctx.globalAlpha=(1-age/.65)*.8;ctx.strokeStyle=e.themeColor||'#ffd269';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(p.x,p.y,Math.max(8,(18+age*82)*p.k),Math.max(3,(6+age*28)*p.k),0,0,Math.PI*2);ctx.stroke();}
 ctx.restore();
}
