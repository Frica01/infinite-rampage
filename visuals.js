/* Screen-space holographic effects. No external assets or per-frame particle allocation. */
// Short labels preserve both magnitude and effect; color never carries meaning alone.
function gateLabel(name){
 const n=name.replace(/^稀有：/,'');
 const exact={'回复 35%':'回血 +35%','高级兵种损失':'失去高级兵','怪物狂暴 12秒':'怪物狂暴 / 12秒','武器进阶':'武器升级','永久诅咒：攻击 -8%':'攻击 −8% / 永久诅咒','永久诅咒：受伤 +8%':'受伤 +8% / 永久诅咒'};
 return exact[n]||n.replace(/-/g,'−');
}
function gateLines(name){return name.split(' / ').flatMap(part=>gateLabel(part).split(' / '))}

// 世界运动基准（单位/秒）：光幕、宝箱、路面使用同一速度，怪物另加自身行进速度。
const roadSpeed=2.4;
function roadDistance(time){return time*roadSpeed}

function drawRoadMarkings2d(ctx,P,time){
 const travel=roadDistance(time)/48;
 ctx.save();
 const dashSpacing=3/48;
 ctx.strokeStyle='#aeae9fa0';
 for(let i=1;i<=24;i++){
  const z=i*dashSpacing-travel%dashSpacing;
  for(const lane of [-.5,.5]){
   const near=P(lane,z),far=P(lane,z+.026);
   ctx.lineWidth=Math.max(1,2.4*near.k);
   ctx.beginPath();ctx.moveTo(far.x,far.y);ctx.lineTo(near.x,near.y);ctx.stroke();
  }
 }
 const postSpacing=14/48;
 for(let i=0;i<=5;i++){
  const z=i*postSpacing-((6/48+travel)%postSpacing);
  if(z<0)continue;
  for(const side of [-1,1]){
   const p=P(side*1.8,z),width=4.5*p.k,height=14*p.k;
   ctx.fillStyle='#59656b';ctx.fillRect(p.x-width/2,p.y-height,width,height);
   ctx.fillStyle='#a6a794';ctx.fillRect(p.x-width/2,p.y-height,width,Math.max(1,2.5*p.k));
  }
 }
 ctx.restore();
}

function drawBattleBackdrop2d(ctx,w,h,world,index,time){
 const twilight=(1-Math.cos(time*Math.PI/32))*.5;
 const sky=ctx.createLinearGradient(0,0,0,h);
 sky.addColorStop(0,'#09131e');sky.addColorStop(.45,world[1]);sky.addColorStop(1,'#111e27');
 ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
 ctx.fillStyle=`rgba(14, 20, 40, ${twilight*.32})`;ctx.fillRect(0,0,w,h);
 ctx.fillStyle=world[2]+'77';ctx.beginPath();
 ctx.arc(w*(index===3?.70:.29),h*(.14+twilight*.12),Math.min(w,h)*(index===3?.072:.031),0,Math.PI*2);
 ctx.fill();
 if(index===3){
  ctx.strokeStyle=world[2]+'66';ctx.beginPath();
  ctx.ellipse(w*.7,h*(.14+twilight*.12),Math.min(w,h)*.12,Math.min(w,h)*.021,-.28,0,Math.PI*2);ctx.stroke();
 }
 if(index<2)return;
 ctx.fillStyle=world[3];ctx.beginPath();ctx.moveTo(0,h*.49);
 for(let i=0;i<=24;i++){
  const peak=index===2?Math.abs(Math.sin(i*1.5)*Math.cos(i*.61)):Math.pow(Math.abs(Math.sin(i*.73)),6);
  ctx.lineTo(w*i/24,h*(.45-peak*.20));
 }
 ctx.lineTo(w,h*.66);ctx.lineTo(0,h*.66);ctx.closePath();ctx.fill();
}
function gateVisual(ctx,P,g,i,t,c,name,bad,locked,labelOnly=false,reveal=1){
 const l=i-1, r=Math.max(0,Math.min(1,reveal)),rise=r*r*(3-2*r),half=.44*(.7+.3*rise),height=2.13*rise;
 if(rise<.01)return;
 const a=P(l-half,g.z,0),b=labelOnly?null:P(l+half,g.z,0),d=P(l-half,g.z,height),e=P(l+half,g.z,height);
 const x=d.x,y=d.y,w=e.x-d.x,h=a.y-d.y;if(w<(labelOnly?23:3)||h<3||a.visible===false)return;
 // Far gates fade in with distance so nothing pops into the scene at full strength.
 const alpha=Math.min(1,Math.max(0,reveal))*Math.min(1,Math.max(0,(1.28-g.z)/.36));
 if(alpha<.01)return;
 ctx.save();ctx.globalAlpha=alpha;
 if(!labelOnly){
 ctx.save();ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.lineTo(e.x,e.y);ctx.lineTo(d.x,d.y);ctx.closePath();ctx.clip();
 const gr=ctx.createLinearGradient(x,y,x+w,y+h);gr.addColorStop(0,c+'85');gr.addColorStop(.45,c+'18');gr.addColorStop(.8,c+'40');gr.addColorStop(1,c+'95');ctx.fillStyle=gr;ctx.fillRect(x,y,w,h);
 // Moving energy filaments, clipped to the portal aperture.
 for(let j=0;j<2;j++){ctx.beginPath();ctx.strokeStyle=c+'66';ctx.lineWidth=Math.max(.7,w*.014);for(let k=0;k<=14;k++){let v=k/14,xx=x+w*(.5+.31*Math.sin(v*8+t*2+j*2)),yy=y+h*v;k?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy)}ctx.stroke()}
 ctx.strokeStyle=c+'60';ctx.lineWidth=Math.max(.5,w*.012);for(let j=0;j<3;j++){let yy=y+((j/3+t*.25)%1)*h;ctx.beginPath();ctx.moveTo(x,yy);ctx.lineTo(x+w,yy);ctx.stroke()}
 for(let j=0;j<5;j++){let u=(Math.sin(j*87.3)*.5+.5),v=(j*.173+t*(.15+j*.009))%1;ctx.fillStyle=j%3===0?'#ffffff':c;ctx.globalAlpha=alpha*(.25+.65*Math.sin(v*Math.PI));ctx.fillRect(x+u*w,y+(1-v)*h,Math.max(1,w*.025),Math.max(2,h*.04))}
 ctx.globalAlpha=alpha;let scan=y+(Math.sin(t*3+i)*.5+.5)*h;let beam=ctx.createLinearGradient(x,scan-6,x,scan+6);beam.addColorStop(0,c+'00');beam.addColorStop(.5,c+'bb');beam.addColorStop(1,c+'00');ctx.fillStyle=beam;ctx.fillRect(x,scan-6,w,12);ctx.restore();
 ctx.save();ctx.strokeStyle=c;ctx.lineWidth=Math.max(1.4,w*.025);ctx.shadowColor=c;ctx.shadowBlur=0;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(d.x,d.y);ctx.lineTo(e.x,e.y);ctx.lineTo(b.x,b.y);ctx.closePath();ctx.stroke();ctx.shadowBlur=0;ctx.strokeStyle='#ffffffaa';ctx.lineWidth=1;ctx.stroke();ctx.restore();}
 ctx.save();
 let p=P(l,g.z,height*.54);
 if(typeof name==='object'&&name.full){
  // Compact labels abbreviate fusion names; retain contractual cost and mandatory challenge conditions.
  const rows=w>=64?name.full:name.compact;
  const base=Math.max(9,Math.min(25,w*.22,Math.max(h,w*.9)/(rows.length*1.14+1)));
  const step=base*1.18,boxH=rows.length*step+8,boxW=w*.97;
  ctx.fillStyle='#101c28ed';ctx.fillRect(p.x-boxW/2,p.y-boxH/2,boxW,boxH);
  ctx.fillStyle=c;ctx.fillRect(p.x-boxW/2,p.y-boxH/2,boxW,2);
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineWidth=1.4;ctx.strokeStyle='#101827';
  for(let j=0;j<rows.length;j++){
   const {text,kind}=rows[j],size=kind==='main'?base:Math.max(9,base*.86),yy=p.y+(j-(rows.length-1)/2)*step;
   ctx.font=`${kind==='main'||kind==='fusion'?700:550} ${size}px system-ui, sans-serif`;
   ctx.fillStyle=kind==='cost'?'#ffaaa4':kind==='route'||kind==='fusion'?c:kind==='main'?'#f1f7fa':'#cedce5';
   ctx.strokeText(text,p.x,yy,boxW*.94);ctx.fillText(text,p.x,yy,boxW*.94);
  }
 }else{
 let size=Math.max(11,Math.min(25,w*.21)),lines=gateLines(name),step=size*1.15;
 if(labelOnly){const width=w*.97;ctx.fillStyle='#141f2bd6';ctx.fillRect(p.x-width/2,p.y-step*lines.length/2-4,width,step*lines.length+8);ctx.fillStyle=c+'bb';ctx.fillRect(p.x-width/2,p.y-step*lines.length/2-4,width,1.5);}
 const rgb=parseInt(c.slice(1),16), soften=shift=>Math.round(255*.64+((rgb>>shift)&255)*.36);
 const ink=`rgb(${soften(16)}, ${soften(8)}, ${soften(0)})`;
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=`700 ${size}px system-ui, sans-serif`;ctx.lineWidth=1.9;ctx.strokeStyle='#101827c9';
 for(let j=0;j<lines.length;j++){
  const yy=p.y+(j-(lines.length-1)/2)*step;
  ctx.fillStyle=j===0?ink:'#dae1ec';
  if(j===1)ctx.font=`550 ${Math.max(10,size*.82)}px system-ui, sans-serif`;
  ctx.strokeText(lines[j],p.x,yy,w*.92);ctx.fillText(lines[j],p.x,yy,w*.92);
 }
 }
 if(bad&&!locked){let progress=Math.min(1,(g.charge?.[i]||0)/(g.target||45));ctx.fillStyle='#111928';ctx.fillRect(x+w*.12,a.y-7,w*.76,4);ctx.fillStyle='#fff2b0';ctx.fillRect(x+w*.12,a.y-7,w*.76*progress,4)}ctx.restore();ctx.restore();
}
function projectileVisual(ctx,P,b,t,color){let a=P(b.lane,b.z,.8),q=P(b.lane,Math.max(.03,b.z-(b.unit===5||b.weapon===8?.13:b.weapon===1?.075:.048)),.8),k=Math.max(.2,a.k);ctx.save();let width=Math.max(2,(b.unit===5?13:b.unit===4?10:5)*k);let gr=ctx.createLinearGradient(q.x,q.y,a.x,a.y===q.y?a.y+.01:a.y);gr.addColorStop(0,color+'00');gr.addColorStop(.65,color);gr.addColorStop(1,'#ffffff');ctx.lineCap='round';ctx.strokeStyle=gr;ctx.lineWidth=width*2;ctx.globalAlpha=.35;ctx.beginPath();ctx.moveTo(q.x,q.y);ctx.lineTo(a.x,a.y);ctx.stroke();ctx.globalAlpha=1;ctx.lineWidth=width;ctx.stroke();ctx.fillStyle='#fff8de';ctx.beginPath();ctx.arc(a.x,a.y,Math.max(1,width*.26),0,Math.PI*2);ctx.fill();if(b.element==='lightning'){ctx.strokeStyle=color;ctx.lineWidth=Math.max(1,k*2);ctx.beginPath();ctx.moveTo(q.x,q.y);ctx.lineTo((a.x+q.x)/2+Math.sin(t*65+b.lane)*8*k,(a.y+q.y)/2);ctx.lineTo(a.x,a.y);ctx.stroke()}else if(b.element==='ice'||b.element==='fire'){for(let j=1;j<=3;j++){let f=j/4;ctx.fillStyle=color;ctx.globalAlpha=1-f;ctx.beginPath();ctx.arc(a.x+(q.x-a.x)*f+Math.sin(t*20+j)*width*.6,a.y+(q.y-a.y)*f,Math.max(1,width*(1-f)*.45),0,Math.PI*2);ctx.fill()}}if(b.weapon===1){ctx.strokeStyle='#ffe4a0';ctx.lineWidth=Math.max(1,2*k);ctx.beginPath();ctx.moveTo(a.x-5*k,a.y+7*k);ctx.lineTo(a.x,a.y);ctx.lineTo(a.x+5*k,a.y+7*k);ctx.stroke()}if(b.weapon===2||b.weapon===6){ctx.strokeStyle=color;ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(a.x,a.y,Math.max(2,7*k),Math.max(2,4*k),t*4,0,Math.PI*2);ctx.stroke()}if(b.weapon===8||b.unit===5){ctx.strokeStyle='#d9fff6';ctx.globalAlpha=.8;ctx.lineWidth=Math.max(1,3*k);ctx.beginPath();ctx.moveTo(q.x,q.y);ctx.lineTo(a.x,a.y);ctx.stroke()}ctx.restore()}

// Bounded screen-space burst, independent of gameplay and frame rate.
const portalFlashes=[];
function portalFlash(lane,z,t,color,purify){if(portalFlashes.length>=24)portalFlashes.shift();portalFlashes.push({lane,z,t,color,purify})}
function drawPortalFlashes(ctx,P,t){for(let i=portalFlashes.length-1;i>=0;i--){let e=portalFlashes[i],f=(t-e.t)/.65;if(f>=1){portalFlashes.splice(i,1);continue}if(f<0)continue;let p=P(e.lane,e.z,1),r=Math.max(8,72*p.k)*(0.3+f*1.6);ctx.save();ctx.globalAlpha=(1-f)*.85;ctx.strokeStyle=e.color;ctx.lineWidth=Math.max(1,4*(1-f));for(let j=0;j<2;j++){ctx.beginPath();ctx.ellipse(p.x,p.y,r*(1+j*.22),r*.64*(1+j*.22),0,0,Math.PI*2);ctx.stroke()}for(let j=0;j<12;j++){let a=j*Math.PI/6+f*.5,x=p.x+Math.cos(a)*r,y=p.y+Math.sin(a)*r*.75;ctx.fillStyle=j%3===0?'#ffffff':e.color;ctx.fillRect(x,y,Math.max(1,4*(1-f)),Math.max(1,8*(1-f)))}ctx.restore()}}
