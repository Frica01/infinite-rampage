"""Small explicit glTF 2.0 skin + UV/PBR/animation fixture; not a humanoid rig."""
import argparse, io, json, math, struct, hashlib
from pathlib import Path
import numpy as np
from PIL import Image

class GLB:
    def __init__(self):
        self.b=bytearray(); self.d={'asset':{'version':'2.0','generator':'3D ART STUDIO rig_lab'},'bufferViews':[],'accessors':[],'buffers':[{}]}
    def view(self,raw,target=None):
        self.b.extend(b'\0'*(-len(self.b)%4));v={'buffer':0,'byteOffset':len(self.b),'byteLength':len(raw)};self.b.extend(raw)
        if target:v['target']=target
        self.d['bufferViews'].append(v);return len(self.d['bufferViews'])-1
    def acc(self,array,typ,ctype,target=None,bounds=False):
        a=np.asarray(array,dtype={5126:'<f4',5123:'<u2'}[ctype]);v={'bufferView':self.view(a.tobytes(),target),'componentType':ctype,'count':len(a),'type':typ}
        if bounds:v.update(min=np.min(a,axis=0).reshape(-1).tolist(),max=np.max(a,axis=0).reshape(-1).tolist())
        self.d['accessors'].append(v);return len(self.d['accessors'])-1
    def write(self,p):
        self.b.extend(b'\0'*(-len(self.b)%4));self.d['buffers'][0]['byteLength']=len(self.b);j=json.dumps(self.d,separators=(',',':')).encode();j+=b' '*(-len(j)%4)
        p.write_bytes(struct.pack('<4sII',b'glTF',2,12+8+len(j)+8+len(self.b))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(self.b),b'BIN\0')+self.b)

def read(p):
    raw=p.read_bytes();magic,ver,size=struct.unpack_from('<4sII',raw);assert (magic,ver,size)==(b'glTF',2,len(raw));n,t=struct.unpack_from('<I4s',raw,12);assert t==b'JSON';d=json.loads(raw[20:20+n]);m,t=struct.unpack_from('<I4s',raw,20+n);assert t==b'BIN\0' and m==len(raw)-(28+n);b=raw[28+n:];assert d['buffers'][0]['byteLength']<=len(b)
    def acc(i):
        a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];shape={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']];dt=np.dtype({5126:'<f4',5123:'<u2'}[a['componentType']]);off=v.get('byteOffset',0)+a.get('byteOffset',0);size=a['count']*shape*dt.itemsize;assert off%dt.itemsize==0 and off+size<=v.get('byteOffset',0)+v['byteLength']<=len(b);return np.frombuffer(b,dtype=dt,count=a['count']*shape,offset=off).reshape(-1,shape)
    return d,b,acc

def tube():
    # UV seam duplicated intentionally; rounded caps with explicit pole-like tiny rings.
    rows,seg=41,32;v=[];n=[];uv=[];w=[];j=[];idx=[]
    for i in range(rows):
        y=2*i/(rows-1);r=.18*max(.02,min(1,math.sqrt(max(0,1-((y-.18)/.18)**2)) if y<.18 else (math.sqrt(max(0,1-((y-1.82)/.18)**2)) if y>1.82 else 1)))
        a=np.clip((y-.50)/1.0,0,1);a=float(a*a*(3-2*a))
        for s in range(seg+1):
            theta=2*math.pi*s/seg;v.append([r*math.cos(theta),y,r*math.sin(theta)]);n.append([math.cos(theta),0,math.sin(theta)]);uv.append([s/seg,1-i/(rows-1)]);w.append([1-a,a,0,0]);j.append([0,1,0,0])
    for i in range(rows-1):
        for s in range(seg):
            a=i*(seg+1)+s;b=a+seg+1;idx.extend([a,b,a+1,a+1,b,b+1])
    # Separate cap vertices so caps have correct flat normals and weights.
    for top in [False,True]:
        row=rows-1 if top else 0;y=2. if top else 0.;center=len(v);v.append([0,y,0]);n.append([0,1 if top else -1,0]);uv.append([.5,.5]);w.append([0,1,0,0] if top else [1,0,0,0]);j.append([0,1,0,0]);start=len(v)
        for s in range(seg+1):
            v.append(v[row*(seg+1)+s]);n.append([0,1 if top else -1,0]);uv.append([.5,.5]);w.append(w[center]);j.append(j[center])
        for s in range(seg):idx.extend([center,start+s+1,start+s] if top else [center,start+s,start+s+1])
    return tuple(np.array(x) for x in (v,n,uv,w,j,idx))

def build(p):
    v,n,uv,w,j,idx=tube();g=GLB();attrs={k:g.acc(a,t,c,34962,bounds=k=='POSITION') for k,a,t,c in [('POSITION',v,'VEC3',5126),('NORMAL',n,'VEC3',5126),('TEXCOORD_0',uv,'VEC2',5126),('JOINTS_0',j,'VEC4',5123),('WEIGHTS_0',w,'VEC4',5126)]};indices=g.acc(idx,'SCALAR',5123,34963)
    def png(a):
        f=io.BytesIO();Image.fromarray(a).save(f,format='PNG');return g.view(f.getvalue())
    y,x=np.indices((64,64));checker=(x//8+y//8)%2;rgb=np.where(checker[:,:,None],np.array([35,168,150]),np.array([247,180,64])).astype(np.uint8)
    mr=np.zeros((64,64,3),np.uint8);mr[:,:,0]=255;mr[:,:,1]=115;mr[:,:,2]=25
    images=[{'bufferView':png(a),'mimeType':'image/png'} for a in [rgb,mr]]
    inv=np.stack([np.eye(4),np.eye(4)]);inv[1,1,3]=-1;ib=g.acc(inv.transpose(0,2,1).reshape(2,16),'MAT4',5126)
    ts=g.acc(np.array([0.,.5,1.]),'SCALAR',5126,bounds=True);angle=np.deg2rad(55);quat=np.array([[0,0,0,1],[0,0,math.sin(angle/2),math.cos(angle/2)],[0,0,0,1]])
    rot=g.acc(quat,'VEC4',5126)
    g.d.update({'scene':0,'scenes':[{'nodes':[0,1]}],'nodes':[{'name':'Sleeve','mesh':0,'skin':0},{'name':'root_joint','children':[2]},{'name':'bend_joint','translation':[0,1,0]}],'meshes':[{'primitives':[{'attributes':attrs,'indices':indices,'material':0}]}],'skins':[{'joints':[1,2],'skeleton':1,'inverseBindMatrices':ib}],'animations':[{'name':'BendLoop','samplers':[{'input':ts,'output':rot,'interpolation':'LINEAR'}],'channels':[{'sampler':0,'target':{'node':2,'path':'rotation'}}]}],'images':images,'textures':[{'source':0},{'source':1}],'materials':[{'name':'Checker textile','pbrMetallicRoughness':{'baseColorTexture':{'index':0},'metallicRoughnessTexture':{'index':1},'metallicFactor':1,'roughnessFactor':1}}]});g.write(p)

def audit(p):
    d,b,a=read(p);prim=d['meshes'][0]['primitives'][0];at=prim['attributes'];v,n,uv,j,w=[a(at[x]) for x in ['POSITION','NORMAL','TEXCOORD_0','JOINTS_0','WEIGHTS_0']];f=a(prim['indices']).ravel().reshape(-1,3);skin=d['skins'][0];inv=a(skin['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1);assert all(np.isfinite(x).all() for x in [v,n,uv,w,inv]);assert f.max()<len(v) and j.max()<len(skin['joints']);assert np.allclose(w.sum(1),1,atol=1e-6) and (w>=0).all();assert np.allclose(np.linalg.norm(n,axis=1),1,atol=1e-6);assert (uv>=0).all() and (uv<=1).all()
    bind=np.stack([np.eye(4),np.eye(4)]);bind[1,1,3]=1;assert np.allclose(bind@inv,np.eye(4),atol=1e-6)
    an=d['animations'][0]['samplers'][0];times=a(an['input']).ravel();q=a(an['output']);assert np.all(np.diff(times)>0) and np.allclose(np.linalg.norm(q,axis=1),1,atol=1e-6) and np.allclose(q[0],q[-1]);assert len(q)==len(times)
    def pose(q):
        z,s=q[2],q[3];r=np.array([[1-2*z*z,-2*z*s,0,0],[2*z*s,1-2*z*z,0,1],[0,0,1,0],[0,0,0,1]]);m=np.stack([np.eye(4),r])@inv;vh=np.c_[v,np.ones(len(v))];return sum(w[:,i,None]*np.einsum('nij,nj->ni',m[j[:,i]],vh)[:,:3] for i in range(4))
    assert np.allclose(pose(q[0]),v,atol=1e-6);bent=pose(q[1]);assert np.isfinite(bent).all() and np.max(np.linalg.norm(bent-v,axis=1))>.5
    edges=np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]);old=np.linalg.norm(v[edges[:,0]]-v[edges[:,1]],axis=1);new=np.linalg.norm(bent[edges[:,0]]-bent[edges[:,1]],axis=1);ratio=new[old>1e-7]/old[old>1e-7];print("strain",ratio.min(),ratio.max());assert ratio.min()>.5 and ratio.max()<1.5
    pix=[]
    for i in d['images']:
        bv=d['bufferViews'][i['bufferView']];im=Image.open(io.BytesIO(b[bv['byteOffset']:bv['byteOffset']+bv['byteLength']]));im.load();pix.append(list(im.size))
    assert pix==[[64,64],[64,64]]
    # A sphere against a finite capsule: useful proxy screen, not triangle intersection.
    def clearance(point,start,end,radius,other_radius):
        delta=np.array(end)-start;t=np.clip(np.dot(np.array(point)-start,delta)/np.dot(delta,delta),0,1);return float(np.linalg.norm(np.array(point)-(start+t*delta))-radius-other_radius)
    safe=clearance([.6,1,0],np.array([0,0,0]),np.array([0,2,0]),.18,.08);bad=clearance([.1,1,0],np.array([0,0,0]),np.array([0,2,0]),.18,.08);assert safe>0 and bad<0
    return {'vertices':len(v),'triangles':len(f),'joints':len(skin['joints']),'animation_keys':len(q),'texture_dimensions':pix,'weight_sum_max_error':float(np.max(abs(w.sum(1)-1))),'bend_edge_ratio_min':float(ratio.min()),'bend_edge_ratio_max':float(ratio.max()),'clearance_safe_m':safe,'clearance_overlap_m':bad,'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'bytes':p.stat().st_size,'limits':'two-joint fixture, analytic LBS replay only; sampled poses and capsule proxy, no garment or mesh self-intersection proof; no engine/GPU/Blender test'}

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--out',type=Path,required=True);o=p.parse_args().out;o.mkdir(parents=True,exist_ok=True);g=o/'sleeve-rig.glb';build(g);rep=audit(g);(o/'rig-report.json').write_text(json.dumps(rep,indent=2));print(json.dumps(rep,indent=2))
