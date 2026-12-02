// Decorative, deterministic weather. No combat state mutations or random-number consumption.
export const weatherProfiles = Object.freeze([
  {name:'酸雨', color:'#b4d5ce', mode:'rain', speed:8.2, drift:.7, length:.48, opacity:.29},
  {name:'雷暴', color:'#b9bafa', mode:'rain', speed:11, drift:1.4, length:.68, opacity:.32},
  {name:'热浪', color:'#f3ab72', mode:'embers', speed:1.45, drift:.6, length:.08, opacity:.48},
  {name:'孢子风暴', color:'#b5e4a3', mode:'spores', speed:.62, drift:.38, length:.055, opacity:.43}
].map(Object.freeze))
export const weatherCapacity = 96
const fract = n => n-Math.floor(n)
const seed = n => fract(Math.sin(n*127.1+31.7)*43758.5453)
export function weatherBudget(quality, active=false, locked=false) {
  if (locked) return 0
  const base = quality==='low'?16:quality==='high'?72:40
  return Math.min(weatherCapacity, base + (active ? (quality==='low'?8:24) : 0))
}
// Particles remain outside the playable lane edges. Purely visual; no gameplay RNG.
export function sampleWeather(index, time, distance, count, positions, segments) {
  const p=weatherProfiles[index]??weatherProfiles[0]
  const rain=p.mode==='rain'
  count=Math.max(0,Math.min(weatherCapacity,Math.floor(count),Math.floor(positions.length/3),Math.floor(segments.length/6)))
  for(let i=0;i<count;i++) {
    const side=i%2?1:-1
    const x=side*(3.9+(globalThis.__rampageFourLanes?1.075:0)+seed(i*9+1)*5.1+Math.sin(time*p.drift+i)*.30)
    const phase=fract(seed(i*9+2)+time*p.speed/7)
    const y=.25+(rain?1-phase:phase)*7
    const z=-4-fract(seed(i*9+3)-distance/64)*64
    const k=i*3,j=i*6
    positions[k]=x;positions[k+1]=y;positions[k+2]=z
    segments[j]=x;segments[j+1]=y;segments[j+2]=z
    segments[j+3]=x+side*p.drift*.10;segments[j+4]=y+p.length;segments[j+5]=z-.10
  }
  return count
}
