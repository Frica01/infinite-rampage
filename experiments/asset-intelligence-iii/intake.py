import hashlib,json,pathlib,urllib.request
out=pathlib.Path("asset-intake-iii");out.mkdir(exist_ok=True)
repo="openai/clip-vit-base-patch32"
def fetch(url):
 with urllib.request.urlopen(url,timeout=45) as f: return f.read(5_000_001)
info=json.loads(fetch("https://huggingface.co/api/models/"+repo+"?blobs=true"));rev=info["sha"];report=[]
for name in ["vocab.json","merges.txt","tokenizer_config.json"]:
 url=f"https://huggingface.co/{repo}/resolve/{rev}/{name}";print(url,flush=True);b=fetch(url);assert len(b)<5_000_000; (out/name).write_bytes(b);report.append(dict(file=name,url=url,sha256=hashlib.sha256(b).hexdigest(),bytes=len(b)))
v=json.loads((out/"vocab.json").read_text());assert len(v)==49408 and v["<|startoftext|>"]==49406 and v["<|endoftext|>"]==49407
(out/"tokenizer-provenance.json").write_text(json.dumps(report,indent=2))
