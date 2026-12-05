from pathlib import Path
import json
p=Path(__file__).parent
src=(p/'template.html').read_text()
hi=json.loads((p/'geometry.json').read_text());lo=json.loads((p/'geometry-low.json').read_text());hi.update(json.loads((p/'new-high.json').read_text()));lo.update(json.loads((p/'new-low.json').read_text()));src=src.replace('__DATA__',json.dumps(hi,separators=(',',':'))).replace('__LOW__',json.dumps(lo,separators=(',',':'))).replace('/*COMBAT_SOURCE*/',(p/'combat.js').read_text());(p/'possibility-ii.html').write_text(src)
