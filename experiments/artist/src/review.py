"""Depth-tested offline rasterization of exported GLB, not Three.js or GPU."""
import json,sys,hashlib
from pathlib import Path
import numpy as np,trimesh as tr
from PIL import Image, ImageDraw
from numba import njit
P=Path(sys.argv[1]);scene=tr.load(P/'ART-H01-gray.glb',force='scene',process=False)
@njit(cache=True)
def raster(pts,faces,colors,out,zbuf,mask):
    H,W=out.shape[:2]
    for f in faces:
        i,j,k=f;ax,ay,az=pts[i];bx,by,bz=pts[j];cx,cy,cz=pts[k];det=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax)
        if abs(det)<1e-10:continue
        for y in range(max(0,int(np.floor(min(ay,by,cy)))),min(H,int(np.ceil(max(ay,by,cy)))+1)):
            for x in range(max(0,int(np.floor(min(ax,bx,cx)))),min(W,int(np.ceil(max(ax,bx,cx)))+1)):
                b=((x+.5-ax)*(cy-ay)-(y+.5-ay)*(cx-ax))/det;c=((bx-ax)*(y+.5-ay)-(by-ay)*(x+.5-ax))/det;a=1-b-c
                if min(a,b,c)<-1e-7:continue
                z=1/(a/az+b/bz+c/cz)
                if z<zbuf[y,x]:
                    zbuf[y,x]=z;mask[y,x]=1
                    for h in range(3):out[y,x,h]=min(255,max(0,int((a*colors[i,h]/az+b*colors[j,h]/bz+c*colors[k,h]/cz)*z)))
def normalize(a):return a/np.linalg.norm(a)
def render(name,eye,target,W,H,height=3.6,perspective=False,offset=(0,0,0)):
    eye=np.array(eye);target=np.array(target);f=normalize(target-eye);r=normalize(np.cross(f,[0,1,0]));u=np.cross(r,f);out=np.zeros((H,W,3),np.uint8);out[:]=[49,56,63];zbuf=np.full((H,W),np.inf);mask=np.zeros((H,W),np.uint8)
    for k,m in scene.geometry.items():
        v=m.vertices+np.array(offset);d=v-eye;x=d@r;y=d@u;z=d@f
        if perspective:s=H/2/np.tan(np.deg2rad(48/2))/z
        else:s=np.full(len(z),H/height);z=np.full(len(z),1.)+(d@f)*.01
        pts=np.column_stack([W/2+x*s,H/2-y*s,z]);n=m.vertex_normals
        # Neutral clay studio, constant world lights, no postprocess.
        light=normalize(np.array([-4,6,5]));fill=normalize(np.array([4,2,-4]));vlight=np.maximum(n@light,0);vfill=np.maximum(n@fill,0);intensity=.28+.63*vlight+.19*vfill;rgb=np.clip(intensity[:,None]*np.array([206,211,215]),0,255)
        raster(pts,m.faces,rgb,out,zbuf,mask)
    im=Image.fromarray(out);im.save(P/(name+'.png'));yy,xx=np.where(mask);return {'file':name+'.png','bounds_px':[int(xx.min()),int(yy.min()),int(xx.max()),int(yy.max())],'height_px':int(yy.max()-yy.min()+1),'sha256':hashlib.sha256((P/(name+'.png')).read_bytes()).hexdigest()}
report=[]
for name,eye in [('front',[0,1.325,-6]),('back',[0,1.325,6]),('side',[6,1.325,0]),('three-quarter',[4,2.1,5])]:report.append(render(name,eye,[0,1.325,0],512,768))
for name,W,H,eye in [('mobile-landscape',844,390,[0,8.3,13.5]),('mobile-portrait',390,844,[0,11.188205128205,22.309025641026])]:report.append(render(name,eye,[0,1.05,-7.5],W,H,perspective=True,offset=(-1.075,0,3)))
# Dedicated static grip view; same model, camera not part of fixed comparison.
report.append(render('grip',[1.75,1.42,-1.7],[.655,1.235,-.23],512,512,height=.52))
(P/'render-report.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
ims=[Image.open(P/(k+'.png')) for k in ['front','back','side','three-quarter']];sheet=Image.new('RGB',(1024,800),(27,35,40));d=ImageDraw.Draw(sheet)
for i,im in enumerate(ims):sheet.paste(im.resize((256,384)),(i*256,26));d.text((i*256+10,8),['FRONT','BACK','SIDE','3/4'][i],fill='white')
for im,x,y in [(Image.open(P/'mobile-landscape.png'),0,440),(Image.open(P/'grip.png'),768,440)]:im.thumbnail((768 if x==0 else 256,330));sheet.paste(im,(x,y))
d.text((10,420),'844x390 FIXED CAMERA / HERO ONLY',fill='white');d.text((778,420),'GRIP DETAIL',fill='white');sheet.save(P/'gray-review.jpg',quality=94)
