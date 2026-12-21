// Deterministic tests. GPS positions and offsets are synthetic, not walking directions.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Script,createContext} from 'node:vm'
const read=name=>readFileSync(new URL('../dist/'+name,import.meta.url),'utf8')
const html=read('index.html')
const scripts=['points','dialogue','terrain','landscape','geo','arrival','trail-paths','trails','site-view','field']
  .map(name=>new Script(read(name+'.js'),{filename:name+'.js'}))
const count=18, pin=6, expected='天守台', boundary=[4,7], names=['鉄門','謝恩碑']
const frame=html.match(/<iframe [^>]*id="walk-away-map"[^>]*>/)?.[0]
assert(frame&&!/\bsrc=/.test(frame)&&frame.includes("geolocation 'none'"))

function visit(search=''){
  let now=100000,interval=null
  const ids=new Map(),classes=new Set()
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
    el:id=>get('walk-'+id),click:id=>v.el(id).click(),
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
    document,navigator:{geolocation},addEventListener(){},removeEventListener(){},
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

// Explicit lookup is read-only even during dwell. Check inclusive boundaries,
// uncertainty, a manual-only stop and a pin overlapping its own observation.
{
  const {makeArrival}=visit().env
  const detector=makeArrival([[100,100],[200,100]],{1:{x:110,north:100,radius:20},2:null})
  const fix=(x,accuracy=5)=>({x,north:100,accuracy,time:0})
  const locate=(x,a)=>detector.locate(fix(x,a),0)
  assert.equal(detector.update(fix(130),0).state,'dwell')
  assert.equal(locate(130).index,0)
  assert.equal(locate(131).near,0)
  assert.equal(locate(100).index,0)
  assert.equal(locate(200).index,1)
  assert.equal(detector.update(fix(130),4999).state,'dwell')
  assert.equal(detector.update(fix(130),5000).state,'arrive')
  assert.equal(locate(130).index,0)
  assert.equal(detector.update(fix(200),5000).state,'far')
  assert.equal(locate(260).near,1)
  assert.equal(locate(260.1).error,'far')
  assert.deepEqual([...locate(150).choices],[0,1])
  assert.equal(locate(149.9).near,0)
  assert.equal(locate(153,0).choices.length,2)
  assert.equal(locate(152.9,0).near,0)
  assert.equal(locate(100,15).index,0)
  for(const a of [15.1,-1,NaN,Infinity])assert.equal(locate(100,a).error,'poor')
  assert.equal(detector.locate({...fix(100),offSite:true},0).error,'outside')
  assert.equal(detector.locate(fix(100),12000).index,0)
  assert.equal(detector.locate(fix(100),12001).error,'stale')
  assert.equal(detector.locate(fix(100),-1).error,'stale')
}

// Shared simulator link. The first explicit location question can preempt
// the five-second wait, and remains answerable after marking the stop.
{
  const v=visit('?gps=sim&pin='+pin+'&feedback=1')
  assert.equal(v.env.points[pin-1].name,expected)
  assert.equal(v.el('stop').value,String(pin-1))
  v.click('start');v.advance(4000)
  assert(v.tools&&!v.el('center').hidden)
  v.click('center');assert.equal(v.centers,1)
  assert.equal(v.field.here().index,pin-1)
  v.advance(10000);assert.equal(v.field.here().index,pin-1)
  assert.deepEqual(v.visits,[])
  v.click('pause');assert(v.el('center').disabled)
  assert.match(v.field.here().text,/確認できません/)
  v.click('pause');v.advance(250)
  assert.equal(v.field.here().index,pin-1)
  v.click('end');assert(!v.tools&&!v.watches.length)
}

// An offset beyond the close radius is a hint only. No arrival is
// recorded and an explicit lookup with no nearby stops suggests no walk.
{
  const v=visit('?gps=sim&pin=1&offset=30')
  v.click('start');v.advance(10000)
  const near=v.field.here()
  assert.match(near.text,/近くに1番/)
  assert.equal(near.index,undefined)
  v.click('settings');v.click('pick');v.pick({x:10,north:10})
  assert.match(v.field.here().text,/登録された見どころがありません/)
  v.click('settings');v.click('pick')
  const [x,north]=v.env.anchors[0]
  v.pick({x,north});v.advance(5000)
  assert.deepEqual(v.visits,[1])
  v.click('end')
}

// No route. Ambiguity never marks either candidate. Selecting a nearby stop
// via the map's explicit button must not be treated as an automatic arrival.
{
  const v=visit(),[a,b]=boundary.map(n=>v.env.anchors[n-1])
  v.start()
  v.position((a[0]+b[0])/2,(a[1]+b[1])/2)
  const answer=v.field.here()
  assert.deepEqual([...answer.choices].map(i=>i+1),boundary)
  names.forEach((name,i)=>assert(answer.text.includes(boundary[i]+'番の'+name)))
  assert.match(answer.text,/どちら/)
  v.advance(5500);assert.deepEqual(v.visits,[])
  v.el('options').children[boundary[0]-1].click()
  assert.deepEqual(v.manual,[boundary[0]])
  v.fix(boundary[1]);v.advance(5500)
  assert.deepEqual(v.visits,[boundary[1]])
  v.click('end')
}

// An old, inaccurate or interrupted watch never identifies a landmark.
// Defer a busy visit, then move on and check the latest fix before playing.
{
  const v=visit()
  v.start();assert(v.el('center').disabled)
  v.fix(pin,5,13000);assert.match(v.field.here().text,/絞り込めません/)
  v.fix(pin,30);assert.match(v.field.here().text,/絞り込めません/)
  assert(v.el('center').disabled)
  v.busy=true;v.fix(pin);v.advance(5500);assert.deepEqual(v.visits,[])
  v.fix(1);v.busy=false;v.advance(4750)
  assert.deepEqual(v.visits,[])
  v.advance(250);assert.deepEqual(v.visits,[1])
  assert.equal(v.centers,1,'GPS updates must not pull the camera back')
  v.hide(true);assert(!v.active.size&&v.el('center').disabled)
  assert.match(v.field.here().text,/確認できません/)
  v.hide(false);v.click('pause')
  v.watches[0].error({code:1});assert.equal(v.active.size,1)
  v.fix(pin);v.advance(5000);assert.deepEqual(v.visits,[1,pin])
  v.advance(7250);assert(v.el('center').disabled)
  assert.match(v.field.here().text,/絞り込めません/)
  v.position(-100,100)
  assert(v.el('away').open&&!v.tools&&!v.active.size&&!v.dot)
  assert.equal(v.field.here(),null)
  assert(!new URL(v.el('away-map').src).searchParams.has('origin'))
  v.click('away-close');assert(!v.el('away-map').src)
}

// A trail-side stop can satisfy the autoplay radius while a second pin
// is close enough that an explicit question needs clarification.
for(const action of ['choose','leave','stop']){
  const v=visit('?route=short')
  v.start()
  const p=v.env.gyoenTrails.get('short').areas[3]
  const position=()=>v.position(p.x+6,p.north-8,15)
  position()
  const answer=v.field.here()
  assert.equal(answer.choices.length,2)
  v.advance(5500)
  assert.deepEqual(v.visits,[])
  if(action==='choose'){
    v.field.mark(2)
    v.advance(5500)
    assert.deepEqual(v.visits,[])
    assert.match(v.el('state').textContent,/付近/)
  }else if(action==='leave'){
    v.fix(pin);v.advance(5500)
    assert.deepEqual(v.visits,[pin])
  }else{
    v.click('end');v.start()
    position();v.advance(5500)
    assert.deepEqual(v.visits,[3])
  }
  v.click('end')
}

for(const id of ['loop','short','south','reverse']){
  const v=visit('?route='+id),course=v.env.gyoenTrails.get(id)
  assert(course.legs.length)
  v.field.showTrail(id);assert.equal(v.watches.length,0)
  v.start();v.click('full')
  // A synthetic point 18 m from an observation and >20 m from its pin
  // demonstrates that the chosen course actually contributes to here().
  const number=['short','loop'].includes(id)?8:13
  const stop=course.areas[number],[x,y]=v.env.anchors[number-1]
  const scale=18/Math.hypot(stop.x-x,stop.north-y)
  const edge={x:stop.x+(stop.x-x)*scale,north:stop.north+(stop.north-y)*scale}
  assert(Math.hypot(edge.x-x,edge.north-y)>20)
  v.position(edge.x,edge.north)
  assert.equal(v.field.here().index,number-1)
  for(const i of course.order){
    const p=course.areas[i+1]
    v.position(p.x,p.north)
    assert.equal(v.field.here().index,i,id+' observation '+(i+1))
    v.click('center')
    assert(v.full)
  }
  v.field.showTrail(null)
  for(const i of course.order){v.fix(i+1);v.advance(5500)}
  assert.deepEqual(v.visits,[],id+' must not replay after switching')
  assert(v.full);v.click('full');assert(!v.full)
  assert.equal(v.watches.length,1)
  v.click('end');assert(!v.active.size)
  const sim=visit('?gps=sim&route='+id)
  sim.click('start');sim.click('full')
  sim.advance(course.legs.reduce((n,leg)=>n+leg.duration+15000,0))
  assert.deepEqual(sim.visits,[...course.order].map(i=>i+1),id)
  assert(sim.full&&!sim.watches.length)
  sim.click('end');assert(!sim.full)
}
{
  const sim=visit('?gps=sim')
  sim.el('auto').checked=true
  sim.click('start');sim.advance(count*16000)
  assert.deepEqual(sim.visits,[...sim.env.guide.stops].map(i=>i+1))
  sim.click('end')
}
console.log('Explicit location, uncertainty, dwell, changing fixes, course areas, fullscreen and simulation OK')
