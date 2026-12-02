const fs=require('fs'),assert=require('assert'),{decode,names}=require('../glb-loader.js');for(let name of names){let b=fs.readFileSync('assets/glb/'+name+'.glb');let a=decode(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));assert(a.length>0&&a.length%18===0);assert(a.every(Number.isFinite));console.log('PASS',name,a.length/18,'triangles');}assert.throws(()=>decode(new ArrayBuffer(10)));console.log('PASS malformed header rejected');

// Check real packaged skeletal clips used by the new locomotion state.
for(const name of ['Matt','Sam','Lis','Shaun']){
 const b=fs.readFileSync(`assets/art/Characters_${name}_SingleWeapon.glb`);
 const j=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString('utf8'));
 const clips=new Set(j.animations.map(a=>a.name));
 for(const clip of ['Run_Gun','Walk_Gun','Idle_Gun'])assert(clips.has(clip),name+': '+clip);
 console.log('PASS packaged armed run/walk/idle clips',name);
}
