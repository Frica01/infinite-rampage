const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const els={},el=()=>({style:{},value:'0',hidden:false,children:[],classList:{toggle(){}},append(x){this.children.push(x)},setAttribute(){},addEventListener(){},getContext(){return new Proxy({}, {get:()=>()=>{}})}});
const c=vm.createContext({document:{getElementById(id){return els[id]??=el()},createElement:el},innerWidth:390,innerHeight:844,devicePixelRatio:3,addEventListener(){},requestAnimationFrame(){},localStorage:{getItem(){return '{}'},setItem(){}},Math,console});
for(const f of ['visuals.js','boss-skills.js','game.js'])vm.runInContext(fs.readFileSync(f,'utf8'),c);
const run=x=>vm.runInContext(x,c);
for(const [w,h] of [[320,568],[390,844],[1280,720],[1920,1080],[3840,2160]])for(const d of [.75,1,1.5]){
 const s=run('renderScaleBudget('+w+','+h+','+d+')');assert(s<=d&&s>0&&w*h*s*s<=2073600.0001)
}
run('start("endless");refreshTacticalStrip(s)');assert(els.heroEpicHUD.hidden);
run('s.buildPoints=[3,0,0,0,0,0];refreshTacticalStrip(s)');assert(!els.heroEpicHUD.hidden);
run('s.heroEpic=true;refreshTacticalStrip(s)');assert(!els.heroEpicHUD.hidden&&els.heroEpicHUD.textContent.includes('命运编译者'));
run('start("endless")');assert(els.heroEpicHUD.hidden);
const sh=fs.readFileSync('deploy.sh','utf8'),bat=fs.readFileSync('deploy.bat','utf8'),nginx=fs.readFileSync('nginx.conf','utf8');
const commands=sh.split('\n').map(x=>x.trim()).filter(x=>x.startsWith('docker compose '));
assert.deepEqual(commands,['docker compose -f "$COMPOSE_FILE" down --rmi all','docker compose -f "$COMPOSE_FILE" build','docker compose -f "$COMPOSE_FILE" up -d']);assert(sh.includes('set -eu')&&sh.includes('COMPOSE_FILE="compose.yaml"'));assert(!/down[^\n]*\s-v(?:\s|$)|docker\s+(?:system|volume)\s+prune|trap rollback/.test(sh));assert(bat.indexOf('docker build')<bat.indexOf('docker stop'));assert(bat.includes(':rollback'));assert(nginx.includes('immutable')&&nginx.includes('no-cache')&&nginx.includes('=404'));
console.log('PASS: pixel budget, progressive HUD, approved simple Compose order, Windows rollback and cache configuration');
