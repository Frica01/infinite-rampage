'use strict';
// Run on pinned local Git checkout; SSH source snapshot needs no Git.
const cp=require('node:child_process'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict');
const cfg=JSON.parse(fs.readFileSync('.github/ci/policy.json','utf8'));
const {classify,reusable,receiptMatches}=require('./plan.cjs');
const need=(v,msg)=>{if(!v)throw Error(msg)};
const hex=x=>typeof x==='string'&&/^[0-9a-f]{40}$/.test(x);
const green=x=>x&&x.status==='completed'&&x.conclusion==='success';
const latest=rs=>rs.slice().sort((a,b)=>b.id-a.id||b.run_attempt-a.run_attempt)[0];
const same=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&JSON.stringify(a.slice().sort())===JSON.stringify(b.slice().sort());
const complete=js=>Array.isArray(js)&&js.length>0&&js.every(j=>j.status==='completed'&&['success','skipped'].includes(j.conclusion));
const has=(js,n)=>js.some(j=>j.name===n&&green(j));
function identity(p,r,t){return p&&p.schema===1&&p.repository===cfg.repository&&p.runId===r.id&&p.attempt===r.run_attempt&&p.tree===t&&hex(p.head)&&typeof p.full==='boolean'&&typeof p.verifyScopes==='boolean'&&Array.isArray(p.groups)&&new Set(p.groups).size===p.groups.length&&p.groups.every(g=>cfg.groups.includes(g))&&(!p.full||!p.groups.length)&&(!p.verifyScopes||p.full)}
function required(p,actual){
 if(!p.base)return {groups:['full'],migration:true};
 need(same(p.paths,actual),'receipt diff mismatch');
 const migration=actual.some(x=>/^(?:\.github\/ci\/|\.github\/workflows\/smart-ci\.yml$|tests\/scoped-feedback-browser\.mjs$)/.test(x));
 return {groups:migration?['full']:classify(actual,cfg.rules),migration};
}
function covers(p,r,t,js,groups,migration){
 if(!identity(p,r,t)||!complete(js)||!has(js,'FAST CI'))return false;
 if(!groups.length&&!migration&&!p.full&&!p.groups.length)return true;
 return receiptMatches(p,r,t,cfg.repository,groups,migration)&&reusable(js,groups,migration);
}
function verify(sha,tree,major,io){
 need(hex(sha)&&hex(tree),'Invalid commit/tree');
 if(major){
  const r=latest(io.fullRuns(sha));
  need(green(r)&&r.head_sha===sha&&r.name==='FULL CI'&&['workflow_dispatch','push'].includes(r.event),'No successful independent FULL CI for exact SHA '+sha);
  const js=io.jobs(r);need(js.length&&js.every(green)&&cfg.fullJobs.every(n=>has(js,n)),'Independent FULL jobs incomplete');
  return {mode:'major FULL',run:r,chain:[]};
 }
 const chain=[],seen=new Set();
 function visit(h,t){
  need(!seen.has(h)&&seen.size<200,'Cumulative evidence cycle/limit; refresh baseline');seen.add(h);
  const r=latest(io.mainRuns(h));
  need(green(r)&&r.head_sha===h&&r.name==='SMART CI'&&r.event==='push'&&r.head_branch==='main','Latest exact main SMART CI missing, incomplete or failed: '+h);
  const p=io.receipt(r),js=io.jobs(r);
  need(identity(p,r,t)&&p.head===h&&complete(js)&&has(js,'FAST CI'),'Invalid exact main plan/job receipt: '+h);
  need(p.base===null||hex(p.base)&&p.base!==h&&io.ancestor(p.base,h),'Unproven cumulative ancestor: '+h);
  const req=required(p,p.base?io.diff(p.base,h):[]);
  let tested=p,run=r,jobs=js;
  const match=typeof p.why==='string'&&/; reused identical PR tree with all selected checks ([0-9]+)$/.exec(p.why);
  if(match){
   need(!p.full&&!p.verifyScopes&&!p.groups.length,'Inconsistent reused main plan');
   run=io.prRun(Number(match[1]));
   need(green(run)&&run.id===Number(match[1])&&run.name==='SMART CI'&&run.event==='pull_request'&&io.isSmartRun(run),'PR evidence missing/failed/wrong workflow');
   tested=io.receipt(run);jobs=io.jobs(run);
   need(covers(tested,run,t,jobs,req.groups,req.migration),'PR evidence wrong tree or missing required jobs');
  }else need(covers(p,r,t,js,req.groups,req.migration),'Main evidence missing required jobs');
  const full=tested.full===true&&cfg.fullJobs.every(n=>has(jobs,'FULL fallback / '+n));
  chain.push({sha:h,tree:t,run:r.id,attempt:r.run_attempt,required:req.groups,reused:run===r?null:run.id,full});
  if(!full){need(p.base,'No proven full baseline');visit(p.base,io.tree(p.base));}
  return r;
 }
 const r=visit(sha,tree);return {mode:'cumulative SMART',run:r,chain};
}
function selftest(){
 const H='a'.repeat(40),B='b'.repeat(40),T='c'.repeat(40),BT='d'.repeat(40),P='e'.repeat(40);
 const j=name=>({name,status:'completed',conclusion:'success'});
 const main=(id,h)=>({id,head_sha:h,name:'SMART CI',event:'push',head_branch:'main',status:'completed',conclusion:'success',run_attempt:1});
 const r=main(30,H),b=main(10,B),pr={...main(20,P),event:'pull_request',head_branch:'feature'};
 const receipt=(run,h,t,base,paths,groups,full=false,verifyScopes=false)=>({schema:1,repository:cfg.repository,runId:run.id,attempt:run.run_attempt,head:h,tree:t,base,paths,groups,full,verifyScopes,why:'cumulative main changes'});
 const full=receipt(b,B,BT,null,[],[],true,true);
 const fulljobs=[j('FAST CI'),...cfg.fullJobs.map(n=>j('FULL fallback / '+n)),j('Migration scope audio'),j('Migration scope effects')];
 let count=0;const pass=fn=>{assert(fn());count++};const reject=fn=>{assert.throws(fn);count++};
 for(const [paths,groups,isFull,migration] of [
  [['deploy.sh'],['docker'],false,false],[['README.md'],[],false,false],[['arcade-ui.css'],['ui'],false,false],
  [['audio.js','tests/v251-docker.sh'],['audio','docker'],false,false],[['game.js'],[],true,false],[['new/core.ts'],[],true,false],
  [['.github/ci/release-gate.cjs'],[],true,true]
 ]){
  const current=receipt(r,H,T,B,paths,groups,isFull,migration),jobs=isFull?fulljobs:[j('FAST CI'),...groups.map(g=>j('SMART '+g))];
  const io={mainRuns:h=>h===H?[r]:[b],fullRuns:()=>[],receipt:x=>x.id===30?current:full,jobs:x=>x.id===30?jobs:fulljobs,ancestor:(a,z)=>a===B&&z===H,diff:()=>paths,tree:()=>BT,prRun:()=>pr,isSmartRun:()=>true};
  pass(()=>verify(H,T,false,io));reject(()=>verify(H,P,false,io));
  reject(()=>verify(H,T,false,{...io,mainRuns:h=>h===H?[r,{...r,id:31,conclusion:'failure'}]:[b]}));
  reject(()=>verify(H,T,false,{...io,receipt:x=>x.id===30?{...current,attempt:2}:full}));
  reject(()=>verify(H,T,false,{...io,diff:()=>['not-the-diff.md']}));
  if(!isFull)reject(()=>verify(H,T,false,{...io,mainRuns:h=>h===H?[r]:[{...b,conclusion:'cancelled'}]}));
  if(groups.length||isFull)reject(()=>verify(H,T,false,{...io,jobs:x=>x.id===30?[j('FAST CI')]:fulljobs}));
 }
 const paths=['deploy.sh'],p=receipt(r,H,T,B,paths,[]);p.why+='; reused identical PR tree with all selected checks 20';
 const pp=receipt(pr,P,T,B,paths,['docker']);
 const io={mainRuns:h=>h===H?[r]:[b],receipt:x=>x.id===30?p:x.id===20?pp:full,jobs:x=>x.id===30?[j('FAST CI')]:x.id===20?[j('FAST CI'),j('SMART docker')]:fulljobs,ancestor:()=>true,diff:()=>paths,tree:()=>BT,prRun:()=>pr,isSmartRun:()=>true,fullRuns:()=>[]};
 pass(()=>verify(H,T,false,io).chain[0].reused===20);
 reject(()=>verify(H,T,false,{...io,isSmartRun:()=>false}));
 reject(()=>verify(H,T,false,{...io,receipt:x=>x.id===20?{...pp,tree:P}:io.receipt(x)}));
 reject(()=>verify(H,T,false,{...io,jobs:x=>x.id===20?[j('FAST CI'),{...j('SMART docker'),conclusion:'skipped'}]:io.jobs(x)}));
 reject(()=>verify(H,T,false,{...io,receipt:x=>x.id===30?{...p,why:'no reuse'}:io.receipt(x)}));
 reject(()=>verify(H,T,true,io));
 const independent={...r,id:40,name:'FULL CI',event:'workflow_dispatch'},major={...io,fullRuns:()=>[independent],jobs:()=>cfg.fullJobs.map(j)};
 pass(()=>verify(H,T,true,major));reject(()=>verify(H,T,true,{...major,fullRuns:()=>[{...independent,head_sha:B}]}));
 reject(()=>verify(H,T,true,{...major,jobs:()=>[j('FAST CI')]}));reject(()=>verify(H,T,true,{...major,fullRuns:()=>[{...independent,event:'pull_request'}]}));
 reject(()=>verify(H,T,true,{...major,fullRuns:()=>[independent,{...independent,id:41,conclusion:'cancelled'}]}));
 console.log('PASS release gate '+count+' positive/negative checks: exact SHA/tree, cumulative SMART, reuse, FULL, fail closed');return count;
}
function cli(){
 selftest();
 const args=process.argv.slice(2),sep=args.indexOf('--'),flags=sep<0?args:args.slice(0,sep);
 if(flags.length===1&&flags[0]==='--self-test'&&sep<0)return;
 need(flags.every(x=>x==='--major')&&flags.length<=1,'Usage: node .github/ci/release-gate.cjs [--major] [-- command ...]');
 const run=(cmd,args)=>cp.execFileSync(cmd,args,{encoding:'utf8',maxBuffer:32*1024*1024}).trim();
 const git=(...args)=>run('git',args),api=p=>JSON.parse(run('gh',['api',p])),root='repos/'+cfg.repository+'/actions/';
 function pages(url,key){
  const out=[];
  for(let page=1;page<=20;page++){
   const result=api(url+(url.includes('?')?'&':'?')+'per_page=100&page='+page)[key];need(Array.isArray(result),'Invalid GitHub page: '+key);
   out.push(...result);if(result.length<100)return out;
  }throw Error('GitHub pagination limit: '+key);
 }
 const sha=git('rev-parse','HEAD'),tree=git('rev-parse','HEAD^{tree}');
 need(!git('status','--porcelain','--untracked-files=all'),'Production requires clean pinned checkout');
 const smartId=api(root+'workflows/smart-ci.yml').id;
 const io={
  mainRuns:h=>pages(root+'workflows/smart-ci.yml/runs?head_sha='+h+'&event=push&branch=main','workflow_runs'),
  fullRuns:h=>pages(root+'workflows/ci.yml/runs?head_sha='+h,'workflow_runs'),
  prRun:id=>api(root+'runs/'+id),isSmartRun:r=>r.workflow_id===smartId,
  jobs:r=>pages(root+'runs/'+r.id+'/attempts/'+r.run_attempt+'/jobs','jobs'),
  ancestor:(a,b)=>{try{git('merge-base','--is-ancestor',a,b);return true}catch{return false}},
  diff:(a,b)=>cp.execFileSync('git',['diff','--name-only','--no-renames','-z',a,b],{encoding:'utf8',maxBuffer:32*1024*1024}).split('\0').filter(Boolean),
  tree:h=>git('rev-parse',h+'^{tree}'),
  receipt:r=>{
   const name='ci-plan-'+r.run_attempt,artifacts=pages(root+'runs/'+r.id+'/artifacts','artifacts');
   const matching=artifacts.filter(a=>a.name===name&&!a.expired&&a.size_in_bytes>0&&a.size_in_bytes<1024*1024);
   need(matching.length===1,'Missing/ambiguous CI plan artifact for run '+r.id);
   const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'rampage-release-'));
   try{run('gh',['run','download',String(r.id),'--repo',cfg.repository,'--name',name,'--dir',tmp]);const file=path.join(tmp,'ci-plan.json');need(fs.statSync(file).size<64*1024,'Oversized plan receipt');return JSON.parse(fs.readFileSync(file,'utf8'));}
   finally{fs.rmSync(tmp,{recursive:true,force:true})}
  }
 };
 const result=verify(sha,tree,flags.includes('--major'),io);
 console.log(JSON.stringify({repository:cfg.repository,sha,tree,mode:result.mode,runId:result.run.id,attempt:result.run.run_attempt,chain:result.chain},null,2));
 console.log('Verified '+result.mode+' '+result.run.html_url+'; user deployment approval, backup and post-deploy health still required.');
 if(sep>=0){const cmd=args.slice(sep+1);need(cmd.length,'Missing explicit deployment command');need(git('rev-parse','HEAD')===sha&&!git('status','--porcelain','--untracked-files=all'),'Checkout changed after verification');const p=cp.spawnSync(cmd[0],cmd.slice(1),{stdio:'inherit'});if(p.error)throw p.error;process.exitCode=p.status??1;}
}
if(require.main===module){try{cli()}catch(e){console.error('RELEASE BLOCKED:',e.message);process.exitCode=1}}
module.exports={verify,selftest};
