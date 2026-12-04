// Original theme presentation contract. No combat state, random calls or save writes.
export const THEME_ID='maoshan';
export const PALETTE=Object.freeze({ink:'#20343F',gold:'#F5C04C',paper:'#FFE5A1',jade:'#79C6A4',violet:'#7768AA',danger:'#F25A49',thunder:'#8DDBFF',road:'#52646A',sky:'#253B4C'});
const freezeRows=rows=>Object.freeze(rows.map(r=>Object.freeze(r)));
export const HEROES=freezeRows([
 {id:0,name:'符阵道长',shape:'bagua',cloth:'#E8AC36',trim:'#873E38',accent:'#81E1D2',mark:'八卦背印'},
 {id:1,name:'镇邪武道',shape:'sash',cloth:'#9E4542',trim:'#283B4B',accent:'#F5C04C',mark:'双朱砂镇符'},
 {id:2,name:'御剑真人',shape:'sword',cloth:'#EDDFB9',trim:'#436B72',accent:'#81E1D2',mark:'斜背桃木剑'},
 {id:3,name:'雷甲天师',shape:'armor',cloth:'#446D8A',trim:'#233B50',accent:'#8DDBFF',mark:'雷纹肩甲'}
]);
export const ENEMIES=freezeRows([
 {id:0,name:'行僵',shape:'hopper',cloth:'#9BBAD5',skin:'#91B89B',mark:'额符'},
 {id:1,name:'迅僵',shape:'runner',cloth:'#C3B39D',skin:'#B2C5A0',mark:'尖帽与双袖'},
 {id:2,name:'铁甲僵',shape:'heavy',cloth:'#C1BBC7',skin:'#9FBAAA',mark:'宽肩铁甲'},
 {id:3,name:'飞僵',shape:'flyer',cloth:'#B6A5E0',skin:'#A6BAD0',mark:'展开披衣'},
 {id:4,name:'阴煞团',shape:'orb',cloth:'#9DC9B9',skin:'#9FCEB5',mark:'圆形灵核'},
 {id:5,name:'毛僵',shape:'brute',cloth:'#C3A6CC',skin:'#B7AEAA',mark:'毛领与双角'},
 {id:6,name:'摄魂法僵',shape:'caster',cloth:'#BAA1D8',skin:'#B9AACC',mark:'魂灯法杖'},
 {id:7,name:'爆煞僵',shape:'volatile',cloth:'#D4A77F',skin:'#B3A8A2',mark:'裂纹核心'},
 {id:8,name:'千年尸王',shape:'king',cloth:'#B19DD1',skin:'#A9B7B8',mark:'高冠三角肩'},
 {id:9,name:'玄甲盾僵',shape:'shield',cloth:'#9FBDD9',skin:'#9CB7AA',mark:'六角甲盾'},
 {id:10,name:'阴坛祭司',shape:'priest',cloth:'#99CDB8',skin:'#AED3B4',mark:'环首法杖'},
 {id:11,name:'纸马走尸',shape:'courier',cloth:'#DDC69B',skin:'#D7C49E',mark:'纸马轮廓'},
 {id:12,name:'蛛煞',shape:'spider',cloth:'#C3AFD5',skin:'#B5A5C8',mark:'多足剪影'},
 {id:13,name:'牛煞',shape:'bull',cloth:'#D2AC92',skin:'#B9A38D',mark:'双长角'},
 {id:14,name:'浮魂',shape:'wisp',cloth:'#A5D3D1',skin:'#ABD4CD',mark:'悬浮尾焰'}
]);
export const WEAPONS=Object.freeze(['镇煞符','破邪弩','摄魂铃','双符飞刃','五雷散符','百符连射','寒霜法杖','雷霆法杖','天罡光束']);
export const UNITS=Object.freeze(['符兵','弩符卫','法师','重符卫','机关战车','雷甲机关','回春道人','金甲护卫']);
export const WORLDS=Object.freeze(['月下古镇','幽冥竹林','赤焰鬼市','封魔古陵']);
export const BOSSES=Object.freeze({BossKeyboard:'镇魂判官',BossChicken:'赤羽尸将',BossCat:'九命妖灵',BossOffice:'阴司魔官',BossBall:'赤轮尸王',BossAI:'机关邪灵',BossSentinel:'玄门镇守',BossWorld:'万年尸皇'});
export const SKILLS=Object.freeze({airstrike:'天降神雷',manualSurge:'引尸符',playerBlink:'踏罡步'});
export const canonicalTheme=id=>id===THEME_ID?THEME_ID:'classic';
export const heroArt=id=>HEROES[id]??HEROES[0];
export const enemyArt=id=>ENEMIES[id]??ENEMIES[0];
// Deterministic art-study placements; never used for spawning or simulation.
export function crowdLayout(count){
 const n=Math.max(0,Math.min(180,Math.trunc(Number(count)||0)));
 return Array.from({length:n},(_,i)=>({lane:(i%4)-1,depth:.22+Math.floor(i/4)*(.99/Math.max(1,Math.ceil(n/4)-1)),kind:i%13===0?9:i%11===0?3:i%9===0?7:i%7===0?2:i%5===0?1:0,jitter:((i*73%19)-9)/42})).sort((a,b)=>b.depth-a.depth);
}

// Shared theme-only presentation palette and stable unit signatures.
export const SUPPORT_ART=freezeRows([
 {cloth:'#D3AA67',trim:'#76533C',accent:'#FFE5A1'}, {cloth:'#6B9F96',trim:'#324D57',accent:'#E4CCA0'}, {cloth:'#B29BD0',trim:'#5D477B',accent:'#EBD8F9'}, {cloth:'#D7AD76',trim:'#65534B',accent:'#F8DEAE'}, {cloth:'#A49A74',trim:'#4D514B',accent:'#E8C987'}, {cloth:'#81A5BC',trim:'#394D65',accent:'#8DDBFF'}, {cloth:'#9FD4B4',trim:'#426B5D',accent:'#E0F7D9'}, {cloth:'#D8BF83',trim:'#50677D',accent:'#F5E4AA'}]);
export const WORLD_ART=freezeRows([
 {sky:'#253B4C',horizon:'#617C83',sun:'#E5D7B0',ground:'#536D67',far:'#627E80',near:'#3D5A60',window:'#D6BE82',curb:'#A4AE9D',road:'#52646A',wall:'#697D75',roof:'#2F4D58'},
 {sky:'#25483F',horizon:'#73968A',sun:'#D9E8C5',ground:'#46685C',far:'#729587',near:'#355B4E',window:'#BCD4A0',curb:'#A0B5A5',road:'#52646A',wall:'#668D70',roof:'#3D6955'},
 {sky:'#4B343D',horizon:'#92776D',sun:'#F0D2A7',ground:'#675B58',far:'#8A746D',near:'#674E4D',window:'#C99668',curb:'#B6A49A',road:'#52646A',wall:'#88675D',roof:'#513E45'},
 {sky:'#34364E',horizon:'#777A92',sun:'#DFDBD5',ground:'#55576D',far:'#77778E',near:'#48495E',window:'#B6ADC7',curb:'#A6A4B6',road:'#52646A',wall:'#78778A',roof:'#4D4B61'}]);
export const worldArt=i=>WORLD_ART[i]??WORLD_ART[0];
