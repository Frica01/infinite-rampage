const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const src=['visuals.js','boss-skills.js','game.js'].map(p=>fs.readFileSync(p,'utf8')).join('\n');
for(const four of [false,true]){
 const els={},el=()=>({style:{},value:'0',hidden:false,children:[],classList:{toggle(){}},append(x){this.children.push(x)},setAttribute(){},addEventListener(){},getContext(){return new Proxy({}, {get:()=>()=>{}})}});
 const c=vm.createContext({__rampageFourLanes:four,document:{getElementById(id){return els[id]??=el()},createElement:el},innerWidth:390,innerHeight:844,devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},localStorage:{getItem(){return '{}'},setItem(){}},Math,console});
 vm.runInContext(src,c);const run=x=>vm.runInContext(x,c);
 run('start("endless");s.t=10;s.wave=3;s.hp=s.maxHp*.5;s.enemies=[];var picks=[];for(let i=0;i<6;i++){const d=chooseFieldEvent(s,0);picks.push(d.id);eventRun(s).last=d.id}');
 if(four)assert.equal(run('new Set(picks).size'),6);
 run('s.x=s.lane=0;s.enemies=[];enemy(false,1,-1,.6);var e=s.enemies.at(-1);e.rareHunt=true;e.blinkReady=0;var hp=e.hp;updateHunterBlink(s,e,.01,false)');
 assert.equal(run('!!e.blinkCast'),four);
 if(four){
  assert(run('e.lane===-1&&e.blinkCast.to>=1'));
  run('updateHunterBlink(s,e,.69,false)');assert(run('e.lane===-1'));
  run('updateHunterBlink(s,e,.02,false)');assert(run('e.lane>=1&&e.blinkSpent&&e.hp===hp&&s.blinkEffects.length===1&&s.blinkEffects[0].from===-1'));
  run('var dest=e.lane;updateHunterBlink(s,e,10,false)');assert(run('e.lane===dest&&s.blinkEffects.length===1'));
  run('drawHunterBlinks(ctx,(l,z,y)=>({x:160+l*40,y:220-y*25,k:1}),s)');
  run('s.enemies=[];enemy(false,1,-1,.6);var e=s.enemies.at(-1);e.rareHunt=true;e.blinkReady=0;updateHunterBlink(s,e,.01,false);enemy(false,0,e.blinkCast.to,.6);updateHunterBlink(s,e,1,false)');assert(run('e.lane===-1&&e.blinkSpent'));
  for(let i=4;i<=20;i+=4)assert(run('s.gateRows='+i+';var ids=evolutionGateIds(s);ids.length===4&&ids.every(id=>Number.isInteger(id)&&buffs[id])'));
 }else assert(run('e.lane===-1&&!s.blinkEffects'));
}
console.log('PASS: four-lane shuffled event variety, genuine teleport with warning, one-use, occupied destination cancellation, no HP change, overlay and three-lane isolation');
