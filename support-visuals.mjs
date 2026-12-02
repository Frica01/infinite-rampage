// Presentation-only roster. Battle batches remain the authoritative army.
export function createSupportVisuals(capacity = 23) {
  let records = new WeakMap(), previous = [], leaving = [], serial=0
  const fallback = Array.from({length:8}, (_,type)=>({type,count:0,until:Infinity}))
  function entry(batch,index) {
    let list=records.get(batch)
    if(!list) {list=[];list.side=serial++%2?1:-1;records.set(batch,list)}
    return list[index] ??= {batch,index,type:batch.type,side:index%2?-list.side:list.side}
  }
  function update(state,time) {
    const batches=state.support??[], incoming=state.supportIncoming??[]
    const active=[], pending=[]
    // Keep one representative per active type before filling remaining slots.
    const byType=Array.from({length:8},()=>[])
    for(const b of batches) if(b.count>0&&b.until>time+1e-9)byType[b.type].push(b)
    for(let type=0;type<8;type++) {
      const count=Math.max(0,(state.army[type]||0)-(type===0?1:0)-byType[type].reduce((n,b)=>n+b.count,0))
      fallback[type].count=count
      if(count)byType[type].push(fallback[type])
    }
    for(let type=1;type<8;type++)if(byType[type].length&&active.length<capacity)active.push(entry(byType[type][0],0))
    for(let type=7;type>=0&&active.length<capacity;type--)for(const b of byType[type]) {
      for(let i=type!==0&&b===byType[type][0]?1:0;i<b.count&&active.length<capacity;i++)active.push(entry(b,i))
      if(active.length>=capacity)break
    }
    const selected=new Set(active)
    // Expiration only: casualties, penalties and promotions must not look like voluntary retreats.
    for(const e of previous)if(!selected.has(e)&&e.batch.until<=time+1e-9&&e.index<e.batch.count&&time-e.batch.until<.8) {
      leaving.push({...e,id:e,at:e.batch.until})
    }
    leaving=leaving.filter(e=>time-e.at<.8&&!selected.has(e.id))
    const room=capacity-active.length
    for(const b of incoming) {
      if(pending.length>=Math.min(room,4))break
      if(b.at-time>.55||b.at<=time)continue
      for(let i=0;i<b.count&&pending.length<Math.min(room,4);i++)pending.push(entry(b,i))
    }
    const exits=leaving.slice(0,Math.max(0,Math.min(4,room-pending.length)))
    previous=active
    return {active,pending,exits}
  }
  return {update,reset(){records=new WeakMap();previous=[];leaving=[];serial=0}}
}
export function supportTravel(phase, progress, side) {
  const p=Math.max(0,Math.min(1,progress)), eased=p*p*(3-2*p)
  const amount=phase==='arriving'?1-eased:eased
  return {x:side*amount*(phase==='arriving'?1.45:3.6),z:-amount*(phase==='arriving'?.04:.07)}
}
