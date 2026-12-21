// Paths and stops are on mapped paths, independent of the landmark pins.
// Retain the actual path between stops for terrain projection and simulated GPS.
window.gyoenTrails=(()=>{
 const en=window.guideLang==='en'
 const specs=en?{
  loop:{name:'Castle Town Walk',badge:'Town',from:'Yamanote Gate',to:'Hanakoji',
   description:'From Koshu Yume Koji north of the station, cross the railway at Sakuramachi. Visit Inari Turret and the Keep Platform, then cross Yuki Bridge to Hanakoji.'},
  short:{name:'Kofu Castle Stone Walls',badge:'Stone walls',from:'Uchimatsukage Gate',to:'Inari Turret',
   description:'Climb the stone steps from the Second Bailey to the Main Bailey. Enjoy the view from the Keep Platform, then pass the Gunpowder Store Site on the way to Inari Turret.'},
  south:{name:'Castle to Hanakoji',badge:'Hanakoji',from:'Kaji Bailey Gate',to:'Hanakoji',
   description:'Pass through Kaji Bailey and the Sukiya Turret Site. Cross Yuki Bridge to Kofu Kameyaza and the street of townhouses.'},
  reverse:{name:'Hanakoji to the Castle',badge:'Castle',from:'Hanakoji',to:'Kaji Bailey Gate',
   description:'From the townhouses, head to Kofu Kameyaza. Cross Yuki Bridge, then pass the Sukiya Turret Site on the way to Kaji Bailey.'}
 }:{
  loop:{name:'城下町をひと巡り',badge:'城下町',from:'山手御門',to:'花小路',
   description:'駅の北の甲州夢小路から桜町道踏切を渡り、稲荷櫓と天守台へ。遊亀橋を渡って花小路まで歩きます。'},
  short:{name:'甲府城の石垣めぐり',badge:'石垣めぐり',from:'内松陰門',to:'稲荷櫓',
   description:'二の丸から石段を上がって本丸へ。天守台からの眺めを楽しみ、煙硝蔵跡を経て稲荷櫓へ向かいます。'},
  south:{name:'お城と花小路',badge:'花小路',from:'鍛冶曲輪門',to:'花小路',
   description:'鍛冶曲輪と数寄屋櫓跡を巡り、遊亀橋を渡ってこうふ亀屋座と町家の並ぶ通りへ。'},
  reverse:{name:'花小路からお城へ',badge:'花小路発',from:'花小路',to:'鍛冶曲輪門',
   description:'町家の並ぶ通りからこうふ亀屋座へ。遊亀橋を渡り、数寄屋櫓跡を経て鍛冶曲輪に向かいます。'}
 }
 const distance=(a,b)=>Math.hypot(b.x-a.x,b.north-a.north)
 function leg(path,index){
  let length=0
  const steps=path.map((p,i)=>i?(length+=distance(path[i-1],p)):0)
  function sample(t){
   if(t<=0||!length)return path[0]
   if(t>=1)return path.at(-1)
   const metres=t*length,i=steps.findIndex(s=>s>=metres)
   const a=path[i-1],b=path[i],u=(metres-steps[i-1])/(steps[i]-steps[i-1])
   return {x:a.x+u*(b.x-a.x),north:a.north+u*(b.north-a.north)}
  }
  return {path,index,length,sample,duration:Math.max(1200,Math.min(12000,length*35))}
 }
 function build({id,path:raw,stops}){
  const path=raw.map(([x,north])=>({x,north}))
  const areas={},legs=[]
  let first=0
  for(const [number,vertex] of stops){
   areas[number]={...path[vertex],radius:20}
   legs.push(leg(path.slice(first,vertex+1),number-1))
   first=vertex
  }
  if(first<path.length-1)legs.push(leg(path.slice(first),-1))
  const metres=legs.reduce((s,p)=>s+p.length,0)
  const label=(en?'':'約')+(metres/1000).toFixed(1)+' km'
  const minutes=Math.ceil(metres/50)
  return {id,...specs[id],path,legs,areas,metres,label,minutes,order:stops.map(([n])=>n-1)}
 }
 const courses=gyoenPaths.map(build),south=gyoenPaths.find(c=>c.id==='south')
 courses.push(build({id:'reverse',path:[...south.path].reverse(),
   stops:[...south.stops].reverse().map(([n,i])=>[n,south.path.length-1-i])}))
 const get=id=>courses.find(c=>c.id===id)||null
 return {get,courses,current:null}
})()

// Selecting a line is independent of permission to use location or a microphone.
window.makeTrailPicker=function(map,selected,onChange){
 const en=window.guideLang==='en'
 const by=id=>document.getElementById(id)
 const dialog=by('trails'),open=by('trail-open'),options=by('trail-options')
 const list=by('list'),buttons=[...list.children],pins=[...by('pins').children]
 const items=new Map()
 const icon=(c)=>{
   // Use the same vectors as the map. Retain north-up orientation here.
   const path=c.path.map(({x,north})=>x+','+(640-north)).join(' ')
   const border=landscape.park.map(p=>p.join(',')).join(' ')
   const a=c.path[0]
   return '<svg class="course-mini" viewBox="80 40 560 560" aria-hidden="true"><polygon points="'+border+'"/><polyline points="'+path+'"/><circle cx="'+a.x+'" cy="'+(640-a.north)+'" r="25"/></svg>'
 }
 const routeEnds=c=>c.from===c.to?(en?'Loop from '+c.from:c.from+'発着'):c.from+' → '+c.to
 const format=c=>en?c.label+' · about '+c.minutes+' min':c.label+' ・ 約'+c.minutes+'分'
 const {get}=gyoenTrails
 const summary=c=>icon(c)+'<span class="trail-text"><b>'+c.name+'</b><span class="trail-length">'+format(c)+'</span><span class="trail-ends">'+routeEnds(c)+'</span><small>'+c.description+'</small></span>'
 for(const c of [get('short'),get('south'),get('loop')]){
   const multi=c.id==='south'
   const box=document.createElement(multi?'div':'button')
   box.className='trail-option'
   box.innerHTML=summary(c)
   options.append(box)
   const actions=document.createElement('div')
   if(multi){
     actions.className='course-ends'
     box.append(actions)
     box.querySelector('.trail-ends').textContent=c.from+' ⇄ '+c.to
   }
   for(const item of multi?[c,get('reverse')]:[c]){
     const b=multi?document.createElement('button'):box
     if(multi){b.textContent=en?'From '+item.from:item.from+'から';actions.append(b)}
     b.type='button';b.id='trail-'+item.id
     b.onclick=()=>choose(item)
     b.setAttribute('aria-pressed','false')
     items.set(item,b)
   }
 }
 function display(course,fit=false){
   gyoenTrails.current=course
   const enabled=!!course
   open.toggleAttribute('data-active',enabled)
   open.setAttribute('aria-label',en?
     (course?'Change route from '+course.name:'Choose a walking route'):
     course?course.name+'の散策ルートを変更':'散策ルートを選ぶ')
   by('trail-label').textContent=course?course.badge:(en?'Routes':'散策ルート')
   for(const [item,b] of items)b.setAttribute('aria-pressed',String(item===course))
   by('trail-clear').hidden=!enabled
   by('starters').hidden=enabled
   by('course-info').hidden=!enabled
   by('spot-title').textContent=enabled?(en?'Route stops':'ルート順の見どころ'):(en?'Places':'ガイド地点')
   by('spot-count').textContent=en?(enabled?course.order.length:points.length)+' stops':enabled?course.order.length+'か所':'全'+points.length+'か所'
   list.toggleAttribute('data-routed',enabled)
   const order=course?.order||[]
   const rest=buttons.map((_,i)=>i).filter(i=>!order.includes(i))
   for(const [i,b] of buttons.entries()){
     b.classList.toggle('on-trail',order.includes(i))
     pins[i].classList.toggle('off-trail',enabled&&!order.includes(i))
     pins[i].classList.toggle('origin-pin',enabled&&course.from===course.to&&i===order[0])
   }
   list.replaceChildren(...order.map(i=>buttons[i]))
   if(course){
     by('course-name').textContent=course.name
     by('course-time').textContent=routeEnds(course)+(en?' · ':'　')+format(course)
     const other=document.createElement('span')
     other.className='more-spots'
     other.textContent=en?'Other places':'ほかの見どころ'
     list.append(other)
   }
   list.append(...rest.map(i=>buttons[i]))
   by('cover').scrollTop=0
   const url=new URL(location.href)
   if(course)url.searchParams.set('route',course.id)
   else url.searchParams.delete('route')
   if(url.href!==location.href)try{history.replaceState(history.state,'',url)}catch{}
   map.setTrail(course?.path,fit)
 }
 function choose(c){
   dialog.close()
   onChange(c)
   if(!by('chat').hidden)by('all').click()
   display(c,true)
 }
 open.onclick=()=>{dialog.showModal();dialog.scrollTop=0}
 by('trail-dismiss').onclick=()=>dialog.close()
 by('trail-clear').onclick=()=>choose(null)
 if(selected)display(selected,true)
 return {display,get current(){return gyoenTrails.current},get open(){return dialog.open}}
}
