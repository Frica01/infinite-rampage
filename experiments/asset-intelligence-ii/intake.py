import hashlib,json,pathlib,urllib.request
out=pathlib.Path("asset-intake");out.mkdir(exist_ok=True)
ref="e124e8d8d7330a5372bc2b4d00d39a4a9d7997ea"
items=[["Avocado","dd79cb8043a835f8589bf9f8e55c9a2c672360b5"],["Lantern","0c97893aee066b6fa36f7725443b7536c3510d09"],["WaterBottle","27894ec0ce010ba689e04e4801520ebb5ccc849f"],["Fox","1ef5c0d05658caea339680fe581aa2c8302b3365"],["ToyCar","6b3eaab83218894ab27bcf48fcc9a0f7a04be45e"]]
base=f"https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/{ref}/Models/"
report=[]
def fetch(url,cap=20_000_000):
 with urllib.request.urlopen(url,timeout=45) as f: b=f.read(cap+1)
 if len(b)>cap: raise ValueError("size cap")
 return b
for i,(name,blob) in enumerate(items):
 p=f"{name}/glTF-Binary/{name}.glb";b=fetch(base+p);actual=hashlib.sha1(b"blob "+str(len(b)).encode()+b"\0"+b).hexdigest();assert actual==blob,(name,actual)
 fn=f"blind-{i+1:02}.glb";(out/fn).write_bytes(b);lic=fetch(base+f"{name}/README.md");(out/f"license-{i+1:02}.md").write_bytes(lic);report.append(dict(file=fn,name=name,source=base+p,sha256=hashlib.sha256(b).hexdigest(),blob=actual,license_file=f"license-{i+1:02}.md",license_source=base+f"{name}/README.md",license_sha256=hashlib.sha256(lic).hexdigest()))
(out/"provenance.json").write_text(json.dumps(report,indent=2))
try:
 url="https://download.pytorch.org/models/squeezenet1_1-b8a52dc0.pth";b=fetch(url);h=hashlib.sha256(b).hexdigest();assert h.startswith("b8a52dc0");(out/"squeezenet1_1-b8a52dc0.pth").write_bytes(b);(out/"weight-provenance.json").write_text(json.dumps(dict(url=url,sha256=h,bytes=len(b))))
except Exception as e: (out/"weight-unavailable.txt").write_text(str(e))
