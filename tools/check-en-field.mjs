import assert from 'node:assert/strict'
import {count,visit} from './field-fixture.mjs'
const pin=6,expected='Keep Platform',boundary=[4,7],feedbackKey='kofu.feedback.v1'
const english=text=>{
  assert(text&&/[A-Za-z]/.test(text),String(text))
  assert.doesNotMatch(text,/[\p{Script=Han}\p{Script=Katakana}\p{Script=Hiragana}]/u)
}

// A shared English GPS link starts in demo settings and never requests GPS.
// All displayed names, controls and sensor labels use the selected language.
{
  const v=visit('?lang=en&gps=sim&pin='+pin+'&feedback=1')
  assert.equal(v.env.points[pin-1].name,expected)
  assert.equal(v.el('stop').value,String(pin-1))
  for(const option of v.el('stop').children)english(option.textContent)
  for(const button of v.el('options').children)english(button.textContent)
  assert.equal(v.el('start-text').textContent,'Start demo')
  v.click('start')
  assert.equal(v.el('mode').textContent,'GPS demo')
  assert.equal(v.el('center').lastElementChild.textContent,'Locate')
  v.click('full')
  assert.equal(v.el('full').lastElementChild.textContent,'Back')
  await v.el('heading').onclick()
  english(v.get('site-notice').textContent)
  v.env.DeviceOrientationEvent={requestPermission:async()=>'granted'}
  await v.el('heading').onclick()
  for(const [i,dir] of ['N','NE','E','SE','S','SW','W','NW'].entries()){
    v.sensor.dispatchEvent(Object.assign(new Event('deviceorientation'),{webkitCompassHeading:i*45}))
    assert.equal(v.el('heading').lastElementChild.textContent,dir)
  }
  v.advance(4000)
  english(v.el('state').textContent)
  assert.equal(v.field.here().index,pin-1)
  v.click('center')
  v.click('pause')
  assert.equal(v.el('heading').lastElementChild.textContent,'Compass')
  assert.equal(v.el('state').textContent,'Paused')
  assert.match(v.field.here().text,/can’t locate/)
  v.click('pause')
  v.advance(6000)
  assert.equal(v.el('state').textContent,'Near '+expected)
  assert(v.full&&!v.watches.length&&!v.visits.length)
  v.click('end')
  assert(!v.full&&!v.tools)

  // Language changes do not create a second diagnostic log or save utterances.
  const store=new Map()
  v.env.sessionStorage={getItem:k=>store.get(k),setItem:(k,data)=>store.set(k,data)}
  v.env.makeAudioLog(()=>({text:'PRIVATE',latitude:35,clockMs:23}))
  v.get('mark-silent').click()
  assert.deepEqual([...store.keys()],[feedbackKey])
  assert.doesNotMatch(store.get(feedbackKey),/PRIVATE|latitude/)
  v.get('open-report').click()
  english(v.get('report-summary').textContent)
  assert.equal(JSON.parse(v.get('report-json').value).incidents.length,1)
}

{
  const v=visit('?lang=en')
  v.start()
  assert.equal(v.el('mode').textContent,'On-site guide')
  v.fix(pin,30)
  assert.match(v.field.here().text,/can’t pinpoint/)
  v.fix(pin,5,13000)
  assert.match(v.field.here().text,/can’t pinpoint/)
  const [a,b]=boundary.map(n=>v.env.anchors[n-1])
  v.position((a[0]+b[0])/2,(a[1]+b[1])/2)
  const answer=v.field.here()
  assert.deepEqual([...answer.choices].map(i=>i+1),boundary)
  english(answer.text)
  for(const n of boundary)assert(answer.text.includes('stop '+n+', '+v.env.points[n-1].name))
  assert.match(answer.text,/Which one/)
  v.advance(5500)
  assert.deepEqual(v.visits,[])
  v.el('options').children[boundary[0]-1].click()
  assert.deepEqual(v.manual,[boundary[0]])
  v.position(-100,100)
  const url=new URL(v.el('away-map').src)
  assert.equal(url.searchParams.get('hl'),'en')
  assert(!url.searchParams.has('origin')&&!v.active.size&&!v.full)
}

{
  const v=visit('?lang=en&gps=sim&pin=1&offset=30')
  v.click('start')
  v.advance(9000)
  const near=v.field.here()
  assert.equal(near.index,undefined)
  assert.match(near.text,/near stop 1/)
  v.click('settings')
  v.click('pick')
  english(v.el('state').textContent)
  v.pick({x:10,north:10})
  assert.match(v.field.here().text,/no guide stops/)
  v.click('end')
}

// Same numbered stops and paths in both languages. A route display alone
// must never request location, change coordinates, or mark stops as heard.
const ja=visit().env
for(const id of ['loop','short','south','reverse']){
  const v=visit('?lang=en&route='+id+'&gps=sim')
  const course=v.env.gyoenTrails.get(id),original=ja.gyoenTrails.get(id)
  for(const key of ['name','from','to','description','badge','label'])english(course[key])
  for(const key of ['order','path','areas','minutes','metres'])
    assert.equal(JSON.stringify(course[key]),JSON.stringify(original[key]),id+' '+key)
  for(const key of ['course-name','course-time','spot-title','spot-count','trail-label'])english(v.get(key).textContent)
  assert.equal(v.env.gyoenTrails.current.id,id)
  assert.equal(v.watches.length,0)
  v.click('start')
  v.click('full')
  v.advance(course.legs.reduce((sum,leg)=>sum+leg.duration+15000,0))
  assert.deepEqual(v.visits,[...course.order].map(i=>i+1))
  english(v.el('state').textContent)
  assert(v.full&&!v.watches.length)
  v.click('end')
}

// A look-up prefix must not trigger the second camera shot. Match actual
// sentences delivered by the English worker, even if the first is a question.
const en=visit('?lang=en').env
let cued=0
for(let index=0;index<count;index++){
  const shot=en.guideView({index,opening:true,card:'intro'})
  assert(shot.first.span>0)
  if(!shot.next)continue
  const text=en.points[index].intro
  const parts=text.split(/(?<=[.?!])\s+(?=[A-Z0-9“])/)
  assert.equal(shot.when.test('You are near '+en.points[index].name+'.'),false)
  assert.equal(shot.when.test(parts[0]),false)
  assert(shot.when.test(parts[1]))
  assert(shot.when.test(text))
  cued++
}
assert(cued>0)
assert(en.guideView({pair:[0,1],section:true}).first.comparePins)
console.log('English GPS, routes, location answers, heading, feedback and '+cued+' camera cues OK')
