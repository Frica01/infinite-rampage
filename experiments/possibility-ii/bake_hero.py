"""Bake the *exported GLB* skin keys for existing independent raw renderer. Not an engine GLB import."""
import json,base64
import numpy as np
from scipy.spatial.transform import Rotation
from pathlib import Path
from glb_helper import read
P=Path(__file__).parent

def bake(path,clip_name=None,key=0):
 d,b,a=read(path);skin=d['skins'][0];nodes=d['nodes'];joints=skin['joints'];parents={k:i for i,n in enumerate(nodes) for k in n.get('children',[])}
 inverse=a(skin['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1);rot={}
 if clip_name:
  clip=next(x for x in d['animations'] if x['name']==clip_name)
  for ch in clip['channels']:
   q=a(clip['samplers'][ch['sampler']]['output'])[key];rot[ch['target']['node']]=Rotation.from_quat(q).as_matrix()
 world={}
 def mat(i):
  if i in world:return world[i]
  m=np.eye(4);m[:3,:3]=rot.get(i,np.eye(3));m[:3,3]=nodes[i].get('translation',[0,0,0]);world[i]=mat(parents[i])@m if i in parents else m;return world[i]
 matrices=np.stack([mat(i) for i in joints])@inverse;out=[]
 for p in d['meshes'][0]['primitives']:
  at=p['attributes'];v,n,c,j,w=[a(at[k]) for k in ['POSITION','NORMAL','COLOR_0','JOINTS_0','WEIGHTS_0']];f=a(p['indices']).ravel()
  v2=sum(w[:,k,None]*np.einsum('nij,nj->ni',matrices[j[:,k]],np.c_[v,np.ones(len(v))])[:,:3] for k in range(4));n2=sum(w[:,k,None]*np.einsum('nij,nj->ni',matrices[j[:,k],:3,:3],n) for k in range(4));n2/=np.maximum(1e-9,np.linalg.norm(n2,axis=1)[:,None]);c=np.where(c<=.0031308,c*12.92,1.055*np.maximum(c,0)**(1/2.4)-.055)
  out.append(np.c_[v2,n2,c][f].astype('<f4'))
 return base64.b64encode(np.concatenate(out).tobytes()).decode()

if __name__=='__main__':
 hi={'heroNew':bake(P/'taoist-rig-high.glb')};low={'heroNew':bake(P/'taoist-rig-low.glb')}
 for name,clip,k in [('run1','Run',1),('run3','Run',3),('cast1','Cast',1),('cast2','Cast',2),('cast3','Cast',3)]:low[name]=bake(P/'taoist-rig-low.glb',clip,k)
 (P/'new-high.json').write_text(json.dumps(hi,separators=(',',':')));(P/'new-low.json').write_text(json.dumps(low,separators=(',',':')))
 print('baked GLB bind high/low and five non-bind clip frames')
