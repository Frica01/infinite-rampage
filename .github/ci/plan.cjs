'use strict';
function classify(paths,rules){
 const out=new Set();
 for(const p of paths){
  if(/^(?:[^/]+\.md|docs\/.+\.md|\.agents\/.+\.md)$/.test(p))continue;
  const matches=rules.filter(([pattern])=>new RegExp(pattern).test(p));
  if(!matches.length)return ["full"];
  for(const [,groups] of matches)for(const g of groups)out.add(g);
 }
 return out.has("full")?["full"]:[...out].sort();
}
const fs=require('node:fs'),cp=require('node:child_process'),assert=require('node:assert/strict');
const cfg=JSON.parse(fs.readFileSync('.github/ci/policy.json','utf8'));
const git=(...a)=>cp.execFileSync('git',a,{encoding:'utf8',maxBuffer:32*1024*1024}).trim();
const api=p=>JSON.parse(cp.execFileSync('gh',['api',p],{encoding:'utf8',maxBuffer:16*1024*1024}));
function ancestor(a,b){try{git('merge-base','--is-ancestor',a,b);return true}catch{return false}}
// The current plan is the authority; an earlier run must prove every required job on the same tree.
function reusable(jobs,groups,verifyScopes=false){
 const ok=n=>jobs.some(j=>j.name===n&&j.status==='completed'&&j.conclusion==='success');
 if(!ok('FAST CI')||jobs.some(j=>j.status!=='completed'||!['success','skipped'].includes(j.conclusion)))return false;
 if(verifyScopes&&!['audio','effects'].every(g=>ok('Migration scope '+g)))return false;
 const full=cfg.fullJobs.every(n=>ok('FULL fallback / '+n));
 return full||(!groups.includes('full')&&groups.length>0&&groups.every(g=>ok('SMART '+g)));
}
// The Actions API head_sha may be the PR source rather than the checked-out merge tree.
function receiptMatches(receipt,run,tree,repo,groups,verifyScopes=false){
 if(!receipt||receipt.schema!==1||receipt.repository!==repo||receipt.runId!==run.id||receipt.attempt!==run.run_attempt||receipt.tree!==tree)return false;
 if(verifyScopes&&receipt.verifyScopes!==true)return false;
 return receipt.full===true||(!groups.includes('full')&&Array.isArray(receipt.groups)&&groups.every(g=>receipt.groups.includes(g)));
}
function readReceipt(repo,run){
 const name='ci-plan-'+run.run_attempt;
 const artifacts=api('repos/'+repo+'/actions/runs/'+run.id+'/artifacts?per_page=100').artifacts;
 const a=artifacts.find(a=>a.name===name&&!a.expired&&a.size_in_bytes>0&&a.size_in_bytes<1024*1024);
 if(!a)return null;
 const tmp=fs.mkdtempSync(require('node:path').join(require('node:os').tmpdir(),'rampage-ci-'));
 try{
  const zip=require('node:path').join(tmp,'receipt.zip');
  fs.writeFileSync(zip,cp.execFileSync('gh',['api','repos/'+repo+'/actions/artifacts/'+a.id+'/zip'],{maxBuffer:1024*1024}));
  return JSON.parse(cp.execFileSync('unzip',['-p',zip,'ci-plan.json'],{encoding:'utf8',maxBuffer:64*1024}));
 }finally{fs.rmSync(tmp,{recursive:true,force:true});}
}

// Narrow, auditable engineering allowlist. Unknown CI and changes to runtime
// dispatch/routing still require the original FULL + migration checks.
const INFRA_PATHS=new Set(['.github/ci/release-gate.cjs','.github/ci/plan.cjs','.github/ci/policy.json','.github/ci/audit-scopes.cjs','.github/ci/smart.sh','.github/ci/infra-test.cjs','tests/v251-release.cjs']);
const INFRA_RULES=[["^\\.github/ci/(?:release-gate\\.cjs|plan\\.cjs|policy\\.json|audit-scopes\\.cjs|smart\\.sh|infra-test\\.cjs)$",["infra"]],["^tests/v251-release\\.cjs$",["infra"]]];
function runtimeShell(src){
 const block=/^  infra\)\n[\s\S]*?^    ;;\n/gm;
 const matches=[...src.matchAll(block)];
 if(matches.length>1)throw Error('Duplicate infra case');
 return src.replace(block,'');
}
function runtimePolicy(src){
 const p=JSON.parse(src),rules=p.rules.filter(([,gs])=>gs.includes('infra'));
 if(rules.length&&JSON.stringify(rules)!==JSON.stringify(INFRA_RULES))throw Error('Unexpected infra routing rules');
 return JSON.stringify({repository:p.repository,fullJobs:p.fullJobs,groups:p.groups.filter(x=>x!=='infra'),rules:p.rules.filter(([,gs])=>!gs.includes('infra'))});
}
function selection(paths,hasBase,read){
 const fallback=()=>({groups:['full'],migration:true});
 if(!hasBase||paths.some(p=>(p.startsWith('.github/ci/')&&!INFRA_PATHS.has(p))||p==='.github/workflows/smart-ci.yml'||p==='tests/scoped-feedback-browser.mjs'))return fallback();
 try{
  for(const [p,project] of [['.github/ci/smart.sh',runtimeShell],['.github/ci/policy.json',runtimePolicy]])
   if(paths.includes(p)&&project(read('base',p))!==project(read('head',p)))return fallback();
 }catch{return fallback();}
 return {groups:classify(paths,cfg.rules),migration:false};
}

function selftest(){
 assert.deepEqual(classify(['README.md','docs/DEPLOYMENT.md','.agents/skills/game-development-workflow/SKILL.md'],cfg.rules),[]);
 assert.deepEqual(classify(['unknown/new-core.ts'],cfg.rules),['full']);
 assert.deepEqual(classify(['.github/workflows/ci.yml'],cfg.rules),['full']);
 for(const [p,expected] of cfg.examples)assert.deepEqual(classify([p],cfg.rules),expected,p);
 const union=[...new Set(cfg.examples.slice(0,2).flatMap(([,x])=>x))].sort();
 assert.deepEqual(classify(cfg.examples.slice(0,2).map(([p])=>p),cfg.rules),union.includes('full')?['full']:union);
 for(const [,groups] of cfg.rules)for(const g of groups)assert(g==='full'||cfg.groups.includes(g),g);
 const ok=name=>({name,status:'completed',conclusion:'success'});
 assert.deepEqual(classify(['audio.js','README.md'],cfg.rules),['audio']);
 assert.deepEqual(classify(['audio.js','game.js'],cfg.rules),['full']);
 assert.deepEqual(classify(['tests/sensory-battle-browser.mjs','README.md'],cfg.rules),['audio','effects']);
 assert.deepEqual(classify(['tests/v24-rc3-save.mjs','audio.js'],cfg.rules),['audio','logic','ui']);
 assert.deepEqual(classify(['tests/dopamine-airstrike-browser.mjs','game.js'],cfg.rules),['full']);
 assert.deepEqual(classify(['audio.js','tests/player-revolution-balance.cjs','tests/ecology-feedback-browser.mjs'],cfg.rules),['audio','balance','effects']);
 assert.deepEqual(classify(['audio.js','battle-renderer.mjs'],cfg.rules),['audio','logic','render']);
 assert(reusable([ok('FAST CI'),ok('SMART audio')],['audio']));
 assert(!reusable([ok('FAST CI'),ok('SMART audio')],['audio','effects']));
 assert(!reusable([ok('FAST CI'),ok('SMART audio')],['full']));
 assert(!reusable([ok('FAST CI'),ok('SMART audio'),{...ok('SMART effects'),conclusion:'failure'}],['audio']));
 assert(!reusable([ok('FAST CI'),{...ok('SMART audio'),conclusion:'skipped'}],['audio']));
 assert(reusable([ok('FAST CI'),...cfg.fullJobs.map(n=>ok('FULL fallback / '+n))],['full']));
 assert(!reusable([ok('FAST CI'),...cfg.fullJobs.slice(1).map(n=>ok('FULL fallback / '+n))],['full']));
 const run={id:42,run_attempt:1},receipt={schema:1,repository:'repo',runId:42,attempt:1,tree:'tree',full:false,groups:['audio']};
 assert(receiptMatches(receipt,run,'tree','repo',['audio']));
 assert(!receiptMatches(receipt,run,'other','repo',['audio']));
 assert(!receiptMatches(receipt,{...run,run_attempt:2},'tree','repo',['audio']));
 assert(!receiptMatches(receipt,run,'tree','repo',['full']));
 assert(!receiptMatches(receipt,run,'tree','repo',['audio','effects']));
 assert(receiptMatches({...receipt,full:true},run,'tree','repo',['full']));
 assert(!receiptMatches({...receipt,full:true},run,'tree','repo',['full'],true));
 assert(receiptMatches({...receipt,full:true,verifyScopes:true},run,'tree','repo',['full'],true));
 const fullJobs=[ok('FAST CI'),...cfg.fullJobs.map(n=>ok('FULL fallback / '+n))];
 assert(!reusable(fullJobs,['full'],true));
 assert(reusable([...fullJobs,ok('Migration scope audio'),ok('Migration scope effects')],['full'],true));
 assert.deepEqual(selection(['.github/ci/release-gate.cjs'],true),{groups:['infra'],migration:false});
 assert.deepEqual(selection(['.github/ci/release-gate.cjs','audio.js'],true),{groups:['audio','infra'],migration:false});
 assert.deepEqual(selection(['.github/ci/release-gate.cjs','game.js'],true),{groups:['full'],migration:false});
 assert.deepEqual(selection(['.github/ci/unknown.cjs'],true),{groups:['full'],migration:true});
 assert.deepEqual(selection(['.github/ci/release-gate.cjs'],false),{groups:['full'],migration:true});
 assert(reusable([ok('FAST CI'),ok('SMART infra')],['infra']));
 assert(!reusable([ok('FAST CI')],['infra']));
 console.log('PASS routing, cumulative mixed scope, unknown fallback, group inventory and exact-tree evidence coverage');
}
function checkFiles(paths){
 for(const p of paths){if(!fs.existsSync(p)||!fs.statSync(p).isFile())continue;
  if(/\.(?:mjs|cjs|js)$/.test(p))cp.execFileSync('node',['--check',p],{stdio:'inherit'});
  else if(/\.py$/.test(p))cp.execFileSync('python3',['-c','import sys; from pathlib import Path; p=Path(sys.argv[1]); compile(p.read_bytes(),str(p),"exec")',p],{stdio:'inherit'});
  else if(/\.sh$/.test(p))cp.execFileSync('bash',['-n',p],{stdio:'inherit'});
  else if(/\.json$/.test(p))JSON.parse(fs.readFileSync(p,'utf8'));
 }
}
function plan(){
 const head=git('rev-parse','HEAD'),event=JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH,'utf8')),repo=process.env.GITHUB_REPOSITORY;
 let base=null,why='';
 const isPR=process.env.GITHUB_EVENT_NAME==='pull_request';
 // PRs must include unresolved cumulative main changes as well, not just their own diff.
 const target=isPR?event.pull_request.base.sha:head;
 try{
  if(!ancestor(target,head))throw Error('target is not an ancestor of tested checkout');
  const runs=api('repos/'+repo+'/actions/workflows/smart-ci.yml/runs?branch=main&event=push&status=success&per_page=100').workflow_runs;
  base=runs.find(r=>r.id!==Number(process.env.GITHUB_RUN_ID)&&r.head_sha!==head&&ancestor(r.head_sha,target))?.head_sha||null;
 }catch(e){console.warn('No proven previous baseline:',e.message)}
 why=base?(isPR?'PR plus cumulative main changes':'cumulative main changes since successful SMART CI'):'no proven baseline; fail closed to FULL';
 let paths=[];
 if(base){
  paths=cp.execFileSync('git',['diff','--name-only','--no-renames','-z',base,head],{encoding:'utf8',maxBuffer:32*1024*1024}).split('\0').filter(Boolean);
  checkFiles(paths);
 }
 // Both the planner and the release gate use the same actual-diff selection.
 const read=(side,p)=>git('show',(side==='base'?base:head)+':'+p);
 const scope=selection(paths,!!base,read);
 let groups=scope.groups,verifyScopes=scope.migration;
 // Mixed FULL + engineering work must also exercise the independent engineering suite.
 if(groups.includes('full')&&paths.some(p=>INFRA_PATHS.has(p)))cp.execFileSync('node',['.github/ci/infra-test.cjs'],{stdio:'inherit'});
 // Reuse complete successful PR evidence only on an identical tree; never independent major FULL.
 if(groups.length&&process.env.GITHUB_EVENT_NAME==='push'){
  try{const tree=git('rev-parse','HEAD^{tree}'),runs=api('repos/'+repo+'/actions/workflows/smart-ci.yml/runs?event=pull_request&status=success&per_page=30').workflow_runs;
   for(const r of runs){
    let receipt;try{receipt=readReceipt(repo,r)}catch(e){console.warn('Unreadable plan receipt',r.id,e.message);continue;}
    if(!receiptMatches(receipt,r,tree,repo,groups,verifyScopes))continue;
    const jobs=api('repos/'+repo+'/actions/runs/'+r.id+'/jobs?per_page=100').jobs;
    if(reusable(jobs,groups,verifyScopes)){groups=[];verifyScopes=false;why+='; reused identical PR tree with all selected checks '+r.id;break;}
   }
  }catch(e){console.warn('No reusable evidence; running planned checks:',e.message)}
 }
 const full=groups.includes('full'),selected=full?[]:groups;
 const tree=git('rev-parse','HEAD^{tree}');
 const receipt={schema:1,repository:repo,runId:Number(process.env.GITHUB_RUN_ID),attempt:Number(process.env.GITHUB_RUN_ATTEMPT),head,tree,base,why,paths,full,verifyScopes,groups:selected};
 fs.writeFileSync('ci-plan.json',JSON.stringify(receipt,null,2));
 console.log(JSON.stringify(receipt,null,2));
 fs.appendFileSync(process.env.GITHUB_OUTPUT,'full='+full+'\ngroups='+JSON.stringify(selected)+'\nverify_scopes='+verifyScopes+'\n');
 if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,'## CI plan\n- Base: '+(base||'unproven')+'\n- Head: '+head+'\n- '+why+'\n- '+(full?'FULL fallback':selected.length?'SMART: '+selected.join(', '):'No game tests selected')+'\n');
}
module.exports={classify,reusable,receiptMatches,selection};
if(require.main===module){selftest();if(process.argv.includes('--plan'))plan();}
