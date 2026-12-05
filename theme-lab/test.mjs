import assert from 'node:assert/strict';
import {HEROES,ENEMIES,WEAPONS,UNITS,WORLDS,BOSSES,SKILLS,canonicalTheme,heroArt,enemyArt,crowdLayout} from './spec.mjs';
import {heroSvg,enemySvg,renderBattle,artSheet} from './art.mjs';
assert.deepEqual(HEROES.map(x=>x.id),[0,1,2,3]);assert.deepEqual(ENEMIES.map(x=>x.id),Array.from({length:15},(_,i)=>i));
assert.equal(WEAPONS.length,9);assert.equal(UNITS.length,8);assert.equal(WORLDS.length,4);assert.equal(Object.keys(BOSSES).length,8);assert.equal(Object.keys(SKILLS).length,3);
assert.equal(canonicalTheme('maoshan'),'maoshan');for(const x of [undefined,null,'unknown','classic','__proto__'])assert.equal(canonicalTheme(x),'classic');
assert.equal(heroArt(99),HEROES[0]);assert.equal(enemyArt(99),ENEMIES[0]);
assert.equal(new Set(HEROES.map(x=>heroSvg(x.id))).size,4);assert.equal(new Set(ENEMIES.map(x=>enemySvg(x.id))).size,15);
for(const n of [0,24,80,180,200,-10]){const rows=crowdLayout(n);assert.equal(rows.length,Math.max(0,Math.min(180,n)));assert.deepEqual(rows,crowdLayout(n));assert(rows.every(x=>x.lane>=-1&&x.lane<=2&&Number.isFinite(x.depth)));assert(rows.every((x,i)=>!i||rows[i-1].depth>=x.depth));}
let scenes=0;for(const [width,height] of [[320,568],[390,844],[844,390],[1280,720]])for(const count of [24,80,180])for(const role of [0,1,2,3])for(const gray of [false,true])for(const bright of [false,true]){const a=renderBattle({width,height,count,role,gray,bright});assert(a.startsWith('<svg'));assert(a.endsWith('</svg>'));assert(!/NaN|Infinity|undefined/.test(a));assert.equal(a,renderBattle({width,height,count,role,gray,bright}));scenes++;}
assert.equal(scenes,192);assert(artSheet().includes('viewBox="0 0 880 252"'));
console.log('PASS original theme mapping, fallback, deterministic dense art-study, '+scenes+' scene variants (not actual game renderer/browser)');
