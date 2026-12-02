// Conservative vertex clustering for already-baked distant meshes. Retain the
// original attributes and index into existing vertices; do not modify near GLBs.
export function simplifyFarIndices(position,index,uv,normal,grid=36){
  if(!position||!index||index.count<900||index.count%3!==0)return null;
  const n=position.count, min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
  const xyz=i=>[position.getX(i),position.getY(i),position.getZ(i)];
  for(let i=0;i<n;i++){const p=xyz(i);for(let k=0;k<3;k++){min[k]=Math.min(min[k],p[k]);max[k]=Math.max(max[k],p[k])}}
  const span=Math.max(...max.map((v,k)=>v-min[k]));if(!Number.isFinite(span)||span<=0)return null;
  const factor=grid/span, reps=new Map(),mapping=new Uint32Array(n);
  for(let i=0;i<n;i++){
    const p=xyz(i);let key=p.map((v,k)=>Math.floor((v-min[k])*factor)).join(',');
    // Keep texture seams and distinct normal directions apart.
    if(uv)key+=`|${Math.floor(uv.getX(i)*64)},${Math.floor(uv.getY(i)*64)}`;
    if(normal)key+=`|${Math.round(normal.getX(i)*4)},${Math.round(normal.getY(i)*4)},${Math.round(normal.getZ(i)*4)}`;
    if(!reps.has(key))reps.set(key,i);mapping[i]=reps.get(key);
  }
  const out=[],seen=new Set();
  for(let i=0;i<index.count;i+=3){
    const a=mapping[index.getX(i)],b=mapping[index.getX(i+1)],c=mapping[index.getX(i+2)];
    if(a===b||b===c||c===a)continue;
    // Canonical cyclic rotation preserves opposite winding if present.
    const k=a<b&&a<c?`${a},${b},${c}`:b<c?`${b},${c},${a}`:`${c},${a},${b}`;
    if(seen.has(k))continue;seen.add(k);out.push(a,b,c);
  }
  // Small or poorly reducible meshes are left untouched. Avoid extreme collapse.
  if(out.length<Math.max(300,index.count*.35)||out.length>index.count*.85)return null;
  return out;
}
