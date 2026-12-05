// Presentation-only theme; no mutation of simulation, save data or combat RNG.
import {canonicalTheme,heroArt,enemyArt,SUPPORT_ART} from './theme-lab/spec.mjs'
export const THEME_STORAGE='rampage-theme-v1'
const kinds=new Set(Array.from({length:15},(_,i)=>i))
export const themeHeroKeys=Object.freeze([0,1,2,3].map(i=>'MaoshanHero'+i))
export const themeEnemyKeys=Object.freeze([...kinds].map(i=>'MaoshanEnemy'+i))
export const themeSupportKeys=Object.freeze(Array.from({length:10},(_,i)=>'MaoshanSupport'+i))
export const themeModelKeys=Object.freeze([...themeHeroKeys,...themeEnemyKeys,...themeSupportKeys])
export const supportThemeKey=(state,type,evolved=false)=>runTheme(state)==='maoshan'&&Number.isInteger(type)&&type>=0&&type<8?themeSupportKeys[evolved&&[4,5].includes(type)?type+4:type]:null
export const themeTown=state=>runTheme(state)==='maoshan'&&Number.isInteger(state.world)&&state.world>=0&&state.world<4
export const themeWeaponId=(state,index)=>runTheme(state)==='maoshan'&&Number.isInteger(index)&&index>=0&&index<9?index:null
export function themeSupportTypes(state){if(runTheme(state)!=='maoshan')return [];const counts=Array.from({length:8},(_,i)=>Math.max(0,Math.min(23,Math.trunc(state.army?.[i]||0)-(i===0?1:0)))),out=[];for(let i=1;i<8;i++)if(counts[i]>0){out.push(i);counts[i]--}for(let i=7;i>=0;i--)while(counts[i]-->0&&out.length<23)out.push(i);return out;}
export function createThemePreference(storage){
 let chosen='classic';try{chosen=canonicalTheme(storage?.getItem(THEME_STORAGE))}catch{}
 const runs=new WeakMap()
 return {get:()=>chosen,set(value){chosen=canonicalTheme(value);try{storage?.setItem(THEME_STORAGE,chosen)}catch{}return chosen},lock(state){if(!state||typeof state!=='object')return 'classic';if(!runs.has(state))runs.set(state,chosen);return runs.get(state)},forRun(state){return state&&runs.get(state)||'classic'}}
}
let prefs=createThemePreference(null)
export function runTheme(state){return prefs.forRun(state)}
export function lockTheme(state){return prefs.lock(state)}
export function heroThemeKey(state){
 // Existing purchased/equipped fun costumes, skin and growth outfits take priority in this sample.
 return runTheme(state)==='maoshan'&&!state.heroRide&&!state.funCostume&&!state.skin&&!state.outfitTier&&!state.heroEpic?themeHeroKeys[state.role]??null:null
}
export function enemyThemeKey(state,e){
 if(runTheme(state)!=='maoshan'||!e||e.nest||e.hiddenBoss||e.worldBoss||e.bossArt||e.giant||e.fixed)return null;
 return e.boss?'MaoshanEnemy8':kinds.has(e.kind)?'MaoshanEnemy'+e.kind:null
}
export function installThemeSelector(select){
 if(!select)return;
 let storage;try{storage=globalThis.localStorage}catch{}
 prefs=createThemePreference(storage)
 select.value=prefs.get()
 select.addEventListener('change',()=>{select.value=prefs.set(select.value)})
}
const ink='#20343F',paper='#FFE5A1',gold='#F5C04C'
function path(c,points,fill,stroke=ink,width=.075){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.lineJoin='round';c.stroke()}}
function box(c,x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
function ellipse(c,x,y,rx,ry,col,stroke){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=col;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=.065;c.stroke()}}
export function paintThemeHero(c,state,x,y,k,pose,t){
 const key=heroThemeKey(state);if(!key)return false;const a=heroArt(state.role),step=Math.sin(t*6*(pose.rate||1))*(pose.bob||0)*180/18;
 c.save();try{c.translate(x,y);c.scale(18*k,18*k);c.lineJoin='round';
 for(const side of [-1,1])box(c,side*.36-.18,-.22+step*side,.36,.70,ink);
 path(c,[[-.68,-1.28],[.68,-1.28],[1.05,.20],[.15,.07],[0,.15],[-.15,.07],[-1.05,.20]],a.cloth);
 path(c,[[-.62,-1.25],[-.95,.12],[-.60,.06],[0,-1.22]],a.trim,null);
 path(c,[[.62,-1.25],[.95,.12],[.60,.06],[0,-1.22]],paper,null);
 ellipse(c,0,-1.76,.55,.49,'#B9987D',ink);
 path(c,[[-.78,-1.86],[-.47,-2.38],[.47,-2.38],[.78,-1.86],[.60,-1.72],[-.60,-1.72]],ink,a.cloth,.11);
 box(c,-.68,-1.95,1.36,.09,gold);
 if(a.shape==='bagua'){ellipse(c,0,-.73,.37,.37,ink,paper);ellipse(c,0,-.83,.18,.18,paper);ellipse(c,0,-.63,.18,.18,ink);ellipse(c,0,-.83,.06,.06,ink);ellipse(c,0,-.63,.06,.06,paper)}
 else if(a.shape==='sash'){path(c,[[-.59,-1.18],[-.40,-1.22],[.54,-.31],[.34,-.25]],gold,null);path(c,[[.59,-1.18],[.40,-1.22],[-.54,-.31],[-.34,-.25]],paper,null)}
 else if(a.shape==='sword'){path(c,[[-.62,.03],[-.75,-.09],[.78,-1.91],[.86,-2.06],[.91,-1.73]],'#A57543',paper)}
 else {for(const side of [-1,1])path(c,[[side*.48,-1.28],[side*1.05,-1.15],[side*.99,-.77],[side*.47,-.86]],a.trim,a.accent,.10);path(c,[[.10,-1.18],[-.30,-.61],[-.02,-.61],[-.15,-.26],[.35,-.85],[.05,-.85]],a.accent,null)}
 return true;}finally{c.restore()}
}
export function paintThemeEnemy(c,state,e,feedback,warning,t){
 const key=enemyThemeKey(state,e);if(!key)return false;const id=e.boss?8:e.kind,a=enemyArt(id),heavy=[2,5,8,9,13].includes(id),w=heavy?.82:id===1?.45:.60,hit=warning||t-(e.lastBodyHit??-100)<.16||t-(e.lastShieldHit??-100)<.12;
 const cloth=hit?feedback:e.mutation==='晶化'?'#24c9ed':e.mutation==='狂暴'?'#ff493e':e.mutation==='巨型'?'#eaa34b':e.feeds?'#9171B3':a.cloth;
 if(id===4||id===14){if(id===14)path(c,[[0,-2.98],[-.73,-2.16],[-.68,-1.03],[-.30,-.53],[0,-.91],[.35,-.48],[.68,-1.12],[.74,-2.16]],cloth);else ellipse(c,0,-1.35,.98,.98,cloth,ink);ellipse(c,0,-1.48,.40,.45,a.skin,ink);ellipse(c,0,-1.48,.16,.23,ink);if(hit)ellipse(c,0,-1.48,.25,.30,feedback,ink);return true;}
 if(id===12){for(const side of [-1,1])for(let i=0;i<4;i++)path(c,[[side*.38,-1.3-i*.19],[side*(1.12+i*.13),-1.75+i*.15],[side*(1.03+i*.13),-.65+i*.05],[side*(.90+i*.13),-.78+i*.05]],cloth);ellipse(c,0,-1.5,.78,.70,cloth,ink);ellipse(c,0,-2.02,.45,.38,a.skin,ink);box(c,-.15,-2.15,.30,.26,paper);return true;}
 if(id===11){path(c,[[-1.1,-.65],[-1.2,-1.45],[.28,-1.48],[.48,-2.45],[.95,-2.63],[1.17,-1.72],[.74,-.85],[.70,-.10],[.35,-.10],[.17,-.74],[-.66,-.74],[-.75,-.12],[-1.02,-.12]],cloth);path(c,[[-.52,-1.54],[.15,-1.54],[.12,-2.30],[-.52,-2.30]],a.skin);box(c,-.28,-2.12,.20,.42,paper);return true;}
 if(id===3){path(c,[[-.38,-1.80],[-1.12,-1.35],[-.89,-.60],[0,-1.15],[.89,-.60],[1.12,-1.35],[.38,-1.80]],cloth)}
 else for(const side of [-1,1])box(c,side*.34-.19,-.48+Math.sin(t*7+e.z*19)*.06*side,.38,.45,ink);
 path(c,[[-w,-1.72],[w,-1.72],[w+.10,-.38],[0,-.30],[-w-.10,-.38]],cloth);
 for(const side of [-1,1]){path(c,[[side*w,-1.59],[side*(w+.29),-1.24],[side*(w+.20),-.96],[side*(w-.06),-1.14]],cloth);ellipse(c,side*(w+.22),-1.07,.14,.20,a.skin,ink)}
 if(heavy)for(const side of [-1,1])path(c,[[side*.43,-1.77],[side*1.06,-1.63],[side*.95,-1.23],[side*.52,-1.35]],'#8B8798');
 ellipse(c,0,-2.04,.52,.49,a.skin,ink);
 const cap=id===8?[[-.74,-2.28],[-.63,-2.96],[-.27,-2.63],[0,-3.09],[.27,-2.63],[.63,-2.96],[.74,-2.28]]:[[-.73,-2.28],[-.48,-2.68],[.48,-2.68],[.73,-2.28]];
 path(c,id===1?[[-.55,-2.30],[0,-3.02],[.55,-2.30]]:cap,'#364A63',ink);
 if(id===5||id===13){for(const side of [-1,1])path(c,[[side*.30,-2.43],[side*(id===13?1.14:.80),id===13?-3.05:-2.85],[side*.60,-2.32]],id===13?'#E7D5B5':cloth);if(id===5)path(c,[[-.90,-1.60],[-.65,-1.92],[.65,-1.92],[.90,-1.60],[.55,-1.20],[0,-1.46],[-.55,-1.20]],'#D5C3D9',ink);}
 // Broad, light value bands survive downsampling better than tiny forehead details.
 path(c,[[-.62,-2.35],[-.48,-2.48],[.48,-2.48],[.62,-2.35]],id===8?gold:a.skin,null);
 if(id===2)path(c,[[-.63,-1.63],[.63,-1.63],[.48,-1.29],[-.48,-1.29]],'#E0D8C7',ink,.06);
 if(id===3)for(const side of [-1,1])path(c,[[side*.62,-1.58],[side*1.23,-1.45],[side*.94,-.72],[side*.64,-1.10]],'#D4C9F2',ink,.06);
 if(id===6||id===10)path(c,[[-.37,-1.57],[.37,-1.57],[0,-.95]],id===6?'#E4CEFA':'#DBF3C9',ink,.06);
 box(c,-.32,-2.13,.18,.10,ink);box(c,.14,-2.13,.18,.10,ink);box(c,-.12,-2.38,.24,.56,paper);box(c,-.04,-2.29,.08,.24,'#A74936');
 if(id===6||id===10){const glow=id===6?'#A88DDA':'#79C6A4';box(c,.82,-2.20,.12,1.87,'#8E6B4A');ellipse(c,.88,-2.42,.32,.32,id===6?glow:ink,glow);if(id===10)ellipse(c,.88,-2.42,.19,.19,ink);else path(c,[[.88,-2.66],[1.07,-2.42],[.88,-2.18],[.69,-2.42]],paper);}
 if(id===7)path(c,[[0,-1.63],[-.22,-1.18],[.08,-1.24],[-.08,-.78],[.32,-1.28],[.10,-1.28],[.21,-1.64]],'#F25A49',ink);
 if(id===9)path(c,[[.31,-1.75],[.83,-1.88],[1.18,-1.48],[1.03,-.68],[.60,-.45],[.24,-.94]],'#456B86','#8DDBFF',.10);
 if(e.elite&&!e.boss)path(c,[[0,-2.95],[-.15,-2.70],[.15,-2.70]],gold,ink,.04);
 return true
}

export function paintThemeWeapon(c,state,index,k,quality,rank,flash,staff,qualityColor){
 if(themeWeaponId(state,index)===null||!heroThemeKey(state))return false;
 c.save();try{c.scale(k,k);const q=Number.isFinite(quality)?quality:0,edge=q?qualityColor:gold;
 if(index===0){path(c,[[-4,0],[4,0],[4,16],[0,20],[-4,16]],paper,ink,1);box(c,-1,3,2,11,'#A74936');box(c,-3,5,6,1.8,'#A74936');box(c,-3,11,6,1.8,'#A74936');box(c,-5,0,10,2,edge)}
 else if(index===2){box(c,-2,-16,4,16,'#986D43');path(c,[[-5,-20],[5,-20],[6,-14],[8,-11],[-8,-11],[-6,-14]],gold,ink,1);ellipse(c,0,-11,7,2,edge,ink);ellipse(c,0,-8,2,2,paper,ink)}
 else if(index===1){box(c,-2,0,4,21,'#986D43');path(c,[[-13,5],[0,12],[13,5],[9,0],[0,6],[-9,0]],gold,ink,1);path(c,[[-1,0],[1,0],[0,24]],paper,ink,.7)}
 else if(index===3){path(c,[[-5,1],[5,1],[3,18],[0,24],[-3,18]],paper,ink,1);box(c,-6,2,12,3,edge);box(c,-1,7,2,10,'#A74936')}
 else if(index===4||index===5){box(c,-5,0,10,17,'#986D43');for(let i=0;i<(index===4?3:5);i++){const x=(i-(index===4?1:2))*4;path(c,[[x-2,6],[x+2,6],[x+3,20],[x,23],[x-3,20]],paper,ink,.8)}box(c,-7,1,14,3,edge)}
 else if(index===6||index===7){box(c,-2,-25,4,28,'#986D43');const gemColor=index===6?'#8DDBFF':'#B6A5E0';path(c,[[0,-34],[7,-26],[0,-18],[-7,-26]],gemColor,ink,1);ellipse(c,0,-23,8,3,edge,ink)}
 else{box(c,-5,0,10,20,ink);path(c,[[-9,4],[9,4],[6,23],[-6,23]],gold,ink,1);box(c,-3,7,6,14,'#81E1D2');box(c,-8,20,16,3,edge)}
 for(let i=0;i<Math.min(5,rank||0);i++)box(c,-3,staff?-8+i*1.6:5+i*2.0,6,1,edge);
 if(flash>0){c.globalAlpha=Math.min(.9,flash);path(c,[[0,staff?-29:-9],[4,staff?-22:-2],[0,staff?-15:5],[-4,staff?-22:-2]],paper,edge,1)}
 return true;}finally{c.restore()}
}
export function paintThemeSupport(c,state,x,y,r,type=1){
 if(!supportThemeKey(state,type))return false;const a=SUPPORT_ART[type],evolved=[4,5].includes(type)&&(state.army[type]??0)>=3;c.save();try{c.translate(x,y);c.scale(r,r);
 if(type===4){for(const side of [-1,1])box(c,side*1.0-.20,-1.20,.40,1.20,ink);path(c,[[-1.12,-1.25],[-.86,-1.74],[.86,-1.74],[1.12,-1.25],[.92,-.15],[-.92,-.15]],a.cloth);path(c,[[-.82,-1.78],[0,-2.25],[.82,-1.78]],a.trim);box(c,-.17,-2.40,.34,.85,a.accent);if(evolved)box(c,-1.05,-.85,2.10,.34,gold);return true;}
 if(type===5){for(const side of [-1,1]){box(c,side*.58-.28,-.85,.56,.85,a.trim);path(c,[[side*.56,-2.17],[side*1.20,-2.02],[side*1.10,-1.04],[side*.60,-1.20]],a.cloth)}path(c,[[-.75,-2.35],[.75,-2.35],[.60,-.80],[-.60,-.80]],a.cloth);ellipse(c,0,-2.55,.49,.37,a.trim,a.accent);path(c,[[0,-2.12],[-.30,-1.58],[0,-1.58],[-.12,-1.13],[.32,-1.77],[.04,-1.77]],a.accent);if(evolved)ellipse(c,0,-2.58,.67,.48,'#C5DDE7',ink);return true;}
 path(c,[[-.75,-1.70],[.75,-1.70],[1,-.35],[0,-.25],[-1,-.35]],a.cloth);ellipse(c,0,-2.05,.55,.48,'#C8AD91',ink);path(c,type===1?[[-.85,-2.12],[0,-2.81],[.85,-2.12]]:type===2||type===6?[[-.74,-2.16],[-.36,-2.78],[.36,-2.78],[.74,-2.16]]:[[-.76,-2.16],[-.56,-2.58],[.56,-2.58],[.76,-2.16]],a.accent,ink);box(c,-.19,-1.39,.38,.70,paper);
 if(type===2||type===6){box(c,.78,-2.05,.13,1.75,a.trim);ellipse(c,.85,-2.13,.25,.25,a.accent,ink);if(type===6){box(c,-.36,-1.13,.72,.14,a.accent);box(c,-.07,-1.43,.14,.73,a.accent)}}if(type===3||type===7){for(const side of [-1,1])path(c,[[side*.45,-1.74],[side*1.05,-1.58],[side*.91,-1.12],[side*.53,-1.20]],a.trim,a.accent);if(type===7)path(c,[[.47,-1.58],[.99,-1.45],[.83,-.58],[.49,-.81]],a.accent,ink)}
 return true}finally{c.restore()}
}

// THEME IV: shared foreground presentation, never creates targets or changes combat.
export function paintThemeThunder(c,state,m,x,y,r,fade,reduce,low,height){
 if(runTheme(state)!=='maoshan')return null;
 const clamp=v=>Math.max(0,Math.min(1,v)),local=m.local;
 const stage=reduce?'static':local<-.36?'seal':local<0?'charge':local<.33?'strike':'decay';
 const tail=stage==='decay'?clamp(1-(local-.65)/1.02):1;
 const alpha=a=>{c.globalAlpha=clamp(a*fade)};
 const oval=(rx,ry,color,a,w=0)=>{alpha(a);c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);if(w){c.strokeStyle=color;c.lineWidth=w;c.stroke()}else{c.fillStyle=color;c.fill()}};
 const line=(pts,color,w,a)=>{alpha(a);c.strokeStyle=color;c.lineWidth=w;c.beginPath();pts.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.stroke()};
 const gold='#F5D58B',blue='#8DDBFF';
 c.save();try{
  c.globalCompositeOperation='source-over';c.lineCap='round';c.lineJoin='round';
  const rr=r*(stage==='decay'?.78+.22*tail:1),ry=rr*.42;
  oval(rr*1.03,ry*1.08,'#263B53',.44*tail);
  oval(rr,ry,gold,.91*tail,Math.max(1.3,r*.060));
  oval(rr*.79,ry*.79,blue,.76*tail,Math.max(1,r*.036));
  // Batch all symbolic ticks in one stroke, rather than one stroke per tick.
  const n=low?6:8;alpha(.85*tail);c.strokeStyle=gold;c.lineWidth=Math.max(1,r*.036);c.beginPath();
  for(let i=0;i<n;i++){const a=i*Math.PI*2/n,px=x+rr*.89*Math.cos(a),py=y+ry*.89*Math.sin(a),s=r*.065;c.moveTo(px-s,py);c.lineTo(px+s,py);c.moveTo(px,py-s*.75);c.lineTo(px,py+s*.75)}c.stroke();
  line([[x,y-ry*.54],[x+rr*.28,y],[x,y+ry*.54],[x-rr*.28,y],[x,y-ry*.54]],gold,Math.max(1.1,r*.045),.90*tail);
  if(reduce||stage==='seal')return stage;
  if(stage==='charge'){
   const q=clamp((local+.36)/.36),h=Math.min(height*.21,r*2.3),n=low?3:5;
   for(let i=0;i<n;i++){const a=i*2.399+m.i*.57,px=x+Math.cos(a)*r*(.82-.46*q),py=y-h*(1-q*.61)+Math.sin(a)*r*.23;
    line([[px,py],[x+(px-x)*.36,y-r*.39]],blue,Math.max(1,r*.035),.27+.30*q)}
   oval(rr*.37,ry*.31,blue,.22+.24*q);return stage;
  }
  if(stage==='strike'){
   const q=clamp(local/.33),h=Math.min(height*.40,r*4.7),a=(1-q)*.87+.10,pts=[];
   for(let i=0;i<=6;i++)pts.push([x+(i===6?0:Math.sin((i+1)*2.31+m.i*.71)*r*.27),y-h*(1-i/6)]);
   if(!low)line(pts,'#627FE2',r*.34,a*.24);
   line(pts,blue,Math.max(2,r*.16),a);line(pts,'#E8F8FF',Math.max(1.1,r*.055),a*.91);
   for(const side of [-1,1])line([[x,y],[x+side*r*.47,y-r*.20],[x+side*r*.80,y-r*.05]],blue,Math.max(1,r*.045),a*.72);
   oval(rr*(.62+q*.36),ry*(.66+q*.23),gold,.64*(1-q),Math.max(1,r*.05));return stage;
  }
  const q=clamp((local-.33)/1.35);alpha(.58*tail);c.fillStyle=blue;c.beginPath();
  for(let i=0;i<(low?3:5);i++){const a=i*2.399+m.i*.65,px=x+Math.cos(a)*rr*(.38+.34*q),py=y+Math.sin(a)*ry*.63-r*q*.48,size=Math.max(.8,r*.038);c.moveTo(px+size,py);c.arc(px,py,size,0,Math.PI*2)}c.fill();
  return stage;
 }finally{c.restore()}
}
