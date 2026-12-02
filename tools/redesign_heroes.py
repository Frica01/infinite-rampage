"""Build original costume variants over the shipped CC0 rigs; never modify source GLBs.
One extra skinned mesh primitive per hero, with rigid joint weights for costume details.
Run from project root with numpy, trimesh, pillow and scipy installed.
"""
import json, struct, io
from pathlib import Path
import numpy as np
import trimesh
from PIL import Image, ImageDraw
from scipy.spatial.transform import Rotation
ROOT=Path(__file__).resolve().parents[1]
ART=ROOT/'assets/art'

def load(path):
    b=path.read_bytes();n=struct.unpack_from('<I',b,12)[0]
    return json.loads(b[20:20+n]),bytearray(b[28+n:])

def read(j,b,i):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];dt={5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1'}[a['componentType']];n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]
    return np.ndarray((a['count'],n),dtype=dt,buffer=b,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',np.dtype(dt).itemsize*n),np.dtype(dt).itemsize)).copy()

def add(j,b,arr,typ,component=5126):
    arr=np.ascontiguousarray(arr,dtype={5126:'<f4',5123:'<u2',5125:'<u4'}[component]);b.extend(b'\0'*(-len(b)%4));off=len(b);b.extend(arr.tobytes());v=len(j['bufferViews']);j['bufferViews'].append({'buffer':0,'byteOffset':off,'byteLength':arr.nbytes});a={'bufferView':v,'componentType':component,'count':len(arr),'type':typ}
    if typ=='VEC3':a.update(min=arr.min(0).tolist(),max=arr.max(0).tolist())
    j['accessors'].append(a);return len(j['accessors'])-1

def rgb(h):return np.array([int(h[i:i+2],16)/255 for i in (0,2,4)])
def linear(c):return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
def save(j,b,path):
    b.extend(b'\0'*(-len(b)%4));j['buffers'][0]['byteLength']=len(b);js=json.dumps(j,separators=(',',':')).encode();js+=b' '*(-len(js)%4);path.write_bytes(struct.pack('<4sII',b'glTF',2,28+len(js)+len(b))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(b),b'BIN\0')+b)

# Sam: street tech; Matt: tailored suit; Lis: celestial robes; Shaun: exosuit.
for role,source in enumerate(['Sam','Matt','Lis','Shaun']):
    j,b=load(ART/f'Characters_{source}_SingleWeapon.glb');p=j['meshes'][0]['primitives'][0];a=p['attributes'];v=read(j,b,a['POSITION']);uv=read(j,b,a['TEXCOORD_0']);weights=read(j,b,a['WEIGHTS_0']);joints=read(j,b,a['JOINTS_0']);joint=joints[np.arange(len(v)),weights.argmax(1)];x,y,z=v.T
    im=j['images'][0];bv=j['bufferViews'][im['bufferView']];tex=np.array(Image.open(io.BytesIO(b[bv['byteOffset']:bv['byteOffset']+bv['byteLength']])).convert('RGB'))/255;tx=np.clip((uv[:,0]*(tex.shape[1]-1)).astype(int),0,tex.shape[1]-1);ty=np.clip((uv[:,1]*(tex.shape[0]-1)).astype(int),0,tex.shape[0]-1);colors=tex[ty,tx].copy()
    def paint(mask,c):colors[mask]=rgb(c)
    head=joint==7;body=~head;torso=body&(y>.66)&(abs(x)<.29);arms=body&(abs(x)>=.29)&(abs(x)<.82);legs=y<.67
    if role==0:
        paint(torso,'243f49');paint(arms,'325665');paint(legs,'263342');paint(head&(y>1.32),'243f49');paint(torso&(abs(x)<.055)&(z>-.05),'64d2bc')
    elif role==1:
        paint(body&(abs(x)<.84),'222b38');paint(torso&(abs(x)<.105)&(z>-.08),'e9e8e0');paint(legs,'222b38')
    elif role==2:
        paint(body&(abs(x)<.85),'e0e8ef');paint(legs,'526e96');paint(head&(y>1.37),'263f60');v[head&(y>1.48),1]=1.48+(v[head&(y>1.48),1]-1.48)*.45;a['POSITION']=add(j,b,v,'VEC3');paint(torso&(abs(x)<.09),'527da0')
    else:
        paint(body,'344e67');paint(head,'476981')
    # Vertex colors are linear in glTF. Preserve the original UVs/skin/animations; no original texture is mutated.
    a['COLOR_0']=add(j,b,linear(colors),'VEC3');mat=len(j['materials']);j['materials'].append({'name':'RoleCostume','pbrMetallicRoughness':{'baseColorFactor':[1,1,1,1],'roughnessFactor':.83,'metallicFactor':.04}});p['material']=mat
    vs=[];ns=[];cs=[];js=[];ws=[];fs=[];off=0
    def part(mesh,center,size,c,bone,angle=0):
        global off
        mesh.apply_scale(size)
        if angle:mesh.apply_transform(trimesh.transformations.rotation_matrix(angle,[0,0,1]))
        mesh.apply_translation(center);vv=np.asarray(mesh.vertices);nn=np.asarray(mesh.vertex_normals);ff=np.asarray(mesh.faces);vs.append(vv);ns.append(nn);cs.append(np.tile(linear(rgb(c)),(len(vv),1)));js.append(np.tile([bone,0,0,0],(len(vv),1)));ws.append(np.tile([1,0,0,0],(len(vv),1)));fs.append(ff+off);off+=len(vv)
    def box(center,size,c,bone,angle=0):part(trimesh.creation.box(),center,size,c,bone,angle)
    def orb(center,size,c,bone):part(trimesh.creation.icosphere(subdivisions=1,radius=.5),center,size,c,bone)
    if role==0:
        # Ear cups and keyboard-shaped back panel (visible in the battle camera).
        for side in [-1,1]:orb((side*.22,1.34,-.13),(.11,.16,.14),'18313e',7);box((side*.25,1.34,-.13),(.028,.075,.09),'6ce3cb',7)
        box((0,.91,-.31),(.38,.24,.08),'152c38',5);box((0,.94,-.356),(.33,.16,.022),'4e7580',5)
        for row in range(2):
            for col in range(5):box((-.12+col*.06,.91+row*.06,-.372),(.038,.038,.014),'8be6d0',5)
    elif role==1:
        # Lapels, crimson tie, rear jacket seam and dark sunglasses.
        for side in [-1,1]:box((side*.085,.98,.045),(.065,.23,.025),'465465',5,side*.40);box((side*.091,1.23,.135),(.17,.070,.035),'152333',7)
        box((0,1.23,.153),(.055,.018,.027),'152333',7);box((0,.94,.065),(.048,.20,.03),'a84e56',5);box((0,.92,-.265),(.021,.33,.023),'465465',5)
    elif role==2:
        # Short split robe follows individual thighs, broad sleeves follow forearms.
        for side,bone,arm in [(1,36,10),(-1,38,24)]:
            box((side*.12,.48,.057),(.21,.27,.045),'e0e8ef',bone,side*.06);box((side*.12,.48,-.30),(.21,.27,.045),'e0e8ef',bone,side*.06);box((side*.12,.355,-.33),(.19,.033,.022),'719db7',bone);orb((side*.65,.97,-.09),(.34,.25,.27),'e0e8ef',arm)
        box((0,.72,-.08),(.43,.085,.36),'527da0',4);box((0,.91,-.28),(.32,.33,.035),'94c8d5',5);box((0,.93,-.31),(.12,.12,.025),'426d99',5,.7854);orb((0,1.55,-.12),(.16,.10,.14),'e6d4a1',7)
    else:
        orb((0,1.31,-.075),(.58,.49,.65),'426780',7);box((0,1.28,.23),(.40,.15,.09),'182e43',7);box((0,1.29,.285),(.32,.047,.025),'9defff',7)
        box((0,.95,-.45),(.49,.37,.26),'294961',5);orb((0,.96,.075),(.48,.36,.23),'6a99b8',5);box((0,.97,.195),(.13,.13,.03),'9defff',5,.7854)
        for side,bone,arm,leg in [(1,9,10,37),(-1,23,24,39)]:
            orb((side*.34,1.07,-.10),(.35,.32,.35),'779eb7',bone);box((side*.68,.97,-.10),(.26,.24,.29),'527d9d',arm);orb((side*.13,.18,-.005),(.23,.26,.19),'527d9d',leg);box((side*.17,.98,-.59),(.10,.23,.034),'9defff',5)
    assert off<65536
    attrs={'POSITION':add(j,b,np.concatenate(vs),'VEC3'),'NORMAL':add(j,b,np.concatenate(ns),'VEC3'),'COLOR_0':add(j,b,np.concatenate(cs),'VEC3'),'JOINTS_0':add(j,b,np.concatenate(js),'VEC4',5123),'WEIGHTS_0':add(j,b,np.concatenate(ws),'VEC4')}
    j['meshes'][0]['primitives'].append({'attributes':attrs,'indices':add(j,b,np.concatenate(fs).reshape(-1),'SCALAR',5123),'material':mat})
    # Original attached props are not needed for hero variants. Keep bone indices and animations unchanged.
    prop_ids={i for i,n in enumerate(j['nodes']) if 'mesh' in n and 'skin' not in n}
    for n in j['nodes']:
        if 'children' in n:n['children']=[i for i in n['children'] if i not in prop_ids]
    save(j,b,ART/f'HeroRole{role}.glb')
    # Actual asset geometry, posed using the first Idle keyframe, for offline fallback portrait.
    nodes=j['nodes'];anim=next(a for a in j['animations'] if a['name']=='Idle');pose=[dict(n) for n in nodes]
    for ch in anim['channels']:
        target=ch['target'];sam=anim['samplers'][ch['sampler']];pose[target['node']][target['path']]=read(j,b,sam['output'])[0].tolist()
    matrices={}
    def walk(i,parent):
        n=pose[i];m=np.eye(4);m[:3,:3]=Rotation.from_quat(n.get('rotation',[0,0,0,1])).as_matrix()@np.diag(n.get('scale',[1,1,1]));m[:3,3]=n.get('translation',[0,0,0]);matrices[i]=parent@m
        for ch in n.get('children',[]):walk(ch,matrices[i])
    for i in j['scenes'][0]['nodes']:walk(i,np.eye(4))
    bind=read(j,b,j['skins'][0]['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1);trans=np.array([matrices[i] for i in j['skins'][0]['joints']])@bind
    polys=[];allv=[]
    for prim in j['meshes'][0]['primitives']:
        at=prim['attributes'];vv=read(j,b,at['POSITION']);jj=read(j,b,at['JOINTS_0']);ww=read(j,b,at['WEIGHTS_0']);ff=read(j,b,prim['indices']).reshape(-1,3);cc=read(j,b,at['COLOR_0']);hom=np.column_stack((vv,np.ones(len(vv))));pv=np.einsum('nvij,nj->nvi',trans[jj],hom);pv=(pv*ww[:,:,None]).sum(1)[:,:3];allv.append(pv);polys.append((pv,ff,cc))
    allv=np.concatenate(allv);angle=.30;rot=Rotation.from_euler('y',angle).as_matrix();bounds=allv@rot.T;scale=min(320/(np.ptp(bounds[:,0])+.12),400/(np.ptp(bounds[:,1])+.10));center=(bounds.min(0)+bounds.max(0))/2;draws=[]
    for pv,ff,cc in polys:
        pv=pv@rot.T;pv[:,1]+=pv[:,2]*.12;xy=np.column_stack((240+(pv[:,0]-center[0])*scale,240-(pv[:,1]-center[1])*scale));tri=pv[ff];nn=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]);nn/=np.maximum(np.linalg.norm(nn,axis=1,keepdims=True),1e-9);light=.64+.36*np.maximum(0,nn@np.array([-.4,.7,.59]));col=cc[ff].mean(1)*light[:,None];col=np.clip(np.where(col<.00313,12.92*col,1.055*col**(1/2.4)-.055)*255,0,255).astype(int)
        draws.extend(zip(tri[:,:,2].mean(1),xy[ff],col))
    out=Image.new('RGBA',(480,480));d=ImageDraw.Draw(out);d.ellipse((125,432,355,458),fill=(8,20,30,90))
    for depth,tri,c in sorted(draws,key=lambda t:t[0]):d.polygon([tuple(t) for t in tri],fill=tuple(c)+(255,))
    out.resize((320,320),Image.Resampling.LANCZOS).save(ROOT/f'assets/portraits/hero{role}.png')
    print(f'HeroRole{role}: {off} accessory vertices, {len(j["animations"])} original animations')
