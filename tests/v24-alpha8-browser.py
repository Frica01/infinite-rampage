"""Chromium Canvas UI + localStorage reload; controlled achievements, not real 3D play."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import shutil
root=Path(__file__).resolve().parents[1]
html=(root/'index.html').read_text().replace('<script type="module" src="./main.mjs"></script>','').replace('<link rel="stylesheet" href="style.css">','<style>'+(root/'style.css').read_text()+'</style>')
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox','--disable-dev-shm-usage'])
    for w,h in [(320,568),(390,844),(1280,720)]:
        errors=[]
        def load(saved=None):
            page=browser.new_page(viewport={'width':w,'height':h},is_mobile=w<500,has_touch=w<500,device_scale_factor=1)
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.set_content(html)
            # The sandbox blocks URL navigation; inject a storage double for reload coverage.
            page.evaluate("saved=>{const data=saved||{};Object.defineProperty(window,'localStorage',{value:{getItem:k=>data[k]??null,setItem:(k,v)=>{data[k]=String(v)}}});window.testStorage=data}",saved)
            for f in ('audio.js','visuals.js','boss-skills.js','game.js'):page.add_script_tag(content=(root/f).read_text())
            return page
        page=load()
        assert page.locator('#achievementsOpen').inner_text().endswith('0/7')
        assert page.locator('#researchSettings').is_hidden() and page.locator('#eliteSettings').is_hidden()
        page.locator('#achievementsOpen').click();assert page.locator('.achievementCard').count()==7
        assert page.evaluate('''()=>{const e=document.querySelector('#achievementsPanel');return e.scrollWidth<=e.clientWidth+1&&e.getBoundingClientRect().right<=innerWidth}''')
        page.locator('#achievementsClose').click()
        page.locator('#endless').click();page.wait_for_function('phase==="play"')
        page.evaluate('''()=>{s.spawn=s.lootTimer=s.nestTimer=s.gate=999;s.enemies=[];s.timers.fill(999);for(const id of [...rareEvolutionGates.keys()].flatMap(id=>[id,id])){s.x=s.lane=s.laneVelocity=0;s.gates=[{z:.06001,ids:[id,id,id]}];update(.001)}s.intercepts=50;finish(false)}''')
        assert '命运收藏家' in page.locator('#reportAchievements').inner_text() and '弹幕终结者' in page.locator('#reportAchievements').inner_text()
        assert page.evaluate('JSON.parse(localStorage.getItem("rampage-v01")).exploration.fusions===15')
        page.locator('#home').click();assert page.locator('#researchSettings').is_visible()
        page.locator('#researchRoute').select_option('3');page.locator('#skin').select_option('4');page.locator('#endless').click();assert page.evaluate('s.researchRecipe===2&&s.skin===4')
        page.evaluate('finish(false)');page.locator('#home').click();saved=page.evaluate('window.testStorage');page.close();page=load(saved)
        assert page.locator('#achievementsOpen').inner_text().endswith('2/7')
        page.evaluate('''()=>{best.campaignUnlocked=7;start('campaign',7);s.wave=5;finish(true)}''')
        assert '末日征服者' in page.locator('#reportAchievements').inner_text();page.locator('#home').click()
        page.locator('#eliteMode').select_option('1');page.locator('#campaign').click();assert page.evaluate('s.eliteChallenge&&s.campaignStage===7')
        page.evaluate("finish(false)");page.locator('#home').click();page.locator('#campaignStage').select_option('5');assert '机械弹幕' in page.locator('#campaignHint').inner_text()
        assert page.evaluate("document.querySelector('#campaignHint').scrollWidth<=document.querySelector('#campaignHint').clientWidth+1")
        page.locator('#campaign').click();page.evaluate("s.t=88;update(.01);const b=s.enemies.find(e=>e.fixed);damage(b,1e12)");assert page.evaluate("s.enemies.find(e=>e.fixed).hp>=s.enemies.find(e=>e.fixed).max*.75-1e-6")
        page.wait_for_function("document.querySelector('#bossText').textContent.includes('入场装甲')")
        # Exercise new gates and a real final-boss -> secret-boss transition.
        page.evaluate("start('campaign',0);s.spawn=s.gate=s.lootTimer=s.nestTimer=999;s.timers.fill(999);s.crit=0;s.gateRows=6;const ids=[...mysteryGates.keys()];const cross=id=>{s.x=s.lane=s.laneVelocity=0;s.gates=[{z:.06001,ids:[0,id,5]}];update(.001)};const rares=[...rareEvolutionGates.keys()];for(const i of [0,0,1,5])cross(rares[i]);cross(ids[0]);cross(ids[2]);s.hudAt=0;update(.001)")
        assert '虚空超频' in page.locator('#buildProgress').inner_text() and '追加首领' in page.locator('#buildProgress').inner_text()
        page.evaluate("s.t=88;update(.01);const b=s.enemies.find(e=>e.fixed&&!e.dead);b.z=.52;for(let i=0;i<10&&!b.dead;i++){s.t+=1;damage(b,1e12)};s.hudAt=0;update(.001)")
        assert '秘境守望者' in page.locator('#bossText').inner_text()
        page.evaluate("const b=s.enemies.find(e=>e.hiddenBoss);b.z=.52;for(let i=0;i<10&&!b.dead;i++){s.t+=1;damage(b,1e12)}")
        assert '秘境征服者' in page.locator('#reportAchievements').inner_text() and '未知进化' in page.locator('#reportAchievements').inner_text()
        assert '虚空超频' in page.locator('#reportEvolution').inner_text()
        page.locator('#home').click();page.locator('#skin').select_option('6');page.locator('#endless').click();assert page.evaluate('s.skin===6&&!s.secretFusion&&!s.hiddenStarted')
        assert not errors,errors
        print(f'PASS: Chromium Canvas {w}x{h}: achievement layout, locked rewards, real fusion crossing, settlement, storage-double reload, research, skin, elite selection, tactical hints, secret gate, hidden boss, two discoveries, and reward skin')
        page.close()
    browser.close()
