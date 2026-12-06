import hashlib,json,pathlib,urllib.request
out=pathlib.Path("asset-intake-iii");out.mkdir(exist_ok=True)
def fetch(url,cap=150_000_000):
 with urllib.request.urlopen(url,timeout=90) as f: b=f.read(cap+1)
 if len(b)>cap: raise ValueError("size cap")
 return b
repo="wkcn/TinyCLIP-ViT-8M-16-Text-3M-YFCC15M"
info=json.loads(fetch("https://huggingface.co/api/models/"+repo+"?blobs=true"));rev=info["sha"];assert info.get("cardData",{}).get("license")=="mit",info.get("cardData");(out/"model-info.json").write_text(json.dumps(info,indent=2));report=[]
for name in ["config.json","preprocessor_config.json","vocab.json","merges.txt","tokenizer_config.json","README.md","model.safetensors"]:
 meta=next((x for x in info["siblings"] if x["rfilename"]==name),{})
 if not meta and name=="tokenizer_config.json": continue
 url=f"https://huggingface.co/{repo}/resolve/{rev}/{name}";print("Fetching",url,flush=True)
 try: b=fetch(url)
 except Exception as e:
  if name=="model.safetensors":
   url=f"https://huggingface.co/{repo}/resolve/a2a8c6e/model.safetensors?download=true";b=fetch(url)
  else:
   (out/("missing-"+name+".txt")).write_text(str(e));continue
 h=hashlib.sha256(b).hexdigest();expected=meta.get("lfs",{}).get("sha256")
 if name=="model.safetensors": expected="9339ee3d736344d0ddcaa6c03edc9f89688f08caaea5401220885233da726fcc"
 assert not expected or expected==h
 (out/name).write_bytes(b);report.append(dict(file=name,url=url,sha256=h,bytes=len(b),upstream_sha256=expected))
(out/"model-provenance.json").write_text(json.dumps(report,indent=2))

ref="e124e8d8d7330a5372bc2b4d00d39a4a9d7997ea";items=[["CesiumMilkTruck","d5c7cf5a921c77a3a8d6011b9164c217db105008"],["SheenChair","6652347f769f090f76688b727134aef92a9213b9"],["MaterialsVariantsShoe","696dee7a453ec86294ed11f3f516f9cce79bc99b"]];base=f"https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/{ref}/Models/";report=[]
for i,(name,blob) in enumerate(items):
 p=f"{name}/glTF-Binary/{name}.glb";b=fetch(base+p);assert hashlib.sha1(b"blob "+str(len(b)).encode()+b"\0"+b).hexdigest()==blob;fn=f"new-{i+1:02}.glb";(out/fn).write_bytes(b);lic=fetch(base+f"{name}/README.md");(out/f"license-new-{i+1:02}.md").write_bytes(lic);report.append(dict(file=fn,name=name,source=base+p,sha256=hashlib.sha256(b).hexdigest(),blob=blob,license_file=f"license-new-{i+1:02}.md",license_source=base+f"{name}/README.md",license_sha256=hashlib.sha256(lic).hexdigest()))
(out/"asset-provenance.json").write_text(json.dumps(report,indent=2))
