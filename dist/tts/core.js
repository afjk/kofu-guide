// Both acoustic and reading models are served locally, checked against the package catalog.
import { fetchModel } from './lib-0.4.0/js/fetch.js'
import { load as loadReader, runtime as readerRuntime } from './lib-0.4.0/js/yomi.js'
import { load as loadSpeaker, runtime as speechRuntime } from './lib-0.4.0/js/tts.js'
import { finished, sentences } from './lib-0.4.0/js/frontend.js'

const styles = {
  standard: [0, 1],
  soft: [-0.075, 0.92],
  clear: [0.026, 1.10]
};
// Apply longest names first so shorter place names cannot consume compound words.
const terms = {
  "外松陰門":"ソトマツカゲモン",
  "山の井曲輪":"ヤマノイクルワ",
  "毘沙門堂":"ビシャモンドウ",
  "桟敷席":"サジキセキ",
  "胴木":"ドウギ",
  "お社":"オヤシロ",
  "穴蔵":"アナグラ",
  "勘定所":"カンジョウショ",
  "一蓮寺": "イチレンジ",
  "屋形曲輪": "ヤカタクルワ",
  "楽屋曲輪": "ガクヤクルワ",
  "月見櫓": "ツキミヤグラ",
  "薬医門": "ヤクイモン",
  "鏡石": "カガミイシ",
  "兄弟石": "キョウダイイシ",
  "巽櫓": "タツミヤグラ",
  "時の鐘": "トキノカネ",
  "寄席": "ヨセ",
  "花崗岩": "カコウガン",
  "梁": "ハリ",
  "絵図": "エズ",
  "白壁": "シラカベ",
  "天守閣": "テンシュカク",
  "甲府市歴史公園":"コウフシレキシコウエン",
  "町家": "マチヤ",
  "銅張り": "ドウバリ",
  "大火":"タイカ",
  "明治天皇":"メイジテンノウ",
  "土塀":"ドベイ",
  "礎石":"ソセキ",
  "小江戸甲府花小路": "コエドコウフハナコウジ",
  "こうふ亀屋座": "コウフカメヤザ",
  "切り込み接ぎ": "キリコミハギ",
  "打ち込み接ぎ": "ウチコミハギ",
  "数寄屋櫓跡": "スキヤ ヤグラアト",
  "稲荷曲輪門": "イナリクルワモン",
  "鍛冶曲輪門": "カジ クルワモン",
  "甲州夢小路": "コウシュウユメコウジ",
  "甲府城下町": "コウフジョウカマチ",
  "山手渡櫓門": "ヤマノテワタリヤグラモン",
  "舞鶴城公園": "マイヅルジョウコウエン",
  "数寄屋曲輪": "スキヤクルワ",
  "内松陰門": "ウチマツカゲモン",
  "中の門跡": "ナカノモンアト",
  "煙硝蔵跡": "エンショウグラアト",
  "鍛冶曲輪": "カジクルワ",
  "山手御門": "ヤマノテゴモン",
  "甲府城跡": "コウフジョウアト",
  "一条小山": "イチジョウコヤマ",
  "天守曲輪": "テンシュクルワ",
  "稲荷曲輪": "イナリクルワ",
  "庄城稲荷": "ショウジョウイナリ",
  "数寄屋櫓": "スキヤヤグラ",
  "本丸御殿": "ホンマルゴテン",
  "野面積み": "ノヅラヅミ",
  "豊臣秀吉": "トヨトミヒデヨシ",
  "徳川家康": "トクガワイエヤス",
  "柳沢吉保": "ヤナギサワヨシヤス",
  "武田信玄": "タケダシンゲン",
  "二の丸": "ニノマル",
  "天守台": "テンシュダイ",
  "謝恩碑": "シャオンヒ",
  "稲荷櫓": "イナリヤグラ",
  "遊亀橋": "ユウキバシ",
  "山手門": "ヤマノテモン",
  "甲府城": "コウフジョウ",
  "甲府駅": "コウフエキ",
  "中の門": "ナカノモン",
  "武具蔵": "ブグクラ",
  "煙硝蔵": "エンショウグラ",
  "野面石": "ノヅライシ",
  "線刻画": "センコクガ",
  "城下町": "ジョウカマチ",
  "恩賜林": "オンシリン",
  "御料林": "ゴリョウリン",
  "武田氏": "タケダシ",
  "加藤氏": "カトウシ",
  "浅野氏": "アサノシ",
  "甲斐国": "カイノクニ",
  "富士山": "フジサン",
  "小江戸": "コエド",
  "花小路": "ハナコウジ",
  "夢小路": "ユメコウジ",
  "亀屋座": "カメヤザ",
  "鉄門": "クロガネモン",
  "本丸": "ホンマル",
  "甲府": "コウフ",
  "銅門": "アカガネモン",
  "艮櫓": "ウシトラヤグラ",
  "矢穴": "ヤアナ",
  "石垣": "イシガキ",
  "城跡": "シロアト",
  "曲輪": "クルワ",
  "櫓門": "ヤグラモン",
  "御門": "ゴモン",
  "甲斐": "カイ",
  "紅葉": "コウヨウ",
  "灯籠": "トウロウ",
  "水面": "ミナモ",
  "天守": "テンシュ",
  "築城": "チクジョウ",
  "堀端": "ホリバタ",
  "内堀": "ウチボリ",
  "石段": "イシダン",
  "櫓": "ヤグラ"
};
function reading(text) {
  let result = text.normalize('NFKC');
  for (const [word, kana] of Object.entries(terms)) result = result.replaceAll(word,kana);
  return result;
}
const files = [
  ['chibi-yomi:int4','chibi-yomi-int4.bin'],
  ['chibi-yomi:words','words.txt'],
  ['chibi-tts:int4','chibi-tts-int4.bin']
]
async function asset([name,file]) {
  const url = new URL(file,import.meta.url)
  try { return await fetchModel(name,{url}) }
  catch (error) {
    // Private browsing and quota restrictions can make Cache Storage unavailable.
    if (!(error instanceof DOMException || error instanceof TypeError)) throw error
    return fetchModel(name,{url,cache:false})
  }
}
export async function initialize() {
  const [yomi,words,tts] = await Promise.all([...files.map(asset), readerRuntime(), speechRuntime()])
  const reader = await loadReader(yomi,{words:new TextDecoder().decode(words)})
  const speaker = await loadSpeaker(tts,{reader})
  const empty = new Float32Array()
  speaker.synthesize = ({ids,stress},{voice,tone})=>{
    const index=speaker.voices.indexOf(voice)
    if(index<0||!Object.hasOwn(styles,tone)) throw Error('Unknown voice')
    const [shift,range]=styles[tone]
    return speaker.synthesizer.synthesize(Uint32Array.from(ids),Uint32Array.from(stress),
      index,voice==='yamato'?0.945:1,shift,range,0,empty,empty)
  }
  if(speaker.sampleRate!==24000) throw Error('Invalid sample rate')
  return speaker
}

export function splitText(text) {
  return sentences(finished(text)).map(reading)
}

// Same RBJ shelves and presence-band EQ as the earlier offline version, at 24 kHz.
function filter(pcm,kind,hz,db,q=1){
  const a=10**(db/40),w=2*Math.PI*hz/24000,c=Math.cos(w),s=Math.sin(w)
  const t=Math.sqrt(2*a)*s,p=a+1,m=a-1,alpha=s/(2*q)
  const [b0,b1,b2,a0,a1,a2]=kind==='low' ?
    [a*(p-m*c+t),2*a*(m-p*c),a*(p-m*c-t),p+m*c+t,-2*(m+p*c),p+m*c-t] :
    kind==='high' ? [a*(p+m*c+t),-2*a*(m+p*c),a*(p+m*c-t),p-m*c+t,2*(m-p*c),p-m*c-t] :
    [1+alpha*a,-2*c,1-alpha*a,1+alpha/a,-2*c,1-alpha/a]
  let z1=0,z2=0
  for(let i=0;i<pcm.length;i++){
    const x=pcm[i],y=(b0*x+z1)/a0
    z1=b1*x-a1*y+z2
    z2=b2*x-a2*y
    pcm[i]=y
  }
}
const eq = {
  soft:[['low',530,2.8],['peak',2600,-2,0.9],['high',3800,-3]],
  clear:[['low',520,-2.75],['peak',2600,3,0.9],['high',3900,1.3]]
}
export function render(speaker,sentence,voice,tone,first){
  const {audio}=speaker.speak(sentence,{voice,tone})
  const start=audio.findIndex(v=>Math.abs(v)>0.002)
  if(start===-1)throw Error('Empty speech')
  // Trim only before the first sentence; keep the original pauses within the reply.
  const pcm=first&&start>1440 ? audio.slice(start-1440) : audio
  for(const settings of eq[tone]||[])filter(pcm,...settings)
  let sum=0,peak=0
  for(let i=0;i<pcm.length;i++){
    const v=pcm[i]
    sum+=v*v
    peak=Math.max(peak,Math.abs(v))
  }
  if(!Number.isFinite(sum)||!peak)throw Error('Invalid speech')
  const gain=Math.min(0.108/Math.sqrt(sum/pcm.length),0.91/peak)
  for(let i=0;i<pcm.length;i++)pcm[i]*=gain
  return pcm
}
