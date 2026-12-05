import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,sep,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../../',import.meta.url)),dist=resolve(root,'dist');
const mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.glb':'model/gltf-binary','.wav':'audio/wav','.mp3':'audio/mpeg','.webp':'image/webp','.ico':'image/x-icon'};
export async function startServer(){
 const server=createServer(async(req,res)=>{try{
  const u=new URL(req.url,'http://127.0.0.1'),p=decodeURIComponent(u.pathname);let f,base;
  if(p.startsWith('/experiments/')){base=resolve(root,'experiments');f=resolve(root,'.'+p);if(!/^\/experiments\/godlike-(I|II|III|IV|V|VI|VII)\//.test(p)||!['.mjs','.js','.json'].includes(extname(f)))throw Error('not exposed')}
  else if(p.startsWith('/source/')){base=root;f=resolve(root,p.slice('/source/'.length));if(!/^\/source\/[a-zA-Z0-9_-]+\.mjs$/.test(p))throw Error('source not exposed')}
  else{base=dist;f=resolve(dist,'.'+(p==='/'?'/index.html':p))}
  if(!f.startsWith(base.endsWith(sep)?base:base+sep)||!(await stat(f)).isFile())throw Error('not file');
  let data=await readFile(f);
  if(f===resolve(dist,'index.html')){
   const map='<script type="importmap">{"imports":{"three":"/experiments/godlike-VII/node_modules/three/build/three.module.js"}}</script>';
   data=data.toString().replace('<head>','<head>'+map).replace('</body>','<script type="module" src="/experiments/godlike-VII/live.mjs"></script></body>');
   if(!data.includes(map)||!data.includes('godlike-VII/live.mjs'))throw Error('injection missing');
  }
  res.writeHead(200,{'content-type':mime[extname(f)]||'application/octet-stream','cache-control':'no-store'});res.end(data);
 }catch{res.writeHead(404);res.end('not found')}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));return server;
}
if(process.argv[1]===fileURLToPath(import.meta.url)){const s=await startServer();console.log('Isolated experiment http://127.0.0.1:'+s.address().port)}
