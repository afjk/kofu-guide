// Deterministic tests. GPS positions and offsets are synthetic, not walking directions.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Script,createContext} from 'node:vm'
const read=name=>readFileSync(new URL('../dist/'+name,import.meta.url),'utf8')
const html=read('index.html')
const scripts=['points','dialogue','en-cards','guide-views','profile','terrain','landscape','geo','arrival','trail-paths','trails','site-view','field','audio-log']
  .map(name=>new Script(read(name+'.js'),{filename:name+'.js'}))
export const count=18
const frame=html.match(/<iframe [^>]*id="walk-away-map"[^>]*>/)?.[0]
assert(frame&&!/\bsrc=/.test(frame)&&frame.includes("geolocation 'none'"))

export function visit(search=''){
  let now=100000,interval=null
  const guideLang=new URLSearchParams(search).get('lang')==='en'?'en':'ja'
  const ids=new Map(),classes=new Set(),sensor=new EventTarget()
  class Element extends EventTarget{
    children=[];value='';open=false;checked=false
    set id(id){ids.set(id,this)}
    get lastElementChild(){return this.children.at(-1)}
    append(...children){this.children.push(...children)}
    replaceChildren(...children){this.children=children}
    querySelector(){return new Element()}
    showModal(){this.open=true}
    close(){this.open=false;this.dispatchEvent(new Event('close'))}
    setAttribute(k,v){this[k]=String(v)}
    removeAttribute(k){delete this[k]}
    toggleAttribute(k,on){this[k]=on}
    click(){assert(!this.disabled);this.onclick()}
  }
  for(const [tag,id] of html.matchAll(/<[^<>]*\bid="([^"]+)"[^<>]*>/g))
    ids.set(id,Object.assign(new Element(),{hidden:/\bhidden\b/.test(tag)}))
  const get=id=>{assert(ids.has(id),'missing #'+id);return ids.get(id)}
  const precision=[...html.matchAll(/data-accuracy="(\d+)"/g)].map(([,accuracy])=>Object.assign(new Element(),{dataset:{accuracy}}))
  const document=Object.assign(new EventTarget(),{
    createElement:()=>new Element(),getElementById:get,querySelectorAll:()=>precision,
    body:{classList:{toggle(key,on){if(on)classes.add(key);else classes.delete(key)}}}
  })
  const v={
    visits:[],manual:[],busy:false,watches:[],active:new Set(),centers:0,
    get,sensor,el:id=>get('walk-'+id),click:id=>v.el(id).click(),
    select(id,value){v.el(id).value=String(value);v.el(id).onchange()},
    advance(ms){for(let i=0;i<ms;i+=250){now+=250;interval?.()}},
    hide(state){document.hidden=state;document.dispatchEvent(new Event('visibilitychange'))},
    get full(){return classes.has('site-full')},
    get tools(){return !get('site-tools').hidden},
    position(x,north,accuracy=5,age=0){
      const [longitude,latitude]=env.GyoenGeo.toGPS(x,north)
      v.watches.at(-1).ok({coords:{longitude,latitude,accuracy},timestamp:now-age})
    },
    fix(number,...args){v.position(...env.anchors[number-1],...args)},
    start(){v.click('open');v.click('live')}
  }
  const map={
    setLocation(p){v.dot=p},pickLocation(callback){v.pick=callback},
    setHeading(){},refreshControls(){},setTrail(){},frameTrip(){},
    centerLocation(){assert(v.dot);v.centers++}
  }
  const geolocation={
    watchPosition(ok,error){
      const id=v.watches.length
      v.watches.push({ok,error});v.active.add(id);return id
    },
    clearWatch(id){assert(v.active.delete(id))}
  }
  const env=v.env=createContext({
    location:{search,href:'https://example.test/'+search},URL,URLSearchParams,icon:()=>'',
    guideLang,document,navigator:{geolocation},setTimeout(){},
    addEventListener:sensor.addEventListener.bind(sensor),
    removeEventListener:sensor.removeEventListener.bind(sensor),
    Date:class extends Date{static now(){return now}},clearTimeout,
    setInterval(fn,delay){assert.equal(delay,250);assert(!interval);interval=fn;return 1},
    clearInterval(){interval=null}
  })
  env.window=env
  for(const script of scripts)script.runInContext(env)
  v.field=env.makeFieldGuide({map,busy:()=>v.busy,prime(){},stopAudio(){},
    arrive(i,manual){if(!manual)assert(!v.busy);(manual?v.manual:v.visits).push(i+1)}})
  assert.equal(env.points.length,count)
  assert.equal(v.el('options').children.length,count)
  assert(!v.tools&&!interval&&!v.watches.length)
  assert.equal(v.field.here(),null)
  assert.equal(get('walk').open,search.includes('gps=sim'))
  return v
}
