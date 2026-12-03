// Deterministic simulated novice and targeted build play; not human balance or FPS.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=['visuals.js','boss-skills.js','game.js'].map(f=>fs.readFileSync(f,'utf8'));
const rows=[];
for(let role=0;role<4;role++)for(const targeted of [false,true]){
 let seed=25100+role*31+(targeted?1:0);const math=Object.create(Math);math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const els={},el=()=>({style:{},value:'0',hidden:false,children:[],classList:{toggle(){}},append(x){this.children.push(x)},setAttribute(){},addEventListener(){},getContext(){return new Proxy({}, {get:()=>()=>{}})}});
 const c=vm.createContext({document:{getElementById(id){return els[id]??=el()},createElement:el},innerWidth:390,innerHeight:844,devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},localStorage:{getItem(){return '{}'},setItem(){}},Math:math,console});
 for(const s of src)vm.runInContext(s,c);c.role=role;c.targeted=targeted;
 const result=vm.runInContext("(()=>{selected=role;start('endless');let first=null,peak=0,frames=0;for(let i=0;i<18000&&phase==='play';i++){if(i%9===0){const g=s.gates.find(g=>!g.used&&g.z<.2);if(g){let best=-Infinity,lane=0;for(let j=0;j<g.ids.length;j++){const id=g.ids[j],r=buildGateRoute[id],p=s.buildPoints[r]||0;let score=negative.has(id)?-100:riskGates.has(id)?-20:2;if(targeted&&heroEpics[role].routes.includes(r)&&p<(heroEpics[role].routes[0]===r?4:2))score+=25;if(buffs[id][0].includes('回复')&&s.hp<s.maxHp*.4)score+=50;if(score>best){best=score;lane=j-1}}moveToLane(lane)}else{const e=s.enemies.filter(e=>!e.dead).sort((a,b)=>a.z-b.z)[0];if(e)moveToLane(laneNearest(e.lane));const unsafe=l=>s.enemies.some(e=>e.fixed&&e.cast?.lanes?.includes(l))||s.weatherActive&&s.weatherLane===l;if(unsafe(s.lane))moveToLane(battleLanes.find(l=>!unsafe(l))??s.lane)}}update(1/60);frames++;if(first===null&&Number.isFinite(s.firstGateAt))first=s.firstGateAt;peak=Math.max(peak,armyDps(s));if(!Number.isFinite(s.hp+s.damage+s.rate+peak)||s.bullets.length>350||s.hostile.length>160)throw Error('nonfinite or capacity');}return {role,targeted,seconds:+s.t.toFixed(1),frames,firstGate:first,epic:!!s.heroEpic,kills:s.kills,wave:s.wave,peakDps:Math.round(peak),end:phase==='end',defense:s.defense}})()",c,{timeout:120000});
 assert(result.frames>0&&Number.isFinite(result.peakDps));rows.push(result)
}
fs.writeFileSync('tests/v251-balance.json',JSON.stringify(rows,null,2));console.log(JSON.stringify(rows));
console.log('PASS: eight bounded actual simulations, up to 300 simulated seconds each; report outcome, do not require wins');
