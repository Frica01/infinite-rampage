import {PALETTE as P,heroArt,enemyArt,crowdLayout} from './spec.mjs';
const path=(d,f,s=P.ink,w=2)=>'<path d="'+d+'" fill="'+f+'" stroke="'+s+'" stroke-width="'+w+'" stroke-linejoin="round" stroke-linecap="round"/>';
const ellipse=(cx,cy,rx,ry,f,s='none',w=1)=>'<ellipse cx="'+cx+'" cy="'+cy+'" rx="'+rx+'" ry="'+ry+'" fill="'+f+'" stroke="'+s+'" stroke-width="'+w+'"/>';
const rect=(x,y,w,h,f,rx=0,s='none')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rx+'" fill="'+f+'" stroke="'+s+'"/>';
const group=(body,x,y,scale)=>'<g transform="translate('+x+' '+y+') scale('+scale+')">'+body+'</g>';
export function heroSvg(id){
 const a=heroArt(id),c=a.cloth,t=a.trim,k=a.accent;
 let b=ellipse(0,0,19,5,'#15242e88')+path('M-10 -19 L-13 -1 H-5 L0 -13 L5 -1 H13 L10 -19Z','#293A48');
 b+=path('M-13 -43 L13 -43 L23 -10 L7 -7 L0 -11 L-7 -7 L-23 -10Z',c)+path('M-13 -40 L-21 -11 L-13 -9 L0 -41Z',t,'none')+path('M13 -40 L21 -11 L13 -9 L0 -41Z',P.paper,'none',0)+path('M-18 -18 L18 -18', 'none',t,3);
 b+=path('M-13 -40 L-22 -31 L-18 -20 L-9 -29 M13 -40 L22 -31 L18 -20 L9 -29',c,t,2)+ellipse(-18,-20,4,4,'#BA896C')+ellipse(18,-20,4,4,'#BA896C');
 b+=ellipse(0,-46,11,11,'#AE8267',P.ink,2)+path('M-17 -49 L-10 -65 L10 -65 L17 -49 L12 -44 L-12 -44Z',P.ink,c,2)+path('M-13 -50 H13','none',P.gold,2);
 if(a.shape==='bagua'){b+=ellipse(0,-31,9,9,P.ink,P.paper,2)+path('M0 -38 C-11 -33 -5 -23 0 -24 C8 -24 11 -35 0 -38Z',P.paper,P.ink,1)+ellipse(0,-35,2,2,P.ink)+ellipse(0,-27,2,2,P.paper);}
 if(a.shape==='sash')b+=path('M-12 -39 L8 -16 M12 -39 L-8 -16','none',P.gold,4)+rect(-6,-33,5,15,P.paper,1)+rect(2,-33,5,15,P.paper,1);
 if(a.shape==='sword')b+=path('M-17 -13 L21 -56','none','#855238',5)+path('M-14 -16 L24 -59','none',P.gold,2)+path('M-20 -21 L-9 -9','none',t,3);
 if(a.shape==='armor')b+=path('M-12 -40 L-23 -36 L-20 -24 L-11 -29 M12 -40 L23 -36 L20 -24 L11 -29',t,k,2)+path('M1 -39 L-6 -28 H0 L-3 -18 L9 -31 H2Z',k,P.ink,1);
 b+=path('M18 -27 L30 -56','none','#A86C39',5)+path('M22 -35 L32 -58','none',P.paper,2);
 return b;
}
export function enemySvg(id,alert=false){
 const a=enemyArt(id),c=a.cloth,s=a.skin,sh=a.shape,heavy=['heavy','king','shield','brute','bull'].includes(sh),fly=['flyer','wisp'].includes(sh),w=heavy?18:12;
 let b=ellipse(0,0,heavy?20:15,4,'#17242D80');
 if(sh==='orb'||sh==='wisp'){b+=path(sh==='wisp'?'M0 -55 C-19 -42 -23 -30 -14 -16 L-4 -23 L0 -7 L8 -22 L17 -14 C28 -33 13 -43 0 -55Z':'M-17 -8 Q-26 -32 0 -39 Q26 -32 17 -8 Q0 -2 -17 -8Z',c,P.ink,2)+ellipse(0,sh==='wisp'?-35:-25,9,8,s,P.ink,1)+ellipse(-3,sh==='wisp'?-36:-26,2,2,P.ink)+ellipse(3,sh==='wisp'?-36:-26,2,2,P.ink);return b;}
 if(sh==='courier'){b+=path('M-26 -15 L-22 -32 L3 -33 L12 -45 L21 -44 L26 -31 L15 -22 L9 -5 L2 -5 L1 -22 H-11 L-15 -5 H-23 L-18 -22Z','#BDAC8C',P.ink,2)+path('M9 -44 L7 -56 L15 -47 M20 -44 L24 -54 L25 -43',c,P.ink,2)+rect(-13,-48,18,18,s,4,P.ink)+path('M-17 -48 L-10 -58 H2 L9 -48Z',c,P.ink,2)+rect(-7,-43,5,11,P.paper,1,P.ink)+path('M-16 -32 L5 -32','none','#884E42',4);return b;}
 if(sh==='spider'){for(const sign of [-1,1])for(let j=0;j<3;j++)b+=path('M'+sign*7+' '+(-23+j*4)+' L'+sign*(18+j*3)+' '+(-28+j*4)+' L'+sign*(24+j*3)+' '+(-7+j*3),'none',c,4);return b+ellipse(0,-23,14,13,c,P.ink,2)+ellipse(0,-27,9,7,s,P.ink,1)+rect(-5,-29,10,3,P.ink,1);}
 if(fly)b+=path('M-10 -38 L-31 -25 L-25 -12 L0 -29 L25 -12 L31 -25 L10 -38Z',c,P.ink,2);
 else b+=path('M-9 -14 L-12 -1 H-3 L0 -12 L3 -1 H12 L9 -14Z','#293844');
 b+=path('M'+(-w)+' -38 L'+w+' -38 L'+(w+3)+' -13 L0 -10 L'+(-w-3)+' -13Z',c,P.ink,2);
 b+=path('M'+(-w)+' -36 L'+(-w-10)+' -24 L'+(-w-6)+' -18 L'+(-w+3)+' -27 M'+w+' -36 L'+(w+10)+' -24 L'+(w+6)+' -18 L'+(w-3)+' -27',c,P.ink,2);
 b+=rect(-w-10,-26,7,10,s,2,P.ink)+rect(w+3,-26,7,10,s,2,P.ink)+rect(-11,-55,22,22,s,5,P.ink);
 const cap=sh==='runner'?'M-15 -52 L0 -68 L15 -52Z':sh==='king'?'M-18 -52 L-15 -70 L-7 -62 L0 -75 L7 -62 L15 -70 L18 -52Z':'M-15 -53 L-10 -65 H10 L15 -53Z';
 b+=path(cap,heavy?'#343647':'#364A63',P.ink,2)+rect(-8,-47,5,3,P.ink,1)+rect(3,-47,5,3,P.ink,1)+rect(-3,-55,6,15,P.paper,1,P.ink)+rect(-1,-51,2,5,'#AB5945');
 if(sh==='runner')b+=path('M-19 -38 L-25 -18 L-12 -23 M19 -38 L25 -18 L12 -23',c,P.ink,2);
 if(heavy)b+=path('M-18 -38 L-26 -31 L-19 -24 L-11 -32 M18 -38 L26 -31 L19 -24 L11 -32','#8B8798',P.ink,2);
 if(sh==='shield')b+=path('M9 -40 L24 -44 L36 -32 L31 -14 L18 -8 L7 -20Z','#456B86',P.thunder,3)+path('M16 -34 L29 -20 M29 -34 L16 -20','none','#B9D7E4',2);
 if(sh==='caster'||sh==='priest'){b+=path('M22 -56 V-4','none','#9D754B',4)+ellipse(22,-59,8,8,sh==='priest'?'none':P.violet,sh==='priest'?P.jade:P.ink,3);if(sh==='priest')b+=path('M-13 -42 L0 -36 L13 -42 L9 -26 L0 -21 L-9 -26Z',P.jade,P.ink,1);else b+=path('M-15 -53 L-22 -39 L-9 -44 M15 -53 L22 -39 L9 -44',c,P.ink,2);}
 if(sh==='volatile')b+=path('M0 -34 L-6 -25 L2 -28 L-2 -17 L8 -29 H3 L7 -35Z',P.danger,P.ink,1);
 if(sh==='bull')b+=path('M-8 -59 Q-24 -59 -26 -73 Q-19 -64 -6 -65 M8 -59 Q24 -59 26 -73 Q19 -64 6 -65',P.paper,P.ink,2)+ellipse(0,-38,8,4,'#D0A78C',P.ink,1);
 if(sh==='brute')b+=path('M-20 -37 L-27 -31 L-19 -28 L-26 -23 L-12 -25 L-6 -34 L0 -29 L6 -34 L12 -25 L26 -23 L19 -28 L27 -31 L20 -37Z','#4A3C5E',P.ink,2)+path('M-14 -56 L-9 -69 L-4 -59 M14 -56 L9 -69 L4 -59',P.paper,P.ink,2);
 if(alert)b+=path('M0 -78 L-6 -67 H6Z',P.danger,'#FFE6B8',1);
 return b;
}
const header=(w,h,gray=false)=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'" role="img" style="max-width:100%;height:auto;'+(gray?'filter:grayscale(1)':'')+'">';
export function artSheet(gray=false){
 let b=header(880,252,gray)+rect(0,0,880,252,'#20343F',12);
 for(let i=0;i<4;i++)b+=group(heroSvg(i),112+i*218,222,2.7);
 return b+'</svg>';
}
export function renderBattle({width=390,height=844,count=80,role=0,gray=false,bright=false}={}){
 const w=width,h=height, horizon=h*.22,vanish=w*.5, ground=h*.89,roadNear=w*.43,roadFar=w*.035;
 const point=(lane,depth)=>{const f=1/(1+depth*4.6),half=roadFar+(roadNear-roadFar)*f;return {x:vanish+(lane-.5)*half/2,y:horizon+(ground-horizon)*f,scale:Math.max(.16,(Math.min(w,h)/390)*(.84*f+.1))}};
 const road=(lane,depth)=>point(lane,depth);
 let b=header(w,h,gray)+rect(0,0,w,h,bright?'#94B5B8':'#233B49');
 b+=ellipse(w*.77,h*.15,w*.09,w*.09,'#D9D3AE')+path('M0 '+h*.43+' L'+w*.15+' '+h*.13+' L'+w*.28+' '+h*.32+' L'+w*.46+' '+h*.11+' L'+w*.68+' '+h*.38+' L'+w*.87+' '+h*.16+' L'+w+' '+h*.44+' V'+h+' H0Z',bright?'#799B99':'#304E54','none');
 b+=rect(0,h*.42,w,h*.58,bright?'#819E94':'#3D5554');
 const left=road(-1.5,0).x,right=road(2.5,0).x;
 b+=path('M'+(vanish-roadFar)+' '+horizon+' H'+(vanish+roadFar)+' L'+right+' '+ground+' L'+(w+20)+' '+h+' H-20 L'+left+' '+ground+'Z',P.road,'#B2BBA577',2);
 for(let l=-.5;l<=1.5;l++){let d='';for(let i=0;i<10;i++){const a=road(l,i/9*1.25),z=road(l,(i+.42)/9*1.25);d+='M'+a.x+' '+a.y+' L'+z.x+' '+z.y+' ';}b+=path(d,'none','#DBCDA87A',1.5);}
 // quiet scenery: low-contrast tiled eaves, no collision or gameplay objects
 for(let i=6;i>=0;i--)for(const side of [-1,1]){const z=.08+i*.16,p=road(side<0?-2.25:3.25,z),s=p.scale;const roof=path('M-30 -30 H30 L20 -42 H-20Z','#29434B','#829593',1)+rect(-20,-30,40,30,'#556E6C',1)+rect(-4,-19,8,19,'#243D45')+rect(-17,-23,7,8,'#D1B67E');b+=group(roof,p.x,p.y,s);}
 const list=crowdLayout(count);for(const e of list){const p=point(e.lane+e.jitter,e.depth);b+=group(enemySvg(e.kind,e.kind===7),p.x,p.y,p.scale*(e.kind===2||e.kind===9?1.13:.86));}
 const hero=point(role===1?1:0,.04);b+=ellipse(hero.x,hero.y+3,22*hero.scale,8*hero.scale,'none','#8BF2D0',2)+group(heroSvg(role),hero.x,hero.y,hero.scale*1.22);
 return b+'</svg>';
}
