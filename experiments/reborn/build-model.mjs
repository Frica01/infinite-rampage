// Original REBORN prototype. Input: MakeHuman CC0 hm08 OBJ at pinned revision.
export function build(raw){
const sv=[],groups={};let group="";
for(const line of raw.split("\n")){
if(line.startsWith("v "))sv.push(line.trim().split(/\s+/).slice(1).map(Number));
else if(line.startsWith("g "))group=line.slice(2).trim();
else if(line.startsWith("f ")){const f=line.trim().split(/\s+/).slice(1).map(s=>Number(s.split("/")[0])-1);(groups[group]??=[]).push(f)}
}
if(sv.length!==19158||groups.body.length!==13378)throw Error("unexpected source topology");
const sc=2.34/(8.4913+8.1676),T=p=>[p[0]*sc,(p[1]+8.1676)*sc,-(p[2]-.30)*sc];
const base=sv.map(T),parts=[],palette={skin:"#b99577",hair:"#24242a",iris:"#362b23",eye:"#e0d9c9",ink:"#283b55",ink2:"#354764",ivory:"#d9ccb0",lining:"#b6a78d",gold:"#b99255",sash:"#864039",sash2:"#a75143",wood:"#714532",leather:"#33303a",dark:"#242b36"};
const pi=Math.PI,cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
const add=(name,mat,p,f)=>{if(!f.length)return;parts.push({name,color:palette[mat],p:p.flat(),f:f.flat()})};
function sourcePart(name,mat,faces,keep,morph=p=>p){let ids=new Map(),p=[],f=[];for(const face of faces){if(!face.every(keep))continue;const a=face.map(i=>{if(!ids.has(i)){ids.set(i,p.length);p.push(morph(base[i].slice(),sv[i]))}return ids.get(i)});for(let i=1;i<a.length-1;i++)f.push([a[0],a[i+1],a[i]])}add(name,mat,p,f)}
sourcePart("hm08 face and neck","skin",groups.body,i=>sv[i][1]>5.65,(p,s)=>{p[0]*=1+.07*cl((7.15-s[1])/.8);return p});
for(const side of [-1,1])sourcePart("hm08 hand "+side,"skin",groups.body,i=>side*sv[i][0]>4.04&&sv[i][1]<3.25);
for(const name of ["helper-l-eye","helper-r-eye"])sourcePart(name,"eye",groups[name],()=>true);
function patch(name,mat,rows,cols,fn,flip=false){const p=[],f=[];for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++)p.push(fn(j/rows,i/cols));for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const a=j*(cols+1)+i,b=a+1,c=b+cols+1,d=c-1;f.push(...(flip?[[a,b,d],[b,c,d]]:[[a,d,b],[b,d,c]]))}add(name,mat,p,f)}
function interp(ys,values,x){let i=0;while(i<ys.length-2&&ys[i+1]<x)i++;let t=cl((x-ys[i])/(ys[i+1]-ys[i]));t=t*t*(3-2*t);return mix(values[i],values[i+1],t)}
function ringBody(name,mat,ys,rx,rz,cz,fold=0,gap=()=>0,n=56,rows=38,top=false){
 const surface=(t,v,off=0)=>{let y=mix(ys[0],ys.at(-1),t),g=gap(t),theta=-pi/2+g+v*(2*pi-2*g),w=fold*(1-t)**.8*(.58*Math.cos(5*theta+.7*t)+.30*Math.cos(3*theta-1.7*t)+.12*Math.cos(8*theta));let a=interp(ys,rx,y),b=interp(ys,rz,y),z=interp(ys,cz,y);return [(a+w+off)*Math.cos(theta),y+.045*(1-t)**4*Math.cos(2*theta),z+(b+w*.6+off)*Math.sin(theta)]};
 patch(name,mat,rows,n,(t,v)=>surface(t,v));
 // Interior surface and narrow edge hems make the draped panels visibly layered.
 patch(name+" lining",mat,rows,n,(t,v)=>surface(t,v,-.012),true);
 for(const v of [0,1])patch(name+" bound edge",mat,rows,1,(t,u)=>surface(t,v,-.012*u),v===0);
 for(const t of [0,1])patch(name+" bound hem",mat,1,n,(u,v)=>surface(t,v,-.012*u),t===1);
 return surface
}
function trim(name,s,mat="gold",hem=true,edges=true){
 if(hem)patch(name+" hem stitch",mat,3,64,(u,v)=>s(.022+u*.016,v,.004));
 if(edges)for(const v of [0,1])patch(name+" edge binding "+v,mat,42,2,(u,w)=>s(u,v===0?.004+w*.008:1-.004-w*.008,.004))
}
const sourceSlices=[];
for(const y of [1.19,1.37,1.55,1.73,1.89,1.97]){
 const pts=base.slice(0,13380).filter(p=>Math.abs(p[1]-y)<.055&&Math.abs(p[0])<.37);
 sourceSlices.push({y,n:pts.length,halfWidth:Math.max(...pts.map(p=>Math.abs(p[0]))),front:Math.min(...pts.map(p=>p[2])),back:Math.max(...pts.map(p=>p[2]))})
}
const topY=[1.20,1.35,1.53,1.72,1.86,1.94,2.0];
const topX=[.24,.235,.265,.302,.345,.235,.108],topZ=[.165,.16,.18,.19,.166,.13,.084],topC=[.015,.015,.01,.004,.01,.015,.018];
// Fitting uses source slice measurements for central torso; preserve a cloth clearance allowance.
// These are envelope constraints, not a cloth simulation or a full penetration certificate.
for(let i=1;i<topY.length-1;i++){let s=sourceSlices.reduce((a,b)=>Math.abs(b.y-topY[i])<Math.abs(a.y-topY[i])?b:a);if(s.n>0&&Math.abs(s.y-topY[i])<.1){const cap=topY[i]>1.8?.37:.32;topX[i]=Math.max(topX[i],Math.min(cap,s.halfWidth+.022));topZ[i]=Math.max(topZ[i],Math.min(.235,(s.back-s.front)/2+.028));}}
const innerTop=ringBody("Ivory wrapped inner bodice","ivory",topY,topX.map(x=>x-.017),topZ.map(x=>x-.013),topC,.008,()=>0,48,34);
const outerTop=ringBody("Indigo fitted outer bodice","ink",topY,topX,topZ,topC,.012,t=>interp([0,.3,.6,.82,1],[.15,.22,.52,.72,.36],t),56,36);trim("outer lapel",outerTop,"gold",false,true);
const innerSkirt=ringBody("Ivory long inner robe","ivory",[.14,.28,.58,.94,1.22,1.36],[.44,.44,.37,.31,.25,.235],[.225,.235,.205,.19,.17,.163],[.018,.018,.02,.02,.018,.016],.035,t=>.02*(1-t),64,44);
const outerSkirt=ringBody("Indigo flowing open overcoat","ink",[.23,.38,.67,.96,1.21,1.37],[.51,.49,.42,.34,.27,.252],[.27,.272,.238,.216,.186,.177],[.014,.017,.02,.018,.018,.015],.05,t=>interp([0,.45,1],[.56,.37,.12],t),68,48);trim("outer skirt",outerSkirt);
const sash=ringBody("Crimson wrapped waist","sash",[1.245,1.275,1.335,1.365],[.253,.267,.263,.253],[.184,.195,.194,.185],[.015,.015,.015,.015],.005,()=>0,64,8);
function tube(name,mat,fn,rad,rows=24,cols=16){
 const norm=a=>{let n=Math.hypot(...a);return a.map(x=>x/n)},sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const surface=(t,v)=>{let c=fn(t),d=norm(sub(fn(Math.min(1,t+.0003)),fn(Math.max(0,t-.0003)))),a=norm(cross([0,0,1],d)),b=norm(cross(d,a)),[r1,r2,hang]=rad(t);let ang=v*2*pi;return c.map((x,i)=>x+a[i]*Math.cos(ang)*r1+b[i]*Math.sin(ang)*r2+(i===1?-(hang??0)*Math.max(0,-a[1]*Math.cos(ang))**1.7:0))};
 patch(name,mat,rows,cols,surface,true);return surface
}
function bez(c,t){return c[0].map((_,i)=>(1-t)**3*c[0][i]+3*(1-t)**2*t*c[1][i]+3*(1-t)*t*t*c[2][i]+t**3*c[3][i])}
for(const side of [-1,1]){
 const c=[[side*.258,1.875,.01],[side*.39,1.79,-.025],[side*.50,1.60,-.105],[side*.591,1.478,-.197]];
 const under=tube("Ivory inner sleeve "+side,"ivory",t=>bez(c,t),t=>[interp([0,.5,1],[.111,.13,.115],t),interp([0,.5,1],[.104,.11,.105],t),.08*t*t],30,38);
 const outer=tube("Indigo hanging sleeve "+side,"ink",t=>bez(c,t*.91),t=>[interp([0,.35,1],[.13,.183,.17],t),interp([0,.6,1],[.122,.148,.144],t),.21*t*t],32,42);
 patch("Sleeve edge gold "+side,"gold",3,42,(u,v)=>outer(.975+.022*u,v).map((x,i)=>x+(i===1?-.002:0)),true);
 // Short shoulder mantle, separately curved instead of hard boxes.
 patch("Shoulder mantle "+side,"ink2",16,24,(t,v)=>{const theta=-pi*.70+v*pi*1.4,x=side*(.10+t*.29),y=1.96-.18*t+.05*Math.cos(theta)*(1-t),z=.012+(.12+.075*t)*Math.sin(theta);return [x,y,z]},side===1);
}
// Long sash tail, deliberately flat over front layer.
patch("Tied crimson sash tail","sash2",34,10,(t,v)=>[.125+.085*t+(v-.5)*(.10-.02*t),1.30-.59*t,.015-(.21+.04*t)+.035*Math.sin(3*pi*t)*(.2+v)],false);
function ell(name,mat,c,r,rows=24,cols=36){patch(name,mat,rows,cols,(t,v)=>{let a=pi*t,b=2*pi*v;return [c[0]+r[0]*Math.sin(a)*Math.cos(b),c[1]+r[1]*Math.cos(a),c[2]+r[2]*Math.sin(a)*Math.sin(b)]},true)}
for(const side of [-1,1]){
 // Actual source feet are used as the lower leather silhouette; shaft overlaps the covered ankle.
 sourcePart("hm08 shaped boot foot "+side,"leather",groups.body,i=>side*sv[i][0]>.6&&sv[i][1]<-6.78,(p)=>[p[0]*.96,p[1]+.014,p[2]*1.035]);
 const x=side*.305;
 patch("Boot shaft "+side,"leather",18,32,(t,v)=>{let a=2*pi*v,y=.10+.37*t,r=mix(.095,.119,t);return [x+r*Math.cos(a),y,.038+(r*.88)*Math.sin(a)]});
 for(const y of [.105,.39])patch("Boot binding "+side+y,"gold",2,32,(u,v)=>[x+.122*Math.cos(2*pi*v),y+.012*u,.038+.108*Math.sin(2*pi*v)]);
}
// Head sculpt uses the actual base geometry. Hair cap follows the cranial silhouette, with a tapered tied section.
patch("Sculpted hair cap","hair",32,52,(t,v)=>{const a=2*pi*v,front=Math.max(0,-Math.sin(a)),b=t*(1.82-.64*front+.14*Math.cos(3*a)*front);return [.135*Math.sin(b)*Math.cos(a),2.205+.151*Math.cos(b),-.012+.139*Math.sin(b)*Math.sin(a)]},true);
ell("Hair bun","hair",[0,2.34,.047],[.09,.08,.075],18,28);
patch("Tied hair at nape","hair",28,24,(t,v)=>{let a=2*pi*v,r=.067*(1-.7*t);return [.03*Math.sin(pi*t)+r*Math.cos(a),2.27-.38*t,.076+.075*t+r*.55*Math.sin(a)]},true);
for(const side of [-1,1]){
 const q=T([side*.30775,7.28415,1.39]);ell("Iris "+side,"iris",[q[0],q[1],q[2]-.0018],[.009,.010,.004],12,18);
}
function crownRing(t,v,off=0){const a=2*pi*v,k=.67,co=Math.sign(Math.cos(a))*Math.abs(Math.cos(a))**k,si=Math.sign(Math.sin(a))*Math.abs(Math.sin(a))**k,w=interp([0,.16,.3,.85,1],[.112,.145,.128,.102,.114],t)+off,d=interp([0,.3,1],[.093,.11,.085],t)+off;return [co*w,2.30+.30*t+.045*t*(1-Math.abs(co)),.018+si*d]}
patch("Angular ritual crown","ink",30,48,crownRing);
patch("Bronze crown lower rim","gold",3,48,(t,v)=>crownRing(.045+.065*t,v,.003));
for(const v of [0,.25,.5,.75])patch("Crown vertical edge "+v,"gold",26,3,(t,w)=>crownRing(t*.94+.03,v+(w-.5)*.014,.004));
patch("Crown folded top","ink2",10,48,(t,v)=>{let p=crownRing(1,v);return [p[0]*(1-t),p[1]-.03*t,mix(p[2],.018,t)]},true);
// Back emblem sits on the outer bodice surface, avoiding floating plaques.
function backPt(x,y){const t=cl((y-topY[0])/(topY.at(-1)-topY[0])),g=interp([0,.3,.6,.82,1],[.15,.22,.52,.72,.36],t),a=interp(topY,topX,y),theta=Math.acos(cl(x/a,-.98,.98)),v=(theta+pi/2-g)/(2*pi-2*g),p=outerTop(t,v,.006);return [x,p[1],p[2]+.002]}
function stroke2(name,pts,w=.008){for(let i=1;i<pts.length;i++){let A=pts[i-1],B=pts[i],dx=B[0]-A[0],dy=B[1]-A[1],n=Math.hypot(dx,dy)||1;patch(name+" "+i,"gold",1,1,(t,v)=>backPt(mix(A[0],B[0],t)+(v-.5)*w*dy/n,mix(A[1],B[1],t)-(v-.5)*w*dx/n))}}
const cy=1.635;
for(const r of [.146,.106])stroke2("Back seal circle "+r,Array.from({length:37},(_,i)=>[r*Math.cos(2*pi*i/36),cy+r*Math.sin(2*pi*i/36)]),.011);
for(let j=0;j<8;j++){let a=pi*j/4,c=Math.cos(a),s=Math.sin(a);for(let k=0;k<3;k++){let r=.158+.013*k,l=.027;let seg=(from,to)=>[[r*c-from*s,cy+r*s+from*c],[r*c-to*s,cy+r*s+to*c]];if((j>>k)&1)stroke2("Seal trigram",seg(-l,l),.009);else {stroke2("Seal trigram",seg(-l,-.006),.009);stroke2("Seal trigram",seg(.006,l),.009)}}}
stroke2("Seal central curve",Array.from({length:25},(_,i)=>{let t=i/24;return [.047*Math.sin(t*2*pi),cy-.097+.194*t]}),.011);
stroke2("Seal stem",[[0,cy-.146],[0,1.405]],.012);
// Side-slung peachwood sword with clear separate grip and guard; not claimed as a combat grip.
const A=[.35,.31,-.14],B=[.333,1.46,-.184],fn=t=>A.map((x,i)=>mix(x,B[i],t));
tube("Peachwood sword sheath","wood",fn,t=>[interp([0,.04,.85,1],[.006,.045,.052,.045],t),interp([0,.05,.9,1],[.005,.019,.021,.021],t)],26,12);
tube("Sword sheath tip","gold",t=>fn(.018+.05*t),()=>[.048,.023],5,12);
tube("Sword brass guard","gold",t=>[.333,1.455+.046*t,-.184],t=>[.115-.016*Math.abs(2*t-1),.045],6,16);
tube("Sword wrapped hilt","sash",t=>[.333-.012*t,1.495+.20*t,-.184],()=>[.029,.027],14,16);
ell("Sword pommel","gold",[.320,1.701,-.184],[.042,.038,.036],10,18);
const model={asset:"REBORN-H01",source:"MakeHuman hm08, CC0, pinned a8bc2d54ff0ac92e78ff71431b1023eda42bf482 / blob d26635e9326e3cca30778fd7b9c00062b03cce09",sourceSlices,parts,notes:"Static visual study. Head, hands, eye helpers and foot surfaces use original mesh topology; torso measurements constrain original procedural clothing. No full anatomy morph, skin weights, collision or cloth simulation. Sword is side-slung."};
return model
}
export function pack(model){
 const B="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/",b64=u=>{let s="";for(let i=0;i<u.length;i+=3){const a=u[i],b=u[i+1]??0,c=u[i+2]??0,n=(a<<16)|(b<<8)|c;s+=B[n>>18]+B[(n>>12)&63]+(i+1<u.length?B[(n>>6)&63]:"=")+(i+2<u.length?B[n&63]:"=")}return s};
 return {...model,parts:model.parts.map(m=>{const p=new Int16Array(m.p.map(v=>Math.round(v*10000))),f=new Uint16Array(m.f);return {name:m.name,color:m.color,p:b64(new Uint8Array(p.buffer)),f:b64(new Uint8Array(f.buffer)),v:p.length/3,t:f.length/3}})}
}
