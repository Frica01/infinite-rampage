// Original scene authoring, +Y up, -Z into battle. Baked shared material/light/fog;
// no real engine PBR, gameplay state, texture download or global random state.
import {transform} from '../experiments/godlike-IV/baseline.mjs';
export const ROAD_HALF=4.3;
export const WORLDS=Object.freeze({
 city:{sky:'76a7c2',ground:'517d8d',road:'374b5f',edge:'c0d8d9',wall:'47759c',trim:'94c4d6',roof:'234c74',accent:'ffd280',weather:'d3e6e5',light:[-.7,.8,.45],weatherType:'dust'},
 neon:{sky:'292e5b',ground:'303a64',road:'26334e',edge:'7194c7',wall:'3c5084',trim:'9e78d8',roof:'26315d',accent:'5ce6df',weather:'a4c5f2',light:[.55,.8,.6],weatherType:'rain'},
 abyss:{sky:'6a3e50',ground:'744d4c',road:'473747',edge:'e6aa78',wall:'8a574f',trim:'e49762',roof:'54364f',accent:'ffca75',weather:'ffc38a',light:[-.45,.8,.5],weatherType:'ember'},
 alien:{sky:'426d83',ground:'426e70',road:'304d60',edge:'84d4ce',wall:'3c898a',trim:'95d7d3',roof:'31566e',accent:'d5f293',weather:'b0f7d8',light:[.6,.8,.4],weatherType:'spore'},
 town:{sky:'527b8e',ground:'6a887e',road:'465e67',edge:'c5cbb1',wall:'c6b69a',trim:'885b49',roof:'304e64',accent:'ffc065',weather:'c9e1df',light:[-.7,.8,.35],weatherType:'mist'}
});
const rgb=h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255),norm=v=>{const n=Math.hypot(...v);return v.map(x=>x/n)},mix=(a,b,t)=>a.map((x,i)=>x*(1-t)+b[i]*t),dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0);
const mesh=()=>({positions:[],colors:[],indices:[]});
function face(m,pts,color,normal,p,material='stone',fog=true){const i=m.positions.length/3,L=norm(p.light),n=norm(normal),base=rgb(color),sky=rgb(p.sky),shade=material==='signal'?1:material==='metal'?.62+.38*Math.max(0,dot(n,L)):.68+.32*Math.max(0,dot(n,L));for(const v of pts){m.positions.push(...v);let c=base.map(x=>x*shade);if(fog&&material!=='signal')c=mix(c,sky,Math.max(0,Math.min(.65,(-v[2]-12)/65)));m.colors.push(...c,1)}for(let j=1;j<pts.length-1;j++)m.indices.push(i,i+j,i+j+1)}
function box(m,x,y,z,w,h,d,c,p,kind='stone'){const a=x-w/2,b=x+w/2,l=z-d/2,r=z+d/2,t=y+h;for(const [v,n] of [[[[a,y,r],[b,y,r],[b,t,r],[a,t,r]],[0,0,1]],[[[b,y,l],[a,y,l],[a,t,l],[b,t,l]],[0,0,-1]],[[[a,y,l],[a,y,r],[a,t,r],[a,t,l]],[-1,0,0]],[[[b,y,r],[b,y,l],[b,t,l],[b,t,r]],[1,0,0]],[[[a,t,r],[b,t,r],[b,t,l],[a,t,l]],[0,1,0]],[[[a,y,l],[b,y,l],[b,y,r],[a,y,r]],[0,-1,0]]])face(m,v,c,n,p,kind)}
// Closed faceted loft; curved/tapered silhouettes use fewer sides in distance LOD.
function loft(m,x,y,z,r1,r2,h,s,c,p,kind='stone',stretch=1){const a=[],b=[];for(let i=0;i<s;i++){let q=i*2*Math.PI/s;a.push([x+Math.cos(q)*r1,y,z+Math.sin(q)*r1*stretch]);b.push([x+Math.cos(q)*r2,y+h,z+Math.sin(q)*r2*stretch])}for(let i=0;i<s;i++){let j=(i+1)%s,q=(i+.5)*2*Math.PI/s;face(m,[a[i],a[j],b[j],b[i]],c,[Math.cos(q),(r1-r2)/h,Math.sin(q)],p,kind)}face(m,[...b].reverse(),c,[0,1,0],p,kind);face(m,a,c,[0,-1,0],p,kind)}
function roof(m,x,y,z,w,h,d,c,p,hi){ // multi-section gabled silhouette, no geometry inside roadway
 const sec=hi?[[-.5,0],[-.36,.17],[0,1],[.36,.17],[.5,0]]:[[-.5,0],[0,1],[.5,0]];for(let j=0;j<sec.length-1;j++){let [a,b]=sec[j],[q,r]=sec[j+1];face(m,[[x-w/2,y+h*b,z+a*d],[x+w/2,y+h*b,z+a*d],[x+w/2,y+h*r,z+q*d],[x-w/2,y+h*r,z+q*d]],c,[0,1,b-r],p);for(const sign of [-1,1]){const edge=[[x+sign*w/2,y,z+a*d],...(b>0?[[x+sign*w/2,y+h*b,z+a*d]]:[]),...(r>0?[[x+sign*w/2,y+h*r,z+q*d]]:[]),[x+sign*w/2,y,z+q*d]];face(m,edge,p.trim,[sign,0,0],p)}} }
function detail(m,theme,p,x,z,i,hi){const side=Math.sign(x),h=theme==='city'||theme==='neon'?3.2+(i%4)*1.15:2.0+(i%3)*.65,w=3.2,d=3.3; // x always >=7.2; extent <=2.1
 if(theme==='city'||theme==='neon'||theme==='town'){
  box(m,x,0,z,w,h,d,p.wall,p);if(theme==='town'){roof(m,x,h,z,w+.55,.9,d+.6,p.roof,p,hi);box(m,x,.05,z+d/2+.02,1.02,1.25,.05,p.roof,p);for(const a of [-1,1])box(m,x+a*1.15,0,z+d/2+.05,.14,h,.14,p.trim,p);if(hi)for(const a of [-1,1])loft(m,x+a*.85,1.45,z+d/2+.15,.15,.15,.34,10,p.accent,p,'metal')}
  else{box(m,x,h,z,w+.18,.18,d+.18,p.roof,p);if(theme==='city'){box(m,x+side*.65,h+.18,z-.45,.85,.65,1.1,p.wall,p);if(hi){for(let j=0;j<4;j++)box(m,x-1.15+j*.67,.4+(j%2)*.85,z+d/2+.02,.38,.64,.045,p.roof,p);box(m,x,0,z+d/2+.4,1.4,.25,.65,p.trim,p)}}else {for(let j=0;j<(hi?4:1);j++)box(m,x-1.15+j*.65,.42,z+d/2+.03,.16,h-.6,.055,p.accent,p,'metal');box(m,x,h+.18,z,.75,.75,1.1,p.trim,p,'metal')}}
 }else if(theme==='abyss'){loft(m,x,0,z,1.75,1.13,h,hi?9:5,p.wall,p,'stone',.83);loft(m,x,h,z,1.13,.16,.65,hi?9:5,p.roof,p,'stone',.83);if(hi){loft(m,x+side*.55,0,z+1.65,.65,.20,1.15,7,p.trim,p);box(m,x-side*1.45,.02,z,.12,.025,2.6,p.accent,p)}}
 else {loft(m,x,0,z,1.65,.9,.52,hi?12:6,p.wall,p);loft(m,x,.52,z,.31,.18,h,hi?10:5,p.trim,p,'metal');loft(m,x,h+.52,z,.87,.06,.85,hi?10:5,p.accent,p,'metal');if(hi){for(const a of [-1,1])loft(m,x+a*.86,.3,z+.9,.31,.04,.95,6,p.accent,p,'metal')}}
}
const finish=m=>({...m,vertices:m.positions.length/3,triangles:m.indices.length/3});
export function worldAssets(theme,low=false){const p=WORLDS[theme];if(!p)throw Error('bad world');const road=mesh(),dashes=mesh(),near=mesh(),far=mesh(),sky=mesh(),cue=mesh(),weather=mesh();
 box(road,0,-.22,-22,55,.20,62,p.ground,p);box(road,0,-.06,-22,8.6,.06,54,p.road,p);
 for(const sign of [-1,1])box(road,sign*4.46,0,-22,.21,.07,54,p.edge,p);
 for(let row=0;row<21;row++)for(let l=0;l<3;l++)box(dashes,(l-1)*2.15,.012,5-row*3,.048,.008,1.4,p.edge,p);
 for(let row=0;row<9;row++)for(const side of [-1,1]){const z=-3-row*5.4,x=side*(7.2+(row%3)*.72);const close=row<3;detail(close?near:far,theme,p,x,z,row,!low&&close);if(!low&&close)box(near,side*5.05,.01,z,.12,.07,1.1,p.trim,p)}
 for(let i=0;i<9;i++){const x=(i-4)*6.1,h=4.5+(i%3)*1.8;loft(sky,x,0,-53-(i%2)*3,3.8,theme==='city'||theme==='neon'?3.4:.5,h,theme==='city'||theme==='neon'?4:7,p.wall,p,'stone',.85)}
 // Theme-specific roadside silhouette; all new geometry stays outside lanes.
 for(let i=0;i<8;i++)for(const side of [-1,1]){const z=-2-i*6.1,x=side*(6.35+(i%2)*.45),m=i<4?near:far,hi=!low&&i<4;
  box(m,side*5.05,-.025,z,.96,.14,5.6,p.trim,p);
  if(theme==='city'){box(m,x,.12,z,1.0,.40,1.25,p.roof,p);loft(m,x,.52,z,.13,.10,2.0,hi?10:6,p.trim,p,'metal');box(m,x,2.42,z,.58,.18,.38,p.accent,p,'signal');if(i%2===0){box(m,side*8.0,2.9,z,1.8,.85,.15,p.roof,p);box(m,side*8.0,3.04,z+.09,1.45,.53,.05,p.accent,p,'signal')}}
  else if(theme==='neon'){loft(m,x,.1,z,.30,.20,2.6,hi?8:5,p.roof,p,'metal');box(m,x,1.36,z,.09,1.1,.15,p.accent,p,'signal');box(m,x,2.73,z,1.25,.14,.32,p.trim,p,'signal')}
  else if(theme==='abyss'){loft(m,x,.1,z,.64,.45,.68,hi?9:5,p.wall,p);loft(m,x,.78,z,.38,.04,1.22,hi?8:5,p.accent,p,'signal');box(m,x+side*.76,.15,z,.22,.045,2.1,p.trim,p,'signal')}
  else if(theme==='alien'){loft(m,x,.1,z,.40,.13,1.5,hi?9:5,p.trim,p);loft(m,x,1.6,z,.68,.10,.42,hi?12:6,p.accent,p,'metal');loft(m,x,.10,z+.85,.33,.06,.62,6,p.accent,p)}
  else{box(m,x,.1,z,.17,1.9,.17,p.trim,p);box(m,x,1.83,z,.74,.14,.22,p.roof,p);loft(m,x,1.30,z,.24,.24,.45,hi?12:6,p.accent,p,'signal');roof(m,x,1.76,z,.70,.25,.64,p.roof,p,hi);if(i%2===0){box(m,side*8,2.45,z,1.9,.40,.12,p.trim,p);box(m,side*8,2.52,z+.07,1.54,.25,.025,p.accent,p,'metal')}}
 }
 // Non-interactive visual readability fixtures only: open portal outline and hazard floor bars.
 const gate='80d0a5',hazard='ed9869';for(const x of [-4.02,-2.15])box(cue,x,.01,-4.6,.08,1.28,.08,gate,p,'signal');box(cue,-3.085,1.27,-4.6,1.95,.055,.08,gate,p,'signal');box(cue,-3.085,.025,-4.6,1.95,.025,.13,gate,p,'signal');for(let i=0;i<4;i++)box(cue,2.28+i*.48,.027,-4.6,.24,.022,.15,hazard,p,'signal');
 const rain=p.weatherType==='rain',mist=p.weatherType==='mist';loft(weather,0,0,0,rain?.028:mist?.25:.05,rain?.018:mist?.12:.018,rain?.62:mist?.035:.09,4,p.weather,p,'metal');
 return Object.fromEntries(Object.entries({worldRoad:road,worldDashes:dashes,worldNear:near,worldFar:far,worldSky:sky,worldCue:cue,worldWeather:weather}).map(([k,m])=>[k,finish(m)]))}
export const backgroundFor=theme=>rgb(WORLDS[theme].sky);
export function worldFrame(theme,low,tick){const p=WORLDS[theme],g={};for(const k of ['worldRoad','worldSky','worldCue'])g[k]=Float32Array.from(transform(0,0,0,1,1,1));const travel=tick/60*2.4,offset=travel%48.8;g.worldDashes=Float32Array.from(transform(0,0,travel%3,1,1,1));for(const k of ['worldNear','worldFar'])g[k]=Float32Array.from([...transform(0,0,offset,1,1,1),...transform(0,0,offset-48.8,1,1,1)]);const n=low?12:48,arr=[];for(let i=0;i<n;i++){const side=i%2?1:-1,x=side*(4.9+(i%7)*.36),t=low?0:tick/60,z=-2-((i*7.173+t*(p.weatherType==='rain'?1.4:.65))%40),y=.12+((i*.371+(p.weatherType==='rain'?-t*.9:t*.21)+100)%2.8);arr.push(...transform(x,y,z,1,1,1,0))}g.worldWeather=Float32Array.from(arr);return g}
