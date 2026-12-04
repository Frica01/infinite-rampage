// Presentation-only theme; no mutation of simulation, save data or combat RNG.
import {canonicalTheme,heroArt,enemyArt} from './theme-lab/spec.mjs'
export const THEME_STORAGE='rampage-theme-v1'
const kinds=new Set([0,2,3,6,7,9,10])
export const themeHeroKeys=Object.freeze([0,1,2,3].map(i=>'MaoshanHero'+i))
export const themeEnemyKeys=Object.freeze([...kinds,8].map(i=>'MaoshanEnemy'+i))
export const themeSupportKeys=Object.freeze(['MaoshanSupport1'])
export const themeModelKeys=Object.freeze([...themeHeroKeys,...themeEnemyKeys,...themeSupportKeys])
export const supportThemeKey=(state,type)=>runTheme(state)==='maoshan'&&type===1?themeSupportKeys[0]:null
export const themeTown=state=>runTheme(state)==='maoshan'&&state.world===0
export const themeWeaponId=(state,index)=>runTheme(state)==='maoshan'&&[0,2].includes(index)?index:null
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
 const key=enemyThemeKey(state,e);if(!key)return false;const id=e.boss?8:e.kind,a=enemyArt(id),heavy=[2,8,9].includes(id),w=heavy?.82:.60,hit=warning||t-(e.lastBodyHit??-100)<.16||t-(e.lastShieldHit??-100)<.12;
 const cloth=hit?feedback:e.mutation==='晶化'?'#24c9ed':e.mutation==='狂暴'?'#ff493e':e.mutation==='巨型'?'#eaa34b':e.feeds?'#9171B3':a.cloth;
 if(id===3){path(c,[[-.38,-1.80],[-1.12,-1.35],[-.89,-.60],[0,-1.15],[.89,-.60],[1.12,-1.35],[.38,-1.80]],cloth)}
 else for(const side of [-1,1])box(c,side*.34-.19,-.48+Math.sin(t*7+e.z*19)*.06*side,.38,.45,ink);
 path(c,[[-w,-1.72],[w,-1.72],[w+.10,-.38],[0,-.30],[-w-.10,-.38]],cloth);
 for(const side of [-1,1]){path(c,[[side*w,-1.59],[side*(w+.29),-1.24],[side*(w+.20),-.96],[side*(w-.06),-1.14]],cloth);ellipse(c,side*(w+.22),-1.07,.14,.20,a.skin,ink)}
 if(heavy)for(const side of [-1,1])path(c,[[side*.43,-1.77],[side*1.06,-1.63],[side*.95,-1.23],[side*.52,-1.35]],'#8B8798');
 ellipse(c,0,-2.04,.52,.49,a.skin,ink);
 const cap=id===8?[[-.74,-2.28],[-.63,-2.96],[-.27,-2.63],[0,-3.09],[.27,-2.63],[.63,-2.96],[.74,-2.28]]:[[-.73,-2.28],[-.48,-2.68],[.48,-2.68],[.73,-2.28]];
 path(c,cap,'#364A63',ink);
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
 else{box(c,-2,-16,4,16,'#986D43');path(c,[[-5,-20],[5,-20],[6,-14],[8,-11],[-8,-11],[-6,-14]],gold,ink,1);ellipse(c,0,-11,7,2,edge,ink);ellipse(c,0,-8,2,2,paper,ink)}
 for(let i=0;i<Math.min(5,rank||0);i++)box(c,-3,staff?-8+i*1.6:5+i*2.0,6,1,edge);
 if(flash>0){c.globalAlpha=Math.min(.9,flash);path(c,[[0,staff?-29:-9],[4,staff?-22:-2],[0,staff?-15:5],[-4,staff?-22:-2]],paper,edge,1)}
 return true;}finally{c.restore()}
}
export function paintThemeSupport(c,state,x,y,r){
 if(!supportThemeKey(state,1))return false;c.save();try{c.translate(x,y);c.scale(r,r);path(c,[[-.75,-1.70],[.75,-1.70],[1,-.35],[0,-.25],[-1,-.35]],'#6B9F96');ellipse(c,0,-2.05,.55,.48,'#C8AD91',ink);path(c,[[-.85,-2.12],[0,-2.81],[.85,-2.12]],'#E4CCA0',ink);box(c,-.19,-1.39,.38,.70,paper);return true}finally{c.restore()}
}
