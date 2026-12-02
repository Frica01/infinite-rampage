"""Chromium DOM/Canvas backup UI test with a storage double and reload spy."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json, shutil
root=Path(__file__).resolve().parents[1]
html=(root/'index.html').read_text().replace('<script type="module" src="./main.mjs"></script>','').replace('<link rel="stylesheet" href="style.css">','<style>'+(root/'style.css').read_text()+'</style>')
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for w,h in [(320,568),(390,844),(1280,720)]:
  page=browser.new_page(viewport={'width':w,'height':h},is_mobile=w<500,has_touch=w<500,accept_downloads=True);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(html)
  page.evaluate('''()=>{const store=new Map([['rampage-v01','{"coins":99,"training":1}']]);Object.defineProperty(window,'localStorage',{value:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)}});window.reloads=0;window.acceptImport=true}''')
  for f in ('audio.js','visuals.js','boss-skills.js','game.js'):page.add_script_tag(content=(root/f).read_text())
  page.add_script_tag(content=(root/'save-backup.mjs').read_text().replace('export ','')+'\ninstallSaveBackup({reload:()=>window.reloads++,ask:()=>window.acceptImport});')
  page.locator('#saveBackup summary').click()
  with page.expect_download() as download:page.locator('#saveExport').click()
  exported=json.loads(Path(download.value.path()).read_text());assert exported['progress']['coins']==99
  def load(payload):page.locator('#saveImportFile').set_input_files({'name':'save.json','mimeType':'application/json','buffer':json.dumps(payload).encode()})
  load({'bad':1});page.wait_for_function("document.querySelector('#saveStatus').textContent.includes('导入失败')");assert page.evaluate("JSON.parse(localStorage.getItem('rampage-v01')).coins")==99
  exported['progress']['coins']=123;page.evaluate('window.acceptImport=false');load(exported);page.wait_for_timeout(100);assert page.evaluate('window.reloads')==0
  page.evaluate('window.acceptImport=true');load(exported);page.wait_for_function('window.reloads===1');assert page.evaluate("JSON.parse(localStorage.getItem('rampage-v01')).coins")==123
  page.locator('#saveRecover').click();assert page.evaluate("window.reloads===2&&JSON.parse(localStorage.getItem('rampage-v01')).coins===99")
  assert not errors,errors
  print(f'PASS: Chromium {w}x{h} actual download, invalid import, cancellation, restore and reload request')
  page.close()
 browser.close()
