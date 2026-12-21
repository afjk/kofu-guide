import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
const src=n=>readFileSync(new URL('../dist/'+n,import.meta.url))
const env={window:{}}
vm.createContext(env)
for(const name of ['landscape','buildings','solids'])vm.runInContext(src(name+'.js').toString(),env)
env.landscape=env.window.landscape
const before=JSON.stringify(env.landscape)
for(const k of [1,2]){
 const bin=src('surface'+k+'.bin')
 const grid=new Float32Array(bin.buffer,bin.byteOffset,bin.byteLength/4)
 const ground=({x,north})=>({y:grid[Math.round(north*k)*(680*k+1)+Math.round(x*k)]})
 for(const software of [false,true]){
   const buildings=env.makeKofuBuildings(ground,software)
   const keep=buildings.at(-1)
   assert.equal(keep.type,'keep')
   assert.equal(buildings.length,env.landscape.buildings.length+1)
   assert.equal(buildings.filter(o=>o.type==='keep').length,1)
   assert(keep.mesh.length<5000)
   const facades=buildings.filter(o=>o.modern)
   assert(facades.length>0&&facades.every((o,i)=>buildings[i]===o&&o.north<170&&['こうふ亀屋座','町家'].includes(o.name)))
   for(const o of buildings){
     assert(o.mesh.length&&Number.isFinite(o.h),o.name)
     for(const [a,b,c,hex] of o.mesh){
       assert.match(hex,/^[\da-f]{6}$/)
       for(const [x,y,z] of [a,b,c])assert(x>=0&&x<=680&&y>=250&&y<360&&z<=0&&z>=-640,o.name)
     }
   }
   const count=rows=>rows.reduce((sum,o)=>sum+o.mesh.length,0)
   const total=count(buildings),tower=count([keep]),partial=count(facades)
   console.log('grid',1/k,software?'Canvas':'WebGL','buildings',buildings.length,'triangles',total,'keep',tower,'overlay',partial)
   if(software)continue
   // Test the packed drawing ranges and ensure that rotating and changing
   // visibility do not cause repeated uploads of building geometry.
   let uploads=0
   const calls=[]
   const gl=new Proxy({
    STATIC_DRAW:1,STREAM_DRAW:2,
    getShaderParameter:()=>true,getProgramParameter:()=>true,
    bufferData(target,data,mode){
     if(mode===1){uploads++;assert.equal(data.byteLength,total*3*16)}
    },
    drawArrays(primitive,start,n){calls.push(n/3)}
   },{get(obj,key){return obj[key]??(()=>({}))}})
   const draw=env.solidRenderer(gl)
   for(const [onlyTown,enabled] of [[false,true],[false,false],[true,false],[true,true],[false,true]])
    draw([],{yaw:calls.length,tilt:.78,x:316,z:-313,h:274},390,420,3,{},3,onlyTown,buildings,enabled)
   assert.deepEqual(calls,[total,total-tower,partial,partial,total])
   assert.equal(uploads,1)
 }
}
assert.equal(JSON.stringify(env.landscape),before)
