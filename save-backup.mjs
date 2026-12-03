// Local save transport; no account, network request or change to combat state.
export const SAVE_KEY = 'rampage-v01';
export const RECOVERY_KEY = 'rampage-save-before-import-v1';
export const MAX_BACKUP_BYTES = 128 * 1024;
const FORMAT = 'infinite-rampage-save';
const own = (o, k) => Object.hasOwn(o, k);
const record = o => o !== null && typeof o === 'object' && !Array.isArray(o);
const integer = (n, max = 1e9) => Number.isSafeInteger(n) && n >= 0 && n <= max;
function requireValid(condition) {
  if (!condition) throw new Error('存档格式或数值无效，未覆盖现有进度。');
}
function fields(o, allowed) {
  requireValid(record(o) && Object.keys(o).every(k => allowed.includes(k)));
}
export function validateProgress(p) {
  fields(p, ['coins','kills','level','training','wins','campaignUnlocked','exploration','bestiary','eventAtlas','variantAtlas','heroMastery','heroWardrobe','funCostumes']);
  for (const k of ['coins','kills','level','training','wins']) if (own(p,k)) requireValid(integer(p[k]));
  if (own(p,'heroMastery')) requireValid(Array.isArray(p.heroMastery)&&p.heroMastery.length===4&&p.heroMastery.every(n=>integer(n)));
  if (own(p,'heroWardrobe')) {
    requireValid(Array.isArray(p.heroWardrobe)&&p.heroWardrobe.length===4);
    for(const e of p.heroWardrobe){
      fields(e,['score','flags','outfit']);
      requireValid(integer(e.score)&&integer(e.flags,7)&&integer(e.outfit,e.score>=8?2:e.score>=3?1:0));
    }
  }
  if(own(p,'funCostumes')){const c=p.funCostumes;fields(c,['mask','equipped']);requireValid(integer(c.mask,63)&&integer(c.equipped,6)&&(c.equipped===0||Boolean(c.mask&(1<<(c.equipped-1)))))}
  if (own(p,'variantAtlas')) requireValid(integer(p.variantAtlas,31));
  if (own(p,'eventAtlas')) requireValid(integer(p.eventAtlas,127));
  if (own(p,'campaignUnlocked')) requireValid(integer(p.campaignUnlocked,7));
  if (own(p,'exploration')) {
    const e = p.exploration, flags = ['secretFusion','sentinel','trial','untouched','elementalist'];
    fields(e, [...flags,'fusions','clears','eliteClears','intercepts']);
    for (const k of flags) if (own(e,k)) requireValid(typeof e[k] === 'boolean');
    for (const [k,max] of [['fusions',15],['clears',255],['eliteClears',255],['intercepts',1e9]])
      if (own(e,k)) requireValid(integer(e[k],max));
  }
  if (own(p,'bestiary')) {
    requireValid(Array.isArray(p.bestiary) && p.bestiary.length <= 18);
    for (const r of p.bestiary) {
      fields(r,['seen','kills','first']);
      requireValid(typeof r.seen === 'boolean' && integer(r.kills) && typeof r.first === 'string' && r.first.length <= 48);
    }
  }
  return p;
}
export function encodeBackup(progress, now = new Date()) {
  return JSON.stringify({format:FORMAT,schema:1,exportedAt:now.toISOString(),progress:validateProgress(progress)},null,2);
}
export function parseBackup(raw) {
  requireValid(typeof raw === 'string' && raw.length <= MAX_BACKUP_BYTES);
  const b = JSON.parse(raw);
  fields(b,['format','schema','exportedAt','progress']);
  requireValid(b.format === FORMAT && b.schema === 1 && typeof b.exportedAt === 'string' && Number.isFinite(Date.parse(b.exportedAt)));
  return validateProgress(b.progress);
}
export function replaceProgress(storage, progress) {
  const next = JSON.stringify(validateProgress(progress));
  const current = storage.getItem(SAVE_KEY), previous = storage.getItem(RECOVERY_KEY);
  // Write the recovery copy first. A quota/access failure must not overwrite progress.
  storage.setItem(RECOVERY_KEY,current ?? '{}');
  try { storage.setItem(SAVE_KEY,next); }
  catch (error) {
    try { if (previous === null) storage.removeItem(RECOVERY_KEY); else storage.setItem(RECOVERY_KEY,previous); } catch {}
    throw error;
  }
}
export function installSaveBackup({storage = () => localStorage, reload = () => location.reload(), ask = message => confirm(message)} = {}) {
  const byId = id => document.getElementById(id);
  const menu = byId('menu'), file = byId('saveImportFile'), status = byId('saveStatus');
  if (!menu || !file || !status) return;
  let busy = false;
  const report = message => { status.textContent = message; };
  const inLobby = () => !menu.hidden;
  const run = action => {
    if (busy || !inLobby()) return;
    try { action(); } catch (error) { report('操作失败：' + (error.message || '无法读取存档')); }
  };
  const apply = progress => {
    if (!inLobby()) throw new Error('请返回大厅后重试。');
    if (!ask('导入将替换当前进度（保留一份本地旧档）。请先关闭其他游戏标签页。\n金币：'+(progress.coins??0)+'，永久强化：'+(progress.training??0)+'级，已解锁至第'+((progress.campaignUnlocked??0)+1)+'关。确认继续？')) return;
    replaceProgress(storage(),progress);
    report('恢复成功，正在重新载入游戏。');
    reload();
  };
  byId('saveExport').onclick = () => run(() => {
    const data = encodeBackup(JSON.parse(storage().getItem(SAVE_KEY) ?? '{}'));
    const url = URL.createObjectURL(new Blob([data],{type:'application/json'}));
    const a = document.createElement('a'); a.href = url;
    a.download = 'infinite-rampage-save-'+new Date().toISOString().slice(0,10)+'.json';
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url),30000);
    report('已请求下载存档，请保管 JSON 文件。');
  });
  byId('saveImport').onclick = () => run(() => file.click());
  file.onchange = async () => {
    const selected = file.files?.[0]; file.value = '';
    if (!selected || busy || !inLobby()) return;
    busy = true;
    try {
      requireValid(selected.size <= MAX_BACKUP_BYTES);
      apply(parseBackup(await selected.text()));
    } catch (error) { report('导入失败：'+(error.message || '无法读取文件')); }
    finally { busy = false; }
  };
  byId('saveRecover').onclick = () => run(() => {
    const raw = storage().getItem(RECOVERY_KEY);
    if (raw === null) { report('暂无导入前的恢复副本。'); return; }
    apply(validateProgress(JSON.parse(raw)));
  });
}
