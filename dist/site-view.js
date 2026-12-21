// Site controls own only the orientation subscription, never GPS or audio.
window.makeSiteView=function(map){
  const el=id=>document.getElementById(id)
  const group=document.createElement('div'),notice=document.createElement('div')
  group.id='site-tools'
  group.hidden=true
  group.setAttribute('role','group')
  group.setAttribute('aria-label','現地の地図操作')
  notice.id='site-notice'
  notice.setAttribute('role','status')
  const center=el('walk-center')
  center.title='現在地と周辺を拡大'
  center.setAttribute('aria-label',center.title)
  function button(b,label){
    const text=document.createElement('span')
    text.textContent=label
    b.append(text)
    group.append(b)
    return b
  }
  button(center,'現在地')
  function toggle(id,title,path,label){
    const b=document.createElement('button')
    b.id=id
    b.title=title
    b.setAttribute('aria-label',title)
    b.setAttribute('aria-pressed','false')
    b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>'
    return button(b,label)
  }
  const compass=toggle('walk-heading','方位を表示','M12 2 21 21 12 16 3 21Z','方位')
  const expand=toggle('walk-full','地図を全画面表示','M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6','全画面')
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
    expand.title=on?'案内欄に戻る':'地図を全画面表示'
    expand.setAttribute('aria-label',expand.title)
    expand.lastElementChild.textContent=on?'戻る':'全画面'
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
    compass.lastElementChild.textContent='方位'
    compass.setAttribute('aria-label','方位を表示')
    message(reason)
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&enabled)off()})
  function orient(){
    if(!enabled||document.hidden||bearing===null)return
    // The top of the visible screen can differ from the top of the device.
    const angle=window.screen?.orientation?.angle??window.orientation??0
    const heading=(bearing+angle+360)%360
    map.setHeading(heading)
    const direction=['北','北東','東','南東','南','南西','西','北西'][Math.round(heading/45)%8]
    if(compass.lastElementChild.textContent!==direction){
      compass.lastElementChild.textContent=direction
      compass.setAttribute('aria-label','方位 '+direction+'、表示を終了')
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
      compass.lastElementChild.textContent='調整中'
      compass.setAttribute('aria-label','方位を調整中')
      return
    }
    bearing=apple?value:360-value
    orient()
    clearTimeout(expiry)
    expiry=setTimeout(()=>off('方位の更新が止まりました。もう一度「方位」を押してください。'),6000)
  }
  compass.onclick=async()=>{
    if(enabled)return off()
    if(group.hidden||compass.disabled||document.hidden)return
    const sensor=window.DeviceOrientationEvent
    if(!sensor)return message('この端末では方位を取得できません。')
    const token=++revision
    enabled=true
    compass.setAttribute('aria-pressed','true')
    compass.lastElementChild.textContent='取得中'
    try{
      const result=typeof sensor.requestPermission==='function'?await sensor.requestPermission():'granted'
      if(token!==revision)return
      if(result!=='granted')return off('端末の向きを表示するには方位の許可が必要です。')
      window.addEventListener('deviceorientationabsolute',sample)
      window.addEventListener('deviceorientation',sample)
      window.screen?.orientation?.addEventListener?.('change',orient)
      window.addEventListener('orientationchange',orient)
      message('青い扇は端末の向きです。水平に持ってください。')
      expiry=setTimeout(()=>off('方位を取得できませんでした。端末を水平にしてお試しください。'),6000)
    }catch{
      if(token===revision)off('方位を取得できませんでした。センサーの許可をご確認ください。')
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
