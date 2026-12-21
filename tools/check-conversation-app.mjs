// Drive the real conversation, GPS simulation, arrival detector and app handlers.
// Mock device/model boundaries. PCM, timing and mic gating have separate tests.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createContext,runInContext} from 'node:vm'

const count=18, start='内松陰門', target=6, destination='天守台'
const topic=6, previous='天守台', pair=[4,7], visit=8
const source=file=>readFileSync(new URL('../dist/'+file,import.meta.url),'utf8')
const html=source('index.html')
class Element extends EventTarget {
  dataset={};children=[];value='';textContent='';open=false
  append(...nodes){this.children.push(...nodes)}
  prepend(...nodes){this.children.unshift(...nodes)}
  replaceChildren(...nodes){this.children=nodes}
  get lastElementChild(){return this.children.at(-1)}
  get lastChild(){return this}
  setAttribute(k,v){this[k]=v}
  toggleAttribute(k,v){this[k]=v}
  removeAttribute(k){delete this[k]}
  showModal(){this.open=true}
  close(){this.open=false;this.dispatchEvent(new Event('close'))}
  click(){assert(!this.disabled);this.onclick()}
  focus(){this.dispatchEvent(new Event('focus'))}
  blur(){}
  getBoundingClientRect(){return {top:0}}
  querySelector(selector){
    if(selector==='strong')return this.heading??=new Element()
    if(selector==='.replay')return this.children[0].children.find(b=>b.className==='replay')
  }
}
function run(params){
  const ids=new Map()
  for(const [tag,id] of html.matchAll(/<[^<>]*\bid="([^"]+)"[^<>]*>/g))
    ids.set(id,Object.assign(new Element(),{hidden:/\bhidden\b/.test(tag)}))
  const el=id=>{assert(ids.has(id),'Missing #'+id);return ids.get(id)}
  const buttons=(name)=>[...html.matchAll(new RegExp('data-'+name+'="([^"]+)"','g'))]
    .map(([,value])=>Object.assign(new Element(),{dataset:{[name]:value}}))
  const groups={'[data-accuracy]':buttons('accuracy'),'[data-voice]':buttons('voice'),'[data-tone]':buttons('tone')}
  const doc=Object.assign(new EventTarget(),{
    createElement:()=>new Element(),getElementById:el,
    querySelectorAll:selector=>groups[selector]||[],
    querySelector:selector=>selector==='dialog[open]'?[...ids.values()].find(e=>e.open):null
  })
  const events=new EventTarget()
  let now=100000,tick,pick,position,field,callbacks,utterance,search,rewriting,defer=false
  let continuous=false,listening=false,quiet=false,resets=0,lookups=0
  const camera=[],cues=[]
  const mic={
    get continuous(){return continuous},
    get active(){return continuous||listening},
    get canAnnounce(){return continuous&&listening&&quiet},
    stop(){continuous=listening=false},
    pause(){listening=false},
    resume(){
      if(!continuous)return
      assert(!utterance&&!search&&!rewriting,'Mic reopened before completing the answer')
      listening=true
    }
  }
  const box=createContext({
    document:doc,addEventListener:events.addEventListener.bind(events),
    URLSearchParams,location:{search:params},
    sessionStorage:{getItem(){},setItem(){}},setTimeout(){},clearTimeout(){},
    Date:class extends Date{static now(){return now}},
    setInterval(fn,delay){assert(!tick);assert.equal(delay,250);tick=fn;return 1},
    clearInterval(){tick=null},requestAnimationFrame:fn=>fn(),Image:Element,matchMedia:()=>({matches:false}),
    makeVoiceInput(options){callbacks=options;return mic},
    makeNarration(){return {
      prime(){},snapshot(){return {}},reset(){resets++;utterance=null},stop(){utterance=null},
      play(job){assert(!listening&&!utterance);utterance=job}
    }},
    makeSearch:({waiting})=>({
      prepare(){},get busy(){return !!search},cancel(){search=null;waiting('')},
      run(text,loc,done){assert(!listening);search={text,loc,done};waiting(text)}
    }),
    makeRewriter:()=>({
      cancel(){rewriting=null},close(){},get busy(){return !!rewriting},
      attach(item){if(!defer)return false;assert(!listening);rewriting=item;return true}
    })
  })
  box.window=box
  function load(name){runInContext(source(name+'.js'),box,{filename:name+'.js'})}
  for(const name of ['points','dialogue','qwen/phrases','terrain','geo','arrival','trail-paths','trails','field','audio-log','conversation'])load(name)
  const {points,anchors,makeFieldGuide}=box
  assert.equal(points.length,count)
  assert.equal(points[0].name,start)
  assert.equal(points[target-1].name,destination)
  assert.equal(points[topic-1].name,previous)
  box.makeTrailPicker=()=>({current:null,open:false})
  box.makeMap=()=>({
    present(answer,focus){camera.push([answer.index,focus]);return text=>cues.push(text)},
    overview(){camera.push([-1])},focus(i){camera.push([i])},
    togglePins(){el('pins').hidden=!el('pins').hidden},
    setLocation(p){position=p},pickLocation(fn){pick=fn},centerLocation(){},frameTrip(){}
  })
  box.makeFieldGuide=options=>{
    field=options
    const actual=makeFieldGuide(options)
    return {...actual,here(){lookups++;return actual.here()}}
  }
  load('app')
  const begin=()=>{callbacks.silence();continuous=true;callbacks.started()}
  const end=()=>{mic.stop();callbacks.silence()}
  function say(text,kana){
    assert(listening)
    mic.pause()
    callbacks.ask(text,123,kana)
  }
  function type(text){
    el('input').value=text
    el('question').onsubmit({preventDefault(){}})
  }
  function finish(){
    assert(utterance&&!listening,'Expected a single utterance and a paused mic')
    utterance.playing('再生中')
    assert(!listening)
    utterance.done()
    assert(!utterance)
    assert.equal(listening,continuous)
  }
  const click=id=>el(id).click()
  const select=pin=>el('list').children[pin-1].click()
  const replay=()=>el('log').lastElementChild.querySelector('.replay').click()
  const photos=()=>el('log').children.filter(e=>e.className==='place-photo')
  const suggestions=()=>el('suggest').children.map(b=>b.textContent)
  function checkPoint(pin){
    const point=points[pin-1]
    assert.equal(el('title').textContent,point.name)
    assert.deepEqual(camera.at(-1),[pin-1,true])
    assert.equal(photos().at(-1).children[0].src,'photos/'+pin+'.jpg')
    assert(suggestions().some(q=>point.qs.includes(q)))
  }
  function advance(ms){for(let i=0;i<ms;i+=250){now+=250;tick()}}
  function place(pin,other=pin,accuracy=5){
    click('walk-settings')
    groups['[data-accuracy]'].find(b=>+b.dataset.accuracy===accuracy).click()
    click('walk-pick')
    const [x,y]=anchors[pin-1], [u,v]=anchors[other-1]
    pick({x:(x+u)/2,north:(y+v)/2})
  }

  // Before starting the guide, even "here" follows the previous search path.
  if(params){
    assert.equal(el('walk-stop').value,String(target-1))
    click('walk-dismiss')
  }else assert(el('feedback').hidden&&!el('walk').open)
  select(1)
  assert.equal(utterance.voice,'yamato')
  assert.equal(utterance.tone,'soft')
  checkPoint(1)
  finish()
  type('ここは？')
  assert(search&&!continuous)
  assert.equal(search.loc,1)
  click('stop-search')
  if(!params)return
  click('walk-open')
  el('walk-stop').value=String(target-1)
  click('walk-start')
  advance(4000)
  assert(position&&!utterance)
  click('labels')
  assert(el('pins').hidden)
  type('ここは？')
  assert(utterance.text.startsWith('今は'+destination+'の近くです'))
  assert(!el('pins').hidden)
  checkPoint(target)
  finish()
  advance(5500)
  assert(!utterance,'Asking explicitly must mark this location heard')
  begin()
  assert(listening)
  say('個々は','ココワ')
  assert.equal(utterance.speechEnd,123)
  assert(utterance.text.includes(destination+'の近くです'))
  finish()
  const beforeDetails=lookups
  say('ここをもっと詳しく')
  assert.equal(lookups,beforeDetails)
  assert.equal(utterance.text,points[target-1].detail)
  finish()

  // Two real pins, no course selected. Preserve the topic and wait for a choice.
  place(...pair)
  const before=camera.length,original=suggestions()
  say('今いる場所は？')
  for(const n of pair){
    assert(utterance.text.includes(n+'番'))
    assert(utterance.text.includes(points[n-1].name))
  }
  assert.match(utterance.text,/どちら/)
  assert.equal(camera.length,before)
  assert.deepEqual(suggestions(),original)
  finish()
  const beforeNumber=lookups
  say(pair[1]+'番')
  assert.equal(lookups,beforeNumber)
  checkPoint(pair[1])
  finish()
  place(target,target,30)
  const weak=camera.length
  say('ここはどこ？')
  assert(!utterance.text.includes('の近くです'))
  assert.equal(camera.length,weak)
  finish()
  click('walk-pause')
  say('ここは？')
  assert(!utterance.text.includes('の近くです'))
  assert.equal(camera.length,weak)
  finish()
  click('walk-end')

  // A visit during continuous speech can only be heard during an idle turn.
  // A user's answer, the selected topic, camera, photo and questions all survive it.
  say('歴史に興味があります')
  finish()
  select(topic)
  checkPoint(topic)
  finish()
  const savedPhoto=photos().at(-1),savedButtons=[...el('suggest').children]
  const savedView=camera.length,interest=runInContext('talk.interest',box)
  place(visit)
  advance(6000)
  assert(!utterance&&field.busy())
  quiet=true
  assert(!field.busy())
  advance(250)
  assert(field.busy()&&!listening)
  assert(utterance.text.includes(points[visit-1].name))
  assert.doesNotMatch(utterance.text,/(でしょう|ませんか|ましょうか)[。？]?$/)
  assert.equal(photos().at(-1),savedPhoto)
  assert.equal(el('title').textContent,previous)
  assert.equal(camera.length,savedView)
  assert.equal(runInContext('talk.interest',box),interest)
  assert.deepEqual(el('suggest').children,savedButtons)
  const delayed=utterance
  assert(!el('feedback').hidden)
  click('mark-silent')
  assert.equal(utterance,delayed,'Logging must not restart playback')
  assert.equal(resets,0)
  click('recover-now')
  assert.equal(resets,1)
  assert.equal(utterance.text,delayed.text)
  delayed.done()
  assert(!listening)
  finish()
  click('mark-silent')
  assert(listening&&continuous,'Logging must not stop capture')
  const button=savedButtons[0],card=points[topic-1].qs.indexOf(button.textContent)+1
  assert(card>0)
  button.click()
  assert.equal(el('title').textContent,previous)
  assert.equal(utterance.text,points[topic-1][box.guide.keys[card]])
  finish()

  // Manual fallback, normal recovery and interrupted automatic audio.
  groups['[data-voice]'].find(b=>b.dataset.voice==='mio').click()
  finish()
  groups['[data-tone]'].find(b=>b.dataset.tone==='clear').click()
  finish()
  replay()
  const originalVoice=utterance
  click('choose-voice')
  assert(continuous&&field.busy())
  click('recover-audio')
  assert.equal(resets,2)
  assert.equal(utterance.text,originalVoice.text)
  assert.equal(utterance.voice,'mio')
  assert.equal(utterance.tone,'clear')
  originalVoice.done()
  assert(!listening)
  utterance.controls()
  assert(continuous&&!listening&&!el('media-bar').hidden)
  click('close-player')
  assert(continuous&&listening&&el('media-bar').hidden)
  if(!el('voice-panel').hidden)click('close-voices')
  place(2)
  advance(5500)
  const aside=utterance
  assert(aside.text.includes(points[1].name))
  assert.doesNotMatch(aside.text,/(でしょう|ませんか|ましょうか)[。？]?$/)
  click('walk-end')
  assert(!utterance&&listening)
  say('1番')
  aside.done()
  assert(!listening)
  finish()
  click('sound')
  place(visit)
  advance(5500)
  assert(!utterance&&listening)
  assert(el('log').lastElementChild.textContent.includes(points[visit-1].name))
  click('sound')
  if(utterance)finish()
  click('walk-end')

  // Every site has a short, complete spoken fact without a follow-up question.
  for(const [index,point] of points.entries()){
    field.arrive(index)
    const lead=point.name+'の近くです。'
    assert(utterance.text.startsWith(lead),point.name)
    const fact=utterance.text.slice(lead.length)
    assert.match(fact,/^[^。?？]{5,70}。$/,point.name)
    assert.doesNotMatch(fact,/undefined|null|NaN|(?:でしょう|ませんか|ましょうか|ですか|ますか)。$/,point.name)
    finish()
  }

  // Keep the user in control while input, a dialog, search or rewrite owns a turn.
  el('input').value='質問'
  assert(field.busy())
  el('input').value=''
  el('info').showModal()
  assert(field.busy())
  el('info').close()
  say('これはテスト用の未知の質問です')
  assert(search&&!listening&&field.busy())
  click('stop-search')
  assert(!search&&listening)
  defer=true
  say('1番')
  assert(rewriting&&!listening&&field.busy())
  const pending=rewriting
  rewriting=null
  pending.apply(points[0].intro)
  finish()
  defer=false
  replay()
  const stopped=utterance
  end()
  begin()
  assert(listening&&!utterance)
  replay()
  stopped.done()
  assert(!listening&&utterance)
  finish()
  replay()
  const old=utterance
  end()
  old.done()
  assert(!continuous&&!listening)

  // Outside a conversation, retain the ordinary automatic selection. Ending
  // field guidance must leave a subsequent manual reply alone.
  place(visit)
  advance(5500)
  checkPoint(visit)
  const initial=utterance
  select(1)
  initial.cue?.('test',0)
  assert.deepEqual(cues,[])
  click('walk-end')
  assert(utterance)
  finish()
  assert(!continuous&&!listening)
  console.log('Conversation, simulated GPS, follow-ups, quiet visits, recovery and lifecycle OK:',destination)
}
run('')
run('?gps=sim&pin='+target+'&feedback=1')
