import numpy as np, trimesh, json, base64, os
LOW=os.getenv("LAB_LOW")=="1"
from scipy.interpolate import PchipInterpolator
from pathlib import Path
P=Path(__file__).parent
pal={'robe':'#e9ad4b','trim':'#fce3a5','jade':'#176e71','dark':'#20313c','red':'#c34c48','skin':'#f6cb9e','hair':'#29313d','gold':'#f3cc70','ghost':'#a9d7c5','purple':'#575c85','shoe':'#302f3c'}
def color(c):
 h=pal.get(c,c).lstrip('#');return np.array([int(h[i:i+2],16) for i in (0,2,4)])/255
parts={}
def add(g,m,c):
 m.visual.vertex_colors=np.tile(np.r_[color(c)*255,255].astype('uint8'),(len(m.vertices),1));parts.setdefault(g,[]).append(m)
def ell(g,c,p,r,sub=2):
 m=trimesh.creation.icosphere(subdivisions=min(sub,1) if LOW else sub);m.vertices*=r;m.apply_translation(p);add(g,m,c)
def loft(g,c,rows,n=32,steps=4):
 # y, center x,z, rx,rz; interpolate silhouette, avoiding internal stacked primitive seams
 n=min(n,12) if LOW else n;steps=1 if LOW else steps
 a=np.array(rows,float); ys=np.linspace(a[0,0],a[-1,0],(len(a)-1)*steps+1); q=PchipInterpolator(a[:,0],a[:,1:],axis=0)(ys); t=np.arange(n)*2*np.pi/n; v=np.array([[x+rx*np.cos(ti),y,z+rz*np.sin(ti)] for y,(x,z,rx,rz) in zip(ys,q) for ti in t]);f=[]
 for i in range(len(ys)-1):
  for j in range(n):
   k=i*n+j;l=i*n+(j+1)%n;f.extend([[k,k+n,l],[l,k+n,l+n]])
 v=np.vstack([v,[q[0,0],ys[0],q[0,1]],[q[-1,0],ys[-1],q[-1,1]]]);lo=len(v)-2;hi=lo+1
 for j in range(n):f.extend([[lo,j,(j+1)%n],[hi,(len(ys)-1)*n+(j+1)%n,(len(ys)-1)*n+j]])
 m=trimesh.Trimesh(v,np.array(f),process=False);m.fix_normals();add(g,m,c)
def tube(g,c,a,b,r1,r2=None,n=16):
 a,b=np.array(a),np.array(b);d=b-a;L=np.linalg.norm(d);m=trimesh.creation.cylinder(radius=r1,height=L,sections=n);m.apply_transform(trimesh.geometry.align_vectors([0,0,1],d/L));m.apply_translation((a+b)/2);add(g,m,c)
def box(g,c,p,s):
 m=trimesh.creation.box(s);m.apply_translation(p);add(g,m,c)
# main silhouette, smooth closed loft torso, skirt, and cap
loft('body','robe',[(.53,0,0,.26,.19),(.61,0,0,.46,.29),(.89,0,0,.43,.28),(1.13,0,0,.34,.26),(1.37,0,0,.40,.29),(1.52,0,0,.48,.25),(1.65,0,0,.25,.17),(1.72,0,0,.12,.12)])
loft('body','jade',[(1.39,0,0,.37,.275),(1.46,0,0,.48,.28),(1.54,0,0,.49,.27),(1.64,0,0,.29,.21),(1.69,0,0,.16,.13)])
loft('body','dark',[(1.04,0,0,.36,.27),(1.07,0,0,.38,.29),(1.17,0,0,.38,.29),(1.20,0,0,.355,.265)],steps=2)
ell('body','gold',(0,1.12,.291),(.15,.11,.032));ell('body','jade',(0,1.12,.325),(.078,.065,.014))
# robe hem, seam and embroidery down back
loft('body','trim',[(.59,0,0,.451,.287),(.615,0,0,.465,.298),(.65,0,0,.459,.292)],steps=2)
for x in [-.16,.16]:
 tube('body','trim',(x,1.01,.278),(x*1.32,.67,.293),.015)
# rounded head, hair back, ears and face, hat
ell('body','skin',(0,1.98,-.008),(.35,.36,.30),3);ell('body','hair',(0,2.07,.105),(.34,.29,.24),3)
for s in [-1,1]:
 ell('body','skin',(s*.34,1.98,0),(.079,.115,.078));ell('body','hair',(s*.133,2.02,-.283),(.045,.065,.022));ell('body','trim',(s*.145,2.04,-.300),(.013,.016,.006));ell('body','red',(s*.20,1.91,-.245),(.043,.025,.012))
ell('body','skin',(0,1.97,-.304),(.06,.052,.047));tube('body','hair',(-.055,1.88,-.287),(.055,1.88,-.287),.012)
loft('body','dark',[(2.19,0,0,.32,.28),(2.24,0,0,.43,.36),(2.29,0,0,.44,.35),(2.35,0,0,.32,.29),(2.57,0,0,.25,.22),(2.63,0,0,.11,.11)],steps=4)
loft('body','gold',[(2.285,0,0,.44,.352),(2.305,0,0,.439,.351),(2.325,0,0,.37,.32)],steps=2)
ell('body','gold',(0,2.45,.236),(.093,.12,.026));ell('body','red',(0,2.45,.258),(.048,.071,.012));tube('body','red',(0,2.25,.33),(.03,1.80,.37),.045)
# limbs overlap safely at attachment: arm group pivots about shoulder, legs about hip
for s,g in [(-1,'armL'),(1,'armR')]:
 loft(g,'robe',[(.97,s*.60,.0,.13,.13),(1.03,s*.61,0,.17,.16),(1.24,s*.58,0,.20,.20),(1.48,s*.48,0,.22,.21),(1.59,s*.43,0,.10,.10)],steps=4)
 loft(g,'jade',[(.97,s*.60,0,.13,.13),(1.02,s*.61,0,.17,.16),(1.10,s*.61,0,.18,.17)],steps=3)
 ell(g,'skin',(s*.60,.91,-.01),(.12,.15,.13))
 if s==1:
  tube(g,'dark',(.60,.94,-.08),(.60,.94,-.43),.052);ell(g,'gold',(.60,.94,-.45),(.12,.10,.055));tube(g,'gold',(.60,.94,-.49),(.60,.94,-.93),.054);ell(g,'jade',(.60,.94,-.94),(.06,.055,.08))
for s,g in [(-1,'legL'),(1,'legR')]:
 loft(g,'dark',[(.12,s*.22,0,.12,.135),(.27,s*.22,0,.15,.145),(.54,s*.20,0,.17,.16),(.80,s*.18,0,.16,.15)],steps=4)
 ell(g,'shoe',(s*.22,.15,-.095),(.18,.14,.25));ell(g,'jade',(s*.22,.075,-.10),(.18,.05,.24))
# deliberately primitive comparison (same theme, not actual main asset)
for c,p,r in [('robe',(0,1.08,0),(.43,.59,.28)),('skin',(0,1.96,0),(.35,.35,.30)),('dark',(0,2.37,0),(.35,.25,.29))]:ell('primitive',c,p,r,1)
for s in [-1,1]:
 tube('primitive','robe',(s*.43,1.48,0),(s*.61,.93,0),.17);tube('primitive','dark',(s*.20,.68,0),(s*.22,.18,0),.14);ell('primitive','shoe',(s*.22,.12,-.1),(.18,.12,.22),1)
# monster and elite; distinct shape and material with eyes on camera-facing side
for g,body,head in [('enemy','ghost','purple'),('elite','purple','ghost')]:
 loft(g,body,[(.10,0,0,.24,.20),(.24,0,0,.33,.28),(.64,0,0,.40,.30),(1.04,0,0,.31,.26),(1.13,0,0,.20,.19)],n=18,steps=2);ell(g,head,(0,1.34,0),(.40,.34,.32),2)
 for s in [-1,1]:
  ell(g,'dark',(s*.15,1.39,.293),(.077,.09,.035),1);ell(g,'gold',(s*.15,1.40,.326),(.035,.045,.014),1);ell(g,body,(s*.42,.78,.12),(.12,.15,.24),1);ell(g,'dark',(s*.18,.13,.08),(.16,.13,.20),1)
 box(g,'trim',(0,1.45,.33),(.10,.24,.025))
# geometry helpers
box('tile','#344f54',(0,-.07,0),(1,.14,1));box('marker','#d2b76c',(0,.01,0),(.035,.025,.85));ell('orb','gold',(0,0,0),(.12,.12,.12),1);ell('shot','trim',(0,0,0),(.07,.07,.34),1)
# shadow disk, color chosen by scene
m=trimesh.creation.cylinder(radius=1,height=.008,sections=32);m.apply_transform(trimesh.geometry.align_vectors([0,0,1],[0,1,0]));add('shadow',m,'#182c31')
# architectural lanterns
loft('lantern','dark',[(0,0,0,.25,.25),(.09,0,0,.29,.29),(.18,0,0,.11,.11),(1.10,0,0,.08,.08)],n=16,steps=2);ell('lantern','gold',(0,1.24,0),(.24,.27,.24),2);loft('lantern','jade',[(1.43,0,0,.28,.28),(1.48,0,0,.32,.32),(1.62,0,0,.05,.05)],n=16,steps=2)
# Export genuine editable mesh source + static GLB. No rig/skin yet; runtime group animation.
scene=trimesh.Scene(); data={}; counts={}
for g,ms in parts.items():
 m=trimesh.util.concatenate(ms);v=np.asarray(m.vertices);n=np.asarray(m.vertex_normals);co=np.asarray(m.visual.vertex_colors)[:,:3]/255; a=np.hstack([v,n,co])[m.faces.ravel()].astype('<f4');data[g]=base64.b64encode(a.tobytes()).decode();counts[g]={'vertices':len(v),'triangles':len(m.faces)}
 if g in ['body','armL','armR','legL','legR']:scene.add_geometry(m,node_name=g,geom_name=g)
if not LOW:scene.export(P/'taoist-hero.glb')
(P/('geometry-low.json' if LOW else 'geometry.json')).write_text(json.dumps(data,separators=(',',':')));(P/('mesh-report-low.json' if LOW else 'mesh-report.json')).write_text(json.dumps(counts,indent=2));print(counts)
