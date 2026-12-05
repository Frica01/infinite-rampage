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
// Kind-specific authored silhouettes; stable game IDs, not gameplay changes.
import {ENEMIES as THEMED} from '../theme-lab/spec.mjs';
const palette=[
 ['284d43','79b951','cde3a5','d9fa83'],['583c35','d6864b','ffe2a4','ff653f'],['633c4e','b56b65','efb48a','ffd594'],['293f74','6188d7','b1d9ff','65e6ff'],['175d57','41c9a0','b1f8c7','e2ffb1'],['4f366f','ad79cb','e6c6fb','f8a9ff'],['59483d','ceac72','f5dfb0','fff0a3'],['7c3935','d96447','ffc280','ffed9b'],['59425d','b2718b','f7c5bb','ffe396'],['234e75','579fd0','bce7f8','78efff'],['276652','6dc8a3','c1f5ca','ddffac'],['6d4a32','edb554','fff1b0','ffdd80'],['45376c','9475d7','d8c0ff','eb9bff'],['753c37','d86c48','ffe1a0','ffdb6a'],['1c6368','60c9bc','c2fff0','c2fff0']
];
function model(id,hi,theme){
 const m=mesh(),p=palette[id],themed=THEMED[id],dark=theme?'334355':p[0],body=theme?themed.cloth.slice(1):p[1],light=theme?themed.skin.slice(1):p[2],accent=theme?(id===7?'ffad65':'ffe4a0'):p[3],ink='1c3040',seg=hi?16:8,steps=hi?8:4;
 const O=(p,a,c,k)=>oval(m,p,a,seg,steps,c,k),T=(a,b,ra,rb,c,k,f)=>tube(m,a,b,ra,rb,seg,c,k,f),L=(sec,c,k)=>loft(m,sec,seg,c,k);
 const eyes=(y,z,d=.085)=>{for(const q of [-1,1])O([q*d,y,z],[.045,.032,.032],accent,'energy')};
 const biped=(wide=.24,head=1.25,forward=false)=>{
  for(const q of [-1,1]){let x=q*wide*.6;O([x,.09,.07],[.11,.09,.18],ink,'metal');T([x,.15,0],[x,.56,-.025],.10,.12,body);T([x,.56,-.025],[q*wide*.43,.71,0],.12,.135,dark)}
  L([[[0,.62,0],wide*.77,.15],[[0,.77,0],wide,.19],[[0,head-.22,0],wide*1.05,.20],[[0,head-.10,0],wide*.66,.14]],body);
  O([0,head,.03],[wide*.72,.23,.18],light);eyes(head+.04,.21);
  for(const q of [-1,1]){let a=[q*wide,head-.24,0],b=[q*(wide+.12),head-.45,.08],c=[q*(wide+.14),forward?head-.25:head-.63,forward?.50:.27];O(a,[wide*.47,.13,.14],dark,'metal');T(a,b,.10,.085,body);T(b,c,.09,.064,light);O(c,[.07,.075,.075],light)}
  if(theme){L([[[0,head+.15,0],wide*.84,.20],[[0,head+.21,0],wide*.81,.18],[[0,head+.29,-.02],wide*.55,.13]],dark);T([0,head+.20,.19],[0,head-.055,.225],.045,.04,accent,'cloth',.13)}
 };
 switch(id){
 case 0:biped(.27,1.20,theme);if(!theme)T([-.12,.88,.18],[.12,.76,.20],.045,.045,dark,'cloth',.35);break;
 case 1:biped(.19,1.30,true);for(const q of [-1,1])T([q*.12,1.44,-.05],[q*.16,1.67,-.10],.08,.008,dark);break;
 case 2:biped(.40,1.23);for(const q of [-1,1])O([q*.41,1.0,.01],[.23,.24,.24],dark,'metal');O([0,.94,.23],[.27,.22,.09],light,'metal');break;
 case 3:O([0,.96,0],[.29,.25,.35],dark,'metal');O([0,.96,.24],[.20,.18,.13],body);eyes(1,.37);for(const q of [-1,1]){T([q*.18,.98,0],[q*.65,.90,-.04],.12,.052,body,'metal');O([q*.55,.91,-.02],[.16,.12,.16],accent,'energy');if(theme)T([q*.13,1.14,0],[q*.65,.60,-.10],.18,.025,body,'cloth',.35)}break;
 case 4:O([0,.38,0],[.44,.38,.39],body);O([0,.47,.12],[.33,.25,.26],light);eyes(.48,.35,.11);O([0,.20,.14],[.15,.10,.10],accent,'energy');break;
 case 5:biped(.32,1.30);for(const q of [-1,1]){T([q*.15,1.43,-.04],[q*.31,1.65,-.05],.10,.035,light);T([q*.31,1.65,-.05],[q*.34,1.78,.06],.035,.008,light)}break;
 case 6:case 10:L([[[0,.12,0],.12,.10],[[0,.40,0],.30,.22],[[0,1.0,0],.25,.17],[[0,1.12,0],.18,.13]],body);O([0,1.27,0],[.22,.24,.20],dark);eyes(1.3,.2);T([.32,.1,.18],[.32,1.55,.18],.048,.045,light,'metal');if(id===10){band(m,[.32,1.58,.18],.14,.035,hi?20:10,accent,'energy');O([0,.84,.19],[.10,.14,.045],accent,'energy')}else O([.32,1.57,.18],[.12,.14,.12],accent,'energy');break;
 case 7:biped(.29,1.13);O([0,.82,.24],[.25,.25,.13],dark,'metal');O([0,.82,.33],[.17,.17,.05],accent,'energy');for(const q of [-1,1])T([q*.15,.95,.34],[q*.08,.73,.36],.022,.018,body,'energy');break;
 case 9:biped(.32,1.24);L([[[0,.24,.42],.12,.055],[[0,.45,.42],.39,.07],[[0,1.05,.42],.39,.07],[[0,1.28,.42],.16,.05]],dark,'metal');O([0,.82,.50],[.19,.24,.045],accent,'energy');break;
 case 11:biped(.22,1.25,true);O([0,.95,-.25],[.29,.30,.24],dark,'metal');O([0,.95,-.42],[.23,.17,.06],accent);T([-.18,.90,.31],[.18,.90,.31],.12,.12,light,'cloth',.75);break;
 case 12:O([0,.55,-.20],[.36,.30,.50],dark,'metal');O([0,.55,.24],[.24,.23,.24],body);eyes(.61,.48);for(const q of [-1,1])for(let j=0;j<4;j++){let z=.26-j*.23;T([q*.2,.53,z],[q*.50,.42,z+.08],.066,.05,body,'metal');T([q*.50,.42,z+.08],[q*.66,.04,z+.15],.052,.022,light,'metal')}break;
 case 13:O([0,.77,-.1],[.34,.35,.52],body);O([0,.93,.35],[.30,.28,.27],dark);eyes(1.02,.56,.13);for(const q of [-1,1]){for(const z of [-.35,.26])T([q*.23,.62,z],[q*.25,.08,z],.12,.083,dark,'metal');T([q*.20,1.04,.31],[q*.50,1.25,.48],.095,.04,light);T([q*.50,1.25,.48],[q*.52,1.38,.65],.04,.01,accent)}break;
 case 14:O([0,.91,0],[.37,.38,.36],body);O([0,.94,.16],[.25,.26,.23],accent,'energy');eyes(.97,.38,.09);L([[[0,.15,-.02],.035,.035],[[0,.48,0],.13,.12],[[0,.72,0],.28,.24]],dark);for(const q of [-1,1])T([q*.22,.79,-.04],[q*.48,.55,-.12],.10,.015,body);break;
 default:throw Error('special boss requires classic');
 }
 return finish(m);
}
export function generateEnemies(theme){const out={};for(let id=0;id<15;id++){if(id===8)continue;for(const level of ['high','low'])out['kind'+id+'-'+level]=model(id,level==='high',theme)}return out}
