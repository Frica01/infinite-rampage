const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
function boot(dir,initialSeed=42){let seed=initialSeed;const math=Object.create(Math);math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const els={};const el=()=>({style:{},children:[],value:'0',hidden:false,classList:{toggle(){}},append(x){this.children.push(x)},setAttribute(){},addEventListener(){},getContext(){return new Proxy({}, {get:()=>()=>{}})}});
 const c=vm.createContext({document:{getElementById(id){return els[id]??=el()},createElement:el},innerWidth:800,innerHeight:900,devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},localStorage:{getItem(){return '{"campaignUnlocked":7}'},setItem(){}},Math:math,console});
 for(const f of ['visuals.js','boss-skills.js','game.js'])vm.runInContext(fs.readFileSync(path.join(dir,f),'utf8'),c);
 return code=>vm.runInContext(code,c);
}
const policy=`(()=>{selected=ROLE;start('campaign',STAGE);const times={};let lastRows=0,peak=0,bossAt=null,awaken=null,full=null,first=null;
 for(let i=0;i<180*60&&phase==='play';i++){
  if(i%9===0){const g=s.gates[0];let lane=s.lane;
   if(g&&g.z<.15){let best=-Infinity;for(let j=0;j<3;j++){const id=g.ids[j],r=buildGateRoute[id],name=buffs[id][0],p=s.buildPoints[r]||0;
    let score=negative.has(id)?-100:riskGates.has(id)?-4:rareEvolutionGates.has(id)?1:2;
    if(r===0)score+=4;if(r===3)score+=s.team<4?7:2;if(p<4&&r>=0)score+=p*1.4;if(p===4)score-=3;
    if(name.includes('弹道'))score+=3;if(name.includes('攻击 +'))score+=3;if(name.includes('回复')&&s.hp<s.maxHp*.65)score+=10;
    if(r===5&&p===1)score+=2;if(r===ROUTE&&p<4)score+=25;if(name.includes("回复")&&s.hp<s.maxHp*.30)score+=100;if(score>best){best=score;lane=j-1;}}}
   else{const near=s.enemies.filter(e=>!e.dead&&e.z<1.35).sort((a,b)=>a.z-b.z);const boss=near.find(e=>e.fixed);const loot=s.loot.filter(o=>!o.dead&&o.z<.6).sort((a,b)=>a.z-b.z)[0];
    if(near[0]&&near[0].z<.35&&!near[0].fixed)lane=Math.round(near[0].lane);else if(loot)lane=Math.round(loot.lane);else if(boss?.parts)lane=boss.parts.weapon.hp>0?boss.parts.weapon.lane:boss.parts.armor.hp>0?boss.parts.armor.lane:boss.parts.coreLane;else if(near[0])lane=Math.round(near[0].lane);
    const danger=l=>s.enemies.some(e=>!e.dead&&e.fixed&&e.cast?.lanes.includes(l))||s.hostile.some(b=>!b.dead&&b.z<.17&&Math.abs(b.lane-l)<.45)||s.weatherActive&&s.weatherLane===l;
    if(danger(lane))lane=[0,-1,1].filter(l=>!danger(l)).sort((a,b)=>Math.abs(a-lane)-Math.abs(b-lane))[0]??lane;
   }s.lane=Math.max(-1,Math.min(1,lane));}
  const g=s.gates[0];update(1/60);if(bossAt===null&&s.enemies.some(e=>e.fixed&&!e.dead))bossAt=s.t;if(g?.used&&first===null)first=s.t;if(awaken===null&&s.buildPoints.some(p=>p>=2))awaken=s.t;if(full===null&&s.buildPoints.some(p=>p>=4))full=s.t;peak=Math.max(peak,s.peakDps||0);
 }
 return {weapon:s.weapon, hp:s.hp, maxHp:s.maxHp, stage:STAGE+1,role:ROLE,route:ROUTE,points:s.buildPoints[ROUTE],bossSeconds:bossAt===null?null:Math.round((s.t-bossAt)*10)/10,time:Math.round(s.t*10)/10,first:first&&Math.round(first*10)/10,awaken:awaken&&Math.round(awaken*10)/10,full:full&&Math.round(full*10)/10,win:!!s.won,wave:s.wave,kills:s.kills,defense:s.defense,peak:Math.round(peak),fusionMask:s.fusionMask||0,firstFusion:Number.isFinite(s.firstFusionAt)?Math.round(s.firstFusionAt*10)/10:null};})()`;

// 96 runs/version: all stage/hero pairs with three independent seeds and rotated route preferences.
const dir=process.argv[2]||process.cwd(),rows=[];
for(let stage=0;stage<8;stage++){for(let role=0;role<4;role++)for(let rep=0;rep<3;rep++){
 const route=(stage+role+rep*2)%6,seed=(Number(process.argv[3])||41000)+stage*1009+role*103+rep*17;
 const r=boot(dir,seed)(policy.replaceAll('ROLE',role).replaceAll('STAGE',stage).replaceAll('ROUTE',route));rows.push({...r,seed});
 }console.error('stage '+(stage+1)+' done');}
const summary=group=>({runs:group.length,wins:group.filter(r=>r.win).length,completed:group.filter(r=>r.points===4).length,earlyLoss:group.filter(r=>!r.win&&r.wave<=2).length});
const result={total:summary(rows),heroes:Array.from({length:4},(_,i)=>summary(rows.filter(r=>r.role===i))),routes:Array.from({length:6},(_,i)=>summary(rows.filter(r=>r.route===i))),stages:Array.from({length:8},(_,i)=>summary(rows.filter(r=>r.stage===i+1))),rows};
assert(rows.every(r=>Number.isFinite(r.time)&&Number.isFinite(r.peak)&&r.points>=0&&r.points<=4));console.log(JSON.stringify(result,null,2));
