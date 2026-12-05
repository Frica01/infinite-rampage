import {snapshot as horde,geometries as monsters,cameraFor as hordeCamera} from './horde.mjs';
import {totals,WIDTHS,TICKS,BACKGROUND} from './baseline.mjs';
import {effects,events,effectGeometry} from './effects.mjs';
export {totals,WIDTHS,TICKS,BACKGROUND};
export const SCENES=Object.freeze(Object.fromEntries(['normal-palm','normal-thunder','normal-feed','normal-blast','normal-hit','extreme-none','extreme-stack','extreme-low','extreme-stack-query'].map(k=>[k,{}])));
export const cameraFor=()=>hordeCamera('extreme-mixed');
export const geometries=src=>({...monsters(src),...effectGeometry()});
const streams=new Map();
export function snapshot(name,tick){if(!SCENES[name]||!Number.isInteger(tick)||tick<0)throw Error('bad scenario');const base=name.startsWith('normal')?'normal-mixed':'extreme-mixed',f=horde(base,tick),stream=streams.get(base)??events(horde(base,0));streams.set(base,stream);const kind=name.startsWith('normal')?name.slice(7):'stack';const fx=name==='extreme-none'?{groups:{},active:{},dropped:{},cues:[]}:effects(stream,tick,kind,name==='extreme-low');return {...f,name,groups:{...f.groups,...fx.groups},fx:{active:fx.active,dropped:fx.dropped,cues:fx.cues},eventCount:stream.length}}
