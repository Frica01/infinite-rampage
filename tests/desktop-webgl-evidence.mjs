import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'

// Check the actual composited desktop PNG, not merely the renderer's last stats.
// The outer edges are outside the lobby panels, battle HUD and central effects.
export async function captureDesktopWebGL(page,path,engine,width){
 if(engine!=='three-webgl2'||width!==1280)return page.screenshot({path})
 // Read the just-drawn default framebuffer inside the same RAF callback.
 // Do not touch the 2D canvas before the WebGL readback: compositor synchronization
 // can invalidate a non-preserved drawing buffer. Keep the original point grid.
 const reference=await page.evaluate(async()=>{
  const raf=()=>new Promise(r=>requestAnimationFrame(r));
  await raf();draw(0);
  const attempts=[];
  for(let attempt=0;attempt<3;attempt++){
   const frame=await new Promise((resolve,reject)=>requestAnimationFrame(()=>{
    try{
     draw(0);
     const scene=document.getElementById('scene3d'),gl=scene.getContext('webgl2');
     const st=window.__battleRenderStats,raw=[],points=[];
     const readBinding=gl.getParameter(gl.READ_FRAMEBUFFER_BINDING),readBuffer=gl.getParameter(gl.READ_BUFFER);
     // EffectComposer may leave an offscreen read target bound; sample only the
     // actual default back buffer which becomes the screenshot's WebGL layer.
     try{
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER,null);gl.readBuffer(gl.BACK);
      for(const fx of [.025,.05,.075,.925,.95,.975])for(const fy of [.2,.35,.5,.65,.8]){
       const x=Math.floor(innerWidth*fx),y=Math.floor(innerHeight*fy),p=new Uint8Array(4);
       gl.readPixels(Math.floor((x+.5)*gl.drawingBufferWidth/innerWidth),Math.floor((innerHeight-y-.5)*gl.drawingBufferHeight/innerHeight),1,1,gl.RGBA,gl.UNSIGNED_BYTE,p);
       raw.push({x,y,rgba:Array.from(p)});
      }
     }finally{gl.bindFramebuffer(gl.READ_FRAMEBUFFER,readBinding);gl.readBuffer(readBuffer)}
     const readError=gl.getError();
     let overlayExcluded=0,nonOpaque=0;
     for(const {x,y,rgba} of raw){
      const alpha=ctx.getImageData(Math.floor((x+.5)*canvas.width/innerWidth),Math.floor((y+.5)*canvas.height/innerHeight),1,1).data[3];
      if(alpha>8)overlayExcluded++;
      if(rgba[3]<=240)nonOpaque++;
      if(alpha<=8&&rgba[3]>240)points.push({x,y,rgb:rgba.slice(0,3)});
     }
     resolve({engine:st.engine,visible:getComputedStyle(scene).visibility==='visible',lost:gl.isContextLost(),points,readError,overlayExcluded,nonOpaque,readTargetWasDefault:readBinding===null,buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight]});
    }catch(error){reject(error)}
   }));
   attempts.push({points:frame.points.length,readError:frame.readError,overlayExcluded:frame.overlayExcluded,nonOpaque:frame.nonOpaque,readTargetWasDefault:frame.readTargetWasDefault,buffer:frame.buffer});
   // Bounded retry for missing samples only, never retry a pixel mismatch,
   // renderer error, hidden/lost context, or a WebGL error.
   if(frame.points.length>=18||frame.engine!=='three-webgl2'||!frame.visible||frame.lost||frame.readError!==0||attempt===2)return {...frame,attempts};
  }
 });
 const png=await page.screenshot({path,scale:'css'});
 const comparison=await page.evaluate(async({base64,points})=>{
  const img=new Image();img.src='data:image/png;base64,'+base64;await img.decode();
  const c=document.createElement('canvas');c.width=img.width;c.height=img.height;
  const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0);
  const differences=points.map(({x,y,rgb})=>{
   const p=g.getImageData(x,y,1,1).data;
   return Math.abs(p[0]-rgb[0])+Math.abs(p[1]-rgb[1])+Math.abs(p[2]-rgb[2]);
  });
  return {engine:window.__battleRenderStats.engine,matched:differences.filter(n=>n<=80).length,differences};
 },{base64:png.toString('base64'),points:reference.points});
 const diagnostic={...reference,...comparison,referenceEngine:reference.engine};
 await writeFile(path.replace(/\.png$/, '-compositor.json'),JSON.stringify(diagnostic,null,2));
 assert.equal(reference.engine,engine);assert.equal(comparison.engine,engine);
 assert(reference.visible&&!reference.lost&&reference.readError===0&&reference.points.length>=18,JSON.stringify(diagnostic));
 assert(comparison.matched/reference.points.length>=.7,'Desktop WebGL screenshot differs from actual frame: '+JSON.stringify(diagnostic));
 return png;
}
