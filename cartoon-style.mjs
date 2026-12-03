// Unit chamfered prism: 8 side faces and two flat caps, 28 triangles.
// Only city facades use this mesh; roads and collision geometry remain unchanged.
export function chamferedFacade(cut = .075) {
  const c = Math.max(.001, Math.min(.24, cut)), a=.5;
  const points=[[-a,-a+c],[-a+c,-a],[a-c,-a],[a,-a+c],[a,a-c],[a-c,a],[-a+c,a],[-a,a-c]];
  const positions=[];
  const vertex=(i,y)=>positions.push(points[i][0],y,points[i][1]);
  for(let i=0;i<8;i++) {
    const j=(i+1)%8;
    vertex(i,-a);vertex(i,a);vertex(j,a);
    vertex(i,-a);vertex(j,a);vertex(j,-a);
  }
  for(let i=1;i<7;i++) {
    vertex(0,a);vertex(i+1,a);vertex(i,a);
    vertex(0,-a);vertex(i,-a);vertex(i+1,-a);
  }
  return new Float32Array(positions);
}

export function softenActorMaterial(material) {
  if (material.isMeshStandardMaterial) {
    material.roughness=Math.max(material.roughness,.74);
    material.metalness=Math.min(material.metalness,.22);
  }
  return material;
}

export function allowBloom(quality, enabled, pressure) {
  return quality !== 'low' && enabled !== false && pressure >= .92;
}

// Procedural body motion stays on the visual frame clock, even when bones are throttled.
export function bodyPoseTargets(motion, phase, charge, release, dashing, dead, out={}) {
  const moving=!dead&&(motion==='walk'||motion==='run'||motion==='crawl');
  const stride=moving?Math.sin(phase*Math.PI*2):0;
  out.pitch=dead?0:moving?(dashing?.17:.065)+Math.abs(stride)*.024:-charge*.12+release*.16;
  out.roll=stride*.022;out.lift=dead?0:Math.abs(stride)*.018+charge*.07;out.squash=1-Math.max(0,-stride)*.014;
  return out;
}

// Phase starts at impact, not at the global clock. Smoothly approaches zero.
export function impactCameraOffset(age, previous, dt) {
  const t=Math.max(0,age), target=Number.isFinite(t)&&t<.35 ? .045*Math.sin(t*34)*Math.exp(-t*12)*(1-t/.35) : 0;
  return previous+(target-previous)*(1-Math.exp(-Math.max(0,dt)*24));
}

// Visual gait clock: integrate distance instead of multiplying global time by current speed.
// The same state survives far/near swaps; no effect on simulation or collision.
export function advanceEnemyGait(gait, worldSpeed, fast, dt) {
  const speed = Math.max(0, Number.isFinite(worldSpeed) ? worldSpeed : 1.8);
  const step = Math.max(0, dt);
  gait.speed = gait.speed === undefined ? speed : gait.speed + (speed-gait.speed)*(1-Math.exp(-step*10));
  gait.moving = gait.speed > (gait.moving ? .10 : .22);
  gait.rate = gait.moving ? Math.max(.10, Math.min(1.65,gait.speed/(fast?3.2:1.75))) : 0;
  gait.phase = ((gait.phase ?? 0) + step*gait.rate*(fast?1.4:.8))%1;
  return gait;
}

// The shipped heroes have armed walk/run/idle, not a dedicated strafe clip.
// On a moving road preserve forward locomotion; on a locked road use armed walk for lateral travel.
export function squadGait(forwardSpeed, lateralSpeed, wasStrafing, out={}) {
  const marching=forwardSpeed>.08;
  const strafing=lateralSpeed>(wasStrafing?.40:.85);
  const motion=marching?'armed':strafing?'armedStrafe':'armedIdle';
  const rate=marching?Math.max(.45,Math.min(1.35,forwardSpeed/2.7)):
    strafing?Math.max(.45,Math.min(1.65,lateralSpeed/2.4)):1;
  out.marching=marching;out.strafing=strafing;out.motion=motion;out.rate=rate;
  return out;
}

// Framing is driven by the visible formation, not the potentially huge combat roster.
export function battleFramingTargets(team, aspect, locked, out={}) {
  const visible=Math.max(1,Math.min(24,Number.isFinite(team)?team:1));
  const a=Math.max(.25,Number.isFinite(aspect)?aspect:1);
  out.spread=Math.log2(visible)*.32;
  out.boss=locked?1:0;
  // Keep the outer lanes in view on very narrow displays, without zooming for wide screens.
  out.portrait=Math.min(8,Math.max(0,1/a-.85)*3.5);
  return out;
}

// Heroes are normalized to unit height. Aim for ~72% vertical coverage, with
// extra horizontal room on narrow previews for animated arms and the platform.
export function portraitFraming(aspect) {
  const a=Math.max(.1,Number.isFinite(aspect)?aspect:1);
  const radius=Math.max(2.55,2.60/a);
  return {x:radius*.30,y:.53+radius*.19,z:radius*Math.sqrt(1-.30**2-.19**2),targetY:.53};
}

// Tinted instance colours separate the foreground facade from the distant skyline.
// They multiply the same existing material, with no additional geometry or draw calls.
export function facadeTint(shade, distant) {
  const v=Math.max(.58,Math.min(1,shade));
  return distant ? [.76+.16*v,.84+.14*v,.88+.12*v] : [v*.91,v*.97,v];
}

// A shared, smooth visual-only body-hit pulse. Both pose and spark use the same clock.
export function hitPulse(age, strength=.5) {
  if (!Number.isFinite(age)||age<0||age>=.16) return 0;
  const t=age/.16;
  return (1-t*t*(3-2*t))*Math.max(0,Math.min(1,strength));
}

// Chibi motion accents are visual only; reuse the actor's scratch pose object.
export function chibiMotion(target,kind,moving,phase,charge,release,winding,ranged,dead,boss,nest){
  if(!dead&&!boss&&!nest){
    const stride=Math.sin(phase*Math.PI*2);
    if(winding){target.squash*=1-.14*charge;target.pitch-=.10*charge;}
    else if(ranged){target.squash*=1+.075*charge;target.pitch-=.06*charge;}
    else if(kind===4&&moving){target.squash*=1+.10*stride;target.lift+=Math.max(0,stride)*.04;}
    else if(kind===1&&moving){target.pitch+=.045;target.roll*=.65;}
    else if(kind===2||kind===9){target.roll*=.55;target.lift*=.75;}
    if(release>0&&(kind===3||kind===6))target.squash*=1-.035*release;
  }
  // Counterbalance vertical squash without enlarging silhouettes excessively.
  target.squash=Math.max(.82,Math.min(1.16,target.squash));
  target.width=dead||boss||nest?1:Math.max(.95,Math.min(1.08,1/Math.sqrt(target.squash)));
  return target;
}
export function chibiDeathTilt(age){const t=Math.max(0,Math.min(1,age/.48));return t===0?0:-Math.PI*.5*t*t*(3-2*t);}


// Lobby-only personality, independent of rotation and battle simulation.
export function heroShowcasePose(role,time,out={}){
 const t=Math.max(0,Number.isFinite(time)?time:0),i=Number.isInteger(role)&&role>=0&&role<4?role:0;
 const phase=t*[2.9,1.8,1.45,1.2][i],wave=Math.sin(phase);
 out.lift=wave*[.007,.003,.016,.002][i];
 out.pitch=Math.cos(phase)*[.024,.009,.012,.014][i];
 out.roll=wave*[.023,.009,.015,.006][i];
 out.scale=1+wave*[.008,.006,.009,.004][i];
 out.speed=[1.10,.90,.78,.70][i];return out;
}


// V2.5.0 candy palette: remap chromatic vertex colours once at asset load.
// Near-neutral eyes/teeth and dark outlines remain unchanged.
export function boostEnemyVertexColors(attribute,amount=1){
 if(!attribute||attribute.itemSize<3)return 0;
 let changed=0;
 for(let i=0;i<attribute.count;i++){
  const r=attribute.getX(i),g=attribute.getY(i),b=attribute.getZ(i),hi=Math.max(r,g,b),lo=Math.min(r,g,b),chroma=hi-lo;
  if(!Number.isFinite(chroma)||chroma<.055||hi<.045)continue;
  const strength=Math.min(1,(chroma-.055)/.18)*Math.max(0,Math.min(1,amount)),peak=Math.min(1,hi+.20*(1-hi)*strength),factor=1+.72*strength;
  const channel=v=>Math.max(0,Math.min(1,peak-(hi-v)*factor));
  attribute.setXYZ(i,channel(r),channel(g),channel(b));changed++;
 }
 if(changed)attribute.needsUpdate=true;
 return changed;
}
