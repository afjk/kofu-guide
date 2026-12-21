// Real terrain data, trail geometry and handlers. Only replace DOM, renderer,
// time and the physical orientation sensor. No hardware permissions are used.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createContext,runInContext} from 'node:vm'

const read=file=>readFileSync(new URL('../dist/'+file,import.meta.url))
const nodes=new Map(),frames=new Set(),timers=new Map()
class Element extends EventTarget{
  attrs={}
  children=[]
  flags=new Set()
  classList={contains:key=>this.flags.has(key),toggle:(key,on)=>on?this.flags.add(key):this.flags.delete(key),
    add:key=>this.flags.add(key),remove:key=>this.flags.delete(key)}
  style={setProperty(key,value){this[key]=value}}
  set id(id){nodes.set(id,this);this.key=id}
  get id(){return this.key}
  setAttribute(k,v){this.attrs[k]=String(v)}
  getAttribute(k){return this.attrs[k]}
  removeAttribute(k){delete this.attrs[k]}
  append(...children){this.children.push(...children)}
  get lastElementChild(){return this.children.at(-1)}
  getBoundingClientRect(){return !this.hidden&&this.box||{left:0,top:0,width:0}}
  querySelector(selector){return selector.startsWith('#')?nodes.get(selector.slice(1)):new Element()}
}
for(const [tag,id] of read('index.html').toString().matchAll(/<[^<>]*\bid="([^"]+)"[^<>]*>/g)){
  const node=new Element()
  node.id=id
  node.hidden=/\bhidden\b/.test(tag)
}
function get(id){assert(nodes.has(id),'missing #'+id);return nodes.get(id)}
const doc=Object.assign(new EventTarget(),{
  body:new Element(),createElement:()=>new Element(),getElementById:get,
  querySelector:()=>null,querySelectorAll:()=>[]
})
const sensor=new EventTarget()
let view,scale,resized,permissionCalls=0
const screen={orientation:Object.assign(new EventTarget(),{angle:0})}
const ctx=createContext({
  screen,URLSearchParams,performance,document:doc,devicePixelRatio:3,
  location:{search:'?gps=sim'},matchMedia:()=>({matches:true}),
  groundRenderer:()=> (terrain,v,w,h,s)=>{view={...v};scale=s},
  gardenObjects:()=>({paint(){}}),
  fetch:async file=>({ok:true,arrayBuffer:()=>Uint8Array.from(read(file)).buffer}),
  Image:class{async decode(){}},ResizeObserver:class{observe(){resized()}constructor(fn){resized=fn}},
  requestAnimationFrame:fn=>{frames.add(fn);return fn},cancelAnimationFrame:fn=>frames.delete(fn),
  setTimeout:(fn,ms)=>{timers.set(fn,ms);return fn},clearTimeout:fn=>timers.delete(fn),
  addEventListener:sensor.addEventListener.bind(sensor),removeEventListener:sensor.removeEventListener.bind(sensor),
  DeviceOrientationEvent:{requestPermission:async()=>{permissionCalls++;return 'granted'}}
})
ctx.window=ctx
for(const name of ['points','dialogue','trail-paths','trails','terrain','site-view']){
  runInContext(read(name+'.js').toString(),ctx,{filename:name+'.js'})
}
function flush(){
  while(frames.size){const [fn]=frames;frames.delete(fn);fn(performance.now())}
}
const viewport=Object.assign(get('map'),{clientWidth:393,clientHeight:310})
const map=ctx.makeMap(viewport,()=>{},()=>{})
const site=ctx.makeSiteView(map)
const compass=get('walk-heading'),cone=get('location-heading'),expand=get('walk-full')
const reading=(fields,type='deviceorientation')=>sensor.dispatchEvent(Object.assign(new Event(type),fields))
const angle=()=>parseFloat(cone.style.transform.slice(7))
const full=()=>doc.body.classList.contains('site-full')
const group=get('site-tools')
assert(group.hidden)
assert.equal(group.children[0],get('walk-center'))
assert.equal(get('walk-center').lastElementChild.textContent,'現在地')
map.setTrail(ctx.gyoenTrails.get('loop').path)
assert.equal(permissionCalls,0)
site.configure(true,false)
assert(!group.hidden)
const [x,north]=ctx.anchors[0]
map.setLocation({x,north,accuracy:8})
map.centerLocation() // Before the grid has downloaded.
await new Promise(resolve=>setImmediate(resolve))
flush()
assert.equal(get('map-status').textContent,'')
function centered(point){
  assert(Math.abs(view.x-point.x)<1e-6&&Math.abs(view.z+point.north)<1e-6)
  assert(Math.abs(view.tilt-1.37)<1e-6)
  assert(Math.abs(Math.min(viewport.clientWidth,viewport.clientHeight)/scale-110)<1e-6)
  assert.equal(get('location-marker').hidden,false)
}
centered({x,north})
const yaw=view.yaw
// Retain the yaw the visitor chose. GPS updates alone never move the camera.
map.setLocation({x:x+9,north,accuracy:7})
flush()
centered({x,north})
assert.equal(permissionCalls,0)
assert(cone.hidden)
await compass.onclick()
assert.equal(permissionCalls,1)
reading({alpha:22,absolute:false})
assert(cone.hidden,'relative orientation must not masquerade as north')
reading({webkitCompassHeading:0,webkitCompassAccuracy:10,absolute:true,alpha:60})
assert(!cone.hidden)
assert.equal(compass.lastElementChild.textContent,'北')
assert(Math.abs(angle()-Math.atan2(Math.sin(yaw),Math.sin(view.tilt)*Math.cos(yaw)))<1e-6)
map.north()
flush()
assert(Math.abs(angle())<1e-6)
reading({webkitCompassHeading:90,webkitCompassAccuracy:8})
assert(Math.abs(angle()-Math.PI/2)<1e-6)
screen.orientation.angle=90
screen.orientation.dispatchEvent(new Event('change'))
assert.equal(compass.lastElementChild.textContent,'南')
reading({webkitCompassHeading:90,webkitCompassAccuracy:-1})
assert(cone.hidden)
reading({alpha:90,absolute:true},'deviceorientationabsolute')
assert(!cone.hidden&&Math.abs(angle())<1e-6)
reading({alpha:null,absolute:true},'deviceorientationabsolute')
assert(cone.hidden)
reading({alpha:0,absolute:true})
reading({alpha:400,absolute:true})
assert(cone.hidden)
for(const [i,dir] of ['北','北東','東','南東','南','南西','西','北西'].entries()){
  reading({webkitCompassHeading:(i*45+270)%360})
  assert.equal(compass.lastElementChild.textContent,dir)
}
expand.onclick()
assert(full()&&!cone.hidden)
doc.dispatchEvent(Object.assign(new Event('keydown'),{key:'Escape'}))
assert(!full())
const stale=[...timers.keys()].find(fn=>timers.get(fn)===6000)
stale()
assert(cone.hidden)
reading({webkitCompassHeading:50})
assert(cone.hidden)
ctx.DeviceOrientationEvent.requestPermission=async()=>'denied'
await compass.onclick()
assert.equal(compass.getAttribute('aria-pressed'),'false')
let grant
ctx.DeviceOrientationEvent.requestPermission=()=>new Promise(resolve=>{grant=resolve})
const waiting=compass.onclick()
site.configure(true,true)
grant('granted')
await waiting
reading({webkitCompassHeading:50})
assert(compass.disabled&&cone.hidden)
site.configure(true,false)
ctx.DeviceOrientationEvent.requestPermission=async()=>'granted'
await compass.onclick()
reading({webkitCompassHeading:80})
assert(!cone.hidden)
doc.hidden=true
doc.dispatchEvent(new Event('visibilitychange'))
assert(cone.hidden)
doc.hidden=false
reading({webkitCompassHeading:40})
assert(cone.hidden)
for(const id of ['loop','short','south','reverse']){
  const route=ctx.gyoenTrails.get(id)
  map.setTrail(route.path,true)
  flush()
  for(const [width,height] of [[393,310],[844,240]]){
    expand.onclick()
    assert(full())
    Object.assign(viewport,{clientWidth:width,clientHeight:height})
    resized()
    flush()
    const before=view.yaw
    for(const area of Object.values(route.areas)){
      map.setLocation({...area,accuracy:5})
      map.centerLocation()
      flush()
      centered(area)
      assert.equal(view.yaw,before)
      assert(full())
    }
    expand.onclick()
    assert(!full())
  }
}
// Exercise overlap avoidance by placing each actual on-map control over a pin.
map.setTrail([])
map.setLocation(null)
map.overview()
flush()
assert(get('location-marker').hidden)
const pin=get('pins').children.find(node=>!node.hidden&&node.style.transform)
const [,px,py]=pin.style.transform.match(/translate3d\(([-.\d]+)px,([-.\d]+)px/)
group.box={left:0,right:+px+5,width:+px+5,top:+py-35,bottom:+py+35}
map.refreshControls()
flush()
assert(+px+parseFloat(pin.style['--dx'])>=group.box.right+14)
expand.onclick()
assert(full())
site.configure(false,false)
assert(!full()&&group.hidden&&cone.hidden)
console.log('Field map and all four routes, portrait/landscape, compass opt-in, stale/invalid readings, pause and fullscreen exit OK')
