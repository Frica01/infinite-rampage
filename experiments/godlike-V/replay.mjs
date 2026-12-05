import {snapshot as effects,geometries as prior,cameraFor,WIDTHS,TICKS,totals} from '../godlike-IV/replay.mjs';
import {WORLDS,worldAssets,worldFrame,backgroundFor as sky} from './world.mjs';
export {cameraFor,WIDTHS,TICKS,totals};
export const SCENES=Object.freeze(Object.fromEntries(Object.keys(WORLDS).flatMap(w=>['normal-high','extreme-high','extreme-low'].map(q=>[w+'-'+q,{}]))));
const theme=name=>name.split('-')[0],low=name=>name.endsWith('-low');
export const backgroundFor=name=>sky(theme(name));
export function geometries(src,name){return {...prior(src),...worldAssets(theme(name),low(name))}}
export function snapshot(name,tick){if(!SCENES[name]||!Number.isInteger(tick)||tick<0)throw Error('bad world scene');const f=effects(name.includes('-normal-')?'normal-thunder':'extreme-stack',tick),groups={...f.groups};for(const k of ['ground','road','line','house','roof'])delete groups[k];Object.assign(groups,worldFrame(theme(name),low(name),tick));return {...f,name,groups,world:{theme:theme(name),lod:low(name)?'low':'near-high/far-low',weather:low(name)?12:48,weatherMotion:!low(name)}}}
