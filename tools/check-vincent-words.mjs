// Keep the local pronunciation dictionary in sync with the English guide.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createContext,runInContext} from 'node:vm'
import {corpus as replies} from './check-en-conversation.mjs'
import {tokenize} from '../dist/vincent/phonemes.mjs'

const read = name => readFileSync(new URL('../dist/'+name+'.js',import.meta.url),'utf8')
const box = createContext({guideLang:'en'})
box.window = box
for (const name of ['points','dialogue','en-cards','trail-paths','trails'])
  runInContext(read(name),box,{filename:name+'.js'})

const {points,guide,gyoenTrails} = box
const corpus = new Set(replies)
// Include less common responses not guaranteed by arbitrary elevations,
// course endpoints or conversation paths in the test fixtures.
corpus.add('They are at about the same height.')
corpus.add('The route starts and ends at '+points[0].name+'.')
corpus.add('Which gate do you mean?')
for (const {text,title} of guide.documents) {
  corpus.add(text)
  corpus.add(title)
}
for (const p of points) {
  corpus.add(p.name)
  corpus.add(p.kana)
  const arrival='You’re near stop '+(points.indexOf(p)+1)+', '+p.name+'. '
  corpus.add(arrival+p.intro)
  corpus.add(arrival+p.fact)
  if (p.direction) corpus.add(p.direction)
}
for (const route of gyoenTrails.courses) {
  for(const key of ['name','from','to','description','label'])corpus.add(route[key])
}

// Include the voice preview and the literal English field announcements.
const preview = read('app').match(/voiceTest\s*=\s*english\s*\?\s*'([^']+)'/)
assert(preview)
corpus.add(preview[1])
for (const [,s] of read('field').matchAll(/text:\s*en\?'([a-zA-Z][^']+)'/g)) corpus.add(s)
corpus.add('You’re near stop 1, '+points[0].name+' and stop 2, '+points[1].name+'. Which one would you like to hear about?')
corpus.add('You’re near stop 1, '+points[0].name+'. I can’t tell exactly where you are.')

let chunks = 0
function check(text) {
  let parts
  try { parts = tokenize(text) }
  catch (e) { assert.fail(e.message+' in guide text: '+text) }
  assert(parts.length > 0,text)
  for (const {tokens} of parts) {
    assert(tokens.length > 3 && tokens.length <= 180,text)
    assert.equal(tokens[0],0)
    assert.deepEqual(tokens.slice(-2),[10,0])
    assert(tokens.slice(1,-2).every(n => Number.isInteger(n) && n > 0 && n <= 177))
    chunks++
  }
  return parts
}
for (const text of corpus) check(text)
assert(check('Kofu Castle, '.repeat(40)+'Kofu Castle.').length > 1)
for (const [raw,readable] of [
  ['Mt. Fuji','Mount Fuji'],["map's",'map’s'],
  ['1927','nineteen twenty seven'],['2.5','two point five'],
  ['258,000','two hundred fifty eight thousand'],['249','two hundred forty nine'],
  ['1.2 km','one point two kilometers']
]) assert.deepEqual(tokenize(raw),tokenize(readable),raw)
assert.deepEqual(tokenize(' '),[])
assert.throws(()=>tokenize('Unlistedpropername'),/^Error: Missing guide pronunciation$/)
console.log('Kitten TTS: '+corpus.size+' guide texts and '+chunks+' chunks, local pronunciation coverage OK')
