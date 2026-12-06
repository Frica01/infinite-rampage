import hashlib,json,pathlib,urllib.request,sys,struct,importlib.util
out=pathlib.Path("iv-intake");out.mkdir(exist_ok=True)
def fetch(url,path,cap,expected=None):
 h=hashlib.sha256();size=0
 with urllib.request.urlopen(url,timeout=120) as f, path.open("wb") as o:
  while b:=f.read(1024*1024):
   size+=len(b)
   if size>cap:raise ValueError("cap")
   h.update(b);o.write(b)
 digest=h.hexdigest()
 if expected and digest!=expected:raise ValueError("SHA mismatch "+digest)
 return dict(url=url,sha256=digest,bytes=size,file=path.name)
if sys.argv[1]=="assets":
 ref="e124e8d8d7330a5372bc2b4d00d39a4a9d7997ea"
 root=f"https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/{ref}/Models/"
 items=[("BoomBox","8d46a04283be023e3dd5154a4a8d65a68abf597c"),("BarramundiFish","145f6e0fa39dbd0393e3002edb49907943f176d4"),("CarConcept","c0f38c989a78cc4ba63253b5338705e0afb0142f")]
 report=[]
 for i,(name,blob) in enumerate(items,1):
  fn=f"held-{i:02}.glb";r=fetch(root+f"{name}/glTF-Binary/{name}.glb",out/fn,20_000_000);b=(out/fn).read_bytes();assert hashlib.sha1(b"blob "+str(len(b)).encode()+b"\0"+b).hexdigest()==blob
  lic=fetch(root+f"{name}/README.md",out/f"license-{i:02}.md",500_000)
  r.update(name=name,git_blob=blob,license=lic);report.append(r)
 for i,name in enumerate(["sport-motorcycle","cruiser-motorcycle"],4):
  try:
   page=f"https://tevy.dev/models/{name}";lic=fetch(page,out/f"license-{i:02}.html",2_000_000)
   s=(out/f"license-{i:02}.html").read_text(errors="replace");assert "CC0" in s
   r=fetch(page+"/v1/lod0.glb",out/f"held-{i:02}.glb",30_000_000);assert (out/r["file"]).open("rb").read(4)==b"glTF";r.update(name=name,license=lic);report.append(r)
  except Exception as e:
   (out/f"held-{i:02}.glb").unlink(missing_ok=True);report.append(dict(name=name,error=str(e)))
 (out/"asset-provenance.json").write_text(json.dumps(report,indent=2))
else:
 repo="google/siglip2-base-patch32-256";url="https://huggingface.co/"+repo
 info=json.loads(urllib.request.urlopen("https://huggingface.co/api/models/"+repo+"?blobs=true",timeout=45).read());assert info.get("cardData",{}).get("license")=="apache-2.0";rev=info["sha"];(out/"model-info.json").write_text(json.dumps(info,indent=2))
 report=[]
 for name in ["config.json","preprocessor_config.json","tokenizer.model","tokenizer_config.json","special_tokens_map.json","README.md"]:
  report.append(fetch(f"{url}/resolve/{rev}/{name}",out/name,10_000_000))
 (out/"reference-runtime.json").write_text(json.dumps({n:importlib.util.find_spec(n) is not None for n in ["torch","transformers","numpy","safetensors","sentencepiece","tokenizers"]}))
 (out/"model-provenance.json").write_text(json.dumps(report,indent=2))
 # Transfer original bytes, not a model conversion. Cap total and split only after verifying official hash.
 path=pathlib.Path("model.safetensors")
 r=fetch(f"{url}/resolve/{rev}/model.safetensors?download=true",path,1_600_000_000,"7d241bb3becad218f211f480487f491df4f8c0a472ecf7afdec5615815a301f1")
 report.append(r);(out/"model-provenance.json").write_text(json.dumps(report,indent=2))
 with path.open("rb") as f:
  i=0
  while b:=f.read(100_000_000):
   p=pathlib.Path(f"weight-parts/part-{i:02}.bin");p.parent.mkdir(exist_ok=True);p.write_bytes(b);i+=1
 print("parts",i,flush=True)
