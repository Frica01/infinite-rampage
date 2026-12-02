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
  # Analytic ellipsoid normals (not face-averaged), plus very restrained baked colour gradient.
  m=trimesh.creation.icosphere(subdivisions=detail,radius=.5);unit=np.asarray(m.vertices).copy();size=np.asarray(size,float)
  v=unit*size;normal=unit/size;normal/=np.linalg.norm(normal,axis=1,keepdims=True)
  if rot:
   matrix=trimesh.transformations.rotation_matrix(rot,[0,0,1])[:3,:3];v=v@matrix.T;normal=normal@matrix.T
  v+=center;off=sum(len(x) for x in V);V.append(v);N.append(normal)
  # Top-facing surfaces are slightly brighter; dark trim retains its contrast.
  shade=.88+.12*(unit[:,1]+.5)+.035*(unit[:,2]+.5)
  C.append(np.clip(lin(col)*shade[:,None],0,1));J.append(np.tile([j,0,0,0],(len(v),1)));F.append(np.asarray(m.faces)+off)
 def face(y,z,width=.44):
  fierce=i in (0,1,2,7,8,9,11); eye_h=.16 if fierce else .23
  for side in [-1,1]:
   x=side*width/2
   orb((x,y,z),(.21,eye_h,.105),'fff4db',1,side*.15 if fierce else 0)
   orb((x-side*.012,y-.018,z+.048),(.10,.12 if not fierce else .095,.05),'26394c',1)
   orb((x-.022,y+.013,z+.074),(.036,.038,.021),'ffffff',1,detail=0)
   if fierce:orb((x,y+eye_h*.46,z+.024),(.25,.065,.085),dark,1,side*.35,detail=0)
  if i==4:orb((0,y-.15,z),(.26,.10,.075),dark,1)
  elif i==1:pass # muzzle and nose below
  elif i==6:pass # skull jaw below
  elif i in (8,11):orb((0,y-.17,z),(.26,.075,.075),dark,1)
  else:orb((0,y-.17,z),(.21,.073,.075),dark,1)
  if i in (0,8,11):orb((.045,y-.184,z+.036),(.07,.06,.035),'fff4db',1,detail=0)
  if i in (4,5,10):
   for side in [-1,1]:orb((side*(width*.72),y-.11,z-.04),(.115,.066,.05),'f7a6af',1,detail=0)
 def legs():
  for s in [-1,1]:orb((s*.25,.22,.04),(.33,.45,.40),dark,4 if s<0 else 5,detail=1)
 def arms(size=(.35,.58,.40)):
  for s in [-1,1]:orb((s*.55,.78,.04),size,base,2 if s<0 else 3,s*.24)
 def humanoid():
  legs();orb((0,.71,0),(.88,.94,.66),base,detail=2);arms();orb((0,1.37,.015),(.99,.83,.76),base,1,detail=2);face(1.43,.39)
 if i==0:
  humanoid();orb((0,.73,.31),(.61,.52,.15),'638cbb');orb((-.21,1.72,.02),(.36,.17,.37),dark,1,.3);orb((-.32,1.20,.31),(.12,.07,.075),'e5f0a1',1,.3,detail=0);orb((.31,1.46,.29),(.14,.12,.12),'ef957c',1)
 elif i==1:
  pivots[1]=(0,1.0,.30);orb((0,.60,-.1),(.82,.68,1.13),base,detail=2);orb((0,1.00,.43),(.83,.67,.65),base,1,detail=2);face(1.08,.75,.39);orb((0,.87,.76),(.46,.28,.43),light,1);orb((0,.94,.95),(.16,.11,.10),dark,1);orb((0,.79,.91),(.23,.075,.07),dark,1,detail=0)
  for s in [-1,1]:orb((s*.12,.775,.925),(.075,.12,.06),'fff4db',1,detail=0)
  for s in [-1,1]:
   orb((s*.28,1.34,.33),(.25,.42,.27),dark,1,s*-.36);orb((s*.28,1.36,.46),(.13,.24,.10),'f7ac95',1,s*-.36,detail=0);orb((s*.31,.25,.31),(.30,.50,.33),dark,2 if s<0 else 3);orb((s*.31,.23,-.43),(.31,.46,.35),dark,4 if s<0 else 5)
  orb((0,.83,-.69),(.24,.28,.68),base,0)
 elif i in (2,8,9,11):
  legs();orb((0,.79,0),(1.15,1.20,.85),dark,detail=2);orb((0,1.52,.05),(.93,.79,.80),base,1,detail=2);face(1.58,.455)
  for s in [-1,1]:
   j=2 if s<0 else 3;orb((s*.66,.97,.0),(.60,.63,.63),base,j,detail=2);orb((s*.72,.57,.13),(.55,.55,.54),base,j,detail=1)
   if i!=9:orb((s*.73,.63,.37),(.28,.16,.09),dark,j,s*.23,detail=0)
  orb((0,.96,.43),(.48,.50,.19),light,detail=1)
  if i==2:
   for s in [-1,1]:orb((s*.48,1.23,.20),(.35,.19,.25),light,2 if s<0 else 3,s*.4)
  elif i==9:
   orb((0,.83,.64),(1.09,1.08,.22),base,detail=2);orb((0,.83,.77),(.78,.77,.09),light,detail=1);orb((0,.83,.83),(.37,.39,.07),dark,detail=0);orb((0,.83,.86),(.13,.19,.045),light,detail=0)
  else:
   for s in [-1,1]:orb((s*.37,1.91,.03),(.31,.62 if i==8 else .34,.33),light,1,s*.48);orb((s*.74,1.25,.01),(.37,.41,.45),light,2 if s<0 else 3,detail=0)
   if i==11:orb((0,2.03,.02),(.22,.60,.27),light,1,detail=0);orb((0,.96,.57),(.24,.24,.08),'f5e7ff')
 elif i==3:
  orb((0,.87,0),(1.00,.85,.82),base,detail=2);orb((0,.92,.37),(.76,.40,.22),dark,detail=2);orb((0,.94,.50),(.38,.20,.12),light,1,detail=2);orb((0,.94,.56),(.15,.115,.045),'fff6d4',1,detail=0);orb((0,1.13,.36),(.47,.08,.12),dark,1,detail=0)
  for s in [-1,1]:
   j=2 if s<0 else 3;orb((s*.69,.86,0),(.58,.27,.74),dark,j,detail=2);orb((s*.68,1.02,0),(.51,.12,.61),light,j)
  orb((0,.43,0),(.49,.25,.53),light)
 elif i==4:
  orb((0,.52,0),(1.32,1.02,1.03),base,detail=2);orb((0,.30,.43),(.66,.17,.15),light,detail=1);face(.65,.54,.46);orb((-.35,.86,.22),(.28,.13,.15),'e3fbdc',1,.4);orb((.25,.89,.16),(.11,.09,.10),'d0faed',1,detail=0)
 elif i==5:
  orb((0,.70,0),(.91,1.12,.78),base,detail=2);orb((0,1.31,.10),(1.00,.75,.82),base,1,detail=2);face(1.34,.53,.55)
  for s in [-1,1]:
   orb((s*.34,1.78,0),(.22,.51,.27),light,1,s*-.4);orb((s*.49,.59,.13),(.34,.62,.38),dark,2 if s<0 else 3,s*.35);orb((s*.30,.22,0),(.36,.42,.45),base,4 if s<0 else 5)
 elif i==6:
  legs();orb((0,.69,0),(.69,.87,.57),dark,detail=2);orb((0,1.28,.07),(.93,.86,.72),base,1,detail=2);
  for side in [-1,1]:
   orb((side*.21,1.37,.45),(.25,.24,.12),'4c4265',1,side*.15);orb((side*.21,1.37,.51),(.10,.11,.045),light,1,detail=0)
  orb((0,1.22,.46),(.105,.12,.08),'4c4265',1,detail=0);orb((0,1.10,.38),(.53,.24,.30),base,1);orb((0,1.13,.52),(.36,.11,.07),'4c4265',1)
  for k in [-1,0,1]:orb((k*.11,1.135,.56),(.085,.095,.055),'fff4db',1,detail=0)
  arms((.28,.50,.28));orb((.65,.95,.19),(.14,1.05,.14),dark,3);orb((.65,1.53,.19),(.43,.43,.43),light,3,detail=2)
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
 j={'asset':{'version':'2.0','generator':'Infinite Rampage chibi enemies Beta8'},'scene':0,'scenes':[{'nodes':[0,1]}],'nodes':[{'mesh':0,'skin':0,'name':'ChibiBody'},{'name':'Root','translation':pivots[0].tolist(),'children':list(range(2,7))}], 'meshes':[], 'skins':[], 'animations':[], 'materials':[{'name':'Candy matte','pbrMetallicRoughness':{'baseColorFactor':[1,1,1,1],'metallicFactor':0,'roughnessFactor':.76}}], 'accessors':[], 'bufferViews':[], 'buffers':[{}]};b=bytearray()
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
   if i==3 and name in ('Flying_Idle','Fast_Flying'):angles=np.array([0,1,0,-1,0])*amp*(.40 if k==1 else .65 if k in (2,3) else 0)
   if i in (2,8,9,11) and name in ('Walk','Run'):angles*=.72
   if i==4 and name in ('Walk','Run'):angles*=.45
   if name in ('Punch','HitReact'):angles=np.array([0,-.65,1,.3,0])*amp*(1 if k in (1,3) else .2)
   q=np.column_stack((np.sin(angles/2),np.zeros(5),np.zeros(5),np.cos(angles/2)));out=acc(q,'VEC4');animation['channels'].append({'sampler':len(animation['samplers']),'target':{'node':k+1,'path':'rotation'}});animation['samplers'].append({'input':ts,'output':out,'interpolation':'LINEAR'})
  j['animations'].append(animation)
 b.extend(b'\0'*(-len(b)%4));j['buffers'][0]['byteLength']=len(b);js=json.dumps(j,separators=(',',':')).encode();js+=b' '*(-len(js)%4);(ART/f'ChibiEnemy{i}.glb').write_bytes(struct.pack('<4sII',b'glTF',2,28+len(js)+len(b))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(b),b'BIN\0')+b)
 # Rest-mesh preview with depth test and interpolated analytic normals.
 # No fake bevels, postprocessed concept imagery, or runtime dependencies.
 rot=(trimesh.transformations.rotation_matrix(-.12,[1,0,0])@trimesh.transformations.rotation_matrix(.20,[0,1,0]))[:3,:3]
 vv=v@rot.T;nn=n@rot.T;scale=min(300/max(np.ptp(vv[:,0]),.01),315/max(np.ptp(vv[:,1]),.01));center=(vv.max(0)+vv.min(0))/2
 xy=np.column_stack((192+(vv[:,0]-center[0])*scale,190-(vv[:,1]-center[1])*scale))
 im=Image.new('RGBA',(384,384),(0,0,0,0));ImageDraw.Draw(im).ellipse((75,330,309,356),fill=(13,28,42,85));pixels=np.array(im);depth=np.full((384,384),-np.inf)
 lightdir=np.array([-.40,.65,.65]);lightdir/=np.linalg.norm(lightdir);halfdir=lightdir+np.array([0,0,1]);halfdir/=np.linalg.norm(halfdir)
 for ids in f:
  pts=xy[ids];x0,y0=np.maximum(0,np.floor(pts.min(0)).astype(int));x1,y1=np.minimum(383,np.ceil(pts.max(0)).astype(int));
  if x1<x0 or y1<y0:continue
  a0,b0=pts[0];a1,b1=pts[1];a2,b2=pts[2];den=(b1-b2)*(a0-a2)+(a2-a1)*(b0-b2)
  if abs(den)<1e-9:continue
  yy,xx=np.mgrid[y0:y1+1,x0:x1+1];xx=xx+.5;yy=yy+.5
  w0=((b1-b2)*(xx-a2)+(a2-a1)*(yy-b2))/den;w1=((b2-b0)*(xx-a2)+(a0-a2)*(yy-b2))/den;w2=1-w0-w1
  zs=w0*vv[ids[0],2]+w1*vv[ids[1],2]+w2*vv[ids[2],2];region=depth[y0:y1+1,x0:x1+1];mask=(w0>=-1e-6)&(w1>=-1e-6)&(w2>=-1e-6)&(zs>region)
  if not np.any(mask):continue
  weights=np.stack([w0[mask],w1[mask],w2[mask]],axis=1);normal=weights@nn[ids];normal/=np.maximum(np.linalg.norm(normal,axis=1,keepdims=True),1e-9)
  diffuse=.55+.48*np.maximum(0,normal@lightdir);highlight=.065*np.maximum(0,normal@halfdir)**18;rgb=(weights@c[ids])*diffuse[:,None]+highlight[:,None]
  rgb=np.clip(np.where(rgb<=.00313,rgb*12.92,1.055*np.maximum(rgb,0)**(1/2.4)-.055)*255,0,255).astype(np.uint8)
  region[mask]=zs[mask];out=pixels[y0:y1+1,x0:x1+1];out[mask,:3]=rgb;out[mask,3]=255
 Image.fromarray(pixels).resize((256,256),Image.Resampling.LANCZOS).save(PORTRAITS/f'enemy{i}.png');print(i,len(v),len(f))
if __name__=='__main__':
 for i in range(12):build(i)
