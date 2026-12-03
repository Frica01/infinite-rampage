// Original procedural roadside mascots. No downloads, game RNG, or physics objects.
// Shared by Canvas and WebGL: stable world-space shapes and spatially repeating districts.
export const streetPeriod=144;
export const streetNames=['鸭鸭大街','恐龙便利店','马桶王国','猫猫机械城'];
const palettes=[['#ffdb46','#ff9841','#fff1ac'],['#8fdf76','#e9a0f0','#fff1c0'],['#eef3ff','#8dd7fa','#d6a0ef'],['#ae8bfa','#ff9bd5','#8ee9e3']];
export function streetLayout(world=0){
 const box=[],round=[];
 // First four evenly distributed slots form the low quality subset. Each shape
 // repeats twice so the road loop never changes the visible near-side sculpture.
 for(const slot of [0,2,4,6,1,3,5,7]){
  const theme=(Math.floor(slot/2)+world)%4,side=(Math.floor(slot/2)%2===0?-1:1)*(slot%2?-1:1),[primary,secondary,accent]=palettes[theme];
  for(const copy of [0,1]){
   const x=side*6.65,z=8-slot*18-copy*streetPeriod;
   const b=(dx,y,dz,w,h,d,c)=>box.push([x+dx,y,z+dz,w,h,d,0,c,slot%2===0?'low':'full']);
   const o=(dx,y,dz,w,h,d,c)=>round.push([x+dx,y,z+dz,w,h,d,0,c,slot%2===0?'low':'full']);
   // Plinth: a soft-color, low height landmark entirely outside the road.
   b(0,.13,0,2.65,.26,2.35,'#536879');
   if(theme===0){ // giant rubber duck, orange bill, two eyes, contrasting wings.
    o(0,.91,0,2.25,1.44,2.0,primary);o(0,1.98,.28,1.42,1.43,1.36,primary);
    o(0,1.82,1.02,1.03,.43,.74,secondary);for(const j of [-1,1]){o(j*.46,2.13,.78,.19,.23,.17,'#283243');o(j*.81,.98,0,.40,.76,1.22,accent)}
   }else if(theme===1){ // dinosaur kiosk with striped fascia and a cheerful dino head.
    b(0,.92,0,2.54,1.32,1.95,'#6aaf9a');b(0,1.69,0,2.72,.25,2.10,secondary);
    b(0,.89,1.02,1.15,.72,.14,'#3e6473');for(const j of [-1,1])b(j*.78,1.49,1.03,.30,.24,.16,accent);
    o(0,2.37,.04,1.65,1.14,1.40,primary);o(0,2.20,.75,1.35,.68,.83,primary);
    for(const j of [-1,1]){o(j*.46,2.62,.55,.18,.23,.18,'#283243');o(j*.48,2.86,-.05,.34,.42,.44,accent)}
   }else if(theme===2){ // cartoon porcelain throne, tank, bowl, blue inner seat.
    b(0,1.38,-.62,1.52,1.62,.68,primary);b(0,2.26,-.62,1.66,.18,.77,accent);
    o(0,.84,.27,1.92,1.03,1.92,primary);o(0,1.24,.34,1.82,.23,1.79,secondary);o(0,1.32,.34,1.06,.10,1.03,'#527f9c');
    b(0,.39,.08,1.00,.58,.98,primary);o(.45,2.39,-.58,.22,.10,.24,secondary);
   }else{ // cat robot, big head, two ears, cyan face and paws.
    b(0,.79,0,1.58,1.05,1.15,secondary);o(0,1.91,.07,2.0,1.46,1.50,primary);
    for(const j of [-1,1]){b(j*.69,2.73,.03,.43,.66,.54,primary);b(j*.69,2.76,.34,.23,.36,.12,secondary);o(j*.46,1.98,.77,.28,.25,.16,accent);o(j*.93,.72,.23,.45,.70,.65,primary)}
    b(0,1.57,.78,.26,.12,.09,'#3b396d');
   }
   // Road-facing pictogram advert: a chunky sign with a colored face and simple badge.
   const adX=side*1.45;
   b(adX,.80,-2.0,.17,1.60,.20,'#526278');b(adX,1.75,-2.0,1.12,.67,.19,primary);
   o(adX,1.75,-1.88,.40,.40,.13,accent);b(adX,1.43,-1.86,.68,.09,.09,secondary);
  }
 }
 return {box,round};
}
export const streetShift=distance=>((distance%streetPeriod)+streetPeriod)%streetPeriod;
const layouts=Array.from({length:4},(_,i)=>streetLayout(i));
export function streetCounts(world=0,quality='medium'){const l=layouts[world]??layouts[0];// counts use per-slot prefix, not half of variable-length primitive lists.
return [l.box.filter(v=>quality!=='low'||v[8]==='low').length,l.round.filter(v=>quality!=='low'||v[8]==='low').length]}
// Each layout has fixed primitive geometry; Canvas samples only visible portions.
export function paintStreet(ctx,P,world,distance,quality,center=.5,laneWidth=2.15){
 const l=layouts[world]??layouts[0],shift=streetShift(distance),pieces=[];
 for(const [kind,items] of [['box',l.box],['round',l.round]]){
  for(const v of items){if(quality==='low'&&v[8]!=='low')continue;const z=-(v[2]+shift)/48;if(z<.10||z>1.65)continue;pieces.push({kind,v,z})}
 }
 pieces.sort((a,b)=>b.z-a.z||a.v[1]-b.v[1]);
 ctx.save();
 for(const {kind,v,z} of pieces){
  const [x,y,,w,h,d,,c]=v,p=P(center+x/laneWidth,z,y),base=P(center+x/laneWidth,z),edge=P(center+(x+w/2)/laneWidth,z,y),upper=P(center+x/laneWidth,z,y+h/2),rx=Math.abs(edge.x-p.x),ry=Math.abs(upper.y-p.y);
  if(p.visible===false||!Number.isFinite(p.x+p.y+rx+ry)||rx<.45||ry<.4)continue;
  ctx.fillStyle=c;ctx.strokeStyle='#35455855';ctx.lineWidth=.65;
  if(kind==='round'){ctx.beginPath();ctx.ellipse(p.x,p.y,rx,ry,0,0,Math.PI*2);ctx.fill();ctx.stroke()}else{ctx.fillRect(p.x-rx,p.y-ry,rx*2,ry*2);ctx.strokeRect(p.x-rx,p.y-ry,rx*2,ry*2)}
 }
 ctx.restore();return pieces.length;
}
