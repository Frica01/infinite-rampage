"""Original stylized mesh assets, baked vertex colors and smooth directional lighting."""
import math,json
from pathlib import Path
models={}
def make(name,parts):
    data=[]
    for center,size,color,tilt in parts:
        rgb=[int(color[i:i+2],16)/255 for i in (1,3,5)]
        def pt(i,j):
            a=math.pi*i/12;b=2*math.pi*j/18
            x,y,z=math.sin(a)*math.cos(b),math.cos(a),math.sin(a)*math.sin(b)
            xx,yy=x*size[0]/2,y*size[1]/2
            c,s=math.cos(tilt),math.sin(tilt)
            nx,ny=x/size[0],y/size[1];nz=z/size[2]
            nx,ny=nx*c-ny*s,nx*s+ny*c
            norm=math.sqrt(nx*nx+ny*ny+nz*nz)
            light=.48+.46*max(0,(nx*-.45+ny*.78+nz*-.43)/norm)+.12*max(0,nz/norm)
            return [center[0]+xx*c-yy*s,center[1]+xx*s+yy*c,center[2]+z*size[2]/2,*[min(1,k*light) for k in rgb]]
        for i in range(12):
            for j in range(18):
                for a,b in [(i,j),(i+1,j),(i+1,j+1),(i,j),(i+1,j+1),(i,j+1)]:data.extend(round(v,4) for v in pt(a,b))
    models[name]=data

def p(x,y,z,w,h,d,c,t=0):return ((x,y,z),(w,h,d),c,t)
def eyes(y,z,sep=.22):return [p(i*sep,y,z,.22,.28,.12,'#fff4cd') for i in [-1,1]]+[p(i*sep,y,z-.065,.10,.16,.05,'#25233b') for i in [-1,1]]
def boss(name,body,armor,glow,horn):
    parts=[p(0,1.18,0,1.55,1.6,1.15,body),p(0,1.93,-.04,1.18,1.02,1.04,body),p(0,1.35,-.58,.9,.75,.22,armor),p(0,1.37,-.72,.37,.37,.16,glow),p(0,1.68,-.52,.53,.23,.28,'#3c263f')]+eyes(2.02,-.54,.23)
    for i in [-1,1]:parts += [p(i*.78,1.48,0,.83,.72,.89,armor),p(i*.91,.94,-.05,.53,.96,.59,body,-i*.22),p(i*.99,.55,-.12,.62,.54,.65,armor),p(i*.39,.36,0,.69,.70,.88,armor),p(i*.42,2.52,0,.28,.88,.34,horn,-i*.39),p(i*.23,1.72,-.67,.13,.23,.13,horn)]
    for side in [-1,1]:
        parts += [p(side*.82,1.79,-.03,.40,.36,.44,horn),p(side*.99,.56,-.39,.29,.24,.15,glow),p(side*.38,.38,-.39,.34,.25,.20,glow),p(side*.34,1.34,-.70,.16,.35,.12,horn)]
    parts += [p(0,2.30,-.34,.32,.28,.20,armor),p(0,2.32,-.47,.16,.16,.10,glow)]
    make(name,parts)
boss('abyss','#b84754','#5c3558','#ffae57','#f9d7a0')
boss('frost','#527fae','#263c73','#7ff6ff','#c0f3ff')
boss('elite','#a27a4c','#465662','#ffdd78','#e4c29a')
make('guardian',[p(0,1.03,0,1.25,1.65,1.0,'#4777a1'),p(0,1.91,0,.9,.8,.82,'#7baed5'),*eyes(1.94,-.42),p(0,1.08,-.75,1.52,1.47,.24,'#28638d'),p(0,1.08,-.90,.77,.77,.12,'#72dfff'),p(0,1.08,-.99,.32,.32,.12,'#d2fcff'),*[p(i*.4,.27,0,.57,.52,.65,'#304865') for i in [-1,1]],*[p(i*.67,1.27,0,.51,.66,.56,'#94c8e0') for i in [-1,1]]])
make('priest',[p(0,.81,0,1.1,1.3,1.0,'#286e68'),p(0,1.65,0,.99,1.0,.9,'#76d9b1'),p(0,1.97,.04,1.04,.53,.95,'#286e68'),*eyes(1.66,-.43),p(0,.99,-.5,.38,.5,.15,'#f1d17e'),p(.71,1.12,0,.15,1.95,.15,'#916c46'),p(.71,2.13,0,.48,.48,.48,'#83ffd0'),p(-.56,1.04,0,.42,.69,.49,'#4fa88b')])
make('slime',[p(0,.48,0,1.45,.95,1.23,'#4ed2a0'),p(0,.79,.05,.85,.43,.8,'#89f0b1'),*eyes(.57,-.59),p(0,.33,-.6,.31,.14,.11,'#23745f')])
make('drone',[p(0,1.37,0,1.18,.65,.98,'#57769b'),p(0,1.39,-.46,.72,.35,.18,'#223557'),p(0,1.4,-.57,.36,.19,.09,'#ffb252'),*[p(i*.76,1.4,0,.68,.21,.64,'#9edbea') for i in [-1,1]],*[p(i*.76,1.19,0,.25,.38,.25,'#79e7ff') for i in [-1,1]]])
# Separate editable model data, no network dependency.
Path('assets/models.js').write_text('const BATTLE_MODELS = '+json.dumps(models,separators=(',',':'))+';\n')
# Hero faces +Z (away from the camera). Enemies face -Z.
for i,(coat,hair,trim) in enumerate([('#329f99','#503733','#f9d16e'),('#34445f','#342a32','#f7c35e'),('#7960b9','#e2def2','#8ff7f0'),('#4079b3','#24364b','#75f6ff')]):
    parts=[p(0,1.07,0,.91,.91,.66,coat),p(0,.72,0,.75,.22,.66,'#28354b'),p(0,1.43,0,.39,.29,.38,'#f0b88f'),p(0,1.83,0,1.04,.96,.94,'#f0b88f'),p(0,2.04,-.04,1.11,.62,1.02,hair),p(0,1.86,-.26,1.02,.63,.55,hair),p(0,1.08,-.34,.68,.69,.35,'#29384e'),p(0,1.13,-.53,.39,.25,.06,trim),p(0,.87,-.52,.48,.10,.07,trim)]
    for side in [-1,1]:
        parts += [p(side*.51,1.19,0,.37,.48,.41,coat,-side*.15),p(side*.52,.98,.18,.31,.48,.33,coat,side*.25),p(side*.52,.88,.35,.31,.29,.32,'#f0b88f'),p(side*.50,1.79,.02,.17,.25,.23,'#f0b88f'),p(side*.19,1.83,.43,.20,.24,.10,'#fff6e6'),p(side*.19,1.83,.49,.09,.13,.05,'#273349'),p(side*.34,1.28,-.30,.12,.58,.12,trim,side*.1)]
    if i==2: parts += [p(0,1.95,-.52,.32,.74,.33,hair,.2),p(0,2.24,0,.32,.32,.32,trim)]
    elif i==3: parts += [p(0,1.86,.42,.82,.30,.20,'#243e62'),p(0,1.86,.54,.65,.12,.07,trim),p(0,2.21,0,.25,.13,.75,trim)]
    else: parts += [p(-.25,2.20,.08,.54,.29,.68,hair,-.27),p(.19,2.20,.08,.46,.25,.63,hair,.26)]
    # Layered backpack, shoulder pads, collar, utility straps and buckles.
    parts += [p(0,1.13,-.48,.53,.53,.26,coat),p(0,1.31,-.60,.48,.12,.09,trim),p(0,.94,-.63,.36,.16,.08,'#33445d'),p(0,1.47,-.10,.59,.15,.47,trim)]
    for side in [-1,1]:
        parts += [p(side*.49,1.33,-.03,.42,.23,.45,trim),p(side*.39,.76,-.10,.22,.28,.30,'#38475c'),p(side*.23,1.10,-.63,.09,.34,.07,trim)]
    make('hero'+str(i),parts)
make('boot',[p(0,.36,0,.32,.62,.35,'#34435e'),p(0,.13,.10,.42,.26,.57,'#263447'),p(0,.055,.10,.45,.10,.61,'#7793a5')])
# Local +Z muzzle direction; separate weapon silhouettes.
for i in range(9):
    color=['#4b5970','#ae713e','#9671cb','#47566d','#6b7380','#657e91','#4b9fc7','#7868bc','#468f89'][i]
    glow=['#ffbd69','#ffdf8d','#e0a5ff','#ffb86a','#ffd18c','#ff925c','#9befff','#c4aaff','#8dffdb'][i]
    if i==1:
        parts=[p(0,0,0,.17,.18,.94,color),p(0,0,.36,1.12,.12,.19,color),p(0,0,.57,.08,.10,.56,glow),p(0,0,.86,.16,.12,.19,glow)]
    elif i in (2,6,7):
        parts=[p(0,0,0,.15,.15,1.18,color),p(0,0,.61,.38,.38,.38,glow),p(0,0,.43,.47,.47,.19,color)]
    else:
        parts=[p(0,0,0,.35,.35,.65,color),p(0,-.18,-.13,.21,.36,.24,'#263447'),p(0,0,.36,.24,.24,.72 if i>=4 else .43,'#35465c'),p(0,0,.69 if i>=4 else .56,.28,.28,.13,glow)]
        if i==5: parts += [p(x,y,.40,.13,.13,.95,color) for x,y in [(-.14,0),(.14,0),(0,.14),(0,-.14)]]
        if i==8: parts += [p(0,0,.28,.54,.49,.87,color),p(0,.24,.28,.27,.10,.55,glow)]
    make('weapon'+str(i),parts)
# Distinct creature silhouettes.
make('wolf',[p(0,.98,0,.94,1.03,.75,'#81605b'),p(0,1.75,-.08,1.05,.90,.93,'#a17c68'),p(0,1.55,-.55,.66,.36,.53,'#e2ba91'),p(0,1.60,-.83,.27,.19,.17,'#302b38'),*eyes(1.85,-.51),*[p(i*.37,2.24,0,.30,.69,.28,'#81605b',-i*.24) for i in [-1,1]],*[p(i*.49,.83,-.09,.44,.86,.40,'#a17c68',i*.18) for i in [-1,1]],*[p(i*.24,.26,0,.43,.51,.55,'#664b47') for i in [-1,1]]])
make('alien',[p(0,.9,0,.77,1.10,.69,'#8256a9'),p(0,1.79,0,1.25,.94,.89,'#bd81e0'),p(0,1.77,-.43,.68,.44,.15,'#e3f9c4'),p(0,1.77,-.52,.27,.35,.12,'#32254b'),p(0,2.39,0,.14,.49,.14,'#8256a9'),p(0,2.66,0,.28,.28,.28,'#e3f9c4'),*[p(i*.48,.7,-.02,.35,1.05,.4,'#9d6bc6',i*.35) for i in [-1,1]],*[p(i*.24,.23,0,.38,.45,.57,'#654987') for i in [-1,1]]])
make('bomb',[p(0,.77,0,1.21,1.34,1.18,'#d57a3e'),p(0,.79,-.56,.82,.52,.18,'#3c3449'),*eyes(.88,-.65),p(0,1.48,0,.20,.31,.21,'#3c3449'),p(.12,1.68,0,.26,.26,.26,'#ffdf77'),*[p(i*.36,.17,0,.43,.30,.55,'#633c43') for i in [-1,1]]])
boss('golem','#718ca0','#435b70','#a4e5ed','#b7cedb')
make('zombie',[p(0,1.0,0,.82,.95,.62,'#6d7893'),p(0,1.72,0,.99,.90,.86,'#9ab879'),*eyes(1.76,-.42),p(0,1.48,-.44,.39,.14,.09,'#475b41'),p(0,2.04,0,.96,.23,.85,'#50634d'),*[p(i*.5,1.05,-.28,.35,.42,.93,'#9ab879') for i in [-1,1]],*[p(i*.23,.33,0,.36,.66,.43,'#4b5268') for i in [-1,1]]])
make('skeleton',[p(0,1.0,0,.91,1.12,.73,'#594575'),p(0,1.75,0,.91,.86,.80,'#e1d8bb'),p(0,1.75,-.39,.66,.25,.14,'#413752'),p(0,1.45,-.35,.45,.24,.33,'#e1d8bb'),p(0,2.15,0,1.05,.40,.9,'#594575'),p(.62,1.19,0,.14,1.98,.14,'#825a49'),p(.62,2.23,0,.41,.41,.41,'#bfa4ff'),p(-.55,1.0,0,.36,.73,.35,'#e1d8bb')])
# Additional independent scenery meshes.
make('tree',[p(0,.65,0,.22,1.3,.22,'#805f49'),p(0,1.62,0,1.13,1.3,1.08,'#4c986d'),p(-.35,1.35,.12,.78,.83,.78,'#65b480'),p(.33,1.50,-.08,.74,.90,.73,'#75bc80'),p(0,2.08,.05,.63,.62,.65,'#8dcf8d')])
make('crystal',[p(0,.44,0,.85,.88,.72,'#475b83'),p(0,1.12,0,.51,1.75,.48,'#6ecbe0',.12),p(-.35,.74,0,.33,1.13,.35,'#b395ef',.35),p(.36,.72,.12,.39,1.1,.40,'#71ebd2',-.35)])
Path('assets/models.js').write_text('const BATTLE_MODELS = '+json.dumps(models,separators=(',',':'))+';\n')
# Alpha 11: less exaggerated hero proportions and separate animated monster legs.
# Each ellipsoid is emitted as 12*18*6 vertices, with six floats per vertex.
PART=12*18*6*6
for i in range(4):
    raw=models['hero'+str(i)]
    for j in range(0,len(raw),6):
        x,y,z=raw[j:j+3]
        # Continuous head reduction and longer torso; retain front/back orientation.
        head=max(0,min(1,(y-1.44)/.24))
        raw[j]=round(x*(1-.22*head),4)
        raw[j+1]=round(y+.12-.20*head*(y-1.44),4)
        raw[j+2]=round(z*(1-.19*head),4)
for name in ('zombie','wolf'):
    raw=models[name]
    models[name+'Torso']=raw[:-2*PART]
    for i,side in enumerate((-1,1)):
        leg=raw[len(raw)-(2-i)*PART:len(raw)-(1-i)*PART]
        cx=side*(.23 if name=='zombie' else .24)
        for j in range(0,len(leg),6):leg[j]=round(leg[j]-cx,4)
        models[name+'Leg'+str(i)]=leg

# Standard editable/importable GLB exports (vertex colors, no rig).
if '--glb' in __import__('sys').argv:
    import numpy as np, trimesh
    out=Path('assets/glb');out.mkdir(exist_ok=True)
    for name,raw in models.items():
        a=np.asarray(raw,dtype=np.float32).reshape(-1,6)
        mesh=trimesh.Trimesh(vertices=a[:,:3],faces=np.arange(len(a)).reshape(-1,3),vertex_colors=np.column_stack((a[:,3:]*255,np.full(len(a),255))).astype(np.uint8),process=False)
        mesh.export(out/(name+'.glb'))
