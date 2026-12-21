// All assets are served by this Site. Audio is only passed to a local WebAssembly module.
const expected = {
  "chibi-asr-int4.bin": "1d64ede8a7e205bdfc69b4dc04fdbd890b17923ac7dbd490b4057d20a16abb05",
  "chibi_asr_bg.wasm": "11d920514e2bc84df4b68d75b9c8b68fb986f543e529423c829b21b56325017f"
}
async function bytes(file) {
  const path = file.endsWith('.wasm') ? file+'?v=0.4.0' : file
  const response = await fetch(new URL(path, import.meta.url), {credentials:'same-origin'})
  if (!response.ok) throw Error('asset '+response.status)
  const buffer = await response.arrayBuffer()
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256',buffer))
  if (Array.from(hash,b=>b.toString(16).padStart(2,'0')).join('')!==expected[file]) throw Error('asset integrity')
  return new Uint8Array(buffer)
}

async function initialize() {
  const [lib,wasm,model] = await Promise.all([
    import('./chibi_asr.js?v=0.4.0'), bytes('chibi_asr_bg.wasm'), bytes('chibi-asr-int4.bin')
  ])
  await lib.default({module_or_path:wasm})
  const ptr=lib.reserve(model.length)
  new Uint8Array(lib.wasm_memory().buffer,ptr,model.length).set(model)
  return lib.Recognizer.from_reserved()
}

// Compare a short, isolated place name with the closed vocabulary. Longer
// questions stay intact. Reject ties and large edits instead of guessing.
let names=[]
function distance(a,b){
  let row=Array.from({length:b.length+1},(_,i)=>i)
  for(let i=1;i<=a.length;i++){
    const next=[i]
    for(let j=1;j<=b.length;j++)next[j]=Math.min(next[j-1]+1,row[j]+1,row[j-1]+Number(a[i-1]!==b[j-1]))
    row=next
  }
  return row[b.length]
}
const suffix=t=>({ニツイテオシエテ:'について教えて',ヲオシエテ:'を教えて',ヲミタイ:'を見たい',ハドコ:'はどこ',ワドコ:'はどこ',ニイキタイ:'に行きたい',オネガイシマス:'お願いします'}[t]||'')
function nearName(kana){
 const spoken=kana.replace(/[！？。?！、 ]/g,'')
 const tail=spoken.match(/(ニツイテオシエテ|ヲオシエテ|ヲミタイ|ハドコ|ワドコ|ニイキタイ|オネガイシマス)$/)?.[0]||''
 const stem=spoken.slice(0,spoken.length-tail.length)
 if(names.length<2||stem.length<3||stem.length>20)return
 // In an isolated question, chibi-asr can merge ア+ア to ー and
 // devoice the consonant between the vowels. Only match a complete name.
 const local=[
   [/^ナカノモ[ンオ]ア?ト$/,'中の門跡'],[/^エン[シソ]ョ?ウグラ[アー]ト$/,'煙硝蔵跡'],
   [/^ハナコ[ウー][ジシス]$/,'小江戸甲府花小路'],[/^カメヤザ$/,'こうふ亀屋座'],
   [/^ユメコ[ウー]ジ$/,'甲州夢小路'],[/^デン[シス]ダイ$/,'天守台'],
   [/^(コ|ホ)[ウー]フカメヤ[サザ]ン?$/,'こうふ亀屋座'],
   [/^コ[ンウー]シュ[ウー][ユヨ]メコ[ウー][ジゼ]$/,'甲州夢小路'],
   [/^(シャ|サ)オ(ン)?ヒ$/,'謝恩碑']
 ]
 const candidate=local.find(([re])=>re.test(stem))
 if(candidate&&names.some(([n])=>n===candidate[1]))return candidate[1]+suffix(tail)
 if(stem.length<4)return
 // おお and おう often yield the same vowel. Allow a third error for long names
 // only when the runner-up is far enough away.
 const sounds=s=>s.replace(/オ[オウ]/g,'オー').replace(/エイ/g,'エー').replace(/ラアト/g,'ラート')
 const heard=sounds(stem)
 const matches=names.map(([name,reading])=>({name,dist:distance(heard,sounds(reading)),limit:Math.min(3,Math.floor(reading.length*.28))})).sort((a,b)=>a.dist-b.dist)
 const m=matches[0]
 if(m.dist>m.limit||matches[1].dist<=m.dist+(m.dist>=3?1:0))return
 return m.name+suffix(tail)
}
// Correct only close homophones in this guide. The original kana is also returned.
function guideTerms(text,kana) {
  if(!names.some(([name])=>text.includes(name))){
   const corrected=nearName(kana)
   if(corrected)return corrected
  }
  const terms=[
    [/コ[ウー]フジョ[ウー]/,/交付状|甲府上|甲府場|こうふじょう/gu,'甲府城'],
    [/ハナコ[ウー]ジ/,/花工事|花麹|花小道|花こうじ|はなこうじ/gu,'花小路'],
    [/ユメコ[ウー]ジ/,/夢工事|夢小道|夢こうじ|ゆめこうじ/gu,'夢小路'],
    [/カメヤザ/,/亀谷座|亀や座|かめやざ/gu,'亀屋座'],
    [/テンシュダイ/,/店主台|天主台|てんしゅだい/gu,'天守台'],
    [/クロガネモン/,/黒金門|黒鉄門|くろがねもん/gu,'鉄門'],
    [/イナリヤグラ/,/稲荷やぐら|いなりやぐら/gu,'稲荷櫓'],
    [/ユ[ウー]キバシ/,/有機橋|結城橋|勇気橋|ゆうきばし/gu,'遊亀橋']
  ]
  for(const [sound,spelling,name] of terms) if(sound.test(kana)) text=text.replace(spelling,name)
  return text.trim()
}

const ready=initialize()
ready.then(()=>self.postMessage({type:'ready'}),e=>self.postMessage({type:'error',error:String(e.message||e)}))
self.onmessage=async ({data})=>{
  if(data?.type==='names'){names=data.names;return}
  if(data?.type!=='recognize')return
  const {pcm,id}=data
  try{
    if(!(pcm instanceof Int16Array)||!pcm.length||pcm.length>16000*30)throw Error('invalid PCM')
    const rec=await ready
    // Avoid chopping off a final mora when the input is just a place name.
    let samples=pcm
    if(pcm.length<42000){
      samples=new Int16Array(pcm.length+11200)
      samples.set(pcm,2400)
    }
    const r=JSON.parse(rec.recognize(samples))
    const kana=r.kana||''
    const text=guideTerms(r.sel||r.ctc||'',kana)
    self.postMessage({type:'result',id,text,kana})
  }catch(e){
    self.postMessage({type:'error',id,error:String(e.message||e)})
  }
}
