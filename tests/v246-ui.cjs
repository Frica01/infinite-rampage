const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const els={},el=()=>({style:{setProperty(){}},value:'0',hidden:false,children:[],attrs:{},classList:{values:new Set(),toggle(k,v){if(v)this.values.add(k);else this.values.delete(k)}},append(x){this.children.push(x)},setAttribute(k,v){this.attrs[k]=v},addEventListener(){},getContext(){return new Proxy({}, {get:()=>()=>{}})}});
const c=vm.createContext({document:{getElementById(id){return els[id]??=el()},createElement:el},innerWidth:390,innerHeight:844,devicePixelRatio:1,addEventListener(){},requestAnimationFrame(){},localStorage:{getItem(){return '{}'},setItem(){}},Math,console});
for(const f of ['visuals.js','boss-skills.js','game.js'])vm.runInContext(fs.readFileSync(f,'utf8'),c);
const run=x=>vm.runInContext(x,c);
assert.equal(els.characters.children.length,4);
for(let i=0;i<4;i++){els.characters.children[i].onclick();assert.equal(els.characters.children[i].attrs['aria-pressed'],'true');assert(els.characters.children.every((e,j)=>e.attrs['aria-pressed']===String(i===j)));assert(els.heroName.textContent);assert(els.characters.children[i].children[0].src.endsWith('hero'+i+'.png'))}
run('start("endless");s.buildPoints=[4,2,3,0,0,0];s.fusionMask=8;refreshTacticalStrip(s)');assert.equal(els.tacticalStrip.textContent,'火力 4/4 · 冰霜 3/4');assert.equal(els.tacticalFusion.textContent,'融合 1');
run('s.trapUntil=s.t+5;refreshTacticalStrip(s)');assert(els.tacticalAlert.textContent.includes('−20%'));run('toggle()');assert(els.overlay.classList.values.has('panelPause'));assert.equal(els.panelSeal.textContent,'Ⅱ');
run('finish(false)');assert(els.overlay.classList.values.has('panelDefeat'));assert(!els.overlay.classList.values.has('panelPause'));assert.equal(els.panelSeal.textContent,'终');
run('start("campaign");finish(true)');assert(els.overlay.classList.values.has('panelVictory'));assert(!els.overlay.classList.values.has('panelDefeat'));assert.equal(els.panelSeal.textContent,'胜');
run('menu()');assert(els.overlay.classList.values.has('panelPause'));assert(!els.overlay.classList.values.has('panelVictory'));
const html=fs.readFileSync('index.html','utf8'),css=fs.readFileSync('arcade-ui.css','utf8');
for(const id of ['heroName','heroClass','tacticalStrip','tacticalFusion','tacticalAlert','buildProgress','panelBadge','panelSeal','pause','resume','retry','home','nextStage','music','sound','vibration'])assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1);
const main=fs.readFileSync('main.mjs','utf8');
assert(main.includes("import './style.css'")&&main.includes("import './arcade-ui.css'")&&main.indexOf("import './style.css'")<main.indexOf("import './arcade-ui.css'")&&css.includes('prefers-reduced-motion')&&css.includes('focus-visible'));
assert(html.includes('<body data-boot>')&&html.includes('<main id="menu" inert>')&&html.includes('id="bootProgress"')&&html.includes('src="./boot.mjs"')&&!html.includes('rel="stylesheet"'));
console.log('PASS: hero portraits/selection, compact build, warning state, mutually exclusive pause/defeat/victory, original controls and reduced motion');
