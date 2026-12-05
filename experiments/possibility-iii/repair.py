"""Replace intersecting decorative closed loft bands with painted continuous surface."""
from pathlib import Path
import sys, json, shutil
import numpy as np, trimesh as tm
P=Path(__file__).parent; Q=P/'parent';sys.path.insert(0,str(Q))
import build_hero as H
ns={'__file__':str(Q/'inspect_clipping.py')};exec((Q/'inspect_clipping.py').read_text().split('# positive & negative')[0],ns);pairs=ns['pairs']
original=H.source;diagnosis=[]
plans={'body':(0,[1,2,5],[(.59,.65,'trim'),(1.04,1.20,'dark'),(1.39,1.69,'jade')]),'head':(11,[12],[(2.27,2.33,'gold')]),'armL':(0,[1],[(.97,1.10,'jade')]),'armR':(0,[1],[(.97,1.10,'jade')])}
palette={'trim':[252,227,165],'dark':[32,49,60],'jade':[24,79,85],'gold':[243,204,112]}
def paint(m,bands,n):
 v=m.vertices; rings=v[:-2].reshape(-1,n,3); ys=rings[:,0,1]; extra=[]
 for a,b,c in bands:
  for t in [a-.007,a+.007,b-.007,b+.007]:
   if ys[0]<t<ys[-1]:extra.append(t)
 yy=np.unique(np.r_[ys,extra]);vv=np.stack([np.interp(yy,ys,rings[:,j,k]) for j in range(n) for k in range(3)],axis=1).reshape(-1,n,3);f=[]
 for i in range(len(yy)-1):
  for j in range(n):
   a=i*n+j;b=i*n+(j+1)%n;f.extend([[a,a+n,b],[b,a+n,b+n]])
 lo=len(yy)*n;hi=lo+1
 for j in range(n):f.extend([[lo,j,(j+1)%n],[hi,(len(yy)-1)*n+(j+1)%n,(len(yy)-1)*n+j]])
 out=tm.Trimesh(np.vstack([vv.reshape(-1,3),v[-2:]]),f,process=False);out.fix_normals();base=m.visual.vertex_colors[0,:3].astype(float);co=np.tile(base,(len(out.vertices),1));y=out.vertices[:,1]
 for a,b,c in bands:
  w=np.clip((y-a+.007)/.014,0,1)*np.clip((b+.007-y)/.014,0,1);co=co*(1-w[:,None])+np.array(palette[c])*w[:,None]
 out.visual.vertex_colors=np.c_[np.rint(co).astype('uint8'),np.full(len(co),255,'uint8')];return out

def source(low):
 groups=original(low)
 for k,(base,overlays,bands) in plans.items():
  ms=groups[k]; m=ms[base]
  for i in overlays:
   diagnosis.append({'lod':'low' if low else 'high','group':k,'base':base,'overlay':i,'intersecting_triangle_pairs':pairs(m.triangles,ms[i].triangles)})
  ms[base]=paint(m,bands,12 if low else 32);groups[k]=[m for i,m in enumerate(ms) if i not in overlays]
 return groups
if __name__=='__main__':
 H.P=P;shutil.copyfile(Q/'baseline.py',P/'baseline.py');H.source=source;H.main();(P/'seam-diagnosis.json').write_text(json.dumps({'pairs_before':diagnosis,'after':'Decorative overlay mesh removed; color strip on one continuous exterior. Other contact pairs unaffected by design, require retest.'},indent=2));print(diagnosis)
