// GODLIKE III: original engine-neutral monster mesh authoring. Units: metres, +Y up, +Z front.
// Static bind-pose samples; color contains an identical baked key-light for both engines.
const PI=Math.PI, TAU=PI*2, add=(a,b)=>a.map((v,i)=>v+b[i]), sub=(a,b)=>a.map((v,i)=>v-b[i]), mul=(a,s)=>a.map(v=>v*s), dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0), cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], unit=a=>mul(a,1/(Math.hypot(...a)||1));
const KEY=unit([-.45,.8,.4]), rgb=h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255);
const ROLES=['data','agent','immortal','mech','maoshan'];
const WEAPONS=['pistol','crossbow','wand','dual','shotgun','gatling','frost','thunder','laser','sword','seal'];
const PALETTES={data:['19384b','2d6574','4fe6c9','b7fff1'],agent:['252837','44475a','efb75b','fff1c1'],immortal:['413c69','7163a0','cbb9ff','99eacb'],mech:['203e65','426f9e','45bff7','ffb554'],maoshan:['634332','bf8a40','f3cd77','fbe6ae']};
export const BODY_HEIGHT=1.7, GRIP=Object.freeze([.39,.80,.15]);
function mesh(){return {positions:[],normals:[],colors:[],indices:[]}}
function vertex(m,p,n,c,kind='cloth'){const base=rgb(c),light=Math.max(0,dot(unit(n),KEY)),rim=Math.pow(1-Math.abs(unit(n)[2]),2),shade=kind==='energy'? .88+.12*light:kind==='metal'? .58+.32*light+.10*rim:.66+.31*light+.03*rim;const id=m.positions.length/3;m.positions.push(...p);m.normals.push(...unit(n));m.colors.push(...base.map(x=>Math.min(1,x*shade)),1);return id}
// Closed curved loft. Every section is [centre, radius U, radius V]; radii stay positive.
function loft(m,sections,segments,c,kind='cloth',u=[1,0,0],v=[0,0,1],axis=[0,1,0]){let start=m.positions.length/3,flip=dot(cross(u,v),axis)>0;const surface=(j,a,b)=>{const [p,ru,rv]=sections[j];return add(p,add(mul(u,ru*a),mul(v,rv*b)))};const face=(a,b,c)=>m.indices.push(a,...(flip?[c,b]:[b,c]));for(let j=0;j<sections.length;j++){let [p,ru,rv]=sections[j];for(let i=0;i<segments;i++){let t=TAU*i/segments,a=Math.cos(t),b=Math.sin(t),radial=add(mul(u,a/ru),mul(v,b/rv)),du=add(mul(u,-ru*b),mul(v,rv*a)),dv=sub(surface(Math.min(sections.length-1,j+1),a,b),surface(Math.max(0,j-1),a,b)),n=cross(dv,du);if(dot(n,radial)<0)n=mul(n,-1);vertex(m,surface(j,a,b),n,c,kind)}}for(let j=0;j<sections.length-1;j++)for(let i=0;i<segments;i++){const a=start+j*segments+i,b=start+j*segments+(i+1)%segments,d=a+segments,e=b+segments;face(a,d,b);face(b,d,e)}for(const j of [0,sections.length-1]){const ctr=vertex(m,sections[j][0],mul(axis,j?1:-1),c,kind);for(let i=0;i<segments;i++){const a=start+j*segments+i,b=start+j*segments+(i+1)%segments;face(ctr,...(j?[b,a]:[a,b]))}}}
function oval(m,p,r,seg,steps,c,kind='cloth'){const rings=[];for(let j=0;j<=steps;j++){let t=-PI/2+.035+(PI-.07)*j/steps;rings.push([[p[0],p[1]+r[1]*Math.sin(t),p[2]],Math.max(.0005,r[0]*Math.cos(t)),Math.max(.0005,r[2]*Math.cos(t))])}loft(m,rings,seg,c,kind)}
function tube(m,a,b,ra,rb,seg,c,kind='metal',flat=1){const axis=unit(sub(b,a)),u=unit(cross(Math.abs(axis[1])>.9?[0,0,1]:[0,1,0],axis)),v=cross(axis,u),d=sub(b,a);loft(m,[[a,ra*.78,ra*flat*.78],[add(a,mul(d,.10)),ra,ra*flat],[add(a,mul(d,.88)),rb,rb*flat],[b,rb*.78,rb*flat*.78]],seg,c,kind,u,v,axis)}
function band(m,p,r,thick,seg,c,kind='metal',plane='xy'){const start=m.positions.length/3,n=Math.max(6,Math.floor(seg/2));for(let i=0;i<seg;i++){let a=TAU*i/seg;for(let j=0;j<n;j++){let b=TAU*j/n,R=r+thick*Math.cos(b),x=R*Math.cos(a),y=R*Math.sin(a),z=thick*Math.sin(b),normal=[Math.cos(a)*Math.cos(b),Math.sin(a)*Math.cos(b),Math.sin(b)];vertex(m,add(p,plane==='xz'?[x,z,y]:[x,y,z]),plane==='xz'?[normal[0],normal[2],normal[1]]:normal,c,kind)}}for(let i=0;i<seg;i++)for(let j=0;j<n;j++){let a=start+i*n+j,b=start+((i+1)%seg)*n+j,d=start+i*n+(j+1)%n,e=start+((i+1)%seg)*n+(j+1)%n;m.indices.push(a,b,d,b,e,d)}}
function finish(m){return {...m,vertices:m.positions.length/3,triangles:m.indices.length/3}}
const S=(hi,n=24)=>hi?n:Math.max(6,Math.round(n*.40));
// Stable asset IDs, not gameplay IDs. Deliberate silhouette hierarchy: square / lean / wide / quadruped / horn / floating.
export const MONSTERS=Object.freeze(['walker','runner','bulwark','crawler','horned','wraith']);
const P={walker:['304c56','627e75','c8c4a3','e6b46f'],runner:['39444d','8b715c','f2c27b','f47b58'],bulwark:['303b50','586783','abb4be','e39b5e'],crawler:['394d43','627961','a6be86','f1b362'],horned:['4b374d','82647c','d4b1af','ef9873'],wraith:['3d425f','6d739b','a7c7d9','b9f3e7']};
function monster(id,hi){const m=mesh(),[dark,body,light,accent]=P[id],s=hi?16:8,r=hi?8:4,ink='202c36',bone='d3c8ac';
 const O=(p,a,c,k)=>oval(m,p,a,s,r,c,k),T=(a,b,ra,rb,c,k,f)=>tube(m,a,b,ra,rb,s,c,k,f),L=(sec,c,k)=>loft(m,sec,s,c,k);
 const heavy=id==='bulwark',fast=id==='runner',horn=id==='horned';
 if(id==='crawler'){
  // Long low carapace, six grounded legs and a distinct raised mandible outline.
  O([0,.48,-.12],[.31,.30,.52],dark,'metal');O([0,.56,-.20],[.29,.27,.40],body,'metal');O([0,.49,.33],[.23,.20,.23],light);
  for(const sign of [-1,1]){for(let j=0;j<3;j++){const z=.22-j*.34;T([sign*.20,.46,z],[sign*.39,.29,z+.07],.074,.055,body,'metal');T([sign*.39,.29,z+.07],[sign*.48,.055,z+.12],.055,.032,dark,'metal');O([sign*.48,.045,z+.12],[.07,.045,.10],ink)}T([sign*.12,.43,.46],[sign*.22,.38,.67],.064,.012,bone,'metal');O([sign*.10,.55,.51],[.045,.035,.035],accent,'energy')}
  for(let i=0;i<3;i++)O([0,.76-i*.027,-.01-i*.19],[.13,.065,.13],light,'metal');
 }else if(id==='wraith'){
  // Pointed spectral mantle: wide collar and taper, no legs; visually floating above origin.
  L([[[0,.17,0],.045,.045],[[0,.32,.03],.14,.11],[[0,.60,-.04],.25,.17],[[0,.94,0],.34,.21],[[0,1.12,0],.27,.17]],body);
  O([0,1.20,0],[.24,.27,.22],dark);O([0,1.16,.15],[.15,.17,.09],ink);for(const sign of [-1,1]){O([sign*.065,1.20,.23],[.042,.025,.025],accent,'energy');T([sign*.25,1.01,0],[sign*.43,.86,.07],.11,.07,body);T([sign*.43,.86,.07],[sign*.52,.64,.17],.07,.025,light);T([sign*.21,.74,-.12],[sign*.32,.30,-.20],.07,.012,body)}
  O([0,.83,.18],[.075,.10,.03],accent,'energy');
 }else{
  const hip=heavy?.57:fast?.65:.57,shoulder=heavy?.43:fast?.23:horn?.31:.30,torso=heavy?.36:fast?.18:.25,headY=heavy?1.12:fast?1.24:1.18;
  // Body tapers through curved loft cross sections, asymmetry and limb pose define the class.
  for(const sign of [-1,1]){const x=sign*(heavy?.19:fast?.11:.145),z=fast?sign*.12:sign*.045;O([x,.075,z+.09],[heavy?.15:.105,.075,heavy?.22:.17],ink,'metal');T([x,.11,z],[x,.32,z-.035],heavy?.13:.085,heavy?.15:.075,body);T([x,.32,z-.035],[sign*torso*.47,hip,0],heavy?.16:.10,heavy?.18:.12,dark);if(heavy)O([x,.31,z+.04],[.16,.13,.13],light,'metal')}
  L([[[0,hip-.06,0],torso*.77,.15],[[0,hip+.05,0],torso,.17],[[0,.88,fast?.045:0],torso*(heavy?1.08:.88),heavy?.22:.15],[[0,headY-.17,fast?.10:0],shoulder*.84,heavy?.23:.17],[[0,headY-.11,fast?.12:0],torso*.65,.13]],body,heavy?'metal':'cloth');
  for(const sign of [-1,1]){const a=[sign*shoulder,headY-.21,fast?.10:0],b=[sign*(shoulder+.09),headY-.43,fast?sign*.08:.08],c=[sign*(shoulder+.03),heavy?.47:fast?.62:.65,fast?.34:heavy?.20:.38];O(a,[heavy?.22:.115,heavy?.22:.13,heavy?.22:.115],heavy?light:dark,'metal');T(a,b,heavy?.16:.092,heavy?.145:.075,body);T(b,c,heavy?.15:.08,heavy?.12:.055,heavy?dark:light,heavy?'metal':'cloth');O(c,[heavy?.14:.07,heavy?.13:.075,heavy?.15:.09],heavy?light:body);if(fast)T(c,[c[0],c[1]-.03,c[2]+.14],.045,.012,bone,'metal')}
  O([0,headY+.055,fast?.13:0],[heavy?.19:fast?.16:.22,fast?.22:.20,heavy?.18:.18],light);
  O([0,headY+.045,fast?.29:.16],[heavy?.16:.145,.095,.055],dark);for(const sign of [-1,1])O([sign*.073,headY+.08,fast?.343:.213],[.037,.026,.022],accent,'energy');
  if(heavy){L([[[0,headY+.03,0],.20,.18],[[0,headY+.18,0],.21,.19],[[0,headY+.25,0],.15,.13]],dark,'metal');O([0,.91,.23],[.23,.19,.065],dark,'metal');O([0,.92,.28],[.075,.095,.035],accent,'energy');}
  else if(fast){T([0,headY+.21,.10],[0,headY+.41,.01],.085,.013,dark,'metal');T([0,.84,-.12],[0,.65,-.35],.095,.014,accent,'cloth',.35)}
  else if(horn){for(const sign of [-1,1]){T([sign*.14,headY+.15,-.02],[sign*.27,headY+.32,-.025],.077,.040,bone,'metal');T([sign*.27,headY+.32,-.025],[sign*.33,headY+.40,.09],.04,.012,bone,'metal')}O([0,.91,.15],[.15,.14,.065],dark);}
  else {L([[[0,headY+.10,-.01],.23,.19],[[0,headY+.17,-.01],.22,.18],[[0,headY+.22,-.01],.16,.14]],dark);T([-.13,.92,-.18],[.13,.75,-.18],.044,.044,accent,'cloth',.35)}
  if(hi){for(let j=0;j<3;j++)O([0,hip+.12+j*.085,-.172],[.045,.028,.026],dark,'metal')}
 }
 return finish(m)}
export function generate(){return Object.fromEntries(MONSTERS.flatMap(k=>['high','low'].map(l=>[k+'-'+l,monster(k,l==='high')])))}
export function manifest(assets){return Object.fromEntries(Object.entries(assets).map(([k,a])=>{const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<a.positions.length;i++){const j=i%3;min[j]=Math.min(min[j],a.positions[i]);max[j]=Math.max(max[j],a.positions[i])}return [k,{vertices:a.vertices,triangles:a.triangles,min,max,renderBufferBytes:4*(a.positions.length+a.colors.length+a.indices.length),portableBufferBytes:4*(a.positions.length+a.normals.length+a.colors.length+a.indices.length)}]}))}
