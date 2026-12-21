// Load the page's actual classic scripts in order. Stub only device boundaries
// and DOM methods. A Japanese ASR/search/TTS worker must never start in English.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createContext,runInContext} from 'node:vm'

const source=file=>readFileSync(new URL('../dist/'+file,import.meta.url),'utf8')
const html=source('index.html')
const scripts=Array.from(html.matchAll(/<script src="([^"?]+)/g),m=>m[1])
class Element extends EventTarget {
  dataset={}
  value=''
  children=[]
  classList={toggle(){},add(){},remove(){}}
  childNodes=[]
  setAttribute(name,value){this[name]=String(value)}
  getAttribute(name){return this[name]}
  toggleAttribute(name,on){this[name]=on}
  append(...kids){this.children.push(...kids)}
  add(child){this.append(child)}
  prepend(child){this.children.unshift(child)}
  remove(){this.removed=true}
  replaceChildren(...kids){this.children=kids}
  get lastElementChild(){return this.children.at(-1)}
  get lastChild(){return this}
  querySelector(selector){return selector==='strong'||selector==='.trail-ends'?new Element():null}
  click(){this.onclick()}
  showModal(){this.open=true}
  close(){this.open=false}
  focus(){this.dispatchEvent(new Event('focus'))}
  blur(){}
  getBoundingClientRect(){return {top:0}}
}

function mount(query,language='ja-JP',saved,onlyLanguage=false,device={}) {
  const elements=[],ids=new Map(),settings=new Map([['kofu.lang',saved],['kofu.voice','yamato']])
  if(device.legacyVoice)settings.set('kofu.en.voice.v2',device.legacyVoice)
  if(device.savedVoice)settings.set('kofu.en.voice',device.savedVoice)
  if(device.savedTone)settings.set('kofu.en.speed',device.savedTone)
  for(const [,tag,body] of html.matchAll(/<([a-z][^<>]*)>([^<]*)/g)){
    const el=new Element()
    el.hidden=/\bhidden\b/.test(tag)
    for(const [,name,value] of tag.matchAll(/([a-z-]+)="([^"]*)"/g)){
      el.setAttribute(name,value)
      if(name.startsWith('data-'))el.dataset[name.slice(5)]=value
    }
    for(const key of ['data-en-only','data-ja-only'])if(tag.includes(key))el.setAttribute(key,'')
    if(el.id)ids.set(el.id,el)
    el.childNodes=[{nodeType:3,data:body}]
    el.textContent=body
    elements.push(el)
  }
  const get=id=>{assert(ids.has(id),'missing #'+id);return ids.get(id)}
  const starters=[new Element(),get('season-question')]
  let newURL,selected,presented,tick,now=1000
  const env=new EventTarget()
  const location=Object.assign(new URL('https://example.org/kofu-guide/'+query),{assign:url=>newURL=new URL(url)})
  const doc=Object.assign(new EventTarget(),{
    body:new Element(),documentElement:new Element(),hidden:false,
    createElement:()=>new Element(),getElementById:get,
    querySelector:s=>s==='#starters button'?starters[0]:s.startsWith('#pins ')&&selected!=null?{textContent:String(selected+1)}:null,
    querySelectorAll:s=>s==='#starters button'?starters:elements.filter(e=>!e.removed&&e.getAttribute(s.slice(1,-1))!=null)
  })
  const box=createContext({
    URL,URLSearchParams,location,navigator:{language},document:doc,
    speechSynthesis:device.synth,Worker:device.worker,
    SpeechSynthesisUtterance:class{constructor(text){this.text=text}},
    localStorage:{getItem:k=>settings.get(k),setItem:(k,v)=>settings.set(k,v)},
    addEventListener:env.addEventListener.bind(env),removeEventListener:env.removeEventListener.bind(env),requestAnimationFrame:fn=>fn(),
    Option:class {constructor(label,value){this.label=label;this.value=value}},
    Date:class extends Date{static now(){return now}},setInterval(fn){tick=fn;return 1},
    setTimeout(){},clearTimeout(){},clearInterval(){tick=null},performance,
    Image:Element,matchMedia:()=>({matches:false})
  })
  box.window=box
  const run=file=>runInContext(source(file),box,{filename:file})
  run(scripts[0])
  const result={box,starters,advance(ms){for(let i=0;i<ms;i+=250){now+=250;tick()}},newURL:()=>newURL,settings,get,lang:doc.documentElement.lang,
    presented:()=>presented,has:id=>ids.has(id),tones:()=>elements.filter(e=>e.dataset.tone),voices:()=>elements.filter(e=>e.dataset.voice)}
  if(onlyLanguage)return result
  for(const file of scripts.slice(1)){
    if(file==='app.js'){
      // Run the real route picker and GPS logic with the same pin list as the renderer.
      box.makeMap=(node,select,setSeason)=>{
        setSeason(box.guide.season)
        for(const point of box.points)get('pins').append(new Element())
        return {present(answer){selected=answer.index;presented=answer},overview(){selected=null},
          setTrail(){},setSeason,refreshControls(){},setHeading(){},setLocation(){},pickLocation(){},
          centerLocation(){},frameTrip(){}}
      }
      for(const name of ['makeSearch','makeRewriter','makeConversation']){
        box[name]=()=>assert.fail('Japanese engine requested in English: '+name)
      }
    }
    run(file)
  }
  return result
}
assert.equal(mount('','en-GB',null,true).lang,'en')
assert.equal(mount('','ja-JP',null,true).lang,'ja')
assert.equal(mount('?lang=zz','en-US','ja',true).lang,'ja')
assert.equal(mount('?lang=ja','en-GB','en',true).lang,'ja')

const target=6,count=18
const {get,box,lang,presented,newURL,settings,starters,advance}=mount('?lang=en&season=spring&gps=sim&pin='+target+'&feedback=1')
assert.equal(lang,'en')
assert.equal(get('language').textContent,'日本語')
assert.equal(get('list').children.length,count)
assert.equal(get('feedback').hidden,false)
assert.equal(get('walk-trial').hidden,false)
assert.equal(get('walk-stop').value,String(target-1))
const ask=text=>{
  const input=get('input')
  input.value=text
  input.oninput()
  get('question').onsubmit({preventDefault(){}})
  return get('log').lastElementChild.textContent
}
get('walk-dismiss').click()
get('sound').click()
for(const starter of starters){
  assert(starter.textContent)
  starter.click()
  assert.equal(get('log').lastElementChild.textContent,box.faq.find(c=>c.title===starter.textContent).text)
}
get('list').children[0].click()
get('walk-open').click()
get('walk-stop').value=String(target-1)
get('walk-start').click()
advance(4250)
const answer=ask('Where am I?')
assert.match(answer,/You’re near stop 6, Keep Platform/i)
assert.equal(get('title').textContent,box.points[target-1].name)
assert.equal(presented().index,target-1)
const before=get('log').children.length
advance(6000)
assert.equal(get('log').children.length,before,'Do not autoplay after an explicit answer')
get('walk-end').click()
get('suggest').children[0].click()
assert.equal(get('log').children.length,before+2)
assert.doesNotMatch(get('log').lastElementChild.textContent,/[ぁ-んァ-ヶ一-龠]/)
ask('Compare 1 and 2')
assert.deepEqual([...presented().pair],[0,1])
get('list').children[target-1].click()
get('language').click()
assert.equal(newURL().searchParams.get('lang'),'ja')
assert.equal(newURL().searchParams.get('stop'),String(target))
assert.equal(newURL().searchParams.get('season'),'spring')
assert.equal(newURL().searchParams.get('gps'),'sim')
assert.equal(settings.get('kofu.lang'),'ja')
assert.equal(settings.get('kofu.voice'),'yamato')
for(const id of ['loop','short','south','reverse']){
 const page=mount('?lang=en&route='+id)
 assert.equal(page.box.gyoenTrails.current.id,id)
 assert.doesNotMatch(page.get('course-name').textContent,/[ぁ-んァ-ヶ一-龠]/)
}
const shared=mount('?lang=en&stop='+target,'ja-JP','ja')
assert.equal(shared.settings.get('kofu.lang'),'ja')
assert.equal(shared.get('title').textContent,'Keep Platform')
assert.equal(shared.get('walk-trial').hidden,true)
assert.equal(shared.get('feedback').hidden,true)
assert(!shared.get('walk').open)
assert.equal(shared.get('language').lang,'ja')
assert.equal(shared.get('english-narrator').hidden,false)
shared.get('mic').click()
assert.equal(shared.get('agree').textContent,'Use microphone')
assert.equal(shared.get('agree').hidden,false)
shared.get('agree').click()
assert.equal(shared.get('agree').hidden,true)
assert.match(shared.get('voice-copy').textContent,/keyboard/)
// Ignore a saved legacy system voice even when macOS provides many choices.
// Keep the user's saved speed and Japanese preferences.
let voiceAccess=0,request,worker,prepared
const synth={
  getVoices(){voiceAccess++;return Array.from({length:60},(_,i)=>({voiceURI:'local-'+i,lang:'en-US',localService:true}))},
  addEventListener(){voiceAccess++},speak(){voiceAccess++},cancel(){voiceAccess++}
}
class Worker{
  constructor(url){assert.match(url,/vincent\/worker/);worker=this}
  postMessage(data){if(data.type==='speak')request=data;else if(data.type==='prepare')prepared=data.voice}
}
const mac=mount('?lang=en','en-US',null,false,{synth,worker:Worker,legacyVoice:'local-52',savedVoice:'local-52',savedTone:'soft'})
assert.equal(prepared,'vincent')
worker.onmessage({data:{type:'ready'}})
mac.get('choose-voice').click()
assert(!mac.has('device-voices')&&!mac.has('english-voice'))
assert.equal(mac.get('english-narrator').hidden,false)
assert.equal(mac.tones().find(b=>b.dataset.tone==='soft')['aria-pressed'],'true')
mac.get('test-audio').click()
assert.equal(request.voice,'vincent')
assert.equal(request.tone,'soft')
mac.tones().find(b=>b.dataset.tone==='clear').click()
assert.equal(request.voice,'vincent')
assert.equal(request.tone,'clear')
assert.equal(mac.settings.get('kofu.en.speed'),'clear')
assert.equal(mac.settings.get('kofu.voice'),'yamato')
const button=name=>mac.voices().find(b=>b.dataset.voice===name)
for(const voice of ['eleanor','iris','vincent']){
  button(voice).click()
  assert.equal(request.voice,voice)
  assert.equal(button(voice)['aria-pressed'],'true')
  assert.equal(mac.settings.get('kofu.en.voice'),voice)
  assert.equal(request.tone,'clear')
}
const restored=mount('?lang=en','en-US',null,false,{synth,worker:Worker,savedVoice:'iris'})
assert.equal(prepared,'iris')
worker.onmessage({data:{type:'ready'}})
assert.equal(restored.voices().find(b=>b.dataset.voice==='iris')['aria-pressed'],'true')
restored.get('test-audio').click()
assert.equal(request.voice,'iris')
restored.get('close-voices').click()
assert.equal(voiceAccess,0)
mac.get('close-voices').click()
console.log('English page boot, language priorities, pin links, field simulation, trails, text, three guide voices and mic fallback OK')
