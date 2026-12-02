"""Original rounded enemy GLBs: one skinned vertex-colour primitive per species.
Run from anywhere with numpy, trimesh, Pillow. The matching portraits are offline
orthographic rasterizations of the same rest-pose geometry, not GPU screenshots.
"""
import json, struct, math
from pathlib import Path
import numpy as np
import trimesh
from PIL import Image, ImageDraw
ROOT=Path(__file__).resolve().parents[1]
ART=ROOT/'assets/art'; PORTRAITS=ROOT/'assets/portraits'
PALETTES=[('9add57','43765b','f9c953'),('f4a05b','753c62','ffe6a6'),('f39a50','784b76','ffe0a1'),('9f83f3','4a478c','73eeec'),('7bdfb0','438e80','e7fa90'),('cf83ec','7454a6','9bf1dd'),('f6dcad','8e73c7','d4a9ff'),('ff826b','a34267','ffe279'),('f79b79','79528d','ffe1a5'),('6db9f7','4859a1','a5f3ff'),('56d4ab','397e91','f6db83'),('a78bec','554a8d','8feeff')]

def lin(c):
 a=np.array([int(c[i:i+2],16)/255 for i in (0,2,4)]);return np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4)

def build(i):
 base,dark,light=PALETTES[i]; V=[];N=[];C=[];J=[];F=[];pivots=[(0,0,0),(0,1.18,0),(-.45,.79,0),(.45,.79,0),(-.24,.33,0),(.24,.33,0)]
 def orb(center,size,col,j=0,rot=0,detail=1):
  m=trimesh.creation.icosphere(subdivisions=detail,radius=.5);m.apply_scale(size)
  if rot:m.apply_transform(trimesh.transformations.rotation_matrix(rot,[0,0,1]))
  m.apply_translation(center);off=sum(len(x) for x in V);v=np.asarray(m.vertices);V.append(v);N.append(np.asarray(m.vertex_normals));C.append(np.tile(lin(col),(len(v),1)));J.append(np.tile([j,0,0,0],(len(v),1)));F.append(np.asarray(m.faces)+off)
 def face(y,z,width=.44):
  for side in [-1,1]:
   orb((side*width/2,y,z),(.19,.22,.10),'fff4db',1,detail=1);orb((side*width/2,y-.018,z+.048),(.085,.12,.045),'26394c',1)
  orb((0,y-.19,z),(.18,.07,.07),dark,1)
 def legs():
  for s in [-1,1]:orb((s*.25,.22,.04),(.33,.45,.40),dark,4 if s<0 else 5,detail=1)
 def arms(size=(.35,.58,.40)):
  for s in [-1,1]:orb((s*.55,.78,.04),size,base,2 if s<0 else 3,s*.24)
 def humanoid():
  legs();orb((0,.71,0),(.88,.94,.66),base,detail=2);arms();orb((0,1.37,.015),(.99,.83,.76),base,1,detail=2);face(1.43,.39)
 if i==0:
  humanoid();orb((0,.73,.31),(.61,.52,.15),'638cbb');orb((-.21,1.72,.02),(.36,.17,.37),dark,1,.3);orb((.31,1.46,.29),(.14,.12,.12),'ef957c',1)
 elif i==1:
  pivots[1]=(0,1.0,.30);orb((0,.60,-.1),(.82,.68,1.13),base,detail=2);orb((0,1.00,.43),(.83,.67,.65),base,1,detail=2);face(1.08,.75,.39);orb((0,.87,.76),(.46,.28,.43),light,1);orb((0,.94,.95),(.14,.11,.10),dark,1)
  for s in [-1,1]:
   orb((s*.28,1.34,.33),(.27,.30,.27),dark,1,s*-.44);orb((s*.31,.25,.31),(.30,.50,.33),dark,2 if s<0 else 3);orb((s*.31,.23,-.43),(.31,.46,.35),dark,4 if s<0 else 5)
  orb((0,.83,-.69),(.24,.28,.68),base,0)
 elif i in (2,8,9,11):
  legs();orb((0,.79,0),(1.15,1.20,.85),dark,detail=2);orb((0,1.52,.05),(.93,.79,.80),base,1,detail=2);face(1.58,.455)
  for s in [-1,1]:
   j=2 if s<0 else 3;orb((s*.66,.97,.0),(.60,.63,.63),base,j,detail=2);orb((s*.72,.57,.13),(.55,.55,.54),base,j,detail=1)
  orb((0,.96,.43),(.48,.50,.19),light,detail=1)
  if i==2:
   for s in [-1,1]:orb((s*.48,1.23,.20),(.35,.19,.25),light,2 if s<0 else 3,s*.4)
  elif i==9:
   orb((0,.83,.64),(1.09,1.08,.22),base,detail=2);orb((0,.83,.77),(.78,.77,.09),light,detail=1);orb((0,.83,.83),(.37,.39,.07),dark)
  else:
   for s in [-1,1]:orb((s*.37,1.91,.03),(.31,.60 if i==8 else .34,.33),light,1,s*-.33);orb((s*.74,1.25,.01),(.37,.41,.45),light,2 if s<0 else 3)
   if i==11:orb((0,2.03,.02),(.22,.60,.27),light,1);orb((0,.96,.57),(.24,.24,.08),'f5e7ff')
 elif i==3:
  orb((0,.87,0),(1.00,.85,.82),base,detail=2);orb((0,.92,.37),(.76,.40,.22),dark,detail=2);orb((0,.94,.50),(.34,.25,.12),light,1,detail=2)
  for s in [-1,1]:
   j=2 if s<0 else 3;orb((s*.69,.86,0),(.58,.27,.74),dark,j,detail=2);orb((s*.68,1.02,0),(.51,.12,.61),light,j)
  orb((0,.43,0),(.49,.25,.53),light)
 elif i==4:
  orb((0,.52,0),(1.32,1.02,1.03),base,detail=2);orb((0,.34,.47),(.56,.18,.10),light,detail=2);face(.65,.54,.46);orb((-.35,.86,.22),(.28,.13,.15),'e3fbdc',1,.4)
 elif i==5:
  orb((0,.70,0),(.91,1.12,.78),base,detail=2);orb((0,1.31,.10),(1.00,.75,.82),base,1,detail=2);face(1.34,.53,.55)
  for s in [-1,1]:
   orb((s*.34,1.78,0),(.22,.51,.27),light,1,s*-.4);orb((s*.49,.59,.13),(.34,.62,.38),dark,2 if s<0 else 3,s*.35);orb((s*.30,.22,0),(.36,.42,.45),base,4 if s<0 else 5)
 elif i==6:
  legs();orb((0,.69,0),(.69,.87,.57),dark,detail=2);orb((0,1.28,.07),(.93,.86,.72),base,1,detail=2);face(1.37,.45,.42);orb((0,1.23,.47),(.11,.10,.08),dark,1);orb((0,1.11,.42),(.40,.15,.11),dark,1);arms((.28,.50,.28));orb((.65,.95,.19),(.14,1.05,.14),dark,3);orb((.65,1.53,.19),(.43,.43,.43),light,3,detail=2)
 elif i==7:
  legs();orb((0,.79,.0),(1.08,1.22,.91),base,detail=2);orb((0,1.41,.08),(.76,.60,.64),base,1,detail=2);face(1.43,.42,.34);arms((.30,.39,.34));orb((0,.82,.45),(.65,.63,.30),dark,detail=2);orb((0,.83,.61),(.39,.39,.10),light);orb((0,1.78,0),(.14,.28,.14),dark,1);orb((0,1.96,0),(.21,.21,.21),light,1)
 elif i==10:
  orb((0,.65,0),(.94,.99,.72),dark,detail=2);orb((0,1.32,.08),(.84,.76,.73),base,1,detail=2);face(1.36,.46,.37);arms((.31,.51,.35));orb((0,.86,.39),(.43,.44,.12),light);orb((0,1.78,0),(.68,.17,.43),light,1);orb((0,1.95,0),(.26,.38,.25),light,1);orb((0,.28,0),(.54,.25,.57),base)
 v=np.concatenate(V);n=np.concatenate(N);c=np.concatenate(C);joint=np.concatenate(J);f=np.concatenate(F).astype('uint16');assert len(v)<65536
 # Narrow the drone silhouette to fit a single 2.15-unit lane at its 1.55 height.
 if i==3:
  v[:,0]*=.55;n[:,0]/=.55;n/=np.linalg.norm(n,axis=1,keepdims=True);pivots=[(x*.55,y,z) for x,y,z in pivots]
 # Keep base at ground, including flying species; renderer owns hover height.
 ymin=v[:,1].min();v[:,1]-=ymin;pivots=np.array(pivots,float);pivots[:,1]-=ymin
 j={'asset':{'version':'2.0','generator':'Infinite Rampage chibi enemies Beta7'},'scene':0,'scenes':[{'nodes':[0,1]}],'nodes':[{'mesh':0,'skin':0,'name':'ChibiBody'},{'name':'Root','translation':pivots[0].tolist(),'children':list(range(2,7))}], 'meshes':[], 'skins':[], 'animations':[], 'materials':[{'name':'Candy matte','pbrMetallicRoughness':{'baseColorFactor':[1,1,1,1],'metallicFactor':0,'roughnessFactor':.86}}], 'accessors':[], 'bufferViews':[], 'buffers':[{}]};b=bytearray()
 for k in range(1,6):j['nodes'].append({'name':['Root','Head','LeftArm','RightArm','LeftLeg','RightLeg'][k],'translation':(pivots[k]-pivots[0]).tolist()})
 def acc(a,typ,ctype=5126,bounds=False):
  a=np.ascontiguousarray(a,dtype={5126:'<f4',5123:'<u2'}[ctype]);b.extend(b'\0'*(-len(b)%4));off=len(b);b.extend(a.tobytes());vi=len(j['bufferViews']);j['bufferViews'].append({'buffer':0,'byteOffset':off,'byteLength':a.nbytes});d={'bufferView':vi,'componentType':ctype,'count':len(a),'type':typ}
  if bounds:d.update(min=np.atleast_1d(a.min(0)).tolist(),max=np.atleast_1d(a.max(0)).tolist())
  j['accessors'].append(d);return len(j['accessors'])-1
 attrs={'POSITION':acc(v,'VEC3',bounds=True),'NORMAL':acc(n,'VEC3'),'COLOR_0':acc(c,'VEC3'),'JOINTS_0':acc(joint,'VEC4',5123),'WEIGHTS_0':acc(np.tile([1,0,0,0],(len(v),1)),'VEC4')};j['meshes']=[{'primitives':[{'attributes':attrs,'indices':acc(f.ravel(),'SCALAR',5123,bounds=True),'material':0}]}]
 inv=np.tile(np.eye(4),(6,1,1));inv[:,:3,3]=-pivots;j['skins']=[{'joints':list(range(1,7)),'skeleton':1,'inverseBindMatrices':acc(inv.transpose(0,2,1).reshape(6,16),'MAT4')}]
 for name,duration,amp in [('Idle',1.2,.045),('Walk',.85,.24),('Run',.55,.40),('Flying_Idle',1.1,.10),('Fast_Flying',.6,.23),('Crawl',.9,.18),('Punch',.48,.55),('HitReact',.24,.18)]:
  ts=acc(np.linspace(0,duration,5),'SCALAR',bounds=True);animation={'name':name,'channels':[],'samplers':[]}
  for k in range(1,6):
   factor=(1 if k in (2,5) else -1) if k>1 else .28; angles=np.array([0,1,0,-1,0])*amp*factor
   if name in ('Punch','HitReact'):angles=np.array([0,-.65,1,.3,0])*amp*(1 if k in (1,3) else .2)
   q=np.column_stack((np.sin(angles/2),np.zeros(5),np.zeros(5),np.cos(angles/2)));out=acc(q,'VEC4');animation['channels'].append({'sampler':len(animation['samplers']),'target':{'node':k+1,'path':'rotation'}});animation['samplers'].append({'input':ts,'output':out,'interpolation':'LINEAR'})
  j['animations'].append(animation)
 b.extend(b'\0'*(-len(b)%4));j['buffers'][0]['byteLength']=len(b);js=json.dumps(j,separators=(',',':')).encode();js+=b' '*(-len(js)%4);(ART/f'ChibiEnemy{i}.glb').write_bytes(struct.pack('<4sII',b'glTF',2,28+len(js)+len(b))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(b),b'BIN\0')+b)
 # Actual rest mesh portrait, painter's algorithm, slight elevated front view.
 rot=trimesh.transformations.rotation_matrix(.20,[0,1,0])[:3,:3];vv=v@rot.T;vv[:,1]+=.12*vv[:,2];scale=min(300/max(np.ptp(vv[:,0]),.01),315/max(np.ptp(vv[:,1]),.01));center=(vv.max(0)+vv.min(0))/2;xy=np.column_stack((192+(vv[:,0]-center[0])*scale,190-(vv[:,1]-center[1])*scale));im=Image.new('RGBA',(384,384),(0,0,0,0));dr=ImageDraw.Draw(im);dr.ellipse((75,330,309,356),fill=(13,28,42,85));tri=vv[f];norm=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]);norm/=np.maximum(np.linalg.norm(norm,axis=1,keepdims=True),1e-9);lit=.68+.32*np.maximum(0,norm@np.array([-.35,.55,.76]));rgb=c[f].mean(1)*lit[:,None];rgb=np.clip(np.where(rgb<=.00313,rgb*12.92,1.055*rgb**(1/2.4)-.055)*255,0,255).astype(int)
 for idx in np.argsort(tri[:,:,2].mean(1)):dr.polygon([tuple(p) for p in xy[f[idx]]],fill=tuple(rgb[idx])+(255,))
 im.resize((256,256),Image.Resampling.LANCZOS).save(PORTRAITS/f'enemy{i}.png');print(i,len(v),len(f))
for i in range(12):build(i)
