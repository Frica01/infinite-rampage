import pathlib,hashlib,urllib.request,json,shutil
p=pathlib.Path("parts");files=sorted(p.glob("part-*.bin"));assert len(files)==16
h=hashlib.sha256()
for i,f in enumerate(files):
 assert f.name==f"part-{i:02}.bin"
 with f.open("rb") as r:
  while b:=r.read(1024*1024):h.update(b)
assert h.hexdigest()=="7d241bb3becad218f211f480487f491df4f8c0a472ecf7afdec5615815a301f1"
for i,f in enumerate(files):
 d=pathlib.Path(f"group-{i//4}");d.mkdir(exist_ok=True);shutil.move(f,d/f.name)
out=pathlib.Path("reference-source");out.mkdir(exist_ok=True);report=[]
for path,blob in [["clip/modeling_clip.py","01c8f4dcbc9a5b84185b3d54b45886a2811aa65a"],["siglip/modeling_siglip.py","d8a317493a1013d5438073ace2ec9ba82dccbbc3"],["siglip/configuration_siglip.py","ad676046f3483a02a86b396e9fbe438f88142fd0"],["siglip/tokenization_siglip.py","a9c24df258740959424bfd84a6c1854fd00801e2"],["siglip/image_processing_siglip.py","d5826878065393ad784a80af0370868f158d890c"],["clip/tokenization_clip.py","41a73db8c1ecb23737f6fea23eb71b789936c177"],["clip/image_processing_clip.py","2155b306bc0d05b3355633969f0d7dda574855ec"]]:
 url="https://raw.githubusercontent.com/huggingface/transformers/v4.49.0/src/transformers/models/"+path
 with urllib.request.urlopen(url,timeout=30) as r:b=r.read(300_000)
 assert hashlib.sha1(b"blob "+str(len(b)).encode()+b"\0"+b).hexdigest()==blob
 name=path.replace("/","-");(out/name).write_bytes(b);report.append(dict(path=path,url=url,blob=blob,sha256=hashlib.sha256(b).hexdigest(),file=name))
(out/"source-provenance.json").write_text(json.dumps(report,indent=2))
