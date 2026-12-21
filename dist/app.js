'use strict';
const $=id=>document.getElementById(id)
const paths={
 locate:'M3 11 21 3 13 21 11 13Z',
 walk:'M14 3a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0 M5 13l2-4 5-2 3 4 4 1 M12 7l-2 7 4 3 1 5 M10 14l-2 4-4 3',
 settings:'M4 7h9m4 0h3M4 17h3m4 0h9M17 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M11 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 play:'M6 4 19 12 6 20Z',pause:'M7 5v14M17 5v14',next:'M9 5l7 7-7 7',
 pin:'M20 10C20 16 12 22 12 22S4 16 4 10a8 8 0 1 1 16 0 M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 audio:'M3 9h4l5-4v14l-5-4H3z M16 8q4 4 0 8 M19 4q8 8 0 16',
 mute:'M3 9h4l5-4v14l-5-4H3z M16 9l6 6M22 9l-6 6',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2.3q-2 1.2-2 2.7M12 17v.2',
 fit:'M3 9V4h5M16 4h5v5M3 15v5h5M16 20h5v-5M8 12h8M12 8v8',
 move:'M2 12h20M12 2v20M5 9l-3 3 3 3M19 9l3 3-3 3M9 5l3-3 3 3M9 19l3 3 3-3',
 plus:'M4 12h16M12 4v16',minus:'M4 12h16',
 grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 target:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 1v5M12 18v5M1 12h5M18 12h5M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 mic:'M9 6a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM5 11a7 7 0 1 0 14 0M12 18v4M9 22h6',
 send:'M5 12l7-7 7 7M12 5v15',close:'M5 5l14 14M19 5 5 19',stop:'M5 5h14v14H5z'
}
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[k]+'"/></svg>'
document.querySelectorAll('[data-icon]').forEach(e=>e.innerHTML=icon(e.dataset.icon))
let active=-1,auto=true,voice=null,lastPlayback=null
const note=t=>$('note').textContent=t
const player=$('player'), testButton=$('test-audio')
const english=window.guideLang==='en'
const siteName=english?'Kofu Castle':'甲府城'
const voiceKey=english?'kofu.en.voice':'kofu.voice'
const toneKey=english?'kofu.en.speed':'kofu.tone'
const voiceTest=english?'Welcome to Kofu Castle. Choose a place on the map to begin.':'甲府城へようこそ。気になる場所を選んでください。'
const audioState=()=>({...narration.snapshot(),mic:voiceInput.active,continuous:voiceInput.continuous,auto,hidden:document.hidden})
const trace=window.makeAudioLog?.(audioState)
const narration=(english?makeEnglishNarration:makeNarration)({
 player,status:$('engine-status'),continuous:()=>voiceInput.continuous,trace,
 timing(ms,total){
   $('tts-delay').textContent=english?'Started in '+ms+' ms':'再生まで 約'+ms+' ms'
   if(total!=null){
     $('reply-delay').textContent=english?'Last voice reply in '+(total/1000).toFixed(2)+' s':'直近の音声質問　話し終わりから約'+(total/1000).toFixed(2)+'秒'
     $('reply-delay').hidden=false
   }
 }
})
const allowedVoices=english?window.englishGuideVoices:['mio','yamato']
const voiceOptions=[...document.querySelectorAll('[data-voice]')].filter(b=>allowedVoices.includes(b.dataset.voice))
const toneOptions=[...document.querySelectorAll('[data-tone]')]
const toneHints=english?{
 standard:'Normal reading speed.',soft:'A little slower for easier listening.',clear:'A slightly faster reading speed.'
}:{
 standard:'もとの声の高さと抑揚です。',
 soft:'少し低めで、穏やかな響きです。',
 clear:'抑揚をつけ、言葉の輪郭を際立たせます。'
}
let narrator=english?'vincent':'yamato',tone=english?'standard':'soft',lastAnswer=''
try{
 const savedTone=localStorage.getItem(toneKey)
 const savedVoice=localStorage.getItem(voiceKey)
 if(allowedVoices.includes(savedVoice))narrator=savedVoice
 if(toneOptions.some(b=>b.dataset.tone===savedTone))tone=savedTone
}catch{}
if(english)narration.prepare(narrator)
const example=()=>$('chat').hidden||!lastAnswer?voiceTest:lastAnswer
function updateVoice(){
 for(const b of voiceOptions)b.setAttribute('aria-pressed',b.dataset.voice===narrator)
 for(const b of toneOptions)b.setAttribute('aria-pressed',b.dataset.tone===tone)
 $('tone-hint').textContent=toneHints[tone]
}
function picker(open,stopTest=true){
 $('voice-panel').hidden=!open
 $('choose-voice').setAttribute('aria-expanded',open)
 if(!open&&stopTest&&voice?.button===testButton){silence();voiceInput.resume()}
 if(open){
   const inChat=!$('chat').hidden&&lastAnswer
   $('voice-hint').textContent=english?
     (inChat?'Choose a voice or speed to replay the last answer.':'Choose a voice or speed to hear a welcome message.'):
     inChat?'同じ案内を、選んだ声で聞き比べられます。':'話者や声質を選ぶと、あいさつが流れます。'
 }
}
$('choose-voice').onclick=()=>picker($('voice-panel').hidden)
$('close-voices').onclick=()=>{picker(false);$('choose-voice').focus()}
document.addEventListener('click',e=>{if(!$('voice-panel').hidden&&!$('voices').contains(e.target)&&!$('feedback').contains(e.target)&&!$('audio-report').contains(e.target))picker(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('voice-panel').hidden)$('close-voices').click()})
function choose(speaker,style){
 narrator=allowedVoices.includes(speaker)?speaker:(english?'vincent':'yamato')
 tone=style
 try{
   localStorage.setItem(voiceKey,narrator)
   localStorage.setItem(toneKey,tone)
 }catch{}
 updateVoice()
 silence()
 speak(example(),testButton)
}
for(const b of voiceOptions)b.onclick=()=>choose(b.dataset.voice,tone)
for(const b of toneOptions)b.onclick=()=>choose(narrator,b.dataset.tone)
updateVoice()
function playback(b,state){
 const label=english?(state==='loading'?'Loading…':state==='playing'?'Stop':b===testButton?'Preview':'Replay'):
   state==='loading'?'準備中…':state==='playing'?'停止':b===testButton?'音声テスト':(b.dataset.listen||'もう一度聞く')
 b.innerHTML=(state?icon('stop'):icon('audio'))+label
}
// English answers are resolved synchronously by the English card matcher.
// Do not load Japanese model weights, index or rewriting tools in this mode.
const search=english?{cancel(){},prepare(){}}:makeSearch({
 docs:guide.documents,names:points.map(p=>p.name),
 report:msg=>{$('search-status').textContent=msg},
 waiting:msg=>{
   $('search-progress').hidden=!msg
   $('search-wait').textContent=msg
 }
})
$('stop-search').onclick=()=>{search.cancel();voiceInput.resume()}
const rewrite=english?{cancel(){},close(){},attach(){return false}}:makeRewriter({
 docs:guide.documents,names:points.map(p=>p.name),phrases:gyoenPhrases,
 stop:()=>{stopListening();silence()},speak,prime:()=>narration.prime(),auto:()=>auto
})
if(!english){
 playback($('original-listen'),false)
 playback($('alt-listen'),false)
}
function silence(){
 rewrite.cancel()
 search.cancel()
 narration.stop()
 if(voice)playback(voice.button,false)
 voice=null
 $('media-bar').hidden=true
 note('')
}
function stopListening(){voiceInput.stop()}
function speak(text,button,speechEnd,cue){
 const same=voice?.button===button
 voiceInput.pause();silence()
 if(same)return voiceInput.resume()
 const item=lastPlayback=voice={button,text}
 $('tts-delay').textContent=''
 playback(button,'loading')
 narration.play({
   text,voice:narrator,tone,speechEnd,
   cue:cue&&((sentence,index)=>{if(voice===item)cue(sentence,index)}),
   done:()=>{if(voice===item){silence();voiceInput.resume()}},
   playing:msg=>{if(voice===item){playback(button,'playing');note(msg)}},
   error:msg=>{if(voice===item){silence();picker(false);note(msg);voiceInput.resume()}},
   controls:()=>{
     if(voice!==item)return
     picker(false,false)
     playback(button,'playing')
     $('media-bar').hidden=false
     note(english?'Tap Play below to hear the guide.':'下の再生ボタンをタップしてください。')
   }
 })
}
playback(testButton,false)
testButton.onclick=()=>speak(example(),testButton)
function recoverAudio(){
 trace?.('recover',audioState())
 const text=lastPlayback?.text||example()
 const button=lastPlayback?.button||(!$('chat').hidden&&currentEntry)||testButton
 const fromVisit=voice&&voice===fieldVoice
 silence()
 narration.reset()
 speak(text,button)
 if(fromVisit)fieldVoice=voice
}
$('recover-audio').onclick=$('recover-now').onclick=recoverAudio
$('close-player').onclick=()=>{silence();voiceInput.resume()}
$('sound').onclick=()=>{
 auto=!auto;trace?.('sound',{auto});$('sound').setAttribute('aria-pressed',auto)
 $('sound').innerHTML=icon(auto?'audio':'mute')+'<span>'+(english?(auto?'Sound on':'Sound off'):'音声'+(auto?'オン':'オフ'))+'</span>'
 if(!auto){silence();voiceInput.resume()}
 else if(!voice){
   if(!$('chat').hidden)$('log').lastElementChild.querySelector('.replay')?.click()
 }
}
const talk=english?makeEnglishConversation({guide}):makeConversation({guide,phrases:gyoenPhrases})
if(english){
 const first=document.querySelector('#starters button')
 first.textContent=faq.find(f=>f.key==='history').title
}
for(const b of document.querySelectorAll('#starters button'))b.onclick=()=>ask(b.textContent)
$('close-photo').onclick=()=>$('lightbox').close()
$('spot-count').textContent=english?points.length+' stops':'全'+points.length+'か所'
const map=makeMap($('map'),selectPoint,key=>{
 guide.season=key
 $('garden-head').dataset.season=key
 $('season-question').textContent=faq.find(f=>f.key===guide.seasonTopic[key]).title
})
const camera=$('guide-camera')
try{camera.checked=localStorage.getItem('kofu.camera')!=='off'}catch{}
camera.onchange=()=>{
 try{localStorage.setItem('kofu.camera',camera.checked?'on':'off')}catch{}
}
let currentEntry=null
$('labels').onclick=()=>{ map.togglePins();$('labels').setAttribute('aria-pressed',!$('pins').hidden) }
$('north').onclick=map.north;$('reset').onclick=map.reset
$('pan').onclick=()=>{let p=map.pan();$('pan').setAttribute('aria-pressed',p);$('hint').textContent=english?(p?'Pan mode · Drag to move':'Drag to rotate · Right-drag to move · Scroll to zoom'):p?'移動モード　ドラッグで位置を調整':'ドラッグで回転　右ドラッグで移動　ホイールで拡大'}
$('plus').onclick=()=>map.zoom(1.22);$('minus').onclick=()=>map.zoom(1/1.22)
$('help').onclick=()=>{stopListening();silence();$('info').showModal()}
$('focus').onclick=()=>active<0?map.reset():map.focus(active)
$('all').onclick=()=>{talk.overview();active=-1;lastPlayback=null;$('site-message').replaceChildren();stopListening();silence();note('');$('cover').hidden=false;$('chat').hidden=true;map.overview()}
const sources=new Map()
points.forEach((p,i)=>{
 const b=document.createElement('button')
 b.innerHTML='<b>'+String(i+1)+'</b>'+(!english&&i===14?'甲府花小路':p.name);b.setAttribute('aria-label',(i+1)+' '+p.name);b.onclick=()=>selectPoint(i);$('list').append(b)
 b.onpointerenter=e=>{if(e.pointerType==='mouse')map.preview(i)}
 b.onfocus=()=>{if(b.matches(':focus-visible'))map.preview(i)}
 b.onpointerleave=b.onblur=()=>map.preview(-1)
 for(const url of p.sources)sources.set(url,[...(sources.get(url)||[]),p.name])
})
for(let [url,names] of sources){const a=document.createElement('a');a.textContent=english?names.join(', ')+' (in Japanese)':names.join('・')+'の資料';a.target='_blank';a.rel='noopener';a.href=url;$('sources').append(a)}
function entry(text,user){
 const e=document.createElement('div');e.className='entry'+(user?' user':'');e.textContent=text;$('log').append(e);return e
}
// One short observation per place, condensed from its own guide cards.
// These interjections never enter the conversation's history or change its camera.
const visitFacts={
内松陰門:'屋形曲輪と二の丸をつないでいた木の門です。',
 二の丸:'西側には、城を築いたころの石垣が残っています。',
 中の門跡:'近くには、城の土台になった山の岩肌が見えます。',
 鉄門:'門の上に、横に長い部屋が載っています。',
 本丸:'東西におよそ60メートルの平らな区画です。',
 天守台:'石垣の中で、ひときわ大きな石を鏡石と呼びます。',
 謝恩碑:'先のとがった石の塔は、大正時代に建てられました。',
 稲荷櫓:'江戸時代には、ここに武具をしまっていました。',
 煙硝蔵跡:'地下には深さ２メートルを超える空間がありました。',
 数寄屋櫓跡:'城の東端にあったこの櫓は、巽櫓とも呼ばれました。',
 稲荷曲輪門:'稲荷櫓のある区画と、南側の広場をつなぐ門です。',
 鍛冶曲輪:'広場の石垣のふもとには日本庭園があります。',
 鍛冶曲輪門:'大きな扉の脇に、小さなくぐり戸があります。',
 遊亀橋:'堀を渡るこの橋が、舞鶴城公園の正面入口です。',
 小江戸甲府花小路:'いぶし瓦を使った灯籠が目印です。',
 こうふ亀屋座:'芝居小屋を思わせる建物で、今も寄席を楽しめます。',
 山手御門:'線路の北側に復元された、甲府城の出入口の一つです。',
 甲州夢小路:'銅張りの高い塔が目印です。'
}
function chooseHere(parent,indices){
 if(!indices?.length)return
 const options=document.createElement('div')
 options.className='here-choices'
 for(const index of indices){
   const b=document.createElement('button')
   b.type='button'
   b.textContent=(index+1)+(english?' · ':'番 ')+points[index].name
   b.onclick=()=>selectPoint(index)
   options.append(b)
 }
 parent.append(options)
}
function siteMessage(text,choices){
 if($('walk-bar').hidden)return
 const node=$('site-message')
 node.textContent=text
 chooseHere(node,choices)
 node.scrollTop=0
}
function announce({title=english?'Your location':'現在地',text,choices},question,speechEnd){
 voiceInput.pause();silence()
 if($('chat').hidden){
   $('cover').hidden=true;$('chat').hidden=false
   $('title').textContent=english?'On-site guide':'現地ガイド';$('kana').textContent=''
   $('elevation').hidden=true
   $('suggest').replaceChildren()
   $('log').replaceChildren()
 }
 if(question)entry(question,true)
 const e=entry(text),line=document.createElement('div'),button=document.createElement('button')
 const heading=document.createElement('strong')
 heading.textContent=title
 line.className='playback';line.append(heading);line.append(button);e.prepend(line)
 button.className='replay'
 button.onclick=()=>speak(text,button)
 playback(button,false)
 chooseHere(e,choices)
 siteMessage(text,choices)
 requestAnimationFrame(()=>{$('log').scrollTop=$('log').scrollHeight})
 if(auto)speak(text,button,speechEnd)
 else{lastPlayback={text,button};voiceInput.resume()}
}
function nearbyIntro(index){
 return 'You’re near stop '+(index+1)+', '+points[index].name+'. '
}
function asksHere(input){
 if(english){
   const words=input.normalize('NFKC').toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,' ').trim()
   return /^(?:where (?:am i|are we)(?: right)?(?: now)?|what(?: is|s) (?:here|nearby|near me|around me|this place)|tell me about (?:here|this place)|my location)$/.test(words)
 }
 const s=input.normalize('NFKC').replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96)).replace(/[\p{P}\p{Z}\s]/gu,'')
 return /^(?:いま|今)?(?:ここ|此処|この場所|このばしょ|現在地|げんざいち|(?:いる|居る)(?:場所|ばしょ))(?:は|わ|って|のこと|について|を)?(?:どこ|何|なに|なん|どんな場所|どんなところ|何の場所|どのへん|教えて|案内して|説明して)?(?:なの|か|ですか|なんですか|かな|ください|なのかな)?$/.test(s)
}
function respond(answer,question,speechEnd){
 const {index,text,suggestions,pair,view,source,prompt,contextual,replay}=answer
 voiceInput.pause();silence()
 if(answer.resetInterest){rewrite.reset?.();field.reset()}
 if(index>=0&&(answer.opening||answer.targeted||!question))field.mark(index)
 lastAnswer=text
 const wasClosed=$('chat').hidden
 $('cover').hidden=true;$('chat').hidden=false
 const p=points[index]
 const route=gyoenTrails.get(answer.trail)
 $('title').textContent=route?.name||p?.name||siteName
 $('kana').textContent=english?
   (route?route.label+' · about '+route.minutes+' min':p?.kana||'Kofu, Yamanashi'):
   route?'散策ルート　'+route.label+' ・ 約'+route.minutes+'分':p?.kana||'こうふじょう'
 $('elevation').hidden=!p
 if((pair||answer.targeted)&&$('pins').hidden)$('labels').click()
 const shouldFocus=!!(answer.overview||answer.targeted||!question||active!==index||wasClosed||view)
 if(answer.season)map.setSeason(answer.season)
 if(index<0&&!answer.pair)map.overview()
 if(answer.trail&&!replay)field.showTrail(answer.trail)
 const cue=map.present(answer,shouldFocus,auto,camera.checked)
 active=index
 if(wasClosed)$('log').replaceChildren()
 if(question)entry(question,true)
 let photo
 if(answer.opening&&p?.photoCredit){
   photo=document.createElement('button')
   photo.className='place-photo'
   const im=new Image()
   im.src='photos/'+(index+1)+'.jpg'
   im.alt=p.photoCredit.caption||(english?'Photo of '+p.name:p.name+'の写真')
   photo.setAttribute('aria-label',english?'Enlarge photo of '+p.name:p.name+'の写真を拡大')
   photo.append(im)
   photo.onclick=()=>{
     stopListening();silence()
     $('full-photo').src=im.src;$('full-photo').alt=im.alt
     $('photo-name').textContent=im.alt
     $('credit').href=p.photoCredit.source; $('credit').textContent=p.photoCredit.credit
     $('lightbox').showModal()
   }
   $('log').append(photo)
 }
 const e=entry(text),line=document.createElement('div'),button=document.createElement('button')
 const label=route?(english?'Walking route':'散策ルート'):p?.name||siteName
 line.className='playback';line.innerHTML='<strong></strong>';line.append(button);e.prepend(line)
 button.className='replay'
 const body=e.lastChild,heading=line.querySelector('strong')
 heading.textContent=english?label:label+'の案内'
 if(photo&&matchMedia('(max-width:820px) and (orientation:portrait),(max-width:680px),(max-height:550px)').matches)line.after(photo)
 let spoken=text
 currentEntry=button
 lastPlayback={text,button}
 siteMessage(text)
 button.onclick=()=>{
   // Replaying a past answer must not hijack the current conversation's map.
   const replayCue=!answer.trail&&button===currentEntry&&voice?.button!==button&&!$('chat').hidden?
     map.present({...answer,text:spoken},true,true,camera.checked):null
   speak(spoken,button,undefined,replayCue)
 }
 playback(button,false)
 $('suggest').replaceChildren()
 for(let q of suggestions){let b=document.createElement('button');b.textContent=q;b.onclick=()=>ask(q);$('suggest').append(b)}
 $('suggest').scrollLeft=0
 if(answer.url){
   const a=document.createElement('a')
   a.href=answer.url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=english?'Official information':'公式案内を確認';a.className='faq-source'; e.append(a)
 }
 const scroll=()=>requestAnimationFrame(()=>{
   const log=$('log'),prev=e.previousElementSibling
   const target=prev?.classList.contains('place-photo')?prev:e
   const offset=target.getBoundingClientRect().top-log.getBoundingClientRect().top+log.scrollTop
   log.scrollTop=Math.max(0,Math.min(offset-8,log.scrollHeight-log.clientHeight))
 })
 scroll()
 const deferred=rewrite.attach({text:source||text,interest:answer.interest||talk.interest,question:contextual||replay?undefined:question,line,play:button,
   apply:result=>{
     result+=prompt||''
     talk.setSpoken(answer,result)
     spoken=lastAnswer=result
     lastPlayback={text:result,button}
     siteMessage(result)
     body.textContent=result
     heading.textContent='AIの言い換え'
     scroll()
     if(auto)speak(result,button,speechEnd,cue);else voiceInput.resume()
   },
   fallback:()=>{if(auto)speak(text,button,speechEnd,cue);else voiceInput.resume()}
 })
 if(!deferred){if(auto)speak(text,button,speechEnd,cue);else voiceInput.resume()}
}
function selectPoint(i){if($('pins').hidden)$('labels').click();respond(talk.select(i))}
function ask(text,speechEnd,kana){
 text=text.trim()
 if(!text)return
 if(asksHere(text)||(kana&&asksHere(kana))){
   const local=field.here()
   if(local){
     if(local.index==null)return announce(local,text,speechEnd)
     const reply=talk.select(local.index)
     const prefix=english?nearbyIntro(local.index):'今は'+points[local.index].name+'の近くです。'
     return respond({...reply,text:prefix+reply.text,targeted:true,contextual:true},text,speechEnd)
   }
 }
 const plan=talk.plan(text,kana)
 if(plan.reply)return respond(plan.reply,text,speechEnd)
 voiceInput.pause();silence()
 if(auto)narration.prime()
 search.run(plan.query||text,plan.loc,matches=>respond(talk.finish(plan,matches),text,speechEnd))
}
$('course-audio').onclick=()=>ask(english?'Show this route':'このルートを案内して')
$('trail-open').addEventListener('click',()=>{stopListening();silence()})
$('input').oninput=()=>{
 $('send').disabled=!$('input').value.trim()
 if(!$('send').disabled)search.prepare()
}
$('question').onsubmit=e=>{e.preventDefault();let text=$('input').value;$('input').value='';$('send').disabled=true;$('input').blur();ask(text)}
const voiceInput=(english?makeEnglishVoiceInput:makeVoiceInput)({
 ask,silence,note,prime:()=>{if(auto)narration.prime()},prepareSearch:search.prepare,trace,
 started(){
   const first=talk.begin()
   if(first)respond(first)
   else voiceInput.resume()
 }
})
// Only a verified quiet block in continuous mode may lend a turn to a visit.
// Even warm searches (no progress indicator) must finish before an arrival.
let fieldVoice=null
const field=makeFieldGuide({
 map,
 busy:()=>!!(voice||(voiceInput.active&&!voiceInput.canAnnounce)||rewrite.busy||search.busy||
   !$('search-progress').hidden||document.activeElement===$('input')||$('input').value.trim()||
   !$('voice-panel').hidden||document.querySelector('dialog[open]')),
 prime:()=>{if(auto)narration.prime()},
 arrive(index,manual=false){
   if(manual)return selectPoint(index)
   if(voiceInput.continuous){
     const name=points[index].name
     if(english)announce({title:'Nearby · '+name,text:nearbyIntro(index)+points[index].fact})
     else announce({title:'現地ガイド　'+name,text:name+'の近くです。'+visitFacts[name]})
   }else selectPoint(index)
   fieldVoice=voice
 },
 stopAudio(){
   if(fieldVoice&&voice===fieldVoice){silence();voiceInput.resume()}
   fieldVoice=null
 }
})
$('input').addEventListener('focus',()=>{if(voiceInput.continuous){stopListening();silence()}})
document.addEventListener('visibilitychange',()=>{
 trace?.(document.hidden?'hidden':'visible',audioState())
 if(document.hidden){stopListening();silence()}
})

window.addEventListener('pagehide',()=>{trace?.('pagehide',audioState());stopListening();silence();rewrite.close()})

// Opening a shared stop or changing languages never starts audio by itself.
if(window.guideLang){
 const stop=Number(new URLSearchParams(location.search).get('stop'))
 if(Number.isInteger(stop)&&stop>=1&&stop<=points.length){
   auto=false
   selectPoint(stop-1)
   auto=true
 }
}
