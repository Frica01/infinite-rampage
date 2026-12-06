import urllib.request,pathlib,json,hashlib
out=pathlib.Path("supplement");out.mkdir(exist_ok=True)
def fetch(url,cap):
 req=urllib.request.Request(url,headers={"User-Agent":"Mozilla/5.0 asset-research"})
 with urllib.request.urlopen(req,timeout=45) as f:b=f.read(cap+1)
 assert len(b)<=cap
 return b
rows=[("blue-street-motorbike","3e7e6206c66300fda648a0570a411fcea5dd0d38b7c32edf48e53ae11aaf799e"),("low-poly-dirt-bike","f657c7248731aafca77bb22bac31d07b838aa1227601e081ca2ba68baf60dbd3"),("bmx-bike","46faab4aa1f47aa9f12c033e4b9ab3ebf841952682cfdbfe7770efe43839731f")]
result=[]
for i,(name,hash_) in enumerate(rows,1):
 page="https://mint.gg/free-3d-models/"+name;url="https://cdn.mint.gg/owned-artifacts/"+hash_
 try:
  e=fetch(page,4_000_000);assert b"CC0" in e and hash_.encode() in e
  b=fetch(url,30_000_000);assert b[:4]==b"glTF"
  ef=f"license-extra-{i:02}.html";fn=f"extra-{i:02}.glb";(out/ef).write_bytes(e);(out/fn).write_bytes(b)
  result.append(dict(id=f"extra-{i:02}",name=name,source=url,sha256=hashlib.sha256(b).hexdigest(),file=fn,bytes=len(b),license_source=page,license_file=ef,license_sha256=hashlib.sha256(e).hexdigest()))
 except Exception as e:result.append(dict(name=name,error=str(e)))
(out/"provenance.json").write_text(json.dumps(result,indent=2))
