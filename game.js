'use strict';
const $=id=>document.getElementById(id), canvas=$('game'),ctx=canvas.getContext('2d');
const roles=[{name:'键盘侠',icon:'⌨',damage:19,rate:5,hp:110,color:'#58e8ca'},{name:'西装暴徒',icon:'✦',damage:35,rate:3.1,hp:130,color:'#ffcf75'},{name:'修仙者',icon:'剑',damage:28,rate:3.8,hp:110,color:'#ac9cff'},{name:'机甲战士',icon:'▣',damage:13,rate:7,hp:160,color:'#73bfff'}];
// Hero talents are run-local and independent of build selection.
const heroTalents=[
 {name:'无限可能',desc:'第4、7、10…排优先提供稀有进化（低生命救援优先）'},
 {name:'极限反击',desc:'闪避首领技能、狼人冲锋或拦截敌弹后，全军新弹伤害+20%持续3秒，冷却5秒'},
 {name:'元素宗师',desc:'雷霆爆破只需闪电和爆炸各至少1层、合计3层（其他角色各2层）'},
 {name:'战争机器',desc:'枪械兵组每12次实际齐射，首颗弹道伤害×2.8、穿透+1'}
];
// V2.5.0: one terminal awakening per run, gated by actual build choices.
const heroEpics=[
 {name:'命运编译者',routes:[0,5],color:'#25f1bd',perk:'虚空脉冲冷却−15%'},
 {name:'不屈战神',routes:[3,4],color:'#ffad40',perk:'反击期间全军新弹伤害+28%（原20%）'},
 {name:'九天雷尊',routes:[1,2],color:'#b67aff',perk:'冰雷天劫扩散伤害42%（原35%）'},
 {name:'终焉机神',routes:[0,4],color:'#30caff',perk:'强化重炮每10次齐射触发（原12次）'}
];
function heroEpicReady(a){const d=heroEpics[a.role];return Boolean(d&&!a.heroEpic&&(a.buildPoints?.[d.routes[0]]||0)>=4&&(a.buildPoints?.[d.routes[1]]||0)>=2)}
// Permanent cosmetic progression, separate from the original awakening counter.
const wardrobeNames=[['数据行者','流光骇客','星网主宰'],['黑金特工','黄金密探','暗夜王牌'],['御剑行者','玉阙剑仙','九霄剑尊'],['星核重装','超核战甲','星际神机']];
const wardrobeRank=score=>score>=8?2:score>=3?1:0;
function wardrobeEntry(role){
 const v=best.heroWardrobe?.[role],score=Number.isSafeInteger(v?.score)&&v.score>=0?Math.min(1e9,v.score):0,flags=Number.isInteger(v?.flags)&&v.flags>=0&&v.flags<=7?v.flags:0;
 const outfit=Number.isInteger(v?.outfit)&&v.outfit>=0&&v.outfit<=wardrobeRank(score)?v.outfit:0;
 return {score,flags,outfit};
}
function wardrobeCollection(){return roles.map((_,i)=>wardrobeEntry(i))}
function settleHeroWardrobe(a,win){
 if(a.wardrobeSettled)return;a.wardrobeSettled=true;
 if(!Number.isInteger(a.role)||a.role<0||a.role>=roles.length)return;
 // Qualifying defeats count too; leaving via menu is not a settlement.
 const clear=Boolean(win&&a.mode==='campaign');
 if(!clear&&!(a.t>=60&&a.kills>=10))return;
 const entries=wardrobeCollection(),e=entries[a.role],oldRank=wardrobeRank(e.score);
 const achieved=(clear?1:0)|(a.wave>=5?2:0)|(a.heroEpic?4:0),fresh=achieved&~e.flags;
 let points=1;for(let i=0;i<3;i++)if(fresh&(1<<i))points++;
 e.flags|=achieved;const old=e.score;e.score=Math.min(1e9,old+points);best.heroWardrobe=entries;
 a.wardrobeReward={points:e.score-old,rank:wardrobeRank(e.score),unlocked:wardrobeRank(e.score)>oldRank};
}
function selectHeroOutfit(value){
 const n=Number(value),entries=wardrobeCollection(),e=entries[selected];
 if(phase!=='menu'||!Number.isInteger(n)||n<0||n>wardrobeRank(e.score))return false;
 if(n===e.outfit){refreshWardrobeLobby();return true}
 e.outfit=n;const previous=best.heroWardrobe;best.heroWardrobe=entries;
 try{localStorage.setItem('rampage-v01',JSON.stringify(best))}catch{if(previous===undefined)delete best.heroWardrobe;else best.heroWardrobe=previous;refreshWardrobeLobby();return false}
 refreshWardrobeLobby();return true;
}
const lobbySections=['battle','hero','collection','settings'];
let lobbySection='battle';
const heroHallSections=['heroes','training','evolution','costumes'];
let heroHallSection='heroes';
const navToken='rampage-'+Date.now()+'-'+(typeof performance!=='undefined'?performance.now():0);
let navReady=false,navReturning=false,navHandling=false;
function navPanel(){return ['codexPanel','bestiaryPanel','achievementsPanel'].find(id=>!$(id).hidden)}
function navAtHome(){return phase==='menu'&&lobbySection==='battle'&&!navPanel()}
function navMark(guard){return {...(history.state&&typeof history.state==='object'?history.state:{}),rampageNav:{token:navToken,guard}}}
function navSync(){
 if(!navReady||navHandling||navReturning)return;
 try{
  const mark=history.state?.rampageNav,ours=mark?.token===navToken;
  if(!ours){history.replaceState(navMark(false),'');}
  if(navAtHome()){
   if(ours&&mark.guard){navReturning=true;history.back()}
  }else if(!ours||!mark.guard)history.pushState(navMark(true),'');
 }catch{navReady=false;navReturning=false}
}
function gameBack(){
 if(phase==='menu'){
  const panel=navPanel();
  if(panel){const id={codexPanel:'codexClose',bestiaryPanel:'bestiaryClose',achievementsPanel:'achievementsClose'}[panel];$(id).click();return true}
  if(lobbySection==='hero'&&heroHallSection!=='heroes'){showHeroSection('heroes');return true}
  if(lobbySection!=='battle'){showLobbySection('battle');return true}
  return false;
 }
 if(phase==='play'||phase==='pause'){toggle();return true}
 if(phase==='end'){menu();return true}
 return false;
}
function initGameNavigation(){
 if(typeof history==='undefined'||typeof history.pushState!=='function')return;
 try{
  history.replaceState(navMark(false),'');navReady=true;
  addEventListener('popstate',event=>{
   const mark=event.state?.rampageNav;if(mark?.token!==navToken)return;
   if(mark.guard){
    // Forward never resurrects a discarded fight. Normalize a stale guard at home.
    if(navAtHome())history.replaceState(navMark(false),'');
    return;
   }
   if(navReturning){navReturning=false;navSync();return}
   navHandling=true;try{gameBack()}finally{navHandling=false;navSync()}
  });
 }catch{navReady=false}
}
function showHeroSection(key,sync=true){
 if(!heroHallSections.includes(key)||phase!=='menu'||lobbySection!=='hero')return false;
 heroHallSection=key;
 for(const name of heroHallSections){
  $('heroHall-'+name).hidden=name!==key;
  const button=$('heroHallTab-'+name);button.classList.toggle('active',name===key);button.setAttribute?.('aria-pressed',String(name===key))
 }
 $('lobbyBack').setAttribute?.('aria-label',key==='heroes'?'返回首页':'返回英雄');$('lobbyBack').lastChild&&($('lobbyBack').lastChild.nodeType===3)&&($('lobbyBack').lastChild.textContent=key==='heroes'?'首页':'英雄');
 if(key==='evolution')globalThis.rampageFunPreview=0;else previewFunCostume(funCostumeState().equipped);
 $('lobbyContent').scrollTop=0;if(sync)navSync();return true
}
for(const name of heroHallSections)$('heroHallTab-'+name).onclick=()=>showHeroSection(name);
function showLobbySection(key){
 if(!lobbySections.includes(key)||phase!=='menu')return false;
 lobbySection=key;
 $('lobbyBrand').hidden=key!=='battle';$('lobbySubhead').hidden=key==='battle';
 $('lobbySubTitle').textContent=({hero:'英雄殿堂',collection:'荣耀图鉴',settings:'游戏设置'})[key]||'';
 for(const name of lobbySections){$('lobbyPage-'+name).hidden=name!==key;const b=$('lobbyTab-'+name);b.classList.toggle('active',name===key);b.setAttribute?.('aria-pressed',String(name===key))}
 $('lobbyContent').scrollTop=0;
 if(key==='hero'){refreshWardrobeLobby();showHeroSection('heroes',false)}else{$('lobbyBack').setAttribute?.('aria-label','返回首页');if($('lobbyBack').lastChild?.nodeType===3)$('lobbyBack').lastChild.textContent='首页'}
 navSync();return true;
}
for(const name of lobbySections)$('lobbyTab-'+name).onclick=()=>showLobbySection(name);
$('lobbyHeroShortcut').onclick=()=>showLobbySection('hero');
$('lobbyBack').onclick=()=>gameBack();
function previewHeroOutfit(tier){
 if(phase!=='menu'||!Number.isInteger(tier)||tier<0||tier>2)return;
 globalThis.rampageOutfitTier=tier;
 const e=wardrobeEntry(selected),rank=wardrobeRank(e.score);
 for(let i=0;i<3;i++)$('outfitPreview'+i).setAttribute?.('aria-pressed',String(i===tier));
 const equip=$('outfitEquipAction');equip.disabled=tier>rank||tier===e.outfit;equip.textContent=tier===e.outfit?'当前穿戴':tier>rank?'尚未解锁':'穿戴 '+wardrobeNames[selected][tier];
 $('outfitPreviewHint').textContent=wardrobeNames[selected][tier]+' · '+(tier>rank?'未解锁，仅预览；兼容画面显示名称与解锁状态':tier===e.outfit?'当前穿戴':'已解锁，可在下方选择穿戴');
}
for(let i=0;i<3;i++)$('outfitPreview'+i).onclick=()=>previewHeroOutfit(i);
$('outfitEquipAction').onclick=()=>{if(!selectHeroOutfit(String(globalThis.rampageOutfitTier??0)))refreshWardrobeLobby()};
const funCostumes=[['原始外观',0],['暴龙战士',180],['鸭力山大',120],['星际光战士',260],['马桶大帝',150],['彩虹暴徒',0,'通关3次'],['香蕉特工',0,'无限纪录200击杀']];
function funCostumeState(){
 const v=best.funCostumes,mask=Number.isInteger(v?.mask)&&v.mask>=0&&v.mask<=63?v.mask:0;
 const equipped=Number.isInteger(v?.equipped)&&v.equipped>=1&&v.equipped<=6&&(mask&(1<<(v.equipped-1)))?v.equipped:0;
 return {mask,equipped}
}
function funCostumeOwned(id,v=funCostumeState()){return id===0||id>=1&&id<=6&&!!(v.mask&(1<<(id-1)))}
function funCostumeEligible(id){return id===5?(best.wins||0)>=3:id===6?(best.kills||0)>=200:false}
function previewFunCostume(id){
 if(phase!=='menu'||!Number.isInteger(id)||id<0||id>6)return false;
 globalThis.rampageFunPreview=id;$('funCostumeSelect').value=String(id);
 const v=funCostumeState(),[name,cost,achievement]=funCostumes[id],owned=funCostumeOwned(id,v),b=$('funCostumeAction');
 const coins=Number.isSafeInteger(best.coins)&&best.coins>=0?best.coins:0;
 $('funCostumeStatus').textContent=name+' · '+(v.equipped===id?'穿戴中':owned?'已收藏':cost?'兑换 '+cost+' 金币':achievement+' 解锁')+' · 纯外观';
 b.textContent=v.equipped===id?'当前穿戴':owned?'装备此战装':cost?'兑换并装备 · '+cost+' 金币':'领取并装备';
 b.disabled=v.equipped===id||!owned&&(cost?coins<cost:!funCostumeEligible(id));
 $('funCostumePortrait').src=globalThis.rampageCostumePortrait?.(id)||globalThis.rampageHeroPortraits?.['./assets/portraits/hero'+selected+'.png']||'assets/portraits/hero'+selected+'.png';
 $('funCostumePortrait').alt=name+' 外观预览';
 $('funCostumeSummary').textContent='趣味战装 · '+funCostumes.slice(1).filter((_,i)=>funCostumeOwned(i+1,v)).length+'/6';
 for(let i=0;i<funCostumes.length;i++){const [n,price,goal]=funCostumes[i],card=$('funCard'+i),pic=$('funCardImage'+i),source=globalThis.rampageCostumePortrait?.(i)||globalThis.rampageHeroPortraits?.['./assets/portraits/hero'+selected+'.png']||'assets/portraits/hero'+selected+'.png';card.classList.toggle('active',i===id);card.setAttribute?.('aria-pressed',String(i===id));if(pic.src!==source)pic.src=source;$('funCardStatus'+i).textContent=i===v.equipped?'穿戴中':funCostumeOwned(i,v)?'已收藏':price?price+' 金币':goal;}
 return true
}
function equipFunCostume(id){
 if(phase!=='menu'||!Number.isInteger(id)||id<0||id>6)return false;
 const v=funCostumeState(),owned=funCostumeOwned(id,v),cost=owned?0:funCostumes[id][1],coins=Number.isSafeInteger(best.coins)&&best.coins>=0?best.coins:0;
 if(!owned&&(cost?coins<cost:!funCostumeEligible(id)))return false;
 if(v.equipped===id)return true;
 const next={...best,funCostumes:{mask:v.mask|(id?1<<(id-1):0),equipped:id}};
 if(cost)next.coins=coins-cost;
 try{localStorage.setItem('rampage-v01',JSON.stringify(next))}catch{return false}
 best=next;refreshTraining();refreshLobbyRecord();refreshWardrobeLobby();return true
}
for(let i=0;i<funCostumes.length;i++)$('funCard'+i).onclick=()=>previewFunCostume(i);
$('funCostumeSelect').onchange=()=>previewFunCostume(Number($('funCostumeSelect').value));
$('funCostumeAction').onclick=()=>equipFunCostume(Number($('funCostumeSelect').value));
function refreshWardrobeLobby(){
 const e=wardrobeEntry(selected),rank=wardrobeRank(e.score),names=wardrobeNames[selected],select=$('heroOutfit'),all=wardrobeCollection();
 globalThis.rampageOutfitTier=e.outfit;
 $('heroWardrobeSummary').textContent='英雄收藏 '+(rank+1)+'/3 · 熟练度 '+e.score+(rank<2?' / '+(rank===0?3:8):' · 完全体');
 $('heroWardrobeStatus').textContent=names[e.outfit]+' · 总收藏 '+all.reduce((n,x)=>n+wardrobeRank(x.score)+1,0)+'/12';
 $('heroWardrobeMilestones').textContent=['首次通关','抵达第5波','终阶觉醒'].map((x,i)=>((e.flags&(1<<i))?'✓ ':'○ ')+x).join(' · ');
 if(select.options)for(let i=0;i<3;i++){select.options[i].disabled=i>rank;select.options[i].textContent=names[i]+(i>rank?'（未解锁）':'')}
 select.value=String(e.outfit);
 $('heroMasteryValue').textContent=Math.min(e.score,8)+' / 8';
 $('heroMasteryProgress').value=Math.min(e.score,8);
 $('heroMasteryNext').textContent=rank===2?'全部战装已解锁':'距下一形态 '+((rank===0?3:8)-e.score)+' 点';
 $('battleHeroSummary').textContent=roles[selected].name+' · '+names[e.outfit]+' · 熟练度 '+Math.min(e.score,8)+'/8';
 $('homeHeroPortrait').src=globalThis.rampageHeroPortraits?.['./assets/portraits/hero'+selected+'.png']||'assets/portraits/hero'+selected+'.png';
 for(let i=0;i<3;i++){$('outfitName'+i).textContent=names[i];$('outfitStatus'+i).textContent=i===e.outfit?'穿戴中':i>rank?'未解锁 · 可预览':'已收藏 · 可预览'}
 previewHeroOutfit(e.outfit);previewFunCostume(funCostumeState().equipped);
 const fun=funCostumeState().equipped;$('heroHallProgress').textContent='熟练度 '+Math.min(e.score,8)+' / 8';$('heroHallMeter').value=Math.min(e.score,8);$('heroHallNext').textContent=$('heroMasteryNext').textContent;$('heroHallEquipped').textContent='当前穿戴 · '+(fun?funCostumes[fun][0]:names[e.outfit]);if(lobbySection==='hero'&&heroHallSection==='evolution')globalThis.rampageFunPreview=0;if(fun)$('battleHeroSummary').textContent+=' · '+funCostumes[fun][0];if(fun&&globalThis.rampageCostumePortrait)$('homeHeroPortrait').src=globalThis.rampageCostumePortrait(fun);
}
function heroEpicCount(role){const n=best.heroMastery?.[role];return Number.isSafeInteger(n)&&n>=0?Math.min(n,1e9):0}
function settleHeroEpic(a){if(!a.heroEpic||a.heroEpicSettled)return;a.heroEpicSettled=true;best.heroMastery=roles.map((_,i)=>Math.min(1e9,heroEpicCount(i)+(i===a.role?1:0)))}
function tryHeroEpic(a){
 if(!heroEpicReady(a))return false;
 const d=heroEpics[a.role];a.heroEpic=true;a.heroEpicAt=a.t;
 sound('heroEpic'+a.role);recordCombatMilestone(a,'fusion',d.color);
 if(!a.banner||!['boss','victory'].includes(a.banner.kind)||a.t>=a.banner.until)a.banner={title:a.banner?.started===a.t&&a.banner.title.startsWith('融合觉醒 · ')?a.banner.title.slice(7)+' · '+d.name:'终阶觉醒 · '+d.name,subtitle:d.perk,kind:'evolution',color:d.color,started:a.t,until:a.t+2.2};
 a.notice='终阶觉醒 · '+d.name;a.noticeTime=2.2;a.noticeTone='';return true;
}
function epicProgress(a){const d=heroEpics[a.role];return a.heroEpic?'终阶 · '+d.name:'终阶 · '+buildRoutes[d.routes[0]].short+' '+(a.buildPoints?.[d.routes[0]]||0)+'/4 · '+buildRoutes[d.routes[1]].short+' '+Math.min(2,a.buildPoints?.[d.routes[1]]||0)+'/2'}
function refreshEpicLobby(){
 const d=heroEpics[selected],n=heroEpicCount(selected),b=$('heroEpicPreview');
 $('heroEpicInfo').textContent=d.name+' · '+buildRoutes[d.routes[0]].short+'4 + '+buildRoutes[d.routes[1]].short+'2 · '+d.perk+' · 觉醒 '+n+' 次';
 b.hidden=n===0;globalThis.rampageEpicPreview=false;b.textContent='预览觉醒';b.setAttribute?.('aria-pressed','false');
 $('previewPanel').classList.toggle('epicPreview',false);
}
function heroCounter(a){if(a.role!==1||a.t<(a.counterReady||0))return false;a.counterUntil=a.t+3;a.counterReady=a.t+5;a.talentCount=(a.talentCount||0)+1;return true}
function heroFirePower(a){return a.role===1&&a.t<(a.counterUntil||0)?(a.heroEpic?1.28:1.2):1}
function heroFusionReady(a){return a.role===2?a.chain>=1&&a.blast>=1&&a.chain+a.blast>=3:a.chain>=2&&a.blast>=2}
function heroCharge(a,unit){if(a.role!==3||unit!==0||a.bullets.length>=350)return false;a.talentCharge=(a.talentCharge||0)+1;if(a.talentCharge<(a.heroEpic?10:12))return false;a.talentCharge=0;a.talentCount=(a.talentCount||0)+1;return true}
function heroTalentText(a,full=false){const t=heroTalents[a.role];if(!t)return '';const count=a.talentCount||0;let status;
 if(a.role===0)status='稀有进化已选 '+count+' 次';
 else if(a.role===1)status=a.t<(a.counterUntil||0)?'反击 '+Math.max(1,Math.ceil(a.counterUntil-a.t))+'秒':a.t<(a.counterReady||0)?'冷却 '+Math.ceil(a.counterReady-a.t)+'秒':'反击就绪';
 else if(a.role===2)status=a.fusion?'雷霆爆破已融合':'融合 '+Math.min(3,a.chain+a.blast)+'/3 · 闪电 '+a.chain+' / 爆炸 '+a.blast;
 else status='重炮蓄能 '+(a.talentCharge||0)+'/'+(a.heroEpic?10:12);
 return '天赋 · '+t.name+' · '+status+(a.heroEpic?' · '+heroEpics[a.role].name:'')+(full?' / '+t.desc+(a.role===1||a.role===3?' · 本局触发 '+count+' 次':''):'');
}
const worlds=[['失控都市','#263d4d','#657e88','#293b48'],['霓虹禁区','#201939','#ad49cb','#293050'],['深渊炼狱','#3e201e','#ff7845','#4c2929'],['异星荒原','#243c38','#83e6a1','#364b45']];
const buffs=[['攻击 +35%',s=>applyGrowth(s,'damage')],['攻速 +25%',s=>applyGrowth(s,'rate')],['弹道 +1',s=>s.shots++],['回复 35%',s=>s.hp=Math.min(s.maxHp,s.hp+s.maxHp*.35)],['生命上限 +25%',s=>{const gain=s.maxHp*.25;s.maxHp+=gain;s.hp=Math.min(s.maxHp,s.hp+gain)}],['闪电链',s=>s.chain++],['爆炸强化',s=>s.blast++],['吸血 +3%',s=>s.leech+=.03],['净化诅咒',s=>{if(s.curse){s.damage/=.92;s.curse--}else if(s.vulnerability)s.vulnerability--}],['攻击 -20%',s=>s.damage*=.8],['生命 -20%',s=>s.hp*=.8],['暴击 +15%',s=>s.crit+=.15],['护甲 +15%',s=>s.armor=Math.min(.75,s.armor+.15)],['冰冻弹',s=>s.frost++],['稀有：弹道 +3',s=>s.shots+=3]];
const weapons=[{name:'手枪',rate:1,damage:1,color:'#ffb45c',pierce:1},{name:'弓弩',rate:.9,damage:1.65,color:'#ffd66b',pierce:3},{name:'魔杖',rate:1.2,damage:1.45,color:'#c995ff',pierce:2},{name:'双枪',rate:1.6,damage:1.35,color:'#ff9848',pierce:1},{name:'霰弹枪',rate:.9,damage:3,color:'#ffce85',pierce:1},{name:'加特林',rate:2.4,damage:1.5,color:'#ff793c',pierce:2},{name:'冰霜法杖',rate:1.5,damage:2.5,color:'#70ddff',pierce:3},{name:'雷霆法杖',rate:1.7,damage:3,color:'#a5b7ff',pierce:4},{name:'激光炮',rate:2,damage:3.8,color:'#70ffca',pierce:6}];
const units=[{name:'枪械兵',weapon:null,mult:1,rate:1,color:'#65b9ee'},{name:'弓弩兵',weapon:1,mult:1.3,rate:.8,color:'#80d49b'},{name:'魔法师',weapon:2,mult:1.5,rate:1,color:'#b69aff'},{name:'重装兵',weapon:5,mult:2,rate:1.3,color:'#e8ac60'},{name:'坦克',weapon:4,mult:6,rate:.55,color:'#90a77e'},{name:'战争机甲',weapon:8,mult:10,rate:1.2,color:'#e87898'}];
// One wounded front unit per class; remaining members have full individual HP.
const unitHealth=[65,85,75,150,330,500,90,220];
units.push({name:'治疗兵',weapon:2,mult:.4,rate:.5,color:'#72ffad'},{name:'防御兵',weapon:0,mult:.65,rate:.7,color:'#8abfff'});
// Formation and world rules; default formation is neutral.
const formations=[{name:'均衡',attack:1,damage:1},{name:'进攻',attack:1.25,damage:1.15},{name:'防御',attack:.8,damage:.65}];
const worldRules=[{name:'丧尸狂潮',weather:'酸雨',spawn:1.25,enemyHp:1,enemySpeed:1},{name:'电磁干扰',weather:'雷暴',spawn:1,enemyHp:1,enemySpeed:1},{name:'深渊高温',weather:'热浪',spawn:1,enemyHp:1.15,enemySpeed:1},{name:'异星变异',weather:'孢子风暴',spawn:1,enemyHp:1.35,enemySpeed:1.12}];
// Visual formation offsets in world units; combat remains lane-based.
function formationOffset(a,i,n){let row=Math.floor(i/3),col=i%3-(Math.min(3,n-row*3)-1)/2,f=a.formation||0;return {x:col*(f===1?.58:f===2?.84:.78),z:row*(f===1?.82:f===2?.43:.62)+(f===1?Math.abs(col)*.32:0)}}
const memeBosses=[{name:'键盘暴君',color:'#66d9ef',kind:'keyboard'},{name:'暴走鸡王',color:'#ffd16b',kind:'chicken'},{name:'橘猫霸主',color:'#ff9a45',kind:'cat'},{name:'加班魔王',color:'#bd91ff',kind:'office'},{name:'篮球大师',color:'#ff794e',kind:'ball'},{name:'失控AI',color:'#75f5c4',kind:'ai'}];
const bossArtKeys={keyboard:'BossKeyboard',chicken:'BossChicken',cat:'BossCat',office:'BossOffice',ball:'BossBall',ai:'BossAI',sentinel:'BossSentinel'};
function assignBossArt(e){if(e.boss)e.bossArt=e.worldBoss?'BossWorld':bossArtKeys[e.theme]??null;return e.bossArt}
function bossTheme(e,w,i=0){if(w%20===0)return;let m=memeBosses[(Math.floor(w/5)-1+i)%memeBosses.length];e.theme=m.kind;e.themeName=m.name;e.themeColor=m.color;}
function bossBanner(a,title,subtitle){const kind=subtitle.includes('战场封锁')?'boss':subtitle.includes('奖励到账')?'victory':'combo';if(kind==='combo'&&a.banner&&a.banner.kind!=='combo'&&a.t<a.banner.until)return;a.banner={title,subtitle,kind,started:a.t,until:a.t+2.2};}
function evolutionBanner(a,route,rank){
 if(a.banner&&['boss','victory'].includes(a.banner.kind)&&a.t<a.banner.until)return;
 const r=buildRoutes[route];a.banner={title:r.name+' · '+(rank===2?'终阶进化':'初阶觉醒'),subtitle:r.perks[rank-1],kind:'evolution',color:r.color,started:a.t,until:a.t+2.2};
}
function drawBanner(){
 if(phase==='end'||!s?.banner||s.t>=s.banner.until)return;
 const b=s.banner,age=Math.max(0,s.t-(b.started??s.t-1)),remaining=b.until-s.t;
 const alpha=Math.max(0,Math.min(1,age*8,remaining*4)),w=Math.min(W-24,b.kind==='combo'?248:314),x=(W-w)/2,h=46;
 const y=Math.max(140,H*.26)-(1-alpha)*6,c=b.kind==='boss'?'#ec967f':b.kind==='victory'?'#88d5bb':b.color||'#e6be86';
 ctx.save();ctx.globalAlpha=alpha;
 const critical=b.kind==='boss'||b.kind==='victory';
 rect(x,y,w,h,critical?'#1423349c':b.kind==='combo'?'#14233430':'#14233448');
 ctx.globalAlpha=alpha*(critical?.85:.38);rect(x,y,3,h,c);rect(x+3,y+h-2,(w-3)*Math.min(1,remaining/2.2),2,c);
 ctx.globalAlpha=alpha;ctx.shadowColor='#08131e';ctx.shadowBlur=3;ctx.shadowOffsetY=1;
 ctx.textAlign='center';ctx.fillStyle=c;ctx.font=`bold ${Math.min(19,W*.048)}px system-ui`;ctx.fillText(b.title,W/2,y+19,w-20);
 ctx.font='600 11px system-ui';ctx.fillStyle='#c8dce7';ctx.fillText(b.subtitle,W/2,y+35,w-20);ctx.restore();
}
function formation(a){return formations[a.formation||0]}
function changeFormation(){if(phase!=='play'||s.t<(s.formationReady||0))return;s.formation=((s.formation||0)+1)%3;s.formationReady=s.t+3;announce('阵型：'+formation(s).name)}
function worldAttack(a){return a.world===1&&a.weatherActive?.8:1}
function updateWorld(a,dt,locked){if(a.ruleWorld!==a.world){a.ruleWorld=a.world;a.weatherClock=0;a.weatherWarn=false;a.weatherActive=false;a.weatherLane=0}if(locked){a.weatherActive=false;return}a.weatherClock+=dt;let cycle=a.weatherClock%28;if(cycle>=20&&!a.weatherWarn){a.weatherWarn=true;a.weatherLane=laneRandom();announce(worldRules[a.world].weather+'预警 · 躲避标记道路')}if(cycle<20)a.weatherWarn=false;a.weatherActive=cycle>=23; if(a.weatherActive&&Math.abs(a.x-a.weatherLane)<.45){hurtArmy(a,a.maxHp*(a.world===2?.045:.025)*dt)} }
function drawWeather(P,labelOnly=false){if(!s||!s.weatherWarn||s.enemies.some(e=>e.fixed&&!e.dead))return;let l=s.weatherLane,pts=[P(l-.45,.035),P(l+.45,.035),P(l+.45,.9),P(l-.45,.9)];if(!labelOnly){poly(pts,s.weatherActive?'#ff704840':'#ffd16b25');ctx.strokeStyle=s.weatherActive?'#ff7659':'#ffd16b';ctx.lineWidth=2;ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.stroke();}let p=P(l,.15);ctx.fillStyle='#ffe3af';ctx.font='bold 14px sans-serif';ctx.textAlign='center';ctx.fillText(worldRules[s.world].weather+(s.weatherActive?' · 危险':' · 预警'),p.x,p.y);}
function reconcileHealth(a){a.wounds??=Array(8).fill(0);a.armySnapshot??=Array(8).fill(0);for(let i=0;i<8;i++){if(!allyCount(a,i))a.wounds[i]=0;a.armySnapshot[i]=a.army[i]||0}}
function allyCount(a,i){return Math.max(0,(a.army[i]||0)-(i===0?1:0))}
const supportSeconds=20;
const supportInterval=.24;
const permanentTeam=1;
const breachZ=.045;
const gateSpawnZ=.48; // 8.4s from appearance to crossing
const gateFlowSpeed=2.4/48; // independent of road movement, including fixed boss encounters
const gateRest=3, bossGateRest=9, campaignBossGateRest=7; // longer recovery between boss gate rows
const openingGateRows=4, openingGateZ=.42, openingGateRest=1.5;
function gateTiming(a,locked,row=a.gateRows||0){
 const opening=!locked&&row<openingGateRows;
 return {z:opening?openingGateZ:gateSpawnZ,rest:locked?(a.mode==='campaign'?campaignBossGateRest:bossGateRest):opening?openingGateRest:gateRest};
}
const defenseMax=100;
function supportCount(a,type){return a.support.reduce((n,batch)=>n+(type===undefined||batch.type===type?batch.count:0),0)}
function grantSupport(a,count,type=0){
 const queued=a.supportIncoming.reduce((n,batch)=>n+batch.count,0);
 const size=Math.min(count,1000000-a.team-queued);
 if(size<1)return;
 const steps=Math.min(size,10);
 let assigned=0;
 for(let step=1;step<=steps;step++){
  const total=Math.floor(size*step/steps);
  a.supportIncoming.push({type,count:total-assigned,issuedAt:a.t,at:a.t+step*supportInterval});
  assigned=total;
 }
 a.supportIncoming.sort((left,right)=>left.at-right.at);
}
function loseSupport(a,type,count){
 for(let i=0;i<a.support.length&&count>0;){
  const batch=a.support[i];
  if(batch.type!==type){i++;continue}
  const removed=Math.min(count,batch.count);
  batch.count-=removed;count-=removed;
  if(batch.count>0)i++;
  else a.support.splice(i,1);
 }
}
// Removes one support type without touching the permanent hero.
function removeSupport(a,type,count){
 let left=Math.max(0,count);
 for(let i=0;i<a.support.length&&left>0;){
  const batch=a.support[i];
  if(batch.type!==type){i++;continue}
  const take=Math.min(left,batch.count);
  batch.count-=take;left-=take;
  a.army[type]-=take;a.team-=take;
  if(batch.count>0)i++;
  else a.support.splice(i,1);
 }
 if(left<count)reconcileHealth(a);
 return count-left;
}
// The permanent roster is the hero only; every other body is temporary support.
function trimSupport(a,count){
 let left=Math.max(0,count);
 for(let type=0;type<8&&left>0;type++){
  const take=Math.min(left,supportCount(a,type));
  if(take)left-=removeSupport(a,type,take);
 }
 a.team=Math.max(permanentTeam,a.army.reduce((x,y)=>x+y,0));
 reconcileHealth(a);
 return Math.max(0,count)-left;
}
function updateSupport(a){
 let removed=false;
 while(a.support.length&&a.support[0].until<=a.t+1e-9){
  const batch=a.support.shift();
  recordSupportLife(a,batch,'out');
  // Report evidence only: count natural expiry, not combat casualties or gate losses.
  if(isEndless(a)){const r=roundRecord(a);r.supportExpired=(r.supportExpired||0)+batch.count;r.lastSupportOut=a.t;}
  a.army[batch.type]-=batch.count;
  a.team-=batch.count;
  a.wounds[batch.type]=0;
  removed=true;
 }
 if(removed)reconcileHealth(a);
 while(a.supportIncoming.length&&a.supportIncoming[0].at<=a.t+1e-9){
  const batch=a.supportIncoming.shift(),until=batch.at+supportSeconds;
  if(until<=a.t+1e-9)continue;
  const count=Math.min(batch.count,1000000-a.team);
  if(count>0){
   recruit(a,batch.type,count);
   batch.count=count;batch.until=until;
   a.support.push(batch);recordSupportLife(a,batch,'in');
  }
 }
}
function hurtArmy(a,amount){if(!(amount>0))return;if(a.cleanBossAttempt)a.cleanBossAttempt.hit=true;a.lastImpact=a.t;amount*=formation(a).damage*buildGuard(a);reconcileHealth(a);let remaining=amount*.65,hero=amount-remaining;for(const i of [7,3,4,5,0,1,2,6]){let n=allyCount(a,i);if(!n)continue;let mitigation=i===7?.65:1,cap=unitHealth[i],incoming=remaining*mitigation,total=a.wounds[i]+incoming,k=Math.min(n,Math.floor(total/cap));a.army[i]-=k;a.team-=k;loseSupport(a,i,k);a.casualties=(a.casualties||0)+k;if(k===n){remaining=Math.max(0,(total-k*cap)/mitigation);a.wounds[i]=0}else{a.wounds[i]=total-k*cap;remaining=0}a.armySnapshot[i]=a.army[i];if(remaining<=0)break}a.hp-=hero+remaining;}
function healArmy(a,dt){reconcileHealth(a);a.healClock=(a.healClock??2)-dt;if(a.healClock>0)return;a.healClock=2;let budget=(a.army[6]||0)*18;for(let i=0;i<8;i++){let n=Math.min(a.wounds[i],budget);a.wounds[i]-=n;budget-=n}a.hp=Math.min(a.maxHp,a.hp+Math.min(budget,a.maxHp*.08));}
function syncArmy(a){let n=a.army.reduce((x,y)=>x+y,0);if(n<a.team)a.army[0]+=a.team-n;else if(n>a.team)trimSupport(a,n-a.team);a.team=a.army.reduce((x,y)=>x+y,0);reconcileHealth(a)}
function recruit(a,i,n=1){n=Math.min(n,1000000-a.team);a.army[i]+=n;a.team+=n;reconcileHealth(a)}
function mergeArmy(a){
 for(let type=0;type<5;type++){
  const temporary=supportCount(a,type);
  const promoted=Math.floor(temporary/3);
  if(!promoted)continue;
  const batch=a.support.find(item=>item.type===type&&item.count>0);
  const until=batch?batch.until:a.t+supportSeconds;
  loseSupport(a,type,promoted*3);
  a.army[type]-=promoted*3;a.army[type+1]+=promoted;a.team-=promoted*2;
  a.support.push({type:type+1,count:promoted,until});
  a.support.sort((left,right)=>left.until-right.until);
  reconcileHealth(a);
  return units[type+1].name;
 }
 return null;
}
function synergy(a,i){return i===0&&a.army[1]>0?1.15:i===2&&a.army[5]>0?1.2:i===4&&a.army[3]>0?1.15:1}
function trapRate(a){return a.trapUntil>a.t?.8:1}
function eventRate(a){return (a.officeUntil>a.t?.75:1)*(a.eventKind==='fury'&&!a.eventPaused?1.35:1)*(fusionActive(a,3)&&a.t<(a.overclockUntil||0)?1.2:1)}

// V2.4.5: bounded encounters. Same 50s opening, 10s event window, 35s recovery.
const fieldEvents=[
 {id:'surge',name:'超级怪潮',detail:'敌群增援',color:'#ffae8f'},
 {id:'hunt',name:'星晶猎手',detail:'击破稀有精英 +20金币',color:'#d4a2ff'},
 {id:'supply',name:'援军信标',detail:'援军 +2',color:'#83e6b5'},
 {id:'treasure',name:'限时宝藏',detail:'正向宝箱',color:'#ffd36a'},
 {id:'repair',name:'战地补给',detail:'回复12%最大生命（不修防线）',color:'#8ee5ff'},
 {id:'fury',name:'全军狂暴',detail:'攻速 +35%',color:'#ffb681'}
];
const eventRuns=new WeakMap();
function eventRun(a){let r=eventRuns.get(a);if(!r){r={mask:0,last:null,hunts:0,settled:false};eventRuns.set(a,r)}return r}
function eventAtlasMask(){const n=best.eventAtlas;return Number.isSafeInteger(n)&&n>=0&&n<=127?n:0}
function settleFieldEvents(a){const r=eventRun(a);if(r.settled)return;r.settled=true;const mask=r.mask|(r.hunts?64:0);if(mask)best.eventAtlas=eventAtlasMask()|mask}
function eventAvailable(a,id){
 if(id==='hunt')return a.enemies.length<MAX_ENEMIES&&!a.enemies.some(e=>e.rareHunt&&!e.dead)&&!difficulty(a.wave,Math.max(0,a.t-a.lockedTime)).rest;
 if(id==='repair')return a.hp<a.maxHp*.94;
 return true;
}
// A run-local shuffled bag prevents the same easy events dominating every match.
function chooseFieldEvent(a,roll){
 const r=eventRun(a);
 if(!r.bag?.length)r.bag=fieldEvents.map(d=>d.id);
 let pool=r.bag.filter(id=>id!==r.last&&eventAvailable(a,id));
 if(!pool.length){r.bag=fieldEvents.map(d=>d.id);pool=r.bag.filter(id=>id!==r.last&&eventAvailable(a,id))}
 const id=pool[Math.min(pool.length-1,Math.max(0,Math.floor(roll*pool.length)))];
 r.bag=r.bag.filter(x=>x!==id);return fieldEvents.find(d=>d.id===id);
}
function beginFieldEvent(a,def){
 const r=eventRun(a);a.eventKind=def.id;a.eventLeft=10;r.last=def.id;r.mask|=1<<fieldEvents.indexOf(def);
 if(def.id==='treasure'){spawnLoot(true);a.lootTimer=Math.max(a.lootTimer,8)}
 else if(def.id==='supply')grantSupport(a,2);
 else if(def.id==='repair')a.hp=Math.min(a.maxHp,a.hp+a.maxHp*.12);
 else if(def.id==='hunt'){
  const lane=laneNearest(a.x),kind=a.world===1?3:a.world===2?6:a.world===3?9:1;
  const before=a.enemies.length;enemy(false,kind,lane,.79);
  if(a.enemies.length>before){const e=a.enemies.at(-1);if(!e.elite){e.hp*=2.2;e.max*=2.2;e.shield*=2.2;e.shieldMax*=2.2}e.elite=true;e.rareHunt=true;e.themeColor='#e6a4ff';e.themeName='星晶猎手';e.blinkReady=a.t+.65}
 }
 announce(def.name+' · '+def.detail);
}
function updateBattleEvent(a,dt,locked){
 a.eventPaused=locked;if(locked)return;
 if(a.eventKind){a.eventLeft-=dt;if(a.eventLeft<=0){a.eventKind=null;a.eventWait=28+Math.random()*14;}}
 else{a.eventWait=(a.eventWait??(40+Math.random()*15))-dt;if(a.eventWait<=0)beginFieldEvent(a,chooseFieldEvent(a,Math.random()));}
}
function fieldEventKill(a,e){
 if(!e.rareHunt||e.huntRewarded)return;
 e.huntRewarded=true;eventRun(a).hunts++;earnCoins(a,20);announce('星晶猎手击破 · +20金币');sound('rewardUpgrade',e.lane,e.z);
}
function refreshFieldHUD(a){
 const el=$('fieldEvent'),d=fieldEvents.find(e=>e.id===a.eventKind);
 el.hidden=phase!=='play'||!d;
 if(d){el.style.color=d.color;el.textContent=d.name+' · '+(a.eventPaused?'首领战暂停':Math.max(0,Math.ceil(a.eventLeft))+'秒')+' · '+d.detail}
 else el.textContent='';
}
function fieldAtlasLines(){const mask=eventAtlasMask();return fieldEvents.map((d,i)=>mask&(1<<i)?'✓ '+d.name+' · '+d.detail:'？ 未发现战场事件 '+(i+1)).concat(mask&64?'✓ 星晶猎手 · 已击破':'？ 稀有遭遇 · 尚未击破')}
function recordCombo(a){a.combo=a.t-(a.lastKill??-100)<=2.5?(a.combo||0)+1:1;a.lastKill=a.t;a.peakCombo=Math.max(a.peakCombo||0,a.combo);if([10,25,50,100,200,500,1000].includes(a.combo)){bossBanner(a,a.combo+' 连杀','火力全开');sound('combo'+a.combo);recordCombatMilestone(a,'combo','#ffd36a');}}
// Ultimate powers are gated by equipment and use bounded area attacks.
function ultimateKind(a){return a.weapon===8&&a.chain>=2&&a.quality>=3?'orbital':a.weapon===2&&a.chain>=1&&a.flame>=1&&a.frost>=1?'void':null}
function vehiclePower(a,i){return i===4&&a.army[4]>=3?1.6:i===5&&a.army[5]>=3?1.8:1}
function mutateEnemy(e,type){if(e.boss||e.nest||e.small||e.mutation)return false;e.mutation=type;if(type==='巨型'){e.hp*=2.5;e.max*=2.5;e.hitWidth=.58}else if(type==='狂暴'){e.speedBoost=1.55}else if(type==='晶化'){e.shield=(e.shield||0)+e.max*.6;e.shieldMax=e.shield}return true}
function updateUltimate(a,dt){let kind=ultimateKind(a);if(!kind)return;a.ultimateWait=Math.max(0,(a.ultimateWait??4)-dt);if(a.ultimateWait>0)return;let targets=a.enemies.filter(e=>!e.dead&&Math.abs(e.lane-a.x)<(e.hitWidth??.65)).sort((x,y)=>x.z-y.z);if(!targets.length)return;let target=targets[0],power=armyDps(a)*(kind==='orbital'?1.8:1.25),radius=kind==='orbital'?.2:.28;let victims=a.enemies.filter(e=>!e.dead&&Math.abs(e.z-target.z)<radius&&Math.abs(e.lane-target.lane)<(kind==='orbital'?1.1:1.7)).slice(0,24);a.ultimateWait=kind==='orbital'?8:6;a.ultimateFlash={kind,lane:target.lane,z:target.z,until:a.t+.65};for(let e of victims){damage(e,power);if(kind==='void'&&!e.dead)e.slow=2}burst(target.lane,target.z,kind==='orbital'?'#8affee':'#bb85ff',28);announce(kind==='orbital'?'轨道歼灭炮！':'虚空黑洞！')}
function drawUltimate(P){let f=s?.ultimateFlash;if(!f||f.until<=s.t)return;let p=P(f.lane,f.z),r=Math.max(16,85*p.k),alpha=(f.until-s.t)/.65;ctx.save();ctx.globalAlpha=alpha;let c=f.kind==='orbital'?'#8affee':'#bb85ff';ctx.strokeStyle=c;ctx.lineWidth=4;for(let i=0;i<3;i++){ctx.beginPath();ctx.ellipse(p.x,p.y,r*(1+i*.35),r*.38*(1+i*.35),0,0,Math.PI*2);ctx.stroke()}if(f.kind==='orbital'){ctx.fillStyle='#baffee88';ctx.fillRect(p.x-r*.22,0,r*.44,p.y);ctx.fillStyle='#ffffff';ctx.fillRect(p.x-3,0,6,p.y)}else{circle(p.x,p.y-r*.35,r*.42,'#24113c');ctx.strokeStyle='#d8b5ff';ctx.beginPath();ctx.arc(p.x,p.y-r*.35,r*.5,s.t*9,s.t*9+4.8);ctx.stroke()}ctx.restore()}
function armyDps(a){return a.army.reduce((sum,n,i)=>{let u=units[i],w=weapons[u.weapon??a.weapon];return sum+n*u.mult*w.damage*synergy(a,i)*vehiclePower(a,i)*Math.min(30,a.rate*w.rate*u.rate*eventRate(a))*trapRate(a)},0)*a.damage*buildDirect(a)*buildArmyPower(a)*heroFirePower(a)*formation(a).attack*worldAttack(a)*a.shots*(1+.12*a.weaponLevel)*qualities[a.quality][1]}
const negative=new Set([9,10]);
function addBuff(name,fn,bad=false){const id=buffs.length;if(bad)negative.add(id);buffs.push([name,fn]);return id}
const supportGates=new Set([
 addBuff('人数 +3',a=>grantSupport(a,3)),
 addBuff('人数 +5',a=>grantSupport(a,5)),
 addBuff('人数 ×2',a=>grantSupport(a,a.team)),
]);
// Only repeated positive gates diminish; negative gates and level-up remain unchanged.
function growthPercent(a,key){return Math.max(key==='damage'?10:8,Math.round((key==='damage'?35:25)/(1+.28*(a?.growth?.[key]||0))))}
function applyGrowth(a,key){a[key]*=1+growthPercent(a,key)/100;a.growth??={};a.growth[key]=(a.growth[key]||0)+1}
function gateTitle(id){return (id===0?'攻击 +'+growthPercent(s,'damage')+'%':id===1?'攻速 +'+growthPercent(s,'rate')+'%':buffs[id][0])+(supportGates.has(id)?' / 支援 '+supportSeconds+'秒':'')}
addBuff('人数 -2',s=>trimSupport(s,2),true);addBuff('人数 ÷2',s=>trimSupport(s,s.team-Math.max(1,Math.floor(s.team/2))),true);addBuff('攻速 -25%',s=>s.rate*=.75,true);addBuff('火焰弹',s=>{s.flame++;s.element='fire'});addBuff('冰霜弹',s=>{s.frost++;s.element='ice'});addBuff('雷电弹',s=>{s.chain++;s.element='lightning'});addBuff('武器进阶',s=>{s.weapon=Math.min(8,s.weapon+1);s.weaponLevel++});for(let i of [1,2,3,4,5,6,7,8])addBuff(weapons[i].name,s=>{s.weapon=i;s.weaponLevel++});
for(const [type,count] of [[1,3],[2,3],[3,2],[4,1],[5,1]])supportGates.add(addBuff((type===5?'机甲':units[type].name)+' +'+count,a=>grantSupport(a,count,type)));
addBuff('兵种合成',a=>{syncArmy(a);if(!mergeArmy(a))grantSupport(a,1,1)});
addBuff('金币 +50',a=>earnCoins(a,50));
const cursed=new Set();
function curse(name,fn){const id=addBuff(name,fn,true);cursed.add(id);return id}
curse('人数 -5',a=>trimSupport(a,5));
curse('人数 -50%',a=>trimSupport(a,Math.floor(a.team*.5)));
curse('人数 -75%',a=>trimSupport(a,Math.floor(a.team*.75)));
curse('攻击 -35%',a=>a.damage*=.65);curse('攻击 -50%',a=>a.damage*=.5);curse('攻速 -40%',a=>a.rate*=.6);curse('武器降级',a=>{a.weapon=Math.max(0,a.weapon-1);a.weaponLevel=Math.max(0,a.weaponLevel-1)});curse('品质降级',a=>a.quality=Math.max(0,a.quality-1));curse('生命 -40%',a=>a.hp*=.6);curse('弹道 -2',a=>a.shots=Math.max(1,a.shots-2));curse('高级兵种损失',a=>{for(let i=7;i>0;i--)if(removeSupport(a,i,1))return;trimSupport(a,1)});curse('怪物狂暴 12秒',a=>a.rageUntil=a.t+12);
curse('永久诅咒：攻击 -8%',a=>{a.curse=(a.curse||0)+1;a.damage*=.92});
curse('永久诅咒：受伤 +8%',a=>{a.vulnerability=(a.vulnerability||0)+1});
supportGates.add(addBuff('治疗兵 +2',a=>grantSupport(a,2,6)));supportGates.add(addBuff('防御兵 +2',a=>grantSupport(a,2,7)));
addBuff('军团治疗',a=>{reconcileHealth(a);a.wounds.fill(0);a.hp=Math.min(a.maxHp,a.hp+a.maxHp*.2)});
// Tradeoffs are voluntary, never purifiable or offered as the two safe choices.
addBuff('武器等级 +1',a=>a.weaponLevel++);
const riskGates=new Set([
 addBuff('当前生命 -25% / 攻击 +40%',a=>{a.hp*=.75;a.damage*=1.4}),
 addBuff('攻速 -15% / 弹道 +2',a=>{a.rate*=.85;a.shots+=2}),
 addBuff('当前生命 -20% / 援军 +8 / 支援 20秒',a=>{a.hp*=.8;grantSupport(a,8)})
]);
const riskRoutes=new Map([...riskGates].map((id,i)=>[id,i===2?3:0]));
// V2.4: run-local build tracks. Gate effects remain intact; milestones are non-compounding.
const buildRoutes=[
 {name:'极限火力',short:'火力',color:'#ffd36a',gates:['攻击 +35%','攻速 +25%','弹道 +1','暴击 +15%','稀有：弹道 +3','武器进阶'],perks:['直射伤害 +12%','直射伤害 +25%']},
 {name:'雷霆连锁',short:'雷霆',color:'#bfadff',gates:['闪电链','雷电弹','爆炸强化'],perks:['连锁/爆炸附伤 +15%（受原上限限制）','连锁/爆炸附伤 +30%（受原上限限制）']},
 {name:'绝对零度',short:'冰霜',color:'#8ee5ff',gates:['冰冻弹','冰霜弹'],perks:['直击减速2秒；已减速非固定首领目标的直击伤害 +10%','直击减速2.5秒；已减速非固定首领目标的直击伤害 +18%']},
 {name:'军团统帅',short:'军团',color:'#83e6b5',gates:[],perks:['支援光幕额外枪械兵 +1；实际援军在场全军伤害 +12%','支援光幕额外枪械兵 +2；实际援军在场全军伤害 +22%']},
 {name:'不灭堡垒',short:'堡垒',color:'#78d5c9',gates:['生命上限 +25%','护甲 +15%','吸血 +3%','回复 35%'],perks:['实际战斗承伤 -10%','实际战斗承伤 -20%']},
 {name:'虚空湮灭',short:'虚空',color:'#d4a2ff',gates:['火焰弹','武器等级 +1'],perks:['直击触发虚空脉冲：40%伤害、最多4敌、冷却4秒','直击触发虚空脉冲：60%伤害、最多6敌、冷却3秒']}
];
const rareEvolutionGates=new Map(buildRoutes.map((r,i)=>[addBuff('稀有进化：'+r.short+' +2',()=>{}),i]));
// Alpha 8: optional mysteries use a single special slot; no changes to normal gate IDs.
const mysteryGates=new Map([
 [addBuff('命运之门 / 虚空超频觉醒',a=>acceptMystery(a,'fusion')),'fusion'],
 [addBuff('星界试炼 / 12秒击杀6敌',a=>acceptMystery(a,'trial')),'trial'],
 [addBuff('秘境之门 / 通关追加首领',a=>acceptMystery(a,'boss')),'boss']
]);
function mysteryEligible(a,type){
 if(!a||a.hp<a.maxHp*.35||(a.gateRows||0)<5)return false;
 if(type==='fusion')return !a.secretFusion&&(fusionMaskFor(a)&9)===9;
 if(type==='trial')return !a.mysteryTrial&&(a.mode==='endless'||a.wave<5&&a.t-a.lockedTime<=68)&&!a.enemies?.some(e=>e.fixed&&!e.dead);
 return a.mode==='campaign'&&a.wave<5&&!a.hiddenAccepted&&a.hp>=a.maxHp*.5&&a.defense>=60&&a.buildPoints?.some(p=>p===4)&&!a.enemies?.some(e=>e.fixed&&!e.dead);
}
function mysteryOffer(a,row,roll){
 const eligible=type=>mysteryEligible(a,type);
 const type=eligible('fusion')?'fusion':eligible('boss')&&(row===6||roll<.10)?'boss':eligible('trial')&&(eligible('boss')?roll>=.10&&roll<.35:roll<.25)?'trial':null;
 return type?[...mysteryGates].find(([,v])=>v===type)[0]:null;
}
function acceptMystery(a,type){
 // Offers remain valid at crossing even if health changes; recheck only structural prerequisites.
 if(type==='fusion'&&!a.secretFusion&&(fusionMaskFor(a)&9)===9){a.secretFusion=true;sound('fusion4');recordCombatMilestone(a,'fusion','#e9a9ff');const b=a.banner;if(!b||!['boss','victory'].includes(b.kind)||a.t>=b.until)a.banner={title:'隐藏进化 · 虚空超频',subtitle:'超频时脉冲伤害与范围强化',kind:'evolution',color:'#e9a9ff',started:a.t,until:a.t+2.2};return true}
 if(type==='trial'&&!a.mysteryTrial){a.mysteryTrial={left:12,kills:0,status:'active'};return true}
 if(type==='boss'&&a.mode==='campaign'&&!a.hiddenAccepted&&!a.hiddenStarted){a.hiddenAccepted=true;return true}
 return false;
}
function mysteryText(a){
 const t=a.mysteryTrial,parts=[];
 if(a.secretFusion)parts.push('隐藏融合 · 虚空超频');
 if(t)parts.push(t.status==='active'?`星界试炼 ${t.kills}/6 · ${Math.ceil(t.left)}秒`:t.status==='won'?'星界试炼完成':'星界试炼结束');
 if(a.hiddenAccepted)parts.push(a.hiddenDefeated?'秘境守望者已击破':a.hiddenStarted?'秘境守望者交战中':'已接受追加首领挑战');
 return parts.join(' / ');
}
function updateMysteryTrial(a,dt,locked){const t=a.mysteryTrial;if(!t||t.status!=='active'||locked)return;t.left=Math.max(0,t.left-dt);if(t.left<=0){t.status='expired';announce('星界试炼结束 · 未达成');}}
function mysteryKill(a,e){const t=a.mysteryTrial;if(!t||t.status!=='active'||e.boss||e.nest||a.enemies.some(o=>o.fixed&&!o.dead))return;if(++t.kills>=6){t.status='won';earnCoins(a,30);grantSupport(a,6);announce('星界试炼完成 · 30金币 / 援军+6（20秒）');}}
function startHiddenBoss(a){
 if(!a.hiddenAccepted||a.hiddenStarted)return false;
 a.hiddenStarted=true;enemy(true,8,laneCenter,1.02,false,true,false);const e=a.enemies.at(-1);
 e.hiddenBoss=true;e.theme='sentinel';e.themeName='秘境守望者';e.themeColor='#d4a2ff';e.variant=1;e.hp=e.max*=.90;e.siegeGuard={at:null,budget:0};e.skillTimer=1.5;assignBossArt(e);
 bossBanner(a,'秘境守望者','隐藏首领降临 · 战场封锁');sound('bossIntro');announce('命运之门开启 · 击破秘境守望者');return true;
}
const isSupportBuildGate=id=>supportGates.has(id)||riskRoutes.get(id)===3;
const buildGateRoute=buffs.map(([name],id)=>rareEvolutionGates.get(id)??riskRoutes.get(id)??(supportGates.has(id)?3:buildRoutes.findIndex(r=>r.gates.includes(name))));
const buildGatePools=buildRoutes.map((_,i)=>buildGateRoute.flatMap((r,id)=>r===i&&!riskGates.has(id)&&!rareEvolutionGates.has(id)?[id]:[]));
function buildRank(a,i){const n=a.buildPoints?.[i]||0;return n>=4?2:n>=2?1:0}
function buildDirect(a){const rank=buildRank(a,0);return (rank===2?1.25:rank===1?1.12:1)*(blinkBuff(a,0)?1.12:1)}
function buildArmyPower(a){const rank=buildRank(a,3);return a.team>1?(rank===2?1.22:rank===1?1.12:1):1}
function buildChain(a){const rank=buildRank(a,1);return (rank===2?1.30:rank===1?1.15:1)*(blinkBuff(a,1)?1.15:1)}
function buildFrostPower(a,e){const rank=buildRank(a,2);return e.slow>0&&!e.fixed?(rank===2?1.18:rank===1?1.10:1):1}
function buildSlow(a,b){const rank=buildRank(a,2);return rank?1.5+rank*.5:b.element==='ice'||b.weapon===6?1.5:0}
// Cross-build evolutions: one completed route and one awakened route. All are run-local.
const fusionRecipes=[
 {name:'虚空歼灭炮',routes:[0,5],color:'#d4a2ff',desc:'虚空脉冲伤害 +20个百分点，纵深半径 .16→.20'},
 {name:'冰雷天劫',routes:[1,2],color:'#8ee5ff',desc:'直击已减速目标：35%弹道伤害扩散至最多3敌，减速1.5秒，冷却3秒'},
 {name:'钢铁洪流',routes:[3,4],color:'#83e6b5',desc:'实际援军在场时，全军战斗承伤额外降低10%'},
 {name:'超频风暴',routes:[0,1],color:'#ffd36a',desc:'实际连锁附伤命中后，攻速+20%持续2.5秒，冷却6秒'}
];
function fusionMaskFor(a,route=-1,next=0){
 const p=a.buildPoints||[];let mask=0;
 for(let i=0;i<fusionRecipes.length;i++){const [x,y]=fusionRecipes[i].routes,u=x===route?next:p[x]||0,v=y===route?next:p[y]||0;if(Math.min(u,v)>=2&&Math.max(u,v)>=4)mask|=1<<i;}
 return mask;
}
function fusionActive(a,i){return Boolean((a.fusionMask||0)&(1<<i))}
function fusionSummary(a,full=false){const active=fusionRecipes.filter((_,i)=>fusionActive(a,i));
 if(!active.length)return '';
 return '融合 · '+active.map(r=>r.name+(full?'：'+r.desc:r===fusionRecipes[3]&&a.t<(a.overclockUntil||0)?'（超频中）':'')).join(full?' / ':' · ');
}
function unlockFusions(a){const mask=fusionMaskFor(a),fresh=mask&~(a.fusionMask||0);a.fusionMask=mask;if(!fresh)return '';
 a.firstFusionAt??=a.t;for(let i=0;i<fusionRecipes.length;i++)if(fresh&(1<<i))sound('fusion'+i);const unlocked=fusionRecipes.filter((_,i)=>fresh&(1<<i));const r=unlocked[0],names=unlocked.map(x=>x.name).join('、');recordCombatMilestone(a,'fusion',r.color);
 if(!a.banner||!['boss','victory'].includes(a.banner.kind)||a.t>=a.banner.until)a.banner={title:'融合觉醒 · '+names,subtitle:r.desc,kind:'evolution',color:r.color,started:a.t,until:a.t+2.2};
 return '融合觉醒：'+names;
}
function buildGuard(a){const rank=buildRank(a,4);return (rank===2?.8:rank===1?.9:1)*(fusionActive(a,2)&&a.team>1?.9:1)*(blinkBuff(a,4)?.85:1)}
// Only existing chain hits activate overclock; no recursive activation or duration refresh.
function fusionOverclock(a){if(!fusionActive(a,3)||phase!=='play'||a.t<(a.overclockReady||0))return false;a.overclockUntil=a.t+2.5;a.overclockReady=a.t+6;return true}
function fusionIceStorm(a,target,b,wasSlowed){
 if(!wasSlowed||!fusionActive(a,1)||phase!=='play'||a.t<(a.iceStormReady||0))return 0;
 let count=0;const limit=a.enemies.length;
 for(let i=0;i<limit;i++){const e=a.enemies[i];if(e===target||e.dead||Math.abs(e.z-target.z)>.16||Math.abs(e.lane-target.lane)>1.05)continue;
  if(!count){a.iceStormReady=a.t+3;pushElementalProc(effects,{a:target.lane,z:target.z,life:.3,ring:true,style:'iceStorm',color:'#8ee5ff'});burst(target.lane,target.z,'#8ee5ff',8);}
  count++;damage(e,b.damage*(a.role===2&&a.heroEpic?.42:.35));if(!e.dead)e.slow=Math.max(e.slow||0,1.5);if(count>=3||phase!=='play')break;
 }
 return count;
}
// Global cooldown for the whole army; no recursive proc from secondary attacks.
function buildVoidPulse(a,target,b){
 const rank=buildRank(a,5);if(!rank||a.t<(a.voidReady||0)||phase!=='play')return 0;
 const fused=fusionActive(a,0),secret=a.secretFusion&&a.t<(a.overclockUntil||0),radius=secret?.24:fused?.20:.16,power=(rank===2?.6:.4)+(fused?.2:0)+(secret?.25:0);
 let remaining=rank===2?6:4,count=0;
 for(const e of a.enemies){if(e.dead||Math.abs(e.z-target.z)>radius||Math.abs(e.lane-target.lane)>1.05)continue;
  if(!count){a.voidReady=a.t+(rank===2?3:4)*(a.role===0&&a.heroEpic?.85:1);pushElementalProc(effects,{a:target.lane,z:target.z,life:.3,ring:true,style:secret?'voidSecret':fused?'voidFusion':'void',color:secret?'#f0c5ff':'#d4a2ff'});burst(target.lane,target.z,secret?'#f0c5ff':'#d4a2ff',12);}
  count++;damage(e,b.damage*power);if(--remaining===0||phase!=='play')break;
 }
 return count;
}
function buildLabel(a,i){const p=a.buildPoints?.[i]||0;return `${buildRoutes[i].short} ${p}/4`}
function buildSummary(a,full=false){
 const points=a.buildPoints||[],active=buildRoutes.map((r,i)=>({r,i,p:points[i]||0})).filter(x=>x.p>0).sort((a,b)=>b.p-a.p||a.i-b.i);
 if(!active.length)return full?'尚未构筑流派 · 选择带流派标记的光幕开始成长':'流派 · 尚未构筑';
 const fused=fusionSummary(a,full);
 if(full)return active.map(({r,i,p})=>`${r.name} ${p}/4 · ${p>=2?r.perks[buildRank(a,i)-1]:'再选1次解锁'}${p===2||p===3?' · 距进化 '+(4-p)+' 次':''}`).join(' / ')+(fused?' / '+fused:'')+(blinkRoute(a)>=0?' / 闪现专精：'+blinkSpecials[blinkRoute(a)]:'');
 return '流派 · '+active.map(({i,p})=>buildLabel(a,i)+(p===4?' ✓':'')).join(' · ')+(fused?' / '+fused:'');
}
function applyBuildGate(a,id){
 const route=buildGateRoute[id];if(route==null||route<0)return '';
 a.buildPoints??=buildRoutes.map(()=>0);const old=a.buildPoints[route]||0;a.buildPoints[route]=Math.min(4,old+(rareEvolutionGates.has(id)?2:1));
 if(a.role===0&&rareEvolutionGates.has(id))a.talentCount=(a.talentCount||0)+1;
 const rank=buildRank(a,route);
 if(isSupportBuildGate(id)&&rank>0)grantSupport(a,rank);
 if((old<2&&rank===1)||(old<4&&rank===2)){
  if(old<2)a.firstAwakenAt??=a.t;
  if(rank===2){a.firstEvolutionAt??=a.t;a.blinkRouteLock??=route;}
  evolutionBanner(a,route,rank);
  const fusion=unlockFusions(a);sound((rank===2?'evolve':'awaken')+route);recordCombatMilestone(a,'evolution',buildRoutes[route].color);return fusion||`流派进化：${buildRoutes[route].name} · ${buildRoutes[route].perks[rank-1]}`;
 }
 return unlockFusions(a);
}
function gateDisplayTitle(id){if(mysteryGates.has(id))return gateTitle(id)+({fusion:' / 超频时脉冲强化',trial:' / 30金币+6援军',boss:' / 须击破才算通关'}[mysteryGates.get(id)]);const route=buildGateRoute[id],title=riskGates.has(id)?gateTitle(id).replace(' / 支援 20秒','（20秒）'):gateTitle(id);if(route==null||route<0)return title;const p=s.buildPoints?.[route]||0,next=Math.min(4,p+(rareEvolutionGates.has(id)?2:1)),rank=next>=4?2:next>=2?1:0;return title+' / '+(riskGates.has(id)?'契约 · ':'')+buildRoutes[route].short+' '+next+'/4'+((p<2&&next>=2)||(p<4&&next>=4)?' 进化':'')+(isSupportBuildGate(id)&&rank>0?' 援军+'+rank:'')+fusionGateHint(s,route,next)}
// Beta 1: bounded descriptor cache. Live growth, purification and fusion predictions stay accurate.
const gatePresentationCache=new Map();
function gatePresentation(id){
 const points=s?.buildPoints||[],key=(points.join(',')+'|'+(id===0?growthPercent(s,'damage'):id===1?growthPercent(s,'rate'):0));
 const cached=gatePresentationCache.get(id);if(cached?.key===key)return cached;
 const rows=[],line=(text,kind='detail')=>({text:gateLabel(text),kind});
 const mystery=mysteryGates.get(id),risk=riskGates.has(id),route=buildGateRoute[id];
 if(mystery){
  // Preserve trial time/target, reward and mandatory hidden-boss condition.
  const entries={fusion:['虚空超频','超频时强化脉冲'],trial:['12秒击杀6敌','30金币 +6援军'],boss:['追加首领','须击破才算通关']}[mystery];
  rows.push(line(entries[0],'main'),line(entries[1],mystery==='boss'?'cost':'detail'));
 }else if(risk){
  const parts=buffs[id][0].split(' / ');rows.push(line(parts[1],'main'),line(parts[0],'cost'));
 }else if(rareEvolutionGates.has(id)){
  rows.push(line(buildRoutes[route].short+' +2','main'));
 }else{
  gateLines(gateTitle(id)).filter(text=>!/^支援\s*20秒$/.test(text)).forEach((text,i)=>rows.push({text,kind:i===0?'main':negative.has(id)?'cost':'detail'}));
 }
 const compact=rows.slice(),full=rows.slice();
 if(route>=0){
  const p=points[route]||0,next=Math.min(4,p+(rareEvolutionGates.has(id)?2:1)),rank=next>=4?2:next>=2?1:0;
  // Total count includes the route bonus; do not repeat support duration or split counts.
  if(isSupportBuildGate(id)&&rank>0){
   const main=rows[0],match=main.text.match(/\+(\d+)$/);
   if(match&&/^(人数|援军)/.test(main.text)){const total=line(main.text.replace(/\+\d+$/,'+'+(Number(match[1])+rank)),'main');full[0]=compact[0]=total}
   else {const extra=line('枪械兵 +'+rank,'detail');full.push(extra);compact.push(extra)}
  }
  const milestone=p<4&&next===4?'进化':p<2&&next>=2?'觉醒':'';
  const mask=fusionMaskFor(s,route,next)&~fusionMaskFor(s);
  // Routine progress is already in the HUD. Only surface milestones/fusions, never more than one extra row.
  if(mask){const names=fusionRecipes.filter((_,i)=>mask&(1<<i)).map(r=>r.name);full.push(line(names.length===1?names[0]:names[0]+' 等','fusion'));compact.push(line('可融合','fusion'))}
  else if(milestone){const progress=line(buildRoutes[route].short+' '+milestone,'route');full.push(progress);compact.push(progress)}
 }
 const result={key,full,compact,color:gateColor(id),risk};gatePresentationCache.set(id,result);return result;
}
function fusionGateHint(a,route,next){const fresh=fusionMaskFor(a,route,next)&~fusionMaskFor(a);if(!fresh)return '';const names=fusionRecipes.filter((_,i)=>fresh&(1<<i)).map(r=>r.name);return ' / 融合：'+names.join('、')}
// V2.7.1: four-lane challenge rows, bounded frequency and real existing penalties.
function debuffGateIds(a,row,locked){
 if(locked||row<6||row%7!==6)return null;
 const basic=Object.keys(conversions).map(Number).filter(id=>negative.has(id)&&!cursed.has(id)&&meaningfulGate(a,id));
 const heavy=[...cursed].filter(id=>['攻击 -35%','攻速 -40%','生命 -40%','武器降级','品质降级','弹道 -2'].includes(buffs[id][0])&&meaningfulGate(a,id));
 const pick=pool=>pool.splice(Math.floor(Math.random()*pool.length),1)[0];
 if(basic.length<2||heavy.length<2)return null;
 const ids=[pick(basic),pick(basic),pick(heavy),pick(heavy)];
 for(let i=ids.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]]}
 return ids;
}
function debuffGateStatus(g){
 if(!g.debuffRow||g.used)return null;
 const left=g.ids.filter(id=>negative.has(id)).length,cleanable=g.ids.filter(id=>negative.has(id)&&!cursed.has(id)).length;
 return {left,cleanable,text:left===g.ids.length?'全负面光幕 · 射击净化 '+cleanable+' 道':left?'危机光幕 · 已净化 '+(g.ids.length-left)+' 道':'危机解除'};
}
// Two distinct safe paths plus one tactical choice. Special offers only occupy the third slot.
function evolutionGateIds(a){
 const row=a.gateRows||0,n=buildRoutes.length;
 if(!row)return [0,[...supportGates][1],5,1];
 const order=buildRoutes.map((_,i)=>i).sort((x,y)=>(a.buildPoints?.[y]||0)-(a.buildPoints?.[x]||0)||((x+n-row%n)%n)-((y+n-row%n)%n));
 const unfinished=order.filter(i=>(a.buildPoints?.[i]||0)<4),first=unfinished[0]??order[0];
 const candidates=Array.from({length:n},(_,i)=>(row+i)%n).filter(i=>i!==first&&(a.buildPoints?.[i]||0)<4);
 // Keep the leading route; the other safe gate can help complete a nearly ready combination.
 const currentMask=fusionMaskFor(a),nearFusion=row>=3?candidates.find(i=>fusionMaskFor(a,i,Math.min(4,(a.buildPoints?.[i]||0)+1))&~currentMask):undefined;
 const focus=fusionRecipes[a.researchRecipe]?.routes;const research=candidates.find(i=>focus?.includes(i));
 const alternate=nearFusion??research??candidates[0]??((first+1)%n);
 const choose=pool=>pool[Math.floor(Math.random()*pool.length)];
 function pick(route){let pool=buildGatePools[route].filter(id=>meaningfulGate(a,id));
  if(route===1){const wanted=a.chain<=a.blast?[5,buffs.findIndex(b=>b[0]==='雷电弹')]:[6];const eligible=pool.filter(id=>wanted.includes(id));if(eligible.length)pool=eligible;}
  return choose(pool);
 }
 const result=[pick(first),pick(alternate)];
 const allowed=id=>!result.includes(id)&&meaningfulGate(a,id);
 const normal=id=>!negative.has(id)&&!riskGates.has(id)&&!rareEvolutionGates.has(id)&&!mysteryGates.has(id);
 const roll=row>=3?Math.random():1,mystery=mysteryOffer(a,row,roll);
 const rare=[...rareEvolutionGates.keys()].filter(allowed),risk=[...riskGates].filter(allowed),bad=[...negative].filter(allowed);
 const good=buffs.map((_,i)=>i).filter(id=>allowed(id)&&normal(id));
 let third;
 if(row===1&&allowed(buildGatePools[0].at(-1)))third=buildGatePools[0].at(-1);
 else if(a.hp<a.maxHp*.35&&allowed(3))third=3;
 else if(a.role===0&&row>=3&&row%3===0&&rare.length)third=choose(rare);
 else if(mystery!=null)third=mystery;
 else if(roll<.20&&rare.length)third=choose(rare);
 else if(roll>=.20&&roll<.55&&risk.length)third=choose(risk);
 else if(roll>=.55&&roll<(a.wave<5?.70:.75)&&bad.length)third=choose(bad);
 else third=choose(good);
 result.push(third);
 {
  const extra=good.filter(id=>!result.includes(id)),special=row>=4&&row%4===0;
  // Always retain the two route choices; vary only the fourth slot.
  const variants=special?(row%8===4?risk:rare).filter(id=>!result.includes(id)):[];
  result.push(choose(variants.length?variants:extra.length?extra:[0,1,3,5].filter(id=>!result.includes(id))))
 }
 for(let i=result.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[result[i],result[j]]=[result[j],result[i]];}
 return result;
}
const qualities=[['普通',1,'#b9c6d4'],['稀有',1.25,'#69baff'],['史诗',1.6,'#bf8aff'],['传说',2.1,'#ffd36a'],['神话',3,'#ff729d']];

// V2.4.4: presentation only; capture actual rewards and starting historical record.
const growthFeedback=new WeakMap();
function growthState(a){let r=growthFeedback.get(a);if(!r){r={baseline:Math.max(0,Number(best.kills)||0),baselineLevel:Math.max(0,Number(best.level)||0),record:false,reward:null};growthFeedback.set(a,r)}return r}
function showGrowthReward(a,o,oldQuality,oldWeapon){
 const q=qualities[a.quality],upgrade=a.quality>oldQuality,legend=upgrade&&a.quality>=3;
 const title=o.trap?'陷阱触发':o.rescue?'救援成功':legend?q[0]+'武器觉醒':upgrade?'品质跃迁 · '+q[0]:'武器强化';
 const detail=o.trap?'攻速 −20% / 6秒':o.rescue?'援军 +3':q[0]+' '+weapons[a.weapon].name+' +'+a.weaponLevel+(a.weapon!==oldWeapon?' · 新武器':'')+(upgrade?' · '+qualities[oldQuality][0]+' → '+q[0]:'');
 const color=o.trap?'#ff657c':o.rescue?'#83e6b5':q[2],r=growthState(a),priority=legend?3:upgrade&&!o.trap&&!o.rescue?2:1;
 const duration=legend?2.2:upgrade&&!o.trap&&!o.rescue?1.8:1.45,old=r.reward;
 // Traps remain explicit in the original notice, and cannot falsely show a quality gain.
 if(!old||a.t>=old.until||priority>=old.priority)r.reward={at:a.t,until:a.t+duration,title,detail,color,priority,style:legend?'legend':o.trap?'trap':o.rescue?'rescue':'reward',lane:o.lane,z:o.z};
 sound(o.trap?'hurt':o.rescue?'reward0':legend?'rewardLegend':upgrade?'rewardUpgrade':'reward0',o.lane,o.z);
}
function recordGrowthBest(a){
 const r=growthState(a);
 if(r.record||r.baseline<=0||a.kills<=r.baseline)return;
 r.record=true;
 // Never replace an active legendary reveal.
 if(!r.reward||a.t>=r.reward.until||r.reward.priority<3)r.reward={at:a.t,until:a.t+1.8,title:'个人击杀纪录突破',detail:a.kills+' 击杀 · 超过 '+r.baseline,color:'#ffd36a',priority:2,style:'record',lane:a.x,z:.075};
 sound('rewardUpgrade');recordCombatMilestone(a,'combo','#ffd36a');
}
function growthHint(a){
 const p=a.buildPoints||[];
 if(!a.secretFusion&&(fusionMaskFor(a)&9)===9)return '秘境共鸣 · 留意命运之门';
 for(const [i,f] of fusionRecipes.entries()){
  if(fusionActive(a,i))continue;const [x,y]=f.routes;
  if((p[x]||0)>=4&&(p[y]||0)===1)return buildRoutes[y].short+' 再选1次 · '+f.name;
  if((p[y]||0)>=4&&(p[x]||0)===1)return buildRoutes[x].short+' 再选1次 · '+f.name;
  if((p[x]||0)===3&&(p[y]||0)>=2)return buildRoutes[x].short+' 再选1次 · '+f.name;
  if((p[y]||0)===3&&(p[x]||0)>=2)return buildRoutes[y].short+' 再选1次 · '+f.name;
 }
 const i=p.indexOf(3),j=p.indexOf(1);
 return i>=0?buildRoutes[i].short+' · 再选1次进化':j>=0?buildRoutes[j].short+' · 再选1次觉醒':'';
}
function setHudDetails(open){
 $('hudDetails').hidden=!open;
 const button=$('hudDetailsToggle');button.setAttribute?.('aria-expanded',String(open));button.setAttribute?.('aria-label',open?'折叠战斗状态':'展开战斗状态');
 if(s){refreshDefenseAlert(s);refreshTacticalStrip(s)}
}
$('hudDetailsToggle').onclick=()=>{if(phase==='play'){cancelGesture();setHudDetails($('hudDetails').hidden)}};
function refreshBattleHeader(a,d,locked){
 const stage=a.mode==='campaign'?'第 '+(a.campaignStage+1)+' 关 · '+a.wave+'/'+campaignFinalWave+' 波':'无限 · 第 '+a.wave+' 波';
 const status=locked?'Boss战':extremeSurge(a,d)?'极限怪潮':d.surge||a.eventKind==='surge'?'怪潮':d.rest?'休整':'战斗中',color=locked?'#ff98a6':status.includes('怪潮')?'#ffb17c':status==='休整'?'#a2e3c4':'#c4d8e3';
 $('stage').textContent=stage+(a.eliteChallenge?' · 精英':'');$('battleStatus').textContent=status;$('battleStatus').style.color=color;
 $('hudLevel').textContent='LV.'+a.level;
 refreshDefenseAlert(a);
}
// Actual near-front threat, not a guessed lane. Ignore dead enemies and fixed bosses.
function nearestBreachThreat(a,offLane=false){
 let threat=null;
 for(const e of a.enemies??[])if(!e.dead&&!e.boss&&e.z>=breachZ&&e.z<=.22&&(!offLane||Math.abs(e.lane-a.x)>=.65)&&(!threat||e.z<threat.z))threat=e;
 return threat;
}
function earlyBreachThreat(a){
 return isEndless(a)&&a.t<60&&a.wave<=3?nearestBreachThreat(a,true):null;
}
function refreshDefenseAlert(a){
 const el=$('lowDefense'),low=Number.isFinite(a.defense)&&a.defense<=30,early=phase==='play'?earlyBreachThreat(a):null;
 const urgent=low&&isEndless(a)?nearestBreachThreat(a):null;
 const label=phase!=='play'?'':low?'防线告急 · '+Math.max(0,Math.ceil(a.defense))+'%'+(urgent?' · '+laneName(urgent.lane)+'道':''):early?'漏怪预警 · '+laneName(early.lane)+'道 · '+Math.ceil(a.defense)+'%':'';
 // Keep the old expanded low-defense behavior; an actual early off-lane threat is useful in either layout.
 el.hidden=!label||(low&&!$('hudDetails').hidden);
 if(el.textContent!==label)el.textContent=label;
}
// Active reinforcement batches only; count those actually scheduled to depart in the next three seconds.
function supportDeparture(a){
 let count=0,seconds=Infinity;
 for(const b of a.support??[]){const left=b.until-a.t;if(b.count>0&&left>0&&left<=3){count+=b.count;seconds=Math.min(seconds,left)}}
 return count?{count,seconds:Math.ceil(seconds)}:null;
}
function supportDepartureText(a){
 if(phase!=='play'||!isEndless(a))return '';
 const d=supportDeparture(a);return d?'援军 '+d.count+' 人 · 3秒内撤离':'';
}
function heroHealthLayout(a,p,w,h){
 if(!p||p.visible===false||!Number.isFinite(p.x+p.y)||!Number.isFinite(a.hp)||!(a.maxHp>0))return null;
 const fraction=Math.max(0,Math.min(1,a.hp/a.maxHp)),low=fraction<=.3;
 return {x:Math.max(32,Math.min(w-32,p.x)),y:Math.max(24,Math.min(h-20,p.y-5)),fraction,low,opacity:fraction>=.999?.55:1};
}
function updateHeroHealth(p){
 const el=$('heroHealth'),layout=phase==='play'&&s?heroHealthLayout(s,p,W,H):null;
 el.hidden=!layout;if(!layout)return;
 el.style.transform='translate('+layout.x.toFixed(1)+'px,'+layout.y.toFixed(1)+'px) translate(-50%,-100%)';
 el.style.opacity=layout.opacity;
 const hp=$('hp'),pct=$('heroHealthPct'),n=Math.ceil(layout.fraction*100);
 hp.style.width=(layout.fraction*100)+'%';hp.style.background=layout.low?'#ff657c':layout.fraction<=.6?'#ffd078':'#80e3ac';
 pct.hidden=!layout.low;pct.textContent=n+'%';el.setAttribute?.('aria-valuenow',String(n));
}
function refreshWeatherStatus(a,locked){
 const el=$('weatherStatus');el.hidden=!(a.weatherWarn&&!locked);
 el.textContent=el.hidden?'':worldRules[a.world].weather+(a.weatherActive?' · 危险':' · 预警')+' · 躲开'+laneName(a.weatherLane)+'道';
}
function refreshTacticalStrip(a){const active=buildRoutes.map((r,i)=>({r,p:a.buildPoints?.[i]||0})).filter(x=>x.p>0).sort((x,y)=>y.p-x.p);const primary=active[0],el=$('tacticalStrip');el.textContent=primary?primary.r.short+' '+primary.p+'/4'+(active.length>1?' · '+active[1].r.short+' '+active[1].p+'/4':''):'尚未构筑';el.style.color=primary?.r.color||'#b9cbd7';const epic=$('heroEpicHUD'),d=heroEpics[a.role];epic.textContent=epicProgress(a);epic.hidden=$('hudDetails').hidden&&!a.heroEpic&&((a.buildPoints?.[d.routes[0]]||0)+(a.buildPoints?.[d.routes[1]]||0)<3);epic.style.color=a.heroEpic?d.color:'#a9c4d1';$('tacticalFusion').textContent=fusionRecipes.filter((_,i)=>fusionActive(a,i)).length?'融合 '+fusionRecipes.filter((_,i)=>fusionActive(a,i)).length:'自由构筑';$('tacticalAlert').textContent=a.trapUntil>a.t?'攻速−20% · '+Math.ceil(a.trapUntil-a.t)+'秒':mysteryText(a)||supportDepartureText(a);$('tacticalAlert').hidden=!$('tacticalAlert').textContent;}
function refreshGrowthHUD(a){
 const hint=phase==='play'?growthHint(a):'',h=$('growthHint'),el=$('growthReward'),r=growthState(a).reward,visible=phase==='play'&&r&&a.t<r.until;
 h.hidden=!hint;h.textContent=hint;
 el.hidden=!visible;
 if(visible){el.style.color=r.color;el.textContent=r.title+' · '+r.detail}
 else el.textContent='';
}
function drawGrowthFX(P,quality){
 if(!s||phase!=='play')return;
 const r=growthState(s).reward;
 if(r&&s.t<r.until)drawRewardReveal(ctx,P,r,s.t,quality);
 drawLifeDetails(ctx,P,s,quality);drawEcology(ctx,P,s,quality);drawMonsterEpoch(ctx,P,s,quality);drawCrowdFormations(ctx,P,s,quality);if(s.heroEpic)drawHeroEpic(ctx,P,s,heroEpics[s.role].color,quality);drawWeaponQuality(ctx,P,s,qualities[s.quality][2]);drawRunIdentity(ctx,P,s,buildRoutes,quality);
}

const conversions={9:0,10:3,18:15,19:17,20:1};
function gateHit(g,i,b){if(!negative.has(g.ids[i])||cursed.has(g.ids[i]))return false;g.charge??=battleLanes.map(()=>0);g.target??=Math.max(45,45*difficulty(s.wave,s.t).hp);g.charge[i]+=b.damage;if(g.charge[i]>=g.target){g.ids[i]=conversions[g.ids[i]]??0;portalFlash(i-1,g.z,s.t,'#61fbd4',true);burst(i-1,g.z,'#61fbd4',12);announce('负面光幕已净化！')}return true}
function earnCoins(a,n){a.coins+=n;best.coins=(best.coins||0)+n;try{localStorage.setItem("rampage-v01",JSON.stringify(best))}catch{}}
// Red traps arm after a grace period and can only be opened from their lane.
function spawnLoot(positiveOnly=false){
 const roll=Math.random(),lane=laneRandom(),quality=Math.min(4,Math.floor(Math.random()*3+s.wave/12)),hp=65*difficulty(s.wave,s.t).hp;
 const trap=!positiveOnly&&s.wave>=2&&!s.lastLootTrap&&roll>=.85;
 const item={lane:trap?(s.x>laneCenter?-1:laneMax):lane,z:.43,hp,max:hp,rescue:!trap&&roll<.4,quality,trap,armedAt:trap?s.t+1.5:0};
 if(!positiveOnly)s.lastLootTrap=trap;s.loot.push(item);
}
function lootTargetable(a,o){return !o.trap||(a.t>=o.armedAt&&Math.abs(a.x-o.lane)<.45)}
function lootLabel(o){return o.trap?'陷阱 · 攻速−20%':o.rescue?'救援':(qualities[o.quality]?.[0]||'')+'宝箱'}
function lootColor(o){return o.trap?'#ff657c':o.rescue?'#83e6b5':'#ffd36a'}
function lootHit(o,b){if(o.dead||!lootTargetable(s,o))return;o.hp-=b.damage;if(o.hp<=0){o.dead=true;const oldQuality=s.quality,oldWeapon=s.weapon,record=roundRecord(s);record[o.trap?'trap':o.rescue?'rescue':'weapon']++;if(o.trap){s.trapUntil=Math.max(s.trapUntil||0,s.t+6);announce('陷阱触发 · 攻速−20% / 6秒')}else if(o.rescue){grantSupport(s,3);announce('救援成功 · 支援 +3 / '+supportSeconds+'秒')}else{ s.quality=Math.max(s.quality,o.quality);s.weapon=Math.min(8,s.weapon+1);s.weaponLevel++;announce(qualities[s.quality][0]+' '+weapons[s.weapon].name+' +'+s.weaponLevel)}showGrowthReward(s,o,oldQuality,oldWeapon);burst(o.lane,o.z,lootColor(o),18)}}
function gateColor(id){if(mysteryGates.has(id))return mysteryGates.get(id)==='boss'?'#ffb75d':'#e9a9ff';if(riskGates.has(id))return '#f5a86e';if(rareEvolutionGates.has(id))return '#d4a2ff';const name=buffs[id][0];if(!negative.has(id)&&buildGateRoute[id]>=0)return buildRoutes[buildGateRoute[id]].color;return name.startsWith('永久诅咒')?'#bd78ff':cursed.has(id)?'#982c4b':negative.has(id)?'#ff5266':id===8||/金币|兵种|坦克|机甲|稀有/.test(name)?'#ffd05b':/攻速|弹道|闪电|爆炸|冰冻|火焰|冰霜|雷电|武器/.test(name)||weapons.some(w=>w.name===name)?'#42b9ff':'#39dc9c'}
function meaningfulGate(a,id){
 if(mysteryGates.has(id))return mysteryEligible(a,mysteryGates.get(id));
 if(!a)return true;
 const name=buffs[id][0];
 if(rareEvolutionGates.has(id))return (a.buildPoints?.[rareEvolutionGates.get(id)]||0)<=2;
 if(riskGates.has(id)&&name.startsWith('当前生命'))return a.hp>=a.maxHp*.3;
 if(negative.has(id)){
  if(/人数|高级兵种损失/.test(name))return a.team>1;
  if(name==='武器降级')return a.weapon>0||a.weaponLevel>0;
  if(name==='品质降级')return a.quality>0;
  if(name==='弹道 -2')return a.shots>1;
 }else{
  if(name==='净化诅咒')return (a.curse||0)>0||(a.vulnerability||0)>0;
  if(name==='护甲 +15%')return a.armor<.75;
  if(name==='暴击 +15%')return a.crit<.8;
 }
 return true;
}
function gateIds(w,a=null){
 const bad=[...negative].filter(i=>meaningfulGate(a,i)),good=buffs.map((_,i)=>i).filter(i=>!negative.has(i)&&!riskGates.has(i)&&!rareEvolutionGates.has(i)&&!mysteryGates.has(i)&&meaningfulGate(a,i));
 // Keep the original negative-count odds, but avoid meaningless choices.
 if(a&&a.hp<a.maxHp*.45){good.push(3,3)}
 if(a&&a.weaponLevel<2){good.push(buffs.findIndex(b=>b[0]==='武器进阶'))}
 const p=Math.random(),cuts=w<5?[.05,.30,.70]:w<10?[0,.15,.55]:[0,.05,.35];
 const n=p<cuts[0]?0:p<cuts[1]?1:p<cuts[2]?2:3;
 const result=[];
 for(const pool of [bad,good]){
  let k=pool===bad?n:3-n;
  while(k--){const id=pool[Math.floor(Math.random()*pool.length)];result.push(id);for(let j=pool.length-1;j>=0;j--)if(pool[j]===id)pool.splice(j,1)}
 }
 if(n===3&&!result.some(i=>cursed.has(i))){const eligible=[...cursed].filter(i=>!result.includes(i)&&meaningfulGate(a,i));result[0]=eligible[Math.floor(Math.random()*eligible.length)]}
 for(let i=result.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[result[i],result[j]]=[result[j],result[i]]}
 return result;
}
function bulletColor(b){if(b.overcharge)return "#ffcf83";return ({fire:'#ff783d',ice:'#6ee9ff',lightning:'#b6a6ff'})[b.element]||weapons[b.weapon||0].color}
const kinds=[{name:'丧尸',hp:1,speed:1.03,color:'#91e946'},{name:'疾风狼人',hp:.7,speed:1.60,color:'#ff9a40'},{name:'岩石巨兽',hp:3.5,speed:.64,color:'#ed8569'},{name:'机械无人机',hp:1.2,speed:.84,color:'#8caaff'},{name:'史莱姆',hp:1.35,speed:.88,color:'#4decc0'},{name:'异形',hp:1.55,speed:1.24,color:'#e69aff'},{name:'骷髅法师',hp:1.8,speed:.72,color:'#ffdb91'},{name:'自爆怪',hp:.85,speed:1.34,color:'#ff795a'},{name:'深渊领主',hp:1,speed:1,color:'#d95365'},{name:'晶盾守卫',hp:4,speed:.66,color:'#74c6ff'},{name:'翡翠祭司',hp:2.4,speed:.77,color:'#64e6b5'},{name:'暴走快递员',hp:1.35,speed:1.12,color:'#ffc34c'},{name:'磁暴蜘蛛',hp:1.65,speed:.88,color:'#aa7fff'},{name:'熔岩蛮牛',hp:3.2,speed:.74,color:'#ff8162'},{name:'孢子浮囊',hp:1.75,speed:.85,color:'#62f1cb'}];
const MAX_ENEMIES=180;
// Alpha 4: regular enemies and bosses grow on separate curves.
const enemyBaseHp=540, projectileBaseHp=360, nestBaseHp=1080;
function normalHpGrowth(w){return Math.min(1.5,1+.10*Math.max(0,w-1))}
function bossBaseHp(w,fixed,mini){return fixed?105*(90+12*w)*Math.pow(1.25,w-1):150*(mini?4+1.2*w:30)*Math.pow(1.30,w-1)}
const campaignStages=[
 {name:'失控都市',world:0,hp:1,focus:'基础怪潮',theme:5},
 {name:'霓虹禁区',world:1,hp:1.35,focus:'远程压制',types:[3,6],theme:10},
 {name:'深渊炼狱',world:2,hp:1.75,focus:'护盾重装',types:[2,9],theme:15},
 {name:'异星荒原',world:3,hp:2.2,focus:'高速突袭',types:[1,5,7],theme:25},
 {name:'城市沦陷',world:0,hp:2.4,focus:'攻防编队',types:[0,9,10],theme:30},
 {name:'机械暴动',world:1,hp:2.65,focus:'弹道拦截',types:[3,3,6],theme:35},
 {name:'深渊之门',world:2,hp:2.9,focus:'重装治疗',types:[2,9,10],theme:45},
 {name:'末日决战',world:3,hp:3.2,focus:'综合对抗',types:[1,3,6,9,10],theme:20},
];
// Tactical profiles affect only campaign enemies, never the endless mode.
const campaignTactics=[
 {bias:.32,types:[0,0,1],hint:'基础怪潮 · 熟悉成长与换道'},
 {bias:.55,range:.86,hint:'远程压制 · 优先拦截或击杀施法者'},
 {bias:.48,aura:.20,hint:'重装护盾 · 霰弹破甲、激光破盾'},
 {bias:.56,flank:2,dash:1.85,hint:'高速突袭 · 提前换道躲避冲锋'},
 {bias:.52,squad:.55,hint:'攻防编队 · 击破前排、清理辅助'},
 {bias:.60,range:.92,bolt:1.18,hint:'机械弹幕 · 加特林拦截、保持走位'},
 {bias:.54,squad:.50,heal:.09,hint:'重装治疗 · 集中输出、优先清除祭司'},
 {bias:.54,squad:.50,range:.94,aura:.18,flank:2,hint:'综合对抗 · 混合构筑、灵活换道'},
];
// Scheduled challenge profiles: stage 1, all opening waves and endless are unchanged.
const campaignChallenge=[null,{interval:.97,surge:0,lanes:3},{interval:.95,surge:0,lanes:3},{interval:.93,surge:1,lanes:3},{interval:.90,surge:1,lanes:3},{interval:.87,surge:1,lanes:4},{interval:.84,surge:1,lanes:4},{interval:.82,surge:2,lanes:4}];
function campaignChallengeProfile(a){return a?.mode==='campaign'&&a.wave>=3?campaignChallenge[a.campaignStage]??null:null}
function trainingAttackMultiplier(mode,stage,level){
 const n=Math.max(0,Number(level)||0);
 // Retain first ten training levels exactly. Late campaign training remains beneficial
 // but returns diminish; saved level, cost and endless/first-stage bonuses are unchanged.
 const effective=mode==='campaign'&&stage>0&&n>10?10+30*(n-10)/(30+n-10):n;
 return 1+.05*effective;
}
function campaignBossChallenge(a,e){
 if(a?.mode!=='campaign'||a.campaignStage<3||!e.fixed||e.hiddenBoss)return null;
 const late=a.campaignStage>=6;
 return {cap:late?.06:.08,normal:late?.045:.06,exposed:late?.20:.21,core:late?.09:.11,exposedCore:late?.25:.26,overflow:late?.01:.015,exposedOverflow:.05};
}
function campaignTactic(a){return a.mode==='campaign'&&a.wave>=3?campaignTactics[a.campaignStage]:null}
function campaignAttackInterval(a,e){return (e.kind===3?2.4:3.4)*(campaignTactic(a)?.range??1)*(a.mode==='campaign'&&a.eliteChallenge&&a.wave>=3?.90:1)}
function campaignAura(a){return (campaignTactic(a)?.aura??.15)+(a.mode==='campaign'&&a.eliteChallenge&&a.wave>=3?.03:0)}
// Later stages ramp their extra HP during the opening; fixed bosses retain their original HP.
function campaignEnemyMultiplier(a,boss=false){
 if(a.mode!=='campaign')return 1;
 const target=campaignStages[a.campaignStage].hp;
 const late=a.campaignStage>=4;
 const ramp=boss||a.wave>=3?1:a.wave===2?(late?.50:.70):(late?.22:.40);
 return (1+(target-1)*ramp)*(a.eliteChallenge?1.25:1);
}
function campaignKind(a){if(a.mode!=='campaign'||a.t-a.lockedTime<12)return null;const p=campaignTactics[a.campaignStage],types=p.types??campaignStages[a.campaignStage].types;return types&&Math.random()<(a.wave>=3?p.bias:.35)?types[Math.floor(Math.random()*types.length)]:null}
// Each stage shifts the same five-second surge and three-second recovery window.
const campaignSurgeStarts=[14,10,12,8,13,9,14,11];
function campaignRhythm(a,d){
 if(a.mode!=='campaign')return d;
 const cycle=Math.max(0,a.t-a.lockedTime)%22,start=campaignSurgeStarts[a.campaignStage]??14;
 return {...d,surge:cycle>=start&&cycle<start+5,rest:cycle>=start+5&&cycle<start+8};
}
// Reuse existing spawn slots. Put the protector in front and support behind it.
function campaignSquad(a,available,roll=null){
 if(a.mode!=='campaign'||a.wave<3||available<3)return null;
 const types={1:[3,6,6],2:[9,2,0],4:[9,0,10],5:[3,3,6],6:[9,2,10],7:[9,3,10]}[a.campaignStage];
 return types&&(roll??Math.random())<(campaignTactic(a)?.squad??.35)?types:null;
}
// Endless ecology: replace existing spawn slots, never add a second wave.
const ecologySquads=[[0,1,10],[3,3,6],[9,2,6],[0,5,10]];
const epochSquads=[{name:'街头车队',types:[0,11,1],color:'#ffc36b'},{name:'磁暴护卫',types:[9,12,3],color:'#b9a2ff'},{name:'熔岩重阵',types:[13,9,6],color:'#ff9c5e'},{name:'孢子共生',types:[0,14,10],color:'#86f5af'}];
function epochSquad(a,base,d){if(!base||a.wave<3||d.rest||d.surge||a.eventKind==='surge'||a.t<(a.nextExoticAt??0)||a.enemies.some(e=>!e.dead&&e.kind>=11&&e.kind<=14)||(a.epochTurns??0)%2===1)return base;return epochSquads[a.world]?.types??base}
function endlessEcologySquad(a,available,d){
 if(a.mode!=='endless'||a.wave<6||available<3||d.rest||d.surge||a.eventKind==='surge'||a.t<(a.nextEcologyAt??0))return null;
 if(a.enemies.some(e=>!e.dead&&e.squadId!=null))return null;
 return ecologySquads[Math.random()<.6?a.world:Math.floor(Math.random()*ecologySquads.length)];
}
// Predation replaces existing natural slots, never adds free enemies.
const predatorPair=[0,5],predatorTrio=[0,0,5];
// Last member absorbs preceding species; preserve first alien pack and normal spawn budget.
const fusionPairs=[predatorPair,[2,5],[3,1],[6,4],[9,0],[10,6]],fusionTrios=[predatorTrio,[0,2,5],[0,3,1],[1,6,4],[1,9,0],[0,10,6]];
function isFusionPack(types){return fusionPairs.includes(types)||fusionTrios.includes(types)}
function naturalPredatorSquad(a,available,d){
 if(a.mode!=='endless'||a.wave<3||available<2||d.rest||a.t<(a.nextPredatorAt??0)||a.enemies.some(e=>!e.dead&&(e.fixed||e.predatorPack&&e.fusionPredator&&(e.feeds||0)<2)))return null;
 // The first established exotic/eco rotation remains available in wave six and later.
 if(a.wave>=6&&!(a.epochTurns>0))return null;
 // Natural packs replace existing slots during a surge too.
 const index=(a.predatorPacks||0)%fusionPairs.length;return available>=3?fusionTrios[index]:fusionPairs[index];
}
const roadEntrySeconds=.72,roadEntryOffset=2.65;
function formationDepth(e){return e.roadEntry?.base??e.z}
function beginRoadEntry(e){
 if(!e||e.boss||e.nest||e.small||e.z<1.17||e.z>1.65||e.roadEntry)return false;
 e.roadEntry={base:e.z,left:roadEntrySeconds};e.z+=roadEntryOffset;return true
}
function advanceRoadEntry(e,front,step,dt){
 const entry=e.roadEntry;
 if(!entry){e.z-=e.squadId!=null?squadAdvance(e,front,step):step;return}
 entry.base-=e.squadId!=null?squadAdvance(e,front,step):step;
 entry.left=Math.max(0,entry.left-dt);
 // Continuous, actual world position, with unchanged canonical arrival ETA after handoff.
 e.z=entry.base+roadEntryOffset*entry.left/roadEntrySeconds;
 if(entry.left<=1e-9){e.z=entry.base;delete e.roadEntry}
}
function spawnCampaignSquad(a,types,lanes,spacing){
 if(!types||a.enemies.length+types.length>MAX_ENEMIES)return 0;
 const gap=Math.max(.05,spacing);
 // Choose the available lane with the least congested far end. Spawn all or none.
 let lane=null,start=Infinity;
 for(const l of lanes){
  let tail=0;for(const e of a.enemies)if(!e.dead&&!e.boss&&Math.abs(e.lane-l)<.35)tail=Math.max(tail,formationDepth(e));
  const z=Math.max(1.18,tail+gap);if(z<start){lane=l;start=z;}
 }
 if(lane===null||start+(types.length-1)*gap>1.65)return 0;
 const id=a.squadSerial=(a.squadSerial||0)+1;
 for(let i=0;i<types.length;i++){
  const predation=isFusionPack(types);
  enemy(false,types[i],lane,start+i*gap,false,false,false,false,predation);
  const e=a.enemies.at(-1);e.squadId=id;e.squadRank=i;e.squadGap=gap;if(predation){e.predatorPack=id;if(i===types.length-1){e.fusionPredator=true;e.feedTimer=0}}
 }
 return types.length;
}
// Followers keep a minimum longitudinal separation, never teleport, and advance
// independently when the front member dies. Snapshot order is stable per group.
function squadPredecessors(enemies){
 let groups=null;
 for(const e of enemies)if(!e.dead&&e.squadId!=null){groups??=new Map();let g=groups.get(e.squadId);if(!g)groups.set(e.squadId,g=[]);g.push(e);}
 if(!groups)return null;
 const previous=new Map();for(const g of groups.values()){g.sort((a,b)=>a.squadRank-b.squadRank);for(let i=1;i<g.length;i++)previous.set(g[i],g[i-1]);}
 return previous;
}
function squadAdvance(e,front,proposed){
 if(!front||front.dead||Math.abs(front.lane-e.lane)>.35)return proposed;
 // If already too close, wait rather than sliding backward.
 return Math.min(proposed,Math.max(0,formationDepth(e)-formationDepth(front)-(e.squadGap??.05)));
}
// Spawn-time ETA heuristic: spread cross-lane arrivals, using actual monster speed.
// Bounded by the existing far spawn ceiling; this is not a solvability guarantee.
function arrivalSpeed(a,kind,d,boost=1){return roadSpeed/48+.040*d.speed*(isEndless(a)?1+Math.min(.5,Math.max(0,a.wave-5)*.05):1)*worldRules[a.world].enemySpeed*kinds[kind].speed*boost*(a.rageUntil>a.t?1.5:1)}
function staggerArrival(a,lane,z,kind,d){
 if(z>1.65)return z;
 const speed=arrivalSpeed(a,kind,d),initial=(z-breachZ)/speed;
 let eta=initial;const others=[];
 for(const e of a.enemies){if(e.dead||e.boss||e.nest||Math.abs(e.lane-lane)<.65||e.z<=breachZ)continue;
  const t=(formationDepth(e)-breachZ)/arrivalSpeed(a,e.kind,d,e.speedBoost||1);if(Math.abs(t-initial)<2.5)others.push(t);
 }
 others.sort((x,y)=>x-y);
 const gap=a.mode==='campaign'&&a.campaignStage>=4&&a.wave>=3&&d.surge&&!d.rest?.43:.65;
 for(const t of others)if(Math.abs(t-eta)<gap)eta=t+gap;
 return Math.min(1.65,z+Math.min(.14,Math.max(0,eta-initial)*speed));
}
function flankLane(a,kind,lanes,defaultLane,index){
 if(kind!==1||a.wave<3||lanes.length<2||index%(campaignTactic(a)?.flank??3)!==0)return defaultLane;
 return lanes.reduce((far,l)=>Math.abs(l-a.x)>Math.abs(far-a.x)?l:far,defaultLane);
}
// Cross-lane targeting reuses the existing single hostile projectile and telegraph.
function rangedTarget(a,e){
 if(e.kind===12)return laneNearest(a.x);
 if(a.wave<3||e.kind!==3&&e.kind!==11)return e.lane;
 const own=laneNearest(e.lane),target=laneNearest(a.x);
 if(Math.abs(target-own)<2)return own;
 // Fire one lane inward, never retarget once the windup has started.
 return laneNearest(own+Math.sign(target-own));
}
const campaignFinalWave=5;
function difficulty(w,t){let cycle=t%22;return {hp:Math.pow(1.30,w-1),speed:Math.min(2.35,1+.04*(w-1)),count:Math.min(15,1+Math.floor((w-1)/2)),interval:Math.max(.32,2.9*Math.pow(.94,w-1)),surge:cycle>=14&&cycle<19,rest:cycle>=19}};
// 难度导演：等级成长同时抬高怪物生命，避免后期等级碾压导致毫无压力。
// Opening and campaign pressure is scheduled, not tied to newly acquired player DPS.
// Recovery is a real single-spawn window; special surge events cannot override it.
function spawnRhythm(a,d,dps){
 const travel=Math.max(0,a.t-a.lockedTime),rest=d.rest,eventSurge=a.eventKind==='surge'&&!rest;
 const surging=!rest&&(d.surge||eventSurge);
 let count=rest?1:d.count;
 if(surging){
  const force=a.mode==='endless'&&a.wave>5?Math.min(8,Math.floor(Math.log2(Math.max(1,dps/(2*enemyBaseHp*d.hp*normalHpGrowth(a.wave)))))):0;
  count=Math.min(20,Math.max(2,Math.floor(1+d.count+travel/60+force*.5)+(eventSurge?2:0)));
 }
 let batches=rest?1:extremeSurge(a,d)?4:surging?3:a.wave===1&&travel<12?1:isEndless(a)&&a.wave>=7?3:2;
 if(a.mode==='campaign'&&a.campaignStage>=6&&a.wave===1){count=Math.min(2,count);batches=Math.min(2,batches);}
 const challenge=campaignChallengeProfile(a);
 if(challenge&&!rest&&surging){count=Math.min(20,count+challenge.surge);batches=Math.max(batches,challenge.lanes);}
 return {count,batches,spacing:surging?.035:.05,interval:d.interval*(rest?3.2:surging?.65:travel<8?1.15:1)/worldRules[a.world].spawn*(a.mode==='campaign'&&a.wave<3?1.10+(a.campaignStage||0)*.025+(a.campaignStage>=6&&a.wave===1?.12:0):1)*(challenge&&!rest?challenge.interval:1)};
}
function isEndless(a){return a?.mode==='endless'}
// Late surge widens the existing formation, not the existing spawn budget.
function extremeSurge(a,d){return isEndless(a)&&a.wave>=9&&!d.rest&&(d.surge||a.eventKind==='surge')}
function extremeVanguard(a,d){return extremeSurge(a,d)&&a.extremeVanguardWave!==a.wave?[9,2,10][a.wave%3]:null}
function markExtremeVanguard(a,e){
 if(!e||e.boss||e.dead)return false;
 if(!e.elite){e.elite=true;e.hp*=2.2;e.max*=2.2;e.shield*=2.2;e.shieldMax*=2.2}
 e.extremeVanguard=true;a.extremeVanguardWave=a.wave;return true;
}
function endlessPressure(a){
 if(!isEndless(a))return 1;
 // Fixed wave curve, independent of live DPS, chosen rewards and hero.
 return Math.pow(1.19,Math.min(18,Math.max(0,a.wave-5)))*Math.pow(1.15,Math.min(12,Math.max(0,a.wave-6)))*Math.pow(1.16,Math.min(8,Math.max(0,a.wave-6)));
}
function threatScale(){return s&&s.level>12?Math.pow(1.09,s.level-12):1}

let floats=[],effects=[];
// Visual aggregation only; damage and kill credit are already resolved.
function recordDamageFloat(a,e,n,shield,critical){
 const value=Math.max(1,Math.round(n)),major=Boolean(e.boss||e.nest),priority=major?3:critical||shield?2:1;
 for(let i=floats.length-1;i>=0;i--){const f=floats[i];if(f.target===e&&f.shield===shield&&f.critical===critical&&a.t-f.at<=.09){f.n+=value;f.lane=e.lane;f.z=e.z;return}}
 const entry={target:e,lane:e.lane,z:e.z,n:value,shield,critical,major,priority,at:a.t,life:.65};
 if(floats.length<48){floats.push(entry);return}
 let weakest=0;for(let i=1;i<floats.length;i++)if(floats[i].priority<floats[weakest].priority||floats[i].priority===floats[weakest].priority&&floats[i].at<floats[weakest].at)weakest=i;
 if(priority>=floats[weakest].priority)floats[weakest]=entry;
}
function visibleDamageFloats(a,quality){
 const cap=quality==='low'||a.enemies.length>100?12:quality==='high'?28:20;
 if(floats.length<=cap)return floats;
 return floats.slice().sort((x,y)=>(y.priority-x.priority)||(y.at-x.at)||Math.abs(x.lane-a.x)-Math.abs(y.lane-a.x)).slice(0,cap);
}
function ageDamageFloats(dt){if(phase==='play')for(const f of floats)f.life-=dt;compactLive(floats,f=>f.life>0)}
let W,H,D=1,selected=0,s=null,phase='menu',last=0,ambient=0,particles=[],best={},gesture=null;try{best=JSON.parse(localStorage.getItem('rampage-v01')||'{}')}catch{};if(!best||typeof best!=='object'||Array.isArray(best))best={};
// V2.4 Alpha 6: exploration records are committed once, on round settlement.
const explorationDefs=[
 {id:'collector',name:'命运收藏家',goal:'跨局完成四种交叉融合',reward:'解锁配方研究：可选目标融合，增加对应成长机会',max:4,progress:e=>bitCount(e.fusions)},
 {id:'untouched',name:'绝对防御',goal:'完整击破一次固定首领编队，期间未受战斗伤害且防线无损',reward:'解锁冰蓝战装',max:1,progress:e=>Number(e.untouched)},
 {id:'interceptor',name:'弹幕终结者',goal:'单局拦截50颗敌弹',reward:'解锁星紫战装',max:50,progress:e=>Math.min(50,e.intercepts)},
 {id:'elementalist',name:'元素宗师',goal:'拥有冰雷天劫时通关',reward:'解锁青霜战装',max:1,progress:e=>Number(e.elementalist)},
 {id:'secretFusion',name:'未知进化',goal:'发现隐藏融合（提示：火力、雷霆、虚空）',reward:'解锁秘境研究档案',max:1,progress:e=>Number(e.secretFusion)},
 {id:'sentinel',name:'秘境征服者',goal:'击破一次隐藏首领',reward:'解锁暮紫战装',max:1,progress:e=>Number(e.sentinel)},
 {id:'conqueror',name:'末日征服者',goal:'完成全部八个普通关卡',reward:'解锁精英挑战：敌人生命×1.25，独立关卡纪录',max:8,progress:e=>bitCount(e.clears)}
];
function bitCount(n){let c=0;for(;n;n>>>=1)c+=n&1;return c}
function explorationMask(n,max){return Number.isSafeInteger(n)&&n>=0?n&max:0}
function explorationState(){
 const raw=best.exploration&&typeof best.exploration==='object'?best.exploration:{};
 // Old saves store the highest unlocked stage, proving the preceding stages only.
 const prior=(1<<campaignUnlocked())-1;
 return {secretFusion:raw.secretFusion===true,sentinel:raw.sentinel===true,trial:raw.trial===true,fusions:explorationMask(raw.fusions,15),clears:explorationMask(raw.clears,255)|prior,eliteClears:explorationMask(raw.eliteClears,255),untouched:raw.untouched===true,elementalist:raw.elementalist===true,intercepts:Number.isSafeInteger(raw.intercepts)&&raw.intercepts>=0?raw.intercepts:0};
}
// Bestiary is sidecar metadata: no RNG, no mutation of combat state, bounded by 14 records.
const enemyCatalog=[
 ['丧尸','失控都市','近战','成群推进；优先清理靠近防线的敌人。',0],
 ['疾风狼人','失控都市','冲锋','蓄力后突进；及时离开预警轨道。',1],
 ['岩石巨兽','深渊炼狱','重装','厚甲降低伤害；霰弹枪与激光炮可提高破甲效率。',2],
 ['机械无人机','机械暴动','远程','拥有护盾；远程弹道可以射击拦截。',3],
 ['史莱姆','异星荒原','分裂','大史莱姆击破后可能分裂；留意小型个体。',4],
 ['异形','异星荒原','近战','快速推进；控制与范围火力有助于处理怪潮。',5],
 ['骷髅法师','深渊炼狱','远程','蓄力释放魔法弹，可能召唤小丧尸。',6],
 ['自爆怪','失控都市','爆破','高速接近；尽量提前击破。',7],
 ['深渊领主','深渊炼狱','首领','固定首领拥有技能预警、部件和虚弱窗口。',8],
 ['晶盾守卫','机械暴动','护盾','为附近敌人提供护盾；优先破盾。',9],
 ['翡翠祭司','异星荒原','治疗','治疗附近敌人；尽量优先集中输出。',10],
 ['怪物巢穴','失控都市','设施','击破可获得金币；突破防线代价较高。',null],
 ['秘境守望者','深渊炼狱','隐藏首领','星界断层双轨预警；留意安全轨与核心。',11],
 ['世界首领','机械暴动','首领','无限模式的世界挑战；击破后进入下一世界。',11],
 ['暴走快递员','失控都市','投递','预警后投掷可拦截包裹；击破额外获得3金币。','courier'],
 ['磁暴蜘蛛','机械暴动','电磁','锁定当前轨道，蓄力释放电磁弹；提前换道。','spider'],
 ['熔岩蛮牛','深渊炼狱','冲锋','蓄力冲锋，结束后短暂承受额外伤害。','bull'],
 ['孢子浮囊','异星荒原','孢子','释放可拦截孢子；击破后短暂形成局部孢子云。','spore']
];
// Variant collection: one optional five-bit trophy field, committed only at settlement.
const variantNames=['精英','巨型','狂暴','晶化','星晶猎手'];
const variantRuns=new WeakMap();
function variantMask(e){if(e.boss||e.nest||e.small)return 0;return (e.elite?1:0)|(e.mutation==='巨型'?2:e.mutation==='狂暴'?4:e.mutation==='晶化'?8:0)|(e.rareHunt?16:0)}
function variantAtlas(){const n=best.variantAtlas;return Number.isSafeInteger(n)&&n>=0&&n<=31?n:0}
function collectVariant(a,e){const mask=variantMask(e);if(mask)variantRuns.set(a,(variantRuns.get(a)||0)|mask)}
function settleVariants(a){const n=variantRuns.get(a)||0;if(n)best.variantAtlas=variantAtlas()|n}
function showVariantAtlas(content,filter){
 if(filter!=='0')return;
 const title=document.createElement('h3');title.textContent='异变收藏 · '+bitCount(variantAtlas())+'/5';content.append(title);
 for(let i=0;i<5;i++){const card=document.createElement('div'),known=Boolean(variantAtlas()&(1<<i));card.className='variantTrophy'+(known?' collected':'');card.textContent=known?'◆ '+variantNames[i]+' · 已击破':'◇ '+variantNames[i]+' · 待探索';content.append(card)}
}
const catalogRuns=new WeakMap();
function catalogKey(e){return e.nest?11:e.hiddenBoss?12:e.worldBoss?13:e.boss?8:e.kind>=11?e.kind+3:e.kind}
function catalogState(){const raw=best.bestiary;return enemyCatalog.map((_,i)=>{const r=Array.isArray(raw)?raw[i]:null;return {seen:r?.seen===true,kills:Number.isSafeInteger(r?.kills)&&r.kills>=0?Math.min(r.kills,1e9):0,first:typeof r?.first==='string'?r.first.slice(0,48):''}})}
function catalogRun(a){let r=catalogRuns.get(a);if(!r){r={seen:new WeakSet(),entries:new Map(),pending:[],settled:false,newCount:0};catalogRuns.set(a,r)}return r}
function catalogObserve(a,e,kill=false){const key=catalogKey(e);if(!Number.isInteger(key)||!enemyCatalog[key])return;const r=catalogRun(a);if(r.settled)return;if(!kill&&r.seen.has(e))return;r.seen.add(e);let v=r.entries.get(key);if(!v){v={seen:true,kills:0,first:a.mode==='campaign'?'第'+(a.campaignStage+1)+'关 · '+campaignStages[a.campaignStage].name:'无限 · '+worlds[a.world][0]};r.entries.set(key,v)}if(kill)v.kills++}
function catalogQueue(a,e){const r=catalogRun(a);if(!r.settled)r.pending.push(e)}
function catalogFlush(a){const r=catalogRuns.get(a);if(!r||!r.pending.length)return;for(const e of r.pending)catalogObserve(a,e);r.pending.length=0}
function settleCatalog(a){const r=catalogRun(a);if(r.settled)return;catalogFlush(a);r.settled=true;const saved=catalogState();for(const [i,v] of r.entries){const old=saved[i];if(!old.seen)r.newCount++;saved[i]={seen:true,kills:Math.min(1e9,old.kills+v.kills),first:old.first||v.first}}best.bestiary=saved}
function catalogCount(){return catalogState().filter(e=>e.seen).length}
function showBestiary(){const saved=catalogState(),content=$('bestiaryContent');$('bestiaryPanel').hidden=false;content.textContent='';$('bestiaryProgress').textContent='已遭遇 '+catalogCount()+'/'+enemyCatalog.length+' · 结算后记录';const filter=$('bestiaryFilter').value;showVariantAtlas(content,filter);for(const family of ['失控都市','机械暴动','深渊炼狱','异星荒原']){if(filter!=='0'&&filter!==family)continue;const h=document.createElement('h3');h.textContent=family+'系';content.append(h);for(const [i,d] of enemyCatalog.entries()){if(d[1]!==family)continue;const r=saved[i],card=document.createElement('article'),body=document.createElement('div'),name=document.createElement('h4'),desc=document.createElement('p'),stat=document.createElement('small');card.className='bestiaryCard family'+['失控都市','机械暴动','深渊炼狱','异星荒原'].indexOf(family)+(r.seen?' discovered':' undiscovered');const secret=i===12&&!r.seen;if(d[4]!=null&&!secret){const image=document.createElement('img');image.alt=d[0]+'模型预览';const ext=typeof d[4]==='string'?'.svg':'.png',path='assets/portraits/enemy'+d[4]+ext;image.src=globalThis.rampageEnemyPortraits?.['./'+path]||path;if(r.seen)image.className='livingPortrait';card.append(image)}else{const glyph=document.createElement('span');glyph.className='bestiaryGlyph';glyph.textContent=secret?'?':'▣';card.append(glyph)}name.textContent=secret?'？？？':d[0]+' · '+d[2];desc.textContent=secret?'探索秘境，发现未知挑战。':d[3];stat.textContent=r.seen?'击败 '+r.kills+' · 首遇 '+r.first:'尚未遭遇';body.append(name);body.append(desc);body.append(stat);card.append(body);content.append(card)}}}
$('bestiaryOpen').onclick=()=>{showBestiary();navSync()};$('bestiaryClose').onclick=()=>{$('bestiaryPanel').hidden=true;navSync()};$('bestiaryFilter').onchange=showBestiary;
function explorationUnlocked(id,e=explorationState()){const d=explorationDefs.find(x=>x.id===id);return !!d&&d.progress(e)>=d.max}
function settleExploration(a,win){
 if(a.explorationSettled)return; a.explorationSettled=true;
 const old=explorationState(),e={...old};
 e.secretFusion||=a.secretFusion===true;e.sentinel||=a.hiddenDefeated===true;e.trial||=a.mysteryTrial?.status==='won';
 e.fusions|=explorationMask(a.fusionMask,15);e.untouched||=a.cleanBoss===true;
 e.intercepts=Math.max(e.intercepts,Number.isSafeInteger(a.intercepts)&&a.intercepts>=0?a.intercepts:0);
 if(win&&a.mode==='campaign'){
  if(a.eliteChallenge)e.eliteClears|=1<<a.campaignStage;else e.clears|=1<<a.campaignStage;
  if(fusionActive(a,1))e.elementalist=true;
 }
 best.exploration=e;
 a.newAchievements=explorationDefs.filter(d=>!explorationUnlocked(d.id,old)&&explorationUnlocked(d.id,e));
}
function beginCleanBoss(a){if(!a.enemies.some(e=>e.fixed&&!e.dead))a.cleanBossAttempt={hit:false,defense:a.defense}}
function completeCleanBoss(a){if(a.enemies.some(e=>e.fixed&&!e.dead))return;const attempt=a.cleanBossAttempt;if(attempt&&!attempt.hit&&a.defense===attempt.defense)a.cleanBoss=true;a.cleanBossAttempt=null;}
const explorationSkins=[['冰蓝战装','untouched'],['星紫战装','interceptor'],['青霜战装','elementalist'],['暮紫战装','sentinel']];
const skinOptions=explorationSkins.map(([name,id],i)=>{const option=document.createElement('option');option.value=String(i+3);option.textContent=name;$('skin').append(option);return {option,id}});
for(let i=0;i<fusionRecipes.length;i++){const o=document.createElement('option');o.value=String(i+1);o.textContent=fusionRecipes[i].name;$('researchRoute').append(o)}
function selectedSkin(){const n=Number($('skin').value);return Number.isInteger(n)&&n>=0&&(n<3||explorationSkins[n-3]&&explorationUnlocked(explorationSkins[n-3][1]))?n:0}
function refreshExploration(){const e=explorationState();$('bestiaryOpen').textContent='怪物图鉴 '+catalogCount()+'/'+enemyCatalog.length;$('hallProgress').textContent='战区 '+bitCount(e.clears)+'/8 · 成就 '+explorationDefs.filter(d=>explorationUnlocked(d.id,e)).length+'/'+explorationDefs.length+' · 图鉴 '+catalogCount()+'/'+enemyCatalog.length;for(const {option,id} of skinOptions)option.disabled=!explorationUnlocked(id,e);$('skin').value=String(selectedSkin());$('researchSettings').hidden=!explorationUnlocked('collector',e);$('eliteSettings').hidden=!explorationUnlocked('conqueror',e);if($('researchSettings').hidden)$('researchRoute').value='0';if($('eliteSettings').hidden)$('eliteMode').value='0';$('achievementsOpen').textContent='探索与成就 '+explorationDefs.filter(d=>explorationUnlocked(d.id,e)).length+'/'+explorationDefs.length;}
function showExploration(){const e=explorationState();$('achievementsPanel').hidden=false;const content=$('achievementContent');content.textContent='';
 for(const d of explorationDefs){const item=document.createElement('article'),h=document.createElement('h3'),p=document.createElement('p'),track=document.createElement('div'),fill=document.createElement('i'),reward=document.createElement('p');const n=d.progress(e),done=n>=d.max;item.className='achievementCard'+(done?' complete':'');h.textContent=d.name+' · '+(done?'已解锁':`${n}/${d.max}`);p.textContent=d.goal;track.className='achievementTrack';fill.style.width=100*n/d.max+'%';track.append(fill);reward.textContent='奖励：'+d.reward;item.append(h);item.append(p);item.append(track);item.append(reward);content.append(item);}
 const p=document.createElement('p');p.textContent='融合收藏：'+fusionRecipes.map((r,i)=>((e.fusions&(1<<i))?'✓ ':'未发现 · ')+r.name).join(' / ');content.append(p);const q=document.createElement('p');q.textContent='精英挑战纪录：'+bitCount(e.eliteClears)+'/8 关';content.append(q);const m=document.createElement('p');m.textContent='秘境档案：'+(e.secretFusion?'虚空超频 · 虚空歼灭炮＋超频风暴后穿越命运之门；超频期间脉冲伤害+25个百分点、纵深半径.24。':'未知进化 · 尚未发现')+' / 星界试炼 '+(e.trial?'已完成':'未完成');content.append(m);
}
$('achievementsOpen').onclick=()=>{showExploration();navSync()};$('achievementsClose').onclick=()=>{$('achievementsPanel').hidden=true;navSync()};
const graphicsPresets={low:{scale:.75,pixels:2073600,bloom:false},medium:{scale:1.5,pixels:3110400,bloom:false},high:{scale:2,pixels:4147200,bloom:false}};let graphics={preset:"medium",fps:60,showPerf:false};try{let g=JSON.parse(localStorage.getItem("rampage-graphics")||"{}");if(Object.hasOwn(graphicsPresets,g.preset))graphics.preset=g.preset;if([0,30,60].includes(g.fps))graphics.fps=g.fps;graphics.showPerf=g.showPerf===true}catch{};function applyGraphics(){globalThis.rampageGraphics={...graphicsPresets[graphics.preset],preset:graphics.preset,fps:graphics.fps};$("livePerf").hidden=!graphics.showPerf;$("perfToggle").textContent=graphics.showPerf?"实时诊断：开":"实时诊断：关";try{localStorage.setItem("rampage-graphics",JSON.stringify(graphics))}catch{}resize()}
$("qualitySetting").value=graphics.preset;$("fpsLimit").value=String(graphics.fps);$("qualitySetting").onchange=()=>{if(Object.hasOwn(graphicsPresets,$("qualitySetting").value))graphics.preset=$("qualitySetting").value;applyGraphics()};$("fpsLimit").onchange=()=>{graphics.fps=+["0","30","60"].find(v=>v===$("fpsLimit").value)||0;applyGraphics()};
$("perfToggle").onclick=()=>{graphics.showPerf=!graphics.showPerf;applyGraphics()};
let viewportRevision=0;
function renderScaleBudget(w,h,requested,pixels=2073600){return Math.min(requested,Math.sqrt(pixels/Math.max(1,w*h)))}
function resize(){if(W!==innerWidth||H!==innerHeight)cancelGesture();viewportRevision++;W=innerWidth;H=innerHeight;D=renderScaleBudget(W,H,Math.min(devicePixelRatio||1,graphicsPresets[graphics.preset].scale),graphicsPresets[graphics.preset].pixels);const bw=Math.max(1,Math.floor(W*D)),bh=Math.max(1,Math.floor(H*D));if(canvas.width!==bw||canvas.height!==bh){canvas.width=bw;canvas.height=bh}ctx.setTransform(D,0,0,D,0,0)}addEventListener('resize',resize);applyGraphics();
function showRole(){let r=roles[selected];$('previewPanel').style.setProperty?.('--hero-accent',r.color);$('heroName').textContent=r.name;$('heroClass').textContent=['数据行者 · 战术策划','黑金特工 · 近战反击','御剑行者 · 元素宗师','星核重装 · 重装火力'][selected];$("roleInfo").textContent=`${r.name} · 基础攻击 ${r.damage} · 攻速 ${r.rate}/秒 · 生命 ${r.hp}`;$("roleTalent").textContent=heroTalents[selected].name+" · "+heroTalents[selected].desc;$('roleRecommend').textContent='推荐构筑 · '+['火力 / 虚空','军团 / 堡垒','雷霆 / 冰霜','火力 / 堡垒'][selected];refreshEpicLobby();refreshWardrobeLobby();}
$('heroOutfit').onchange=()=>{if(!selectHeroOutfit($('heroOutfit').value))refreshWardrobeLobby()};
$('heroEpicPreview').onclick=()=>{if(!heroEpicCount(selected))return;const b=$('heroEpicPreview');globalThis.rampageEpicPreview=!globalThis.rampageEpicPreview;b.textContent=globalThis.rampageEpicPreview?'预览原形':'预览觉醒';b.setAttribute?.('aria-pressed',String(globalThis.rampageEpicPreview));$('previewPanel').classList.toggle('epicPreview',globalThis.rampageEpicPreview)};
function campaignUnlocked(){return Math.max(0,Math.min(campaignStages.length-1,Math.trunc(Number(best.campaignUnlocked)||0)))}
const campaignOptions=campaignStages.map(({name,focus},index)=>{
 const option=document.createElement('option');
 option.value=String(index);option.textContent=`第 ${index+1} 关 · ${name} / ${focus}`;
 $('campaignStage').append(option);
 return option;
});
function campaignHint(){const i=Math.max(0,Math.min(7,Number($('campaignStage').value)||0));$('campaignHint').textContent=campaignTactics[i].hint;}
$('campaignStage').onchange=campaignHint;
// First-sortie guidance is non-modal and never modifies simulation state or randomness.
let guideEnabled=true;try{guideEnabled=localStorage.getItem('rampage-guide-v24')!=='off'}catch{}
function setGuideEnabled(value){guideEnabled=Boolean(value);try{localStorage.setItem('rampage-guide-v24',guideEnabled?'on':'off')}catch{}$('guideToggle').textContent='新手提示：'+(guideEnabled?'开':'关');if(!guideEnabled)$('sortieGuide').hidden=true}
function sortieGuideText(a){
 if(!a)return '';
 if(isEndless(a)){
  if(a.t>=60)return '';
  const threat=(a.defense<=70&&a.wave<=3?nearestBreachThreat(a):null)||earlyBreachThreat(a);
  if(threat)return '先拦截'+laneName(threat.lane)+'道近处敌人 · 再选光幕。';
  if(supportDeparture(a))return '援军即将撤离 · 补援军或提升永久火力。';
  if(a.defense<=70&&a.weaponLevel===0)return '防线受损 · 兼顾援军、攻击及武器进阶。';
  if(a.t>=3&&a.firstGateAt==null)return '人数光幕提供20秒援军 · 攻击与武器强化本局保留。';
  if(a.firstGateAt!=null&&a.weaponLevel===0)return '武器未进阶 · 援军撑前期，兼顾武器进阶。';
  if(a.firstEvolutionAt!=null)return '流派已进化 · 续援军、补火力，再探索融合。';
  if(a.firstAwakenAt!=null)return '2/4已觉醒 · 兼顾援军与火力，再冲4/4。';
  if(a.firstGateAt!=null)return '援军会撤离 · 兼顾火力与2/4觉醒。';
  return '自动射击 · 滑动换道 · 远点跨两格及以上 / Q、E 闪现。';
 }
 if(a.t>=42||a.firstEvolutionAt!=null&&a.t>=a.firstEvolutionAt+3)return '';
 if(a.firstEvolutionAt!=null)return '流派成型！试着搭配另一种流派，探索融合。';
 if(a.firstAwakenAt!=null)return '同一流派达到 4/4 即完成进化。留意防线与敌方预警。';
 if(a.firstGateAt!=null)return '选择同一流派光幕：2/4 觉醒，4/4 进化。';
 if(a.t>=3)return '移动到有利光幕所在轨道，红色代价看清再选。';
 return '自动射击 · 滑动换道 · 远点跨两格及以上 / Q、E 闪现。';
}
function updateSortieGuide(){if(!guideEnabled)return;const el=$('sortieGuide');const text=phase==='play'?sortieGuideText(s):'';if(el.textContent!==text)el.textContent=text;if(el.hidden!==!text)el.hidden=!text;if(phase==='play'&&!text)setGuideEnabled(false)}
$('guideToggle').onclick=()=>setGuideEnabled(!guideEnabled);
$('guideToggle').textContent='新手提示：'+(guideEnabled?'开':'关');
function trainingStatus(){const level=best.training||0,coins=best.coins||0,cost=100+50*level;return {level,coins,cost,affordable:coins>=cost,bonus:level*5}}
function refreshTraining(){const {level,coins,cost,affordable,bonus}=trainingStatus(),text=`永久攻击 +${bonus}%（Lv.${level}） · 战役2–8关实际 +${Math.round((trainingAttackMultiplier('campaign',1,level)-1)*100)}% · 金币 ${coins}/${cost} · `+(affordable?'可强化，下局立即生效。':`还差 ${cost-coins} 金币，继续作战即可积累。`);$('trainingLevel').textContent='Lv.'+level;$('trainingBonus').textContent='攻击 +'+bonus+'%';$('trainingCoins').textContent=coins+' 金币';$('trainingNext').textContent='Lv.'+level+' → Lv.'+(level+1)+' · 无限 / 战役首关 +'+bonus+'% → +'+(bonus+5)+'% · 战役2–8关 +'+Math.round((trainingAttackMultiplier('campaign',1,level)-1)*100)+'% → +'+Math.round((trainingAttackMultiplier('campaign',1,level+1)-1)*100)+'% · 消耗 '+cost+' 金币';$('trainingHint').textContent=text;$('reportTrainHint').textContent='强化永久提高基础攻击；战役2–8关10级后边际增益递减。'+text;for(const id of ['train','reportTrain']){const b=$(id);b.disabled=!affordable;b.textContent=`强化攻击 ${level>=10?'（战役边际递减）':'+5%'} · ${cost} 金币`}}
function purchaseTraining(){if(phase!=='menu'&&phase!=='end')return false;const {cost,affordable,level}=trainingStatus();if(!affordable)return false;best.coins-=cost;best.training=level+1;try{localStorage.setItem('rampage-v01',JSON.stringify(best))}catch{}refreshTraining();refreshLobbyRecord();return true}
function refreshLobbyRecord(){$('lobbyCoins').textContent=String(best.coins||0);$('record').textContent=`无限纪录：${best.kills||0} 击杀 · ${best.level||1} 级 | 通关 ${best.wins||0} 次 | 金币 ${best.coins||0}`;}
function menu(){$('heroHealth').hidden=true;setHudDetails(false);combatHaptics(false);$('bestiaryPanel').hidden=true;$('sortieGuide').hidden=true;cancelGesture();hideRoundReport();showRole();refreshExploration();$('achievementsPanel').hidden=true;$('codexPanel').hidden=true;const unlocked=campaignUnlocked();campaignOptions.forEach((option,i)=>{option.disabled=i>unlocked});$('campaignStage').value=String(unlocked);campaignHint();refreshTraining();phase='menu';s=null;showLobbySection('battle');refreshWardrobeLobby();refreshBlinkHUD(null);$('menu').hidden=false;$('hud').hidden=true;$('overlay').hidden=true;refreshLobbyRecord();}
roles.forEach((r,i)=>{let b=document.createElement('button'),img=document.createElement('img'),name=document.createElement('span'),tag=document.createElement('small');b.type='button';b.style.setProperty?.('--hero-accent',r.color);img.src=globalThis.rampageHeroPortraits?.['./assets/portraits/hero'+i+'.png']||'assets/portraits/hero'+i+'.png';img.alt='';name.textContent=r.name;tag.textContent=['策略','反击','元素','重炮'][i];b.append(img);b.append(name);b.append(tag);b.classList.toggle('active',i===selected);b.setAttribute?.('aria-pressed',String(i===selected));b.onclick=()=>{selected=i;showRole();[...$('characters').children].forEach((x,j)=>{x.classList.toggle('active',i===j);x.setAttribute?.('aria-pressed',String(i===j))})};$('characters').append(b)});
// Reset the backing store on a new round, never during ordinary frame rendering.
 // Reassigning width (even unchanged) resets the bitmap and 2D drawing state per HTML canvas semantics.
 // Avoid native ctx.reset(): CI captured a previous-round overlay reappearing after that reset path.
function resetForeground(){canvas.width=canvas.width;ctx.setTransform(D,0,0,D,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
 // Flush the cleared backing store once per round; Chromium may otherwise retain a deferred old layer.
 try{ctx.getImageData?.(0,0,1,1)}catch{}
}
function clearForeground(){ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.clearRect(0,0,canvas.width,canvas.height);ctx.setTransform(D,0,0,D,0,0)}
function start(mode,requestedStage=0){resetForeground();setHudDetails(false);$('heroHealth').hidden=true;$('weatherStatus').hidden=true;$('bestiaryPanel').hidden=true;cancelGesture();hideRoundReport();const campaignStage=mode==='campaign'&&Number.isInteger(requestedStage)&&requestedStage>=0&&requestedStage<=campaignUnlocked()?requestedStage:0;$('nextStage').hidden=true;$('codexPanel').hidden=true;$('achievementsPanel').hidden=true;let r=roles[selected];const research=Number($('researchRoute').value)-1,eliteChallenge=mode==='campaign'&&$('eliteMode').value==='1'&&explorationUnlocked('conqueror');floats=[];effects=[];particles.length=0;portalFlashes.length=0;s={eliteChallenge,researchRecipe:Number.isInteger(research)&&research>=0&&research<fusionRecipes.length&&explorationUnlocked('collector')?research:-1,fusionMask:0,iceStormReady:0,overclockReady:0,overclockUntil:0,talentCount:0,talentCharge:0,counterReady:0,counterUntil:0,buildPoints:buildRoutes.map(()=>0),voidReady:0,peakTeam:1,peakDps:0,defeated:[],support:[],supportIncoming:[],mode,campaignStage,world:mode==='campaign'?campaignStages[campaignStage].world:selectedWorld(),skin:selectedSkin(),role:selected,outfitTier:wardrobeEntry(selected).outfit,funCostume:funCostumeState().equipped,t:0,lane:0,x:0,laneVelocity:0,hp:r.hp,maxHp:r.hp,damage:r.damage*trainingAttackMultiplier(mode,campaignStage,best.training||0),rate:r.rate,shots:1,team:1,army:[1,0,0,0,0,0,0,0],timers:[0,0,0,0,0,0,0,0],casualties:0,coins:0,nestTimer:30,weapon:0,weaponLevel:0,quality:0,loot:[],lootTimer:8,element:null,flame:0,chain:0,blast:0,leech:0,crit:.08,armor:0,frost:0,fusion:false,level:1,xp:0,kills:0,wave:1,enemies:[],gates:[],bullets:[],hostile:[],spawn:0,gate:.5,fire:0,bossWave:0,lockedTime:0,rageUntil:0,breach:null,defense:defenseMax,heroRide:false,notice:'',noticeTime:0};globalThis.rampageTheme?.lock(s);particles=[];$('defense').style.width='100%';$('defense').style.background='#64c9bd';$('defenseText').textContent='防线 100%';$('buildProgress').textContent=buildSummary(s);$('heroTalent').textContent=heroTalentText(s);refreshTacticalStrip(s);phase='play';refreshBlinkHUD(s);refreshAirstrikeHUD(s);refreshBattleHeader(s,{surge:false,rest:false},false);$('tacticalAlert').hidden=true;$('bossPanel').hidden=true;$('hudCombatStats').textContent='击杀 0 · 金币 0';growthState(s);eventRun(s);refreshFieldHUD(s);refreshGrowthHUD(s);combatHaptics(true);$('menu').hidden=true;$('overlay').hidden=true;$('hud').hidden=false;sampleRoundGrowth(s,armyDps(s));updateSortieGuide();navSync();}
$('train').onclick=()=>{if(phase==='menu')purchaseTraining()};$('reportTrain').onclick=()=>{if(phase==='end'&&s&&!s.won)purchaseTraining()};$('endless').onclick=()=>{if(syncLaunchReadiness())start('endless')};$('campaign').onclick=()=>{if(syncLaunchReadiness())start('campaign',Number($('campaignStage').value))};$('nextStage').onclick=()=>{if(phase==='end'&&s.won&&s.mode==='campaign'&&s.campaignStage+1<campaignStages.length)start('campaign',s.campaignStage+1)};$('retry').onclick=()=>{if(phase==='end'&&s)start(s.mode,s.campaignStage)};$('reportDiagnostics').onclick=()=>{if(phase!=='end')return;const open=$('perfInfo').hidden;$('perfInfo').hidden=!open;$('reportDiagnostics').textContent=open?'收起性能详情':'展开性能详情';$('reportDiagnostics').setAttribute?.('aria-expanded',String(open))};$('home').onclick=menu;$('resume').onclick=()=>{if(phase!=='pause')return;phase='play';refreshBlinkHUD(s);refreshAirstrikeHUD(s);combatHaptics(true);$('overlay').hidden=true;navSync()};$('pause').onclick=toggle;
function combatDetails(a){
 const roster=a.army.flatMap((n,i)=>n?[units[i].name+' '+n]:[]).join(' · ');
 const ultimate=[ultimateKind(a)==='orbital'?'轨道歼灭炮':ultimateKind(a)==='void'?'虚空黑洞':'',a.army[4]>=3?'末日战车':'',a.army[5]>=3?'泰坦机甲':'',a.fusion?'雷霆爆破':''].filter(Boolean);
 return [
  `生命 ${Math.max(0,Math.ceil(a.hp))}/${Math.ceil(a.maxHp)} · 防线 ${a.defense}% · ${qualities[a.quality][0]} · 金币 ${a.coins}`,
  '阵型 '+formation(a).name+' · '+epicProgress(a),
  roster,
  worldRules[a.world].name,
  `阵亡 ${a.casualties} · 伤员 ${(a.wounds||[]).filter(n=>n>0).length} · 诅咒 ${(a.curse||0)+(a.vulnerability||0)}`,
  `弹道 ${a.shots} · 闪电 ${a.chain} · 爆炸 ${a.blast} · 冰冻 ${a.frost}`,
  a.mode==='endless'?'自然吞噬 '+(a.feedCompleted||0)+' 次 · 打断 '+(a.feedInterrupted||0)+' 次':'',
  buildSummary(a,true),
  heroTalentText(a,true),
  ultimate.join(' · '),
 ].filter(Boolean).join('\n');
}
function toggle(){cancelGesture();if(phase==='play'){hideRoundReport();phase='pause';refreshBlinkHUD(s);refreshAirstrikeHUD(s);$('heroHealth').hidden=true;setHudDetails(false);refreshFieldHUD(s);refreshGrowthHUD(s);combatHaptics(false);$('sortieGuide').hidden=true;$('overlay').hidden=false;$('result').textContent='已暂停';$('summary').textContent='';$('pauseStats').hidden=false;$('perfInfo').hidden=false;$('combatDetails').hidden=false;$('combatDetails').textContent=combatDetails(s);$('resume').hidden=false;navSync()}else if(phase==='pause'){$('resume').click()}}
// Exact critically damped lateral motion: smooth acceleration and braking, independent of step partition.
function advanceLane(a,dt){
 const target=laneClamp(a.lane),v=a.laneVelocity||0,delta=a.x-target;
 if(Math.abs(delta)<.001&&Math.abs(v)<.025){a.x=target;a.laneVelocity=0;return}
 const omega=28,k=v+omega*delta,decay=Math.exp(-omega*dt);
 const x=target+(delta+k*dt)*decay,velocity=(v-omega*k*dt)*decay;
 a.x=laneClamp(x);a.laneVelocity=x!==a.x?0:velocity;
 if(Math.abs(a.x-target)<.001&&Math.abs(a.laneVelocity)<.025){a.x=target;a.laneVelocity=0}
}
// Active player blink is separate from normal lane motion. All cooldowns use simulation time.
const blinkSpecials=['火力 · 直射+12% / 2秒','雷霆 · 连锁附伤+15% / 2秒','冰霜 · 落点最多3敌减速1.2秒','军团 · 临时援军+2','堡垒 · 战斗承伤−15% / 1.5秒','虚空 · 冷却6秒'];
function blinkRoute(a){return a.blinkRouteLock??(a.buildPoints??[]).findIndex(p=>p>=4)}
function blinkBuff(a,route){return a.blinkSpecial===route&&a.t<(a.blinkSpecialUntil??0)}
// One charge per run; the duration is latched when spent, even if a route evolves mid-charge.
function blinkCharge(a){
 const remaining=Math.max(0,(a.playerBlinkReady??0)-a.t),duration=a.playerBlinkDuration??(blinkRoute(a)===5?6:8);
 return {remaining,ready:remaining===0,percent:remaining===0?100:Math.max(0,Math.min(99,Math.floor((1-remaining/duration)*100)))};
}
function settleBlinkCharge(a){
 if(phase!=='play'||!a.playerBlinkCharging||a.t<a.playerBlinkReady)return;
 a.playerBlinkCharging=false;sound('blinkReady');
}
function playerBlink(a,direction,target=undefined){
 if(phase!=='play'||!a||a!==s||![-1,1].includes(direction)||a.t<(a.playerBlinkReady??0))return false;
 // Logical lane is the previous accepted destination, not a frame-dependent interpolated position.
 const origin=laneNearest(a.lane),from=a.x,to=laneNearest(target??(origin+direction*2));
 if(Math.abs(to-origin)<2||Math.sign(to-origin)!==direction)return false;
 const route=blinkRoute(a);cancelGesture();a.x=a.lane=to;a.laneVelocity=0;a.playerBlinkDuration=route===5?6:8;a.playerBlinkReady=a.t+a.playerBlinkDuration;a.playerBlinkCharging=true;
 a.blinkSpecial=route;a.blinkSpecialUntil=a.t+(route===4?1.5:2);
 a.playerBlinkFX={from,to,z:.04,at:a.t,duration:.42,player:true,color:route>=0?buildRoutes[route].color:'#78e8ff'};
 if(route===2){const targets=a.enemies.filter(e=>!e.dead&&!e.fixed&&Math.abs(e.lane-to)<.48&&e.z>.06&&e.z<.55).sort((x,y)=>x.z-y.z).slice(0,3);for(const e of targets)e.slow=Math.max(e.slow||0,1.2)}
 if(route===3)grantSupport(a,2);
 sound('playerBlink',to,.04);announce(route>=0?'闪身步 · '+blinkSpecials[route]:'闪身步');refreshBlinkHUD(a);return true;
}
function refreshBlinkHUD(a){
 const panel=$('blinkControls'),visible=phase==='play'&&!!a;if(panel.hidden===visible)panel.hidden=!visible;if(!visible)return;
 const {remaining,ready,percent}=blinkCharge(a),route=blinkRoute(a),label=ready?'闪现就绪':'闪现 '+Math.ceil(remaining)+'s',status=$('blinkStatus');
 if(status.textContent!==label)status.textContent=label;
 const count=$('blinkChargeCount'),countLabel=ready?'1/1':'0/1';if(count.textContent!==countLabel)count.textContent=countLabel;if(panel.chargeReady!==ready){panel.chargeReady=ready;panel.classList.toggle('charged',ready)}
 if(panel.chargePercent!==percent){panel.chargePercent=percent;$('blinkChargeFill').style.width=percent+'%';$('blinkChargeTrack').setAttribute?.('aria-valuenow',String(percent))}
 const title='跨两格及以上 / Q、E · 单次充能'+(route===5?'6':'8')+'秒 · 无无敌'+(route>=0?' · '+blinkSpecials[route]:'');if(panel.title!==title)panel.title=title;
 const accent=route>=0?buildRoutes[route].color:'#78e8ff';if(panel.blinkAccent!==accent){panel.blinkAccent=accent;panel.style.setProperty?.('--blink-accent',accent)}
}
// One authoritative input path: a single command may never request a multi-lane move without a charge.
function moveToLane(target){
 if(phase!=='play'||!s||!Number.isFinite(target))return false;
 const origin=laneNearest(s.lane),to=laneNearest(target),delta=to-origin;
 if(!delta)return false;
 if(Math.abs(delta)>=2){
  if(playerBlink(s,Math.sign(delta),to))return true;
  s.lane=origin+Math.sign(delta);return false;
 }
 s.lane=to;return false;
}
function move(n){if(phase==='play'&&s)moveToLane(s.lane+n)}
function handleBattleKey(e){
 if(e.defaultPrevented||e.isComposing||e.ctrlKey||e.metaKey||e.altKey)return;
 // Keep native keyboard controls in the lobby, forms and focused editable fields.
 const target=e.target,key=e.key;
 if(target?.isContentEditable||['INPUT','SELECT','TEXTAREA'].includes(target?.tagName))return;
 if(key==='Escape'&&!navAtHome()){e.preventDefault();if(!e.repeat)gameBack();return}
 if(phase!=='play')return;
 if(['q','Q','e','E'].includes(key)){e.preventDefault();if(!e.repeat)move(key.toLowerCase()==='q'?-2:2);return}
 if(!['ArrowLeft','ArrowRight','a','d','A','D','f','F'].includes(key))return;
 e.preventDefault();if(e.repeat)return;
 if(['ArrowLeft','a','A'].includes(key))move(-1);else if(['ArrowRight','d','D'].includes(key))move(1);else changeFormation();
}
addEventListener('keydown',handleBattleKey);
function cancelGesture(){const old=gesture;gesture=null;if(old){try{if(canvas.hasPointerCapture?.(old.id))canvas.releasePointerCapture?.(old.id)}catch{}}}
function validGesture(e){return gesture&&gesture.id===e.pointerId&&gesture.state===s&&phase==='play'}
function swipeDirection(e){const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;return Math.abs(dx)>=gesture.threshold&&Math.abs(dx)>Math.abs(dy)*1.2?Math.sign(dx):0}
canvas.addEventListener('pointerdown',e=>{
 if(phase!=='play'||gesture||e.isPrimary===false||e.button!==0)return;
 gesture={id:e.pointerId,state:s,x:e.clientX,y:e.clientY,threshold:e.pointerType==='touch'?16:22,handled:false};
 try{canvas.setPointerCapture?.(e.pointerId)}catch{}
});
canvas.addEventListener('pointermove',e=>{if(!validGesture(e)||gesture.handled)return;const direction=swipeDirection(e);if(direction){gesture.handled=true;move(direction)}});
canvas.addEventListener('pointerup',e=>{
 if(!validGesture(e)){if(gesture?.id===e.pointerId)cancelGesture();return}
 const old=gesture,direction=old.handled?0:swipeDirection(e),tap=!old.handled&&!direction&&Math.hypot(e.clientX-old.x,e.clientY-old.y)<old.threshold;
 cancelGesture();
 if(direction){move(direction);return}
 if(!tap)return;
 if(typeof rebirthAngle!=='undefined'&&rebirthAngle){
  const P=globalThis.__battleRenderStats?.engine==='three-webgl2'&&renderer?renderer.project:project;
  moveToLane(rebirthLaneAtPoint(e.clientX,e.clientY,W,H,P));
 }else moveToLane(laneAtScreen(e.clientX,W));
});
for(const type of ['pointercancel','lostpointercapture'])canvas.addEventListener(type,e=>{if(gesture?.id===e.pointerId)cancelGesture()});
addEventListener('blur',cancelGesture);

function sound(t,lane=null,z=.045,quality=0,level=0){if(typeof battleAudio!=='undefined'){const played=battleAudio.play(t,lane==null?0:lane-(s?.x??0),z,quality,level);if(played&&t==='bossIntro'&&typeof battleMusic!=='undefined')battleMusic.duck?.()}}
function combatHaptics(active){if(typeof battleAudio!=='undefined'){if(active)battleAudio.begin?.();else battleAudio.stopHaptics?.()}}
// V2.4.1: report-only sidecar. Sample existing theoretical DPS; no RNG or save changes.
const roundGrowth=new WeakMap();
function roundRecord(a){let r=roundGrowth.get(a);if(!r){r={samples:[],step:2,next:0,weapon:0,rescue:0,trap:0};roundGrowth.set(a,r)}return r}
function sampleRoundGrowth(a,dps,final=false){
 const r=roundRecord(a),t=a.t;
 if(!Number.isFinite(t)||t<0||!Number.isFinite(dps)||dps<0||(!final&&t+1e-8<r.next))return;
 const p={t,dps};
 if(r.samples.length&&t<=r.samples.at(-1).t){if(final&&t===r.samples.at(-1).t)r.samples[r.samples.length-1]=p;return}
 if(r.samples.length>=120){r.samples=r.samples.filter((_,i)=>i%2===0);r.step*=2}
 r.samples.push(p);r.next=t+r.step;
}
function roundAdvice(a,win,cause){
 const r=roundRecord(a),p=buildRoutes.map((_,i)=>a.buildPoints?.[i]||0),strong=p.indexOf(Math.max(...p));
 let facts=win?(a.mode==='campaign'&&a.campaignStage+1<campaignStages.length?'通关成功，可以挑战下一关或尝试其他构筑。':'挑战完成，可以尝试其他英雄或构筑。'):cause==='breach'?'本局防线耗尽。优先清理近处敌人，避免为远处宝箱错过拦截时机。':a.hp<=0?'本局生命耗尽。注意危险轨道与远程弹道，适时换道或补充防御。':'本局战斗结束。可尝试另一条成长路线。';
 let next='';
 if(p[strong]<4)next=`下局可优先选择${buildRoutes[strong].name}光幕，先达2点觉醒，再达4点进化。`;
 else{let choice=null;for(const [i,f] of fusionRecipes.entries()){if(fusionActive(a,i))continue;const [x,y]=f.routes;for(const [u,v] of [[x,y],[y,x]]){const need=Math.max(0,4-p[u])+Math.max(0,2-p[v]);if(!choice||need<choice.need)choice={need,u,v,name:f.name}}}next=choice?`下局可尝试${choice.name}：${buildRoutes[choice.u].short}4点 + ${buildRoutes[choice.v].short}至少2点。`:'四种交叉融合均已激活，下一局可尝试其他英雄或挑战。'}
 if(!win&&cause==='breach'&&isEndless(a)&&a.wave<=4){
  const lane=a.breach&&Number.isFinite(a.breach.lane)?'最后漏怪：'+laneName(a.breach.lane)+'道。':'';
  next=lane+(a.weaponLevel===0?'武器仍未进阶；先兼顾援军、攻击及武器，再追求流派。':p[strong]<4?'流派尚未成型；先补援军或火力、拦截近敌，再冲4点。':'已完成流派进化；续援军、稳火力，保留闪现拦截侧翼。');
  const since=(a.breach?.t??a.t)-r.lastSupportOut;
  if(a.t<=60&&Number.isFinite(since)&&since>=0&&since<=12&&r.supportExpired>0){
   facts='本局防线耗尽；失守前'+Math.max(0,Math.round(since))+'秒有援军到期撤离（本局累计'+r.supportExpired+'人）。';
   next=lane+(a.weaponLevel===0?'武器仍未进阶；':'')+'援军仅支援20秒，撤离前补援军或提升永久火力，再选远处光幕。';
  }
 }
 if(r.trap&&!win)next+=' 本局触发过陷阱，注意红箱预警。';
 return [facts,next];
}
// Settlement uses the records captured at the start of this run, not the just-updated save.
function roundMoments(a){
 const r=growthState(a),items=[];
 const kills=Math.max(0,Math.floor(a.kills||0)),level=Math.max(0,Math.floor(a.level||0));
 if(r.baseline>0&&kills>r.baseline)items.push('击杀新纪录 '+kills.toLocaleString()+'（+'+(kills-r.baseline).toLocaleString()+'）');
 else if(r.baseline>0&&kills===r.baseline)items.push('追平个人击杀纪录');
 else if(r.baseline===0&&kills>0)items.push('首次击杀纪录 '+kills.toLocaleString());
 if(r.baselineLevel>0&&level>r.baselineLevel)items.push('等级新纪录 Lv.'+level);
 if(a.secretFusion)items.push('秘境融合达成');
 else if(Number.isFinite(a.firstFusionAt))items.push('流派融合达成');
 else if(Number.isFinite(a.firstEvolutionAt))items.push('流派进化达成');
 else if(Number.isFinite(a.firstAwakenAt))items.push('流派觉醒达成');
 if(a.cleanBoss)items.push('无伤首领挑战完成');
 if(a.raidVictories>0)items.unshift('世界首领击破 ×'+a.raidVictories);
 return items.slice(0,3);
}
function showRoundMoments(a){
 const items=roundMoments(a),r=growthState(a),gap=Math.max(0,r.baseline+1-(a.kills||0));
 $('reportMoments').hidden=!items.length;$('reportMoments').textContent=items.join(' · ');
 $('reportRecordTarget').hidden=!(r.baseline>0&&gap>0&&gap<=Math.max(5,Math.ceil(r.baseline*.25)));
 $('reportRecordTarget').textContent=$('reportRecordTarget').hidden?'':'距刷新原击杀纪录还差 '+gap.toLocaleString()+' 只';
}
function showGrowthReport(a,win,cause){
 sampleRoundGrowth(a,armyDps(a),true);const r=roundRecord(a),samples=r.samples,first=samples[0],last=samples.at(-1),peak=Math.max(1,...samples.map(p=>p.dps));
 const fmt=n=>Math.round(n).toLocaleString();
 $('reportGrowthText').textContent=first&&last?`起始 ${fmt(first.dps)} · 结算 ${fmt(last.dps)} · 采样峰值 ${fmt(Math.max(...samples.map(p=>p.dps)))}`:'暂无有效采样';
 $('reportGrowthChart').hidden=samples.length<2||last.t<=first.t;
 const span=last&&first?Math.max(.001,last.t-first.t):1;
 const path=samples.map((p,i)=>`${i?'L':'M'}${(8+304*(p.t-first.t)/span).toFixed(2)} ${(76-68*p.dps/peak).toFixed(2)}`).join(' ');
 $('reportGrowthLine').setAttribute?.('d',path);$('reportGrowthTime').textContent=last?`${Math.floor(last.t)}秒 · 采样间隔约${r.step}秒`:'无采样';
 $('reportLootStats').textContent=`武器箱 ${r.weapon} · 救援 ${r.rescue} · 陷阱触发 ${r.trap}`;
 const highlights=[],newEnemies=catalogRun(a).newCount||0,fusions=bitCount(a.fusionMask||0)+(a.secretFusion?1:0);
 if(a.newAchievements?.length)highlights.push('新成就 +'+a.newAchievements.length);if(newEnemies)highlights.push('新图鉴 +'+newEnemies);if(fusions)highlights.push('本局融合 '+fusions+' 种');if(Number.isFinite(a.firstEvolutionAt))highlights.push('达成进化');
 $('reportHighlight').hidden=!highlights.length;$('reportHighlight').textContent=highlights.join(' · ');
 const [facts,next]=roundAdvice(a,win,cause);$('reportAdvice').textContent=facts;$('reportNextBuild').textContent=next;
}
function hideRoundReport(){$('reportMore').open=false;$('reportSettings').open=true;setPanelMood('pause'); $('resultReport').hidden=true;$('retry').hidden=true;$('overlay').classList.toggle('roundResult',false);$('overlay').scrollTop=0; }
function growthTimeline(a){
 const milestones=[['首次强化',a.firstGateAt],['首次觉醒',a.firstAwakenAt],['首次进化',a.firstEvolutionAt],['首次融合',a.firstFusionAt]].filter(([,t])=>Number.isFinite(t));
 return milestones.length?' / '+milestones.map(([label,t])=>label+' '+t.toFixed(1)+'秒').join(' · '):'';
}
function setPanelMood(kind){const el=$('overlay');el.classList.toggle('panelVictory',kind==='victory');el.classList.toggle('panelDefeat',kind==='defeat');el.classList.toggle('panelPause',kind==='pause');$('panelBadge').textContent=kind==='victory'?'任务达成':kind==='defeat'?'战斗结束':'战斗暂停';$('panelSeal').textContent=kind==='victory'?'胜':kind==='defeat'?'终':'Ⅱ'}
function showRoundReport(a,win,cause){$('reportMore').open=false;$('reportSettings').open=false;setPanelMood(win?'victory':'defeat');showReportBuild(a);
 const num=n=>Math.max(0,Math.round(Number.isFinite(n)?n:0)).toLocaleString();
 const seconds=Math.max(0,Math.floor(a.t)),duration=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
 const campaign=a.mode==='campaign',percent=(value,max)=>Math.max(0,Math.min(100,Math.round(100*value/Math.max(1,max))));
 const hp=percent(a.hp,a.maxHp),defense=percent(a.defense??defenseMax,defenseMax);
 $('summary').textContent=campaign?`第 ${a.campaignStage+1} 关 · ${campaignStages[a.campaignStage].name}${a.eliteChallenge?' · 精英挑战':''}`:`无限模式 · ${worlds[a.world][0]}`;
 $('reportStatus').textContent=win?'任务完成':cause==='breach'?'防线完整度耗尽':'本局战斗结束';$('reportMotto').textContent=win?'荣耀属于坚持到最后的你':cause==='breach'?'守住防线，再战一次':'下一次，带着成长归来';
 $('reportWardrobe').hidden=!a.wardrobeReward;$('reportWardrobe').textContent=a.wardrobeReward?`英雄熟练度 +${a.wardrobeReward.points}${a.wardrobeReward.unlocked?' · 解锁 '+wardrobeNames[a.role][a.wardrobeReward.rank]:''}`:'';
 $('reportStatus').classList.toggle('victory',win);$('reportStatus').classList.toggle('defeat',!win);
 $('reportTime').textContent=duration;$('reportKills').textContent=num(a.kills);$('reportWave').textContent=campaign?`${Math.min(campaignFinalWave,a.wave)}/${campaignFinalWave}`:`第 ${num(a.wave)} 波`;$('reportCoins').textContent='+'+num(a.coins);
 $('reportLevel').textContent=num(a.level);$('reportCombo').textContent=num(a.peakCombo);$('reportIntercepts').textContent=num(a.intercepts);$('reportTeam').textContent=num(a.peakTeam||a.team);$('reportLosses').textContent=num(a.casualties);$('reportDps').textContent=num(a.peakDps);
 $('reportBuild').textContent=`${qualities[a.quality][0]} · ${weapons[a.weapon].name} +${a.weaponLevel}`;$('reportBuild').style.color=qualities[a.quality][2];$('reportEvolution').textContent=buildSummary(a,true)+growthTimeline(a)+(mysteryText(a)?' / '+mysteryText(a):'');$('reportTalent').textContent=heroTalentText(a,true)+' / '+epicProgress(a)+(a.heroEpic?' · '+heroEpics[a.role].perk:'');$('reportAchievements').textContent=a.newAchievements?.length?'新成就 · '+a.newAchievements.map(d=>d.name+'（'+d.reward+'）').join(' / '):'探索进度已记录 · '+explorationDefs.filter(d=>explorationUnlocked(d.id)).length+'/'+explorationDefs.length;refreshExploration();
 $('reportBestiary').textContent=catalogRun(a).newCount?'图鉴新增 '+catalogRun(a).newCount+' 种敌人':'图鉴遭遇与击败记录已保存';$('reportHealth').textContent=`生命 ${hp}%`;$('reportHealthBar').style.width=hp+'%';$('reportDefense').textContent=`防线 ${defense}%`;$('reportDefenseBar').style.width=defense+'%';
 $('reportTrainPanel').hidden=win;refreshTraining();showRoundMoments(a);showGrowthReport(a,win,cause);$('reportEvents').textContent='战场见闻 · '+(fieldEvents.filter((_,i)=>eventRun(a).mask&(1<<i)).map(d=>d.name).join(' · ')||'本局无特殊事件')+(eventRun(a).hunts?' · 猎手击破 '+eventRun(a).hunts:'');$('hud').hidden=true;$('resultReport').hidden=false;$('retry').hidden=false;$('retry').textContent=a.mode==='campaign'?'再战本关':'再战一次';$('overlay').classList.toggle('roundResult',true);$('perfInfo').hidden=true;$('reportDiagnostics').textContent='展开性能详情';$('reportDiagnostics').setAttribute?.('aria-expanded','false');$('overlay').scrollTop=0;
}
function announce(t){s.notice=t;s.noticeTime=2.2;s.noticeTone=''}
function surgeNoticePlan(kind,count=0){
 if(kind==='manual')return {tone:'manual',text:'加点难度！ · '+count+'只 · 无成长奖励'};
 if(kind==='extreme')return {tone:'extreme',text:'极限怪潮 · 四轨进攻！'};
 if(kind==='fusion')return {tone:'fusion',text:'异种狂欢 · 小心吞噬进化！'};
 return {tone:'surge',text:'怪潮来袭 · 热身结束！'};
}
function refreshBattleNotice(a){
 const n=$('notice'),visible=!!a&&phase!=='end'&&a.noticeTime>0,success=!!a&&phase!=='end'&&a.fusionNoticeUntil>a.t&&(!visible||a.noticeTone==='fusion'),t=success?a.fusionNoticeText:visible?a.notice:'',tone=success?'fusion':visible?a.noticeTone||'':'';
 if(n.textContent!==t)n.textContent=t;
 if(n.noticeTone!==tone){n.noticeTone=tone;n.setAttribute?.('data-tone',tone)}
}
function announceSurge(a,kind,count=0){
 if(a!==s||a.mode!=='endless')return false;
 if(kind==='fusion'&&(a.lastFusionNoticeWave===a.wave||a.noticeTime>0))return false;
 const p=surgeNoticePlan(kind,count);announce(p.text);a.noticeTone=p.tone;
 if(kind==='fusion')a.lastFusionNoticeWave=a.wave;
 refreshBattleNotice(a);return true;
}
function finish(win,cause=null){if(phase==='end')return;cancelGesture();phase='end';refreshBlinkHUD(s);refreshAirstrikeHUD(s);$('heroHealth').hidden=true;setHudDetails(false);refreshFieldHUD(s);refreshGrowthHUD(s);combatHaptics(false);$('sortieGuide').hidden=true;if(s.mysteryTrial?.status==='active')s.mysteryTrial.status='expired';s.won=win;s.breach=cause==='breach'?s.breach:null;settleExploration(s,win);settleCatalog(s);settleVariants(s);settleFieldEvents(s);settleHeroEpic(s);settleHeroWardrobe(s,win);const hasNext=win&&s.mode==='campaign'&&s.campaignStage+1<campaignStages.length;if(hasNext)best.campaignUnlocked=Math.max(campaignUnlocked(),s.campaignStage+1);$('nextStage').hidden=!hasNext;best.kills=Math.max(best.kills||0,s.kills);best.level=Math.max(best.level||1,s.level);if(win)best.wins=(best.wins||0)+1;try{localStorage.setItem('rampage-v01',JSON.stringify(best))}catch{}$('overlay').hidden=false;$('resume').hidden=true;$('combatDetails').hidden=true;$('pauseStats').hidden=true;$('perfInfo').hidden=false;$('bossPanel').hidden=true;$('notice').textContent='';$('result').textContent=win?'通关成功！':cause==='breach'?'防线失守':'暴走终止';showRoundReport(s,win,cause);navSync()}
function rangedBoltHp(e){return Math.max(45,e.max*.18*projectileBaseHp/(enemyBaseHp*normalHpGrowth(e.bornWave)))}
// Ranged attacks commit to a lane before firing. The original cadence is measured
// from charge start, not release, so warning time does not compound every cycle.
// One genuine, telegraphed lateral teleport per rare hunter. No damage or immunity.
function updateHunterBlink(a,e,dt,locked){
 if(!e.rareHunt||e.dead||e.blinkSpent||locked||e.z<=.29||e.z>.78)return false;
 if(e.blinkCast){
  const c=e.blinkCast;c.left-=dt;if(c.left>1e-9)return false;
  e.blinkCast=null;e.blinkSpent=true;
  if(a.enemies.some(o=>o!==e&&!o.dead&&Math.abs(o.lane-c.to)<.35&&Math.abs(o.z-e.z)<.09))return false;
  const from=e.lane;e.lane=c.to;e.targetLane=null;
  a.blinkEffects??=[];if(a.blinkEffects.length>=4)a.blinkEffects.shift();
  a.blinkEffects.push({from,to:c.to,z:e.z,at:a.t,duration:.42});sound('hunterBlink',e.lane,e.z);return true;
 }
 if(e.rangedCast||e.melee||a.t<(e.blinkReady??Infinity))return false;
 const candidates=battleLanes.filter(l=>Math.abs(l-e.lane)>=2&&Math.abs(l-a.x)>=.85&&!a.enemies.some(o=>o!==e&&!o.dead&&Math.abs(o.lane-l)<.35&&Math.abs(o.z-e.z)<.12));
 if(!candidates.length)return false;
 const to=candidates[Math.floor(Math.random()*candidates.length)];e.blinkCast={from:e.lane,to,left:.7,total:.7};return false;
}
function updateRangedAttack(a,e,dt){
 if(e.dead||e.boss||e.nest||![3,6,11,12,14].includes(e.kind))return;
 if(e.z<=.16){e.rangedCast=null;return;}
 if(e.blinkCast)return;
 if(e.rangedCast){
  const cast=e.rangedCast;cast.left-=dt;
  if(cast.left>1e-9)return;
  e.rangedCast=null;e.lastAttack=a.t;
  const hp=rangedBoltHp(e)*(campaignTactic(a)?.bolt??1);
  if(e.kind>=11){if(a.hostile.length<150)a.hostile.push({lane:cast.lane,z:e.z,power:e.kind===12?.11:.09,speed:e.kind===12?.38:.28,hp,maxHp:hp,kind:e.kind===12?'drone':'mage'});burst(e.lane,e.z,kinds[e.kind].color,6);sound('enemyDrone',e.lane,e.z);return}
  a.hostile.push({lane:cast.lane,z:e.z,power:e.kind===3?.12:.15,speed:e.kind===3?.36:.30,hp,maxHp:hp,kind:e.kind===3?'drone':'mage'});
  sound(e.kind===3?'enemyDrone':'enemyMage',e.lane,e.z);
  if(e.kind===6&&e.z>.35)enemy(false,0,e.lane,e.z+.07,true);
  return;
 }
 if(e.z<.75&&e.shot<=0){
  const total=e.kind>=11?(e.kind===12?1.05:.85):e.kind===3?.45:.80;
  const target=rangedTarget(a,e),cross=target!==e.lane&&e.kind!==12;
  e.rangedCast={lane:target,left:cross?Math.max(total,.8):total,total:cross?Math.max(total,.8):total,cross};
  e.shot=e.kind>=11?4.5:campaignAttackInterval(a,e);
 }
}

// One telegraphed melee attack per approaching wolf/bomber. Resolve only after
// player projectiles; dead enemies cannot strike. Breach penalties stay separate.
function meleeMotion(a,e,dt){
 if(e.dead||e.boss||e.nest||(![1,7,13].includes(e.kind)))return 1;
 let m=e.melee;
 if(!m){if(e.z>.25||e.z<=.16)return 1;
  const total=e.kind===13?1.05:e.kind===1?.55:.80;e.melee={state:'windup',lane:e.lane,left:total,total};return 0;
 }
 if(m.state==='windup'){m.left-=dt;if(m.left>1e-9)return 0;m.state=e.kind===1||e.kind===13?'dash':'armed';e.lastAttack=a.t;}
 if(m.state==='dash')return e.kind===13?1.85:campaignTactic(a)?.dash??1.7;
 if(m.state==='recover'){m.left-=dt;if(m.left>1e-9)return 0;m.state='spent';}
 return 1;
}
function breachLoss(a,e){const heavy=e.elite||e.kind===2||e.kind===9||e.kind===13,base=a.mode==='campaign'&&!a.eliteChallenge?(e.nest?36:heavy?28:16):(e.nest?40:heavy?35:20);return isEndless(a)&&a.wave<=2?Math.ceil(base*(a.wave===1?.5:.75)):base}
function contactDamage(a,e){return (1-a.armor)*(1+.08*(a.vulnerability||0))*Math.min(a.maxHp*.35,10*Math.pow(1.09,a.wave-1)*(e.elite?1.5:1))}
function resolveMelee(a,e){
 const m=e.melee;if(e.dead||m?.state!=='dash'||e.z>.115)return false;
 m.state='recover';m.left=e.kind===13?.8:.35;if(e.kind===13)e.exoticWeakUntil=a.t+1.25;e.lastAttack=a.t;e.meleeContactResolved=true;
 if(Math.abs(m.lane-a.x)<.65){hurtArmy(a,contactDamage(a,e));burst(m.lane,.08,'#ff9268',8);sound('hurt');announce(e.kind===13?'蛮牛撞击命中！':'狼人冲锋命中！')}
 else{heroCounter(a);burst(m.lane,.08,'#b8e3ee',5);announce('闪避冲锋！')}
 return true;
}
// Replace an existing spawn slot, not an extra enemy. Keep opening waves readable.
function exoticKind(a,base,d){if(a.wave<3||d.rest||a.t<(a.nextExoticAt??0)||a.enemies.some(e=>!e.dead&&e.kind>=11&&e.kind<=14))return base;return Math.random()<.23?11+a.world:base}
function randomEnemyKind(){return (s.wave>=3&&Math.random()<.24?(Math.random()<.68?9:10):s.wave>=2&&Math.random()<.30?(s.wave>=3&&Math.random()<.4?6:3):Math.floor(Math.random()*Math.min(8,2+Math.floor(s.wave/2))))}
function enemy(boss=false,kind=null,lane=null,z=1.18,small=false,fixed=false,mini=false,bonusWave=false,plainPrey=false){if(s.enemies.length>=MAX_ENEMIES&&!boss)return;kind=boss?8:kind??randomEnemyKind();const stageHp=campaignEnemyMultiplier(s,boss&&!mini);let d=difficulty(s.wave,s.t),elite=!boss&&!small&&!bonusWave&&Math.random()<Math.min(.27,.025*s.wave)&&!plainPrey,hp=(boss?bossBaseHp(s.wave,fixed,mini):enemyBaseHp*kinds[kind].hp*normalHpGrowth(s.wave)*d.hp)*stageHp*(elite?2.2:1)*(small?.38:1)*(boss?1:worldRules[s.world].enemyHp);hp*=threatScale()*endlessPressure(s);const shield=kind===9?hp*1.15:kind===3?hp*.45:0;if(fixed)beginCleanBoss(s);s.enemies.push({lane:lane??(boss?laneCenter:laneRandom()),z,hp,max:hp,boss,fixed,mini,bonusWave,bornWave:s.wave,kind,elite,small,hit:0,slow:0,shot:2+Math.random(),stage:1,shield,shieldMax:shield,bossAge:0,visualBornAt:s.t,healTimer:2.5});if(s.wave>=12&&!boss&&!small&&!bonusWave&&!plainPrey&&Math.random()<Math.min(.35,.08+(s.wave-12)*.008))mutateEnemy(s.enemies.at(-1),['巨型','狂暴','晶化'][Math.floor(Math.random()*3)]);if(!bonusWave)catalogQueue(s,s.enemies.at(-1));}

const manualSurgeCooldown=30,manualSurgeMin=20,manualSurgeMax=40,manualSurgeSpacing=.05;
function manualSurgeSize(a){return Math.min(manualSurgeMax,manualSurgeMin+4*Math.floor(Math.max(0,a?.t||0)/60))}
function manualSurgeTails(a){return battleLanes.map(l=>a.enemies.reduce((z,e)=>!e.dead&&Math.abs(e.lane-l)<.4?Math.max(z,formationDepth(e)):z,0))}
function manualSurgePlan(a,size){
 const tails=manualSurgeTails(a),plan=[];
 for(let i=0;i<size;i++){
  const idx=tails.indexOf(Math.min(...tails)),z=Math.max(1.18,tails[idx]+manualSurgeSpacing);
  if(z>1.65+1e-8)return null;
  tails[idx]=z;plan.push({lane:battleLanes[idx],z,kind:i%3===2?1:0});
 }
 return plan;
}
function manualSurgeState(a){
 const size=manualSurgeSize(a);
 if(!a||a.mode!=='endless'||phase!=='play')return {ready:false,label:'仅无限模式',size};
 const remaining=Math.max(0,(a.manualSurgeAt??8)-a.t);
 if(remaining>0)return {ready:false,label:Math.ceil(remaining)+'s',size};
 if(a.enemies.some(e=>!e.dead&&(e.boss||e.nest))||a.mysteryTrial?.status==='active')return {ready:false,label:'特殊战斗中',size};
 const live=a.enemies.filter(e=>!e.dead);
 if(live.length>4||live.some(e=>e.bonusWave)||a.enemies.length+size>MAX_ENEMIES-12)return {ready:false,label:'先清理怪物',size};
 const slots=manualSurgeTails(a).reduce((n,z)=>n+Math.max(0,1+Math.floor((1.65-Math.max(1.18,z+manualSurgeSpacing)+1e-8)/manualSurgeSpacing)),0);
 if(slots<size)return {ready:false,label:'等待入场空间',size};
 return {ready:true,label:'就绪',size};
}
function callManualSurge(a=s){
 if(a!==s)return false;
 const state=manualSurgeState(a);if(!state.ready)return false;
 const plan=manualSurgePlan(a,state.size);if(!plan)return false;
 a.manualSurgeAt=a.t+manualSurgeCooldown;a.manualSurges=(a.manualSurges||0)+1;a.manualSurgeSpawned=(a.manualSurgeSpawned||0)+plan.length;
 for(const p of plan){enemy(false,p.kind,p.lane,p.z,false,false,false,true);beginRoadEntry(a.enemies.at(-1))}
 announceSurge(a,'manual',plan.length);refreshManualSurgeHUD(a);return true;
}
function refreshManualSurgeHUD(a){
 const panel=$('manualSurge'),visible=phase==='play'&&a?.mode==='endless';if(panel.hidden===visible)panel.hidden=!visible;if(!visible)return;
 const state=manualSurgeState(a),label=$('manualSurgeLabel'),count=$('manualSurgeCount');if(label.textContent!==state.label)label.textContent=state.label;
 const title='加点难度 · '+state.size+'只';if(count.textContent!==title)count.textContent=title;
 const aria=title+'，'+state.label+'，无成长奖励';if(panel.surgeAria!==aria){panel.surgeAria=aria;panel.setAttribute?.('aria-label',aria)}
 if(panel.disabled===state.ready)panel.disabled=!state.ready;
}
$('manualSurge').onclick=()=>callManualSurge();

function markGiant(e,world=false){e.giant=true;e.worldBoss=world;e.lane=world?laneCenter:(Math.random()<.5?(battleLanes[0]+battleLanes[1])/2:(battleLanes[2]+battleLanes[3])/2);e.hp*=world?3:1.7;e.max=e.hp;e.hitWidth=world?1.65:.99;return e}
function spawnNest(){if(s.enemies.length>=MAX_ENEMIES||s.enemies.some(e=>e.nest&&!e.dead))return;enemy(false,2,laneRandom(),.93);let e=s.enemies.at(-1);e.nest=true;e.mutation=null;e.speedBoost=1;e.hitWidth=undefined;e.shield=e.shieldMax=0;e.hp=e.max=nestBaseHp*difficulty(s.wave,s.t).hp*campaignEnemyMultiplier(s)*threatScale()*endlessPressure(s);e.shot=1.5}
function burst(lane,z,color,n=9){if(particles.length>500)return;for(let i=0;i<n;i++)particles.push({lane:lane+(Math.random()-.5)*.2,z,dx:(Math.random()-.5)*2,dy:-Math.random()*2,life:.35+Math.random()*.35,color})}
// Guardians cannot shield bosses, other guardians or targets with an existing shield.
// PLAYER FEEDBACK IV: one visible commitment per predator, never a teleport or extra attack.
const predatorFeedCap=2,predatorFeedTime=.9,predatorHuntTime=.8;
function predatorPrey(e,o){return o!==e&&!o.dead&&!o.bonusWave&&!o.boss&&!o.nest&&!o.elite&&!o.mutation&&!o.rareHunt&&!o.roadEntry&&!o.feedCast&&!o.huntCast&&!o.fusionPredator&&!(o.feeds>0)&&!o.blinkCast&&!o.rangedCast&&o.targetLane==null&&![8,11,12,13,14].includes(o.kind)&&Math.abs(o.z-e.z)<(e.predatorPack&&o.predatorPack===e.predatorPack?.36:.12)&&Math.abs(o.lane-e.lane)<.4}
function fusionStageScale(feeds){return [1,1.35,1.75][Math.min(2,Math.max(0,feeds||0))]}
function refreshFusionGrowth(e,dt){if(e.feeds){const target=fusionStageScale(e.feeds);e.feedVisualScale=Math.min(target,(e.feedVisualScale??target)+Math.max(0,dt)*.8)}}
function predatorLaneFree(a,e,l){return !a.enemies.some(o=>o!==e&&!o.dead&&Math.abs(o.lane-l)<.4&&Math.abs(o.z-e.z)<.09)}
function cancelPredatorFeed(a,e){if(!e.feedCast)return;e.feedCast=null;e.feedTimer=e.predatorPack&&a.mode==='endless'?1.2:4;a.feedInterrupted=(a.feedInterrupted||0)+1}
function updatePredator(a,e,dt,locked=false){
 if((e.kind!==5&&!e.fusionPredator)||e.dead||e.boss||e.nest||e.bonusWave)return;
 refreshFusionGrowth(e,dt);
 const early=!!e.predatorPack&&a.mode==='endless'&&a.wave>=3;
 if(locked||e.roadEntry||e.z<.25||e.z>(early?1.16:.85)||a.wave<6&&!early||e.blinkCast){cancelPredatorFeed(a,e);e.huntCast=null;return}
 if(e.feedCast){
  const c=e.feedCast;
  if(!predatorPrey(e,c.prey)||(e.lastBodyHit??-100)>c.at||(c.prey.lastBodyHit??-100)>=c.at){cancelPredatorFeed(a,e);return}
  // Actual prey depth converges at a bounded speed, preserving lane and hit position.
  const target=e.z+(c.prey.z>=e.z?.015:-.015),pull=target-c.prey.z;
  c.prey.z+=Math.sign(pull)*Math.min(Math.abs(pull),Math.max(0,dt)*.24);
  c.left-=dt;if(c.left>1e-9)return;
  e.feedCast=null;e.feedTimer=early?.55:5;
  if((e.feeds||0)>=predatorFeedCap)return;
  e.feedTrace={lane:c.prey.lane,z:c.prey.z};c.prey.dead=true;recordEcology(a,e,c.prey,'feed');a.feedCompleted=(a.feedCompleted||0)+1;
  e.feedBase??=e.max;const gain=Math.min(e.feedBase*.20,Math.max(0,e.feedBase*1.4-e.max));
  e.feedVisualScale=e.feedVisualScale??fusionStageScale(e.feeds);
  e.feeds=(e.feeds||0)+1;if(early&&a.wave>=6)e.speedBoost=Math.max(e.speedBoost||1,1+e.feeds*.4);e.feedKinds??=[];e.feedKinds.push(c.prey.kind);
  if(c.prey.kind!==e.kind)a.crossSpeciesFeeds=(a.crossSpeciesFeeds||0)+1;
  a.feedSpeciesMask=(a.feedSpeciesMask||0)|(1<<e.kind);
  e.max+=gain;e.hp=Math.min(e.max,e.hp+gain);e.feedEvolvedAt=a.t;if(a.mode==='endless'){a.fusionNoticeUntil=a.t+4;a.fusionNoticeText='异种进化！ · '+laneName(laneNearest(e.lane))+'道 · '+Math.round(fusionStageScale(e.feeds)*100)+'%'}if(e.feeds===2)a.feedMatured=(a.feedMatured||0)+1;burst(e.lane,e.z,'#e39aff',16);sound('fusionFeed',e.lane,e.z);return
 }
 if(e.huntCast){
  const c=e.huntCast;c.left-=dt;if(c.left>1e-9)return;
  e.huntCast=null;e.nextHuntAt=a.t+6;
  if(predatorLaneFree(a,e,c.to)&&Math.abs(c.to-e.lane)<=1.05)e.targetLane=c.to;
  return
 }
 if(e.targetLane!=null||a.enemies.some(p=>!p.dead&&p.feedCast?.prey===e))return;
 // Existing wave and spawn cadence; at most two simultaneous feeding/hunt telegraphs.
 if(a.enemies.filter(o=>!o.dead&&(o.feedCast||o.huntCast)).length>=2)return;
 e.feedTimer=(e.feedTimer??3)-dt;
 if(e.feedTimer<=0&&(e.feeds||0)<predatorFeedCap){
  e.feedTimer=early?.15:3;const prey=a.enemies.find(o=>predatorPrey(e,o)&&!a.enemies.some(p=>!p.dead&&p.feedCast?.prey===o));
  if(prey){const duration=early?.45:predatorFeedTime;e.feedCast={prey,at:a.t,left:duration,total:duration};a.feedAttempts=(a.feedAttempts||0)+1;return}
 }
 if(e.kind!==5||a.wave<6||a.t<(e.nextHuntAt??((e.visualBornAt??0)+3))||e.z<.39||e.z>.72)return;
 const from=laneNearest(e.lane),target=laneNearest(a.x),to=from+Math.sign(target-from);
 e.nextHuntAt=a.t+3;
 if(to!==from&&battleLanes.includes(to)&&predatorLaneFree(a,e,to))e.huntCast={from,to,left:predatorHuntTime,total:predatorHuntTime};
}
function healAllies(a,e,dt){
 if(e.dead||e.kind!==10)return;
 e.healTimer=(e.healTimer??2.5)-dt;if(e.healTimer>0)return;e.healTimer=2.5;
 let count=0;
 for(const o of a.enemies){
  if(o===e||o.dead||o.nest||o.hp>=o.max||Math.abs(o.z-e.z)>=.23||(!o.boss&&Math.abs(o.lane-e.lane)>1.05)||a.t<(o.nextPriestHeal??0))continue;
  o.nextPriestHeal=a.t+2.5;o.hp=Math.min(o.max,o.hp+o.max*(o.boss?.01:campaignTactic(a)?.heal??.07));recordEcology(a,e,o,'heal');
  if(effects.length<70)effects.push({a:e.lane,b:o.lane,z:e.z,z2:o.z,life:.3,heal:true});if(++count>=3)break;
 }
}
function shieldAllies(a,e,dt){if(e.dead||e.kind!==9)return;e.auraTimer=(e.auraTimer??3)-dt;if(e.auraTimer>0)return;e.auraTimer=6;let count=0;for(const o of a.enemies){if(o===e||o.dead||o.boss||o.nest||o.kind===9||o.shield>0||o.auraReceived||Math.abs(o.z-e.z)>.18||Math.abs(o.lane-e.lane)>1.05)continue;o.shield=o.shieldMax=o.max*campaignAura(a);o.auraReceived=true;recordEcology(a,e,o,'shield');if(effects.length<70)effects.push({a:e.lane,b:o.lane,z:e.z,z2:o.z,life:.3,shield:true});if(++count>=3)break}}
function bossWindow(a,e,seconds=2.5){if(!e.fixed||e.dead||e.z>.520001)return;e.exposedUntil=Math.max(e.exposedUntil||0,a.t+seconds)}
function bossSupport(a){const active=a.enemies.some(e=>e.fixed&&!e.dead&&e.z<=.520001);if(!active){a.bossSupplyAt=null;return}if(a.bossSupplyAt==null||a.t>=a.bossSupplyAt){a.bossSupplyAt=a.t+18;grantSupport(a,3);grantSupport(a,2,3);announce('首领战补给 · 枪械兵 +3 / 重装兵 +2 · 20秒')}}
// Fixed bosses expose lane-aligned tactical parts. Part damage is credited alongside HP,
// not an additional damage sponge. Indirect damage never targets a part.
function bossParts(e){
 if(!e.fixed||e.dead||e.z>.520001)return null;
 if(e.parts)return e.parts;
 const lanes=battleLanes.filter(l=>Math.abs(l-e.lane)<(e.hitWidth??1.45));
 if(lanes.length<2)return null;
 const cap=Math.max(1,Math.round(e.max*.07));
 return e.parts={weapon:{lane:lanes[0],hp:cap,max:cap},armor:{lane:lanes.at(-1),hp:cap,max:cap},coreLane:lanes.reduce((a,b)=>Math.abs(b-e.lane)<Math.abs(a-e.lane)?b:a)};
}
function bossPartHit(e,parts,lane,n){
 if(!parts||!Number.isFinite(lane)||n<=0)return;
 const p=[parts.weapon,parts.armor].find(p=>p.hp>0&&Math.abs(lane-p.lane)<.48);
 if(!p)return;
 p.hp=Math.max(0,p.hp-n);if(p.hp<1e-7)p.hp=0;
 if(p.hp===0){p.brokenAt=s.t;burst(p.lane,e.z,'#ffd36a',12);sound(p===parts.weapon?'bossWeaponBreak':'bossArmorBreak',e.lane,e.z);announce(p===parts.weapon?'武器击毁 · 首领普通弹伤害 -20%':'装甲击破 · 核心道路伤害 +20%')}
}
function bossBoltPower(e){return e.parts?.weapon.hp===0?.8:1}
function counterPower(weapon,type){if(type==='armor')return weapon===4?1.5:weapon===8?1.25:1;return type==='shield'?(weapon===8?1.5:weapon===7?1.2:1):weapon===5?1.5:weapon===8?1.2:1}
// Final campaign boss armor: up to 25% HP can be removed during approach.
// Once stationed, a bounded damage budget regenerates continuously; low DPS
// remains unaffected and weak-point windows replenish it faster.
function bossSiegeDamage(a,e,n,lane=null){
 const g=e.siegeGuard;if(!g||n<=0)return n;
 if(e.z>.520001){const applied=Math.min(n,Math.max(0,e.hp-e.max*.75));if(applied<n)g.blockedAt=a.t;return applied;}
 const challenge=campaignBossChallenge(a,e),cap=g.raid?.08:g.duel?.10:challenge?.cap??.15;
 if(g.at==null){g.at=a.t;g.budget=e.max*cap;g.overflow=0;}
 const elapsed=Math.max(0,a.t-g.at);g.at=a.t;
 const core=e.parts?.armor.hp===0&&Number.isFinite(lane)&&Math.abs(lane-e.parts.coreLane)<.48;
 const refill=g.raid?Math.max(e.exposedUntil>a.t?.13:.065,core?.16:0):g.duel?Math.max(e.exposedUntil>a.t?.15:.09,core?.17:0):Math.max(e.exposedUntil>a.t?(challenge?.exposed??.22):(challenge?.normal??.15),core?(challenge?(e.exposedUntil>a.t?challenge.exposedCore:challenge.core):.24):0);
 g.budget=Math.min(e.max*cap,g.budget+elapsed*e.max*refill);
 // A shared reserve converts 12% of excess (core 20%), bounded at 5% HP/s (core 8%).
 // No initial reserve and no per-hit refill: a burst cannot bypass entry protection.
 const overflowRate=g.raid?(core?.05:.025):g.duel?(core?.05:.03):(challenge?(e.exposedUntil>a.t?challenge.exposedOverflow:challenge.overflow):(core?.08:.05));
 g.overflow=Math.min(e.max*overflowRate,(g.overflow||0)+elapsed*e.max*overflowRate);
 const base=Math.min(n,g.budget),extra=Math.min((n-base)*(core?.20:.12),g.overflow);
 g.budget=Math.max(0,g.budget-base);g.overflow=Math.max(0,g.overflow-extra);
 if(base+extra<n)g.blockedAt=a.t;
 return base+extra;
}
const airstrikeChargePerKill=4,airstrikeDuration=2.30;
function airstrikeClass(e){
 if(e.boss)return 'boss';
 if(e.nest||e.elite||e.giant||e.mutation||e.rareHunt||[2,9,13].includes(e.kind))return 'heavy';
 if(e.small||[0,1,4,7].includes(e.kind))return 'light';
 return 'medium'
}
function airstrikeRate(e){return {light:1,medium:.30,heavy:.15,boss:.05}[airstrikeClass(e)]}
function chargeAirstrike(a,e){if(!e.bonusWave)a.airstrikeEnergy=Math.min(100,(a.airstrikeEnergy||0)+airstrikeChargePerKill)}
function airstrikeTarget(e){return !e.dead&&e.hp>0&&e.z>=-.05&&e.z<=4.5}
function launchAirstrike(a=s){
 if(a!==s||phase!=='play'||!a||(a.airstrikeEnergy||0)<100)return false;
 const victims=a.enemies.filter(airstrikeTarget);
 if(!victims.length)return false;
 a.airstrikeEnergy=0;a.airstrikeUses=(a.airstrikeUses||0)+1;
 // Bounded real-victim clusters, never synthetic positions.
 const marks=airstrikeMarks(victims);
 a.airstrikeFX={at:a.t,marks,kills:0};
 sound('airstrike');
 for(const e of victims){const light=airstrikeClass(e)==='light';damage(e,light?e.hp:e.max*airstrikeRate(e),null,null,true);if(e.dead)a.airstrikeFX.kills++}
 announce((globalThis.rampageTheme?.forRun(a)==='maoshan'?'天降神雷':'如来神掌')+' · 清除 '+a.airstrikeFX.kills+' 只');refreshAirstrikeHUD(a);return true
}
function refreshAirstrikeHUD(a){
 const b=$('airstrikeButton'),visible=phase==='play'&&!!a;if(b.hidden===visible)b.hidden=!visible;if(!visible)return;
 const thunder=globalThis.rampageTheme?.forRun(a)==='maoshan',skillName=thunder?'天降神雷':'如来神掌';
 const energy=Math.max(0,Math.min(100,a.airstrikeEnergy||0)),ready=energy===100,available=ready&&a.enemies.some(airstrikeTarget),label=ready?(available?(thunder?'神雷就绪':'神掌就绪'):'等待怪物'):energy+'%';
 const name=b.querySelector?.('small');if(name&&name.textContent!==skillName)name.textContent=skillName;
 const text=$('airstrikeEnergy');if(text.textContent!==label)text.textContent=label;
 if(b.disabled===available)b.disabled=!available;
 if(b.airstrikeEnergy!==energy||b.airstrikeName!==skillName||b.airstrikeLabel!==label){b.airstrikeEnergy=energy;b.airstrikeName=skillName;b.airstrikeLabel=label;$('airstrikeFill').style.width=energy+'%';b.setAttribute?.('aria-label',skillName+'，能量 '+energy+'%'+(ready?'，'+label:''))}
}
$('airstrikeButton').onclick=()=>launchAirstrike();
// Shared target-only presentation, no combat RNG or new entities.
function airstrikeMarks(victims){
 const clusters=new Map();
 for(const e of victims){
  if(!airstrikeTarget(e))continue;
  const key=laneNearest(e.lane)+':'+(e.z<.35?0:e.z<.75?1:2),old=clusters.get(key);
  if(!old||e.z<old.z)clusters.set(key,{lane:e.lane,z:e.z});
 }
 return [...clusters.values()].sort((a,b)=>a.lane-b.lane||a.z-b.z)
}
function airstrikeFramePlan(age,reduce=false,low=false,marks=[]){
 if(age<0||age>=airstrikeDuration)return [];
 return marks.slice(0,12).map((m,i)=>{
  const impact=.62+Math.min(.28,i*.035),local=age-impact;
  return {...m,i,impact,local,fall:!reduce&&local>=-.48&&local<0,fire:!reduce&&local>=0&&local<.48,scar:!reduce&&local>=0&&local<1.68,sparks:low?4:8};
 })
}
function drawAirstrike(P){
 const f=s?.airstrikeFX;if(!f)return;
 const age=s.t-f.at;if(age<0||age>=airstrikeDuration)return;
 const reduce=Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches),low=(globalThis.__battleRenderStats?.quality??graphics.preset)==='low';
 const unit=Math.min(W,H),fade=Math.max(0,Math.min(1,(airstrikeDuration-age)/.28));
 const plan=airstrikeFramePlan(age,reduce,low,f.marks);
 const oval=(x,y,rx,ry,color,alpha,stroke=0)=>{
  ctx.globalAlpha=Math.max(0,Math.min(1,alpha))*fade;ctx.beginPath();ctx.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,Math.PI*2);
  if(stroke){ctx.strokeStyle=color;ctx.lineWidth=stroke;ctx.stroke()}else{ctx.fillStyle=color;ctx.fill()}
 };
 const palm=(x,y,r,alpha,flat=false)=>{
  ctx.save();ctx.translate(x,y);ctx.scale(r,flat?r*.38:r);
  ctx.globalAlpha=alpha*fade;ctx.fillStyle='#d79025';ctx.strokeStyle='#fff0ac';ctx.lineWidth=.045;ctx.lineJoin='round';
  ctx.beginPath();
  ctx.moveTo(-.25,.67);ctx.lineTo(-.46,.27);ctx.lineTo(-.78,-.04);ctx.quadraticCurveTo(-.91,-.28,-.68,-.29);ctx.lineTo(-.45,-.13);
  ctx.lineTo(-.50,-.77);ctx.quadraticCurveTo(-.39,-1.04,-.26,-.79);ctx.lineTo(-.22,-.38);
  ctx.lineTo(-.18,-1.08);ctx.quadraticCurveTo(-.05,-1.30,.09,-1.06);ctx.lineTo(.10,-.40);
  ctx.lineTo(.17,-.96);ctx.quadraticCurveTo(.33,-1.14,.42,-.92);ctx.lineTo(.37,-.31);
  ctx.lineTo(.48,-.66);ctx.quadraticCurveTo(.65,-.84,.73,-.60);ctx.lineTo(.66,-.06);
  ctx.quadraticCurveTo(.72,.41,.35,.68);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.globalAlpha=alpha*.80*fade;ctx.strokeStyle='#fff7cc';ctx.lineWidth=.038;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(-.34,.12);ctx.quadraticCurveTo(-.08,-.10,.33,.01);ctx.moveTo(-.23,.33);ctx.quadraticCurveTo(.05,.10,.31,.23);ctx.stroke();ctx.restore()
 };
 f.visualMarks=[];
 ctx.save();ctx.globalCompositeOperation='source-over';ctx.lineCap='round';
 for(const m of plan){
  const p=P(m.lane,m.z,.02);
  if(!p||p.visible===false||!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.x<0||p.x>W||p.y<0||p.y>H)continue;
  const x=p.x,y=p.y,r=unit*Math.max(.055,Math.min(.115,(Number.isFinite(p.k)?p.k:1)*.11));
  f.visualMarks.push({lane:m.lane,z:m.z,x,y,r});
  const thunder=globalThis.rampageTheme?.paintThunder(ctx,s,m,x,y,r,fade,reduce,low,H);
  if(thunder){f.visualMarks.at(-1).stage=thunder;continue}
  if(reduce){oval(x,y,r*1.12,r*.46,'#b57825',.66);palm(x,y,r*.85,.93,true);continue}
  if(m.local<0){
   oval(x,y,r*1.03,r*.40,'#8c531c',.43);palm(x,y,r*.72,.67,true);
   if(m.fall){const q=Math.max(0,Math.min(1,1+m.local/.48)),ease=q*q,py=y-r*.55-Math.min(H*.42,r*4.3)*(1-ease);
    oval(x,py,r*.92,r*.92,'#f3bb3a',.16);palm(x,py,r,.98)}
   continue;
  }
  if(m.scar){
   // Hold a readable local seal, then contract and fade once; no screen tint or flash.
   const q=Math.max(0,Math.min(1,(m.local-.80)/.88)),life=1-q,extent=1-.30*q;
   oval(x,y,r*1.04*extent,r*.55*extent,'#f7b441',.78*life);
   oval(x,y,r*1.04*extent,r*.55*extent,'#fff1b0',.94*life,Math.max(2,r*.11));
   palm(x,y,r*.85*extent,.96*life,true)
  }
  if(m.fire){const q=m.local/.48;oval(x,y,r*(.8+q*.55),r*(.38+q*.18),'#fff0ac',.92*(1-q),Math.max(2,unit*.005));palm(x,y-r*.50,r*(1+.15*q),.98*(1-q));
   for(let k=0;k<m.sparks;k++){const a=k*2.399+m.i*.65,d=r*(.42+q*.86);oval(x+Math.cos(a)*d,y+Math.sin(a)*d*.45-r*q*.42,r*.065,r*.065,'#fff1a3',.8*(1-q))}
  }
 }
 ctx.restore()
}
function damage(e,n,weapon=null,lane=null,airstrike=false,presentation=null){if(e.dead)return;const lightStrike=airstrike&&airstrikeClass(e)==='light';let critical=!airstrike&&Math.random()<Math.min(.8,s.crit);n*=critical?2:1;if(!airstrike&&e.kind===13&&e.exoticWeakUntil>s.t)n*=1.25;const parts=bossParts(e);if(!airstrike&&e.fixed&&e.z<=.520001){const core=parts?.armor.hp===0&&Number.isFinite(lane)&&Math.abs(lane-parts.coreLane)<.48;const bonus=Math.max(e.exposedUntil>s.t?1.35:1,e.hp<=e.max*.1?1.15:1,core?1.2:1);n*=bonus}let absorbed=0;if(lightStrike){e.shield=0;n=e.hp}else if(e.shield>0){const power=counterPower(weapon,'shield');absorbed=Math.min(e.shield,n*power);e.shield-=absorbed;n=Math.max(0,n-absorbed/power);if(absorbed>0)e.lastShieldHit=s.t;if(e.shield===0&&absorbed>0){e.shieldBreakAt=s.t;burst(e.lane,e.z,"#79dfff",15);sound('shieldBreak',e.lane,e.z);announce("护盾击破！")}}if(e.kind===2&&!e.boss&&!e.nest&&!e.armorBroken){e.armorDamage=(e.armorDamage||0)+n*counterPower(weapon,'armor');n*=.55;if(e.armorDamage>=e.max*.35){e.armorBroken=true;burst(e.lane,e.z,'#ffd36a',12);announce('巨兽破甲！')}}if(airstrike&&!lightStrike)n=Math.min(n,Math.max(0,e.hp-Math.min(1,e.hp)));n=bossSiegeDamage(s,e,n,lane);bossPartHit(e,parts,lane,n);e.hp-=n;e.hit=.13;if(n>0){if(e.feedCast)cancelPredatorFeed(s,e);e.lastBodyHit=s.t;e.hitStrength=Math.min(1,n/Math.max(1,e.max)*5+.22);recordCombatImpact(s,e,weapon,false,presentation)}if(n>0&&e.hp>0&&Number.isInteger(weapon)&&weapon>=0&&weapon<9)sound(['hitLead','hitBow','hitMagic','hitLead','hitHeavy','hitLead','hitFrost','hitThunder','hitLaser'][weapon],e.lane,e.z);if(s.frost)e.slow=Math.max(e.slow||0,1.2);if((e.z<.85||e.boss)&&(n>0||absorbed>0))recordDamageFloat(s,e,n>0?n:absorbed,n<=0&&absorbed>0,critical);if(e.hp<=0){sound(deathSound(e),e.lane,e.z);e.dead=true;recordCombatDeath(s,e);e.rangedCast=null;e.melee=null;if(s.defeated.length<48){e.deathTime=s.t;s.defeated.push(e)}if(e.bonusWave){s.manualSurgeKills=(s.manualSurgeKills||0)+1;burst(e.lane,e.z,deathProfile(e).color,9);return}s.kills++;if(!airstrike)chargeAirstrike(s,e);collectVariant(s,e);fieldEventKill(s,e);recordGrowthBest(s);catalogObserve(s,e,true);mysteryKill(s,e);recordCombo(s);s.xp+=e.boss?70:12;if(e.kind===11&&!e.boss)earnCoins(s,3);if(e.kind===14&&!e.boss){s.sporeClouds??=[];if(s.sporeClouds.length<4)s.sporeClouds.push({lane:e.lane,z:e.z,born:s.t,until:s.t+1.8,spent:false})}if(e.nest){earnCoins(s,25);announce("巢穴摧毁 +25金币")}if(e.boss)earnCoins(s,50);if(e.hiddenBoss){s.hiddenDefeated=true;earnCoins(s,100);}if(!airstrike)s.hp=Math.min(s.maxHp,s.hp+s.maxHp*s.leech);burst(e.lane,e.z,deathProfile(e).color,e.boss?25:9);if(!airstrike&&!e.boss&&e.kind===4&&!e.small&&e.z>.12){for(let j of [-1,1])enemy(false,4,laneClamp(e.lane+j),e.z+.025,true)}if(!e.boss&&e.kind===7){if(effects.length<70)effects.push({a:e.lane,z:e.z,life:.25,ring:true})}if(e.boss){if(e.fixed){completeCleanBoss(s);bossBanner(s,(e.themeName||'首领')+' 击破','火力全开 · 奖励到账');burst(e.lane,e.z,e.themeColor||'#ffd269',32)}announce('首领击破！');if(e.worldBoss&&s.mode==='endless'){if(e.raid)s.raidVictories=(s.raidVictories||0)+1;s.world=(s.world+1)%worlds.length;earnCoins(s,150);announce('世界首领击破 · 进入新世界')} if(e.fixed&&s.mode==='campaign'&&e.bornWave>=campaignFinalWave&&!s.enemies.some(o=>o.fixed&&!o.dead)){if(!startHiddenBoss(s))finish(true)}}}}
// Stable compaction preserves target ordering without allocating replacement arrays each tick.
function compactLive(items,keep,limit=Infinity){let write=0;for(let read=0;read<items.length;read++){const item=items[read];if(keep(item))items[write++]=item}if(write>limit){items.copyWithin(0,write-limit,write);write=limit}items.length=write;return items;}
// Scratch collision buckets are cleared after every update, so dead actors are not retained.
const enemyBins=battleLanes.map(()=>[]),hostileBins=battleLanes.map(()=>[]);
function clearCollisionBins(){for(let i=0;i<laneCount;i++){enemyBins[i].length=0;hostileBins[i].length=0}}
function depthLowerBound(items,z,old=false){let lo=0,hi=items.length;while(lo<hi){const mid=(lo+hi)>>>1;if((old?items[mid].oldZ:items[mid].z)<z)lo=mid+1;else hi=mid;}return lo;}
function update(dt){syncArmy(s);s.t+=dt;settleBlinkCharge(s);if(s.blinkEffects)compactLive(s.blinkEffects,e=>s.t-e.at<e.duration);if(s.playerBlinkFX&&s.t-s.playerBlinkFX.at>=s.playerBlinkFX.duration)s.playerBlinkFX=null;updateSupport(s);healArmy(s,dt);const dps=armyDps(s);if(phase==='play')sampleRoundGrowth(s,dps);s.peakTeam=Math.max(s.peakTeam||1,s.team);s.peakDps=Math.max(s.peakDps||0,dps);if(s.parasiteUntil>s.t)hurtArmy(s,s.maxHp*.025*dt);compactLive(s.defeated,e=>s.t-e.deathTime<1.65);let locked=s.enemies.some(e=>e.fixed&&!e.dead);s.heroRide=locked?s.enemies.some(e=>!e.dead&&e.fixed&&e.z<=.62):false;if(locked)s.lockedTime+=dt;updateWorld(s,dt,locked);updateBattleEvent(s,dt,locked);updateMysteryTrial(s,dt,locked);s.nestTimer-=locked?0:dt;if(s.nestTimer<=0){spawnNest();s.nestTimer=30}s.wave=Math.max(s.wave,s.mode==='campaign'?Math.min(campaignFinalWave,1+Math.floor((s.t-s.lockedTime+1e-8)/22)):1+Math.floor((s.t-s.lockedTime+1e-8)/22));advanceLane(s,dt);s.noticeTime-=dt;s.spawn-=dt;if(!s.gates.length)s.gate-=dt;s.fire-=dt;s.lootTimer-=locked?0:dt;if(s.lootTimer<=0){spawnLoot();s.lootTimer=13+Math.random()*5}
const d=campaignRhythm(s,difficulty(s.wave,Math.max(0,s.t-s.lockedTime)));
if(!locked&&s.spawn<=0){
 const plan=spawnRhythm(s,d,dps),{count,batches,spacing}=plan;
 // 常规最多两路，怪潮最多三路；避开首领或巢穴所在道路。
 const heavyLane=s.enemies.filter(e=>!e.dead&&(e.boss||e.nest)).map(e=>laneNearest(e.lane));
 const freeLanes=battleLanes.filter(l=>!heavyLane.includes(l));
 const lanes=[];
 for(let b=0;b<batches&&lanes.length<freeLanes.length;b++){
  let pick=freeLanes[Math.floor(Math.random()*freeLanes.length)];
  if(lanes.includes(pick))pick=freeLanes.find(l=>!lanes.includes(l));
  if(pick!=null&&!lanes.includes(pick))lanes.push(pick);
 }
 const available=lanes.length?Math.min(Math.max(count,batches),MAX_ENEMIES-s.enemies.length):0;
 const predation=naturalPredatorSquad(s,available,d);
 const baseSquad=predation??campaignSquad(s,available)??endlessEcologySquad(s,available,d);
 const squad=predation??epochSquad(s,baseSquad,d);
 const packLanes=predation?[...lanes].sort((a,b)=>Math.abs(b-s.x)-Math.abs(a-s.x)):lanes;
 const grouped=spawnCampaignSquad(s,squad,packLanes,spacing);
 if(grouped)for(const e of s.enemies.slice(-grouped))beginRoadEntry(e);
 if(grouped&&predation){s.nextPredatorAt=s.t+(s.wave>=9?3:5);s.predatorPacks=(s.predatorPacks||0)+1;announceSurge(s,'fusion')}else if(grouped){s.epochTurns=(s.epochTurns??0)+1;if(squad!==baseSquad){s.nextExoticAt=s.t+8;const profile=epochSquads[s.world];for(const e of s.enemies.slice(-grouped)){e.epochName=profile.name;e.epochColor=profile.color}}if(s.mode==='endless')s.nextEcologyAt=s.t+18;}
 for(let i=grouped;i<available;i++){
  const vanguard=extremeVanguard(s,d),kind=vanguard??exoticKind(s,campaignKind(s)??randomEnemyKind(),d);
  const lane=flankLane(s,kind,lanes,lanes[i%lanes.length],i);
  // 延迟其它道路的首批抵达，避免三路同时抵线；同路已有远景怪时保持间距。
  const tail=s.enemies.reduce((z,e)=>!e.dead&&!e.boss&&Math.abs(e.lane-lane)<.35?Math.max(z,formationDepth(e)):z,0);
  const z=Math.max(1.18+(i%lanes.length)*.075,tail+spacing)+Math.random()*.008;
  if(z<=1.65){const before=s.enemies.length;enemy(false,kind,lane,staggerArrival(s,lane,z,kind,d));if(s.enemies.length>before)beginRoadEntry(s.enemies.at(-1));if(vanguard!=null&&s.enemies.length>before)markExtremeVanguard(s,s.enemies.at(-1));if(kind>=11)s.nextExoticAt=s.t+8;}
 }
 s.spawn=plan.interval;
}
if(d.surge&&!s.surge){if(s.mode==='endless')announceSurge(s,extremeSurge(s,d)?'extreme':'surge');else announce('怪潮来袭！')}s.surge=d.surge;if(s.wave>=2&&s.bossWave!==s.wave&&!locked&&s.wave%5!==0&&s.enemies.some(e=>e.mini&&!e.dead))s.bossWave=s.wave;
if(s.wave>=2&&s.bossWave!==s.wave&&!locked){s.bossWave=s.wave;let fixed=s.wave%5===0;enemy(true,8,fixed?laneCenter:laneRandom(),1.18,false,fixed,!fixed);if(fixed&&s.wave%20===0){markGiant(s.enemies.at(-1),true)}else if(fixed&&s.wave>=10){let a=s.enemies.at(-1);a.lane=laneCenter-.8;a.variant=0;enemy(true,8,laneCenter+.8,1.22,false,true,false);s.enemies.at(-1).variant=1;}if(fixed){let group=s.enemies.filter(e=>e.fixed&&!e.dead);group.forEach((e,i)=>{bossTheme(e,s.mode==='campaign'?campaignStages[s.campaignStage].theme:s.wave,i);if(s.mode==='campaign'||isEndless(s))e.siegeGuard={at:null,budget:0,duel:isEndless(s),raid:isEndless(s)&&!!e.worldBoss};if(isEndless(s)&&e.worldBoss){e.raid=true;e.themeName='世界首领 · '+['裂界巨像','磁暴主宰','深渊之王','星陨巨兽'][s.world];e.themeColor='#ffce83';}if(s.mode==='campaign'&&s.campaignStage===7){e.theme='ai';e.themeName='末日核心';e.themeColor='#75f5c4'}assignBossArt(e)});bossBanner(s,group.map(e=>e.themeName||'世界首领').join(' & '),'首领降临 · 战场封锁');sound('bossIntro');locked=true;s.lockedTime+=dt;s.eventPaused=true;announce(s.wave%20===0?'世界首领降临 · 击杀后才能继续':'首领战 · 击杀后才能继续')}else if(s.wave>=7&&s.wave%3===1){markGiant(s.enemies.at(-1));announce('双道巨兽来袭！')}else announce('大型精英来袭！')}
for(let o of s.loot)o.z-=locked?0:dt*roadSpeed/48;compactLive(s.loot,o=>!o.dead&&o.z>.045);
if(!s.gates.length&&s.gate<=0){const row=s.gateRows||0,timing=gateTiming(s,locked,row);const challenge=debuffGateIds(s,row,locked);s.gates.push({z:timing.z,ids:challenge??evolutionGateIds(s),born:s.t,reveal:0,row,debuffRow:!!challenge});if(challenge)announce('全负面光幕来袭 · 提前射击净化');s.gate=timing.rest;s.gateRows=row+1}
for(let g of s.gates){if(g.born==null){g.born=s.t-2;g.reveal=1}g.reveal=Math.min(1,Math.max(0,(s.t-g.born)/1.15));g.z-=dt*gateFlowSpeed;if(g.z<=.060000001&&!g.used){g.used=true;s.gate=gateTiming(s,locked,g.row??openingGateRows).rest;s.firstGateAt??=s.t;const gateLane=laneNearest(s.x);let id=g.ids[laneIndex(gateLane)];const title=gateTitle(id);buffs[id][1](s);const evolution=applyBuildGate(s,id);const flashKind=negative.has(id)||riskGates.has(id)?'bad':rareEvolutionGates.has(id)||mysteryGates.has(id)||evolution?'rare':'normal';const route=buildGateRoute[id]??-1,energyColor=crossingAuraColor(route,flashKind,gateColor(id));portalFlash(gateLane,.06,s.t,energyColor,false,flashKind,flashKind==='rare'?'能量觉醒':gateLines(title)[0]);recordHeroAura(s,route,flashKind,energyColor);sound(flashKind==='bad'?'hurt':flashKind==='rare'?'gateRare':'gate');syncArmy(s);announce(evolution||title.replace(' / ',' · '));if(!s.fusion&&heroFusionReady(s)){s.fusion=true;sound('fusion5');recordCombatMilestone(s,'fusion','#bfadff');if(s.role===2)s.talentCount++;announce(evolution.startsWith('融合觉醒')?evolution+' · 雷霆爆破':'技能进化：雷霆爆破！')}tryHeroEpic(s);burst(gateLane,.06,energyColor,16)}}compactLive(s.gates,g=>g.z>-.05&&!g.used);
for(let i=0;i<8;i++){s.timers[i]-=dt;if(!s.army[i]||s.timers[i]>0)continue;let u=units[i],wi=u.weapon??s.weapon,w=weapons[wi],rate=Math.min(30,s.rate*w.rate*u.rate*eventRate(s))*trapRate(s);s.timers[i]=Math.max(-dt,s.timers[i])+1/rate;(s.lastFire??=Array(8).fill(-100))[i]=s.t;let count=Math.min(8,s.shots*Math.min(3,s.army[i])*(wi===4?3:1));const charged=heroCharge(s,i);for(let j=0;j<count;j++){let l=Math.max(-1.35,Math.min(laneMax+.35,s.x+(j-(count-1)/2)*.03));if(s.bullets.length<350){if(j===0){recordVisualShot(s,i,wi);sound(charged?'charged':i===4?'tank':['shot','bow','magic','dual','scatter','gatling','frost','thunder','laser'][wi],s.x,.045,i===0?s.quality:0,i===0?s.weaponLevel:0)}s.bullets.push({lane:l,z:.07,weaponId:wi,visualQuality:i===0?s.quality:0,visualLevel:i===0?s.weaponLevel:0,overcharge:charged&&j===0,damage:s.damage*buildDirect(s)*buildArmyPower(s)*heroFirePower(s)*(charged&&j===0?2.8:1)*formation(s).attack*worldAttack(s)*s.shots*s.army[i]*u.mult*w.damage*synergy(s,i)*vehiclePower(s,i)*(1+.12*s.weaponLevel)*qualities[s.quality][1]/count,weapon:wi,speed:i===4?.72:[.95,1.25,.75,1.1,.85,1.4,.8,1.7,2.6][wi],element:s.element??(i===2?'lightning':null),pierce:w.pierce+(charged&&j===0?1:0),unit:i,hit:new Set()})}}}

const squadFront=squadPredecessors(s.enemies);
catalogFlush(s);for(let ei=0,initialEnemies=s.enemies.length;ei<initialEnemies;ei++){const e=s.enemies[ei];if(e.dead)continue;if(e.targetLane!=null){let delta=e.targetLane-e.lane;e.lane+=Math.sign(delta)*Math.min(Math.abs(delta),dt*1.8);if(Math.abs(e.targetLane-e.lane)<1e-6){e.lane=e.targetLane;e.targetLane=null}}if(e.boss&&(!e.fixed||e.z<=.520001))e.bossAge=(e.bossAge||0)+dt;if(e.kind===5||e.fusionPredator)updatePredator(s,e,dt,locked);if(e.kind===9)shieldAllies(s,e,dt);if(e.kind===10)healAllies(s,e,dt);if(e.burn>0){e.burn-=dt;e.burnTick=(e.burnTick||0)+dt;if(e.burnTick>=.25){damage(e,e.burnDps*e.burnTick);e.burnTick=0;}if(e.dead)continue}e.slow-=dt;if(e.nest){e.shot-=dt;if(e.shot<=0&&e.z>.12){e.shot=1.5;enemy(false,0,e.lane,Math.max(.08,e.z-.05));enemy(false,1,e.lane,Math.max(.08,e.z-.02))}}if(e.blinkCast&&e.z<=.29){e.blinkCast=null;e.blinkSpent=true;}updateHunterBlink(s,e,dt,locked);const previousZ=e.z,previousFormationZ=formationDepth(e);const approach=e.fixed?(e.siegeGuard?.at===null ? .10 : .07):e.nest?0:e.boss?.035:(.040*d.speed*(isEndless(s)?1+Math.min(.5,Math.max(0,s.wave-5)*.05):1))*worldRules[s.world].enemySpeed*kinds[e.kind].speed*(e.speedBoost||1)*(s.rageUntil>s.t?1.5:1);
const meleeSpeed=e.blinkCast?0:meleeMotion(s,e,dt),walk=approach*(e.slow>0&&!e.fixed?.55:1)*meleeSpeed,advance=locked?0:roadSpeed/48,step=dt*(walk+advance);advanceRoadEntry(e,squadFront?.get(e),step,dt);if(e.melee?.state==='dash'&&previousZ>.115)e.z=Math.max(.115,e.z);if(e.boss)e.z=Math.max(e.fixed?.52:.23,e.z);e.walkSpeed=dt>0?Math.max(0,(previousFormationZ-formationDepth(e))*48/dt-(locked?0:roadSpeed)):0;e.hit-=dt;e.shot-=dt;if(e.boss&&e.hp<e.max*.5&&e.stage===1){e.stage=2;sound('bossRage',e.lane,e.z);announce('首领狂暴！');for(let i=0;i<6;i++)enemy(false,i%2,battleLanes[i%laneCount],Math.min(1.1,e.z+.22))}if([3,6,11,12,14].includes(e.kind))updateRangedAttack(s,e,dt);if((e.boss||![3,6,11,12,14].includes(e.kind))&&e.z<.75&&e.z>.16&&e.shot<=0&&(!e.fixed||e.z<=.520001)){e.shot=e.boss?(e.stage===2?1.15:2.2)/Math.min(3,1+Math.floor(e.bossAge/15)*.22):2.8;if(e.boss){e.lastAttack=s.t;sound('enemyBoss',e.lane,e.z);if(e.z<=.24&&(!e.giant||Math.abs(e.lane-s.x)<e.hitWidth)){hurtArmy(s,s.maxHp*(e.giant?.18:.12)*(1-s.armor)*(1+.08*(s.vulnerability||0)));announce("首领压制！")}for(let l of (e.stage===2?(Math.random()<.5?[-1,0]:[1,2]):[laneRandom()]))s.hostile.push({kind:"boss",lane:l,z:e.z,power:(e.fixed?.18:e.mini?.12:.07)*Math.min(3,1+Math.floor(e.bossAge/15)*.25)*(e.variant===1?1.2:1)*bossBoltPower(e)})}else if(e.kind===5){const direction=Math.random()<.5?-1:1;if(s.wave<6&&!e.predatorPack)e.targetLane=laneClamp(laneNearest(e.lane)+direction);}}}
if(typeof updateBossSkills==='function')updateBossSkills(s,dt);if(locked){for(const e of s.enemies)if(e.fixed&&!e.dead)bossParts(e);bossSupport(s)}else{s.bossSupplyAt=null;s.bossIntercepts=0;}
// Move hostile bolts first, but defer player damage until interception resolves.
for(const b of s.hostile){if(b.dead)continue;b.oldZ=b.z;b.z-=dt*(b.speed??.42);b.hp??=Math.max(45,projectileBaseHp*.18*d.hp);b.maxHp??=b.hp;}
// Lane + depth index: build once per tick, then search only the swept interval.
// Stable sorting preserves order for targets at identical depth.

clearCollisionBins();let maxBoltTravel=0;
for(const e of s.enemies){if(e.dead)continue;const width=e.hitWidth??(e.boss?1.45:.39);for(let i=0;i<laneCount;i++)if(Math.abs(e.lane-battleLanes[i])<=width+.5)enemyBins[i].push(e);}
for(const h of s.hostile){if(h.dead)continue;maxBoltTravel=Math.max(maxBoltTravel,h.oldZ-h.z);for(let i=0;i<laneCount;i++)if(Math.abs(h.lane-battleLanes[i])<=.75)hostileBins[i].push(h);}
for(let i=0;i<laneCount;i++){enemyBins[i].sort((a,b)=>a.z-b.z);hostileBins[i].sort((a,b)=>a.oldZ-b.oldZ);}
for(let b of s.bullets){if(phase==='end')break;if(b.dead)continue;const old=b.z;b.z+=dt*(b.speed??.95);const bin=laneIndex(b.lane),eb=enemyBins[bin],hb=hostileBins[bin];b.hit??=new Set();b.pierce??=1;
// Re-evaluate the swept segment after a hit, preserving each weapon's pierce budget.
// A hit set prevents repeat damage and the weapon's finite pierce count bounds this loop.
while(!b.dead){let closest=Infinity,target=null;
// Swept opposing trajectories prevent fast bolts passing through each other between frames.
for(let j=depthLowerBound(hb,old-.035,true);j<hb.length;j++){const h=hb[j];if(h.oldZ>b.z+.035+maxBoltTravel+1e-9)break;if(h.dead||b.hit.has(h)||Math.abs(h.lane-b.lane)>=.25||h.z>b.z+.035)continue;const distance=(b.z-old)+(h.oldZ-h.z);const contact=old+(b.z-old)*Math.max(0,Math.min(1,(h.oldZ-old)/Math.max(1e-9,distance)));if(contact<closest){closest=contact;target=h;}}
let targetType=target?'hostile':null;
for(let j=depthLowerBound(eb,old-.055);j<eb.length;j++){const e=eb[j];if(e.z>b.z+.055||e.z>=closest)break;if(!e.dead&&!b.hit.has(e)&&Math.abs(e.lane-b.lane)<(e.hitWidth??(e.boss?1.45:.39))){closest=e.z;target=e;targetType='enemy';break;}}
for(const g of s.gates){let i=Math.round(b.lane)+1;if(i>=0&&i<g.ids.length&&negative.has(g.ids[i])&&!cursed.has(g.ids[i])&&!b.hit?.has(g)&&g.z>=old-.04&&g.z<=b.z+.04&&g.z<closest){closest=g.z;target=g;targetType='gate';}}
for(const o of s.loot)if(!o.dead&&lootTargetable(s,o)&&!b.hit?.has(o)&&Math.abs(o.lane-b.lane)<.45&&o.z>=old-.04&&o.z<=b.z+.04&&o.z<closest){closest=o.z;target=o;targetType='loot';}
if(!targetType)break;
if(targetType==='hostile'){b.hit.add(target);const power=counterPower(b.weapon,'bolt'),absorbed=Math.min(target.hp,b.damage*power);target.hp-=absorbed;b.damage=Math.max(0,b.damage-absorbed/power);if(target.hp<=0){target.dead=true;s.intercepts=(s.intercepts||0)+1;heroCounter(s);sound('intercept',target.lane,target.z);if(locked&&s.enemies.some(e=>e.fixed&&!e.dead&&e.z<=.520001)){s.bossIntercepts=(s.bossIntercepts||0)+1;if(s.bossIntercepts%6===0){for(const boss of s.enemies)bossWindow(s,boss,3);announce('连续拦截 · 首领虚弱 3秒')}}burst(target.lane,closest,'#80eaff',6);}if(b.damage<=0||--b.pierce<=0)b.dead=true;continue;}
if(targetType==='gate'||targetType==='loot'){b.hit?.add(target);if(targetType==='gate')gateHit(target,Math.round(b.lane)+1,b);else lootHit(target,b);if(--b.pierce<=0)b.dead=true;continue}let e=targetType==='enemy'?target:null;if(e){b.hit?.add(e);const wasSlowed=fusionActive(s,1)&&e.slow>0;damage(e,b.damage*buildFrostPower(s,e),b.weapon,b.lane,false,b);if(b.overcharge)recordCombatImpact(s,e,b.weapon,true,b);if(b.unit===4){let remaining=12;for(const o of s.enemies){if(o!==e&&!o.dead&&Math.abs(o.z-e.z)<.12&&Math.abs(o.lane-e.lane)<1.2){damage(o,b.damage*.6);if(--remaining===0)break;}}if(effects.length<70)effects.push({a:e.lane,z:e.z,life:.28,ring:true});}if(b.element==='fire'){e.burn=2;e.burnDps=b.damage*.35*(1+s.flame*.2)}const slowTime=buildSlow(s,b);if(slowTime>0&&!e.dead)e.slow=Math.max(e.slow||0,slowTime);if(b.weapon===2&&b.unit!==4){let remaining=4;for(const o of s.enemies){if(o!==e&&!o.dead&&Math.abs(o.z-e.z)<.08&&Math.abs(o.lane-e.lane)<.65){damage(o,b.damage*.22);if(--remaining===0)break;}}}if(b.weapon===7){let o=s.enemies.find(o=>o!==e&&!o.dead&&Math.abs(o.z-e.z)<.16&&Math.abs(o.lane-e.lane)<1.5);if(o){damage(o,b.damage*.35);if(effects.length<70)effects.push({a:e.lane,b:o.lane,z:e.z,z2:o.z,life:.18,style:buildRank(s,1)?'thunder':undefined})}}if(s.chain||s.blast){let remaining=Math.min(8,s.chain+s.blast),chainHits=0;for(const o of s.enemies){if(o===e||o.dead||Math.abs(o.z-e.z)>=.18)continue;damage(o,b.damage*Math.min(3,.3*(s.chain+s.blast)*(s.fusion?2:1)*buildChain(s)));chainHits++;if(effects.length<70)effects.push({a:e.lane,b:o.lane,z:e.z,z2:o.z,life:.18,style:buildRank(s,1)?'thunder':undefined});if(--remaining<=0||phase==='end')break;}if(s.blast&&effects.length<70)effects.push({a:e.lane,z:e.z,life:.25,ring:true});if(chainHits)fusionOverclock(s)}if(wasSlowed)fusionIceStorm(s,e,b,wasSlowed);if(buildRank(s,5))buildVoidPulse(s,e,b);b.pierce--;if(b.pierce<=0)b.dead=true}
if(phase==='end')break;}}
clearCollisionBins();
if(phase==='play')updateUltimate(s,dt);
if(phase==='play')for(const b of s.hostile){if(b.dead||b.z>=.05)continue;if(Math.abs(b.lane-s.x)<.45){hurtArmy(s,s.maxHp*(b.power||.07)*(1-s.armor)*(1+.08*(s.vulnerability||0)));burst(s.x,.05,'#ff526a',8);}b.dead=true;}
compactLive(s.hostile,b=>!b.dead,150);
// 同帧先结算弹道和终极技能；只有仍存活的越线怪物才造成损失。
if(phase==='play')for(const e of s.enemies)resolveMelee(s,e);
if(phase==='play'&&s.sporeClouds){for(const c of s.sporeClouds){c.z-=locked?0:dt*roadSpeed/48;if(!c.spent&&s.t-c.born>=.6&&c.z<=.10&&c.z>=-.04&&Math.abs(c.lane-s.x)<.42){c.spent=true;hurtArmy(s,s.maxHp*.035*(1-s.armor));announce('孢子侵蚀')}}compactLive(s.sporeClouds,c=>c.until>s.t&&c.z>-.05)}
if(phase==='play')for(const e of s.enemies){if(e.dead||e.z>=breachZ)continue;
 if(!e.meleeContactResolved&&(Math.abs(e.lane-s.x)<.65||e.boss)){if(e.kind===5&&!e.boss&&s.wave>=8){s.parasiteUntil=Math.max(s.parasiteUntil||0,s.t+6);announce('寄生侵蚀 · 6秒')}hurtArmy(s,(1-s.armor)*(1+.08*(s.vulnerability||0))*(e.boss?s.maxHp*.55:Math.min(s.maxHp*.35,Math.max(e.kind===7?s.maxHp*.08:0,10*Math.pow(1.09,s.wave-1)*(e.elite?1.5:1)))));burst(s.x,.05,'#ff526a',14)}
 if(e.kind===7&&!e.boss&&effects.length<70)effects.push({a:e.lane,z:.06,life:.25,ring:true});
 e.dead=true;if(e.boss)continue;
 const loss=breachLoss(s,e);
 s.defense=Math.max(0,s.defense-loss);s.breach={lane:e.lane,z:e.z,kind:e.kind,t:s.t};burst(e.lane,.06,'#ff526a',20);sound('hurt');announce('防线受损 −'+loss+'%'+(isEndless(s)&&s.wave<=2?' · 换道拦截漏怪':''));
 if(s.defense<=0){finish(false,'breach');break}
}
compactLive(s.bullets,b=>!b.dead&&b.z<1.52);compactLive(s.enemies,e=>!e.dead);let need=40+s.level*12;while(s.xp>=need){s.xp-=need;s.level++;s.damage*=1.09;s.maxHp*=1.04;s.hp=Math.min(s.maxHp,s.hp+s.maxHp*.1);announce('LEVEL UP · '+s.level);need=40+s.level*12}if(s.hp<=0&&phase==='play')finish(false);
if(dt<=1/60+1e-9&&phase==='play'&&s.t<(s.hudAt??0))return;s.hudAt=s.t+.10;updateSortieGuide();
$('formation').textContent=formation(s).name;$('formation').title='切换阵型 · '+formation(s).name+(['',' · 输出+25% / 承伤+15%',' · 输出−20% / 承伤−35%'][s.formation||0]);refreshWeatherStatus(s,locked);$('worldRule').textContent=worlds[s.world][0]+(s.weatherWarn?' · '+worldRules[s.world].weather:'')+' · 拦截 '+(s.intercepts||0)+(s.mode==='campaign'?' · '+campaignStages[s.campaignStage].focus:'');$('hud').classList.toggle('riding',Boolean(s.heroRide));refreshBattleHeader(s,d,locked);$('kills').textContent=`击杀 ${s.kills} · 拦截 ${s.intercepts||0} · 怪物 ${s.enemies.length}${s.t-(s.lastKill??-100)<=2.5&&s.combo>=2?' · '+s.combo+'连杀':''}`;$('power').textContent=`DPS ${Math.round(armyDps(s)).toLocaleString()}`;if(!$('hudDetails').hidden)$('hudCombatStats').textContent=$('kills').textContent+' · '+$('power').textContent+' · 金币 '+s.coins;$('hp').style.width=Math.max(0,s.hp/s.maxHp*100)+'%';$('healthText').textContent='生命 '+Math.max(0,Math.ceil(s.hp))+'/'+Math.ceil(s.maxHp);$('xp').style.width=s.xp/need*100+'%';$('defense').style.width=s.defense+'%';$('defense').style.background=s.defense<=40?'#ef7775':s.defense<=60?'#e8ba6c':'#64c9bd';$('defenseText').textContent='防线 '+s.defense+'%';const support=supportCount(s),supportLeft=s.support.length?Math.max(0,Math.ceil(s.support[0].until-s.t)):0,departure=isEndless(s)?supportDeparture(s):null;$('build').style.color=qualities[s.quality][2];refreshFieldHUD(s);refreshGrowthHUD(s);$('build').textContent=`人数 ${permanentTeam}${support?' · 支援 '+support+' ('+supportLeft+'秒'+(departure?' · '+departure.count+'人3秒内撤离':supportLeft<=3?' · 即将撤离':'')+')':s.supportIncoming.length?' · 支援在途':''} · ${weapons[s.weapon].name}${s.weaponLevel?' +'+s.weaponLevel:''} · ${qualities[s.quality][0]}`;$('buildProgress').textContent=buildSummary(s)+(mysteryText(s)?' / '+mysteryText(s):'');refreshTacticalStrip(s);$('heroTalent').textContent=heroTalentText(s);refreshBattleNotice(s);let bosses=s.enemies.filter(e=>e.fixed&&!e.dead),boss=bosses[0];$('bossPanel').hidden=phase==='end'||!boss;if(boss&&phase!=='end'){let hp=bosses.reduce((n,e)=>n+e.hp,0),max=bosses.reduce((n,e)=>n+e.max,0);$('bossText').textContent=`${bosses.map(e=>e.themeName||(e.worldBoss?'世界首领':'关卡首领')).join(' & ')} · ${Math.ceil(hp).toLocaleString()} / ${Math.ceil(max).toLocaleString()} · ${bosses.map(e=>'阶段 '+(e.combatPhase||1)+'/4 '+bossDuelStatus(e,s.t)).join(' / ')}${s.bossSupplyAt!=null?" · 补给 "+Math.max(0,Math.ceil(s.bossSupplyAt-s.t))+"s":""} · 狂暴 ${Math.floor(boss.bossAge/15)}${boss.siegeGuard?(boss.z>.520001?' · 入场装甲':boss.parts?.armor.hp===0?' · 核心暴露':' · 过载护甲'):''}`;$('bossHp').style.width=Math.max(0,hp/max*100)+'%';$('bossParts').textContent=bosses.filter(e=>e.parts).map(e=>{const p=e.parts,ln=laneName,pct=x=>Math.ceil(x.hp/x.max*100)+'%';return `${bosses.length>1?ln(Math.round(e.lane))+'首领 · ':''}武器(${ln(p.weapon.lane)}) ${p.weapon.hp>0?pct(p.weapon):'已毁'} · 装甲(${ln(p.armor.lane)}) ${p.armor.hp>0?pct(p.armor):'已破'}${p.armor.hp===0?' · 核心('+ln(p.coreLane)+') +20%':''}`}).join(' / ')}
}
function project(l,z,y=0){const p=canvasRoadPoint(l,z,W,H,s?combatShake(s,s.t)*Math.min(W,H)*.18:0,y);return typeof rebirthAngle!=='undefined'&&rebirthAngle?p:{...p,y:p.y-y*24*p.k}}
function poly(points,fill){ctx.fillStyle=fill;ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.fill()}
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}function circle(x,y,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,Math.max(0,r),0,Math.PI*2);ctx.fill()}
function selectedWorld(){return +$('world').value||0}
let canvasAuraAnchor=null;
function legacyAuraAnchors(){return canvasAuraAnchor}
function projectRoadEnemy(l,z){return z>1.65?canvasVisualRoadPoint(project,l,z,W,H):project(l,z)}
function drawLegacy(dt){canvasAuraAnchor=null;let index=s?.world??selectedWorld(),w=worlds[index],t=s?.t??ambient,roadTime=s?t-s.lockedTime:t,themeTown=globalThis.rampageTheme?.town(s)===true;drawBattleBackdrop2d(ctx,W,H,w,index,roadTime,themeTown);
drawBattleRoad2d(ctx,project,W,H,index,roadTime,themeTown);if(!themeTown)drawWorldRoadside(ctx,project,index,roadTime,t,graphics.preset,Boolean(s?.enemies.some(e=>e.fixed&&!e.dead)),Boolean(s?.weatherActive),s?Math.min(1,.3+s.t/.75):1);
const streetPieces=themeTown?24:globalThis.rampagePaintStreet?.(ctx,project,index,roadDistance(roadTime),graphics.preset,laneCenter,2.15)??0;
 if(globalThis.__battleRenderStats?.engine==='Canvas'){globalThis.__battleRenderStats.streetPieces=streetPieces;globalThis.__battleRenderStats.funCostume=s?.heroRide?0:s?.funCostume??0;}
 if(!s)return;if(globalThis.__battleRenderStats?.engine==='Canvas'){globalThis.__battleRenderStats.theme=globalThis.rampageTheme?.forRun(s)??'classic';globalThis.__battleRenderStats.themeEnemyCount=0;globalThis.__battleRenderStats.themeHero=false;globalThis.__battleRenderStats.themeTown=themeTown;globalThis.__battleRenderStats.themeWeapon=null;globalThis.__battleRenderStats.themeSupportCount=0}let projectileIndex=0;const bulletTotal=s.bullets.length,enemyTotal=s.enemies.length,healthTargets=crowdHealthTargets(s,graphics.preset);let objects=[...s.gates.map(g=>({type:'gate',z:g.z,g})),...s.enemies.map(e=>({type:'enemy',z:e.z,e})),...s.defeated.filter(e=>!e.boss&&!e.nest&&t-e.deathTime<deathProfile(e).duration).slice(-12).map(e=>({type:'corpse',z:e.z,e})),...s.bullets.map(b=>({type:'bullet',z:b.z,b}))].sort((a,b)=>b.z-a.z);for(let o of objects){if(o.type==='enemy'&&(o.e.dead||o.e.z>4.5||o.e.z>1.65&&!o.e.roadEntry))continue;if(o.type==='gate'){o.g.ids.forEach((id,i)=>{const P=(l,z,y=0)=>project(l,z,y);if(typeof gateVisual==='function')gateVisual(ctx,P,o.g,i,t,gateColor(id),gatePresentation(id),negative.has(id),cursed.has(id),false,o.g.reveal,s.x,false)})}else if(o.type==='corpse'){const e=o.e,p=projectRoadEnemy(e.lane,e.z),d=deathBodyPose(e,t-e.deathTime),size=enemyCanvasMetrics(e,p.k,Math.abs(projectRoadEnemy(e.lane+.5,e.z).x-projectRoadEnemy(e.lane-.5,e.z).x));ctx.save();ctx.globalAlpha=Math.min(.85,d.scale);ctx.translate(p.x,p.y-d.lift*24*p.k);ctx.rotate(d.tilt*.5);ctx.scale(d.width,d.height);drawChibiEnemy2d(ctx,e,{x:0,y:0,k:p.k},size.r*d.scale,t,deathProfile(e).color,false,size.horizontal,s);ctx.restore()}else if(o.type==='bullet'){if(typeof projectileVisual==='function')projectileVisual(ctx,(l,z,y=0)=>project(l,z,y),o.b,t,bulletColor(o.b),projectileDetail(projectileIndex++,bulletTotal,graphics.preset,enemyTotal));}else{let e=o.e,p=projectRoadEnemy(e.lane,e.z),size=enemyCanvasMetrics(e,p.k,Math.abs(projectRoadEnemy(e.lane+.5,e.z).x-projectRoadEnemy(e.lane-.5,e.z).x)),k=size.k,r=size.r,rw=r*size.horizontal,warning=e.cast||e.rangedCast||(e.melee?.state==='windup'||e.melee?.state==='dash'||e.melee?.state==='armed')||e.impact,c=e.cast||e.impact?(e.themeColor||(e.cast??e.impact).color):warning?'#ffad80':t-(e.lastShieldHit??-100)<.12?'#a9e8ff':t-(e.lastBodyHit??-100)<.16?'#ffd2a0':e.themeColor||kinds[e.kind].color;if(e.roadEntry&&e.z>1.65){ctx.save();ctx.globalAlpha=Math.max(.35,1-(e.z-1.65)/4);drawChibiEnemy2d(ctx,e,p,r,t,c,false,size.horizontal,s);ctx.restore();continue}drawChibiEnemy2d(ctx,e,p,r,t,c,Boolean(warning),size.horizontal,s);const locomotion=enemyLocomotion(e,t,e.z>.85?'low':'medium');p={...p,y:p.y-locomotion.lift*.82*r};if(e.shield>0){ctx.strokeStyle='#80eaff';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(p.x,p.y-r*1.2,rw*1.18,r*1.5,0,0,Math.PI*2);ctx.stroke();}if(e.slow>0){ctx.strokeStyle='#8ee9ff';ctx.lineWidth=2;ctx.strokeRect(p.x-rw,p.y-r*2.3,2*rw,2*r)}if((!healthTargets||healthTargets.has(e))&&(e.boss||e.z<=.85||e.hit>0||crowdRole(e)>=3)){rect(p.x-rw,p.y-r*2.85,rw*2,4*k,'#492b39');rect(p.x-rw,p.y-r*2.85,rw*2*Math.max(0,e.hp/e.max),4*k,'#ff657c');}if(e.boss){ctx.fillStyle=e.themeColor||'#ffd17e';ctx.font=`bold ${Math.max(11,Math.min(16,12*k))}px sans-serif`;ctx.textAlign='center';ctx.fillText(e.themeName||'BOSS',p.x,p.y-r*3.1)}}}
for(let b of s.hostile){let p=project(b.lane,b.z);circle(p.x,p.y-18*p.k,Math.max(4,7*p.k),b.kind==='mage'?'#c486ff':b.kind==='drone'?'#ffad65':'#ff536a');circle(p.x,p.y-18*p.k,3*p.k,'#fff1be')}
drawElementalSignals(ctx,(l,z,y=0)=>project(l,z,y),s,graphics.preset);drawElementalEffects(ctx,(l,z,y=0)=>project(l,z,y),effects,dt,phase==='play',graphics.preset);
for(let f of visibleDamageFloats(s,graphics.preset)){let a=project(f.lane,f.z);ctx.globalAlpha=Math.min(1,f.life*3);ctx.font=`bold ${Math.max(11,(f.critical?23:16)*a.k)}px sans-serif`;ctx.textAlign='center';ctx.fillStyle=f.shield?'#80eaff':f.critical?'#ffda70':'#fff';ctx.fillText((f.shield?'盾 ':'')+f.n+(f.critical?'!':''),a.x,a.y-40*a.k-(.65-f.life)*45);ctx.globalAlpha=1;}ageDamageFloats(dt);
let p=project(s.x,.04),k=p.k,c=[roles[s.role].color,'#f48aff','#ffce52','#89dfff','#c5a4ff','#83e6c6','#d69be9'][s.skin],pose= combatPose(s.role,s.weapon,visualShot(s,0,s.weapon),t, s.enemies.some(e=>e.fixed&&!e.dead)?0:roadSpeed,(s.laneVelocity||0)*2.15,false,Boolean(s.heroRide)),bob=Math.sin(roadTime*6*pose.rate)*pose.bob*65-pose.idleLift*65;
// Theme allies draw first so they cannot overpaint the hero or his mounted weapon.
const themedTypes=globalThis.rampageTheme?.supportTypes(s)??[];function paintLegacySquad(){for(let i=1;i<Math.min(s.team,24);i++){let o=formationOffset(s,i,Math.min(s.team,24)),q=project(s.x+o.x/2.15,.04+o.z*.018),r=9*q.k;q.y+=Math.sin(roadTime*6+i*.8)*r*.08;circle(q.x,q.y,r,'#0006');if(themedTypes[i-1]!==undefined&&globalThis.rampageTheme?.paintSupport(ctx,s,q.x,q.y,r,themedTypes[i-1])){if(globalThis.__battleRenderStats?.engine==='Canvas')globalThis.__battleRenderStats.themeSupportCount++;continue;}rect(q.x-r,q.y-r*2,r*2,r*1.6,c);circle(q.x,q.y-r*2.1,r*.82,'#dec09f');rect(q.x-r*.8,q.y-r*2.8,r*1.6,r*.65,'#28394c')}}
if(themedTypes.length)paintLegacySquad();
canvasAuraAnchor={foot:p,head:{...p,y:p.y-(s.heroRide?42:43)*k},middle:{...p,y:p.y-21*k}};
if(s.heroRide){
 circle(p.x,p.y,28*k,'#0007');
 for(const side of [-1,1])rect(p.x+side*19*k-4*k,p.y-26*k,8*k,33*k,'#151d22');
 rect(p.x-20*k,p.y-30*k,40*k,32*k,'#475357');
 rect(p.x-14*k,p.y-42*k,28*k,22*k,'#667372');
 rect(p.x-11*k,p.y-38*k,22*k,7*k,'#263d48');
 for(const side of [-1,1])rect(p.x+side*14*k-2*k,p.y-5*k,4*k,3*k,'#ba674e');
}else{
 circle(p.x,p.y,22*k,'#0007');ctx.save();ctx.translate(p.x,p.y);ctx.rotate(pose.roll*.8+pose.idleRoll);ctx.translate(-p.x,-p.y);const y=p.y+bob+pose.recoil*2*k-pose.cast*k,coat=s.heroEpic?heroEpics[s.role].color:s.skin?c:['#267b89','#30354e','#e8e2ff','#438abf'][s.role];const themeHero=globalThis.rampageTheme?.paintHero(ctx,s,p.x,y,k,pose,t)===true;if(globalThis.__battleRenderStats?.engine==='Canvas')globalThis.__battleRenderStats.themeHero=themeHero;if(!themeHero){rect(p.x-12*k,y-22*k,24*k,23*k,coat);const stride=Math.sin(roadTime*6*pose.rate)*pose.bob*180;rect(p.x-10*k,p.y-4*k+stride,7*k,16*k,'#233952');rect(p.x+3*k,p.y-4*k-stride,7*k,16*k,'#233952');circle(p.x,y-29*k,12*k,s.role===3?'#476981':'#d6b695');if(!s.funCostume)rect(p.x-12*k,y-37*k,24*k,8*k,'#172c41');
 if(!s.funCostume){if(s.role===0){rect(p.x-11*k,y-18*k,22*k,13*k,'#172e3b');for(let j=0;j<4;j++)rect(p.x+(-8+j*5)*k,y-15*k,3*k,3*k,'#6ce3cb');for(const side of [-1,1])circle(p.x+side*11*k,y-29*k,3*k,'#6ce3cb')}
 else if(s.role===1){rect(p.x-k,y-20*k,2*k,18*k,'#465465');rect(p.x-10*k,y-31*k,20*k,4*k,'#152333')}
 else if(s.role===2){poly([{x:p.x-10*k,y:y-18*k},{x:p.x+10*k,y:y-18*k},{x:p.x+17*k,y:y+5*k},{x:p.x-17*k,y:y+5*k}],coat);rect(p.x-13*k,y-9*k,26*k,4*k,'#527da0');circle(p.x,y-41*k,5*k,'#263f60')}
 else {for(const side of [-1,1])circle(p.x+side*12*k,y-18*k,7*k,'#779eb7');rect(p.x-8*k,y-20*k,16*k,13*k,'#294961');rect(p.x-6*k,y-17*k,12*k,3*k,'#9defff')}
 }
 if(s.funCostume){const parts=globalThis.rampagePaintCostume?.(ctx,s.funCostume,p.x,y,k,true,s.role);if(globalThis.__battleRenderStats?.engine==='Canvas')globalThis.__battleRenderStats.costumeFit={parts:parts??0,role:s.role,originalAccents:false};}else drawHeroIdentity2d(ctx,s.role,p.x,y,k,graphics.preset,s.outfitTier);}
 const auraTurn=pose.roll*.8+pose.idleRoll,anchor=(x0,y0)=>({k,x:p.x+(x0-p.x)*Math.cos(auraTurn)-(y0-p.y)*Math.sin(auraTurn),y:p.y+(x0-p.x)*Math.sin(auraTurn)+(y0-p.y)*Math.cos(auraTurn)});canvasAuraAnchor.head=anchor(p.x,y-41*k);canvasAuraAnchor.middle=anchor(p.x,y-19*k);
 if(pose.staff){canvasAuraAnchor.weapon=anchor(p.x+14*k+18*k*Math.sin(-.22-pose.cast*.25),y-7*k-18*k*Math.cos(-.22-pose.cast*.25));ctx.save();ctx.translate(p.x+14*k,y-7*k);ctx.rotate(-.22-pose.cast*.25);drawMountedWeapon2d(ctx,s.weapon,s.quality,s.weaponLevel,k,pose.flash,true,weapons[s.weapon].color,s);ctx.restore()}else{for(const side of s.weapon===3?[-1,1]:[1]){const active=s.weapon!==3||(side===-1)===pose.left,wx=p.x+side*16*k,wy=y-25*k+(active?pose.recoil*4*k:0);if(active)canvasAuraAnchor.weapon=anchor(wx,wy);ctx.save();ctx.translate(wx,wy);drawMountedWeapon2d(ctx,s.weapon,s.quality,s.weaponLevel,k,active?pose.flash:0,false,weapons[s.weapon].color,s);ctx.restore()}}ctx.restore();ctx.strokeStyle=c;ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(p.x,p.y+8,25*k,9*k,0,0,Math.PI*2);ctx.stroke();}
if(!themedTypes.length)paintLegacySquad();for(let q of particles){let a=project(q.lane,q.z);ctx.globalAlpha=Math.max(0,q.life);circle(a.x+q.dx*20*(1-q.life),a.y+q.dy*25*(1-q.life),3*a.k,q.color);ctx.globalAlpha=1;if(phase==='play')q.life-=dt}compactLive(particles,q=>q.life>0);
}
let renderer=null;try{if(typeof createBattleRenderer==='function')renderer=createBattleRenderer($('scene3d'),{gateColor,bulletColor,projectileDetail,weaponVisualProfile,formationOffset,selectedWorld,units,roadDistance,visualShot,combatPose,lifePose,enemyLocomotion,combatShake,renderScaleBudget,elasticImpact,elasticDeath,deathBodyPose,deathVisualEvents,deathFragment,portalFlashes:()=>portalFlashes,debugWeapon:globalThis.__debugWeapon===true})}catch(e){console.warn('WebGL fallback',e)}
// Bounded far-enemy ground cues; dangerous roles first, nearest in each lane otherwise.
function enemyCueTargets(enemies){const cues=[];for(const e of enemies){if(e.dead||e.z<.72||e.z>1.65)continue;const priority=crowdRole(e);const lane=laneIndex(e.lane);const key=lane+(priority?laneCount:0);if(!cues[key]||priority>crowdRole(cues[key])||priority===crowdRole(cues[key])&&e.z<cues[key].z)cues[key]=e}return cues.filter(Boolean)}
function drawEnemyCues(P){for(const e of enemyCueTargets(s.enemies)){const p=P(e.lane,e.z,.025);if(p.visible===false||p.x<8||p.x>W-8||p.y<8||p.y>H-8)continue;const r=Math.max(6,Math.min(15,20*p.k)),color=e.boss||e.elite?'#f2be84':e.shield>0?'#82dafa':e.rangedCast||e.melee?'#ffad80':e.kind===10?'#9cddb1':'#e4b0a0';ctx.save();ctx.globalAlpha=.8;ctx.strokeStyle='#101e28';ctx.lineWidth=3.5;ctx.beginPath();ctx.ellipse(p.x,p.y,r,r*.35,0,0,Math.PI*2);ctx.stroke();ctx.strokeStyle=color;ctx.lineWidth=1.5;ctx.stroke();if(e.extremeVanguard){ctx.globalAlpha=.9;ctx.font='bold 10px system-ui';ctx.textAlign='center';ctx.fillStyle='#ffcc83';ctx.strokeStyle='#14202a';ctx.lineWidth=3;ctx.strokeText('极限先锋',p.x,p.y+14);ctx.fillText('极限先锋',p.x,p.y+14)}ctx.restore()}}
// Thin warning marks do not obscure player bullets or gate labels.
function drawShieldBreaks(P){
 for(const e of [...s.enemies,...s.defeated]){const age=s.t-(e.shieldBreakAt??-100);if(age<0||age>=.48)continue;const p=P(e.lane,e.z,1.1);if(p.visible===false)continue;const q=age/.48,r=Math.max(9,30*p.k)*(1+q*.8);ctx.save();ctx.globalAlpha=1-q;ctx.strokeStyle='#8eeaff';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(p.x,p.y,r,r*.78,0,0,Math.PI*2);ctx.stroke();for(let i=0;i<6;i++){let a=i*Math.PI/3;ctx.beginPath();ctx.moveTo(p.x+Math.cos(a)*r,p.y+Math.sin(a)*r*.78);ctx.lineTo(p.x+Math.cos(a)*(r+8),p.y+Math.sin(a)*(r+8)*.78);ctx.stroke()}ctx.restore();}
}
function drawBossParts(P){
 for(const e of s.enemies){if(e.dead||!e.parts)continue;const p=e.parts;
  for(const [part,name,color] of [[p.weapon,'武器','#ffb06e'],[p.armor,'装甲','#78dcff']]){
   const at=P(part.lane,e.z,.30);if(at.visible===false||at.x<0||at.x>W||at.y<0||at.y>H)continue;
   const active=part.hp>0,age=s.t-(part.brokenAt??-100);ctx.save();ctx.globalAlpha=active?1:.45;ctx.strokeStyle=color;ctx.lineWidth=2;
   const r=active?8:6;ctx.beginPath();ctx.arc(at.x,at.y,r,0,Math.PI*2);ctx.stroke();
   ctx.font='bold 11px system-ui';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#14202a';const text=active?name:name+(name==='武器'?'已毁':'已破');ctx.strokeText(text,at.x,at.y+18);ctx.fillStyle=color;ctx.fillText(text,at.x,at.y+18);
   rect(at.x-15,at.y+23,30,3,'#263746');rect(at.x-15,at.y+23,30*part.hp/part.max,3,color);
   if(age>=0&&age<.45){ctx.globalAlpha=1-age/.45;ctx.strokeStyle=color;ctx.beginPath();ctx.arc(at.x,at.y,12+age*42,0,Math.PI*2);ctx.stroke();const r=10+age*36;for(let i=0;i<6;i++){const theta=i*Math.PI/3;ctx.beginPath();ctx.moveTo(at.x+Math.cos(theta)*r,at.y+Math.sin(theta)*r);ctx.lineTo(at.x+Math.cos(theta)*(r+6),at.y+Math.sin(theta)*(r+6));ctx.stroke()}}ctx.restore();
  }
  if(p.armor.hp===0){const at=P(p.coreLane,e.z,1.3);if(at.visible===false)continue;ctx.save();ctx.strokeStyle='#ffe49c';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(at.x,at.y-9);ctx.lineTo(at.x+9,at.y);ctx.lineTo(at.x,at.y+9);ctx.lineTo(at.x-9,at.y);ctx.closePath();ctx.stroke();ctx.font='bold 11px system-ui';ctx.textAlign='center';ctx.fillStyle='#ffe49c';ctx.fillText('核心 +20%',at.x,at.y-14);ctx.restore()}
 }
}
function drawRangedWarnings(P){
 drawHunterBlinks(ctx,P,s);drawPredatorWarnings(ctx,P,s,{width:W,height:H,quality:graphics.preset,reduced:Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches),body:globalThis.__battleRenderStats?.engine==='three-webgl2'?e=>renderer.projectEnemy(e):null});
 for(const c of s.sporeClouds??[]){const p=P(c.lane,c.z,.02),r=Math.max(8,30*p.k);if(p.visible===false)continue;ctx.save();ctx.globalAlpha=Math.max(0,Math.min(.7,(c.until-s.t)*.5));ctx.strokeStyle='#8aff79';ctx.fillStyle='#4cd47744';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(p.x,p.y,r,r*.36,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.font='bold 10px system-ui';ctx.textAlign='center';ctx.fillStyle='#d3ff63';ctx.strokeStyle='#18332a';ctx.lineWidth=3;ctx.strokeText('孢子云',p.x,p.y-r*.6);ctx.fillText('孢子云',p.x,p.y-r*.6);ctx.restore()}
 for(const e of s.enemies){const melee=e.melee,cast=crowdAttack(e);if(e.dead||!cast)continue;
  const p=P(e.lane,e.z,1.4*enemyVisualGrowth(e));
  if(p.visible===false)continue;
  const color=melee?'#ff7768':e.kind>=11?kinds[e.kind].color:e.kind===6?'#d4a2ff':'#ffb065',progress=Math.max(0,Math.min(1,1-cast.left/cast.total));
  const r=Math.max(7,16*p.k);
  ctx.strokeStyle=color;ctx.lineWidth=2;ctx.beginPath();ctx.arc(p.x,p.y,r,-Math.PI/2,-Math.PI/2+Math.PI*2*progress);ctx.stroke();
  // Lane targets are drawn once below, after all individual attack progress arcs.
  if(melee||e.kind>=11){ctx.font='bold 12px system-ui';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#101820';const text=e.kind===11?'危险包裹':e.kind===12?'磁暴锁定':e.kind===14?'孢子蓄力':e.kind===13||e.kind===1?(melee?.state==='dash'?'冲锋中':'冲锋预警'):(melee?.state==='armed'?'即将自爆':'自爆预警');ctx.strokeText(text,p.x,p.y-r-4);ctx.fillStyle=color;ctx.fillText(text,p.x,p.y-r-4);}
 }
 for(const warning of crowdLaneWarnings(s.enemies)){
  const target=P(warning.lane,.075,.02);if(target.visible===false||!Number.isFinite(target.x+target.y))continue;
  ctx.save();ctx.globalAlpha=.9;ctx.strokeStyle='#ff876b';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(target.x-11,target.y-10);ctx.lineTo(target.x,target.y);ctx.lineTo(target.x+11,target.y-10);ctx.stroke();
  if(warning.count>1){ctx.font='bold 11px system-ui';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#18212a';const label='锁定 ×'+warning.count;ctx.strokeText(label,target.x,target.y-14);ctx.fillStyle='#ffbc8b';ctx.fillText(label,target.x,target.y-14)}
  ctx.restore();
 }
}
// Optional 2D burst decoration is budgeted separately from attack cues and damage labels.
function drawBattleParticles(P,dt,quality){
 const limit=quality==='low'?96:quality==='high'?240:160;
 const first=Math.max(0,particles.length-limit);let write=0;
 for(let i=0;i<particles.length;i++){
  const q=particles[i];
  if(i>=first&&q.life>0){const a=P(q.lane,q.z,1);if(a.visible!==false&&a.x>=-60&&a.x<=W+60&&a.y>=-60&&a.y<=H+60){ctx.globalAlpha=Math.max(0,q.life);circle(a.x+q.dx*35*(1-q.life),a.y+q.dy*35*(1-q.life),Math.max(1,4*a.k),q.color);ctx.globalAlpha=1}}
  if(phase==='play')q.life-=dt;
  if(q.life>0)particles[write++]=q;
 }
 particles.length=write;
}
// A rendering fault must not stop simulation or leave stale GPU telemetry.
let rendererFault=false, lastEngineStatus=undefined;
function renderFallbackReason(){
 if(rendererFault)return 'render-error';
 if(!renderer)return 'webgl-unavailable';
 if(renderer.lost)return 'context-lost';
 const readiness=renderer.readiness?.();
 return readiness&&readiness!=='ready'?readiness:null;
}
// Avoid an automatic 2D-to-3D switch during the first approach on normal loading.
let launchWaitSince=null;
function syncLaunchReadiness(reason=renderFallbackReason(),now=Date.now()){
 if(reason==='asset-loading')launchWaitSince??=now;else launchWaitSince=null;
 const waiting=reason==='asset-loading'&&now-launchWaitSince<20000;
 $('endless').disabled=waiting;$('campaign').disabled=waiting;
 if(reason==='asset-loading')$('battleEngine').textContent=waiting?'三维战场加载中 · 完成后即可出战':'三维加载较慢 · 可选择兼容画面出战';
 return !waiting;
}
let foregroundGateCount=0;
function drawGateLabels(P,labelOnly='veil'){foregroundGateCount=0;if(!s)return;
 // Critical foreground pass uses the canvas CSS-pixel coordinate system independently.
 ctx.save();ctx.setTransform(D,0,0,D,0,0);ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
 try{for(const g of s.gates)if(!g.used){
 g.ids.forEach((id,i)=>{const color=gateColor(id);if(labelOnly==='veil'&&drawGateVeil(ctx,P,g,i,s.t,color,g.reveal,s.x))foregroundGateCount++;gateVisual(ctx,P,g,i,s.t,color,gatePresentation(id),negative.has(id),cursed.has(id),labelOnly==='veil'?true:labelOnly,g.reveal,s.x)});
 const status=debuffGateStatus(g);if(status){
  const p=P(laneCenter,g.z,2.48);
  if(p.visible!==false&&Number.isFinite(p.x+p.y)&&p.y>12&&p.y<H-12){
   ctx.save();ctx.font='bold 12px system-ui';ctx.textAlign='center';ctx.lineWidth=4;ctx.strokeStyle='#17212b';ctx.fillStyle=status.left?'#ffb5b8':'#8ff8d2';ctx.strokeText(status.text,p.x,p.y);ctx.fillText(status.text,p.x,p.y);ctx.restore();
  }
 }
}}finally{ctx.restore()}
}
// Presentation-only: reserve all urgent annotations, then accept non-overlapping optional text.
function layoutThemeEnemyLabels(entries){
 const overlaps=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
 const required=entries.filter(e=>e.required),optional=entries.filter(e=>!e.required).sort((a,b)=>b.priority-a.priority||a.depth-b.depth||a.order-b.order);
 const picked=[],occupied=required.slice();
 for(const e of optional){if(occupied.some(b=>overlaps(e,b)))continue;occupied.push(e);picked.push(e)}
 return {labels:[...picked,...required],offered:entries.length,optional:optional.length,optionalDrawn:picked.length,suppressed:optional.length-picked.length,required:required.length,requiredDrawn:required.length}
}
function draw(dt){
 refreshBlinkHUD(s);refreshManualSurgeHUD(s);refreshAirstrikeHUD(s);refreshBattleNotice(s);
 let reason=renderFallbackReason();
 if(!reason){try{renderer.render(s,s?.t??ambient,phase==='play')}catch(error){rendererFault=true;reason='render-error';console.warn('WebGL render failed; continuing in Canvas',error)}}
 if(!reason)reason=renderFallbackReason(); // Recheck after a facade restores the original renderer.
 if(reason!==lastEngineStatus){lastEngineStatus=reason;$('battleEngine').textContent=reason==='asset-loading'?'资源加载中 · 可先使用兼容画面':reason?'兼容画面 · '+({'asset-failed':'模型加载失败','render-error':'三维绘制异常','context-lost':'图形上下文中断','webgl-unavailable':'WebGL 不可用'}[reason]||reason):'三维战场已就绪';$('scene3d').style.visibility=reason?'hidden':'visible'}
 if(phase==='menu')syncLaunchReadiness(reason);
 if(reason){globalThis.__battleRenderStats={engine:'Canvas',quality:graphics.preset,fallbackReason:reason};drawLegacy(dt);if(s){drawGrowthFX((l,z,y=0)=>project(l,z,y),graphics.preset);drawCombatFeedback(ctx,(l,z,y=0)=>project(l,z,y),s,graphics.preset);drawShieldBreaks((l,z,y=0)=>project(l,z,y));drawBossParts((l,z,y=0)=>project(l,z,y));drawWeather(project);drawUltimate(project);drawHeroAura(ctx,project,s,s.t,graphics.preset,legacyAuraAnchors(s));drawPortalFlashes(ctx,(l,z,y=0)=>project(l,z,y),s.t,s,graphics.preset);if(typeof drawBossSkills==='function')drawBossSkills(ctx,(l,z,y=0)=>project(l,z,y),s);for(let o of s.loot){if(o.dead)continue;let p=project(o.lane,o.z);rect(p.x-15*p.k,p.y-30*p.k,30*p.k,30*p.k,lootColor(o));drawWorldChestMark(ctx,{...p,y:p.y-15*p.k},s.world,lootColor(o));ctx.font='bold 11px system-ui';ctx.textAlign='center';ctx.strokeStyle='#17212a';ctx.lineWidth=3;ctx.strokeText(lootLabel(o),p.x,p.y-34*p.k);ctx.fillStyle=lootColor(o);ctx.fillText(lootLabel(o),p.x,p.y-34*p.k)}const P=(l,z,y=0)=>project(l,z,y);drawEnemyCues(P);drawAirstrike((l,z,y=0)=>z>1.65?projectRoadEnemy(l,z):P(l,z,y));drawGateLabels(P);drawRangedWarnings(P)}if(s){const p=project(s.x,.04);updateHeroHealth({...p,y:p.y-(s.heroRide?48:55)*p.k})}return}globalThis.__battleRenderStats=renderer.stats?.();clearForeground();if(!s)return;let P=renderer.project,worldEffects=renderer.worldEffects;drawGrowthFX(P,window.__battleRenderStats?.quality??graphics.preset);drawCombatFeedback(ctx,P,s,window.__battleRenderStats?.quality??graphics.preset,worldEffects);drawElementalSignals(ctx,P,s,window.__battleRenderStats?.quality??graphics.preset);drawElementalEffects(ctx,P,effects,dt,phase==='play',window.__battleRenderStats?.quality??graphics.preset);drawEnemyCues(P);drawWeather(P,worldEffects);if(!worldEffects){drawUltimate(P);for(let i=0;i<s.bullets.length;i++){const b=s.bullets[i];if(!b.dead)projectileVisual(ctx,P,b,s.t,bulletColor(b),projectileDetail(i,s.bullets.length,window.__battleRenderStats?.quality??graphics.preset,s.enemies.length));}}drawHeroAura(ctx,P,s,s.t,window.__battleRenderStats?.quality??graphics.preset,renderer.auraAnchors?.(s));drawPortalFlashes(ctx,P,s.t,s,window.__battleRenderStats?.quality??graphics.preset,worldEffects);if(typeof drawBossSkills==='function')drawBossSkills(ctx,P,s,worldEffects);drawBossParts(P);function label(txt,x,y,size,color){ctx.font=`bold ${size}px system-ui`;ctx.textAlign='center';ctx.strokeStyle='#08121c';ctx.lineWidth=3;ctx.strokeText(txt,x,y);ctx.fillStyle=color;ctx.fillText(txt,x,y)}for(let o of s.loot){if(o.dead)continue;let p=P(o.lane,o.z,1.5);drawWorldChestMark(ctx,P(o.lane,o.z,.48),s.world,lootColor(o),.9);label(lootLabel(o),p.x,p.y,Math.max(11,16*p.k),lootColor(o));rect(p.x-18,p.y+5,36,4,'#382337');rect(p.x-18,p.y+5,36*Math.max(0,o.hp/o.max),4,lootColor(o))}const themeLabels=globalThis.rampageTheme?.forRun(s)==='maoshan',enemyLabels=[];
function enemyLabel(txt,x,y,size,color,e,required=false,priority=1){
 if(!themeLabels){label(txt,x,y,size,color);return}
 ctx.font=`bold ${size}px system-ui`;
 const width=ctx.measureText(txt).width+6;
 enemyLabels.push({txt,x,y,size,color,required,priority,depth:e.z,order:enemyLabels.length,left:x-width/2,right:x+width/2,top:y-size-3,bottom:y+4});
}
const healthTargets=crowdHealthTargets(s,window.__battleRenderStats?.quality??graphics.preset);for(let e of s.enemies){if(e.dead||e.z>1.5||healthTargets&&!healthTargets.has(e))continue;if(e.z>.85&&!e.boss&&!e.nest&&!e.elite&&!e.rangedCast&&!e.melee&&!e.shield&&e.hp>=e.max)continue;let big=e.worldBoss?5.2:e.giant?3.7:e.fixed?3.1:e.boss?2.15:e.kind===2?1.4:e.kind===1?.78:1,p=renderer.projectEnemy?.(e)??P(e.lane,e.z,2.35*big),w=Math.max(e.boss?16:9,58*p.k*big*(p.baseHeight?p.bodyWidth/p.baseHeight:enemyVisualGrowth(e))),h=e.boss?5:3;if(p.visible===false||p.x<-40||p.x>W+40||p.y<-40||p.y>H+40)continue;rect(p.x-w/2,p.y,w,h,'#382337');rect(p.x-w/2,p.y,w*Math.max(0,e.hp/e.max),h,'#ff657c');if(e.shield>0){rect(p.x-w/2,p.y-6,w,4,'#263f59');rect(p.x-w/2,p.y-6,w*e.shield/e.shieldMax,4,'#63dfff')}if(e.z>.85&&!e.boss)continue;if(e.kind===2&&!e.nest&&!e.armorBroken)enemyLabel('装甲',p.x,p.y-8,12,'#ffd36a',e,false,3);if(e.mutation)enemyLabel(e.mutation,p.x,p.y-21,12,'#ffd36a',e,false,2);if(e.feeds)enemyLabel(e.feeds>=2?'成熟体 · III':'变异体 · II',p.x,p.y-8,12,'#bd78ff',e,false,2);if(e.kind===3||e.kind===6)enemyLabel(e.rangedCast?'蓄力中':e.shield>0?'远程 · 护盾':'远程',p.x,p.y-12,11,'#ffcf8e',e,Boolean(e.rangedCast),3);else if(e.shield>0)enemyLabel('护盾',p.x,p.y-12,11,'#80eaff',e,false,3);if(e.kind===10)enemyLabel('治疗祭司',p.x,p.y-8,12,'#72ffba',e,false,4);if(e.kind>=11)enemyLabel(e.exoticWeakUntil>s.t?'弱点暴露':kinds[e.kind].name,p.x,p.y-8,11,e.exoticWeakUntil>s.t?'#ffe399':kinds[e.kind].color,e,e.exoticWeakUntil>s.t,2);if(e.nest)enemyLabel('怪物巢穴',p.x,p.y-8,Math.max(12,18*p.k),'#ffd36a',e,true);if(!e.boss&&e.z<.60&&Math.abs(e.lane-s.x)<.45&&(!healthTargets||crowdRole(e)>=3)){enemyLabel(Math.ceil(Math.max(0,e.hp)).toLocaleString()+(e.shield>0?' + '+Math.ceil(e.shield).toLocaleString():''),p.x,p.y+15,11,e.shield>0?'#9cecff':'#fff2dc',e,false,1)}if(e.boss){const size=Math.max(11,Math.min(16,16*p.k)),title=e.worldBoss?'世界首领':e.giant?'双道巨兽':e.fixed?'关卡首领':e.mini?'大型精英':'BOSS';enemyLabel(e.themeName||title,p.x,p.y-size-8,size,e.themeColor||'#ffdb83',e,true);enemyLabel(Math.ceil(e.hp).toLocaleString(),p.x,p.y-7,size,'#ffe8b4',e,true)}}if(themeLabels){const {labels,...summary}=layoutThemeEnemyLabels(enemyLabels);for(const item of labels)label(item.txt,item.x,item.y,item.size,item.color);window.__battleRenderStats.themeLabelStats=summary;}for(const h of s.hostile){if(h.dead||h.z>.55||!h.maxHp||(Math.abs(h.lane-s.x)>.45&&h.hp>=h.maxHp))continue;const p=P(h.lane,h.z,1);if(p.visible===false)continue;rect(p.x-8,p.y-9,16,3,'#492b39');rect(p.x-8,p.y-9,16*Math.max(0,h.hp/h.maxHp),3,h.kind==='mage'?'#d4a2ff':h.kind==='boss'?'#ff5b70':'#ffb065');}for(let f of visibleDamageFloats(s,window.__battleRenderStats?.quality??graphics.preset)){let p=P(f.lane,f.z,2.1);ctx.globalAlpha=Math.min(1,f.life*3);label((f.shield?'盾 ':'')+f.n+(f.critical?'!':''),p.x,p.y-(.65-f.life)*42,Math.max(12,22*p.k),f.shield?'#80eaff':f.critical?'#ffdc77':'#fff');ctx.globalAlpha=1;}ageDamageFloats(dt);drawBattleParticles(P,dt,window.__battleRenderStats?.quality);drawAirstrike(P);drawGateLabels(P,worldEffects?'veil':false);drawRangedWarnings(P);updateHeroHealth(renderer.projectHero?.(s)??P(s.x,.045,s.heroRide?2.15:1.95));}
function framePercentile(samples,p){if(!samples.length)return 0;const sorted=samples.slice().sort((a,b)=>a-b);return sorted[Math.max(0,Math.ceil(sorted.length*p)-1)]}
// Render scheduling is separate from battle simulation. Freeze settled screens,
// and exclude their frame intervals from gameplay performance diagnostics.
let renderClock=0,perfClock=null,perfFrames=0,renderElapsed=0,lastDrawAt=null,frameSamples=[],simSamples=[],drawSamples=[],simElapsed=0;
let refreshMs=1000/60;
let previousPhase=null,previousState=null,previousViewport=-1,previousContextLost=false,wasHidden=false;
let perfHistory=[],latestPerf=null;
function resetFrameSamples(){perfClock=null;perfFrames=0;lastDrawAt=null;frameSamples=[];simSamples=[];drawSamples=[];simElapsed=0;renderElapsed=0}
function perfSnapshot(now){
 const fallbackReason=renderFallbackReason(),stat=fallbackReason?null:renderer?.stats?.(), fps=Math.round(perfFrames*1000/Math.max(1,now-perfClock)),p95=framePercentile(frameSamples,.95),long=frameSamples.filter(ms=>ms>Math.max(25,1000/(graphics.fps||60)*1.5)).length;
 return {time:Math.round((s?.t??0)*10)/10,mode:s?.mode,stage:s?.campaignStage,wave:s?.wave,fps,p95:+p95.toFixed(2),long,simP95:+framePercentile(simSamples,.95).toFixed(2),drawP95:+framePercentile(drawSamples,.95).toFixed(2),engine:fallbackReason?'Canvas':(stat?.engine??'WebGL'),fallbackReason,quality:stat?.quality??graphics.preset,scale:stat?.scale??D,bufferWidth:stat?.bufferWidth??canvas.width,bufferHeight:stat?.bufferHeight??canvas.height,pressure:stat?.pressure??1,calls:stat?.calls??null,triangles:stat?.triangles??null,playerTrailCount:stat?.playerTrailCount??null,hostileCoreCount:stat?.hostileCoreCount??null,gateCount:stat?.gateCount??null,foregroundGateCount,warningCount:stat?.warningCount??null,activeActors:stat?.activeActors??null,farBatchCount:stat?.farBatchCount??null,cameraBlinkOffset:stat?.cameraBlinkOffset??0,laneCount,renderCpuMs:stat?.frameCpuMs??null,gpuMs:stat?.gpuMs??null,gpuTimerSupported:stat?.gpuTimerSupported??false,gpuSamples:stat?.gpuSamples??0,bufferResizes:stat?.bufferResizes??0,selectedQuality:stat?.selectedQuality??graphics.preset,farInstanced:stat?.farInstanced??0,farTriangles:stat?.farTriangles??null,farOriginalTriangles:stat?.farOriginalTriangles??null,visibleProps:stat?.visibleProps??null,weatherCount:stat?.weatherCount??0,weatherName:stat?.weatherName??null,animated:stat?.animated??null,pooledActors:stat?.pooledActors??null,geometries:stat?.geometries??null,textures:stat?.textures??null,bloom:stat?.bloom??false,shadows:stat?.shadows??false,enemies:s?.enemies.length??0,bullets:s?.bullets.length??0,hostile:s?.hostile.length??0};
}
function showPerformance(p){
 if(!p)return;
 const short=`${p.fps} FPS · P95 ${p.p95.toFixed(1)}ms · 长帧 ${p.long} · ${p.quality} · ${p.scale.toFixed(2)}×${p.engine==='Canvas'?' · 兼容':''}`;
 $('livePerf').textContent=short;
 $('perfInfo').textContent=`最近战斗：${short} · ${p.engine}${p.fallbackReason?' ('+p.fallbackReason+')':''} · 逻辑CPU P95 ${p.simP95.toFixed(1)}ms · 完整绘制CPU P95 ${p.drawP95.toFixed(1)}ms${p.renderCpuMs!=null?' · 渲染CPU '+p.renderCpuMs.toFixed(1)+'ms':''}${p.gpuMs!=null?' · GPU '+p.gpuMs.toFixed(1)+'ms':''} · 绘制 ${p.calls??'—'} · 三角面 ${p.triangles??'—'} · 远景批量 ${p.farInstanced} · 敌 ${p.enemies} / 弹 ${p.bullets} / 敌弹 ${p.hostile}`;
}
function exportPerformance(){
 const data={version:'2.8.3',laneCount,recordedAt:new Date().toISOString(),viewport:{width:W,height:H,dpr:devicePixelRatio||1},settings:{...graphics},samples:perfHistory.slice()};
 const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
 const a=document.createElement('a');a.href=url;a.download='rampage-v283-performance.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
$('perfExport').onclick=exportPerformance;
function frame(now){
 if(document.hidden){if(!wasHidden){cancelGesture();combatHaptics(false);if(typeof battleMusic!=='undefined')battleMusic.tick('pause',s);resetFrameSamples();renderer?.suspendTiming?.();}wasHidden=true;last=now;requestAnimationFrame(frame);return}
 const rawMs=now-last;
 if(!wasHidden&&rawMs>=4&&rawMs<=24)refreshMs+= (rawMs-refreshMs)*.12;
 let dt=wasHidden?0:Math.min(.1,Math.max(0,rawMs/1000||0));last=now;
 const fresh=s!==previousState,contextLost=renderFallbackReason(),changed=phase!==previousPhase||fresh||previousViewport!==viewportRevision||contextLost!==previousContextLost||wasHidden;
 if(fresh){perfHistory=[];latestPerf=null;$('perfInfo').textContent='战斗数据采集中';$('livePerf').textContent='';}
 if(changed){resetFrameSamples();renderer?.suspendTiming?.();renderClock=now;}
 previousPhase=phase;previousState=s;previousViewport=viewportRevision;previousContextLost=contextLost;if(wasHidden&&phase==='play')combatHaptics(true);wasHidden=false;
 ambient+=dt;if(typeof battleMusic!=='undefined')battleMusic.tick(phase,s);
 if(phase==='play'){const simStart=performance.now();let remain=dt;while(remain>1e-9&&phase==='play'){let step=Math.min(remain,1/60);update(step);remain-=step}simElapsed+=performance.now()-simStart}
 const playing=phase==='play',menuPhase=phase==='menu',phaseChanged=phase!==previousPhase;
 const interval=menuPhase?50:graphics.fps?1000/graphics.fps:0;
 renderElapsed+=dt;
 // Choose the nearest display refresh rather than dropping a frame for sub-ms RAF jitter.
 const tolerance=interval?Math.min(interval,refreshMs)*.43:0;
 if(changed||phaseChanged||((playing||menuPhase)&&now-renderClock>=interval-tolerance)){
  renderClock=changed||phaseChanged?now:interval?renderClock+Math.max(1,Math.floor((now-renderClock+tolerance)/interval))*interval:now;
  const drawStart=playing?performance.now():0;draw(playing?Math.min(.1,renderElapsed):0);drawBanner();if(playing)drawSamples.push(performance.now()-drawStart);renderElapsed=0;
  if(playing){if(perfClock===null)perfClock=now;if(lastDrawAt!==null)frameSamples.push(now-lastDrawAt);lastDrawAt=now;simSamples.push(simElapsed);simElapsed=0;perfFrames++}
 }
 if(playing&&perfClock!==null&&now-perfClock>=1000){latestPerf=perfSnapshot(now);perfHistory.push(latestPerf);if(perfHistory.length>600)perfHistory.shift();showPerformance(latestPerf);frameSamples=[];simSamples=[];drawSamples=[];perfFrames=0;perfClock=now}
 if(phaseChanged){previousPhase=phase;renderer?.suspendTiming?.();resetFrameSamples()}
 requestAnimationFrame(frame);
}
$('formation').onclick=changeFormation;

// Glory UI: display-only catalog; data is derived from existing combat definitions.
const routeGlyphs=['fire','bolt','ice','army','shield','void'];
const weaponGlyphs=['pistol','bow','wand','dual','shotgun','gatling','frostwand','thunderwand','laser'];
function gloryIcon(glyph){const el=document.createElement('span');el.className='glIcon gl-'+glyph;el.setAttribute?.('aria-hidden','true');return el}
function gloryText(tag,text,cls=''){const el=document.createElement(tag);el.className=cls;el.textContent=text;return el}
function codexCard(glyph,title,lines,color,parts){
 const card=document.createElement('article');card.className='codexCard';card.style.setProperty?.('--codex-accent',color||'#a7c6df');
 const head=document.createElement('div');head.className='codexCardHead';const badge=gloryIcon(glyph);badge.className+=' codexGlyph';head.append(badge);head.append(gloryText('h4',title));card.append(head);
 if(parts){const equation=document.createElement('div');equation.className='codexEquation';parts.forEach((i,j)=>{if(j)equation.append(gloryText('span','+'));const part=document.createElement('span');part.className='codexIngredient';part.style.setProperty?.('--codex-accent',buildRoutes[i].color);part.append(gloryIcon(routeGlyphs[i]));part.append(gloryText('span',buildRoutes[i].short));equation.append(part)});card.append(equation)}
 for(const [label,detail] of lines){const p=document.createElement('p');if(label)p.append(gloryText('strong',label+' '));p.append(gloryText('span',detail));card.append(p)}
 return card;
}
function showCodex(){
 const panel=$('codexPanel'),content=$('codexContent'),nav=$('codexNav');panel.hidden=false;panel.scrollTop=0;content.textContent='';nav.textContent='';
 const groups=[
 ['流派进化','fire',buildRoutes.map((r,i)=>codexCard(routeGlyphs[i],r.name,[['2点 · 觉醒',r.perks[0]],['4点 · 进化',r.perks[1]]],r.color))],
 ['交叉融合','fusion',fusionRecipes.map(r=>codexCard('fusion',r.name,[['融合条件','任一4点、另一至少2点'],['技能效果',r.desc]],r.color,r.routes))],
 ['命运光幕','gate',[...Array.from(riskGates,id=>codexCard('gate','契约：'+buffs[id][0],[['代价','不可净化']],'#e7a99a')),codexCard('event','稀有进化',[['流派进度','+2，不附送普通属性或援军。']],'#ffd48c')]],
 ['武器','pistol',weapons.map((w,i)=>codexCard(weaponGlyphs[i],w.name,[['伤害','×'+w.damage],['攻速','×'+w.rate],['穿透',String(w.pierce)],...(i===4?[['特性','巨兽破甲效率 +50%']]:i===5?[['特性','拦截伤害 +50%']]:i===7?[['特性','破盾伤害 +20%']]:i===8?[['特性','破盾 +50% / 拦截 +20% / 巨兽破甲效率 +25%']]:[])],w.color))],
 ['怪物','enemy',kinds.map(k=>codexCard('enemy',k.name,[['基础血量',String(Math.round(enemyBaseHp*k.hp))],['移速','×'+k.speed],...(k.name==='机械无人机'?[['特性','45%护盾 / 可拦截远程弹']]:k.name==='骷髅法师'?[['特性','可拦截魔法弹']]:k.name==='晶盾守卫'?[['特性','115%护盾 / 为附近3名怪物提供一次15%护盾']]:[])]))],
 ['战场见闻','event',fieldAtlasLines().map(line=>{const found=line.startsWith('✓'),parts=line.slice(2).split(' · ');return codexCard(found?'event':'book',parts.shift(),[[found?'已发现':'未发现',parts.join(' · ')|| (found?'遭遇已记录':'继续探索战场')]],found?'#8ce2ba':'#9aafc1')})],
 ['世界规则','world',worldRules.map((w,i)=>codexCard('world',worlds[i][0],[['规则',w.name],['天气',w.weather]],['#83d9bd','#b8b4f5','#ecad81','#b4e7a0'][i]))]
 ];
 const tabs=[],sections=[];
 function select(i){tabs.forEach((tab,j)=>{tab.classList.toggle('active',i===j);tab.setAttribute?.('aria-pressed',String(i===j));sections[j].hidden=i!==j});panel.scrollTop=0}
 groups.forEach(([title,glyph,cards],i)=>{const tab=document.createElement('button');tab.type='button';tab.className='codexTab';tab.append(gloryIcon(glyph));tab.append(gloryText('span',title));tab.onclick=()=>select(i);nav.append(tab);tabs.push(tab);const section=document.createElement('section');section.className='codexSection';section.append(gloryText('h3',title+' · '+cards.length+' 项'));const grid=document.createElement('div');grid.className='codexGrid';for(const card of cards)grid.append(card);section.append(grid);content.append(section);sections.push(section)});
 select(0);
}
$('codexOpen').onclick=()=>{showCodex();navSync()};$('codexClose').onclick=()=>{$('codexPanel').hidden=true;$('codexOpen').focus?.();navSync()};
function showReportBuild(a){
 const content=$('reportBuildGlyphs');content.textContent='';const weapon=gloryIcon(weaponGlyphs[a.weapon]||'pistol');weapon.className+=' reportBuildWeapon';weapon.style.color=weapons[a.weapon].color;content.append(weapon);
 for(const [i,p] of (a.buildPoints||[]).entries()){if(!p)continue;const chip=document.createElement('span');chip.className='reportBuildChip';chip.style.setProperty?.('--codex-accent',buildRoutes[i].color);chip.append(gloryIcon(routeGlyphs[i]));chip.append(gloryText('span',buildRoutes[i].short+' '+p+'/4'));content.append(chip)}
 for(const [i,recipe] of fusionRecipes.entries()){if(!fusionActive(a,i))continue;const chip=document.createElement('span');chip.className='reportBuildChip';chip.style.setProperty?.('--codex-accent',recipe.color);chip.append(gloryIcon('fusion'));chip.append(gloryText('span',recipe.name));content.append(chip)}
}
menu();initGameNavigation();requestAnimationFrame(frame);
