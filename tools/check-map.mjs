import assert from 'node:assert/strict'
import fs from 'node:fs'
globalThis.window=globalThis
for(const name of ['points','dialogue','conversation','landscape','geo','arrival','trail-paths','trails'])await import('../dist/'+name+'.js')
const data=f=>fs.readFileSync(new URL('../dist/'+f,import.meta.url))
const seen=new Set()
for(const layer of ['surface','scan'])for(const k of [1,2]){
 const raw=data(layer+k+'.bin'),grid=new Float32Array(raw.buffer,raw.byteOffset,raw.length/4)
 assert.equal(grid.length,(680*k+1)*(640*k+1));assert(grid.every(v=>v>250&&v<400))
 if(layer==='surface')for(const [i,p] of points.entries()){
  const [x,y]=p.xy
  assert.deepEqual(GyoenGeo.toLocal(...GyoenGeo.toGPS(x,y)).map(a=>+a.toFixed(2)),p.xy)
  assert(!GyoenGeo.isOffSite(p.lon,p.lat,1),p.name)
  assert(data('photos/'+(i+1)+'.jpg').length>1000&&p.photoCredit.source.startsWith('https:'))
  p.elevation=Math.round(grid[Math.round(y*k)*(680*k+1)+Math.round(x*k)])
 }
}
let a=makeConversation({guide}).plan('天守台と花小路の高低差は？').reply
assert(a.section&&a.pair.join(',')==='5,14');console.log(a.text)
for(const r of gyoenTrails.courses){
 assert(r.metres>500&&r.metres<1600)
 for(const p of r.path)assert(!GyoenGeo.isOffSite(...GyoenGeo.toGPS(p.x,p.north),1),r.id+JSON.stringify(p))
 for(const l of r.legs)for(let j=0;j<=100;j++)assert(Number.isFinite(l.sample(j/100).x))
 const detector=makeArrival(points.map(p=>p.xy),r.areas)
 for(const i of r.order){
  const fix={...r.areas[i+1],time:0,accuracy:3}
  assert.equal(detector.update(fix,0).state,'dwell',r.id+points[i].name)
  let result=detector.update(fix,5000)
  assert.equal(result.state,'arrive');assert.equal(result.index,i);seen.add(i)
 }
 console.log(r.name,r.order.length,Math.round(r.metres))
}
assert.equal(seen.size,18)
