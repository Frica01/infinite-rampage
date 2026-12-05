"""Re-run II's exact SAT implementation against both new LODs, without changing thresholds."""
from pathlib import Path
import sys,json
P=Path(__file__).parent;Q=P/'parent';sys.path.insert(0,str(Q))
for lod in ['low','high']:
 s=(Q/'inspect_clipping.py').read_text().replace("P=Path(__file__).parent",f"P=Path({str(P)!r})").replace("'taoist-rig-low.glb'",repr(f'taoist-rig-{lod}.glb')).replace("'clipping-report.json'",repr(f'clipping-{lod}.json')).replace('low LOD only, exact',lod+' LOD only, exact')
 exec(compile(s,'original-II-SAT','exec'),{'__file__':str(Q/'inspect_clipping.py')})
 r=json.loads((P/f'clipping-{lod}.json').read_text());print(lod,r['pair_checks'],sum(x['positive_samples'] for x in r['summary'].values()),flush=True)
