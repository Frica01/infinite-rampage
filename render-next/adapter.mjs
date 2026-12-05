import * as T from 'three';
import babylonAsset from 'babylonjs/babylon.js?url&no-inline';
const cap=n=>2**Math.ceil(Math.log2(Math.max(1,n)));
const VS='precision highp float;attribute vec3 position;attribute vec4 color;attribute mat4 instanceMatrix;uniform mat4 projectionMatrix;uniform mat4 modelViewMatrix;varying vec4 vColor;void main(){vColor=color;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}';
const FS='precision highp float;varying vec4 vColor;void main(){gl_FragColor=vColor;}';
function observe(gl){
 const handles={},draws={calls:0,triangles:0,bufferDataCalls:0,bufferSubDataCalls:0,bufferBytes:0};
 for(const key of ['Buffer','Texture','Program','Shader','VertexArray','Framebuffer','Renderbuffer']){
  const set=handles[key]=new Set(),create=gl['create'+key].bind(gl),del=gl['delete'+key].bind(gl);
  gl['create'+key]=(...a)=>{const v=create(...a);if(v)set.add(v);return v};
  gl['delete'+key]=(...a)=>{set.delete(a[0]);return del(...a)};
 }
 for(const [key,n,inst] of [['drawElements',1,-1],['drawArrays',2,-1],['drawElementsInstanced',1,4],['drawArraysInstanced',2,3]]){
  const orig=gl[key].bind(gl);gl[key]=(...a)=>{draws.calls++;if(a[0]===gl.TRIANGLES)draws.triangles+=a[n]/3*(inst<0?1:a[inst]);return orig(...a)};
 }
 for(const key of ['bufferData','bufferSubData']){
  const orig=gl[key].bind(gl);gl[key]=(...a)=>{const data=a[key==='bufferData'?1:2],offset=a[3]??0,length=a[4]??0;
   const bytes=typeof data==='number'?data:data?.byteLength!==undefined?(length>0?length*(data.BYTES_PER_ELEMENT??1):Math.max(0,data.byteLength-offset*(data.BYTES_PER_ELEMENT??1))):0;
   draws[key+'Calls']++;draws.bufferBytes+=bytes;return orig(...a)};
 }
 return {draws,hasBuffer:v=>handles.Buffer.has(v),counts:()=>Object.fromEntries(Object.entries(handles).map(([k,v])=>[k,v.size])),reset(){for(const k of Object.keys(draws))draws[k]=0}};
}
let babylonPromise;
function loadBabylon(){
 if(globalThis.BABYLON)return Promise.resolve(globalThis.BABYLON);
 if(!babylonPromise)babylonPromise=new Promise((res,rej)=>{const s=document.createElement('script');s.src=babylonAsset;s.onload=()=>{if(globalThis.BABYLON?.Engine?.Version==='8.0.0')res(globalThis.BABYLON);else rej(Error('Babylon version/load failed'))};s.onerror=()=>{s.remove();rej(Error('Babylon load failed'))};document.head.append(s)}).catch(e=>{babylonPromise=null;throw e});
 return babylonPromise;
}
export async function createAdapter(name,canvas){
 if(!['three','babylon'].includes(name))throw Error('bad engine');
 const B=name==='babylon'?await loadBabylon():null;
 if(name==='three'&&T.REVISION!=='187'||B&&B.Engine.Version!=='8.0.0')throw Error('engine version mismatch');
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:true,stencil:false,preserveDrawingBuffer:true});
 if(!gl)throw Error('WebGL2 unavailable');
 const observed=observe(gl),debug=gl.getExtension('WEBGL_debug_renderer_info'),gpu=debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):null;
 const batches=new Map(),orders=new WeakMap();let engine,scene,material,camera;
 let disposed=false,frameCount=0,width=0,height=0,rebuilds=0;
 const matrixRelease={streams:0,extraReferences:0,deleted:0,examples:[]};
 if(!B){
  engine=new T.WebGLRenderer({canvas,context:gl,antialias:false});engine.setPixelRatio(1);engine.outputColorSpace=T.LinearSRGBColorSpace;engine.toneMapping=T.NoToneMapping;
  scene=new T.Scene();material=new T.RawShaderMaterial({side:T.DoubleSide,vertexShader:VS,fragmentShader:FS});
 }else{
  engine=new B.Engine(gl,false,{preserveDrawingBuffer:true,stencil:false,disableWebGL2Support:false},false);
  if(engine.webGLVersion!==2)throw Error('Babylon requires WebGL2');
  engine.setHardwareScalingLevel(1);scene=new B.Scene(engine);scene.useRightHandedSystem=true;scene.imageProcessingConfiguration.isEnabled=false;
  // A capacity rebuild changes mesh creation order, not the asset identity.
  // Stable opaque ordering also makes equal-depth ties deterministic after LOD A/B/A.
  // One rendering group: do not add depth clears or alter depth/material settings.
  const stableOpaque=(a,b)=>{const x=a.getMesh().name,y=b.getMesh().name;return x<y?-1:x>y?1:0};
  scene.setRenderingOrder(0,stableOpaque,stableOpaque);

  camera=new B.FreeCamera('godlike-live',B.Vector3.Zero(),scene);scene.activeCamera=camera;
  B.Effect.ShadersStore.godlikeLiveVertexShader='precision highp float;attribute vec3 position;attribute vec4 color;uniform mat4 world;uniform mat4 viewProjection;varying vec4 vColor;\n#ifdef INSTANCES\nattribute vec4 world0;attribute vec4 world1;attribute vec4 world2;attribute vec4 world3;\n#endif\nvoid main(){mat4 w=world;\n#ifdef INSTANCES\nw=mat4(world0,world1,world2,world3);\n#ifdef THIN_INSTANCES\nw=world*w;\n#endif\n#endif\nvColor=color;gl_Position=viewProjection*w*vec4(position,1.);}';
  B.Effect.ShadersStore.godlikeLiveFragmentShader=FS;
  material=new B.ShaderMaterial('godlike-live',scene,{vertex:'godlikeLive',fragment:'godlikeLive'},{attributes:['position','color'],uniforms:['world','viewProjection']});material.backFaceCulling=false;
 }
 // Babylon 8.0.0 creates four non-owning VertexBuffer views of one Buffer.
 // Geometry.setVerticesBuffer registers each view, but VertexBuffer.dispose only
 // releases an owned Buffer. With four registered views the underlying refcount
 // is four, and thinInstanceSetBuffer(null) releases only one of them.
 // This adapter exclusively owns each mesh and its streams. Detach those exact
 // views, balance only their three additional references, then release the
 // stream's original reference using the public thin-instance API.
 function releaseStream(mesh,kind,prefix,required){
  const keys=Array.from({length:4},(_,i)=>prefix+i);
  const views=keys.map(k=>mesh.getVertexBuffer(k));
  if(views.every(v=>!v)&&!required){mesh.thinInstanceSetBuffer(kind,null);return}
  if(views.some(v=>!v))throw Error('incomplete owned matrix views '+kind);
  const wrapper=views[0].getWrapperBuffer(),native=wrapper.getBuffer();
  if(!native||views.some(v=>v.getWrapperBuffer()!==wrapper)||native.references!==4)throw Error('unexpected matrix ownership '+kind+' refs '+native?.references);
  const resource=native.underlyingResource;
  if(!observed.hasBuffer(resource))throw Error('matrix buffer not tracked '+kind);
  for(const k of keys)mesh.removeVerticesData(k);
  if(native.references!==4||wrapper.getBuffer()!==native)throw Error('matrix views unexpectedly own references '+kind);
  for(let i=0;i<3;i++)wrapper.dispose();
  if(native.references!==1||wrapper.getBuffer()!==native)throw Error('matrix reference balance '+kind);
  mesh.thinInstanceSetBuffer(kind,null);
  if(wrapper.getBuffer()!==null||observed.hasBuffer(resource)||native.references!==0)throw Error('owned matrix buffer not deleted '+kind);
  matrixRelease.streams++;matrixRelease.extraReferences+=3;matrixRelease.deleted++;
  if(matrixRelease.examples.length<8)matrixRelease.examples.push({kind,views:4,initialReferences:4,afterDetach:4,afterBalance:1,finalReferences:native.references,actualDelete:true});
 }
 function release(key,b){
  if(B){
   b.mesh.setEnabled(false);
   releaseStream(b.mesh,'previousMatrix','previousWorld',false);
   releaseStream(b.mesh,'matrix','world',true);
   b.mesh.dispose(false,false);
  }else{scene.remove(b.mesh);b.mesh.geometry.dispose();b.mesh.dispose()}
  batches.delete(key);
 }
 function obtain(key,asset,n){
  let b=batches.get(key);if(b&&b.asset===asset&&b.capacity>=n)return b;
  if(b)release(key,b);const capacity=cap(n);let mesh,buffer;
  if(B){
   mesh=new B.Mesh(key,scene);const d=new B.VertexData();d.positions=asset.positions;d.colors=asset.colors;d.indices=asset.indices;d.applyToMesh(mesh);mesh.material=material;mesh.alwaysSelectAsActiveMesh=true;
   buffer=new Float32Array(capacity*16);mesh.thinInstanceSetBuffer('matrix',buffer,16,false);
  }else{
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(asset.positions,3));g.setAttribute('color',new T.Float32BufferAttribute(asset.colors,4));g.setIndex(new T.BufferAttribute(Uint32Array.from(asset.indices),1));
   mesh=new T.InstancedMesh(g,material,capacity);mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(mesh);buffer=mesh.instanceMatrix.array;
  }
  b={mesh,buffer,asset,capacity};batches.set(key,b);rebuilds++;return b;
 }
 function clear(){for(const [k,b] of batches)release(k,b)}
 function draw(frame,assets,view,w,h,reuse=false){
  if(disposed||gl.isContextLost())throw Error('experiment context lost');
  observed.reset();let uploads=0,skippedUploads=0;
  if(width!==w||height!==h){width=w;height=h;if(B)engine.setSize(w,h);else engine.setSize(w,h,false)}
  for(const [key,b] of batches){if(B)b.mesh.setEnabled(false);else b.mesh.visible=false}
  let expected=0,instances=0;
  let order=orders.get(assets);if(!order){order=new Map(Object.keys(assets).sort().map((key,i)=>[key,i]));orders.set(assets,order)}
  for(const [key,arr] of Object.entries(frame.groups)){const n=arr.length/16;if(!n)continue;const asset=assets[key];if(!asset)throw Error('unknown asset '+key);const b=obtain(key,asset,n);
   let changed=!reuse||b.lastN!==n;if(!changed)for(let i=0;i<arr.length;i++)if(b.buffer[i]!==arr[i]){changed=true;break}
   if(changed){b.buffer.set(arr);uploads++}else skippedUploads++;
   b.lastN=n;expected+=n*asset.triangles;instances+=n;
   if(B){b.mesh.setEnabled(true);b.mesh.thinInstanceCount=n;if(changed)b.mesh.thinInstanceBufferUpdated('matrix')}else{b.mesh.visible=true;b.mesh.count=n;b.mesh.renderOrder=order.get(key);if(changed)b.mesh.instanceMatrix.needsUpdate=true}
  }
  const src=view.camera;
  if(B){scene.clearColor=new B.Color4(...frame.background,1);camera.position.set(src.position.x,src.position.y,src.position.z);const d=src.getWorldDirection(new T.Vector3());camera.setTarget(new B.Vector3(src.position.x+d.x,src.position.y+d.y,src.position.z+d.z));camera.fov=src.fov*Math.PI/180;camera.minZ=src.near;camera.maxZ=src.far;scene.render()}
  else{engine.setClearColor(new T.Color().setRGB(...frame.background),1);engine.render(scene,src)}
  frameCount++;
  return {name,gpu,software:gpu?/swiftshader|llvmpipe|software|lavapipe/i.test(gpu):null,expectedTriangles:expected,instances,uploads,skippedUploads,...observed.draws,frameCount,rebuilds,batches:batches.size,capacity:[...batches.values()].reduce((n,b)=>n+b.capacity,0),handles:observed.counts()};
 }
 return {draw,clear,inspect:()=>({handles:observed.counts(),batches:batches.size,capacity:[...batches.values()].reduce((n,b)=>n+b.capacity,0),contextLost:gl.isContextLost(),frameCount,rebuilds,matrixRelease:{...matrixRelease,examples:matrixRelease.examples.slice()}}),pixels(){const p=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4);gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,p);return {width:gl.drawingBufferWidth,height:gl.drawingBufferHeight,data:p}},dispose(){if(disposed)return null;disposed=true;const before=observed.counts();clear();material.dispose();if(B)scene.dispose();engine.dispose();const after=observed.counts();gl.getExtension('WEBGL_lose_context')?.loseContext();return {name,before,after,contextLost:gl.isContextLost(),frames:frameCount,rebuilds,matrixRelease:{...matrixRelease,examples:matrixRelease.examples.slice()}}}};
}
