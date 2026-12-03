// Scope-only browser harness, reuses unchanged FULL test helpers and original assertions.
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {createReadStream} from 'node:fs'
import {mkdir,stat,writeFile} from 'node:fs/promises'
import {resolve,sep,extname} from 'node:path'
import {chromium} from 'playwright-core'
import {ecologyFeedbackEvidence} from './ecology-feedback-browser.mjs'
import {dopamineSurgeEvidence} from './dopamine-surge-browser.mjs'
import {dopamineAirstrikeEvidence} from './dopamine-airstrike-browser.mjs'
import {sensoryBattleEvidence} from './sensory-battle-browser.mjs'
const mode=process.argv[2];
assert(['audio','effects'].includes(mode),'expected audio or effects');
const root=resolve('dist'),out=resolve('tests/scoped-feedback-evidence',mode);
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.glb':'model/gltf-binary','.webp':'image/webp'};
await mkdir(out,{recursive:true});
const server=createServer(async(req,res)=>{
 const path=resolve(root,'.'+new URL(req.url,'http://localhost').pathname.replace(/^\/$/,'/index.html'));
 if(!path.startsWith(root+sep)){res.writeHead(403).end();return}
 try{if(!(await stat(path)).isFile())throw Error('not file');res.writeHead(200,{'content-type':mime[extname(path)]||'application/octet-stream'});createReadStream(path).pipe(res)}catch{res.writeHead(404).end()}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const results=[];
try{
 for(const engine of mode==='audio'?['Canvas']:['Canvas','three-webgl2']){
  const dir=resolve(out,engine);await mkdir(dir,{recursive:true});
  let browser;
  try{
   browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'}),args:engine==='Canvas'?['--disable-webgl']:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
   const port=server.address().port;
   if(mode==='effects'){
    results.push(...await ecologyFeedbackEvidence(browser,port,dir,engine));
    results.push(...await dopamineSurgeEvidence(browser,port,dir,engine));
   }
   results.push(...await dopamineAirstrikeEvidence(browser,port,dir,engine));
   results.push(...await sensoryBattleEvidence(browser,port,dir,engine));
  }finally{await browser?.close()}
 }
 assert(results.length>0);
 console.log('PASS scoped '+mode+' browser evidence; no hardware certification or full GPU stress replacement');
}finally{await writeFile(resolve(out,'report.json'),JSON.stringify(results,null,2));await new Promise(r=>server.close(r))}
