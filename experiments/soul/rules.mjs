function clamp(v,a,b){return Math.max(a,Math.min(b,v))}

function createRound(seed=12777){
 let rand=seed>>>0;const rng=()=>((rand=(Math.imul(rand,1664525)+1013904223)>>>0)/4294967296),plan=[];let id=0;
 const put=(at,lane,kind)=>plan.push({id:++id,at,lane,kind});
 for(let at=1;at<12;at+=1.45)put(at,Math.floor(rng()*4)-1,0);
 for(let at=12;at<29;at+=2.05){const l=Math.floor(rng()*4)-1;put(at,l,0);put(at+.35,(l+2)%4-1,at>18?1:0);if(at>22)put(at+.7,(l+3)%4-1,0)}
 for(let at=29;at<43;at+=1.95){const l=Math.floor(rng()*4)-1;put(at,l,1);put(at+.32,(l+2)%4-1,0);put(at+.64,(l+3)%4-1,0)}
 put(43,0,2);
 for(let at=44;at<56;at+=1.9){put(at,-1,0);put(at+.3,2,0);if(at>48)put(at+.6,1,1)}
 plan.sort((a,b)=>a.at-b.at);
 return {seed,plan,next:0,t:0,lane:0,x:0,blinkAt:0,fireAt:0,energy:0,castAt:-100,impactAt:Infinity,defense:10,maxDefense:10,enemies:[],kills:0,breaches:0,casts:0,shots:0,bossDead:false,result:null,events:[],maxLive:0}
}

function moveLane(s,target){if(s.result||!Number.isFinite(target))return false;target=clamp(Math.round(target),-1,2);let d=target-s.lane;if(!d)return false;if(Math.abs(d)>1){if(s.t>=s.blinkAt){s.blinkAt=s.t+8;s.events.push({type:'blink',from:s.lane,to:target,t:s.t});s.lane=target;return true}target=s.lane+Math.sign(d)}s.lane=target;return true}

function castThunder(s){if(s.result||s.energy<100||s.t-s.castAt<2.18)return false;s.energy=0;s.castAt=s.t;s.impactAt=s.t+.62;s.casts++;s.events.push({type:'cast',t:s.t});return true}

function hit(s,e,damage,thunder=false){if(e.dead)return;e.hp-=damage;e.hitAt=s.t;s.events.push({type:'hit',id:e.id,lane:e.lane,z:e.z,kind:e.kind,t:s.t,thunder});if(e.hp<=0){e.dead=true;s.kills++;if(!thunder)s.energy=Math.min(100,s.energy+(e.kind===1?18:12));if(e.kind===2)s.bossDead=true;s.events.push({type:'kill',id:e.id,lane:e.lane,z:e.z,kind:e.kind,t:s.t,thunder})}}

function step(s,dt){
 if(s.result)return;dt=clamp(dt,0,1/60);s.t=Math.min(60,s.t+dt);s.x+=(s.lane-s.x)*Math.min(1,dt*18);
 while(s.next<s.plan.length&&s.plan[s.next].at<=s.t){const p=s.plan[s.next++],hp=[3,6,42][p.kind];s.enemies.push({...p,z:1,hp,max:hp,hitAt:-100,dead:false});s.events.push({type:'spawn',id:p.id,kind:p.kind,lane:p.lane,t:s.t})}
 if(s.t>=s.impactAt){s.impactAt=Infinity;let n=0;for(const e of s.enemies)if(!e.dead){n++;hit(s,e,e.kind===2?18:e.hp,true)}s.events.push({type:'impact',count:n,t:s.t})}
 if(s.t>=s.fireAt){s.fireAt=s.t+.24;const target=s.enemies.filter(e=>!e.dead&&e.lane===s.lane).sort((a,b)=>a.z-b.z)[0];s.shots++;s.events.push({type:'shot',lane:s.lane,z:target?.z??1,t:s.t});if(target)hit(s,target,1)}
 for(const e of s.enemies)if(!e.dead){e.z-=dt*[.117,.099,.076][e.kind];if(e.z<=.045){e.dead=true;s.defense=Math.max(0,s.defense-[1,2,5][e.kind]);s.breaches++;s.events.push({type:'breach',lane:e.lane,z:.045,kind:e.kind,t:s.t})}}
 s.enemies=s.enemies.filter(e=>!e.dead);s.maxLive=Math.max(s.maxLive,s.enemies.length);
 if(s.defense<=0||s.t>=60){s.result=s.defense>0&&s.bossDead?'win':'lose';s.events.push({type:'end',t:s.t,result:s.result})}
}
export {createRound,moveLane,castThunder,step};
