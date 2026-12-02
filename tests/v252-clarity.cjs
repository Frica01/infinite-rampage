const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const game=fs.readFileSync('game.js','utf8'),renderer=fs.readFileSync('battle-renderer.mjs','utf8'),css=fs.readFileSync('arcade-ui.css','utf8');
const rects=[],texts=[],ctx={globalAlpha:1,save(){},restore(){},fillText(...args){texts.push({args,alpha:this.globalAlpha})}};
const c=vm.createContext({phase:'play',s:{t:1},W:390,H:844,Math,ctx,rect(...args){rects.push({args,alpha:ctx.globalAlpha})}});
vm.runInContext(game.slice(game.indexOf('function bossBanner'),game.indexOf('function formation(a)')),c);
vm.runInContext('bossBanner(s,"100 连杀","火力全开");s.t+=.5;drawBanner()',c);
assert.equal(rects[0].args[4],'#14233430');assert.equal(rects[1].alpha,.38);assert.equal(texts[0].alpha,1);
vm.runInContext('bossBanner(s,"首领","首领降临 · 战场封锁");s.t+=.5;drawBanner()',c);
assert.equal(rects[3].args[4],'#1423349c');assert.equal(texts[2].alpha,1);
assert(css.includes('background:#14273740')&&css.includes('box-shadow:none;text-shadow'));
const fn=game.slice(game.indexOf('function renderScaleBudget'),game.indexOf('function resize()'));
vm.runInContext(fn,c);
for(const [w,h] of [[390,844],[1280,720],[1920,1080],[3840,2160]])for(const [scale,pixels] of [[.75,2073600],[1.5,3110400],[2,4147200]]){
 const d=vm.runInContext('renderScaleBudget('+[w,h,scale,pixels].join(',')+')',c);
 assert(d<=scale&&d>0&&w*h*d*d<=pixels+.0001);
}
assert.equal(vm.runInContext('renderScaleBudget(390,844,2,4147200)',c),2);
assert(renderer.includes("selectedQuality==='high'?.90:selectedQuality==='medium'?.85:.62"));
assert(!renderer.includes('Math.min(scale, .9)'));
assert(game.includes('high:{scale:2,pixels:4147200,bloom:false}'));
console.log('PASS: readable transparent banners, critical warning contrast, three pixel budgets, resolution floors and no undersampled composer');
