# Isolated asset retrieval; no downloaded executable code is run.
import hashlib, pathlib, urllib.request, json
source = "a9efe49a6f0790f8b5f89a6cd93775b197ecab1c"
entries = [["models/Monk.mesh","db6095da2d939fd54940d313560fe3f2964275c3"],["models/Monk.skeleton","e1233f7de64bc4a44c5171b93fb2382aa1bbde69"],["materials/scripts/Monk.material","02b3093e6c01f90270564d85f15a80286274e717"],["materials/textures/MonkBody.png","8ed3a32b036735a59f2dbe897a3add783ecebef6"],["materials/textures/MonkBodyNormal.png","9d9b3e2843d1f8d532ac1070ba2d81a29deed9a5"],["materials/textures/MonkHair.png","3aaca3fc872265734cc9aed9da6fbb7af88788ff"],["materials/textures/MonkHead.png","834e760319fc054ca69c014e5a8d344b4cac29fa"],["materials/textures/MonkHeadNormal.png","75d156a58f87ccc2465b5582c4d9a47d987af11b"]]
out=pathlib.Path("reborn-iii-source"); out.mkdir(exist_ok=True)
report=[]
for path,blob in entries:
    url=f"https://raw.githubusercontent.com/OpenDungeons/OpenDungeons/{source}/{path}"
    with urllib.request.urlopen(url,timeout=45) as response: data=response.read(10000000)
    actual=hashlib.sha1(b"blob "+str(len(data)).encode()+b"\0"+data).hexdigest()
    if actual!=blob: raise ValueError(f"Git blob mismatch: {path} {actual}")
    (out/pathlib.Path(path).name).write_bytes(data)
    report.append({"path":path,"source":url,"git_blob":actual,"sha256":hashlib.sha256(data).hexdigest(),"bytes":len(data)})
(out/"provenance.json").write_text(json.dumps(report,indent=2))
(out/"LICENSE-NOTICE.txt").write_text("OpenDungeons Monk model/rig: CDmir and hwoarangmy, CC BY-SA 3.0. Textures: CDmir, CC0. Source commit "+source+"; original https://opengameart.org/content/monk ; derivative https://opengameart.org/content/monk-animated ; license https://creativecommons.org/licenses/by-sa/3.0/ . No animation development or game integration.\n")
print(json.dumps(report,indent=2))
