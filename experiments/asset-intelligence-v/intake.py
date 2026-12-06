import hashlib,json,pathlib,urllib.request
out=pathlib.Path("v-intake");out.mkdir(exist_ok=True)
base="https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/e124e8d8d7330a5372bc2b4d00d39a4a9d7997ea/Models/"
def fetch(url,cap):
 with urllib.request.urlopen(url,timeout=60) as r:b=r.read(cap+1)
 assert len(b)<=cap
 return b
report=[]
for id,name,blob,lic in [["dev-01","GlamVelvetSofa","8deb5ebeb28e4c04a3ed3cd9b59a8679d541beeb","CC-BY-4.0"],["dev-02","Corset","d162de8a41dcaafeb72306a4e593e54f7b6a22e7","CC0"],["dev-03","TrafficCone","c2cc061c7ca0db7654f7d10010602f510b242d00","CC-BY-4.0"],["dev-04","CommercialRefrigerator","dd6d605ad7e175978e18c8fe96ed80814e1a529d","CC-BY-4.0"],["test-01","AnisotropyBarnLamp","c402216f49148c10267391430391b505594d6305","CC-BY-4.0"],["test-02","GlassVaseFlowers","3be38c754941576462ff7baa71d438c101fe2bec","CC0"],["test-03","IridescentDishWithOlives","0ecd1195d290e331716eed33c769cf8bf090417a","CC-BY-4.0"],["test-04","ChairDamaskPurplegold","0f40b383c76e90b4e3fbc7410a870d75112de65d","CC-BY-4.0"]]:
 p=f"{name}/glTF-Binary/{name}.glb";b=fetch(base+p,20_000_000);assert hashlib.sha1(b"blob "+str(len(b)).encode()+b"\0"+b).hexdigest()==blob
 f=id+".glb";(out/f).write_bytes(b)
 e=fetch(base+name+"/README.md",500_000);ef=id+"-license.md";(out/ef).write_bytes(e)
 assert (b"Creative Commons Zero" if lic=="CC0" else b"Creative Commons Attribution 4.0") in e
 report.append(dict(id=id,name=name,file=f,source=base+p,sha256=hashlib.sha256(b).hexdigest(),git_blob=blob,license=lic,license_file=ef,license_source=base+name+"/README.md",license_sha256=hashlib.sha256(e).hexdigest()))
(out/"provenance.json").write_text(json.dumps(report,indent=2))
