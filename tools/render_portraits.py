"""Offline orthographic portrait of the shipped GLB meshes (software rasterization)."""
from pathlib import Path
import numpy as np, trimesh
from PIL import Image,ImageDraw
out=Path('assets/portraits');out.mkdir(exist_ok=True)
for i in range(4):
    body=trimesh.load(f'assets/glb/hero{i}.glb',force='mesh',process=False)
    boot=trimesh.load('assets/glb/boot.glb',force='mesh',process=False)
    parts=[body]
    for side in (-1,1):
        b=boot.copy();b.apply_translation([side*.22,0,0]);parts.append(b)
    m=trimesh.util.concatenate(parts);v=np.array(m.vertices);f=np.array(m.faces);c=np.array(m.visual.vertex_colors)[:,:3]
    a=.43;ca,sa=np.cos(a),np.sin(a);x=v[:,0]*ca+v[:,2]*sa;z=-v[:,0]*sa+v[:,2]*ca;y=v[:,1]+z*.13
    xy=np.column_stack((320+x*175,490-y*175));depth=z[f].mean(axis=1);colors=np.clip(c[f].mean(axis=1)*1.12+12,0,255).astype(int)
    im=Image.new('RGBA',(640,520));d=ImageDraw.Draw(im);d.ellipse((194,463,446,506),fill=(7,20,34,90))
    for j in np.argsort(depth):d.polygon([tuple(t) for t in xy[f[j]]],fill=tuple(colors[j])+(255,))
    im.resize((320,260),Image.Resampling.LANCZOS).save(out/f'hero{i}.png')
