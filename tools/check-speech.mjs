import fs from 'node:fs'
import assert from 'node:assert/strict'
globalThis.window=globalThis.self=globalThis
globalThis.fetch=async req=>{
 const url=new URL(req.url||req,new URL('../dist/tts/worker.js',import.meta.url))
 assert.equal(url.protocol,'file:')
 const b=fs.readFileSync(url)
 return new Response(b,{headers:{'Content-Length':String(b.length),'Content-Type':url.pathname.endsWith('wasm')?'application/wasm':'application/octet-stream'}})
}
await import('../dist/points.js')
await import('../dist/dialogue.js')
await import('../dist/trail-paths.js')
await import('../dist/trails.js')
await import('../dist/conversation.js')
const {initialize,render,splitText}=await import('../dist/tts/core.js')
const s=await initialize()
let resolve,ready=new Promise(r=>resolve=r)
self.postMessage=m=>{assert.notEqual(m.type,'error',m.error);resolve(m)}
await import('../dist/asr/worker.js')
await ready
await self.onmessage({data:{type:'names',names:guide.pronunciations}})
let ok=0
const questions=[...points.map((p,i)=>[p.name+"。",i]),['三番を教えて。',2],['鉄門について教えて。',3],['花小路を見たい。',14],['天守台はどこ？',5]]
questions.push(['散策ルートを見せて。','loop'],['短いコースは？','short'],['お城と花小路のルートは？','south'],['花小路から歩きたい。','reverse'],['散策ルートを消して。','clear'])
for(let [text,i] of questions){
 const tts=render(s,splitText(text)[0],process.argv[2]||'mio','soft',true)
 const pcm=new Int16Array(6400+Math.floor(tts.length*2/3))
 for(let j=0;j<pcm.length-6400;j++)pcm[j+2400]=Math.round(tts[Math.floor(j*1.5)]*32767)
 const pending=new Promise(r=>resolve=r)
 await self.onmessage({data:{type:'recognize',pcm,id:1}})
 const r=await pending
 const a=makeConversation({guide}).plan(r.text,r.kana).reply
 const match=typeof i==='string'?a?.trail===i:a?.index===i
 console.log(text,r.text,r.kana,match?'OK':'Unresolved')
 if(match)ok++
}
console.log('Synthetic audio round-trip:',ok,'of',questions.length,'matched')
