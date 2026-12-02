const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const calls=[],ctx=new Proxy({}, {get(o,k){return o[k]??((...args)=>calls.push({k,args,alpha:o.globalAlpha,style:o.fillStyle}))}});
const c=vm.createContext({Math,ctx});vm.runInContext(fs.readFileSync('visuals.js','utf8'),c);
const run=x=>vm.runInContext(x,c);
run('var P=(l,z,y)=>({x:160+l*60,y:250-y*30,k:1,visible:true}),g={z:.18,ids:[9,0,1]}');
for(let i=0;i<3;i++){calls.length=0;assert(run('drawGateVeil(ctx,P,g,'+i+',3,"#39dc9c",1,0)'));assert.equal(calls.filter(x=>x.k==='fill').length,2);assert.equal(calls.filter(x=>x.k==='stroke').length,4);assert(calls.some(x=>x.k==='fill'&&x.alpha>=.19&&x.alpha<=.28))}
calls.length=0;assert.equal(run('drawGateVeil(ctx,P,{...g,used:true},0,3,"#39dc9c",1,0)'),false);assert.equal(calls.length,0);
calls.length=0;assert.equal(run('drawGateVeil(ctx,P,g,0,3,"#39dc9c",0,0)'),true);assert(calls.some(x=>x.k==='fill'&&x.alpha>=.19));
assert.equal(run('drawGateVeil(ctx,()=>({x:NaN,y:0,visible:false}),g,0,3,"#39dc9c",1,0)'),false);
calls.length=0;run('gateVisual(ctx,P,g,1,3,"#39dc9c","攻击 +35%",false,false,"veil",1,0)');assert(calls.some(x=>x.k==='fill'));assert(calls.some(x=>x.k==='fillText'));
console.log('PASS: all three projected energy surfaces, independent foreground fill and outline, labels, visibility and expiration (CPU mock)');
