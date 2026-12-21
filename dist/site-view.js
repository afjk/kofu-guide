// Site controls own only the orientation subscription, never GPS or audio.
window.makeSiteView=function(map){
  const en=window.guideLang==='en'
  const fullTitle=en?'Show full-screen map':'地図を全画面表示',fullLabel=en?'Full':'全画面'
  const headingTitle=en?'Show device heading':'方位を表示',headingLabel=en?'Compass':'方位'
  const directions=en?['N','NE','E','SE','S','SW','W','NW']:['北','北東','東','南東','南','南西','西','北西']
  const el=id=>document.getElementById(id)
  const group=document.createElement('div'),notice=document.createElement('div')
  group.id='site-tools'
  group.hidden=true
  group.setAttribute('role','group')
  group.setAttribute('aria-label',en?'On-site map controls':'現地の地図操作')
  notice.id='site-notice'
  notice.setAttribute('role','status')
  const center=el('walk-center')
  center.title=en?'Zoom to my location':'現在地と周辺を拡大'
  center.setAttribute('aria-label',center.title)
  function button(b,label){
    const text=document.createElement('span')
    text.textContent=label
    b.append(text)
    group.append(b)
    return b
  }
  button(center,en?'Locate':'現在地')
  function toggle(id,title,path,label){
    const b=document.createElement('button')
    b.id=id
    b.title=title
    b.setAttribute('aria-label',title)
    b.setAttribute('aria-pressed','false')
    b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>'
    return button(b,label)
  }
  const compass=toggle('walk-heading',headingTitle,'M12 2 21 21 12 16 3 21Z',headingLabel)
  const expand=toggle('walk-full',fullTitle,'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',fullLabel)
  el('map').append(group,notice)
  let full=false,enabled=false,revision=0,expiry,noticeTimer,bearing=null
  function message(text){
    clearTimeout(noticeTimer)
    notice.textContent=text
    if(text)noticeTimer=setTimeout(()=>{notice.textContent=''},4200)
  }
  function presentation(on){
    full=on
    document.body.classList.toggle('site-full',on)
    expand.setAttribute('aria-pressed',String(on))
    expand.title=on?(en?'Back to guide':'案内欄に戻る'):fullTitle
    expand.setAttribute('aria-label',expand.title)
    expand.lastElementChild.textContent=on?(en?'Back':'戻る'):fullLabel
  }
  expand.onclick=()=>presentation(!full)
  document.addEventListener('keydown',e=>{
    if(full&&e.key==='Escape'&&!document.querySelector('dialog[open]'))presentation(false)
  })
  function off(reason=''){
    revision++
    enabled=false
    bearing=null
    clearTimeout(expiry)
    window.removeEventListener('deviceorientation',sample)
    window.removeEventListener('deviceorientationabsolute',sample)
    window.screen?.orientation?.removeEventListener?.('change',orient)
    window.removeEventListener('orientationchange',orient)
    map.setHeading(null)
    compass.setAttribute('aria-pressed','false')
    compass.lastElementChild.textContent=headingLabel
    compass.setAttribute('aria-label',headingTitle)
    message(reason)
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&enabled)off()})
  function orient(){
    if(!enabled||document.hidden||bearing===null)return
    // The top of the visible screen can differ from the top of the device.
    const angle=window.screen?.orientation?.angle??window.orientation??0
    const heading=(bearing+angle+360)%360
    map.setHeading(heading)
    const direction=directions[Math.round(heading/45)%8]
    if(compass.lastElementChild.textContent!==direction){
      compass.lastElementChild.textContent=direction
      compass.setAttribute('aria-label',en?'Heading '+direction+'. Tap to hide.':'方位 '+direction+'、表示を終了')
    }
  }
  function sample(event){
    if(!enabled||document.hidden)return
    // Relative alpha events can be interleaved with absolute ones on Android.
    const apple=event.webkitCompassHeading!=null
    if(!apple&&!event.absolute&&event.type!=='deviceorientationabsolute')return
    const value=apple?event.webkitCompassHeading:event.alpha
    if(!Number.isFinite(value)||value<0||value>360||apple&&event.webkitCompassAccuracy<0){
      bearing=null
      map.setHeading(null)
      compass.lastElementChild.textContent=en?'Adjust':'調整中'
      compass.setAttribute('aria-label',en?'Calibrating the compass':'方位を調整中')
      return
    }
    bearing=apple?value:360-value
    orient()
    clearTimeout(expiry)
    expiry=setTimeout(()=>off(en?'Heading updates stopped. Tap Compass to try again.':'方位の更新が止まりました。もう一度「方位」を押してください。'),6000)
  }
  compass.onclick=async()=>{
    if(enabled)return off()
    if(group.hidden||compass.disabled||document.hidden)return
    const sensor=window.DeviceOrientationEvent
    if(!sensor)return message(en?'This device cannot show a compass heading.':'この端末では方位を取得できません。')
    const token=++revision
    enabled=true
    compass.setAttribute('aria-pressed','true')
    compass.lastElementChild.textContent=en?'Wait':'取得中'
    try{
      const result=typeof sensor.requestPermission==='function'?await sensor.requestPermission():'granted'
      if(token!==revision)return
      if(result!=='granted')return off(en?'Allow compass access to show your heading.':'端末の向きを表示するには方位の許可が必要です。')
      window.addEventListener('deviceorientationabsolute',sample)
      window.addEventListener('deviceorientation',sample)
      window.screen?.orientation?.addEventListener?.('change',orient)
      window.addEventListener('orientationchange',orient)
      message(en?'Hold your device flat. The blue fan shows roughly which way it points.':'青い扇は端末の向きです。水平に持ってください。')
      expiry=setTimeout(()=>off(en?'No compass reading. Hold your device flat and try again.':'方位を取得できませんでした。端末を水平にしてお試しください。'),6000)
    }catch{
      if(token===revision)off(en?'No compass reading. Check sensor permissions.':'方位を取得できませんでした。センサーの許可をご確認ください。')
    }
  }
  return {
    configure(active,paused){
      const changed=group.hidden===active
      group.hidden=!active
      compass.disabled=paused
      if(!active||paused)off()
      if(!active){
        el('site-message').textContent=''
        if(full)presentation(false)
      }
      if(changed)map.refreshControls()
    }
  }
}
