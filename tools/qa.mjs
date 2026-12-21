import assert from 'node:assert/strict'
globalThis.window=globalThis
for(const s of ['points','dialogue','conversation','qwen/phrases','trail-paths','trails'])await import('../dist/'+s+'.js')
console.log('questions',guide.documents.length,'phrases',Object.keys(gyoenPhrases).length)
let talk=makeConversation({guide})
const query=t=>{
 const a=talk.plan(t).reply
 assert(a?.text&&!/新宿|御苑|undefined|NaN/.test(a.text),t)
 return a
}
for(let [i,p] of points.entries()){
 for(const t of [p.name,p.kana,p.name+'を見たい',p.name+'はどこ？',(i+1)+'番の見どころは？',(i+1)+'番を教えて',guide.pronunciations[i][1]]){
  const r=query(t)
  assert.equal(r.index,i,t+' '+r.text)
 }
 let r=talk.select(i)
 for(let [k,t] of p.qs.entries()){
  const a=query(t)
  assert.equal(a.index,i)
  assert.equal(a.text,p[guide.keys[k+1]],t+' '+a.text)
 }
 for(let k of guide.keys){
  assert.equal(gyoenPhrases[(i+1)+'.'+k].split('|').length,3)
 }
}
for(const f of faq){const r=query(f.title); if(r.text!==f.text) console.log(f.title,r.text)}
for(const s of ['甲府城は誰が築いたの？','花小路ってどんなところ？','花小路はどこ？','亀屋座は何人入れる？','天守はあったの？','甲府城は武田信玄が築いた？','天守台と花小路の高低差は？','散策ルートを見せて','お城と花小路のルート','短いコースは？','花小路から歩きたい','甲府城の石垣めぐり','城下町をひと巡り','花小路は何時まで？','花小路と夢小路の違いは？','甲府駅からの行き方','天守台を見たい','もっと詳しく','野面積みって何？','桜が見たい','冬のおすすめ','甲府花小路の見どころは？'])console.log(s,query(s).text)


const officialStepFree='https://www.pref.yamanashi.jp/ch-kensetsu/kouen/20240712.html'
for(const [question,kana] of [
 ['車いすで歩けるコースは？',''],
 ['本丸への階段なしルートは？',''],
 ['段差のない散策ルートを見せて',''],
 ['階段なしで花小路から本丸に上がれる？',''],
 ['車いすで見学できる？',''],
 ['お願い、車椅子で行けるルートは？',''],
 ['入力','かいだんのないこーす']
]){
 const planner=makeConversation({guide})
 planner.plan('次のおすすめは？')
 const reply=planner.plan(question,kana).reply
 assert.equal(reply?.url,officialStepFree,question)
 assert.equal(reply?.topic,'stepFree',question)
 assert.equal(reply?.trail,undefined,question)
 assert.equal(reply?.pair,undefined,question)
 assert.match(reply.text,/北西.*坂.*花小路/,question)
}
const check=makeConversation({guide})
assert.match(check.plan('車いすで使えるトイレは？').reply.text,/トイレ/)
assert.equal(check.plan('短いコースは？').reply.trail,'short')
assert.equal(check.plan('天守台と花小路の高低差は？').reply.section,true)
console.log('Step-free priority, official link, toilet, ordinary route and elevation: OK')
