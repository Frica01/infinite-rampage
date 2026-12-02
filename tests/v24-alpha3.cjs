const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
function boot(dir,initialSeed=42){let seed=initialSeed;const math=Object.create(Math);math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const els={};const el=()=>({style:{},children:[],value:'0',hidden:false,classList:{toggle(){}},append(x){this.children.push(x)},setAttribute(){},addEventListener(){},getContext(){return new Proxy({}, {get:()=>()=>{}})}});
 const c=vm.createContext({document:{getElementById(id){return els[id]??=el()},createElement:el},innerWidth:800,innerHeight:900,devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},localStorage:{getItem(){return '{"campaignUnlocked":7}'},setItem(){}},Math:math,console});
 for(const f of ['visuals.js','boss-skills.js','game.js'])vm.runInContext(fs.readFileSync(path.join(dir,f),'utf8'),c);
 return code=>vm.runInContext(code,c);
}
const run=boot(process.cwd()),pass=x=>console.log('PASS: '+x);
// All rows below are production-generated. Only combat is disabled to isolate timing.
const timeline=run(`(()=>{start('endless');s.spawn=s.lootTimer=s.nestTimer=999;s.timers.fill(999);const times=[];for(let i=0;i<60*60;i++){const g=s.gates[0];if(g){const index=g.ids.findIndex(id=>buildGateRoute[id]===0&&!negative.has(id));s.lane=(index>=0?index:0)-1;}update(1/60);if(g?.used)times.push(s.t)}return {times,awake:s.firstAwakenAt,full:s.firstEvolutionAt,points:s.buildPoints[0],rows:s.gateRows}})()`);
console.log('Opening schedule (combat isolated): '+JSON.stringify(timeline));
assert(timeline.times.length>=6&&timeline.times[0]<8&&timeline.awake<20&&timeline.full<36&&timeline.points===4);
for(let i=1;i<4;i++)assert(Math.abs(timeline.times[i]-timeline.times[i-1]-8.7)<.06);
assert(Math.abs(timeline.times[4]-timeline.times[3]-9.9)<.06&&Math.abs(timeline.times[5]-timeline.times[4]-11.4)<.06);
pass('actual gate crossings: first under 8s, four accelerated rows, then standard spacing; concentrated route awakens and evolves');
assert(run(`(()=>{for(let stage=0;stage<8;stage++)for(let wave=1;wave<=5;wave++)for(let t=0;t<22;t+=.5){const a={mode:'campaign',campaignStage:stage,wave,t,lockedTime:0,world:campaignStages[stage].world,eventKind:'surge'};const d=campaignRhythm(a,difficulty(wave,t));const lo=spawnRhythm(a,d,10),hi=spawnRhythm(a,d,1e8);if(JSON.stringify(lo)!==JSON.stringify(hi))return false;if(d.rest&&(lo.count!==1||lo.batches!==1||lo.interval<d.interval))return false;}return true})()`));
assert(run(`(()=>{const a={mode:'endless',wave:6,t:125,lockedTime:0,world:0},d=difficulty(6,15);return spawnRhythm(a,d,1e8).count>spawnRhythm(a,d,10).count})()`));
pass('all eight campaign rhythms and waves 1–5: independent of DPS; real single-enemy recovery even during special surge; endless late pressure retained');
run(`start('campaign');s.t=19;s.spawn=0;s.gate=s.nestTimer=s.lootTimer=999;s.timers.fill(999);s.eventKind='surge';s.eventLeft=10;update(1/60)`);assert(run('s.enemies.length===1&&s.spawn>7'));pass('actual spawn path during recovery uses exactly one enemy even with surge event');
assert(run(`(()=>{for(let stage=0;stage<8;stage++){let a={mode:'campaign',campaignStage:stage,wave:1};const hp=campaignStages[stage].hp;if(Math.abs(campaignEnemyMultiplier(a)-(1+(hp-1)*(stage>=4?.22:.40)))>1e-8||campaignEnemyMultiplier(a,true)!==hp)return false;a.wave=2;if(Math.abs(campaignEnemyMultiplier(a)-(1+(hp-1)*(stage>=4?.50:.70)))>1e-8)return false;a.wave=3;if(campaignEnemyMultiplier(a)!==hp)return false;}return campaignEnemyMultiplier({mode:'endless'})===1})()`));
run(`start('campaign',7);s.wave=1;enemy(false,0,0);enemy(true,8,0,1.18,false,true);`);
assert(run('Math.abs(s.enemies[0].max/(enemyBaseHp*worldRules[s.world].enemyHp*(s.enemies[0].elite?2.2:1))-campaignEnemyMultiplier(s))<1e-8&&Math.abs(s.enemies[1].max-bossBaseHp(1,true,false)*campaignStages[7].hp)<1e-8'));
pass('late campaign extra normal HP ramps 40%/70%/100% or 22%/50%/100% (stages 5–8); real enemy and fixed boss spawn formulas verified; endless and base unchanged');
run(`start('endless');s.spawn=s.lootTimer=s.nestTimer=999;s.timers.fill(999);enemy(true,8,0,.52,false,true);s.enemies[0].hp=s.enemies[0].max=1e12;s.enemies[0].shot=999;s.hp=s.maxHp=1e10;s.bossWave=5;s.wave=5;s.gate=0;update(1/60)`);
assert(run('s.gates[0].row===0&&s.gates[0].z>openingGateZ&&s.gate===bossGateRest'));
run(`s.gates[0].z=.06001;update(.001)`);assert(run('s.gate===bossGateRest&&s.firstGateAt===s.t'));pass('boss gate timing takes precedence even during accelerated opening, flow still crosses');
run(`start('endless');s.spawn=s.gate=999;s.timers.fill(999);globalThis.cross3=id=>{s.gates=[{z:.06001,ids:[id,id,id]}];update(.001)};cross3(0);cross3(0)`);assert(run('s.banner.kind==="evolution"&&s.banner.title.includes("初阶觉醒")&&s.firstAwakenAt===s.t'));
run(`bossBanner(s,'100 连杀','火力全开');cross3(0);cross3(0)`);assert(run('s.banner.kind==="evolution"&&s.banner.title.includes("终阶进化")&&s.firstEvolutionAt===s.t&&growthTimeline(s).includes("首次进化")'));
run(`bossBanner(s,'首领','首领降临 · 战场封锁');cross3(5);cross3(5)`);assert(run('s.banner.kind==="boss"'));run(`start('endless')`);assert(run('!s.firstGateAt&&!s.firstAwakenAt&&!s.firstEvolutionAt'));pass('evolution banner supersedes combos, respects boss banner, timeline resets per run');
// Unmodified combat stats, empty training, actual gate offers and lane movement. A deterministic heuristic, not human play.
const policy=`(()=>{selected=ROLE;start('campaign',STAGE);const times={};let lastRows=0,peak=0,awaken=null,full=null,first=null;
 for(let i=0;i<180*60&&phase==='play';i++){
  if(i%9===0){const g=s.gates[0];let lane=s.lane;
   if(g&&g.z<.15){let best=-Infinity;for(let j=0;j<3;j++){const id=g.ids[j],r=buildGateRoute[id],name=buffs[id][0],p=s.buildPoints[r]||0;
    let score=negative.has(id)?-100:riskGates.has(id)?-4:rareEvolutionGates.has(id)?1:2;
    if(r===0)score+=4;if(r===3)score+=s.team<4?7:2;if(p<4&&r>=0)score+=p*1.4;if(p===4)score-=3;
    if(name.includes('弹道'))score+=3;if(name.includes('攻击 +'))score+=3;if(name.includes('回复')&&s.hp<s.maxHp*.65)score+=10;
    if(r===5&&p===1)score+=2;if(score>best){best=score;lane=j-1;}}}
   else{const near=s.enemies.filter(e=>!e.dead&&e.z<1.35).sort((a,b)=>a.z-b.z);const boss=near.find(e=>e.fixed);const loot=s.loot.filter(o=>!o.dead&&o.z<.6).sort((a,b)=>a.z-b.z)[0];
    if(near[0]&&near[0].z<.35&&!near[0].fixed)lane=Math.round(near[0].lane);else if(loot)lane=Math.round(loot.lane);else if(boss?.parts)lane=boss.parts.weapon.hp>0?boss.parts.weapon.lane:boss.parts.armor.hp>0?boss.parts.armor.lane:boss.parts.coreLane;else if(near[0])lane=Math.round(near[0].lane);
    const danger=l=>s.hostile.some(b=>!b.dead&&b.z<.17&&Math.abs(b.lane-l)<.45)||s.weatherActive&&s.weatherLane===l;
    if(danger(lane))lane=[0,-1,1].filter(l=>!danger(l)).sort((a,b)=>Math.abs(a-lane)-Math.abs(b-lane))[0]??lane;
   }s.lane=Math.max(-1,Math.min(1,lane));}
  const g=s.gates[0];update(1/60);if(g?.used&&first===null)first=s.t;if(awaken===null&&s.buildPoints.some(p=>p>=2))awaken=s.t;if(full===null&&s.buildPoints.some(p=>p>=4))full=s.t;peak=Math.max(peak,s.peakDps||0);
 }
 return {stage:STAGE+1,role:ROLE,time:Math.round(s.t*10)/10,first:first&&Math.round(first*10)/10,awaken:awaken&&Math.round(awaken*10)/10,full:full&&Math.round(full*10)/10,win:!!s.won,wave:s.wave,kills:s.kills,defense:s.defense,peak:Math.round(peak),fusionMask:s.fusionMask||0,firstFusion:Number.isFinite(s.firstFusionAt)?Math.round(s.firstFusionAt*10)/10:null};})()`;
if(process.argv[2]){
 for(const dir of [process.argv[2],process.cwd()]){const rows=[];for(let stage=0;stage<8;stage++)for(let role=0;role<4;role++)rows.push(boot(dir,1000+stage*17+role)(policy.replaceAll('ROLE',role).replaceAll('STAGE',stage)));
 const summary={runs:rows.length,wins:rows.filter(r=>r.win).length,reachedBoss:rows.filter(r=>r.wave===5).length,awakenBy30:rows.filter(r=>r.awaken!==null&&r.awaken<=30).length,evolvedBy60:rows.filter(r=>r.full!==null&&r.full<=60).length,fused:rows.filter(r=>r.fusionMask).length,fusedBy60:rows.filter(r=>r.firstFusion!==null&&r.firstFusion<=60).length,meanKills:Math.round(rows.reduce((n,r)=>n+r.kills,0)/rows.length*10)/10};
 console.log('Bot '+path.basename(path.dirname(dir))+': '+JSON.stringify(summary));console.log(JSON.stringify(rows));
 assert(rows.every(r=>Number.isFinite(r.time)&&Number.isFinite(r.peak)));}
}
// Optional targeted recipe runs: prioritize ingredients and still take emergency heals.
if(process.env.RAMPAGE_FUSION_POLICY==='1'){
 const rows=[];
 for(let recipe=0;recipe<4;recipe++)for(let role=0;role<4;role++){
  const stage=role%2,script=policy.replace('let score=negative.has(id)?-100:riskGates.has(id)?-4:rareEvolutionGates.has(id)?1:2;',`let score=negative.has(id)?-100:riskGates.has(id)?-4:rareEvolutionGates.has(id)?1:2;const pair=fusionRecipes[${recipe}].routes;`)
   .replace('if(r===5&&p===1)score+=2;',`if(r===5&&p===1)score+=2;if(pair.includes(r)&&!fusionActive(s,${recipe})&&p<4){const other=pair.find(x=>x!==r),op=s.buildPoints[other]||0;score+=18+(p<2?3:op>=2?5:0)+(rareEvolutionGates.has(id)?5:0);if(fusionMaskFor(s,r,Math.min(4,p+(rareEvolutionGates.has(id)?2:1)))&(1<<${recipe}))score+=20;}if(name.includes('回复')&&s.hp<s.maxHp*.28)score+=100;`);
  rows.push({...boot(process.cwd(),3000+recipe*101+role)(script.replaceAll('ROLE',role).replaceAll('STAGE',stage)),recipe});
 }
 console.log('Targeted recipe policy (two early stages, four heroes, 16 runs): '+JSON.stringify(rows));
 for(let i=0;i<4;i++){const subset=rows.filter(r=>r.recipe===i);console.log('Recipe '+i+': '+JSON.stringify({runs:subset.length,achieved:subset.filter(r=>r.fusionMask&(1<<i)).length,wins:subset.filter(r=>r.win).length}));}
 assert(rows.every(r=>Number.isFinite(r.time)&&Number.isFinite(r.peak)));
}
