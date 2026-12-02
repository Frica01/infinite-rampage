const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const src=['visuals.js','boss-skills.js','game.js'].map(p=>fs.readFileSync(p,'utf8')).join('\n'),html=fs.readFileSync('index.html','utf8');
assert(!/id="blink(?:Left|Right)"/.test(html));for(const loc of ['Lobby','Pause'])for(const name of ['Master','Music','Sfx'])assert(html.includes('id="audio'+name+loc+'"'));
for(const four of [false,true]){
 const els={},store={'rampage-v01':JSON.stringify({coins:400,training:0,campaignUnlocked:7})},el=()=>({style:{},value:'0',hidden:false,children:[],classList:{toggle(){}},append(x){this.children.push(x)},setAttribute(){},addEventListener(){},getContext(){return new Proxy({}, {get:()=>()=>{}})}});
 const c=vm.createContext({__rampageFourLanes:four,document:{getElementById(id){return els[id]??=el()},createElement:el},innerWidth:390,innerHeight:844,devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},localStorage:{getItem:k=>store[k],setItem:(k,v)=>store[k]=v},Math,console});vm.runInContext(src,c);
 const run=x=>vm.runInContext(x,c);
 run('best.coins=400;best.training=0;menu();start("campaign",7);s.hp=0;finish(false)');
 assert.equal(els.reportMore.open,false);assert.equal(els.reportSettings.open,false);assert.equal(els.reportTrainPanel.hidden,false);assert.equal(els.reportTrain.disabled,false);const damage=run('s.damage');els.reportTrain.onclick();assert.equal(run('best.training'),1);assert.equal(run('best.coins'),300);assert.equal(run('s.damage'),damage);assert.equal(run('phase'),'end');assert.equal(JSON.parse(store['rampage-v01']).training,1);
 els.reportMore.open=true;els.retry.onclick();assert.equal(els.reportMore.open,false);assert.equal(els.reportSettings.open,true);assert.equal(run('s.campaignStage'),7);assert(Math.abs(run('s.damage')-damage*1.05)<1e-8);assert.equal(run('purchaseTraining()'),false);
 run('s.hp=0;finish(false);best.coins=0;refreshTraining()');assert(els.reportTrain.disabled);els.reportTrain.onclick();assert.equal(run('best.training'),1);assert(els.reportTrainHint.textContent.includes('还差 150'));
 run('menu();start("campaign",7);finish(true)');assert(els.reportTrainPanel.hidden);
}
console.log('PASS: no blink controls, persistent mix controls, defeat upgrade CTA, exact cost, no mid-run upgrade, retry same stage, insufficient funds and victory');
