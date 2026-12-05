"""Original Taoist asset, reproducible from I's source. Y-up, forward -Z. No external API."""
from pathlib import Path
import numpy as np, trimesh as tm, json, hashlib, io, math, os, base64
from scipy.spatial.transform import Rotation
from skimage.measure import marching_cubes
from PIL import Image,ImageDraw
from glb_helper import GLB,read
P=Path(__file__).parent
# Before running: experimental thresholds (not project performance limits).
# Closed source parts, finite skin, 4 influences max, 95% silhouette IoU, low <50% triangles;
# 33 samples/clip, edge ratio .5..1.5, weapon-to-head clearance >0 (sphere proxy).
J=['root','spine','head','shoulder.L','elbow.L','hand.L','shoulder.R','elbow.R','hand.R','hip.L','knee.L','foot.L','hip.R','knee.R','foot.R']
parent=[-1,0,1,1,3,4,1,6,7,0,9,10,0,12,13]
B=np.array([[0,0,0],[0,1.12,0],[0,1.72,0],[-.44,1.48,0],[-.58,1.23,0],[-.61,.94,-.01],[.44,1.48,0],[.58,1.23,0],[.61,.94,-.01],[-.18,.75,0],[-.22,.43,0],[-.22,.15,-.095],[.18,.75,0],[.22,.43,0],[.22,.15,-.095]],float)
clips={'Idle':(2.,[0,5,0,-5,0]),'Run':(.8,[0,22,0,-22,0]),'Cast':(1.,[0,-25,-35,-15,0])}
def smooth_union(a,b,k):
 h=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-h)+a*h-k*h*(1-h)
def head_sdf(low):
 lo=np.array([-.47,1.56,-.48]);hi=np.array([.47,2.36,.43]);n=35 if low else 61;step=(hi-lo)/(n-1)
 x,y,z=np.ogrid[:n,:n,:n];x=x*step[0]+lo[0];y=y*step[1]+lo[1];z=z*step[2]+lo[2]
 def ell(c,r): return (np.sqrt(((x-c[0])/r[0])**2+((y-c[1])/r[1])**2+((z-c[2])/r[2])**2)-1)*min(r)
 f=ell((0,2.01,.005),(.30,.335,.267));f=smooth_union(f,ell((0,1.83,-.035),(.23,.18,.225)),.072);f=smooth_union(f,ell((0,1.98,-.258),(.064,.075,.085)),.036)
 assert all(np.min(np.take(f,i,axis=ax))>0 for ax in range(3) for i in [0,-1])
 v,faces,_,_=marching_cubes(f,0,spacing=tuple(step),allow_degenerate=False);m=tm.Trimesh(v+lo,faces,process=False);m.fix_normals();return m

def source(low):
 # Execute only our prior authored model construction (not its file-export block).
 s=(P/'baseline.py').read_text().split('# deliberately primitive comparison')[0]
 s=s.replace('LOW=os.getenv("LAB_LOW")=="1"',f'LOW={low!r}')
 # Distinct mature proportions, dark indigo / amber / cinnabar, reduce doll-like accents.
 s=s.replace("'robe':'#e9ad4b'","'robe':'#c68c35'").replace("'jade':'#176e71'","'jade':'#184f55'")
 start=s.index("ell('body','skin',(0,1.98")
 end=s.index('# limbs overlap safely')
 s=s[:start]+'''add('head',head_sdf(LOW),'skin')
ell('head','hair',(0,2.10,.12),(.295,.24,.19),2)
for side in [-1,1]:
 ell('head','skin',(side*.29,1.99,0),(.064,.10,.065),2)
 ell('head','hair',(side*.117,2.03,-.248),(.047,.038,.023),2)
 tube('head','hair',(side*.072,2.105,-.248),(side*.172,2.13,-.23),.022)
 # subtle moustache framing the mouth, no cheek blush
 ell('head','hair',(side*.064,1.87,-.25),(.077,.027,.022),2)
ell('head','hair',(0,1.77,-.197),(.092,.088,.045),2)
loft('head','dark',[(2.19,0,0,.28,.25),(2.23,0,0,.42,.34),(2.29,0,0,.43,.34),(2.35,0,0,.34,.29),(2.50,0,0,.29,.23),(2.64,0,0,.18,.14),(2.68,0,0,.08,.07)],steps=3)
loft('head','gold',[(2.27,0,0,.434,.345),(2.295,0,0,.432,.345),(2.33,0,0,.37,.316)],steps=2)
ell('head','gold',(0,2.47,.241),(.105,.125,.028),2)
ell('head','red',(0,2.47,.269),(.047,.072,.018),2)
# back talisman, broad shoulder yoke, contrast readable at small size
ell('body','dark',(0,1.44,.283),(.24,.18,.047),2)
ell('body','gold',(0,1.44,.325),(.137,.137,.025),2)
ell('body','red',(0,1.44,.346),(.068,.068,.016),2)
for side in [-1,1]:
 tube('body','gold',(side*.28,1.40,.253),(side*.18,1.18,.27),.022)
box('body','trim',(0,.87,.29),(.115,.31,.035))
for y in [.78,.85,.92,.99]: box('body','red',(0,y,.313),(.064,.018,.012))
''' + s[end:]
 # Split weapon for actual hand socket and rigid weights; simplify protruding length.
 s=s.replace("tube(g,'dark',(.60,.94,-.08),(.60,.94,-.43),.052);ell(g,'gold',(.60,.94,-.45),(.12,.10,.055));tube(g,'gold',(.60,.94,-.49),(.60,.94,-.93),.054);ell(g,'jade',(.60,.94,-.94),(.06,.055,.08))","tube('weapon','dark',(.60,.94,-.08),(.60,.94,-.38),.047);ell('weapon','gold',(.60,.94,-.42),(.10,.085,.05));tube('weapon','gold',(.60,.94,-.46),(.60,.94,-.86),.046);ell('weapon','jade',(.60,.94,-.87),(.052,.05,.07))")
 env={'__file__':str(P/'baseline.py'),'head_sdf':head_sdf};exec(compile(s,'baseline-adapted','exec'),env);return env['parts']

def weights(group,v):
 w=np.zeros((len(v),4));j=np.zeros((len(v),4),np.uint16);y=v[:,1]
 def mix(a,b,lo,hi):
  t=np.clip((y-lo)/(hi-lo),0,1);t=t*t*(3-2*t);j[:,0]=a;j[:,1]=b;w[:,0]=1-t;w[:,1]=t
 if group=='body':mix(0,1,.80,1.40)
 elif group=='head':j[:,0]=2;w[:,0]=1
 elif group=='weapon':j[:,0]=8;w[:,0]=1
 elif group.startswith('arm'):
  a=3 if group[-1]=='L' else 6;mix(a+1,a,1.00,1.46)
  # Hand geometry below wrist blend rigidly to hand for socket consistency.
  t=np.clip((1.08-y)/.18,0,1);t=t*t*(3-2*t);w[:,:2]*=(1-t[:,None]);j[:,2]=a+2;w[:,2]=t
 else:
  a=9 if group[-1]=='L' else 12;mix(a+1,a,.21,.67);t=np.clip((.28-y)/.19,0,1);t=t*t*(3-2*t);w[:,:2]*=(1-t[:,None]);j[:,2]=a+2;w[:,2]=t
 return j,w

def angles(clip,val):
 a=np.zeros((len(J),3));
 if clip=='Idle':a[1,2]=val*.22;a[3,0]=val;a[6,0]=-val;a[2,1]=val*.5
 if clip=='Run':
  a[3,0]=val*.7;a[6,0]=-val*.7;a[4,0]=-abs(val)*.45;a[7,0]=-abs(val)*.45;a[9,0]=-val;a[12,0]=val;a[10,0]=abs(val)*.55;a[13,0]=abs(val)*.55
 if clip=='Cast':a[6,0]=val;a[7,0]=val*.65;a[3,0]=-val*.25;a[1,2]=val*.12;a[2,1]=val*.18
 return a

def transforms(rot):
 world=[]
 for i,p in enumerate(parent):
  local=np.eye(4);local[:3,:3]=rot[i];local[:3,3]=B[i]-(B[p] if p>=0 else 0);world.append(local if p<0 else world[p]@local)
 world=np.array(world);inv=np.repeat(np.eye(4)[None],len(J),axis=0);inv[:,:3,3]=-B
 return world,world@inv

def deform(v,j,w,m):return sum(w[:,k,None]*np.einsum('nij,nj->ni',m[j[:,k]],np.c_[v,np.ones(len(v))])[:,:3] for k in range(4))

def png(g,a):
 f=io.BytesIO();Image.fromarray(a).save(f,format='PNG');return {'bufferView':g.view(f.getvalue()),'mimeType':'image/png'}
def build(low):
 g=GLB();g.d['asset']['generator']='3D ART STUDIO / POSSIBILITY II'; groups=source(low); primitives=[]; data=[]; part_audit=[]
 for name,meshes in groups.items():
  for mi,m in enumerate(meshes):
   assert m.is_watertight and m.is_winding_consistent and m.volume>0 and np.all(m.area_faces>1e-12),(name,mi)
   assert np.isfinite(m.vertices).all() and np.isfinite(m.vertex_normals).all()
   part_audit.append({'group':name,'part':mi,'triangles':len(m.faces),'closed':True})
  m=tm.util.concatenate(meshes);v=np.asarray(m.vertices);n=np.asarray(m.vertex_normals);f=np.asarray(m.faces);c=np.asarray(m.visual.vertex_colors)[:,:3]/255
  j,w=weights(name,v);assert np.allclose(w.sum(1),1) and np.all(w>=0)
  # Planar UV for subtle monochrome weave, intentional seam-free projection rather than unfolded UV atlas.
  uv=np.c_[(v[:,0]+1)/2.0,v[:,1]/2.8];uv=np.clip(uv,0,1)
  # glTF vertex colors are linear; source swatches are sRGB.
  linear=np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
  attrs={k:g.acc(a,t,ct,34962,bounds=k=='POSITION') for k,a,t,ct in [('POSITION',v,'VEC3',5126),('NORMAL',n,'VEC3',5126),('COLOR_0',linear,'VEC3',5126),('TEXCOORD_0',uv,'VEC2',5126),('JOINTS_0',j,'VEC4',5123),('WEIGHTS_0',w,'VEC4',5126)]}
  assert len(v)<65536
  primitives.append({'attributes':attrs,'indices':g.acc(f.ravel(),'SCALAR',5123,34963),'material':1 if name=='weapon' else 0});data.append((name,v,n,f,c,j,w))
 # Two PBR textures, base color modulation and metallic-roughness (G roughness, B metallic).
 y,x=np.indices((128,128)); weave=(248+3*np.cos(x*np.pi/4)*np.cos(y*np.pi/4)).astype(np.uint8);rgb=np.repeat(weave[:,:,None],3,2);mr=np.zeros((128,128,3),np.uint8);mr[:]=[255,173,0]
 nodes=[{'name':'Taoist','mesh':0,'skin':0}]
 for i,p in enumerate(parent):
  q={'name':J[i],'translation':(B[i]-(B[p] if p>=0 else 0)).tolist()};children=[k+1 for k,z in enumerate(parent) if z==i];
  if children:q['children']=children
  nodes.append(q)
 nodes.append({'name':'weapon_socket','translation':[-.01,0,-.10]});nodes[9].setdefault('children',[]).append(len(nodes)-1)
 inv=np.repeat(np.eye(4)[None],len(J),axis=0);inv[:,:3,3]=-B;ib=g.acc(inv.transpose(0,2,1).reshape(-1,16),'MAT4',5126)
 anim=[]
 for clip,(duration,vals) in clips.items():
  ts=g.acc(np.linspace(0,duration,len(vals)),'SCALAR',5126,bounds=True);r=np.stack([Rotation.from_euler('xyz',angles(clip,val),degrees=True).as_quat() for val in vals]);sam=[];ch=[]
  for i in range(len(J)):
   if np.allclose(r[:,i],[0,0,0,1]):continue
   sam.append({'input':ts,'output':g.acc(r[:,i],'VEC4',5126),'interpolation':'LINEAR'});ch.append({'sampler':len(sam)-1,'target':{'node':i+1,'path':'rotation'}})
  anim.append({'name':clip,'samplers':sam,'channels':ch})
 g.d.update({'scene':0,'scenes':[{'nodes':[0,1]}],'nodes':nodes,'meshes':[{'name':'Taoist','primitives':primitives}],'skins':[{'joints':list(range(1,len(J)+1)),'skeleton':1,'inverseBindMatrices':ib}],'animations':anim,'images':[png(g,rgb),png(g,mr)],'textures':[{'source':0},{'source':1}],'materials':[{'name':'Woven robe and skin','pbrMetallicRoughness':{'baseColorTexture':{'index':0},'metallicRoughnessTexture':{'index':1},'metallicFactor':0,'roughnessFactor':1}},{'name':'Lacquered talisman wand','pbrMetallicRoughness':{'metallicFactor':.3,'roughnessFactor':.38}}]})
 name='low' if low else 'high';path=P/f'taoist-rig-{name}.glb';g.write(path)
 # independently read exported bytes, reconstruct arrays used for analysis
 d,b,a=read(path);out=[]
 for (group,*_),prim in zip(data,d['meshes'][0]['primitives']):
  at=prim['attributes'];v,n,c,j,w=[a(at[k]) for k in ('POSITION','NORMAL','COLOR_0','JOINTS_0','WEIGHTS_0')];f=a(prim['indices']).reshape(-1,3);uv=a(at['TEXCOORD_0']);assert f.max()<len(v) and j.max()<len(J) and np.isfinite(v).all() and np.isfinite(n).all() and np.allclose(w.sum(1),1,atol=1e-6) and (w>=0).all() and np.allclose(np.linalg.norm(n,axis=1),1,atol=1e-5) and (uv>=0).all() and (uv<=1).all()
  c=np.where(c<=.0031308,c*12.92,1.055*np.maximum(0,c)**(1/2.4)-.055);out.append((group,v,n,f,c,j,w))
 inv_read=a(d['skins'][0]['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1);world,m=transforms(np.repeat(np.eye(3)[None],len(J),axis=0));assert np.allclose(world@inv_read,np.eye(4),atol=1e-6)
 assert all(np.allclose(deform(v,j,w,m),v,atol=1e-6) for _,v,_,_,_,j,w in out)
 for image in d['images']:
  bv=d['bufferViews'][image['bufferView']];im=Image.open(io.BytesIO(b[bv['byteOffset']:bv['byteOffset']+bv['byteLength']]));im.load();assert im.size==(128,128)
 # Replay exact exported quaternion keys and normalized linear interpolation as glTF uses.
 stats=[];samples={}
 for clip in d['animations']:
  tracks={};duration=float(a(clip['samplers'][0]['input'])[-1,0]);
  for ch in clip['channels']:
   sa=clip['samplers'][ch['sampler']];q=a(sa['output']);t=a(sa['input']).ravel();assert np.allclose(q[0],q[-1]) and np.allclose(np.linalg.norm(q,axis=1),1,atol=1e-6) and np.all(np.diff(t)>0);tracks[ch['target']['node']-1]=(t,q)
  for si,time in enumerate(np.linspace(0,duration,33)):
   rr=np.repeat(np.eye(3)[None],len(J),axis=0)
   for k,(t,q) in tracks.items():
    n0=min(len(t)-2,np.searchsorted(t,time,side='right')-1);alpha=(time-t[n0])/(t[n0+1]-t[n0]);q0=q[n0];q1=q[n0+1];q1=q1 if q0@q1>=0 else -q1;qq=(1-alpha)*q0+alpha*q1;rr[k]=Rotation.from_quat(qq).as_matrix()
   world,_=transforms(rr);m=world@inv_read;minratio=10;maxratio=0;posed=[];weapon=None;head=None
   for group,v,n,f,c,j,w in out:
    pv=deform(v,j,w,m);edges=np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]);old=np.linalg.norm(v[edges[:,0]]-v[edges[:,1]],axis=1);new=np.linalg.norm(pv[edges[:,0]]-pv[edges[:,1]],axis=1);rat=new[old>1e-7]/old[old>1e-7];minratio=min(minratio,float(rat.min()));maxratio=max(maxratio,float(rat.max()));posed.append((group,pv,f,c))
    if group=='weapon':weapon=pv
    if group=='head':head=pv
   # conservative head bounding sphere vs weapon vertices, not full triangle/garment intersection
   center=world[2]@np.array([0,.31,0,1]);clear=float(np.min(np.linalg.norm(weapon-center[:3],axis=1))-.46)
   stats.append({'clip':clip['name'],'sample':si,'t':float(time),'edge_min':minratio,'edge_max':maxratio,'weapon_head_proxy_clearance':clear})
   if si==16:samples[clip['name']]=posed
 return out,samples,{'triangles':sum(len(p[3]) for p in out),'vertices':sum(len(p[1]) for p in out),'bytes':path.stat().st_size,'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'parts':part_audit,'joints':len(J),'clips':[q['name'] for q in anim],'samples':stats,'edge_gate':all(q['edge_min']>.5 and q['edge_max']<1.5 for q in stats),'head_proxy_gate':all(q['weapon_head_proxy_clearance']>0 for q in stats),'texture_sizes':[[128,128]]*2}

def image(parts,ang,mask=False):
 # CPU painter; actual geometry, fixed ortho projection, face-light only, not PBR engine.
 size=480;scale=145;cs,sn=np.cos(ang),np.sin(ang);alltri=[];im=Image.new('RGB',(size,size),(24,35,47));draw=ImageDraw.Draw(im)
 for group,v,f,c in parts:
  q=np.c_[v[:,0]*cs-v[:,2]*sn,v[:,1],v[:,0]*sn+v[:,2]*cs];xy=np.c_[size/2+q[:,0]*scale,size*.92-q[:,1]*scale];t=q[f];n=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]);n/=np.maximum(np.linalg.norm(n,axis=1)[:,None],1e-10);shade=.42+.58*np.maximum(0,n@np.array([-.35,.8,.48]));col=np.clip(c[f].mean(1)*shade[:,None]*255,0,255).astype(np.uint8)
  for k in range(len(f)):
   if mask or n[k,2]>0:alltri.append((t[k,:,2].mean(),xy[f[k]],tuple(col[k])))
 for _,xy,c in sorted(alltri,key=lambda q:q[0]):draw.polygon([tuple(p) for p in xy],fill=(255,255,255) if mask else c)
 return im

def main():
 out={};models={}
 for lod,low in [('high',False),('low',True)]:
  parts,poses,rep=build(low);out[lod]=rep;models[lod]=[(g,v,f,c) for g,v,n,f,c,j,w in parts]
  for angle in [0,90,180]:image(models[lod],np.deg2rad(angle)).save(P/f'{lod}-{angle}.png')
  for name,pose in poses.items():image(pose,0).save(P/f'{lod}-{name}.png')
  print(lod,rep['triangles'],rep['bytes'],rep['edge_gate'],rep['head_proxy_gate'],min(q['edge_min'] for q in rep['samples']),max(q['edge_max'] for q in rep['samples']),flush=True)
 out['silhouette_iou']={}
 for a in [0,45,90,135,180]:
  h,l=[np.asarray(image(models[k],np.deg2rad(a),True))[:,:,0]==255 for k in ['high','low']];out['silhouette_iou'][str(a)]=float((h&l).sum()/(h|l).sum())
 out['lod_gate']=min(out['silhouette_iou'].values())>=.95 and out['low']['triangles']<out['high']['triangles']*.5
 out['limits']='CPU painter preview; custom GLB parser not Khronos validator; per-part closure and sampled deformation only, no global mesh intersection; engine, PBR and hardware unverified.'
 (P/'rigged-hero-report.json').write_text(json.dumps(out,indent=2));print(out['silhouette_iou'],out['lod_gate'])
if __name__=='__main__':main()
