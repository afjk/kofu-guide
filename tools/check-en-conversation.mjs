// Drive real visitor questions and the route/map contracts, without a DOM,
// speech service or a Japanese model. This also supplies utterances to TTS QA.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createContext,runInContext} from 'node:vm'

const ctx=createContext({guideLang:'en'})
ctx.window=ctx
function load(script){
  const src=readFileSync(new URL('../dist/'+script+'.js',import.meta.url),'utf8')
  runInContext(src,ctx,{filename:script+'.js'})
}
for(const s of ['points','dialogue'])load(s)
const {points,guide}=ctx
const sourceIDs=()=>guide.documents.map(d=>[d.loc,d.key])
const sources=()=>points.map(p=>[p.source,p.xy,p.photoCredit.source])
const before=sourceIDs(),places=sources()
for(const s of ['en-cards','trail-paths','trails','terrain','guide-views','en-conversation'])load(s)
const {gyoenTrails:routes}=ctx
assert.deepEqual(sourceIDs(),before)
assert.deepEqual(sources(),places)
const start=()=>ctx.makeEnglishConversation({guide})
export const corpus=new Set()
let talk=start(),turns=0
const add=text=>{
  assert(text?.trim())
  assert.doesNotMatch(text,/[ぁ-ゖァ-ヶ一-龥]|undefined|NaN|\[object Object\]/)
  corpus.add(text)
}
function ask(q){
  const r=talk.plan(q).reply
  assert(Number.isInteger(r.index)&&r.index>=-1&&r.index<points.length,q)
  assert(r.suggestions.length>0,q)
  assert.equal(new Set(r.suggestions).size,r.suggestions.length,q)
  add(r.text)
  r.suggestions.forEach(add)
  turns++
  return r
}
function expect(q,key,index){
  const r=ask(q)
  if(key)assert.equal(r.card||r.topic,key,q+' → '+r.text)
  if(index!=null)assert.equal(r.index,index,q+' → '+r.text)
  return r
}
function suggested(q){
  const r=ask(q)
  assert(!r.unknown,q)
  for(const suggestion of r.suggestions){
    talk=start()
    ask(q)
    const next=ask(suggestion)
    assert(!next.unknown,suggestion)
    assert.notEqual(next.text,r.text,q+' → '+suggestion)
  }
}
const words='one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ')
for(const doc of guide.documents){
  talk=start()
  add(doc.title)
  const r=expect(doc.title,doc.key,doc.loc?doc.loc-1:null)
  assert.equal(r.source,doc.text,doc.title)
  suggested(doc.title)
}
for(const [i,p] of points.entries()){
  const n=i+1
  add(p.name);add(p.kana);add(p.fact)
  for(const q of [String(n),'#'+n,'Show me '+p.name,'Stop '+n,'show me pin '+words[i],'tell me about number '+words[i],p.name,p.kana,...p.alias]){
    talk=start()
    const r=expect(q,'intro',i)
    assert.equal(r.targeted,true,q)
    assert.equal(r.source,p.intro)
    assert(ctx.guideView(r).first)
  }
  for(const [j,chip] of p.qs.entries()){
    talk=start()
    const opening=talk.select(i)
    assert(opening.opening)
    expect(chip,guide.keys[j+1],i)
  }
  talk=start()
  talk.select(i)
  expect('The first one','detail',i)
  expect('Tell me more','why',i)
  expect('Yes please','look',i)
  expect('What else?','season',i)
  assert.equal(ask('Show this from above').view,'above')
  assert.equal(ask('Show me a side view').view,'side')
  assert.match(ask('What number is '+p.name+'?').text,new RegExp('pin '+n+'[.]'))
  assert.match(ask('Where is '+p.name+'?').text,new RegExp('pin '+n+'[.]'))
  assert.match(ask('What is the elevation?').text,/loaded/)
  p.elevation=100-i
  assert.match(ask('How high is this pin?').text,/above sea level/)
  for(let j=0;j<i;j++){
    const pins=(j+1)+' and '+n
    const pair=ask('Compare '+pins)
    assert.deepEqual(Array.from(pair.pair),[j,i])
    assert.equal(pair.section,false)
    const section=ask('Compare the elevations of pins '+pins)
    assert(section.section&&ctx.guideView(section).first.section)
    assert.match(section.text,new RegExp((i-j)+' meters higher'))
    assert.match(ask('How far apart are pins '+pins+'?').text,/straight line/)
  }
}
for(const route of routes.courses){
  talk=start()
  routes.current=route
  const r=ask('Show this route')
  assert.equal(r.trail,route.id)
  assert.equal(ask('Repeat that').text,r.text)
  assert(ask('Repeat').replay)
  for(const i of route.order)expect('Next stop','intro',i)
  assert.equal(ask('Next stop').trail,route.id)
  assert.equal(ask('Clear route').trail,'clear')
  for(const i of route.order){
    const option=talk.select(i).suggestions[0]
    const next=route.order[route.order.indexOf(i)+1]
    if(next==null)assert.equal(ask(option).trail,route.id)
    else expect(option,'intro',next)
  }
  if(route.id==='south'||route.id==='reverse')assert.equal(ask('Reverse this route').trail,route.id==='south'?'reverse':'south')
}
routes.current=null
talk=start()
assert(talk.begin().text)
assert.equal(talk.begin(),null)
assert.equal(ask('Show me a short route').trail,'short')
assert.equal(ask('Show the loop').trail,'loop')
assert.equal(ask('Clear route').trail,'clear')
assert.deepEqual(Array.from(ask('Compare five and six').pair),[4,5])
ask('Pin 3')
ask('Pin 4')
assert.deepEqual(Array.from(ask('Compare them').pair),[3,2])
assert.match(ask('Compare 1, 2 and 3').text,/two places/)
assert.match(ask('Pin 0').text,/1 through/)
assert.match(ask('Show me pin '+(points.length+1)).text,/1 through/)
assert(ask('Reset').resetInterest)
expect('Tell me about the first pin','intro',0)
expect('Show me the second stop','intro',1)
expect('What time can I enter?','hours')
assert.equal(ask('What do you recommend?').targeted,true)
ask('Reset')
for(const q of ['1582','10 meters','two hours','70 days'])assert.equal(ask(q).index,-1,q)
for(const q of ['Who is the president of France?','Where is Tokyo?','How big is the moon?','Why are cats cute?','What is the weather like?'])assert(ask(q).unknown,q)
for(const q of ['Hello','Thanks','No','Stop asking questions','Turn on questions','Can I enter?','Is the route safe?','Do I have to reach pin 4?','Is it open today?','Do you have wheelchair access?','Where am I?','Compare','What’s next?','I like architecture']){
  assert(!ask(q).unknown,q)
}
for(const s of ['spring','summer','autumn','winter']){
  const original=guide.seasonAt
  guide.seasonAt=()=>s
  assert.equal(ask('What should I see this season?').season,s)
  guide.seasonAt=original
}
talk=start()
for(let n=0;n<points.length;n++)assert(ask('Next').targeted)
talk=start()
assert.equal(points.length,18)
assert.equal(guide.documents.length,111)
expect('Who built this castle?','history')
expect('Who built Kofu Castle?','history')
expect('Why did they build it?','purpose')
expect('Where can I see Mount Fuji?','view')
assert.match(expect('Was there a keep?','detail',5).text,/not know|unknown|uncertain/i)
expect('Was the castle tower real?','detail',5)
expect('What were the walls made of?','walls')
expect('What are the holes in the stones for?','holes')
expect('Show the wheelchair route from Hanakoji to the Keep Platform','stepFree')
expect('Where are the accessible toilets?','accessibility')
assert.equal(ask('Show the Castle to Hanakoji route').trail,'south')
assert.equal(ask('Show the route from Hanakoji').trail,'reverse')
for(const id of [4,15,16,18]){
  ask('Pin '+id)
  for(const q of ['When does it open?','Is there parking?','Is it free?','Is it open today?'])ask(q)
}
talk=start()
ask('the gate')
expect('How high is the Gratitude Monument?','look',6)
expect('What is the monument for?','detail',6)
expect('Show me the keep platform','intro',5)
expect('Is it real?','detail',5)
expect('What was Kofu Castle for?','purpose')
expect('Which lord ruled Kofu Castle?','lord')
expect('Where is the castle?','access')
assert.equal(ask('Show me the Castle Town Walk').trail,'loop')
if(process.argv[1]?.endsWith('check-en-conversation.mjs')){
  if(process.argv.includes('--corpus'))console.log(JSON.stringify([...corpus]))
  else console.log('English guide, '+guide.documents.length+' cards, '+points.length+' stops, all four walks and '+turns+' turns OK.')
}
