'use strict';
// Static entry-point audit, not a substitute for real test execution.
const fs=require('node:fs'),assert=require('node:assert/strict');
const read=p=>fs.readFileSync(p,'utf8');
const cfg=JSON.parse(read('.github/ci/policy.json')),pkg=JSON.parse(read('package.json'));
const sh=read('.github/ci/smart.sh'),full=read('.github/workflows/ci.yml'),smart=read('.github/workflows/smart-ci.yml');
const scope=read('tests/scoped-feedback-browser.mjs'),canvas=read('tests/v246-ui-browser.mjs'),webgl=read('tests/v24-rc1-webgl.mjs');
const sections=Object.fromEntries([...sh.matchAll(/^  ([a-z]+)\)\n([\s\S]*?)^    ;;/gm)].map(m=>[m[1],m[2]]));
assert.deepEqual(Object.keys(sections).sort(),cfg.groups.slice().sort(),'SMART group/shell inventory mismatch');
const files=new Set();
function exists(p){assert(fs.existsSync(p),'missing referenced entry '+p);files.add(p)}
function expand(cmd,seen=new Set()){
 for(const c of cmd.split(' && ')){
  const npm=/^npm (?:run )?([\w:-]+)$/.exec(c.trim());
  if(npm){const name=npm[1];assert(!seen.has(name),'recursive npm script '+name);assert(pkg.scripts[name],'missing npm script '+name);expand(pkg.scripts[name],new Set([...seen,name]));continue}
  const file=/^(?:node|sh|bash) ([\w./-]+\.(?:cjs|mjs|js|sh))(?:\s|$)/.exec(c.trim());
  if(file)exists(file[1]);
  if(c.trim()==='node scripts/test-all.cjs'){assert(read('scripts/test-all.cjs').includes("scripts['test:cases']"),'test-all no longer expands test:cases');expand(pkg.scripts['test:cases'],new Set(['test:cases']))}
 }
}
for(const body of Object.values(sections))for(const line of body.split('\n'))expand(line.trim().replace(/^ALLOW_SOFTWARE_WEBGL=1 /,''));
for(const cmd of ['npm test','npm run build','npm run test:ui','npm run test:balance','npm run test:webgl','sh tests/v251-docker.sh']){assert(full.includes('run: '+cmd),'original FULL command absent '+cmd);expand(cmd)}
exists('scripts/install-build-deps.sh');assert(read('scripts/install-build-deps.sh').includes('npm ci'),'locked install missing');
assert(sections.infra.trim()==='node .github/ci/infra-test.cjs','Infra must run only independent engineering entry');
assert(sections.ui.includes('node tests/v246-ui.cjs')&&sections.ui.includes('npm run test:ui'),'UI route must execute static UI + browser');
assert(!/test:webgl|ALLOW_SOFTWARE_WEBGL|swiftshader/.test(sections.audio),'Audio must not launch full GPU suite');
assert(sections.audio.includes('node tests/scoped-feedback-browser.mjs audio'),'Audio browser entry missing');
assert(sections.effects.includes('node tests/scoped-feedback-browser.mjs effects')&&!sections.effects.includes('test:webgl'),'Effects must use scoped entry');
assert(scope.includes("mode==='audio'?['Canvas']:['Canvas','three-webgl2']")&&scope.includes("'--disable-webgl'"),'audio engine boundary missing');
const helpers={ecologyFeedbackEvidence:'ecology-feedback-browser',dopamineSurgeEvidence:'dopamine-surge-browser',dopamineAirstrikeEvidence:'dopamine-airstrike-browser',sensoryBattleEvidence:'sensory-battle-browser'};
function classify(p){return [...new Set(cfg.rules.filter(([re])=>new RegExp(re).test(p)).flatMap(([,gs])=>gs))].sort()}
for(const [fn,name] of Object.entries(helpers)){
 const p='tests/'+name+'.mjs';exists(p);
 for(const [label,src] of [['scope',scope],['FULL Canvas',canvas],['FULL WebGL',webgl]]){assert(src.includes("from './"+name+".mjs'"),label+' import absent '+p);assert(src.includes('await '+fn+'('),label+' invocation absent '+p)}
 assert.deepEqual(classify(p),/^(sensory|dopamine-airstrike)/.test(name)?['audio','effects']:['effects'],'shared helper route mismatch '+p);
}
assert.deepEqual(classify('tests/v24-rc3-save.mjs'),['logic','ui']);
assert(pkg.scripts['test:cases'].includes('node tests/v24-rc3-save.mjs'),'save unit not covered');
assert(smart.includes('node .github/ci/audit-scopes.cjs')&&smart.includes('group: [audio, effects]'),'FAST/migration wiring missing');
assert(smart.includes('cache: npm')&&smart.includes('bash .github/ci/smart.sh'),'cache must coexist with actual entry');
console.log('PASS static scope contract: '+cfg.groups.length+' groups, '+files.size+' referenced command/helper files; actual execution evidence still required');
