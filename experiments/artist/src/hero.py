"""ART-H01 original static sculpture, +Y up, -Z front. No external assets."""
import numpy as np, trimesh as tr, json, hashlib, sys
from pathlib import Path
from scipy.interpolate import PchipInterpolator
from skimage.measure import marching_cubes
OUT=Path(sys.argv[1] if len(sys.argv)>1 else 'artist-output');OUT.mkdir(parents=True,exist_ok=True)
parts={}
def add(name,v,f=None):
    m=v if f is None else tr.Trimesh(v,f,process=False)
    m.fix_normals();parts[name]=m;return m

def ell(P,c,r):
    return (np.sqrt(sum(((P[i]-c[i])/r[i])**2 for i in range(3)))-1)*min(r)
def cap(P,a,b,r):
    a=np.array(a);b=np.array(b);d=b-a;t=np.clip(sum((P[i]-a[i])*d[i] for i in range(3))/np.dot(d,d),0,1)
    return np.sqrt(sum((P[i]-a[i]-t*d[i])**2 for i in range(3)))-r
def blend(a,b,k):
    h=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-h)+a*h-k*h*(1-h)
def iso(name,bounds,step,fn):
    lo,hi=np.array(bounds);n=np.ceil((hi-lo)/step).astype(int)+1;axes=[np.linspace(lo[i],hi[i],n[i],dtype=np.float32) for i in range(3)];P=np.meshgrid(*axes,indexing='ij',sparse=True);s=fn(P);assert min(s[0].min(),s[-1].min(),s[:,0].min(),s[:,-1].min(),s[:,:,0].min(),s[:,:,-1].min())>0,name
    v,f,_,_=marching_cubes(s,0,spacing=tuple((hi-lo)/(n-1)),allow_degenerate=False);return add(name,v+lo,f)
def head(P):
    s=ell(P,(0,2.15,.012),(.139,.197,.137))
    s=blend(s,ell(P,(0,2.055,-.022),(.103,.092,.116)),.022)
    s=blend(s,ell(P,(0,2.01,-.004),(.075,.052,.081)),.014)
    s=blend(s,ell(P,(0,1.95,.016),(.079,.105,.073)),.018)
    for x in (-.082,.082):
        s=blend(s,ell(P,(x,2.111,-.052),(.058,.067,.078)),.015)
        s=blend(s,ell(P,(x*.55,2.20,-.098),(.061,.026,.041)),.012)
        s=np.maximum(s,-ell(P,(x*.65,2.163,-.135),(.041,.026,.033)))
    s=blend(s,ell(P,(0,2.139,-.145),(.026,.058,.041)),.012)
    s=blend(s,ell(P,(0,2.096,-.16),(.036,.023,.035)),.01)
    s=blend(s,ell(P,(0,2.047,-.107),(.052,.024,.027)),.009)
    s=np.maximum(s,-ell(P,(0,2.039,-.137),(.041,.005,.014)))
    for x in (-.139,.139):s=blend(s,ell(P,(x,2.13,.013),(.025,.052,.037)),.012)
    return s
iso('head_neck',[[-.20,1.82,-.23],[.20,2.38,.19]],.005,head)
# Sculpted hair cap as a closed form; defined overlap with scalp only.
def hair(P):
    a=ell(P,(0,2.23,.045),(.145,.134,.117));return np.maximum(a,-(P[2]+.052+.18*(P[1]-2.20)))
iso('hair',[[-.17,2.07,-.12],[.17,2.39,.19]],.0074,hair)
# Closed rings, with disk caps. Profile order bottom->top; angle zero points +X.
def rings(name,r):
    r=np.asarray(r);m,n,_=r.shape;v=np.concatenate([r.reshape(-1,3),r[0].mean(0)[None],r[-1].mean(0)[None]]);f=[]
    for i in range(m-1):
        for j in range(n):
            a=i*n+j;b=i*n+(j+1)%n;c=b+n;d=a+n;f.extend([(a,b,c),(a,c,d)])
    for j in range(n):f.extend([(m*n,(j+1)%n,j),(m*n+1,(m-1)*n+j,(m-1)*n+(j+1)%n)])
    return add(name,v,np.array(f))
def garment(name,ys,rx,rz,cx=None,cz=None,fold=0,n=64,rows=42,split=0):
    y=np.linspace(ys[0],ys[-1],rows);interp=lambda a:PchipInterpolator(ys,a)(y);a=interp(rx);b=interp(rz);x=interp(cx or [0]*len(ys));z=interp(cz or [0]*len(ys));th=np.arange(n)*2*np.pi/n;u=(y-y[0])/(y[-1]-y[0]);t=th[None,:];q=u[:,None];
    # Long folds drift along gravity; varying amplitude, not uniformly ribbed lathe.
    wave=(.55*np.cos(5*t+.8*q)+.29*np.cos(3*t-1.6*q)+.16*np.cos(9*t+.3))*fold*(1-q)**.65
    yy=y[:,None]+split*(1-q)**4*np.exp(-((np.cos(t))/.31)**2)*(np.sin(t)<0)
    r=np.stack([x[:,None]+(a[:,None]+wave)*np.cos(t),np.broadcast_to(yy,(rows,n)),z[:,None]+(b[:,None]+wave*.7)*np.sin(t)],axis=-1)
    return rings(name,r)
garment('coat_body',[1.05,1.27,1.49,1.68,1.84,1.91,1.96],[.25,.237,.265,.33,.375,.25,.087],[.156,.158,.183,.194,.174,.136,.079],fold=.009,rows=32)
# Thick, separately hanging front/back-opening cloth panels; explicit edge closure.
def skirt_panel(name,side):
    rows,n=40,36;t=np.linspace(0,1,rows);v=np.linspace(0,1,n);q=t[:,None];a0=-np.pi/2 if side==1 else np.pi/2
    gap=.16*(1-q)**2+.012;th=a0+gap+(np.pi-2*gap)*v[None,:]
    y=.26+1.11*q+.17*(1-q)**3*np.cos(np.pi*v[None,:])**8
    rx=PchipInterpolator([0,.2,.45,.7,1],[.55,.48,.37,.285,.249])(t)[:,None]
    rz=PchipInterpolator([0,.3,.7,1],[.26,.24,.19,.166])(t)[:,None]
    f=.055*(1-q)**.75*(.63*np.cos(5*th+.9*q)+.37*np.cos(3*th-1.2*q))
    layers=[]
    for thick in [0,.018]:layers.append(np.stack([side*.018*(1-q)+(rx+f-thick)*np.cos(th),np.broadcast_to(y,(rows,n)),(rz+.65*f-thick)*np.sin(th)],axis=-1).reshape(-1,3))
    N=rows*n;faces=[]
    for i in range(rows-1):
        for j in range(n-1):
            a=i*n+j;b=a+1;c=b+n;d=a+n;faces.extend([(a,b,c),(a,c,d),(a+N,c+N,b+N),(a+N,d+N,c+N)])
    edges=[list(range(n)),list(range((rows-1)*n,rows*n)),list(range(0,N,n)),list(range(n-1,N,n))]
    for edge in edges:
        for a,b in zip(edge,edge[1:]):faces.extend([(a,a+N,b+N),(a,b+N,b)])
    return add(name,np.concatenate(layers),np.array(faces))
skirt_panel('coat_panel_R',1);skirt_panel('coat_panel_L',-1)
for side,zz in [(-1,.105),(1,-.12)]:
    x=side*.215
    iso('trouser_'+str(side),[[x-.20,.08,-.30],[x+.23,1.38,.30]],.0147,lambda P:blend(ell(P,(x,.64,zz),(.125,.48,.123)),ell(P,(side*.15,1.08,.015),(.13,.22,.125)),.025))
garment('sash',[1.27,1.29,1.35,1.38],[.249,.263,.263,.249],[.172,.181,.181,.172],fold=0,rows=8)
# Crown: angular front-to-back profile and beveled rim, not a circular cap.
th=np.arange(48)*2*np.pi/48;rr=[]
for y,w,d,peak in [(2.28,.155,.135,0),(2.30,.178,.147,0),(2.34,.175,.145,0),(2.37,.129,.128,.015),(2.55,.112,.115,.035),(2.60,.108,.107,.05)]:
    # Rounded rectangle cross-section with a restrained center ridge.
    co=np.sign(np.cos(th))*np.abs(np.cos(th))**.65;si=np.sign(np.sin(th))*np.abs(np.sin(th))**.65
    rr.append(np.column_stack((w*co,y+peak*(1-np.abs(co)),.035+d*si)))
rings('crown',rr)
# Bezier swept sleeves: stable transported frame with fixed world Z projection.
def sweep(name,ctrl,radii,n=32,rows=30,fold=.012):
    ctrl=np.array(ctrl);t=np.linspace(0,1,rows);c=(1-t[:,None])**3*ctrl[0]+3*(1-t[:,None])**2*t[:,None]*ctrl[1]+3*(1-t[:,None])*t[:,None]**2*ctrl[2]+t[:,None]**3*ctrl[3];d=np.gradient(c,axis=0);d/=np.linalg.norm(d,axis=1)[:,None];b=np.cross(d,[0,0,1]);b/=np.linalg.norm(b,axis=1)[:,None];a=np.cross(b,d);r=PchipInterpolator(np.linspace(0,1,len(radii)),radii)(t);th=np.arange(n)*2*np.pi/n;rad=r[:,None]+fold*np.cos(5*th[None,:]+t[:,None]*1.5)*np.sin(np.pi*t[:,None]);v=c[:,None,:]+rad[:,:,None]*(a[:,None,:]*np.cos(th)[None,:,None]+b[:,None,:]*np.sin(th)[None,:,None]);return rings(name,v)
sweep('sleeve_R',[(.22,1.77,.015),(.43,1.71,.015),(.57,1.34,-.06),(.60,1.29,-.22)],[.11,.164,.145,.089])
sweep('sleeve_L',[(-.22,1.77,.015),(-.43,1.70,.03),(-.42,1.37,.08),(-.44,1.19,-.03)],[.11,.153,.147,.087])
# Right grip frame: handle axis along normalized (.16,.96,-.10); fingers wrap shaft.
G=np.array([.655,1.235,-.23]);U=np.array([.16,.96,-.10]);U/=np.linalg.norm(U);X=np.cross(U,[0,0,1]);X/=np.linalg.norm(X);Z=np.cross(X,U);R=np.column_stack((X,U,Z))
def hand(P):
    # Palm shifted away from handle axis. Closed fingers follow curved capsules.
    s=ell(P,(-.046,0,.013),(.041,.073,.042))
    for y in (-.048,-.016,.016,.048):
        pts=[(-.049,y,.027),(-.013,y,.043),(.027,y,.027),(.033,y,-.01),(.006,y,-.029)]
        for a,b in zip(pts,pts[1:]):s=blend(s,cap(P,a,b,.014),.008)
    s=blend(s,cap(P,(-.062,.035,-.01),(-.017,.058,-.04),.021),.009)
    return s
m=iso('hand_R',[[-.12,-.10,-.085],[.075,.10,.085]],.0041,hand);m.vertices=m.vertices@R.T+G
iso('hand_L',[[-.53,1.01,-.10],[-.35,1.23,.065]],.006,lambda P:blend(ell(P,(-.44,1.12,-.018),(.054,.084,.043)),cap(P,(-.48,1.15,-.039),(-.475,1.09,-.055),.022),.012))
# Boots: unified toe + shin, plane-contact flattened sole.
for side,zz in [(-1,.105),(1,-.12)]:
    x=side*.215
    def boot(P):return np.maximum(blend(ell(P,(x,.075,zz-.055),(.098,.075,.195)),ell(P,(x,.25,zz+.035),(.101,.19,.102)),.032),-P[1])
    iso('boot_'+str(side),[[x-.15,-.04,zz-.29],[x+.15,.48,zz+.19]],.008,boot)
def weapon(name,profile,n=16):
    rr=[];th=np.arange(n)*2*np.pi/n
    for y,a,b in profile:rr.append(np.column_stack([a*np.cos(th),np.full(n,y),b*np.sin(th)])@R.T+G)
    return rings(name,rr)
weapon('handle',[(-.16,.028,.028),(-.15,.032,.032),(.13,.032,.032),(.14,.026,.026)])
weapon('guard',[(.132,.048,.035),(.145,.128,.047),(.17,.128,.047),(.183,.048,.031)])
weapon('wood_blade',[(.18,.052,.027),(.20,.07,.023),(.78,.057,.019),(1.04,.035,.013),(1.14,.003,.003)],n=8)
# Three-dimensional gray model: no applied ornament or material can disguise form.
scene=tr.Scene()
for k,m in parts.items():scene.add_geometry(m,node_name=k,geom_name=k)
report={'asset_id':'ART-H01','source_sha256':hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),'parts':{},'limits':['Static model only','No global self-intersection/containment proof','Grip uses sampled analytic field, not exact triangle collision']}
for k,m in parts.items():
    q={'vertices':len(m.vertices),'triangles':len(m.faces),'watertight':bool(m.is_watertight),'winding':bool(m.is_winding_consistent),'components':len(m.split(only_watertight=False)),'volume':float(m.volume),'min_area':float(m.area_faces.min())};report['parts'][k]=q
    assert np.isfinite(m.vertices).all() and m.faces.min()>=0 and m.faces.max()<len(m.vertices) and q['min_area']>1e-12 and q['watertight'] and q['winding'] and q['components']==1 and q['volume']>0,(k,q)
report['bounds']=scene.bounds.tolist();report['extent']=scene.extents.tolist();report['triangles']=sum(len(m.faces) for m in parts.values())
# Probe contact on shaft surface, and clearance outside grip along shaft. Signed field is approximate.
a=np.linspace(0,2*np.pi,72,endpoint=False);y=np.linspace(-.06,.06,13);p=np.meshgrid(a,y,indexing='ij');val=hand([.032*np.cos(p[0]),p[1],.032*np.sin(p[0])]);report['grip']={'samples':int(val.size),'inside_hand':int((val<0).sum()),'min_field_m':float(val.min()),'outside_grip_min_field_m':float(min(hand([.032*np.cos(a),np.full_like(a,j),.032*np.sin(a)]).min() for j in [-.13,.125]))};
assert report['extent'][0]<=1.75 and abs(report['extent'][1]-2.65)<.03 and abs(report['bounds'][0][1])<.005
assert report['grip']['inside_hand']>0 and report['grip']['outside_grip_min_field_m']>0
p=OUT/'ART-H01-gray.glb';p.write_bytes(scene.export(file_type='glb'));r=tr.load(p,force='scene',process=False);assert len(r.geometry)==len(parts) and np.allclose(r.bounds,scene.bounds,atol=1e-5)
report['glb']={'bytes':p.stat().st_size,'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'reimport_bounds':r.bounds.tolist()};(OUT/'geometry.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
