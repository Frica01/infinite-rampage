const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const src=['visuals.js','boss-skills.js','game.js'].map(p=>fs.readFileSync(p,'utf8')).join('\n');
for(const four of [false,true]){
 const els={},data=new Map(),el=()=>({style:{},value:'0',hidden:false,children:[],classList:{toggle(){}},append(x){this.children.push(x)},setAttribute(){},click(){this.onclick?.({detail:0})},addEventListener(){},getContext(){return new Proxy({}, {get:()=>()=>{}})}});
 let draws=0;const math=Object.create(Math);math.random=()=>{draws++;return .5};
 const c=vm.createContext({__rampageFourLanes:four,document:{getElementById(id){return els[id]??=el()},createElement:el},innerWidth:390,innerHeight:844,devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},localStorage:{getItem:k=>data.get(k)??null,setItem(k,v){data.set(k,v)}},Math:math,console});
 vm.runInContext(src,c);const run=x=>vm.runInContext(x,c);
 run('start("endless");s.t=20;s.wave=2;s.defense=25;s.weaponLevel=0;s.enemies=[];enemy(false,0,laneMax,.15);enemy(false,0,-1,.3)');
 assert.equal(run('nearestBreachThreat(s).lane'),run('laneMax'));
 run('refreshDefenseAlert(s)');assert.equal(els.lowDefense.textContent.includes(run('laneName(laneMax)')+'道'),four);
 assert.equal(run('sortieGuideText(s)').includes('先拦截'),four);
 run('s.breach={lane:laneMax}');assert.equal(run('roundAdvice(s,false,"breach")[1]').includes('武器仍未进阶'),four);
 run('s.enemies[0].dead=true');assert.equal(run('nearestBreachThreat(s)'),null);
 if(four)assert.match(run('sortieGuideText(s)'),/武器进阶/);
 run('s.weaponLevel=1;s.buildPoints[0]=4');assert.equal(run('roundAdvice(s,false,"breach")[1]').includes('已完成流派进化'),four);
 run('s.wave=8');assert(!run('roundAdvice(s,false,"breach")[1]').includes('最后漏怪'));
 // Full defense, genuine off-lane threat before breach, independent of first-sortie toggle.
 run('start("endless");s.t=12;s.wave=1;s.x=s.lane=0;s.enemies=[];enemy(false,0,laneMax,.18);refreshDefenseAlert(s)');
 assert.equal(!els.lowDefense.hidden,four);
 if(four)assert.match(els.lowDefense.textContent,/漏怪预警.*100%/);
 run('setGuideEnabled(false);refreshDefenseAlert(s)');assert.equal(!els.lowDefense.hidden,four);assert(els.sortieGuide.hidden);
 run('s.x=s.lane=laneMax;refreshDefenseAlert(s)');assert(els.lowDefense.hidden);
 run('s.x=s.lane=0;s.enemies[0].z=.05;refreshDefenseAlert(s)');assert.equal(!els.lowDefense.hidden,four);
 run('s.enemies[0].dead=true;refreshDefenseAlert(s)');assert(els.lowDefense.hidden);
 run('s.enemies=[];enemy(true,8,0,.15,false,true,false);refreshDefenseAlert(s)');assert(els.lowDefense.hidden);
 run('s.enemies=[];enemy(false,0,laneMax,.18);s.t=60;refreshDefenseAlert(s)');assert(els.lowDefense.hidden);
 // Real reinforcement grant, arrival and natural expiry. Distinguish next batches from queued units.
 run('start("endless");setGuideEnabled(true);s.t=3;grantSupport(s,5);s.t=5;updateSupport(s);s.firstGateAt=3;s.weaponLevel=1;s.firstEvolutionAt=10;s.t=20.5');
 assert.equal(run('supportDeparture(s).count'),2); // arrivals at 3.24/3.48 expire at 23.24/23.48assert.equal(run('supportDeparture(s).seconds'),3);
 run('s.t=22;refreshTacticalStrip(s);updateSortieGuide()');
 assert.equal(run('supportDeparture(s).count'),5);
 assert.equal(els.tacticalAlert.textContent.includes('3秒内撤离'),four);
 if(four){assert.match(els.sortieGuide.textContent,/援军即将撤离/);assert.equal(els.sortieGuide.hidden,false)}
 run('s.enemies=[];enemy(false,0,laneMax,.18);refreshDefenseAlert(s);updateSortieGuide()');
 if(four)assert.match(els.sortieGuide.textContent,/先拦截/);
 run('s.enemies=[];s.trapUntil=s.t+5;refreshTacticalStrip(s)');assert.match(els.tacticalAlert.textContent,/攻速/);
 run('s.trapUntil=0;setGuideEnabled(false);refreshTacticalStrip(s)');assert.equal(!els.tacticalAlert.hidden,four);
 const before=run('JSON.stringify(s)'),randomBefore=draws,saved=JSON.stringify([...data]);
 run('for(let i=0;i<20;i++){sortieGuideText(s);refreshDefenseAlert(s);refreshTacticalStrip(s);supportDeparture(s)}');
 assert.equal(run('JSON.stringify(s)'),before);assert.equal(draws,randomBefore);assert.equal(JSON.stringify([...data]),saved);
 run('s.t=25;updateSupport(s);refreshTacticalStrip(s)');assert.equal(run('supportCount(s)'),0);assert(els.tacticalAlert.hidden);
 assert.equal(run('roundRecord(s).supportExpired||0'),four?5:0);
 run('s.t=30;s.breach={lane:laneMax,t:30};s.defense=0');
 const recent=run('roundAdvice(s,false,"breach")');
 assert.equal(recent[0].includes('援军到期撤离'),four);if(four){assert.match(recent[0],/累计5人/);assert.match(recent[1],/20秒/)}
 assert(!run('roundAdvice(s,false,null)[0]').includes('援军到期撤离'));assert(!run('roundAdvice(s,true,"breach")[0]').includes('援军到期撤离'));
 run('s.t=40;s.breach.t=40');assert(!run('roundAdvice(s,false,"breach")[0]').includes('援军到期撤离'));
 run('finish(false,"breach");$("retry").onclick()');assert.equal(run('roundRecord(s).supportExpired||0'),0);assert(els.lowDefense.hidden&&els.tacticalAlert.hidden);
 run('grantSupport(s,2);s.t=2;updateSupport(s);removeSupport(s,0,2);s.t=25;updateSupport(s)');assert.equal(run('roundRecord(s).supportExpired||0'),0);
 run('setGuideEnabled(true);s.t=43;s.firstEvolutionAt=20;updateSortieGuide()');assert.equal(!els.sortieGuide.hidden,four);
 run('s.t=60;updateSortieGuide()');assert(els.sortieGuide.hidden);assert.equal(data.get('rampage-guide-v24'),'off');
 // Campaign retains legacy guide and low-defense behavior, no new support coaching.
 run('start("campaign");setGuideEnabled(true);s.t=20;s.wave=2;s.defense=100;s.enemies=[];enemy(false,0,laneMax,.15);refreshDefenseAlert(s);grantSupport(s,2);s.t=22;updateSupport(s);s.t=39;refreshTacticalStrip(s)');
 assert(els.lowDefense.hidden&&els.tacticalAlert.hidden);
 assert(!run('roundAdvice(s,false,"breach")[1]').includes('武器仍未进阶'));
 console.log('PASS: '+(four?4:3)+' lanes, full-defense off-lane prewarning, real support arrival/expiry, trap priority, evidence-based defeat, read-only guidance, retry and campaign isolation');
}
