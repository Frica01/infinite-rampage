import {BoxGeometry,SphereGeometry,OctahedronGeometry,Group,Mesh,MeshStandardMaterial,Box3,Vector3} from 'three'
// [shape, color, x, y, z, width, height, depth]. All local to animated hero pose.
const B='box',O='round',G='gem';
const specs=[
 [],
 // Dino hood, snout, horns, dorsal plates and tail.
 [[O,'#80d756',0,.87,0,.52,.43,.47],[O,'#9de66b',0,.80,.22,.37,.23,.28],[O,'#f0edaf',0,.71,.16,.28,.10,.25],[G,'#ffe57b',-.17,1.075,0,.16,.20,.13],[G,'#ffe57b',.17,1.075,0,.16,.20,.13],[O,'#579f47',0,.43,-.29,.26,.27,.52],[G,'#ffbd61',0,.70,-.22,.17,.24,.14],[G,'#ffbd61',0,.50,-.25,.17,.24,.14],[O,'#80d756',-.23,.49,0,.18,.22,.24],[O,'#80d756',.23,.49,0,.18,.22,.24],[O,'#263842',-.13,.92,.20,.07,.08,.05],[O,'#263842',.13,.92,.20,.07,.08,.05]],
 // Duck hood, bill, little wings, float-like rear.
 [[O,'#ffd93d',0,.85,0,.53,.46,.49],[O,'#ff9844',0,.78,.27,.42,.13,.29],[O,'#293746',-.13,.92,.20,.08,.09,.06],[O,'#293746',.13,.92,.20,.08,.09,.06],[O,'#ffe777',0,.48,-.18,.54,.43,.34],[O,'#ffd93d',-.28,.45,-.02,.23,.32,.25],[O,'#ffd93d',.28,.45,-.02,.23,.32,.25],[O,'#ffb145',0,.28,-.27,.22,.13,.24]],
 // Original cosmic guardian: turquoise crescent, purple chest, asymmetrical silver fins.
 [[O,'#d7e6ed',0,.87,0,.49,.45,.44],[B,'#42406d',0,.90,.21,.37,.13,.08],[O,'#72f1df',-.11,.90,.26,.15,.09,.05],[O,'#72f1df',.11,.90,.26,.15,.09,.05],[G,'#a995ff',0,1.06,-.02,.20,.23,.13],[G,'#7be7d9',0,.54,.23,.18,.18,.08],[B,'#8179c7',0,.49,-.20,.33,.31,.17],[G,'#e0edf4',-.22,.60,-.10,.19,.28,.13],[G,'#e0edf4',.22,.60,-.10,.19,.28,.13]],
 // Porcelain armor, unmistakable tank and bowl, blue seat and a lever.
 [[B,'#edf6ff',0,.69,-.25,.44,.50,.21],[B,'#b6a5f1',0,.95,-.25,.48,.07,.25],[O,'#f3f7ff',0,.42,-.22,.56,.33,.42],[O,'#84d4f5',0,.58,-.22,.51,.10,.39],[O,'#466e91',0,.635,-.22,.30,.045,.25],[B,'#a8d9ef',.22,.89,-.17,.13,.05,.06],[O,'#f0f5fb',0,.86,.02,.48,.38,.44],[B,'#6a8aa0',0,.88,.23,.32,.11,.06]],
 // Candy rainbow shoulders, head and rear bands.
 [[O,'#efb1ff',0,.87,0,.50,.43,.44],[B,'#a4ecff',0,.91,.22,.33,.12,.06],[G,'#ffdd66',0,1.08,0,.18,.19,.14],[B,'#f78caa',0,.64,-.22,.43,.085,.18],[B,'#ffba71',0,.55,-.22,.43,.085,.18],[B,'#ffe76e',0,.46,-.22,.43,.085,.18],[B,'#87edc1',0,.37,-.22,.43,.085,.18],[B,'#8dc6ff',0,.28,-.22,.43,.085,.18],[O,'#f4a8e9',-.26,.58,0,.20,.24,.23],[O,'#9fdfff',.26,.58,0,.20,.24,.23]],
 // Banana suit: curved silhouette built from rounded sections, dark tips and shades.
 [[O,'#ffda4a',0,.83,0,.47,.44,.43],[O,'#ffea74',.04,1.04,-.04,.25,.26,.23],[B,'#77533c',.07,1.16,-.05,.13,.07,.13],[B,'#263747',0,.88,.22,.35,.105,.06],[O,'#ffdc44',-.12,.53,-.22,.38,.47,.25],[O,'#ffe879',-.07,.32,-.24,.29,.24,.23],[G,'#9e7948',-.04,.19,-.25,.12,.12,.12],[B,'#4f6580',0,.52,.20,.28,.19,.07]]
];
const geometries={box:new BoxGeometry(1,1,1),round:new SphereGeometry(.5,10,6),gem:new OctahedronGeometry(.5)};
const materials=new Map();
function mat(color){if(!materials.has(color))materials.set(color,new MeshStandardMaterial({color,roughness:.78,metalness:.02}));return materials.get(color)}
export function costumeParts(id){return specs[id]??specs[0]}
// Fit canonical parts once per costume/hero. Face remains visible, bulky parts
// move to the back; the hand corridor is not occupied by wide shoulder pieces.
const fitted=Array.from({length:4},(_,role)=>specs.map(rows=>rows.map(row=>{
 const [shape,c,x,y,z,w,h,d]=row,head=y>=.71&&Math.abs(z)<=.31,side=!head&&Math.abs(x)>.17;
 let px=x,py=y,pz=z,ww=w,hh=h,dd=d;
 if(head){
  // Caps follow the actual animated head bone rather than the torso origin.
  py+=.055+(role===2?.022:role===3?.015:0);
  if(w>.40){ww*=1.13;hh*=1.10;dd*=1.15}
 }else if(side){
  px*=.72;pz=Math.min(-.24,z-.18);ww*=.78;hh*=.88;dd*=.86;
 }else if(z<-.08){
  pz-=role===3?.125:.095;ww=Math.min(w,.47);dd*=.88;
 }
 return [shape,c,px,py,pz,ww,hh,dd,head?'head':'back',side];
})));
export function fittedCostumeParts(id,role=0){return fitted[role]?.[id]??fitted[0][id]??[]}
function originalVisibility(actor,id,mounted){
 for(const o of actor.costumeOriginals??[])o.node.visible=o.visible&&!(id&&o.kind==='costume')&&!((mounted||id)&&o.kind==='held');
}
export function updateFunCostume(actor,id,role=0,mounted=false){
 id=Number.isInteger(id)&&id>=1&&id<=6?id:0;
 originalVisibility(actor,id,mounted);
 if(actor.funCostumeId===id&&actor.funCostumeRole===role)return actor.funCostumeCount??0;
 for(const g of actor.funCostumeGroups??[])g.removeFromParent();
 actor.funCostumeGroups=[];actor.funCostume=null;actor.funCostumeId=id;actor.funCostumeRole=role;actor.funCostumeCount=0;
 if(!id)return 0;
 const groups={},rows=fittedCostumeParts(id,role);
 for(const slot of ['head','back']){
  const group=new Group();group.name='fun-costume-'+id+'-'+slot;group.userData.funCostume=true;
  const anchor=actor.costumeAnchors?.[slot];
  if(anchor){group.applyMatrix4(anchor.bind);anchor.bone.add(group)}else actor.pose.add(group);
  actor.funCostumeGroups.push(group);groups[slot]=group;
 }
 for(const [shape,c,x,y,z,w,h,d,slot,side] of rows){
  const m=new Mesh(geometries[shape],mat(c));m.position.set(x,y,z);m.scale.set(w,h,d);m.castShadow=m.receiveShadow=false;
  m.userData.side=side;m.userData.fitZ=z;m.userData.fitY=y;m.userData.fitWidth=w;m.userData.slot=slot;groups[slot].add(m)
 }
 actor.funCostume=groups.back;actor.funCostumeCount=rows.length;
 return rows.length
}
// AABB is a conservative screening proxy, not a mesh-intersection certification.
// Only discretionary side pieces are tucked/hidden when the current held weapon overlaps.
// Core outfit components remain; report possible core overlaps for human screenshot review.
const weaponBoxes=[new Box3(),new Box3()],pieceBox=new Box3(),overlapBox=new Box3(),extent=new Vector3();
function overlapRatio(box,other){
 if(!box.intersectsBox(other))return 0;
 overlapBox.copy(box).intersect(other).getSize(extent);
 const intersection=extent.x*extent.y*extent.z;
 box.getSize(extent);return intersection/Math.max(1e-9,extent.x*extent.y*extent.z);
}
export function fitCostumeClearance(actor){
 let hidden=0,tucked=0,sideOverlap=0,coreOverlap=0;
 const groups=actor.funCostumeGroups??[],guns=[actor.weapon,actor.secondWeapon];let n=0;
 if(groups.length){for(const gun of guns)if(gun){gun.updateWorldMatrix(true,true);weaponBoxes[n++].setFromObject(gun)}}
 for(const group of groups){
  group.updateWorldMatrix(true,true);
  for(const mesh of group.children){
   mesh.visible=true;
   mesh.position.z=mesh.userData.fitZ;mesh.position.y=mesh.userData.fitY;mesh.scale.x=mesh.userData.fitWidth;
   mesh.updateWorldMatrix(true,false);pieceBox.setFromObject(mesh);
   let overlap=0;for(let i=0;i<n;i++)overlap=Math.max(overlap,overlapRatio(pieceBox,weaponBoxes[i]));
   if(mesh.userData.side&&overlap>.15){
    mesh.position.z-=.09;mesh.scale.x*=.82;mesh.updateWorldMatrix(true,false);pieceBox.setFromObject(mesh);tucked++;
    overlap=0;for(let i=0;i<n;i++)overlap=Math.max(overlap,overlapRatio(pieceBox,weaponBoxes[i]));
    if(overlap>.15){mesh.visible=false;hidden++;overlap=0}
   }
   if(!mesh.userData.side&&overlap>.15){for(let pass=0;pass<3&&overlap>.15;pass++){if(mesh.userData.slot==='head'){mesh.position.y+=.055;mesh.position.z-=.025}else mesh.position.z-=.07;mesh.updateWorldMatrix(true,false);pieceBox.setFromObject(mesh);overlap=0;for(let i=0;i<n;i++)overlap=Math.max(overlap,overlapRatio(pieceBox,weaponBoxes[i]));}}
   if(overlap>.15){if(mesh.userData.side)sideOverlap++;else coreOverlap++}
  }
 }
 return {parts:actor.funCostumeCount??0,hidden,tucked,sideOverlap,coreOverlap,headBound:Boolean(actor.costumeAnchors?.head),originalHidden:(actor.costumeOriginals??[]).filter(o=>o.kind==='costume'&&!o.node.visible).length,heldVisible:(actor.costumeOriginals??[]).filter(o=>o.kind==='held'&&o.node.visible).length}
}
export function paintFunCostume(ctx,id,x,y,k,rear=true,role=0){
 const rows=fittedCostumeParts(id,role);if(!rows.length)return 0;
 ctx.save();ctx.translate(x,y);ctx.scale(42*k,42*k);
 const sorted=rows.slice().sort((a,b)=>rear?b[4]-a[4]:a[4]-b[4]);
 for(const [shape,c,px,py,pz,w,h] of sorted){if(rear?pz>.16:pz<-.16)continue;const sx=rear?-px:px,sy=-py;ctx.fillStyle=c;ctx.strokeStyle='#26364555';ctx.lineWidth=.025;
  if(shape===B){ctx.fillRect(sx-w/2,sy-h/2,w,h);ctx.strokeRect(sx-w/2,sy-h/2,w,h)}
  else{ctx.beginPath();if(shape===G){ctx.moveTo(sx,sy-h/2);ctx.lineTo(sx+w/2,sy);ctx.lineTo(sx,sy+h/2);ctx.lineTo(sx-w/2,sy);ctx.closePath()}else ctx.ellipse(sx,sy,w/2,h/2,0,0,Math.PI*2);ctx.fill();ctx.stroke()}
 }
 ctx.restore();return rows.length
}
export function costumePortrait(id){
 if(!costumeParts(id).length)return '';
 const shapes=[...costumeParts(id)].sort((a,b)=>a[4]-b[4]).filter(v=>v[4]>=-.16).map(([kind,c,x,y,z,w,h])=>{
  const px=64+x*90,py=126-y*90,ww=w*90,hh=h*90;
  return kind===B?'<rect x="'+(px-ww/2)+'" y="'+(py-hh/2)+'" width="'+ww+'" height="'+hh+'" rx="3" fill="'+c+'"/>':kind===G?'<path d="M'+px+' '+(py-hh/2)+'L'+(px+ww/2)+' '+py+'L'+px+' '+(py+hh/2)+'L'+(px-ww/2)+' '+py+'Z" fill="'+c+'"/>':'<ellipse cx="'+px+'" cy="'+py+'" rx="'+ww/2+'" ry="'+hh/2+'" fill="'+c+'"/>';
 }).join('');
 return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 142"><rect width="128" height="142" rx="10" fill="#223f50"/><ellipse cx="64" cy="130" rx="27" ry="6" fill="#102331"/><rect x="47" y="75" width="34" height="33" rx="8" fill="#63859c"/><rect x="49" y="103" width="12" height="25" rx="4" fill="#263747"/><rect x="67" y="103" width="12" height="25" rx="4" fill="#263747"/>'+shapes+'</svg>')
}
