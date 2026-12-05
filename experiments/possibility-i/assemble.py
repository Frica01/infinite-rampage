from pathlib import Path
p=Path(__file__).parent
(p/'possibility-i.html').write_text((p/'template.html').read_text().replace('__DATA__',(p/'geometry.json').read_text()).replace('__LOW__',(p/'geometry-low.json').read_text()))
