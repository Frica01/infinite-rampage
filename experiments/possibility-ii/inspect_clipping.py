"""Sample exported low LOD animation, actual triangle surface SAT; not continuous collision or containment."""
from pathlib import Path
import numpy as np, json
from scipy.spatial.transform import Rotation
from glb_helper import read
from build_hero import transforms,deform,J
P=Path(__file__).parent

def intersect(a,b,eps=1e-7):
 # AABB-filtered triangle pairs; separating axes include in-plane normals for coplanar cases.
 aa=np.roll(a,-1,axis=1)-a;bb=np.roll(b,-1,axis=1)-b;an=np.cross(aa[:,0],aa[:,1]);bn=np.cross(bb[:,0],bb[:,1]);axes=[an,bn]+[np.cross(aa[:,i],bb[:,j]) for i in range(3) for j in range(3)]+[np.cross(an,aa[:,i]) for i in range(3)]+[np.cross(bn,bb[:,i]) for i in range(3)]
 overlap=np.ones(len(a),bool)
 for ax in axes:
  n=np.linalg.norm(ax,axis=1);p=np.einsum('nki,ni->nk',a,ax);q=np.einsum('nki,ni->nk',b,ax);overlap &= ((p.max(1)+eps*n>=q.min(1))&(q.max(1)+eps*n>=p.min(1)))|(n<1e-12)
 return overlap

def pairs(a,b):
 if len(a)==0 or len(b)==0:return 0
 if (a.max((0,1))<b.min((0,1))-1e-7).any() or (b.max((0,1))<a.min((0,1))-1e-7).any():return 0
 alo,ahi=a.min(1),a.max(1);blo,bhi=b.min(1),b.max(1);total=0
 for i in range(0,len(a),64):
  k,l=np.nonzero(np.all((ahi[i:i+64,None]+1e-7>=blo[None])&(bhi[None]+1e-7>=alo[i:i+64,None]),axis=2));
  if len(k):total+=int(intersect(a[k+i],b[l]).sum())
 return total

# positive & negative noncoplanar and coplanar controls
tri=np.array([[[0,0,0],[1,0,0],[0,1,0]]],float);hit=np.array([[[.2,.2,-1],[.2,.2,1],[.7,.2,0]]]);assert pairs(tri,hit)==1;assert pairs(tri,hit+np.array([3,0,0]))==0;assert pairs(tri,tri+.1*np.array([1,1,0]))==1;assert pairs(tri,tri+np.array([.9,.9,0]))==0
path=P/'taoist-rig-low.glb';d,b,a=read(path);groups=['body','head','armL','armR','weapon','legL','legR'];prims=d['meshes'][0]['primitives'];assert len(prims)==len(groups)
geom={}
for name,p in zip(groups,prims):
 at=p['attributes'];v,j,w=[a(at[k]) for k in ['POSITION','JOINTS_0','WEIGHTS_0']];f=a(p['indices']).reshape(-1,3);geom[name]=(v,j,w,f)
inv=a(d['skins'][0]['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)
rows=[];checks=[('weapon','body'),('weapon','head'),('weapon','armL'),('weapon','legL'),('weapon','legR'),('armL','armR'),('head','armL'),('head','armR'),('legL','legR'),('lowerArmL','body'),('lowerArmR','body')]
for clip in d['animations']:
 tracks={};duration=float(a(clip['samplers'][0]['input'])[-1,0]);
 for ch in clip['channels']:
  sa=clip['samplers'][ch['sampler']];tracks[ch['target']['node']-1]=(a(sa['input']).ravel(),a(sa['output']))
 for si,time in enumerate(np.linspace(0,duration,33)):
  rr=np.repeat(np.eye(3)[None],len(J),axis=0)
  for k,(ts,q) in tracks.items():
   i=min(len(ts)-2,np.searchsorted(ts,time,side='right')-1);t=(time-ts[i])/(ts[i+1]-ts[i]);qq=(1-t)*q[i]+t*q[i+1]*(1 if q[i]@q[i+1]>=0 else -1);rr[k]=Rotation.from_quat(qq).as_matrix()
  m=transforms(rr)[0]@inv;posed={}
  for name,(v,j,w,f) in geom.items():
   pv=deform(v,j,w,m);posed[name]=pv[f]
   if name.startswith('arm'):posed['lowerArm'+name[-1]]=pv[f[np.max(v[f,1],axis=1)<1.20]]
  for x,y in checks:rows.append({'clip':clip['name'],'sample':si,'pair':x+'/'+y,'surface_triangle_pairs':pairs(posed[x],posed[y])})
summary={x+'/'+y:{'positive_samples':sum(r['surface_triangle_pairs']>0 for r in rows if r['pair']==x+'/'+y),'max_pairs':max(r['surface_triangle_pairs'] for r in rows if r['pair']==x+'/'+y)} for x,y in checks}
report={'controls':'4/4','samples':99,'pair_checks':len(rows),'summary':summary,'rows':rows,'limits':'low LOD only, exact sampled surface triangle SAT with tolerance; no depth/containment/continuous time/global self-intersection proof; excludes intentional shoulder and hand grip overlaps; lower arm triangles restricted rest y<1.20.'}
(P/'clipping-report.json').write_text(json.dumps(report,indent=2));print(json.dumps(summary,indent=2))
