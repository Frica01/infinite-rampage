// Presentation-only records: one bounded record per firing group, held weakly by run.
// A full projectile buffer must not produce an imaginary recoil or muzzle flash.
const visualShots = new WeakMap();
function recordVisualShot(state, unit, weapon){
 let groups=visualShots.get(state);if(!groups)visualShots.set(state,groups=[]);
 let shot=groups[unit];if(!shot)groups[unit]=shot={at:-Infinity,weapon:-1,serial:0};
 shot.serial=shot.weapon===weapon?shot.serial+1:1;shot.weapon=weapon;shot.at=state.t;shot.quality=state.quality||0;shot.level=state.weaponLevel||0;
}
function visualShot(state, unit, weapon){const shot=visualShots.get(state)?.[unit];return shot?.weapon===weapon?shot:null}
// Shared presentation profiles; immutable and independent of simulation.
const weaponVisualProfiles=Object.freeze([
 // width, length, core, intensity, recoil duration, flash duration, kick, muzzle strength, Canvas length
 [.085,1.10,'#fff4cf',1.12,.13,.075,.025,3.5,.048],
 [.065,1.42,'#ffe29a',1.08,.16,.055,.018,2.0,.075],
 [.19,.46,'#f0cbff',1.15,.22,.125,.025,3.0,.028],
 [.075,.78,'#fff2cd',1.16,.105,.065,.023,3.5,.038],
 [.13,.72,'#fff1d1',1.45,.19,.11,.045,5.0,.038],
 [.077,1.54,'#ffe4bd',1.26,.085,.065,.030,3.9,.072],
 [.18,.59,'#dcfaff',1.18,.22,.125,.025,3.4,.032],
 [.105,1.20,'#eae3ff',1.38,.22,.095,.025,4.3,.060],
 [.14,2.60,'#d9fff0',1.70,.19,.115,.045,5.0,.13],
 [.16,2.45,'#ffe3bc',1.70,.24,.12,.045,4.5,.13]
].map(p=>Object.freeze({width:p[0],length:p[1],core:p[2],intensity:p[3],duration:p[4],flash:p[5],kick:p[6],muzzle:p[7],canvasLength:p[8]})));
const weaponTierColors=['#fff4cf','#69baff','#c68aff','#ffd36a','#ff729d'];
function weaponPresentationTier(q,level){return {quality:Number.isInteger(q)?Math.max(0,Math.min(4,q)):0,rank:Math.min(3,Math.floor(Math.max(0,Number.isFinite(level)?level:0)/3))}}
const upgradedWeaponProfiles=weaponVisualProfiles.map((base,index)=>Array.from({length:5},(_,q)=>Array.from({length:4},(_,rank)=>{
 if(!q&&!rank)return base;
 // The shot core is quality-coded; outer trail stays element/weapon-coded.
 return Object.freeze({...base,width:base.width*(1+.14*q+.055*rank),length:base.length*(1+.12*q+.055*rank),canvasLength:base.canvasLength*(1+.12*q+.055*rank),core:q?weaponTierColors[q]:base.core,intensity:Math.min(2.15,base.intensity+.12*q+.045*rank),flash:Math.min(.19,base.flash+.012*q+.006*rank),muzzle:base.muzzle*(1+.18*q+.06*rank),quality:q,rank});
})));
function weaponVisualProfile(weapon,unit=0,q=0,level=0){
 const index=unit===4||unit===5?9:Number.isInteger(weapon)&&weapon>=0&&weapon<9?weapon:0;
 // Default profile identity is retained for existing callers. No per-projectile allocation.
 const quality=Number.isInteger(q)?Math.max(0,Math.min(4,q)):0,rank=Math.min(3,Math.floor(Math.max(0,Number.isFinite(level)?level:0)/3));
 return upgradedWeaponProfiles[index][quality][rank]
}
const heroMotionProfiles=[
 {lean:.082,roll:.145,rate:1.12,bob:.021,kick:.90}, // agile hacker
 {lean:.032,roll:.085,rate:1.00,bob:.011,kick:1.00}, // controlled agent
 {lean:.012,roll:.095,rate:.91,bob:.018,kick:.75}, // upright cultivator
 {lean:.095,roll:.065,rate:.84,bob:.008,kick:1.12}, // heavy mech
 {lean:.055,roll:.13,rate:1,bob:.014,kick:1} // support
];
function combatPose(role,weapon,shot,time,forward,lateral,traveling=false,vehicle=false,out={}){
 const profile=heroMotionProfiles[role]??heroMotionProfiles[4];
 const staff=!vehicle&&(weapon===2||weapon===6||weapon===7),heavy=vehicle||weapon===4||weapon===5||weapon===8;
 const visual=weaponVisualProfile(weapon,vehicle?4:0,shot?.quality,shot?.level),age=shot?time-shot.at:Infinity,duration=visual.duration;
 const pulse=(!traveling&&age>=0&&age<duration)?(1-age/duration)**2:0;
 const turn=Math.max(-1,Math.min(1,lateral/8)),moving=forward>.08||Math.abs(lateral)>.85||traveling;
 out.staff=staff;out.recoil=staff?0:pulse;out.cast=staff?pulse:0;out.left=weapon===3&&!!shot&&shot.serial%2===0;
 out.flash=(!traveling&&age>=0&&age<visual.flash)?1-age/visual.flash:0;
 out.kick=out.recoil*visual.kick*profile.kick;
 out.pitch=(vehicle?0:moving?profile.lean:0)-out.recoil*(vehicle?.10:heavy?.065:.038)*profile.kick-out.cast*.035;
 out.roll=turn*(vehicle?.035:profile.roll);out.rate=vehicle?1:profile.rate;
 out.bob=vehicle||!moving?0:profile.bob;out.turn=turn;
 const idle=!vehicle&&!moving&&!traveling?1:0,breath=Math.sin(time*[3.7,2.4,1.8,1.5,2.8][role]||time*2.8);
 out.idleLift=idle?breath*(role===2?.023:.009):0;out.idleRoll=idle?breath*(role===0?.026:role===1?.008:role===2?.014:.006):0;out.idleScale=1+idle*breath*(role===3?.006:.012);
 return out;
}

/* Screen-space holographic effects. No external assets or per-frame particle allocation. */
// Short labels preserve both magnitude and effect; color never carries meaning alone.
function gateLabel(name){
 const n=name.replace(/^稀有：/,'');
 const exact={'回复 35%':'回血 +35%','高级兵种损失':'失去高级兵','怪物狂暴 12秒':'怪物狂暴 / 12秒','武器进阶':'武器升级','永久诅咒：攻击 -8%':'攻击 −8% / 永久诅咒','永久诅咒：受伤 +8%':'受伤 +8% / 永久诅咒'};
 return exact[n]||n.replace(/-/g,'−');
}
function gateLines(name){return name.split(' / ').flatMap(part=>gateLabel(part).split(' / '))}

// 世界运动基准（单位/秒）：光幕、宝箱、路面使用同一速度，怪物另加自身行进速度。
const battleLanes=Object.freeze([-1,0,1,2]);
const laneCount=battleLanes.length,laneMax=battleLanes.at(-1),laneCenter=(laneMax-1)/2;
const laneClamp=x=>Math.max(-1,Math.min(laneMax,x));
const laneIndex=x=>Math.round(laneClamp(x))+1;
const laneNearest=x=>battleLanes[laneIndex(x)];
const laneRandom=()=>battleLanes[Math.floor(Math.random()*laneCount)];
const laneAtScreen=(x,w)=>battleLanes[Math.max(0,Math.min(laneCount-1,Math.floor(x/Math.max(1,w)*laneCount)))];
const laneName=x=>['左外','左内','右内','右外'][laneIndex(x)];
const roadSpeed=2.4;
function roadDistance(time){return time*roadSpeed}

// REBIRTH I is a query-only visual experiment. Unknown values retain the shipped view.
// Shared classic-script camera math is consumed by Three and Canvas; no save/RNG writes.
const rebirthAngle=typeof location==='object'&&typeof URLSearchParams==='function'?([55,65,75].includes(Number(new URLSearchParams(location.search).get('view')))?Number(new URLSearchParams(location.search).get('view')):0):0;
let rebirthFrameCache=null;
function rebirthCameraSpec(w,h){
 if(!rebirthAngle)return null;
 if(rebirthFrameCache?.w===w&&rebirthFrameCache.h===h)return rebirthFrameCache;
 const angle=rebirthAngle*Math.PI/180,sin=Math.sin(angle),cos=Math.cos(angle),fov=75,tan=Math.tan(fov*Math.PI/360);
 // Ground anchors: hero at 78%, actual ordinary spawn at 22% of viewport height.
 const hero=-.04*48,far=-1.18*48,L=hero-far,nearN=-.56*tan,farN=.56*tan;
 const distance=L*(sin-farN*cos)/(farN-nearN),up=nearN*distance;
 const y=distance*sin-up*cos,z=hero+distance*cos+up*sin;
 const edge=-1.10*tan,nearDepth=-(hero-(edge*distance-up)/(sin-edge*cos))/48;
 return rebirthFrameCache={w,h,angle:rebirthAngle,sin,cos,fov,tan,y,z,nearDepth:Math.min(-.11,nearDepth)};
}
function rebirthCanvasPoint(l,z,w,h,height=0){
 const f=rebirthCameraSpec(w,h),dz=f.z+z*48,dy=f.y-height;
 const depth=Math.max(.2,dy*f.sin+dz*f.cos),up=-dy*f.cos+dz*f.sin;
 const pixels=h/(2*f.tan*depth);
 return {x:w/2+(l-laneCenter)*2.15*pixels,y:h/2-up*pixels,k:pixels/24,visible:depth>.2};
}
function rebirthRoadNear(w,h){return rebirthCameraSpec(w,h)?.nearDepth??-.11}
// Intersect the pointer's row with the actual projected lane-boundary lines.
function rebirthLaneAtPoint(x,y,w,h,P){
 if(!rebirthAngle)return laneAtScreen(x,w);
 let i=0;
 for(const lane of battleLanes.slice(0,-1)){
  const a=P(lane+.5,.04,0),b=P(lane+.5,1.18,0);
  const t=Math.max(0,Math.min(1,(y-a.y)/(b.y-a.y)));
  if(x>=a.x+(b.x-a.x)*t)i++;
 }
 return battleLanes[i];
}

// Continuous projective road, including the foreground behind the hero.
function canvasRoadPoint(l,z,w,h,shake=0,height=0){
 if(typeof rebirthAngle!=='undefined'&&rebirthAngle)return rebirthCanvasPoint(l,z,w,h,height);
 const depth=Math.max(-.11,Math.min(1.65,z)),p=.35/(depth+.35),width=Math.min(w*.89,h*.85*(laneCount/3));
 return {x:w/2+(l-laneCenter)*width/laneCount*p,y:h*(.07+.78*p)+shake,k:1.2/(1+depth*4.5)+.13};
}
// Road-only extension. The existing entity/gate projection remains clamped at 1.65.
const visualRoadFar2d=4.5;
function canvasVisualRoadPoint(P,l,z,w,h){
 if(z<=1.65||typeof rebirthAngle!=='undefined'&&rebirthAngle)return P(l,z);
 const edge=P(l,1.65),center=P(laneCenter,1.65),p=.35/(Math.min(visualRoadFar2d,z)+.35),old=.35/2;
 return {x:center.x+(edge.x-center.x)*p/old,y:edge.y+h*.78*(p-old),k:1.2/(1+Math.min(visualRoadFar2d,z)*4.5)+.13};
}
function drawRoadMarkings2d(ctx,P,time,far=1.65){
 const travel=roadDistance(time)/48;
 ctx.save();
 const dashSpacing=3/48;
 ctx.strokeStyle='#aeae9fa0';
 for(let i=-1;i<=Math.ceil(far/dashSpacing);i++){
  const z=i*dashSpacing-travel%dashSpacing;if(z<-.11||z+.026>far)continue;
  ctx.globalAlpha=z<=1.45?1:Math.max(0,(far-z)/(far-1.45));
  for(const lane of battleLanes.slice(0,-1).map(l=>l+.5)){
   const near=P(lane,z),far=P(lane,z+.026);
   ctx.lineWidth=Math.max(1,2.4*near.k);
   ctx.beginPath();ctx.moveTo(far.x,far.y);ctx.lineTo(near.x,near.y);ctx.stroke();
  }
 }
 const postSpacing=14/48;
 for(let i=0;i<=Math.ceil(far/postSpacing);i++){
  const z=i*postSpacing-((6/48+travel)%postSpacing);
  if(z<0||z>far)continue;
  ctx.globalAlpha=z<=1.45?1:Math.max(0,(far-z)/(far-1.45));
  for(const side of [-1,1]){
   const p=P(laneCenter+side*(laneCount/2+.3),z),width=4.5*p.k,height=14*p.k;
   ctx.fillStyle='#59656b';ctx.fillRect(p.x-width/2,p.y-height,width,height);
   ctx.fillStyle='#a6a794';ctx.fillRect(p.x-width/2,p.y-height,width,Math.max(1,2.5*p.k));
  }
 }
 ctx.restore();
}

// Canvas fallback mirrors the four Three.js art directions, never consumes gameplay RNG.
const battlePalette2d = [
 {sky:'#82c9f4',horizon:'#a1d8e8',sun:'#fff1d3',far:'#83b4c5',near:'#4c819f',ground:'#6b969b',road:'#4b6574',curb:'#b4b8b2',window:'#ffd292'},
 {sky:'#9187e8',horizon:'#b1a4df',sun:'#ffe0fa',far:'#9185bd',near:'#6b59a4',ground:'#6b6291',road:'#4b486b',curb:'#aaa6be',window:'#df9fff'},
 {sky:'#eb9583',horizon:'#edb6a1',sun:'#ffe5b8',far:'#d49b88',near:'#c17d63',ground:'#aa7966',road:'#64505a',curb:'#c3ad97',window:'#ffb75b'},
 {sky:'#80cdd5',horizon:'#abe0cb',sun:'#fff4c7',far:'#8fbba8',near:'#4e9d85',ground:'#76aa90',road:'#3f6569',curb:'#b0c6bf',window:'#dcf9a5'},
];
function scenePolygon2d(ctx,points,color){ctx.fillStyle=color;ctx.beginPath();for(let i=0;i<points.length;i++){const p=points[i];if(i)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y)}ctx.closePath();ctx.fill()}
const maoshanTownPalette=Object.freeze({sky:'#253B4C',horizon:'#617C83',sun:'#E5D7B0',ground:'#536D67',far:'#627E80',near:'#3D5A60',window:'#D6BE82',curb:'#A4AE9D',road:'#52646A'});
function drawBattleBackdrop2d(ctx,w,h,world,index,time,maoshan=false){
 const p=maoshan?(globalThis.rampageTheme?.worldArt(index)??maoshanTownPalette):battlePalette2d[index]||battlePalette2d[0],twilight=(1-Math.cos(time*Math.PI/32))*.5;
 const sky=ctx.createLinearGradient(0,0,0,h*.55);
 sky.addColorStop(0,p.sky);sky.addColorStop(.79,p.horizon);sky.addColorStop(1,p.horizon);
 ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
 // A high-angle camera sees ground, not a horizon or a sun behind the road.
 if(typeof rebirthAngle!=='undefined'&&rebirthAngle){ctx.fillStyle=p.ground;ctx.fillRect(0,0,w,h);return}
 ctx.fillStyle=p.sun+'28';ctx.beginPath();ctx.arc(w*(index===3?.70:.29),h*(.14+twilight*.07),Math.min(w,h)*(index===3?.112:.066),0,Math.PI*2);ctx.fill();
 ctx.fillStyle=p.sun+'da';ctx.beginPath();ctx.arc(w*(index===3?.70:.29),h*(.14+twilight*.07),Math.min(w,h)*(index===3?.072:.031),0,Math.PI*2);ctx.fill();
 if(index===3){ctx.strokeStyle=p.sun+'a0';ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(w*.7,h*(.14+twilight*.07),Math.min(w,h)*.12,Math.min(w,h)*.021,-.28,0,Math.PI*2);ctx.stroke()}
 const ground=ctx.createLinearGradient(0,h*.24,0,h);ground.addColorStop(0,p.horizon);ground.addColorStop(.37,p.far);ground.addColorStop(1,p.ground);ctx.fillStyle=ground;ctx.fillRect(0,h*.30,w,h*.70);
 // Two distant silhouette layers; leave the road vanishing point unobstructed.
 for(let layer=0;layer<2;layer++){
  const base=h*(.29+layer*.08),amp=h*(.10+layer*.045);ctx.fillStyle=layer?p.near:p.far;
  ctx.beginPath();ctx.moveTo(0,base);
  for(let i=0;i<=24;i++){
   const x=w*i/24,edge=Math.min(1,Math.abs(i-12)/5),seed=Math.abs(Math.sin(i*1.81+layer*3.2)*Math.cos(i*.61+layer));
   const peak=(maoshan?(.32+.68*Math.abs(Math.sin(i*.48+layer*1.1)))*Math.abs(Math.cos(i*.27+layer*.7)):index<2?seed:index===2?Math.abs(Math.sin(i*.86+layer)*Math.cos(i*.37)):Math.pow(Math.abs(Math.sin(i*.73+layer)),3))*edge;
   const y=base-amp*peak;
   if(!maoshan&&index<2&&i>0)ctx.lineTo(x-w/24,y);ctx.lineTo(x,y);
  }
  ctx.lineTo(w,base);ctx.lineTo(0,base);ctx.closePath();ctx.fill();
 }
 ctx.fillStyle=`rgba(29,30,49,${twilight*.13})`;ctx.fillRect(0,0,w,h);
}
function drawBattleRoad2d(ctx,P,w,h,index,time,maoshan=false){
 const p=maoshan?(globalThis.rampageTheme?.worldArt(index)??maoshanTownPalette):battlePalette2d[index]||battlePalette2d[0],travel=roadDistance(time)/48,width=Math.min(w*.89,h*.85);
 // Roadside silhouettes sorted far to near; deterministic repeated layout.
 const shift=(travel%1)*12,first=Math.floor(shift);
 for(let n=11;n>=0;n--){
  const z=1-(11-n+shift-first)/12, i=(11-n-first+24)%12;
  for(const side of [-1,1]){
   const a=P(laneCenter+side*(laneCount/2+.65+(i%3)*.38),z),bw=(36+(i%3)*12)*a.k,bh=(53+(i*29)%105)*a.k;
   if(maoshan&&index===1){for(let j=0;j<3;j++){const x=a.x+(j-1)*bw*.26,y=a.y-bh*(.74+j*.11);ctx.fillStyle=p.wall;ctx.fillRect(x-bw*.055,y,bw*.11,a.y-y);ctx.fillStyle=p.near;for(let q=1;q<4;q++)ctx.fillRect(x-bw*.065,y+(a.y-y)*q/4,bw*.13,2*a.k);scenePolygon2d(ctx,[{x,y:y+bh*.12},{x:x-bw*.38,y:y+bh*.06},{x:x-bw*.18,y:y+bh*.25}],p.roof);scenePolygon2d(ctx,[{x,y:y+bh*.34},{x:x+bw*.35,y:y+bh*.20},{x:x+bw*.23,y:y+bh*.43}],p.roof)}}
   else if(maoshan&&index===2){const x=a.x-bw*.47,y=a.y-bh*.53;ctx.fillStyle=p.wall;ctx.fillRect(x,y,bw*.94,bh*.53);scenePolygon2d(ctx,[{x:x-bw*.15,y},{x:x+bw*.17,y:y-bh*.22},{x:x+bw*.77,y:y-bh*.22},{x:x+bw*1.09,y}],p.roof);for(const j of [.18,.72]){ctx.fillStyle=p.near;ctx.fillRect(x+bw*j,y,bw*.08,bh*.53);ctx.fillStyle=p.window;ctx.fillRect(x+bw*j-bw*.055,y+bh*.10,bw*.19,bh*.18)}}
   else if(maoshan&&index===3){const x=a.x-bw*.50,y=a.y-bh*.78;ctx.fillStyle=p.wall;ctx.fillRect(x,y,bw*.23,bh*.78);ctx.fillRect(x+bw*.77,y,bw*.23,bh*.78);ctx.fillStyle=p.roof;ctx.fillRect(x-bw*.09,y,bw*1.18,bh*.18);ctx.fillStyle=p.window;ctx.fillRect(x+bw*.43,y+bh*.04,bw*.14,bh*.11);if(i%3===0){ctx.fillStyle=p.near;ctx.fillRect(x+bw*.36,a.y-bh*.35,bw*.28,bh*.35)}}
   else if(maoshan){const x=a.x-bw/2,y=a.y-bh*.48;ctx.fillStyle='#697D75';ctx.fillRect(x,y,bw,bh*.48);scenePolygon2d(ctx,[{x:x-bw*.18,y:y-bh*.05},{x:x+bw*.04,y:y+bh*.02},{x:x+bw*.28,y:y-bh*.23},{x:x+bw*.72,y:y-bh*.23},{x:x+bw*.96,y:y+bh*.02},{x:x+bw*1.18,y:y-bh*.05},{x:x+bw*1.08,y:y+bh*.07},{x:x-bw*.08,y:y+bh*.07}],'#2F4D58');ctx.fillStyle='#465754';ctx.fillRect(x+bw*.20,y+bw*.13,bw*.10,bh*.36);ctx.fillRect(x+bw*.70,y+bw*.13,bw*.10,bh*.36);ctx.fillStyle='#D6BE8280';ctx.fillRect(x+bw*.39,y+bw*.18,bw*.22,bh*.13);}
   else if(index<2){
    const x=a.x-bw/2,y=a.y-bh,depth=side*8*a.k;
    ctx.fillStyle=p.near;ctx.fillRect(x,y,bw,bh);
    scenePolygon2d(ctx,[{x,y},{x:x+depth,y:y-7*a.k},{x:x+bw+depth,y:y-7*a.k},{x:x+bw,y}],p.far);
    scenePolygon2d(ctx,[{x:side>0?x:x+bw,y},{x:side>0?x+depth:x+bw+depth,y:y-7*a.k},{x:side>0?x+depth:x+bw+depth,y:a.y-7*a.k},{x:side>0?x:x+bw,y:a.y}],p.ground);
    ctx.fillStyle=p.window+'95';for(let row=1;row<=3;row++)for(let col=0;col<2;col++)ctx.fillRect(x+bw*(.21+col*.36),y+bh*row/4,bw*.16,bh*.085);
   }else if(index===2){
    scenePolygon2d(ctx,[{x:a.x-bw*.7,y:a.y},{x:a.x-bw*.48,y:a.y-bh*.45},{x:a.x+bw*.12,y:a.y-bh*.7},{x:a.x+bw*.52,y:a.y-bh*.32},{x:a.x+bw*.75,y:a.y}],p.near);
    scenePolygon2d(ctx,[{x:a.x-bw*.48,y:a.y-bh*.45},{x:a.x+bw*.12,y:a.y-bh*.7},{x:a.x+bw*.05,y:a.y},{x:a.x-bw*.7,y:a.y}],p.far);
   }else{
    ctx.fillStyle=p.near;ctx.fillRect(a.x-bw*.07,a.y-bh*.49,bw*.14,bh*.49);
    for(let k=0;k<3;k++){ctx.fillStyle=k===1?p.far:p.near;ctx.beginPath();ctx.ellipse(a.x+(k-1)*bw*.28,a.y-bh*(k===1?.65:.47),bw*.32,bh*.23,(k-1)*.4,0,Math.PI*2);ctx.fill()}
   }
  }
 }
 const experimental=typeof rebirthAngle!=='undefined'&&rebirthAngle;
 const near=experimental?rebirthRoadNear(w,h):-.11,far=experimental?1.65:visualRoadFar2d;
 const R=(l,z)=>canvasVisualRoadPoint(P,l,z,w,h),farY=R(laneCenter,far).y,edgeY=R(laneCenter,1.65).y;
 const roadShape=half=>[R(laneCenter-half,far),R(laneCenter+half,far),R(laneCenter+half,near),R(laneCenter-half,near)];
 // Transparent end blends with the existing sky/ground rather than exposing a hard edge.
 const fade=color=>{if(experimental)return color;const g=ctx.createLinearGradient(0,farY,0,edgeY);g.addColorStop(0,color+'00');g.addColorStop(1,color);return g};
 scenePolygon2d(ctx,roadShape(laneCount/2+.19),fade(p.curb));scenePolygon2d(ctx,roadShape(laneCount/2+.07),fade(p.near));
 const asphalt=ctx.createLinearGradient(0,experimental?h*.34:farY,0,h);
 if(!experimental){asphalt.addColorStop(0,p.far+'00');asphalt.addColorStop(Math.max(0,Math.min(.4,(edgeY-farY)/(h-farY))),p.far);asphalt.addColorStop(Math.max(0,Math.min(.5,(h*.34-farY)/(h-farY))),p.far)}
 else asphalt.addColorStop(0,p.far);
 asphalt.addColorStop(experimental?.45:Math.max(.51,Math.min(.95,(h*.637-farY)/(h-farY))),p.road);asphalt.addColorStop(1,p.road);
 scenePolygon2d(ctx,roadShape(laneCount/2),asphalt);
 // Continuous shoulder rails and tire marks, without extra playable lanes.
 for(const side of [-1,1]){const l=laneCenter+side*(laneCount/2+.12);scenePolygon2d(ctx,[R(l-.025,far),R(l+.025,far),R(l+.025,near),R(l-.025,near)],fade(p.curb))}
 for(const lane of battleLanes)scenePolygon2d(ctx,[R(lane-.13,far),R(lane+.13,far),R(lane+.13,near),R(lane-.13,near)],experimental?'#1724310d':(()=>{const g=ctx.createLinearGradient(0,farY,0,edgeY);g.addColorStop(0,'#17243100');g.addColorStop(1,'#1724310d');return g})());
 drawRoadMarkings2d(ctx,R,time,far);
}
// Screen-space energy veil: a translucent cue on the actual projected aperture.
 // Kept independent of Three.js depth, bloom, optional bullets and particle budgets.
function drawGateVeil(ctx,P,g,i,t,c,reveal,playerLane){
 const l=i-1,half=.44,height=2.13;
 if(g.used)return false;
 const A=P(l-half,g.z,0),B=P(l+half,g.z,0),C=P(l+half,g.z,height),D=P(l-half,g.z,height);
 if([A,B,C,D].some(p=>p.visible===false||!Number.isFinite(p.x+p.y)))return false;
 const w=Math.abs(C.x-D.x),h=Math.abs(A.y-D.y);
 if(w<3||h<3)return false;
 const alpha=Math.min(1,Math.max(0,(1.34-g.z)/.32)),selected=g.z<.36&&Math.round(playerLane??0)===l;
 if(alpha<.01)return false;
 const at=(p,q,k)=>({x:p.x+(q.x-p.x)*k,y:p.y+(q.y-p.y)*k});
 const quad=(a,b,c,d)=>{ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.lineTo(c.x,c.y);ctx.lineTo(d.x,d.y);ctx.closePath()};
 ctx.save();
 // Low opacity so monster silhouettes and dangerous incoming fire remain visible.
 ctx.globalAlpha=alpha*(selected?.28:.19);ctx.fillStyle=c;quad(A,B,C,D);ctx.fill();
 // One broad moving band and two narrow filaments. No blur, shadow or extra GPU pass.
 const scan=((t*.54+i*.21)%1+1)%1,lo=Math.max(0,scan-.075),hi=Math.min(1,scan+.075);
 ctx.globalAlpha=alpha*(selected?.65:.48);ctx.fillStyle=c;quad(at(A,D,lo),at(B,C,lo),at(B,C,hi),at(A,D,hi));ctx.fill();
 ctx.strokeStyle=c;ctx.globalAlpha=alpha*(selected?.98:.83);ctx.lineWidth=Math.max(1.8,Math.min(4.5,w*.045));
 quad(A,B,C,D);ctx.stroke();
 ctx.strokeStyle='#efffff';ctx.globalAlpha=alpha*.76;ctx.lineWidth=Math.max(.8,Math.min(1.4,w*.016));quad(A,B,C,D);ctx.stroke();
 for(const offset of [.23,.72]){
  const k=offset+Math.sin(t*2+i+offset)*.09,p=at(A,B,k),q=at(D,C,k);
  ctx.strokeStyle=c;ctx.globalAlpha=alpha*.35;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke()
 }
 ctx.restore();return true;
}
function gateVisual(ctx,P,g,i,t,c,name,bad,locked,labelOnly=false,reveal=1,playerLane=null,showLabel=true){
 if(labelOnly==='veil')drawGateVeil(ctx,P,g,i,t,c,reveal,playerLane);
 const l=i-1,half=.44,height=2.13;
 if(g.used)return;
 const a=P(l-half,g.z,0),b=labelOnly?null:P(l+half,g.z,0),d=P(l-half,g.z,height),e=P(l+half,g.z,height);
 const x=d.x,y=d.y,w=e.x-d.x,h=a.y-d.y;if(w<(labelOnly?23:3)||h<3||a.visible===false)return;
 // Far gates fade in with distance so nothing pops into the scene at full strength.
 const alpha=Math.min(1,Math.max(0,(1.34-g.z)/.32)),selected=playerLane!=null&&Math.round(playerLane)===l&&g.z<.36,approach=Math.max(0,Math.min(1,(.36-g.z)/.30));
 if(alpha<.01)return;
 ctx.save();ctx.globalAlpha=alpha;
 if(!labelOnly){
 // Match the full-width Three emitter footprint, not a decorative ellipse.
 const base=[P(l-half,g.z-.004,.035),P(l+half,g.z-.004,.035),P(l+half,g.z+.004,.035),P(l-half,g.z+.004,.035)];
 if(base.every(p=>p.visible!==false&&Number.isFinite(p.x+p.y))){ctx.save();ctx.fillStyle=c;ctx.globalAlpha=alpha*(.65+approach*.2);ctx.beginPath();base.forEach((p,j)=>j?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.fill();ctx.restore()}
 ctx.save();ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.lineTo(e.x,e.y);ctx.lineTo(d.x,d.y);ctx.closePath();ctx.clip();
 const gr=ctx.createLinearGradient(x,y,x+w,y+h);gr.addColorStop(0,c+'bb');gr.addColorStop(.45,c+'48');gr.addColorStop(.8,c+'91');gr.addColorStop(1,c+'d0');ctx.fillStyle=gr;ctx.fillRect(x,y,w,h);
 // Moving energy filaments, clipped to the portal aperture.
 for(let j=0;j<2;j++){ctx.beginPath();ctx.strokeStyle=c+'b0';ctx.lineWidth=Math.max(1,w*.024);for(let k=0;k<=14;k++){let v=k/14,xx=x+w*(.5+.31*Math.sin(v*8+t*2+j*2)),yy=y+h*v;k?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy)}ctx.stroke()}
 ctx.strokeStyle=c+'90';ctx.lineWidth=Math.max(.7,w*.018);for(let j=0;j<3;j++){let yy=y+((j/3+t*.25)%1)*h;ctx.beginPath();ctx.moveTo(x,yy);ctx.lineTo(x+w,yy);ctx.stroke()}
 for(let j=0;j<5;j++){let u=(Math.sin(j*87.3)*.5+.5),v=(j*.173+t*(.15+j*.009))%1;ctx.fillStyle=j%3===0?'#ffffff':c;ctx.globalAlpha=alpha*(.25+.65*Math.sin(v*Math.PI));ctx.fillRect(x+u*w,y+(1-v)*h,Math.max(1,w*.025),Math.max(2,h*.04))}
 ctx.globalAlpha=alpha;let scan=y+(Math.sin(t*3+i)*.5+.5)*h;let beam=ctx.createLinearGradient(x,scan-6,x,scan+6);beam.addColorStop(0,c+'00');beam.addColorStop(.5,c+'ee');beam.addColorStop(1,c+'00');ctx.fillStyle=beam;ctx.fillRect(x,scan-6,w,12);ctx.restore();
 ctx.save();ctx.strokeStyle=c;ctx.lineWidth=Math.max(1.8,w*.035);ctx.shadowColor=c;ctx.shadowBlur=selected?7+approach*5:3;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(d.x,d.y);ctx.lineTo(e.x,e.y);ctx.lineTo(b.x,b.y);ctx.closePath();ctx.stroke();ctx.shadowBlur=0;ctx.strokeStyle='#ffffffbd';ctx.lineWidth=1;ctx.stroke();ctx.restore();}
 if(selected){ctx.save();ctx.strokeStyle=c;ctx.globalAlpha=alpha*(.55+.35*approach);ctx.lineWidth=Math.max(1.5,w*.035);const b=P(l+half,g.z,0);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(d.x,d.y);ctx.lineTo(e.x,e.y);ctx.lineTo(b.x,b.y);ctx.stroke();ctx.restore();}
 if(!showLabel){ctx.restore();return}
 ctx.save();
 let p=P(l,g.z,height*.54);
 if(typeof name==='object'&&name.full){
  // Compact labels abbreviate fusion names; retain contractual cost and mandatory challenge conditions.
  const rows=w>=64?name.full:name.compact;
  const base=Math.max(9,Math.min(25,w*.22,Math.max(h,w*.9)/(rows.length*1.14+1)));
  const step=base*1.18,boxH=rows.length*step+8,boxW=w*.97;
  ctx.fillStyle='#101c2852';ctx.fillRect(p.x-boxW/2,p.y-boxH/2,boxW,boxH);
  ctx.fillStyle=c;ctx.fillRect(p.x-boxW/2,p.y-boxH/2,boxW,2);
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineWidth=2.5;ctx.strokeStyle='#101827';
  for(let j=0;j<rows.length;j++){
   const {text,kind}=rows[j],size=kind==='main'?base:Math.max(9,base*.86),yy=p.y+(j-(rows.length-1)/2)*step;
   ctx.font=`${kind==='main'||kind==='fusion'?700:550} ${size}px system-ui, sans-serif`;
   ctx.fillStyle=kind==='cost'?'#ffaaa4':kind==='route'||kind==='fusion'?c:kind==='main'?'#f1f7fa':'#cedce5';
   ctx.strokeText(text,p.x,yy,boxW*.94);ctx.fillText(text,p.x,yy,boxW*.94);
  }
 }else{
 let size=Math.max(11,Math.min(25,w*.21)),lines=gateLines(name),step=size*1.15;
 if(labelOnly){const width=w*.97;ctx.fillStyle='#141f2b52';ctx.fillRect(p.x-width/2,p.y-step*lines.length/2-4,width,step*lines.length+8);ctx.fillStyle=c+'bb';ctx.fillRect(p.x-width/2,p.y-step*lines.length/2-4,width,1.5);}
 const rgb=parseInt(c.slice(1),16), soften=shift=>Math.round(255*.64+((rgb>>shift)&255)*.36);
 const ink=`rgb(${soften(16)}, ${soften(8)}, ${soften(0)})`;
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=`700 ${size}px system-ui, sans-serif`;ctx.lineWidth=1.9;ctx.strokeStyle='#101827c9';
 for(let j=0;j<lines.length;j++){
  const yy=p.y+(j-(lines.length-1)/2)*step;
  ctx.fillStyle=j===0?ink:'#dae1ec';
  if(j===1)ctx.font=`550 ${Math.max(10,size*.82)}px system-ui, sans-serif`;
  ctx.strokeText(lines[j],p.x,yy,w*.92);ctx.fillText(lines[j],p.x,yy,w*.92);
 }
 }
 if(bad&&!locked){let progress=Math.min(1,(g.charge?.[i]||0)/(g.target||45));ctx.fillStyle='#111928';ctx.fillRect(x+w*.12,a.y-7,w*.76,4);ctx.fillStyle='#fff2b0';ctx.fillRect(x+w*.12,a.y-7,w*.76*progress,4)}ctx.restore();ctx.restore();
}
// Optional trail decoration is distributed evenly, never replacing primary shots.
function projectileDetail(index,total,quality,enemies=0){
 const limit=quality==='low'?0:quality==='high'?96:64;
 const budget=enemies>100?Math.floor(limit/2):enemies>60?Math.floor(limit*.75):limit;
 return budget>0&&total>0&&Math.floor((index+1)*Math.min(budget,total)/total)>Math.floor(index*Math.min(budget,total)/total);
}
function projectileVisual(ctx,P,b,t,color,detail=true){if(b.dead)return;const profile=weaponVisualProfile(b.weapon,b.unit,b.visualQuality,b.visualLevel);let a=P(b.lane,b.z,.8),q=P(b.lane,Math.max(.03,b.z-profile.canvasLength),.8),k=Math.max(.2,a.k);ctx.save();let width=Math.max(1.5,profile.width*52*k);if(!detail){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(q.x,q.y);ctx.lineTo(a.x,a.y);ctx.stroke();ctx.fillStyle=profile.core;ctx.beginPath();ctx.arc(a.x,a.y,Math.max(1,width*.25),0,Math.PI*2);ctx.fill();ctx.restore();return}let gr=ctx.createLinearGradient(q.x,q.y,a.x,a.y===q.y?a.y+.01:a.y);gr.addColorStop(0,color+'00');gr.addColorStop(.65,color);gr.addColorStop(1,profile.core);ctx.lineCap='round';ctx.strokeStyle=gr;ctx.lineWidth=width*2;ctx.globalAlpha=.24;ctx.beginPath();ctx.moveTo(q.x,q.y);ctx.lineTo(a.x,a.y);ctx.stroke();ctx.globalAlpha=1;ctx.lineWidth=width;ctx.stroke();if(profile.quality){ctx.strokeStyle=profile.core;ctx.lineWidth=Math.max(1,width*.38);ctx.stroke()}ctx.fillStyle=profile.core;ctx.beginPath();ctx.arc(a.x,a.y,Math.max(1,width*.26),0,Math.PI*2);ctx.fill();if(b.element==='lightning'||b.weapon===7){ctx.strokeStyle=color;ctx.lineWidth=Math.max(1,k*2);ctx.beginPath();ctx.moveTo(q.x,q.y);ctx.lineTo((a.x+q.x)/2+Math.sin(t*24+b.lane)*8*k,(a.y+q.y)/2);ctx.lineTo(a.x,a.y);ctx.stroke()}else if(b.element==='ice'||b.element==='fire'||b.weapon===6){for(let j=1;j<=3;j++){let f=j/4;ctx.fillStyle=color;ctx.globalAlpha=1-f;ctx.beginPath();ctx.arc(a.x+(q.x-a.x)*f+Math.sin(t*15+j)*width*.4,a.y+(q.y-a.y)*f,Math.max(1,width*(1-f)*.45),0,Math.PI*2);ctx.fill()}}if(b.weapon===1){ctx.strokeStyle='#ffe4a0';ctx.lineWidth=Math.max(1,2*k);ctx.beginPath();ctx.moveTo(a.x-5*k,a.y+7*k);ctx.lineTo(a.x,a.y);ctx.lineTo(a.x+5*k,a.y+7*k);ctx.stroke()}if(b.weapon===2||b.weapon===6){ctx.strokeStyle=color;ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(a.x,a.y,Math.max(2,7*k),Math.max(2,4*k),t*4,0,Math.PI*2);ctx.stroke()}if(b.weapon===8||b.unit===5){ctx.strokeStyle='#d9fff6';ctx.globalAlpha=.8;ctx.lineWidth=Math.max(1,3*k);ctx.beginPath();ctx.moveTo(q.x,q.y);ctx.lineTo(a.x,a.y);ctx.stroke()}ctx.restore()}

// Canvas held-weapon kit: nine silhouettes with fixed grip, muzzle and bounded ornaments.
function drawMountedWeapon2d(ctx,index,q,level,k,flash,staff,color,themeState=null){
 const tier=weaponPresentationTier(q,level),quality=tier.quality,rank=tier.rank,c=quality?weaponTierColors[quality]:color;
 if(globalThis.rampageTheme?.paintWeapon(ctx,themeState,index,k,quality,rank,flash,staff,c)){if(globalThis.__battleRenderStats?.engine==='Canvas')globalThis.__battleRenderStats.themeWeapon=index;return;}
 ctx.save();ctx.scale(k,k);
 const rect=(x,y,w,h,fill)=>{ctx.fillStyle=fill;ctx.fillRect(x,y,w,h)};
 const line=(x,y,x2,y2,stroke,width)=>{ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke()};
 const gem=(x,y,w,h,fill)=>{ctx.fillStyle=fill;ctx.beginPath();ctx.moveTo(x,y-h);ctx.lineTo(x+w,y);ctx.lineTo(x,y+h);ctx.lineTo(x-w,y);ctx.closePath();ctx.fill()};
 if(staff){
  rect(-2,-16,4,16,'#526e96');gem(0,-18,index===6?5:index===7?3:4,index===7?8:5,color);
  if(index===6){line(-5,-21,5,-15,'#d9f7ff',2);line(5,-21,-5,-15,'#d9f7ff',2)}
  if(index===7){line(-5,-23,1,-18,color,2);line(1,-18,-4,-13,color,2)}
  if(quality>=1){rect(-4,-12,8,4,c);rect(-3,-5,6,3,'#b0becb')}
  if(quality>=2){line(-3,-15,-3,-3,c,2);line(3,-15,3,-3,c,2)}
  if(quality>=3){gem(0,-19,6,7,c);gem(-6,-18,3,4,c)}
  if(quality>=4)gem(6,-18,3,4,c);
  for(let j=0;j<rank;j++)rect(-4,-10+j*3,8,1.8,'#fff2c9');
 }else if(index===1){
  ctx.strokeStyle=c;ctx.lineWidth=quality?3.4:2.4;ctx.beginPath();ctx.moveTo(-10,5);ctx.quadraticCurveTo(0,-11,10,5);ctx.stroke();line(-10,5,10,5,'#d4ecf7',1);rect(-1.8,-2,3.6,17,'#c7e7f5');
  if(quality>=1)for(const side of [-1,1])gem(side*9,3,2.8,4,c);
  if(quality>=2)line(0,-5,0,9,c,3);
  if(quality>=3)gem(0,-4,4,5,c);
  if(quality>=4){gem(-5,-2,2.6,3.5,c);gem(5,-2,2.6,3.5,c)}
  for(let j=0;j<rank;j++)rect(-3,8+j*2.8,6,1.6,'#fff2c9');
 }else{
  const w=[6,6,6,5,10,9,6,6,11][index],len=[18,18,20,18,23,27,22,23,28][index];
  rect(-w/2,0,w,len,'#c7e7f5');rect(-w*.31,3,w*.62,len*.70,'#526e96');
  if(index===4)rect(-w*.65,2,w*1.3,5,'#a8c1ce');
  if(index===5){for(const side of [-1,1])rect(side*3-1,0,2,len,'#e0e9ed')}
  if(index===8)rect(-w*.28,-2,w*.56,len*.7,'#61d9e1');
  if(quality>=1)rect(-w*.70,6,w*1.4,6,c);
  if(quality>=2){line(-w*.56,0,-w*.56,len*.72,c,2.4);line(w*.56,0,w*.56,len*.72,c,2.4)}
  if(quality>=3){gem(0,9,w*.54,5,c);rect(-w*.7,0,w*1.4,4,'#e5b768')}
  if(quality>=4){gem(-w*.55,2,3,4,c);gem(w*.55,2,3,4,c)}
  for(let j=0;j<rank;j++)rect(-w*.45,len*.65+j*2.6,w*.9,1.8,'#fff2c9');
 }
 if(flash>0){ctx.globalAlpha=Math.min(.9,flash);const r=4+quality*1.5+rank*.65;gem(0,staff?-18:-2,r,r*1.45,c);gem(0,staff?-18:-2,r*.44,r*.73,'#fff4cf')}
 ctx.restore()
}

// Bounded screen-space burst, independent of gameplay and frame rate.
const portalFlashes=[];
const heroAuraRecords=new WeakMap();
const heroAuraColors=['#ffc653','#927dff','#71e9ff','#e3ca69','#56e5ac','#d58aff'];
// Preserve the pre-crossing rarity color, but use the actual route for post-crossing energy.
function crossingAuraColor(route,kind,color){return kind==='bad'?'#ff657c':heroAuraColors[route]||color}
function recordHeroAura(hero,route,kind,color){
 heroAuraRecords.set(hero,{route,kind,color,at:hero.t,duration:kind==='bad'?.8:kind==='rare'?1.8:1.35});
}
function heroAuraState(hero,t){
 const hit=heroAuraRecords.get(hero),age=hit?t-hit.at:Infinity;
 const active=hit&&age>=0&&age<hit.duration;
 let route=-1,rank=0;
 for(let i=0;i<6;i++){const n=hero.buildPoints?.[i]||0;if(n>=2&&(n>rank||(n===rank&&hit?.route===i))){route=i;rank=n}}
 const fusion=Boolean(hero.fusionMask||hero.secretFusion),epic=Boolean(hero.heroEpic);
 if(!active&&route<0&&!fusion&&!epic)return null;
 return {route:active&&hit.route>=0?hit.route:route,kind:active?hit.kind:'steady',color:active?crossingAuraColor(hit.route,hit.kind,hit.color):heroAuraColors[route]||'#e2b9ff',strength:active?Math.max(0,1-age/hit.duration):0,age:active?age:0,rank,fusion,epic};
}
// A shared screen-space pass before danger telegraphs, never a full-screen flash or additional GPU light.
// One dominant aura + one fusion/epic accent; all paths have fixed upper bounds, no accumulating emitters.
function drawHeroAura(ctx,P,hero,t,quality='medium',anchors=null){
 const a=heroAuraState(hero,t);if(!a)return null;
 const foot=anchors?.foot??P(hero.x,.045,0),head=anchors?.head??P(hero.x,.045,hero.heroRide?1.9:1.68),middle=anchors?.middle??P(hero.x,.045,.9);
 if([foot,head,middle].some(p=>p.visible===false||!Number.isFinite(p.x+p.y+p.k)))return a;
 const h=Math.max(12,Math.min(100,Math.abs(foot.y-head.y))),x=middle.x,y=middle.y,rx=Math.max(7,Math.min(36,h*.43)),ry=Math.max(10,h*.60),bad=a.kind==='bad',power=a.strength,low=quality==='low';
 const stroke=()=>ctx.stroke();
 ctx.save();ctx.strokeStyle=a.color;ctx.fillStyle=a.color;ctx.lineWidth=low?1.5:2;
 if(power>0){
  // Soft local rim with a clear centre, plus a contracting absorption trace.
  ctx.globalAlpha=.24+.55*power;ctx.beginPath();
  if(bad){for(let i=0;i<7;i++){const yy=y-ry+i*ry/3;const xx=x+(i%2?-.72:.72)*rx;i?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy)}}
  else ctx.ellipse(x,y,rx*(1+.18*power),ry*(1+.10*power),0,0,Math.PI*2);
  stroke();
  if(!bad){ctx.globalAlpha=.13+.28*power;ctx.beginPath();ctx.ellipse(foot.x,foot.y,rx*(1.1+a.age*.45),rx*.30,0,0,Math.PI*2);stroke()}
  if(!bad&&anchors?.weapon){const w=anchors.weapon;if(w.visible!==false&&Number.isFinite(w.x+w.y)){ctx.globalAlpha=.50*power;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(w.x,w.y);stroke();ctx.globalAlpha=.9*power;ctx.beginPath();ctx.arc(w.x,w.y,Math.max(2,Math.min(6,rx*.18)),0,Math.PI*2);ctx.fill()}}
 }
 if(!bad&&(a.rank>=2||a.fusion||a.epic||power>0&&a.route>=0)){
  ctx.globalAlpha=power>0?.65*power+.18:.32;ctx.lineWidth=low?1.3:1.8;
  const n=low?2:4,theta=t*1.7;
  for(let i=0;i<n;i++){
   const angle=theta+i*Math.PI*2/n,px=x+Math.cos(angle)*rx,py=y+Math.sin(angle)*ry*.76,k=Math.max(2,Math.min(6,rx*.22));
   ctx.beginPath();
   switch(a.route){
    case 0:ctx.moveTo(px-k,py+k);ctx.lineTo(px,py-k);ctx.lineTo(px+k,py+k);break; // flame
    case 1:ctx.moveTo(px-k,py-k);ctx.lineTo(px+k,py);ctx.lineTo(px,py);ctx.lineTo(px+k,py+k);break; // lightning
    case 2:ctx.moveTo(px,py-k);ctx.lineTo(px+k,py);ctx.lineTo(px,py+k);ctx.lineTo(px-k,py);ctx.closePath();break; // ice crystal
    case 3:ctx.moveTo(px-k,py);ctx.lineTo(px,py+k);ctx.lineTo(px+k,py);break; // squad chevron
    case 4:for(let j=0;j<6;j++){const q=j*Math.PI/3;j?ctx.lineTo(px+Math.cos(q)*k,py+Math.sin(q)*k):ctx.moveTo(px+Math.cos(q)*k,py+Math.sin(q)*k)}ctx.closePath();break; // shield
    default:ctx.arc(px,py,k,angle,angle+Math.PI*1.25);break; // void
   }stroke()
  }
  if(a.fusion||a.epic){ctx.globalAlpha=.32;ctx.strokeStyle='#fff0c0';ctx.beginPath();ctx.ellipse(foot.x,foot.y,rx*1.16,rx*.32,0,Math.PI*.12,Math.PI*.88);stroke()}
 }
 ctx.restore();return a;
}
function portalFlash(lane,z,t,color,purify,kind=purify?'purify':'legacy',title=''){
 if(portalFlashes.length>=24)portalFlashes.shift();
 const duration=kind==='rare'?1.15:kind==='normal'?.95:kind==='bad'?.8:.65;
 portalFlashes.push({lane,z,t,color,purify,kind,title,duration});
}
function drawPortalFlashes(ctx,P,t,hero=null,quality='medium',worldEffects=false){
 for(let i=portalFlashes.length-1;i>=0;i--){
  const e=portalFlashes[i],f=(t-e.t)/(e.duration??.65);
  if(f>=1){portalFlashes.splice(i,1);continue}if(f<0)continue;
  const p=P(e.lane,e.z,1),target=hero&&!e.purify&&e.kind!=='legacy'?P(hero.x,.045,1):p;
  if(p.visible===false||target.visible===false||!Number.isFinite(p.x+p.y+p.k+target.x+target.y))continue;
  const rare=e.kind==='rare',bad=e.kind==='bad',color=bad?'#ff657c':e.color,r=Math.max(9,Math.min(65,54*p.k))*(.4+f*1.3);
  ctx.save();ctx.globalAlpha=(1-f)*(rare?1:.85);ctx.strokeStyle=color;ctx.lineWidth=Math.max(1.4,3.8*(1-f));
  const sameAura=hero&&!e.purify&&heroAuraRecords.get(hero)?.at===e.t;
  if(!worldEffects||e.kind!=='legacy')for(let j=0;j<(quality==='low'||sameAura?1:2);j++){ctx.beginPath();ctx.ellipse(target.x,target.y+12*target.k,r*(1+j*.18),r*.46*(1+j*.18),0,0,Math.PI*2);ctx.stroke()}
  const n=quality==='low'?6:rare?16:10;
  if(hero&&!e.purify&&e.kind!=='legacy'&&f<.72){const lift=Math.max(12,Math.min(58,48*target.k)),half=Math.max(8,Math.min(34,25*target.k));ctx.globalAlpha=(1-f/.72)*.75;ctx.strokeStyle=color;ctx.lineWidth=2;for(const side of [-1,1]){ctx.beginPath();ctx.moveTo(target.x+side*half*(.5+f),target.y+lift*.45);ctx.lineTo(target.x+side*half*.42,target.y-lift*(.5+f));ctx.stroke()}ctx.globalAlpha=(1-f)*(rare?1:.85)}
  for(let j=0;j<n;j++){
   const a=j*Math.PI*2/n+f*.6,distance=r*(e.purify||bad?Math.sin(Math.min(1,f/.75)*Math.PI/2):Math.max(0,(1-f)*1.4));
   const x=target.x+Math.cos(a)*distance+(p.x-target.x)*(1-f),y=target.y+Math.sin(a)*distance*.72+(p.y-target.y)*(1-f);
   ctx.fillStyle=j%3===0?'#ffffff':color;ctx.beginPath();ctx.moveTo(x,y-Math.max(2,6*(1-f)));ctx.lineTo(x+3,y);ctx.lineTo(x,y+3);ctx.lineTo(x-3,y);ctx.closePath();ctx.fill();
  }
  if(e.title&&f<.88){const y=target.y-Math.max(18,26*target.k)-f*13;ctx.globalAlpha=Math.min(1,(1-f)*2.5);ctx.font='800 '+(rare?15:13)+'px system-ui,sans-serif';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#10212d';ctx.strokeText(e.title,target.x,y);ctx.fillStyle=color;ctx.fillText(e.title,target.x,y)}
  ctx.restore();
 }
}

// V2.4 Beta 3: bounded shared screen-space elemental feedback. No simulation
// writes, randomness, new lights, particles, or GPU batches. Coordinates use the
// same projection as gate labels. Rings are cues, not exact collision outlines.
function drawElementalSignals(ctx,P,a,quality='medium'){
 if(!a)return 0;
 const rank=i=>(a.buildPoints?.[i]||0)>=2, t=a.t, mask=a.fusionMask||0;
 const low=quality==='low', cap=low?3:6;
 let count=0;
 function mark(l,z,color,alpha,rx,ry,shape='arc'){
  const p=P(l,z,.04);if(p.visible===false||!Number.isFinite(p.x+p.y+p.k))return;
  const x=p.x,y=p.y,k=Math.max(.15,p.k),w=Math.min(92,rx*k),h=Math.min(28,ry*k);
  ctx.save();ctx.globalAlpha=Math.max(0,Math.min(.85,alpha));ctx.strokeStyle=color;ctx.lineWidth=Math.max(1,Math.min(2.4,k*1.5));ctx.lineCap='round';
  if(shape==='ice'){
   for(const side of [-1,1]){ctx.beginPath();ctx.moveTo(x+side*w*.35,y-h*.6);ctx.lineTo(x+side*w,y);ctx.lineTo(x+side*w*.35,y+h*.6);ctx.stroke();}
  }else if(shape==='guard'){
   // Open segmented shield silhouette, not a solid bubble obscuring the hero.
   ctx.beginPath();ctx.ellipse(x,y,w,h,0,Math.PI*.12,Math.PI*.88);ctx.stroke();ctx.beginPath();ctx.ellipse(x,y,w,h,0,Math.PI*1.12,Math.PI*1.88);ctx.stroke();
  }else{
   ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,Math.PI*2);ctx.stroke();
   if(shape==='overclock'&&!low){ctx.globalAlpha*=.55;ctx.beginPath();ctx.ellipse(x,y,w*.72,h*.72,0,0,Math.PI*2);ctx.stroke();}
  }
  ctx.restore();count++;
 }
 // Firepower feedback requires a real projectile near the firing point; no cue
 // when the projectile buffer is saturated and a scheduled shot was discarded.
 const shot=rank(0)&&a.bullets?.find(b=>!b.dead&&b.z>=.07&&b.z<.105&&Math.abs(b.lane-a.x)<.30);
 if(shot){const p=P(shot.lane,shot.z,.8);if(p.visible!==false&&Number.isFinite(p.x+p.y+p.k)){const k=Math.max(.2,p.k);ctx.save();ctx.strokeStyle='#ffd36a';ctx.globalAlpha=.68;ctx.lineWidth=Math.max(1,k*1.4);ctx.beginPath();ctx.moveTo(p.x-5*k,p.y+4*k);ctx.lineTo(p.x-10*k,p.y+9*k);ctx.moveTo(p.x+5*k,p.y+4*k);ctx.lineTo(p.x+10*k,p.y+9*k);ctx.stroke();ctx.restore();count++;}}
 // Only actual arrival batches, not incoming promises; at most one ripple.
 const recent=a.support?.[a.support.length-1], arrival=t-(recent?.at??-100);
 if(rank(3)&&recent?.count>0&&recent.until>t&&arrival>=0&&arrival<.48)mark(a.x,.045,'#83e6b5',.8*(1-arrival/.48),27+arrival*40,9+arrival*13);
 const hit=t-(a.lastImpact??-100);
 const steel=Boolean((mask&4)&&a.team>1), guarding=rank(4)&&hit>=0&&hit<.42;
 // Merge simultaneous guard and steel cues into one bracket rather than two rings.
 if(guarding)mark(a.x,.045,steel?'#83e6b5':'#78d5c9',.85*(1-hit/.42),steel?52:42,steel?18:15,'guard');
 else if(steel)mark(a.x,.045,'#83e6b5',.36,52,18,'guard');
 if((mask&8)&&t<(a.overclockUntil||0))mark(a.x,.065,'#ffd36a',.46+.14*Math.sin(t*5),34,11,'overclock');
 // Only enemies actually slowed, capped per quality; near and middle distance enemies only. No persistent full-body ice shell or added labels.
 if(rank(2)){let shown=0;for(const e of a.enemies||[]){if(e.dead||!(e.slow>0)||e.fixed||e.z>.85||e.z<.05)continue;mark(e.lane,e.z,'#8ee5ff',.56,17,6,'ice');if(++shown>=cap)break;}}
 return count;
}

// One implementation for Canvas fallback and the Three.js HUD. Age all records
// even if the visual budget is exhausted; prioritize actual fusion and support
// cues over ordinary chain decoration. Existing effect records stay capped at 70.
function drawElementalEffects(ctx,P,items,dt,playing,quality='medium'){
 const low=quality==='low', limit=low?12:quality==='high'?32:22;let drawn=0;
 function paint(f){
  const a=P(f.a,f.z,f.ring ? .15 : 1);if(a.visible===false||!Number.isFinite(a.x+a.y+a.k))return false;
  const style=f.style||'',duration=style==='thunder'?.18:.3,progress=Math.max(0,Math.min(1,1-f.life/duration)),k=Math.max(.15,a.k);
  const color=f.color||(f.shield?'#80eaff':f.heal?'#75ffad':f.ring?'#ffb65b':style==='thunder'?'#bfadff':'#a5eeff');
  const alpha=Math.min(.9,Math.max(0,f.life*5));
  if(f.ring){
   const special=style==='iceStorm'||style==='void'||style==='voidFusion'||style==='voidSecret';
   const size=Math.min(115,Math.max(4,(10+progress*(special?105:70))*k));
   ctx.save();ctx.globalAlpha=alpha;ctx.strokeStyle=color;ctx.lineWidth=Math.max(1,Math.min(2.5,2*k));
   ctx.beginPath();ctx.ellipse(a.x,a.y,size,size*.37,0,0,Math.PI*2);ctx.stroke();
   if(special&&!low){
    ctx.globalAlpha*=.65;ctx.beginPath();ctx.ellipse(a.x,a.y,size*.7,size*.26,0,0,Math.PI*2);ctx.stroke();
    if(style==='iceStorm'){for(let i=0;i<6;i++){const theta=i*Math.PI/3,x=a.x+Math.cos(theta)*size,y=a.y+Math.sin(theta)*size*.37;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+Math.cos(theta)*7*k,y+Math.sin(theta)*4*k-5*k);ctx.stroke();}}
    else {ctx.globalAlpha=alpha*.75;ctx.beginPath();ctx.ellipse(a.x,a.y,size*.38,size*.14,-.25,0,Math.PI*2);ctx.stroke();if(style==='voidFusion'||style==='voidSecret'){ctx.beginPath();ctx.ellipse(a.x,a.y,size*.54,size*.18,.25,0,Math.PI*2);ctx.stroke();}if(style==='voidSecret'){ctx.strokeStyle='#ffd36a';ctx.beginPath();ctx.ellipse(a.x,a.y,size*.86,size*.31,0,Math.PI*.2,Math.PI*.85);ctx.stroke();}}
   }
   ctx.restore();return true;
  }
  const b=P(f.b,f.z2,1);if(b.visible===false||!Number.isFinite(b.x+b.y+b.k))return false;
  ctx.save();ctx.globalAlpha=alpha;ctx.strokeStyle=color;ctx.lineWidth=Math.max(1,Math.min(2.5,2*k));ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();ctx.moveTo(a.x,a.y);
  const dx=b.x-a.x,dy=b.y-a.y,len=Math.max(1,Math.hypot(dx,dy)),amp=Math.min(10,6*k);
  if(f.shield||f.heal){ctx.lineTo(b.x,b.y);}else{for(let i=1;i<4;i++){const d=i/4,offset=(i%2?1:-1)*amp;ctx.lineTo(a.x+dx*d-dy/len*offset,a.y+dy*d+dx/len*offset);}ctx.lineTo(b.x,b.y);}
  ctx.stroke();ctx.restore();return true;
 }
 for(let priority=1;priority>=0;priority--)for(let i=items.length-1;i>=0&&drawn<limit;i--){const f=items[i],important=Boolean(f.shield||f.heal||f.ring&&f.style);if(Number(important)!==priority||f.life<=0)continue;if(paint(f))drawn++;}
 let write=0;for(const f of items){if(playing)f.life-=dt;if(f.life>0)items[write++]=f;}items.length=write;return drawn;
}

// Real fusion procs must survive a full cosmetic queue. Evict the oldest
// ordinary decoration first; keep the original hard cap and never add damage.
function pushElementalProc(items,record){
 if(items.length>=70){const old=items.findIndex(f=>!f.shield&&!f.heal&&!(f.ring&&f.style));items.splice(old<0?0:old,1);}
 items.push(record);
}

// Compact fallback drawings match the actual chibi GLB silhouettes. No extra gameplay effects.
const chibiPalette=[['#76d914','#26734b','#ffd329'],['#ff7416','#78224e','#ffe3a0'],['#ec541b','#722b78','#ffd65f'],['#7627ed','#353b9b','#48f9f0'],['#00cf79','#087e69','#d8ff56'],['#c51de6','#7522b3','#66ffcc'],['#ffc259','#7841b9','#ce81ff'],['#ff3437','#981d50','#ffda21'],['#f23b57','#702b87','#ffdd70'],['#087ee9','#3238a4','#69edff'],['#00b983','#167d8b','#ffdc2d'],['#ffab28','#35435d','#fff083'],['#9753f3','#43278a','#6affe6'],['#f26038','#753435','#ffbd38'],['#12e2b0','#148678','#e1ff79']];
// Canvas uses the same species growth policy as enemyAppearance, with a separate screen-space width guard.
function enemyVisualGrowth(e){
 if(e.nest||e.boss||e.giant||e.worldBoss||e.fixed)return 1;
 return (e.small?1.05:e.mutation==='巨型'?1.10:([1.22,1.16,1.35,1.24,1.14,1.25,1.21,1.20,1,1.34,1.23,1.22,1.24,1.32,1.24][e.kind]??1.15))*(e.feedVisualScale??(e.feeds>=2?1.75:e.feeds===1?1.35:1));
}
function enemyCanvasMetrics(e,k,lanePixels){
 const special=e.boss||e.nest||e.giant||e.worldBoss||e.fixed;
 const base=(e.worldBoss?5.2:e.giant?3.3:e.fixed?3:e.boss?2.1:e.kind===2||e.kind===13?1.35:e.kind===1?.8:1)*(e.mutation==='巨型'?1.45:1)*(e.small?.58:1)*(e.elite&&!e.boss&&!e.nest?1.15:1);
 const growth=enemyVisualGrowth(e),height=base*growth;
 const desired=e.small?1.05:e.mutation==='巨型'?1.04:[2,9,13].includes(e.kind)?1.12:1.08;
 const r=18*k*height;
 const horizontal=special?1:Math.min(desired,Math.max(1,.88*lanePixels/Math.max(1,2.9*18*k*base)))/growth;
 return {k:k*height,r,horizontal};
}
// PLAYER FEEDBACK III: locomotion is a pure visual sample, never a combat position.
 // A shared deterministic clock keeps the same species identity in Canvas and Three.
 const locomotionTypes=['walk','run','roll','fly','hop','prowl','crawl','run','walk','heavy','hover','wheel','crawl','heavy','hover'];
function enemyLocomotion(e,time,quality='medium',out={}){
 const type=locomotionTypes[e.kind]||'walk',age=Math.max(0,time-(e.visualBornAt??0));
 const speed=Math.max(0,Math.min(1,(e.walkSpeed??1.8)/1.8)),moving=speed>.08;
 const phase=(age*(type==='run'?2.5:type==='roll'?1.15:type==='hop'?1.35:type==='crawl'?1.7:1.1)+(e.kind||0)*.173)%1;
 const wave=Math.sin(phase*Math.PI*2),beat=Math.abs(wave),lite=quality==='low'&&e.z>.85;
 out.mode=type;out.lift=out.pitch=out.bank=out.turn=0;out.squash=out.width=1;out.phase=phase;out.stride=0;
 if(e.dead||e.boss||e.nest){out.mode='neutral';return out}
 // Grounded warning positions and authentic dash/armed states always win.
 const state=e.melee?.state;
 if(state==='dash'){out.mode='charge';out.pitch=.19;out.squash=.91;out.stride=speed;return out}
 if(e.cast||e.rangedCast||e.blinkCast||e.feedCast||e.huntCast||e.impact||['windup','armed','recover'].includes(state)){out.mode='warning';return out}
 if(type==='fly'||type==='hover'){out.lift=(type==='fly'?.53:.32)+(type==='fly'?.16:.11)*wave;out.bank=lite?0:wave*.13*speed;out.pitch=type==='fly'?-.08*speed:0;return out}
 if(!moving)return out;
 out.stride=wave*speed;
 switch(type){
  case 'roll':out.turn=phase*Math.PI*2;out.squash=.70;out.width=.93;break;
  case 'hop':{const arc=Math.sin(Math.PI*phase);out.lift=.43*arc*speed;out.squash=1+(.14*arc-.15*(1-arc))*speed;out.width=1/Math.sqrt(out.squash);break}
  case 'run':out.pitch=.15*speed;out.lift=.09*beat*speed;out.bank=.075*wave*speed;break;
  case 'crawl':out.pitch=.16*speed;out.squash=1-.18*speed;out.bank=.045*wave*speed;break;
  case 'prowl':out.pitch=.09*speed;out.lift=.045*beat*speed;out.bank=.11*wave*speed;break;
  case 'heavy':out.lift=.035*beat*speed;out.bank=.035*wave*speed;out.squash=1-.065*beat*speed;break;
  case 'wheel':out.pitch=.09*speed;out.bank=.08*wave*speed;break;
  default:out.lift=.055*beat*speed;out.bank=.07*wave*speed;break;
 }
 if(lite){out.bank*=.5;out.stride*=.65}
 return out
}
function drawChibiEnemy2d(ctx,e,p,r,t,feedback,warning,horizontal=1,themeState=null){
 const kind=e.boss?8:e.kind, colors=chibiPalette[kind]||chibiPalette[0],base=e.hiddenBoss?'#7950d3':e.themeColor||(e.feeds>=2?'#ff91e9':e.feeds===1?'#bd80ff':colors[0]),dark=colors[1],accent=colors[2],flash=warning||t-(e.lastBodyHit??-100)<.16||t-(e.lastShieldHit??-100)<.12;
 const shape=(x,y,rx,ry,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,Math.max(.01,rx),Math.max(.01,ry),0,0,Math.PI*2);ctx.fill()};
 ctx.save();ctx.translate(p.x,p.y);ctx.scale(r*horizontal,r);shape(0,0,.95,.34,'#0005');
 const locomotion=enemyLocomotion(e,t,e.z>.85?'low':'medium');
 const move=e.nest||(e.boss&&e.z<=(e.fixed?.521:.231))?0:Math.min(1,Math.max(0,(e.walkSpeed??1.8)/1.8)),bob=Math.sin(t*(kind===1?9:5)+e.z*19)*.09*move;const life=lifePose(e,t,((t*(kind===1?1.5:.8)+e.z*2)%1),move>0,e.z>.85?'low':'medium');ctx.translate(0,bob-life.lift-locomotion.lift*.82);ctx.rotate(life.roll+locomotion.bank);ctx.scale((1-life.squash*.4)*locomotion.width,(1+life.squash)*locomotion.squash);if(!warning&&!e.nest){const v=elasticImpact(t-(e.lastBodyHit??-100),e.hitStrength??.5)*(e.boss?.035:.17);ctx.scale(1+v*.55,1-v)}const fill=flash?feedback:e.rareHunt?'#c74bf2':e.mutation==='晶化'?'#24c9ed':e.mutation==='狂暴'?'#ff493e':e.mutation==='巨型'?'#eaa34b':e.elite&&!e.boss&&!e.nest?'#f3b51c':base;
 // Roll the existing rock silhouette around its body centre, leaving the ground shadow fixed.
 if(locomotion.mode==='roll'&&move>0){ctx.save();ctx.translate(0,-1.05);ctx.rotate(locomotion.turn);shape(0,0,.99,1.03,fill);for(let i=0;i<5;i++){const a=i*Math.PI*2/5;shape(Math.cos(a)*.58,Math.sin(a)*.58,.28,.22,dark)}shape(0,0,.36,.33,accent);ctx.restore();ctx.restore();return}
 if(e.nest){shape(0,-.68,.92,.68,dark);shape(0,-.83,.72,.43,accent);shape(0,-.55,.22,.22,fill);ctx.restore();return}
 const eyes=(y,w=.36)=>{const fierce=[0,1,2,7,8,9].includes(kind),blink=!warning&&((t+e.z*3+kind*.37)%4.3)<.10,openness=blink?.16:warning?1.18:1;for(const side of [-1,1]){shape(side*w,y,.20,(fierce?.16:.24)*openness,kind===6?'#4c4265':'#fff4db');shape(side*w,y+.015,.092,(fierce?.085:.13)*openness,kind===6?accent:'#26394c');if(!blink)shape(side*w-.025,y-.025,.032,.035,'#fff');if(fierce){ctx.save();ctx.translate(side*w,y-.15);ctx.rotate(side*.28);shape(0,0,.23,.05,dark);ctx.restore()}else if([4,5,10].includes(kind))shape(side*w*1.48,y+.19,.09,.04,'#f7a6af')}};
 if(globalThis.rampageTheme?.paintEnemy(ctx,themeState,e,feedback,warning,t)){if(globalThis.__battleRenderStats?.engine==='Canvas')globalThis.__battleRenderStats.themeEnemyCount=(globalThis.__battleRenderStats.themeEnemyCount??0)+1;}
 else if(e.boss&&e.bossArt){
  const art=e.bossArt,glow=e.themeColor||'#8ae8ff',plate='#344b62';
  const block=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x-w/2,y-h/2,w,h)};
  const diamond=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(x,y-h);ctx.lineTo(x+w,y);ctx.lineTo(x,y+h);ctx.lineTo(x-w,y);ctx.closePath();ctx.fill()};
  if(art==='BossChicken'){
   shape(0,-1.08,1.04,.98,'#fff0bd');shape(0,-2,.73,.63,'#fff0bd');for(const a of [-1,1]){shape(a*.94,-1.03,.38,.56,glow);shape(a*.40,-.18,.35,.18,'#e58a32')}eyes(-2,.31);diamond(0,-1.77,.31,.18,'#ff9930');for(let i=0;i<3;i++)shape((i-1)*.23,-2.62-i%2*.12,.16,.30,'#f14558');
  }else if(art==='BossCat'){
   shape(0,-1.02,.89,.90,glow);shape(0,-2,.91,.72,glow);for(const a of [-1,1]){diamond(a*.56,-2.71,.35,.52,glow);diamond(a*.56,-2.69,.18,.28,'#ffe4a7');shape(a*.45,-.20,.4,.22,'#ffe4a7');shape(a*.25,-1.76,.31,.23,'#ffe4a7')}eyes(-2,.38);diamond(0,-1.78,.12,.08,'#253044');ctx.strokeStyle='#ffe4a7';ctx.lineWidth=.06;for(const a of [-1,1]){ctx.beginPath();ctx.moveTo(a*.35,-1.76);ctx.lineTo(a*.98,-1.68);ctx.stroke()}
  }else if(art==='BossAI'||art==='BossSentinel'){
   diamond(0,-1.22,.82,1.06,art==='BossAI'?'#205e60':'#54418f');diamond(0,-1.26,.32,.46,glow);for(const a of [-1,1]){diamond(a*.98,-1.32,.32,.70,plate);diamond(a*.98,-1.34,.16,.45,glow)}diamond(0,-2.25,.63,.59,plate);block(0,-2.25,.85,.20,glow);
  }else{
   for(const a of [-1,1]){block(a*.48,-.31,.60,.60,plate);shape(a*1.00,-1.12,.39,.55,glow)}
   block(0,-1.30,1.55,1.30,art==='BossOffice'?'#55436d':plate);block(0,-2.22,1.44,.82,glow);block(0,-2.22,1.14,.34,'#253044');for(const a of [-1,1])block(a*.29,-2.22,.28,.11,'#e6fbff');
   if(art==='BossKeyboard'){block(0,-1.2,1.37,.72,'#26384c');for(let i=0;i<3;i++)for(let j=0;j<5;j++)block((j-2)*.24,-1.42+i*.22,.18,.15,(i+j)%3?'#91b1cf':glow)}
   else if(art==='BossOffice'){diamond(0,-1.32,.18,.48,glow);for(const a of [-1,1])diamond(a*.52,-2.83,.16,.40,glow)}
   else if(art==='BossBall'){shape(1.15,-.94,.54,.54,'#ff9140');ctx.strokeStyle='#513342';ctx.lineWidth=.08;ctx.beginPath();ctx.moveTo(.61,-.94);ctx.lineTo(1.69,-.94);ctx.moveTo(1.15,-1.48);ctx.lineTo(1.15,-.4);ctx.stroke()}
   else{diamond(0,-1.30,.38,.46,glow);for(const a of [-1,1]){block(a*1.04,-1.57,.61,.44,glow);block(a*.61,-2.80,.13,.55,glow)}}
  }
 }
 else if(kind===11){shape(0,-.70,1.05,.55,fill);shape(0,-1.12,.88,.38,accent);for(const a of [-1,1]){shape(a*.80,-.22,.29,.30,dark);shape(a*.80,-.22,.11,.13,accent)}shape(0,-1.72,.55,.57,'#e8bf8b');shape(0,-2.04,.66,.26,fill);shape(0,-1.67,.48,.12,dark)}
 else if(kind===12){for(const a of [-1,1])for(let j=0;j<3;j++){ctx.strokeStyle=j%2?accent:dark;ctx.lineWidth=.13;ctx.beginPath();ctx.moveTo(a*.45,-.9);ctx.lineTo(a*(.9+j*.11),-1.2+j*.12+Math.sin(t*8+j)*.12);ctx.lineTo(a*(1.13+j*.07),-.15+j*.03);ctx.stroke()}shape(0,-.88,.72,.64,fill);shape(0,-1.2,.54,.35,dark);eyes(-1.22,.23);shape(0,-1.55,.20,.19,accent)}
 else if(kind===13){for(const a of [-1,1]){shape(a*.48,-.28,.29,.40,dark);ctx.strokeStyle=accent;ctx.lineWidth=.22;ctx.beginPath();ctx.moveTo(a*.40,-1.75);ctx.lineTo(a*.94,-2.22);ctx.lineTo(a*1.04,-2.65);ctx.stroke()}shape(0,-1.02,1.02,.84,fill);shape(0,-1.72,.73,.65,fill);eyes(-1.78);shape(0,-1.38,.45,.24,dark);shape(0,-.88,.25,.35,accent)}
 else if(kind===14){const drift=.09*Math.sin(t*4);for(let j=0;j<5;j++){ctx.strokeStyle=dark;ctx.lineWidth=.12;ctx.beginPath();ctx.moveTo((j-2)*.26,-.85+drift);ctx.quadraticCurveTo((j-2)*.34+Math.sin(t*5+j)*.15,-.42,(j-2)*.25,-.12+drift);ctx.stroke()}shape(0,-1.35+drift,1.04,.84,fill);for(let j=0;j<5;j++)shape((j-2)*.29,-1.91+Math.abs(j-2)*.14+drift,.13,.15,accent);eyes(-1.28+drift);shape(0,-1.02+drift,.15,.06,dark)}
 else if(kind===4){shape(0,-.83,1.04,.94,fill);shape(0,-.47,.63,.32,accent);eyes(-1.08);shape(0,-.85,.16,.06,dark)}
 else if(kind===3){shape(0,-1.12,.95,.71,fill);for(const side of [-1,1]){shape(side*.97,-1.1,.45,.25,dark);shape(side*.97,-1.28,.34,.095,accent)}shape(0,-1.15,.66,.32,dark);shape(0,-1.15,.27,.22,accent);shape(0,-.43,.30,.16,accent)}
 else if(kind===1){for(const side of [-1,1])shape(side*.5,-.19+side*(life.stride*.15+locomotion.stride*.24),.22,.32,dark);shape(0,-.77,.99,.61,fill);shape(0,-1.35,.70,.62,fill);for(const side of [-1,1])shape(side*.53,-1.87,.22,.40,dark);eyes(-1.45,.29);shape(0,-1.11,.42,.22,accent);shape(0,-1.2,.16,.09,dark);for(const side of [-1,1])shape(side*.15,-1.01,.055,.075,'#fff4db')}
 else{const heavy=[2,8,9].includes(kind),width=heavy?.86:.64;for(const side of [-1,1]){shape(side*.34,-.22+side*(bob+life.stride*.11+locomotion.stride*.15),.23,.34,dark);shape(side*(width+.08),-.95,heavy?.38:.25,heavy?.48:.36,fill)}shape(0,-1,width,.80,kind===6||kind===10?dark:fill);shape(0,-1.76,heavy?.73:.79,.65,fill);eyes(-1.85);shape(0,-1.55,.18,.06,dark);if(kind===6){for(const x of [-.11,0,.11])shape(x,-1.54,.04,.055,'#fff4db')}shape(0,-.97,.34,.31,accent);
 if(kind===0)shape(-.30,-2.27,.32,.12,dark);if(kind===5||kind===8){for(const side of [-1,1])shape(side*.54,-2.29,.20,.34,accent);if(kind===5&&e.feeds){for(const side of [-1,1])shape(side*.70,-1.30,.20,.38,'#cb89ff');if(e.feeds>=2)shape(0,-2.48,.21,.33,'#f0beff')}}if(kind===6||kind===10){shape(.94,-1.1,.09,.88,dark);shape(.94,-1.95,.26,.26,accent)}if(kind===7){shape(0,-.93,.52,.51,dark);shape(0,-.93,.28,.28,accent);shape(0,-2.40,.10,.16,accent)}if(kind===9){shape(0,-.95,.91,.72,dark);shape(0,-.95,.73,.57,accent);shape(0,-.95,.33,.27,fill)}}
 if(e.feedKinds?.length){for(let i=0;i<e.feedKinds.length;i++){
  const k=e.feedKinds[i],side=i===0?-1:1,x=side*.67,y=-1.65,armor=[2,9].includes(k),energy=[3,6,10].includes(k);
  shape(x,y,.31,.43,'#34243d');
  if(armor){ctx.fillStyle='#78c4ec';ctx.fillRect(x-.25,y-.36,.50,.72);ctx.fillStyle='#e3f8ff';ctx.fillRect(x-.19,y-.27,.38,.12)}
  else if(energy){ctx.fillStyle='#66ffda';ctx.beginPath();ctx.moveTo(x,y-.55);ctx.lineTo(x+.29,y);ctx.lineTo(x,y+.38);ctx.lineTo(x-.29,y);ctx.closePath();ctx.fill()}
  else{ctx.fillStyle='#ffce7c';ctx.beginPath();ctx.moveTo(x-side*.20,y+.18);ctx.lineTo(x+side*.29,y-.58);ctx.lineTo(x+side*.14,y+.22);ctx.closePath();ctx.fill()}
 }}
 ctx.restore();
}

// V2.4.3: cosmetic event sidecar. Never advances combat RNG.
const impactRuns=new WeakMap();
function impactRun(a){
 let r=impactRuns.get(a);if(!r){r={hits:[],deaths:[],milestone:null,shakeAt:-Infinity};impactRuns.set(a,r)}return r;
}
function impactColor(weapon){return weapon===2?'#ce9bff':weapon===6?'#8ee5ff':weapon===7?'#a8aaff':weapon===8?'#80ffd7':'#ffcb83'}
function recordCombatImpact(a,e,weapon,charged=false,presentation=null){
 if(!a||!e||e.z>.85&&!e.boss)return;
 const heavy=charged||weapon===4||weapon===8,magic=weapon===2||weapon===6||weapon===7;
 const q=presentation?.visualQuality||0,rank=weaponPresentationTier(q,presentation?.visualLevel).rank;
 if(!heavy&&!magic&&q<2&&!rank)return;
 const r=impactRun(a),t=a.t,style=heavy?'heavy':weapon===6?'ice':weapon===7?'thunder':magic?'magic':'precision',lane=Math.round(e.lane);
 if(r.hits.some(x=>x.style===style&&Math.round(x.lane)===lane&&t-x.at<.08))return;
 if(r.hits.length>=24)r.hits.shift();
 r.hits.push({at:t,lane:e.lane,z:e.z,style,color:impactColor(weapon),quality:q,rank});
 if(heavy&&t-r.shakeAt>=.28)r.shakeAt=t;
}
// V2.5.7: deterministic species-specific, cosmetic-only destruction.
const deathProfiles={
 tumble:{duration:.64,color:'#9bdf74',accent:'#ffe39b',shape:'chip',speed:1.05,sound:'kill'},
 metal:{duration:.78,color:'#a9d7ff',accent:'#70fff0',shape:'plate',speed:1.25,sound:'killMetal'},
 stone:{duration:.88,color:'#e69a62',accent:'#ffd766',shape:'rock',speed:.95,sound:'killStone'},
 jelly:{duration:.72,color:'#53f4ad',accent:'#e3ff86',shape:'drop',speed:1.15,sound:'killJelly'},
 dissolve:{duration:.86,color:'#c88bff',accent:'#71ffe5',shape:'mote',speed:.7,sound:'killDissolve'},
 arcane:{duration:.9,color:'#bca5ff',accent:'#fff3ba',shape:'rune',speed:.85,sound:'killDissolve'},
 blast:{duration:.62,color:'#ff794d',accent:'#ffe16d',shape:'spark',speed:1.55,sound:'killBlast'},
 lava:{duration:.94,color:'#ff6c38',accent:'#ffd24a',shape:'rock',speed:1.2,sound:'killStone'},
 spore:{duration:1.08,color:'#6df4ad',accent:'#d3ff63',shape:'mote',speed:.65,sound:'killDissolve'},
 boss:{duration:1.18,color:'#ffd269',accent:'#fff1b4',shape:'rock',speed:1.15,sound:'boss'},
 nest:{duration:.82,color:'#f7c763',accent:'#fff1b4',shape:'plate',speed:1,sound:'killHeavy'}
};
function deathStyle(e){return e.boss?'boss':e.nest?'nest':(['tumble','tumble','stone','metal','jelly','dissolve','arcane','blast','boss','stone','arcane','metal','metal','lava','spore'][e.kind]??'tumble')}
function deathProfile(e){return deathProfiles[deathStyle(e)]}
function deathSound(e){return e.boss?'boss':e.nest?'killHeavy':e.elite&&deathStyle(e)==='tumble'?'killHeavy':deathProfile(e).sound}
function deathBodyPose(e,age){
 const style=deathStyle(e),p=deathProfiles[style],q=Math.max(0,Math.min(1,age/p.duration)),fade=Math.max(.01,1-q*q*(3-2*q));
 if(e.boss||e.nest)return {scale:elasticDeath(age,true),width:1,height:1,lift:0,tilt:0,duration:1.65};
 const pop=Math.sin(Math.min(1,q*4)*Math.PI),air=Math.sin(Math.PI*q);
 return {scale:fade,width:style==='jelly'?1+.45*pop:style==='dissolve'||style==='spore'?1-.4*q:1+.08*pop,height:style==='jelly'?1-.35*pop:style==='dissolve'||style==='spore'?1+.18*air:1-.15*q,lift:style==='spore'||style==='arcane'||style==='dissolve'?.5*q:style==='metal'||style==='blast'?.30*air:.10*air,tilt:style==='metal'||style==='tumble'||style==='stone'||style==='lava'?-.65*q:0,duration:p.duration}
}
function deathVisualEvents(a,time,quality='medium'){
 const r=impactRuns.get(a);if(!r)return [];
 const limit=quality==='low'||a.enemies.length>100?4:quality==='high'&&a.enemies.length<45?12:8;
 const major=[],regular=[];
 for(let i=r.deaths.length-1;i>=0;i--){const f=r.deaths[i],age=time-f.at;if(age<0||age>=f.duration)continue;if(f.major)major.push(f);else if(regular.length<limit)regular.push(f)}
 major.sort((x,y)=>Number(y.style==='boss')-Number(x.style==='boss'));return major.slice(0,2).concat(regular);
}
function deathFragment(f,index,count,q){
 const p=deathProfiles[f.style],theta=index*Math.PI*2/count+f.seed,rad=(.28+q*p.speed)*(.65+.35*Math.sin(index*2.1+f.seed)**2),up=Math.sin(Math.PI*Math.min(1,q*1.15));
 const size=Math.max(.012,(.10+.035*(index%3))*(1-q)**.8)*(f.major?1.4:1);
 return {x:Math.cos(theta)*rad,y:(p.shape==='mote'||p.shape==='rune'?.35+q*1.3:.12+up*(.50+.16*(index%4)))*(f.major?1.35:1),z:Math.sin(theta)*rad*.7,size,angle:theta+q*5,color:index%3===0?p.accent:f.color}
}
function recordCombatDeath(a,e){
 if(!a||!e)return;
 const r=impactRun(a),t=a.t;
 const style=deathStyle(e),p=deathProfiles[style],major=Boolean(e.boss||e.nest||e.elite||e.mutation==='巨型');
 if(r.deaths.length>=32){const i=r.deaths.findIndex(x=>!x.major);if(i<0&&!major)return;const j=i>=0?i:r.deaths.findIndex(x=>x.style!=='boss');if(j<0&&style!=='boss')return;r.deaths.splice(j<0?0:j,1)}
 r.deaths.push({at:t,lane:e.lane,z:e.z,style,major,duration:p.duration,seed:(e.lane*1.7+e.z*13+t*7),color:e.themeColor||(e.boss?p.color:chibiPalette[e.kind]?.[0]||p.color)});
 if(e.boss)recordCombatMilestone(a,'boss',e.themeColor||'#ffd269',e.lane,e.z);
}
function recordCombatMilestone(a,style,color,lane=a.x,z=.075){
 const r=impactRun(a),old=r.milestone,t=a.t,priority=style==='boss'?3:style==='fusion'?2:1;
 if(old&&t-old.at<old.duration&&old.priority>priority)return;
 r.milestone={at:t,style,color,lane,z,priority,duration:style==='boss'?.95:style==='fusion'?.85:.55};
}
function combatShake(a,time){
 const age=time-(impactRuns.get(a)?.shakeAt??-Infinity);
 return age>=0&&age<.28?.026*Math.sin(age*42)*Math.exp(-age*13)*(1-age/.28):0;
}
function elasticImpact(age,strength=.5){
 if(!Number.isFinite(age)||age<0||age>=.28)return 0;
 const x=age/.28,s=Math.max(0,Math.min(1,strength));
 return s*(x<.24?Math.sin(x/.24*Math.PI/2):Math.cos((x-.24)/.76*Math.PI*1.5)*(1-x)**1.3);
}
function elasticDeath(age,boss=false){
 if(!Number.isFinite(age)||age<0)return 1;
 if(boss)return Math.max(.01,1-Math.max(0,Math.min(1,(age-1.05)/.59))**2);
 const x=Math.min(1,age/.58);
 return Math.max(.01,(1+.13*Math.sin(Math.min(1,x*3)*Math.PI))*(1-x*x*(3-2*x)));
}
function impactBudget(quality,enemies){return quality==='low'||enemies>100?6:quality==='high'&&enemies<45?16:10}
function drawCombatFeedback(ctx,P,a,quality='medium',worldPieces=false){
 const r=impactRuns.get(a);if(!r)return;
 const budget=impactBudget(quality,a.enemies.length),t=a.t;
 function paint(f,duration,major=false){
  const age=t-f.at;if(age<0||age>=duration)return false;
  const p=P(f.lane,f.z,major&&f.style!=='boss'?.15:.65);
  if(p.visible===false||!Number.isFinite(p.x+p.y+p.k))return false;
  const q=age/duration,base=Math.max(8,Math.min(60,28*p.k))*(1+.10*(f.quality||0)+.045*(f.rank||0)),radius=base*(.6+q*(major?3.5:1.8)),alpha=(1-q)*(.75+.25*Math.sin(q*Math.PI));
  ctx.save();ctx.globalAlpha=alpha;ctx.strokeStyle=f.color;ctx.fillStyle=f.color;ctx.lineWidth=major?2.5:1.8;
  const ring=(rx,ry)=>{ctx.beginPath();ctx.ellipse(p.x,p.y,rx,ry,0,0,Math.PI*2);ctx.stroke()};
  ring(radius,radius*(f.style==='heavy'||major?.40:.76));
  if(f.quality>=2){ctx.strokeStyle=weaponTierColors[f.quality];ctx.lineWidth=2;ring(radius*.72,radius*.36);ctx.strokeStyle=f.color}
  if(major||f.style==='heavy'){ctx.globalAlpha=alpha*.55;ring(radius*.68,radius*.27);ctx.globalAlpha=alpha}
  const count=major?8:quality==='low'?3:5;
  for(let i=0;i<count;i++){
   const angle=i*Math.PI*2/count+(f.style==='thunder'?q*.8:0),x=p.x+Math.cos(angle)*radius,y=p.y+Math.sin(angle)*radius*.62;
   ctx.save();ctx.translate(x,y);ctx.rotate(angle+q*2);
   const size=Math.max(1.2,(1-q)*base*(major?.19:.12));
   if(f.style==='pop'){ctx.beginPath();ctx.arc(0,0,size,0,Math.PI*2);ctx.fill()}
   else{ctx.beginPath();ctx.moveTo(-size,0);ctx.lineTo(0,-size*.65);ctx.lineTo(size,0);ctx.lineTo(0,size*.65);ctx.closePath();ctx.fill()}
   ctx.restore();
  }
  ctx.restore();return true;
 }
 if(r.milestone){if(t-r.milestone.at>=r.milestone.duration)r.milestone=null;else paint(r.milestone,r.milestone.duration,true)}
 // Independent destruction budget: hits cannot evict deaths; major milestone still owns its slot.
 let kept=0;for(const f of r.deaths)if(t-f.at<f.duration)r.deaths[kept++]=f;r.deaths.length=kept;
 for(const f of deathVisualEvents(a,t,quality)){
  const q=(t-f.at)/f.duration,p=P(f.lane,f.z,.8),profile=deathProfiles[f.style];
  if(p.visible===false||!Number.isFinite(p.x+p.y+p.k))continue;
  const base=Math.max(10,Math.min(60,32*p.k))*(f.major?1.22:1),alpha=(1-q)*.92;
  ctx.save();ctx.globalAlpha=alpha;ctx.strokeStyle=profile.accent;ctx.lineWidth=f.major?2.5:1.5;
  // One expanding ring per kill; avoid strobing and keep the roadway readable.
  if(q<.55){const radius=base*(.34+q*2.2);ctx.beginPath();ctx.ellipse(p.x,p.y+base*.36,radius,radius*.34,0,0,Math.PI*2);ctx.stroke()}
  const count=quality==='low'||a.enemies.length>100?4:quality==='high'?10:7;
  for(let i=0;i<count;i++){
   if(worldPieces&&i%3!==0&&profile.shape!=='rune'&&profile.shape!=='spark')continue;
   const d=deathFragment(f,i,count,q),x=p.x+d.x*base,y=p.y-d.y*base+d.z*base*.38,sz=Math.max(1,d.size*base);
   ctx.save();ctx.translate(x,y);ctx.rotate(d.angle);ctx.fillStyle=d.color;ctx.strokeStyle=d.color;
   if(profile.shape==='drop'){ctx.scale(1+q,.8);ctx.beginPath();ctx.arc(0,0,sz,0,Math.PI*2);ctx.fill()}
   else if(profile.shape==='mote'){ctx.beginPath();ctx.arc(0,0,sz*.7,0,Math.PI*2);ctx.fill()}
   else if(profile.shape==='plate'){ctx.fillRect(-sz,-sz*.45,sz*2,sz*.9);ctx.strokeStyle=profile.accent;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-sz,-sz*.45);ctx.lineTo(sz,-sz*.45);ctx.stroke()}
   else if(profile.shape==='spark'||profile.shape==='rune'){ctx.lineWidth=Math.max(1,sz*.4);ctx.beginPath();ctx.moveTo(-sz*2,0);ctx.lineTo(sz,0);ctx.lineTo(sz*.4,-sz);ctx.stroke()}
   else{ctx.beginPath();ctx.moveTo(-sz,-sz*.5);ctx.lineTo(sz*.25,-sz);ctx.lineTo(sz,sz*.2);ctx.lineTo(-sz*.3,sz);ctx.closePath();ctx.fill()}
   ctx.restore()
  }
  ctx.restore()
 }
 let drawn=0;
 for(const [list,duration] of [[r.hits,.32]]){
  let w=0;for(const f of list)if(t-f.at<duration)list[w++]=f;list.length=w;
  for(let i=list.length-1;i>=0&&drawn<budget;i--)if(paint(list[i],duration))drawn++;
 }
}


// Single reward reveal; localized, no full-screen flash or new particle/RNG state.
function drawRewardReveal(ctx,P,r,t,quality){
 const p=P(r.lane,r.z,.45),age=t-r.at;if(age<0||p.visible===false||!Number.isFinite(p.x+p.y+p.k))return;
 const legend=r.style==='legend',q=Math.min(1,age/(r.until-r.at)),alpha=(1-q)*Math.min(1,.35+age*7),radius=Math.max(9,Math.min(40,24*p.k))*(.65+q*(legend?3.1:1.65));
 ctx.save();ctx.globalAlpha=alpha;ctx.strokeStyle=r.color;ctx.fillStyle=r.color;ctx.lineWidth=legend?2.6:1.6;
 for(let j=0;j<(legend?3:1);j++){const size=radius*(1+j*.21);ctx.beginPath();ctx.ellipse(p.x,p.y,size,size*.52,0,0,Math.PI*2);ctx.stroke()}
 const n=quality==='low'?4:legend?10:6;
 for(let j=0;j<n;j++){const a=j*Math.PI*2/n+q*.5,x=p.x+Math.cos(a)*radius,y=p.y+Math.sin(a)*radius*.55-q*14,sz=Math.max(1,(legend?4:2.6)*(1-q));ctx.beginPath();ctx.moveTo(x,y-sz);ctx.lineTo(x+sz,y);ctx.lineTo(x,y+sz);ctx.lineTo(x-sz,y);ctx.closePath();ctx.fill()}
 ctx.restore();
}
function drawWeaponQuality(ctx,P,a,color){
 if(!a.quality)return;
 const p=P(a.x,.045,.12);if(p.visible===false||!Number.isFinite(p.x+p.y+p.k))return;
 const r=Math.max(12,Math.min(42,21*p.k));ctx.save();ctx.strokeStyle=color;ctx.globalAlpha=.65;ctx.lineWidth=1.6;
 // A small quality-coded ground badge, not a change to weapon/element projectile colors.
 ctx.beginPath();ctx.ellipse(p.x,p.y,r,r*.28,0,0,Math.PI*2);ctx.stroke();
 if(a.quality>=3){ctx.globalAlpha=.4;ctx.beginPath();ctx.ellipse(p.x,p.y,r*1.22,r*.34,0,0,Math.PI*2);ctx.stroke()}
 ctx.restore();
}


// Distinct route/hero silhouettes in one bounded ground sigil. No combat state or RNG.
function drawRunIdentity(ctx,P,a,routes,quality){
 const p=P(a.x,.045,.18);if(p.visible===false||!Number.isFinite(p.x+p.y+p.k))return;
 let route=-1,points=1;for(let i=0;i<6;i++)if((a.buildPoints?.[i]||0)>points){route=i;points=a.buildPoints[i]}
 const r=Math.max(15,Math.min(39,24*p.k)),t=a.t;
 if(route>=0){
  ctx.save();ctx.strokeStyle=routes[route].color;ctx.globalAlpha=.58;ctx.lineWidth=1.6;
  const count=[4,6,6,3,4,8][route],spin=route===1||route===5?t*.8:0;
  for(let i=0;i<count;i++){const angle=i*Math.PI*2/count+spin,x=Math.cos(angle)*r,y=Math.sin(angle)*r*.36;
   ctx.beginPath();ctx.moveTo(p.x+x*.78,p.y+y*.78);ctx.lineTo(p.x+x,p.y+y);
   if(route===1||route===5)ctx.lineTo(p.x+x*.93+3,p.y+y*.93-3);
   else if(route===2||route===4)ctx.lineTo(p.x+x*.85-3,p.y+y*.85-3);
   ctx.stroke()}
  ctx.restore();
 }
 // Existing hero talent status, not extra perks: short arc reflects actual charge/cooldown.
 let progress=0,color='#83e6b5';
 if(a.role===3){progress=(a.talentCharge||0)/12;color='#73bfff'}
 else if(a.role===2&&!a.fusion){progress=Math.min(1,((a.chain||0)+(a.blast||0))/3);color='#ac9cff'}
 else if(a.role===1&&a.counterUntil>a.t){progress=Math.min(1,(a.counterUntil-a.t)/3);color='#ffcf75'}
 else if(a.role===0&&a.gateRows>=3){progress=((a.gateRows-3)%3)/3;color='#58e8ca'}
 if(progress>0){ctx.save();ctx.strokeStyle=color;ctx.globalAlpha=.75;ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(p.x,p.y,r*.66,r*.24,0,Math.PI,Math.PI+Math.PI*2*progress);ctx.stroke();ctx.restore()}
 // Rare encounter marker, independent of distance and quality. At most one live hunter.
 const e=a.enemies.find(e=>e.rareHunt&&!e.dead);
 if(e){const q=P(e.lane,e.z,2.5);if(q.visible!==false&&Number.isFinite(q.x+q.y+q.k)){const d=Math.max(4,Math.min(9,8*q.k));ctx.save();ctx.fillStyle='#e6a4ff';ctx.strokeStyle='#24162d';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(q.x,q.y-d);ctx.lineTo(q.x+d,q.y);ctx.lineTo(q.x,q.y+d);ctx.lineTo(q.x-d,q.y);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore()}}
}


// V2.4.7: bounded additive poses. All clocks are visual-only; never consume combat RNG.
const lifeProfiles=[
 [.028,.035,.018,1.0], // zombie: shamble
 [.055,.018,.032,1.35], // wolf: low, fast gait
 [.016,.009,.012,.62], // rock: weight
 [.015,.035,.045,1.15], // drone: banking
 [.085,.025,.055,.85], // slime: elastic bounce
 [.043,.052,.028,1.2], // alien: side-to-side
 [.025,.018,.014,.7], // mage: deliberate
 [.055,.040,.035,1.4], // bomber: frantic steps
 [.013,.008,.012,.6], // boss: mass
 [.013,.008,.010,.6], // shield: steady
 [.018,.023,.025,.72], // healer: gentle sway
 [.025,.038,.013,1.25], [.035,.055,.024,1.4], [.022,.012,.015,.60], [.035,.048,.055,.8]
];
function lifePose(e,time,phase,moving,quality,out={}){
 const p=lifeProfiles[e.kind]||lifeProfiles[0],s=Math.sin(phase*Math.PI*2),c=Math.cos(phase*Math.PI*2);
 const warn=e.cast||e.rangedCast||(e.melee?.state==='windup'?e.melee:null),dash=e.melee?.state==='dash',recover=e.melee?.state==='recover';
 const attackAge=time-(e.lastAttack??-100),release=attackAge>=0&&attackAge<.32?Math.sin(Math.PI*attackAge/.32):0;
 const charge=warn?Math.max(0,Math.min(1,1-(warn.left??0)/Math.max(.001,warn.total??1))):0;
 const detailed=quality!=='low'||e.z<.72||warn||dash||e.boss;
 out.pitch=out.roll=out.lift=out.squash=0;out.stride=0;
 if(e.dead||e.nest)return out;
 if(e.boss){
  const age=time-(e.visualBornAt??-100);
  const intro=age>=0&&age<.9?Math.sin(Math.PI*age/.9)*(1-age/.9):0;
  if(intro>0&&!warn&&!dash&&!e.impact){out.pitch=-.13*intro;out.lift=.06*intro;out.squash=.035*intro;}
  return out;
 }
 if(warn){out.pitch=-(e.kind===6||e.kind===10?.09:.065)*charge;out.squash=(e.kind===3?.025:-.045)*charge;out.lift=(e.kind===3||e.kind===6?.035:0)*charge;return out}
 if(dash){out.pitch=.06;out.squash=-.035;return out}
 if(e.impact||recover){out.pitch=.055*release;out.squash=-.045*release;return out}
 if(detailed&&release>0){out.pitch=(e.kind===6?-.055:.065)*release;out.squash=-.035*release;return out}
 if(!detailed)return out;
 const amount=moving?1:0;
 out.pitch=(e.kind===1?.035:0)*amount+c*p[2]*amount;
 out.roll=s*p[1]*amount;
 out.lift=Math.abs(s)*p[2]*amount+(1-amount)*Math.sin(time*p[3]*3)*.008;
 out.squash=s*p[0]*amount;
 out.stride=s*amount;
 return out;
}
const supportLife=new WeakMap();
function recordSupportLife(a,b,kind){
 let list=supportLife.get(a);if(!list){list=[];supportLife.set(a,list)}
 if(list.length>=12)list.shift();list.push({at:a.t,type:b.type,count:b.count,kind});
}
function drawLifeDetails(ctx,P,a,quality){
 const list=supportLife.get(a),t=a.t;
 if(list){
  let w=0;for(const f of list)if(t-f.at<.7)list[w++]=f;list.length=w;
  const n=quality==='low'?2:4;
  for(let i=Math.max(0,list.length-n);i<list.length;i++){
   const f=list[i],q=(t-f.at)/.7,side=f.type%2?1:-1,p=P(a.x+side*.34,.055,.12);
   if(p.visible===false||!Number.isFinite(p.x+p.y+p.k))continue;
   const r=Math.max(7,Math.min(24,17*p.k))*(.65+q*1.5);
   ctx.save();ctx.globalAlpha=(1-q)*.7;ctx.strokeStyle=f.kind==='in'?'#91e5bf':'#b2c9e7';ctx.lineWidth=1.5;
   ctx.beginPath();ctx.ellipse(p.x,p.y,r,r*.38,0,0,Math.PI*2);ctx.stroke();
   for(let j=0;j<3;j++){const x=p.x+side*(j+1)*r*.35,y=p.y-r*.23;ctx.beginPath();ctx.moveTo(x-side*4,y-3);ctx.lineTo(x,y);ctx.lineTo(x-side*4,y+3);ctx.stroke()}
   ctx.restore();
  }
 }

}


// V2.4.8: Canvas roadside counterpart; explicit lane clearance and quality budgets.
const worldArtColors=['#e2c18b','#bf8aff','#ff925c','#a5e9bb'];
function worldArtBudget(quality,locked=false){return quality==='low'?4:locked?8:quality==='high'?16:10}
function drawWorldRoadside(ctx,P,index,roadTime,time,quality,locked=false,active=false,entry=1){
 const c=worldArtColors[index]||worldArtColors[0],n=worldArtBudget(quality,locked),pulse=.76+.16*Math.sin(time*[1.25,2.1,1.65,.78][index]);
 ctx.save();ctx.globalAlpha=Math.max(0,Math.min(1,entry))*.82;
 for(let i=n-1;i>=0;i--){
  const side=i%2?1:-1,z=.13+((i*.137+roadTime*.05)%1.29),p=P(laneCenter+side*(laneCount/2+1.15+(i%3)*.38),z),k=Math.max(.1,p.k),x=p.x,y=p.y;
  if(p.visible===false||!Number.isFinite(x+y+k))continue;
  if(index===0){ctx.fillStyle='#536b79';ctx.fillRect(x-17*k,y-11*k,34*k,11*k);ctx.fillStyle='#81949b';ctx.fillRect(x-9*k,y-17*k,18*k,7*k);ctx.fillStyle='#273742';for(const j of [-1,1]){ctx.beginPath();ctx.arc(x+j*11*k,y,4*k,0,Math.PI*2);ctx.fill()}ctx.fillStyle=c;ctx.fillRect(x-13*k,y-7*k,6*k,2*k);}
  else if(index===1){ctx.fillStyle='#43516d';ctx.fillRect(x-2*k,y-45*k,4*k,45*k);ctx.fillStyle='#463456';ctx.fillRect(x-18*k,y-49*k,36*k,18*k);ctx.strokeStyle=c;ctx.lineWidth=Math.max(.7,1.8*k);ctx.strokeRect(x-17*k,y-48*k,34*k,16*k);ctx.fillStyle=c;ctx.globalAlpha=entry*pulse*.68;ctx.fillRect(x-11*k,y-43*k,22*k,3*k);ctx.globalAlpha=entry*.82;}
  else if(index===2){ctx.fillStyle='#77524d';ctx.beginPath();ctx.moveTo(x-17*k,y);ctx.lineTo(x-9*k,y-20*k);ctx.lineTo(x+8*k,y-26*k);ctx.lineTo(x+19*k,y);ctx.closePath();ctx.fill();ctx.strokeStyle=c;ctx.lineWidth=Math.max(.9,2.6*k);ctx.beginPath();ctx.moveTo(x-14*k,y+1*k);ctx.lineTo(x-6*k,y-4*k);ctx.lineTo(x+2*k,y+3*k);ctx.lineTo(x+16*k,y-2*k);ctx.stroke();}
  else{for(const j of [-1,0,1]){ctx.fillStyle=j===0?c:'#589b88';ctx.beginPath();ctx.moveTo(x+j*10*k-5*k,y);ctx.lineTo(x+j*10*k-3*k,y-(j===0?33:19)*k);ctx.lineTo(x+j*10*k+5*k,y-(j===0?27:15)*k);ctx.lineTo(x+j*10*k+7*k,y);ctx.closePath();ctx.fill()}}
  if(locked){ctx.strokeStyle=c;ctx.globalAlpha=entry*.38;ctx.lineWidth=Math.max(1,2*k);ctx.beginPath();ctx.moveTo(x-18*k,y+5*k);ctx.lineTo(x+18*k,y+5*k);ctx.stroke();ctx.globalAlpha=entry*.82}
 }
 // Decorative weather only outside playable lanes, no imitation of danger telegraphs.
 if(!locked){const count=quality==='low'?4:quality==='high'?14:8;ctx.strokeStyle=c;ctx.fillStyle=c;ctx.globalAlpha=active?.38:.22;
  for(let i=0;i<count;i++){const q=(time*(index<2?.9:index===2?.32:.13)+i*.173)%1,p=P((i%2?1:-1)*(2.3+(i%4)*.42),.2+(i*.193+roadTime*.025)%1.1),k=p.k;if(!Number.isFinite(p.x+p.y+k))continue;
   const y=p.y-(index<2?1-q:q)*65*k;ctx.beginPath();if(index<2){ctx.moveTo(p.x,y);ctx.lineTo(p.x+(index===1?4:2)*k,y+10*k);ctx.stroke()}else{ctx.arc(p.x+Math.sin(time+i)*3*k,y,Math.max(.7,1.8*k),0,Math.PI*2);ctx.fill()}
  }
 }
 ctx.restore();
}
// Chest motifs are secondary to the existing red/green/gold reward identity.
function drawWorldChestMark(ctx,p,index,color,scale=1){
 const k=Math.max(.6,Math.min(1.5,p.k))*scale,x=p.x,y=p.y;
 if(!Number.isFinite(x+y+k))return;
 ctx.save();ctx.strokeStyle='#182533';ctx.fillStyle=color;ctx.lineWidth=1.5*k;
 ctx.beginPath();ctx.ellipse(x,y,7*k,6*k,0,0,Math.PI*2);ctx.fill();ctx.stroke();
 ctx.strokeStyle='#182533';ctx.beginPath();
 if(index===0){ctx.moveTo(x-4*k,y-3*k);ctx.lineTo(x+4*k,y-3*k);ctx.moveTo(x-4*k,y+2*k);ctx.lineTo(x+4*k,y+2*k)}
 else if(index===1){ctx.moveTo(x-3*k,y-3*k);ctx.lineTo(x+3*k,y-3*k);ctx.lineTo(x-2*k,y+3*k);ctx.lineTo(x+4*k,y+3*k)}
 else if(index===2){ctx.moveTo(x-3*k,y+3*k);ctx.lineTo(x,y-4*k);ctx.lineTo(x+3*k,y+3*k)}
 else{ctx.moveTo(x,y-4*k);ctx.lineTo(x+4*k,y);ctx.lineTo(x,y+4*k);ctx.lineTo(x-4*k,y);ctx.closePath()}
 ctx.stroke();ctx.restore();
}


// V2.4.9: bounded ecology sidecar. Links describe real actions, not speculative buffs.
const ecologyRuns=new WeakMap();
function recordEcology(a,source,target,kind){
 let list=ecologyRuns.get(a);if(!list){list=[];ecologyRuns.set(a,list)}
 if(list.length>=24)list.shift();
 list.push({at:a.t,source,target,kind});
}
// Read-only presentation plan. Never modifies a creature, target, RNG, or simulation clock.
function fusionCuePlan(e,t,quality='medium',reduced=false){
 if(e.dead||e.boss||e.nest||e.bonusWave||(!e.feedCast&&!e.feeds))return null;
 const stage=Math.min(2,e.feeds||0),scale=e.feedVisualScale??[1,1.35,1.75][stage];
 const age=t-(e.feedEvolvedAt??-100),target=[1,1.35,1.75][stage];
 const mode=e.feedCast?'lock':age>=0&&age<.34?'burst':scale<target-1e-7?'grow':age>=0&&age<2.2?'complete':'mature';
 const progress=e.feedCast?Math.max(0,Math.min(1,1-e.feedCast.left/e.feedCast.total)):Math.max(0,Math.min(1,(scale-[1,1,1.35][stage])/Math.max(.01,target-[1,1,1.35][stage])));
 return {mode,stage,scale,target,progress,age,reduced,particles:reduced?0:quality==='low'?4:8,rich:mode!=='mature',label:mode==='lock'?'吞噬中 '+Math.round(progress*100)+'%':mode==='burst'?'融合爆发':mode==='grow'?'进化 '+Math.round(scale*100)+'%':(stage===2?'巨兽 III · ':'融合 II · ')+Math.round(target*100)+'%'};
}
function drawFusionCue(ctx,P,e,plan,options={}){
 const p=P(e.lane,e.z,.04),projected=options.body?.(e),head=projected&&projected.visible!==false&&Number.isFinite(projected.x+projected.y)?projected:P(e.lane,e.z,2.6*enemyVisualGrowth(e));
 const visible=o=>o&&o.visible!==false&&Number.isFinite(o.x+o.y);
 if(!visible(p)||!visible(head))return false;
 const width=options.width||390,height=options.height||844,unit=Math.min(width,height);
 if(p.x< -32||p.x>width+32||p.y<0||p.y>height+32)return false;
 // Contrast and minimum CSS-pixel size, rather than changing model scale or hitboxes.
 const radius=Math.max(17,Math.min(48,Math.max(1,Math.abs(p.y-head.y))*.46));
 const top=Math.min(head.y,p.y-20),centerY=(p.y+top)/2,bodyH=Math.max(20,p.y-top),x=p.x,c=plan.stage===2?'#ff91e9':'#e5adff';
 const ring=(cx,cy,rx,ry,color,alpha=1,lineWidth=2)=>{ctx.globalAlpha=alpha;ctx.strokeStyle=color;ctx.lineWidth=lineWidth;ctx.beginPath();ctx.ellipse(cx,cy,Math.max(.1,rx),Math.max(.1,ry),0,0,Math.PI*2);ctx.stroke()};
 const line=(x1,y1,x2,y2,color,w=2,alpha=1)=>{ctx.globalAlpha=alpha;ctx.strokeStyle=color;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()};
 const dot=(cx,cy,r,color,alpha=1)=>{ctx.globalAlpha=alpha;ctx.fillStyle=color;ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.fill()};
 ctx.save();ctx.globalCompositeOperation='source-over';ctx.lineCap='round';
 if(plan.rich){
  // Open brackets frame the real creature without painting over its body.
  const side=Math.max(15,Math.min(39,radius*.8)),endY=p.y+3;
  for(const d of [-1,1]){const xx=x+d*side;line(xx,top,xx-d*6,top,'#292038',5,.92);line(xx,top,xx,Math.min(top+10,endY),'#292038',5,.92);line(xx,top,xx-d*6,top,c,2.5);line(xx,top,xx,Math.min(top+10,endY),c,2.5);line(xx,endY,xx-d*6,endY,c,2.5);line(xx,endY,xx,endY-8,c,2.5)}
  ring(x,p.y,radius,radius*.32,'#271b39',.95,5);ring(x,p.y,radius,radius*.32,c,.94,2.8);
 }
 if(plan.mode==='lock'){
  const prey=e.feedCast.prey,target=P(prey.lane,prey.z,.48);
  if(visible(target)){
   const sx=target.x,sy=target.y,dy=centerY-sy,dx=x-sx,distance=Math.hypot(dx,dy),rr=Math.max(11,Math.min(26,radius*.65));
   ring(sx,sy,rr,rr*.55,'#201a34',1,5);ring(sx,sy,rr,rr*.55,'#8affde',1,2.5);
   line(sx,sy,x,centerY,'#312143',11,.95);line(sx,sy,x,centerY,'#b75cff',7,.96);line(sx,sy,x,centerY,'#f9e9ff',3,.98);
   if(!plan.reduced&&distance>4)for(let i=0;i<plan.particles;i++){const q=(plan.progress+i/plan.particles)%1;dot(sx+dx*q,sy+dy*q,2.5+(i%2),i%2?'#8affde':'#fff2af',.95)}
   // Arrowhead points toward the actual absorber even when the two models overlap.
   if(distance>8){const theta=Math.atan2(dy,dx);for(const d of [-1,1])line(x,centerY,x-Math.cos(theta+d*.55)*9,centerY-Math.sin(theta+d*.55)*9,'#fff1c0',2.4)}
  }
  ring(x,top-3,11,11,'#261c36',.95,4);
  ctx.globalAlpha=1;ctx.strokeStyle='#9cffe0';ctx.lineWidth=3;ctx.beginPath();ctx.arc(x,top-3,11,-Math.PI/2,-Math.PI/2+Math.PI*2*plan.progress);ctx.stroke();
 }else if(plan.mode==='burst'||plan.mode==='grow'||plan.mode==='complete'){
  const q=Math.max(0,Math.min(1,plan.age/1.35));
  if(!plan.reduced&&plan.age<1.35){
   const strength=1-q,spread=radius*(.65+q*.95);
   ring(x,centerY,spread,Math.max(16,bodyH*.48)*(1+q*.25),c,.95*strength,4);
   if(e.feedTrace&&plan.age<.65){const trace=P(e.feedTrace.lane,e.feedTrace.z,.48);if(visible(trace))line(trace.x,trace.y,x,centerY,'#d8a3ff',5,Math.max(0,1-plan.age/.65))}
   ring(x,p.y,radius*(1+q*.9),radius*(.32+q*.21),'#fff0a6',.85*strength,3);
   for(let i=0;i<plan.particles;i++){const a=i*Math.PI*2/plan.particles,px=x+Math.cos(a)*spread,py=centerY+Math.sin(a)*spread*.85;line(x+Math.cos(a)*spread*.72,centerY+Math.sin(a)*spread*.60,px,py,i%2?c:'#fff1b1',2.7,.85*strength);dot(px,py,2.8,i%2?'#e69aff':'#fff2b1',strength)}
  }
  // A fixed-height ruler beside the model exposes gradual growth from the real scale.
  if(plan.mode!=='complete'){
   const rx=x+radius*.86,baseline=p.y-2,rh=Math.max(25,Math.min(65,bodyH)),ratio=Math.min(1,plan.scale/plan.target);
   line(rx,baseline,rx,baseline-rh,'#261c36',6,.95);line(rx,baseline,rx,baseline-rh*ratio,'#ffe5a0',3.5,1);
   line(rx-4,baseline-rh,rx+4,baseline-rh,c,2.5);
  }
 }
 // Persistent two-tone ground halo remains after the burst; no full-screen flash.
 if(plan.stage>0){ring(x,p.y,radius*1.10,radius*.38,'#291a39',.98,5);ring(x,p.y,radius*1.10,radius*.38,plan.stage===2?'#ff9de9':'#dca6ff',.95,3);if(plan.stage===2)ring(x,p.y,radius*.80,radius*.25,'#ffe6a0',.90,2)}
 // Persistent stage identity is compact; active events use larger, high-contrast labels.
 const size=plan.rich?Math.max(14,Math.min(17,unit*.041)):13;
 const label=plan.label,half=Math.min(width*.43,label.length*size*.34+7);
 const lx=Math.max(half+3,Math.min(width-half-3,x)),ly=Math.max(size+4,Math.min(height-4,top-(plan.mode==='lock'?21:8)));
 ctx.globalAlpha=1;ctx.fillStyle='#221c35';ctx.fillRect(lx-half,ly-size-2,half*2,size+7);
 ctx.font='900 '+size+'px system-ui';ctx.textAlign='center';ctx.strokeStyle='#221c35';ctx.lineWidth=3;
 ctx.strokeText(label,lx,ly);ctx.fillStyle=plan.mode==='lock'?'#aaffdf':plan.stage===2?'#ffb0ea':'#f3d2ff';ctx.fillText(label,lx,ly);
 ctx.restore();return true
}
function drawPredatorWarnings(ctx,P,a,options={}){
 // At most two active casts by gameplay, two recent growth effects and four
 // persistent labels. Existing lane-change warnings remain unrestricted.
 let active=0,recent=0,settled=0;
 for(const e of a.enemies){if(e.dead)continue;
  if(e.huntCast){const p=P(e.lane,e.z,.04),head=P(e.lane,e.z,2.6*enemyVisualGrowth(e)),c=e.huntCast,target=P(c.to,e.z,.04);
   if(p.visible!==false&&head.visible!==false&&Number.isFinite(p.x+p.y+head.x+head.y)){
    ctx.save();ctx.strokeStyle='#ffae80';ctx.fillStyle='#ffae80';ctx.lineWidth=3;ctx.font='bold 14px system-ui';ctx.textAlign='center';
    if(target.visible!==false&&Number.isFinite(target.x+target.y)){ctx.setLineDash([4,3]);ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(target.x,target.y);ctx.stroke();ctx.setLineDash([]);ctx.beginPath();ctx.ellipse(target.x,target.y,Math.max(8,18*target.k),Math.max(3,6*target.k),0,0,Math.PI*2);ctx.stroke()}
    const q=Math.max(0,Math.min(1,1-c.left/c.total));ctx.beginPath();ctx.arc(head.x,head.y,15,-Math.PI/2,-Math.PI/2+Math.PI*2*q);ctx.stroke();ctx.strokeStyle='#152034';ctx.lineWidth=3;ctx.strokeText('换道预警',head.x,head.y-14);ctx.fillText('换道预警',head.x,head.y-14);ctx.restore();
   }
   continue;
  }
  const plan=fusionCuePlan(e,a.t,options.quality,options.reduced);if(!plan)continue;
  if(plan.mode==='lock'?active>=2:plan.rich?recent>=2:settled>=4)continue;
  if(drawFusionCue(ctx,P,e,plan,options)){if(plan.mode==='lock')active++;else if(plan.rich)recent++;else settled++}
 }
 return {active,recent,settled}
}
function ecologyMark(e){
 if(e.boss||e.nest||e.small)return null;
 return e.rareHunt?['#e6a4ff','hunt']:e.mutation==='晶化'?['#86e9ff','crystal']:e.mutation==='狂暴'?['#ff9a83','rage']:e.mutation==='巨型'?['#edc18a','giant']:e.elite?['#ffd36a','elite']:null;
}
function ecologyPriority(e){
 return e.feedCast||e.huntCast?6:e.rareHunt?5:e.feeds?4:e.mutation?4:e.rangedCast||e.melee?.state==='windup'||e.melee?.state==='dash'||e.melee?.state==='armed'?3:e.elite?2:e.squadId!=null?1:0;
}
function drawEcology(ctx,P,a,quality){
 const t=a.t,list=ecologyRuns.get(a),budget=quality==='low'?3:quality==='high'&&a.enemies.length<65?10:6;
 const visible=p=>p.visible!==false&&Number.isFinite(p.x+p.y+p.k);
 if(list){
  let w=0;for(const f of list)if(t-f.at<.52)list[w++]=f;list.length=w;
  for(let i=Math.max(0,list.length-budget);i<list.length;i++){
   const f=list[i],q=(t-f.at)/.52,A=P(f.source.lane,f.source.z,.85),B=P(f.target.lane,f.target.z,.65);
   if(q<0||f.source.dead||!visible(A)||!visible(B))continue;
   const c=f.kind==='heal'?'#9af1bb':f.kind==='shield'?'#86ddff':'#d9a3ff';
   ctx.save();ctx.strokeStyle=c;ctx.fillStyle=c;ctx.globalAlpha=(1-q)*.76;ctx.lineWidth=1.5;
   ctx.beginPath();ctx.moveTo(A.x,A.y);ctx.lineTo(B.x,B.y);ctx.stroke();
   const phase=f.kind==='feed'?1-q:q,x=A.x+(B.x-A.x)*phase,y=A.y+(B.y-A.y)*phase;
   ctx.beginPath();ctx.arc(x,y,3.2*(1-q)+1,0,Math.PI*2);ctx.fill();ctx.restore();
  }
 }
 // Limit all marks together. Prioritize rare variants and active attack cues.
 const candidates=[];
 for(const e of a.enemies){if(e.dead||e.boss||e.nest||e.z>1.12)continue;const priority=ecologyPriority(e);if(!priority)continue;
  let at=candidates.length;while(at>0&&(priority>candidates[at-1][0]||priority===candidates[at-1][0]&&e.z<candidates[at-1][1].z))at--;
  if(at<budget){candidates.splice(at,0,[priority,e]);if(candidates.length>budget)candidates.pop()}
 }
 for(const [,e] of candidates){
  const p=P(e.lane,e.z,.04);if(!visible(p))continue;
  const r=Math.max(6,Math.min(17,20*p.k)),mark=ecologyMark(e);
  ctx.save();ctx.globalAlpha=.8;ctx.lineWidth=1.5;
  if(mark){
   const [color,style]=mark;ctx.strokeStyle=color;ctx.fillStyle=color;
   // Short ground-side chevrons, not an extra hazard telegraph.
   for(const side of [-1,1]){const x=p.x+side*r,y=p.y;ctx.beginPath();ctx.moveTo(x-side*4,y-4);ctx.lineTo(x,y);ctx.lineTo(x-side*4,y+4);ctx.stroke()}
   if(style==='crystal'||style==='hunt'){ctx.beginPath();ctx.moveTo(p.x,p.y-8);ctx.lineTo(p.x+4,p.y-4);ctx.lineTo(p.x,p.y);ctx.lineTo(p.x-4,p.y-4);ctx.closePath();ctx.fill()}
   else if(style==='rage'){ctx.beginPath();ctx.moveTo(p.x-3,p.y);ctx.lineTo(p.x+2,p.y-6);ctx.lineTo(p.x-1,p.y-6);ctx.stroke()}
   else if(style==='giant'){ctx.beginPath();ctx.moveTo(p.x-r,p.y+4);ctx.lineTo(p.x+r,p.y+4);ctx.stroke()}
  }
  if(e.squadId!=null){ctx.strokeStyle='#a9bcd7';ctx.globalAlpha=.6;ctx.beginPath();ctx.moveTo(p.x-4,p.y+6);ctx.lineTo(p.x+4,p.y+6);ctx.stroke()}
  if(e.rangedCast||e.melee?.state==='windup'){
   const cast=e.rangedCast||e.melee,q=Math.max(0,Math.min(1,1-cast.left/Math.max(.001,cast.total)));
   ctx.strokeStyle=e.kind===6?'#d4a2ff':e.kind===3?'#86d8ff':'#ffb18d';ctx.globalAlpha=.82;
   ctx.beginPath();ctx.ellipse(p.x,p.y,r*.65,r*.24,0,Math.PI,Math.PI+Math.PI*2*q);ctx.stroke();
  }
  ctx.restore();
 }
}


// One persistent hero-specific sigil plus brief awakening accent, no simulation RNG.
function drawHeroEpic(ctx,P,a,color,quality){
 const p=P(a.x,.045,.1);if(p.visible===false||!Number.isFinite(p.x+p.y+p.k))return;
 const r=Math.max(14,Math.min(38,26*p.k)),n=[4,3,6,4][a.role]||4,age=a.t-(a.heroEpicAt??-100),pulse=age>=0&&age<1.2?1-age/1.2:0;
 ctx.save();ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=2;ctx.globalAlpha=.65;
 for(let i=0;i<n;i++){
  const angle=i*Math.PI*2/n+(a.role===2?a.t*.45:0),x=p.x+Math.cos(angle)*r,y=p.y+Math.sin(angle)*r*.34;
  ctx.beginPath();ctx.moveTo(x-3,y);ctx.lineTo(x,y-4);ctx.lineTo(x+3,y);ctx.lineTo(x,y+4);ctx.closePath();ctx.fill()
 }
 if(pulse>0&&quality!=='low'){ctx.globalAlpha=pulse*.7;ctx.beginPath();ctx.ellipse(p.x,p.y,r*(1.3-pulse*.3),r*.4,0,0,Math.PI*2);ctx.stroke()}
 ctx.restore();
}


// V2.6.3: shared crowd presentation, never modifies enemies or simulation.
// Actual source and destination, projected by the same world camera as the hunter.
function drawHunterBlinks(ctx,P,a){
 const ring=(p,r,color,alpha)=>{ctx.globalAlpha=alpha;ctx.strokeStyle=color;ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(p.x,p.y,r,r*.35,0,0,Math.PI*2);ctx.stroke()};
 const valid=p=>p.visible!==false&&Number.isFinite(p.x+p.y+p.k);
 ctx.save();
 for(const e of a.enemies){if(e.dead||!e.blinkCast)continue;const c=e.blinkCast,p=P(c.to,e.z,.03),q=P(e.lane,e.z,.03);if(!valid(p)||!valid(q))continue;
  const r=Math.max(10,30*p.k),progress=Math.max(0,Math.min(1,1-c.left/c.total));
  ring(p,r,'#f3a1ff',.95);ring(p,r*(.5+progress*.5),'#ffdf9c',.8);
  ctx.globalAlpha=.65;ctx.strokeStyle='#e4aaff';ctx.setLineDash?.([5,5]);ctx.beginPath();ctx.moveTo(q.x,q.y);ctx.lineTo(p.x,p.y);ctx.stroke();ctx.setLineDash?.([]);
  ctx.globalAlpha=1;ctx.font='bold 11px system-ui';ctx.textAlign='center';ctx.strokeStyle='#17212a';ctx.lineWidth=3;ctx.strokeText('闪现落点',p.x,p.y-r*.5-5);ctx.fillStyle='#ffd6ff';ctx.fillText('闪现落点',p.x,p.y-r*.5-5);
 }
 for(const e of [...(a.blinkEffects??[]),...(a.playerBlinkFX?[a.playerBlinkFX]:[])]){const age=(a.t-e.at)/e.duration;if(age<0||age>=1)continue;const p=P(e.from,e.z,.03),q=P(e.to,e.z,.03),top=P(e.to,e.z,1.8);if(!valid(p)||!valid(q)||!valid(top))continue;
  const r=Math.max(10,30*q.k),alpha=1-age,c=e.color??'#edb8ff';ring(p,r*(1+age),e.player?c:'#b692ff',alpha*.85);ring(q,r*(.6+age),c,alpha);
  ctx.globalAlpha=alpha*.8;ctx.strokeStyle=e.player?c:'#e3b2ff';ctx.lineWidth=Math.max(2,5*q.k);ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke();
  ctx.globalAlpha=alpha*.9;ctx.strokeStyle='#fff1ff';ctx.lineWidth=Math.max(1.5,3*q.k);ctx.beginPath();ctx.moveTo(q.x,q.y);ctx.lineTo(top.x,top.y);ctx.stroke();
 }
 ctx.restore();
}
function crowdAttack(e){return e.rangedCast??(e.melee&&['windup','armed','dash'].includes(e.melee.state)?e.melee:null)}
function crowdRole(e){
 if(e.boss||e.nest)return 6;
 if(crowdAttack(e)||e.cast||e.impact)return 5;
 if(e.kind===10||e.kind===9||e.shield>0||e.kind>=11)return 4;
 if(e.elite||e.mutation||e.rareHunt)return 3;
 return 0;
}
function crowdHealthTargets(a,quality='medium'){
 const dense=a.enemies.length>=(quality==='low'?24:quality==='high'?56:40);
 if(!dense)return null;
 const picks=new Set(),regular=battleLanes.map(()=>[]),limit=quality==='low'?2:quality==='high'?5:3;
 for(const e of a.enemies){
  if(e.dead||e.z>1.65)continue;
  if(crowdRole(e)>=3){picks.add(e);continue}
  if(e.z>.85)continue;
  const lane=laneIndex(e.lane),list=regular[lane];
  let i=list.length;while(i>0&&e.z<list[i-1].z)i--;
  if(i<limit){list.splice(i,0,e);if(list.length>limit)list.pop()}
 }
 for(const list of regular)for(const e of list)picks.add(e);
 return picks;
}
function crowdGroups(enemies){
 const groups=new Map();
 for(const e of enemies){if(e.dead||e.boss||e.squadId==null||e.z>1.2)continue;
  let group=groups.get(e.squadId);
  if(!group){group={id:e.squadId,front:e,back:e,count:0,name:e.epochName||'协同编队',color:e.epochColor||'#a9c8df'};groups.set(e.squadId,group)}
  group.count++;if(e.z<group.front.z)group.front=e;if(e.z>group.back.z)group.back=e;
 }
 return [...groups.values()].filter(g=>g.count>=2).sort((a,b)=>a.front.z-b.front.z).slice(0,2);
}
function crowdLaneWarnings(enemies){
 const lanes=battleLanes.map(()=>null);
 for(const e of enemies){if(e.dead)continue;const cast=crowdAttack(e);if(!cast||!Number.isFinite(cast.lane))continue;
  const lane=laneIndex(cast.lane),left=Math.max(0,Number.isFinite(cast.left)?cast.left:0),old=lanes[lane];
  if(!old)lanes[lane]={lane:lane-1,count:1,left};
  else{old.count++;old.left=Math.min(old.left,left)}
 }
 return lanes.filter(Boolean);
}
function drawCrowdFormations(ctx,P,a,quality){
 for(const group of crowdGroups(a.enemies)){
  const A=P(group.front.lane,group.front.z,.03),B=P(group.back.lane,group.back.z,.03);
  if(A.visible===false||B.visible===false||!Number.isFinite(A.x+A.y+A.k+B.x+B.y+B.k))continue;
  const side=A.x<=B.x?1:-1,offset=Math.max(7,Math.min(17,18*A.k));
  ctx.save();ctx.globalAlpha=.78;ctx.strokeStyle=group.color;ctx.fillStyle=group.color;ctx.lineWidth=1.5;
  ctx.beginPath();ctx.moveTo(A.x,A.y);ctx.lineTo(A.x+side*offset,A.y);ctx.lineTo(B.x+side*offset,B.y);ctx.lineTo(B.x,B.y);ctx.stroke();
  ctx.font='bold 10px system-ui';ctx.textAlign='center';ctx.strokeStyle='#142331';ctx.lineWidth=3;
  const label=group.name+' ×'+group.count;ctx.strokeText(label,A.x,A.y+14);ctx.fillText(label,A.x,A.y+14);ctx.restore();
 }
}
// Monster Epoch: only annotations and local entry rings; never delay gameplay.
function bossEpochArrival(e,t){
 if(!e.bossArt||e.dead||!e.boss)return 0;
 const born=t-(e.visualBornAt??-100),arena=e.fixed&&e.z<=.520001?e.bossAge??100:100;
 const age=Math.min(born,arena);
 return age>=0&&age<1.45?Math.sin(Math.PI*age/1.45):0;
}
function drawMonsterEpoch(ctx,P,a,quality='medium'){
 let bosses=0;
 for(const e of a.enemies){
  if(e.dead)continue;
  if(e.boss&&bosses<2){
   const strength=bossEpochArrival(e,a.t);if(strength<=0)continue;
   const p=P(e.lane,e.z,.08);if(p.visible===false||!Number.isFinite(p.x+p.y+p.k))continue;
   bosses++;const r=Math.max(16,Math.min(85,64*p.k))*(1+.28*strength),color=e.themeColor||'#8ae8ff';
   ctx.save();ctx.globalAlpha=.20+.55*strength;ctx.strokeStyle=color;ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(p.x,p.y,r,r*.36,0,0,Math.PI*2);ctx.stroke();
   const n=quality==='low'?4:8;
   for(let j=0;j<n;j++){const theta=j*Math.PI*2/n+a.t*.7,x=Math.cos(theta)*r,y=Math.sin(theta)*r*.36;ctx.beginPath();ctx.moveTo(p.x+x*.85,p.y+y*.85);ctx.lineTo(p.x+x,p.y+y);ctx.lineTo(p.x+x*.95+4,p.y+y*.95-4);ctx.stroke()}
   ctx.restore();
  }

 }
}

// REBIRTH IV: identity silhouette drawn with the same normalized pose in Canvas fallback.
function drawHeroIdentity2d(ctx,role,x,y,k,quality='medium',tier=0){
 ctx.save();ctx.translate(x,y);ctx.scale(k,k);const low=quality==='low';
 const box=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)},dot=(x,y,r,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()},line=(x1,y1,x2,y2,c,w)=>{ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()};
 if(role===0){box(-10,-21,20,17,'#163547');box(-8,-19,16,11,'#38ecd1');box(-6,-17,12,3,'#9cfff1');dot(-13,-30,4,'#38ecd1');dot(13,-30,4,'#38ecd1');if(!low){box(-6,-10,3,3,'#9cfff1');box(3,-10,3,3,'#9cfff1')}}
 else if(role===1){box(-15,-23,30,12,'#252734');line(-12,-22,-8,-7,'#f5bb50',2.5);line(12,-22,8,-7,'#f5bb50',2.5);box(-4,-17,8,6,'#f5bb50');if(!low)box(-6,-7,12,2,'#fff0b0')}
 else if(role===2){line(-8,-19,-16,6,'#d8c3ff',5);line(8,-19,16,6,'#d8c3ff',5);line(-9,0,10,-26,'#95f6e6',4);dot(0,-42,4,'#95f6e6');if(!low){line(-15,4,-17,12,'#95f6e6',2);line(15,4,17,12,'#95f6e6',2)}}
 else{box(-17,-25,10,12,'#37bfff');box(7,-25,10,12,'#37bfff');box(-10,-22,20,18,'#244d79');dot(0,-13,6,'#37bfff');box(-12,-16,5,16,'#ffb44c');box(7,-16,5,16,'#ffb44c');if(!low){dot(-9,0,2,'#37bfff');dot(9,0,2,'#37bfff')}}
 if(tier===1||tier===2){const c=tier===2?'#fff1ae':['#9cfff1','#fff0b0','#95f6e6','#ffb44c'][role];line(-10,-23,-14,-9,c,2);line(10,-23,14,-9,c,2);dot(0,-15,tier===2?4:3,c);if(tier===2){line(-9,-5,0,-1,c,2);line(0,-1,9,-5,c,2)}}
 ctx.restore()
}
