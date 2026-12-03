const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const src=['visuals.js','boss-skills.js','game.js'].map(p=>fs.readFileSync(p,'utf8')).join('\n');
{const four=true;
 const els={},el=()=>({style:{},value:'0',hidden:false,children:[],classList:{toggle(){}},append(x){this.children.push(x)},setAttribute(){},addEventListener(){},getContext(){return new Proxy({}, {get:()=>()=>{}})}});
 const c=vm.createContext({document:{getElementById(id){return els[id]??=el()},createElement:el},innerWidth:390,innerHeight:844,devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},localStorage:{getItem(){return '{}'},setItem(){}},Math,console});
 vm.runInContext(src,c);const run=x=>vm.runInContext(x,c);
 assert.equal(run('laneCount'),four?4:3);assert.equal(run('enemyBins.length'),four?4:3);
 run('start("endless");s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.crit=0');
 assert.equal(run('evolutionGateIds(s).length'),four?4:3);
 for(let i=0;i<30;i++)assert(run('s.gateRows++;var ids=evolutionGateIds(s);ids.length===laneCount&&ids.every(id=>Number.isInteger(id)&&buffs[id])'));
 assert.equal(run('laneClamp(99)'),four?2:1);assert.equal(run('laneClamp(-99)'),-1);
 run('move(99)');assert.equal(run('s.lane'),four?2:1);run('move(-99)');assert.equal(run('s.lane'),four?1:-1);
 if(four){assert.equal(run('s.playerBlinkReady'),8);run('s.t=s.playerBlinkReady;move(-99)');assert.equal(run('s.lane'),-1);assert.equal(run('s.x'),-1);assert.equal(run('s.playerBlinkReady'),16);}
 assert.equal(run('laneAtScreen(389,390)'),four?2:1);
 run('s.lane=s.x=laneMax;s.gates=[{z:.06001,ids:battleLanes.map((l,i)=>i===laneCount-1?0:1),born:0,reveal:1}];var old=s.damage;update(.01)');
 assert(run('s.damage>old&&s.gates.length===0'));
 run('enemy(false,0,laneMax,.2);var e=s.enemies.at(-1);e.hp=e.max=1000;s.bullets=[{lane:laneMax,z:.19,speed:1,damage:100,pierce:1,weapon:0,hit:new Set()}];update(.03)');
 assert(run('e.hp<1000'));
 run('s.enemies=[];s.hostile=[];s.gates=[];var masks=[];for(const l of battleLanes){for(const theme of ["keyboard","ball","cat","ai"]){const cast=bossCastLanes({theme},4,l);if(!cast.lanes.every(x=>battleLanes.includes(x))||cast.lanes.length>=laneCount)throw Error("unsafe cast");masks.push(cast.lanes)}}');
 assert(run('masks.length===laneCount*4'));
 assert(run('Math.abs(canvasRoadPoint(laneCenter,.2,390,844).x-195)<1e-8'));
 // Road-only projection extends toward the vanishing point without changing gameplay projection.
 for(const [w,h] of [[390,844],[844,390],[1280,720]])for(const lane of [-1.5,-1,0,1,2,2.5]){
  const P=(l,z)=>run('canvasRoadPoint('+l+','+z+','+w+','+h+')');
  for(const z of [-.11,0,.06,.52,1.65])assert.deepEqual(JSON.parse(JSON.stringify(run('canvasVisualRoadPoint((l,z)=>canvasRoadPoint(l,z,'+w+','+h+'),'+lane+','+z+','+w+','+h+')'))),JSON.parse(JSON.stringify(P(lane,z))));
  assert(run('(()=>{const P=(l,z)=>canvasRoadPoint(l,z,'+w+','+h+'),a=canvasVisualRoadPoint(P,'+lane+',1.65,'+w+','+h+'),b=canvasVisualRoadPoint(P,'+lane+',4.5,'+w+','+h+');return b.y<a.y&&Math.abs(b.x-'+w+'/2)<Math.abs(a.x-'+w+'/2)&&Math.abs(P('+lane+',4.5).y-a.y)<1e-8})()'));
 }
}
console.log('PASS: four-lane geometry, real gate choice and hit on outermost lane, movement and boss safe lanes (CPU only)');
