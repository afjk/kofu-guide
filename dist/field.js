// A position has one source at a time. The simulator supplies geographic
// coordinates to the same conversion and arrival detector as watchPosition.
window.makeFieldGuide=function({map,busy,arrive,prime,stopAudio}){
  const en=window.guideLang==='en'
  const el=id=>document.getElementById(id)
  const modal=el('walk'), bar=el('walk-bar'), state=el('walk-state')
  const params=new URLSearchParams(location.search)
  const siteView=window.makeSiteView?.(map)
  const simulation=params.get('gps')==='sim'
  const away=el('walk-away')
  const accessMap=el('walk-away-map')
  el('walk-away-close').onclick=()=>away.close()
  away.addEventListener('close',()=>{
    if(!away.open)accessMap.removeAttribute('src')
  })
  el('walk-trial').hidden=!simulation
  el('walk-trial-help').hidden=!simulation
  const select=el('walk-stop'), chain=el('walk-auto'), pause=el('walk-pause')
  const precision=[...document.querySelectorAll('[data-accuracy]')]
  const offsetSelect=el('walk-offset'),choices=el('walk-choices')
  const courseSelect=el('walk-course')
  let course=null,stage=-1
  let detector=makeArrival(anchors),pendingChoice=null
  // Changing a map overlay must never request GPS. Preserve already-heard
  // stops if a visitor switches courses while using live positioning.
  const heard=new Set()
  function remember(index){
    pendingChoice=null
    detector.mark(index)
    heard.add(index)
  }
  function reset(){
    pendingChoice=null
    detector.reset()
    heard.clear()
  }
  function useAreas(route){
    detector=makeArrival(anchors,route?.areas||{})
    for(const index of heard)detector.mark(index)
  }
  function changeTrail(route){
    if(mode==='sim'&&route!==course)stop()
    if(mode==='live'){
      useAreas(route)
      offer()
    }
  }
  const trails=makeTrailPicker(map,gyoenTrails.get(params.get('route')),changeTrail)
  // The separate pin-offset test travels in straight lines between pins.
  const order=guide.stops
  const at=i=>({x:anchors[i][0],north:anchors[i][1]})
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.north-b.north)
  // Synthetic pin offsets are not directions for walking. Preserve the
  // east/west preview unless it overlaps a neighbour's auto-guide disk.
  function demoDirection(i){
    const {x,north}=at(i)
    const clearance=([dx,dn],r)=>Math.min(...anchors.map(([e,n],j)=>
      j===i?Infinity:Math.hypot(x+r*dx-e,north+r*dn-n)))
    const east=[1,0],west=[-1,0]
    const side=clearance(east,30)>clearance(west,30)?east:west
    if(clearance(side,10)>20&&clearance(side,30)>20)return side
    const score=v=>Math.min(clearance(v,10),clearance(v,30))
    return [side,[0,1],[0,-1]].sort((a,b)=>score(b)-score(a))[0]
  }
  let mode='',paused=false,picking=false,timer=null,watch=null,generation=0
  let fix=null,shown=null,lastTime=0,leg=null,target=-1,accuracy=5,draft=5
  let offset=10
  let autoWalk=false,quietSince=null,centerOnFix=false,problem=''
  let placedOption=null
  const buttons=[]
  for(const [index,p] of points.entries()){
    if(simulation){
      const option=document.createElement('option')
      option.value=String(index)
      option.textContent=(index+1)+(en?' · ':'　')+p.name
      select.append(option)
    }
    const button=document.createElement('button')
    button.textContent=(index+1)+' '+p.name
    button.hidden=true
    button.onclick=()=>{
      if(button.hidden||choices.hidden||!detector.nearby(fix,Date.now()).includes(index))return
      remember(index)
      quietSince=null
      arrive(index,true)
    }
    el('walk-options').append(button)
    buttons.push(button)
  }
  function offer(list=[]){
    const empty=list.length===0
    if(empty&&choices.hidden)return
    if(choices.hidden!==empty)choices.hidden=empty
    for(const [index,button] of buttons.entries()){
      const hidden=!list.includes(index)
      if(button.hidden!==hidden)button.hidden=hidden
    }
  }
  function write(node,text){
    if(node.textContent!==text)node.textContent=text
  }
  function message(s,warning=false){
    write(state,s)
    state.toggleAttribute('data-warning',warning)
  }
  function show(point){
    if(point!==shown){map.setLocation(point);shown=point}
    el('walk-center').disabled=paused||!detector.valid(point,Date.now())
    write(el('walk-quality'),Number.isFinite(point?.accuracy)?'±'+Math.ceil(point.accuracy)+' m':'')
  }
  function configure(){
    bar.hidden=!mode
    el('walk-open').hidden=!!mode
    write(el('walk-mode'),mode==='sim'?(en?'GPS demo':'GPSシミュレーション'):(en?'On-site guide':'現地ガイド'))
    el('walk-next').hidden=mode!=='sim'||picking
    el('walk-next').disabled=!!course&&paused
    el('walk-center').hidden=!mode
    if(!mode||paused||!shown)el('walk-center').disabled=true
    siteView?.configure(!!mode,paused)
    pause.hidden=picking
    pause.setAttribute('aria-label',paused?(en?'Resume':'再開'):(en?'Pause':'一時停止'))
    pause.setAttribute('aria-pressed',String(paused))
    pause.innerHTML=icon(paused?'play':'pause')
    el('walk-end').title=en?'End on-site guide':'現地ガイドを終了'
  }
  function chooseAccuracy(value){
    draft=value
    for(const b of precision)b.setAttribute('aria-pressed',String(+b.dataset.accuracy===draft))
  }
  function labelStart(){
    const route=gyoenTrails.get(courseSelect.value)
    const same=mode==='sim'&&!picking&&route===course&&
      (course||target===+select.value&&(target<0||offset===+offsetSelect.value))
    el('walk-pin-fields').hidden=!!route
    el('walk-route-note').hidden=!route
    el('walk-pick').hidden=!!route
    offsetSelect.disabled=+select.value===-1
    chain.disabled=!route&&(offsetSelect.disabled||+offsetSelect.value===30)
    if(chain.disabled)chain.checked=false
    el('walk-chain-label').hidden=chain.disabled
    el('walk-choice-hint').hidden=!chain.disabled
    write(el('walk-start-text'),en?
      (same?'Apply and continue':mode==='sim'?'Try these settings':'Start demo'):
      same?'設定を反映して続ける':mode==='sim'?'この設定で試す':'シミュレーション開始')
  }
  function simulationSettings(){
    const placed=mode==='sim'&&!course&&!picking&&target<0&&!!fix
    courseSelect.value=(mode==='sim'?course:trails.current)?.id||''
    if(placed&&!placedOption){
      placedOption=document.createElement('option')
      placedOption.value='-1'
      placedOption.textContent=en?'Point chosen on map':'地図で指定した位置'
      select.append(placedOption)
    }
    if(placedOption)placedOption.disabled=placedOption.hidden=!placed
    select.value=String(placed||target>=0?target:0)
    offsetSelect.value=String(offset)
    chooseAccuracy(accuracy)
    chain.checked=mode==='sim'?autoWalk:!!courseSelect.value
    el('walk-restart').hidden=mode!=='sim'
    labelStart()
  }
  function settings(){
    if(simulation)simulationSettings()
    write(el('walk-live'),mode==='live'?(en?'Refresh my location':'現在地を再取得'):(en?'Start with my location':'現在地を使って開始'))
    quietSince=null
    detector.clear()
    modal.showModal()
  }
  el('walk-open').onclick=el('walk-settings').onclick=settings
  el('walk-dismiss').onclick=()=>modal.close()
  modal.addEventListener('close',()=>{lastTime=Date.now()})

  function unwatch(){
    generation++
    if(watch!==null)navigator.geolocation.clearWatch(watch)
    watch=null
  }
  function halt(){
    unwatch()
    offer()
    clearInterval(timer)
    timer=null
    map.pickLocation(null)
    quietSince=null
    detector.clear()
    stopAudio()
  }
  function stop(){
    halt()
    reset()
    mode='';leg=fix=course=null;target=stage=-1;paused=picking=autoWalk=false
    problem='';accuracy=5;offset=10
    show(null)
    configure()
  }
  function begin(next,restart=false,route=null){
    halt()
    if(mode!==next||restart||course!==route){
      course=route
      // Live fixes and path simulations use the same trail-side stops.
      // The independent 10/30 m tests still exercise raw pin offsets.
      if(mode!==next||restart)reset()
      useAreas(next==='live'?trails.current:course)
      fix=null;target=stage=-1;leg=null
      show(null)
    }
    mode=next
    problem='';picking=paused=false
    lastTime=Date.now()
    if(modal.open)modal.close()
    prime()
    configure()
  }
  function receive(longitude,latitude,precision,time){
    const xy=GyoenGeo.toLocal(longitude,latitude)
    // A fix outside the region must not be clamped to an edge pin.
    fix={x:xy?.[0]??-1,north:xy?.[1]??-1,accuracy:precision,time}
    if(mode==='live')fix.offSite=GyoenGeo.isOffSite(longitude,latitude,precision)
  }
  function simulated(point,now){
    const [lon,lat]=GyoenGeo.toGPS(point.x,point.north)
    receive(lon,lat,accuracy,now)
  }
  function advance(now){
    const delta=Math.max(0,Math.min(now-lastTime,500))
    if(leg){
      leg.elapsed+=delta
      const ms=leg.segment?.duration??4000
      const k=ms>0?Math.min(1,leg.elapsed/ms):1
      const {from,to}=leg
      simulated(leg.segment?leg.segment.sample(k):
        {x:from.x+(to.x-from.x)*k,north:from.north+(to.north-from.north)*k},now)
      if(k===1)leg=null
    }else if(fix){
      fix.accuracy=accuracy
      // Generate a fresh stationary fix without re-laying out the pins.
      fix.time=now
    }
  }
  function tick(){
    const now=Date.now()
    if(!mode||paused||picking||document.hidden||modal.open||trails.open){
      lastTime=now
      detector.clear()
      quietSince=null
      return
    }
    if(mode==='sim')advance(now)
    lastTime=now
    if(!fix){message(problem||(en?'Locating you…':'現在地を取得中…'),!!problem);return}
    // A route can have one eligible autoplay zone but two plausible answers
    // to "here". Wait only while the same two choices are still nearby.
    if(pendingChoice){
      const pair=detector.locate(fix,now).choices
      if(!pair||pair.some((n,i)=>n!==pendingChoice[i]))pendingChoice=null
      else{
        show(fix)
        offer(pair)
        return message(en?'Choose a nearby stop':'聞きたい場所を選べます')
      }
    }
    if(course&&(leg||target<0)){
      offer()
      show(fix)
      if(leg){
        const destination=target<0?course.to:points[target].name
        return message(en?'To '+destination:destination+'へ移動中')
      }
      el('walk-next').disabled=true
      autoWalk=false
      return message(en?'At '+course.to:course.to+'に着きました')
    }
    const occupied=busy()
    const r=detector.update(fix,now,occupied)
    const name=points[r.index]?.name
    const stale=r.state==='stale',outside=r.state==='outside'
    // Load the fixed garden map only after discarding a confirmed off-site fix.
    // The directions links also specify only destinations, never a GPS origin.
    if(outside&&fix.offSite){
      stop()
      away.showModal()
      accessMap.hidden=navigator.onLine===false
      if(!accessMap.hidden)accessMap.src='https://www.google.com/maps?q=35.66535,138.57105&hl='+(en?'en':'ja')+'&z=15&output=embed'
      return
    }
    show(stale||outside?null:fix)
    const nearby=!leg&&['far','ambiguous','visited'].includes(r.state)?detector.nearby(fix,now):[]
    offer(r.state==='visited'?(autoWalk?[]:nearby.filter(i=>i!==r.index)):nearby)
    if(centerOnFix&&!el('walk-center').disabled){
      map.centerLocation()
      centerOnFix=false
    }
    if(r.state!=='visited'||occupied||leg)quietSince=null
    if(stale)return message(en?'Waiting for GPS':'位置情報の更新待ち',true)
    if(outside)return message(en?'Checking location…':'現在地を確認中…')
    if(r.state==='poor')return message(en?'Waiting for better GPS':'精度不足で案内を保留中',true)
    if(leg&&(r.index!==target||r.state!=='dwell'))return message(en?'To '+points[target].name:points[target].name+'の周辺を再現中')
    if(r.state==='ambiguous')return message(en?'Choose a nearby stop':'聞きたい場所を選べます')
    if(r.state==='far'){
      if(mode==='sim'&&!course&&target>=0)return message(en?offset+' m from '+points[target].name:points[target].name+'から'+offset+' m（仮）')
      return message(nearby.length?(en?'Choose a nearby stop':'近くの見どころを選べます'):(en?'Tap a map number':'地図の番号から聞けます'))
    }
    if(r.state==='dwell')return message(en?name+' in '+r.seconds+' s':name+'　案内まで '+r.seconds+'秒')
    if(r.state==='busy')return message(en?name+' · Waiting':name+'　案内のタイミングを待っています')
    if(r.state==='arrive'){
      heard.add(r.index)
      message(en?name:name+'の案内')
      arrive(r.index)
      return
    }
    message(en?'Near '+name:name+' 付近')
    if(course&&stage===course.legs.length-1){
      el('walk-next').disabled=true
      autoWalk=false
      return message(en?'At '+name:name+'に着きました')
    }
    if(mode==='sim'&&autoWalk&&!occupied&&!leg&&target===r.index){
      const next=course?course.legs[stage+1]?.index:order[order.indexOf(target)+1]
      if(next===undefined){autoWalk=false;return}
      if(quietSince===null)quietSince=now
      const remaining=5-Math.floor((now-quietSince)/1000)
      if(remaining<=0)nextStop()
      else{
        const destination=points[next]?.name||course.to
        message(en?destination+' in '+remaining+' s':destination+'へ　あと '+remaining+'秒')
      }
    }
  }
  function run(){
    lastTime=Date.now()
    timer=setInterval(tick,250)
    tick()
  }
  function travel(index,restart=false){
    begin('sim',restart)
    centerOnFix=false
    const [dx,dn]=demoDirection(index),to=at(index)
    to.x+=dx*offset
    to.north+=dn*offset
    const from=fix&&distance(fix,to)>1?{...fix}:{x:to.x+dx*46,north:to.north+dn*46}
    target=index
    leg={from,to,elapsed:0}
    map.frameTrip(from,to)
    run()
  }
  function stepRoute(route,n,restart=false){
    const segment=route.legs[n]
    if(!segment)return
    begin('sim',restart,route)
    stage=n
    target=segment.index
    leg={segment,elapsed:0}
    centerOnFix=false
    if(route!==trails.current)trails.display(route)
    map.frameTrip(segment.path[0],segment.path.at(-1),segment.path)
    run()
  }
  function applySettings(restart){
    const route=gyoenTrails.get(courseSelect.value)
    accuracy=draft
    if(route){
      autoWalk=chain.checked
      if(route!==course||restart)return stepRoute(route,0,restart)
      begin('sim',false,route)
      run()
      return
    }
    if(trails.current)trails.display(null)
    const index=+select.value
    const previousOffset=offset
    offset=+offsetSelect.value===30?30:10
    autoWalk=chain.checked&&index>=0&&offset===10
    if(mode==='sim'&&!course&&!picking&&target===index&&(index<0||(!restart&&offset===previousOffset))){
      begin('sim')
      if(restart)reset()
      if(fix)simulated(fix,Date.now())
      run()
    }else travel(index,restart)
  }
  function nextStop(){
    if(course){
      if(leg){
        leg.elapsed=leg.segment.duration
        paused=false
        configure()
        return tick()
      }
      return stepRoute(course,stage+1)
    }
    const current=target<0&&fix?order.reduce((i,j)=>distance(fix,at(i))<distance(fix,at(j))?i:j):target
    const next=order[(order.indexOf(current)+1)%order.length]
    travel(next)
  }
  function place(point){
    if(!point){
      message(en?'Tap the terrain':'地形の上をタップしてください',true)
      map.pickLocation(place)
      return
    }
    picking=false
    simulated(point,Date.now())
    configure()
    run()
  }
  function pickStop(){
    if(trails.current)trails.display(null)
    begin('sim')
    picking=true;autoWalk=false;accuracy=draft;centerOnFix=false
    target=-1;leg=fix=null
    show(null)
    configure()
    message(en?'Tap terrain or a map number':'地形か番号をタップして指定')
    map.pickLocation(place)
  }
  function live(){
    begin('live')
    target=-1;leg=fix=null;autoWalk=false;centerOnFix=true
    show(null)
    const version=generation
    function onFix(position){
      if(generation!==version||document.hidden)return
      if(fix&&position.timestamp<fix.time)return
      const c=position.coords
      receive(c.longitude,c.latitude,c.accuracy,position.timestamp)
      problem=''
      tick()
    }
    function onError(error){
      if(generation!==version)return
      fix=pendingChoice=null;show(null);detector.clear();offer()
      problem=en?
        (error.code===1?'Allow location access':error.code===2?'Location unavailable':'Trying GPS again…'):
        error.code===1?'位置情報の許可が必要です':
        error.code===2?'現在地を取得できません':'現在地を再取得中…'
      message(problem,true)
      if(error.code===1){halt();paused=true;configure()}
    }
    run()
    try{
      if(!navigator.geolocation)throw Error('Geolocation unavailable')
      const id=navigator.geolocation.watchPosition(onFix,onError,
        {enableHighAccuracy:true,maximumAge:0,timeout:15000})
      if(generation===version)watch=id
      else navigator.geolocation.clearWatch(id)
    }catch{
      halt();paused=true;configure()
      message(en?'Location unavailable on this device':'この環境では位置情報を使えません',true)
    }
  }
  el('walk-live').onclick=live
  el('walk-center').onclick=()=>{
    if(!paused&&!document.hidden&&detector.valid(shown,Date.now()))map.centerLocation()
  }
  function suspend(){
    if(!mode||paused)return
    if(picking){stop();return}
    halt()
    paused=true
    if(mode==='live'){fix=null;show(null)}
    configure()
    message(en?'Paused':'一時停止中')
  }
  pause.onclick=()=>{
    if(!paused)suspend()
    else if(mode==='live')live()
    else{begin('sim',false,course);run()}
  }
  el('walk-end').onclick=stop
  document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()})
  window.addEventListener('pagehide',stop)
  if(simulation){
    for(const b of precision)b.onclick=()=>chooseAccuracy(+b.dataset.accuracy)
    offsetSelect.onchange=select.onchange=labelStart
    courseSelect.onchange=()=>{chain.checked=!!courseSelect.value;labelStart()}
    el('walk-start').onclick=()=>applySettings(false)
    el('walk-restart').onclick=()=>applySettings(true)
    el('walk-next').onclick=nextStop
    el('walk-pick').onclick=pickStop
    settings()
    const pin=Number(params.get('pin'))
    if(Number.isInteger(pin)&&pin>=1&&pin<=points.length)select.value=String(pin-1)
    if(params.get('offset')==='30')offsetSelect.value='30'
    labelStart()
  }
  return {
    stop,
    here(){
      if(!mode)return null
      if(paused||picking||document.hidden||!fix)
        return {text:en?'I can’t locate you yet. Check the GPS status in the on-site guide.':'現在地を確認できません。現地ガイドの測位状況をご確認ください。'}
      const result=detector.locate(fix,Date.now())
      if(result.error){
        if(result.error==='far')return {text:en?'There are no guide stops nearby. Try asking about a number on the map.':'この付近には登録された見どころがありません。地図の番号を指定して聞けます。'}
        return {text:en?'I can’t pinpoint your location. Please ask again when the GPS signal improves.':'今は位置を絞り込めません。測位が安定してから、もう一度聞いてみてください。'}
      }
      const name=i=>en?'stop '+(i+1)+', '+points[i].name:(i+1)+'番の'+points[i].name
      if(result.choices){
        pendingChoice=result.choices
        detector.clear()
        quietSince=null
        offer(pendingChoice)
        return {choices:pendingChoice,text:en?
          'You’re near '+pendingChoice.map(name).join(' and ')+'. Which one would you like to hear about?':
          pendingChoice.map(name).join('と')+'が近くにあります。どちらを聞きますか？'}
      }
      if(result.near!=null)return {text:en?
        'You’re near '+name(result.near)+'. I can’t tell exactly where you are.':
        '近くに'+name(result.near)+'があります。今いる場所までは特定できません。'}
      remember(result.index)
      return result
    },
    showTrail(id){
      const route=gyoenTrails.get(id)
      changeTrail(route)
      trails.display(route,true)
    },
    mark(index){if(mode)remember(index)},
    reset
  }
}
