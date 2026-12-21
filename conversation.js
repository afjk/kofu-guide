'use strict'
window.makeConversation=function({guide}){
 const fold=s=>(s||'').normalize('NFKC').replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96)).replace(/[、。！!?？・「」\s]/g,'').toLowerCase()
 const common=Object.fromEntries(faq.map(o=>[o.key,o]))
 const topics=faq.map(o=>({...o,test:new RegExp(o.match,'iu')}))
 const start=()=>['history','walls',guide.seasonTopic[guide.season]].map(k=>common[k].title)
 const extra=[
 ['松陰門','うちまつかげ','うちしょういんもん'],['二ノ丸','二之丸'],['中の門','中ノ門','なかのもん'],['黒金門','黒鉄門','てつもん'],['本丸御殿'],
 ['天守閣','てんしゅかく','てんしゅだい','天主台','鏡石','兄弟石'],['しゃおんひ','恩賜林'],['稲荷やぐら','艮櫓','うしとらやぐら'],['煙硝蔵','えんしょうぐら','火薬庫'],['数寄屋櫓','すきややぐら','巽櫓'],
 ['稲荷曲輪','いなりくるわ'],['鍛冶郭','自由広場'],['鍛冶郭門'],['ゆうきばし'],
 ['甲府花小路','はなこうじ','花小路','花こうじ','はなこーじ','花小道','花小径','花工事'],['亀屋座','甲府亀屋座','かめやざ','亀谷座'],
 ['山手門','山手渡櫓門','やまてごもん','やまのてもん','甲府市歴史公園'],['夢小路','ゆめこうじ','ゆめこーじ','時の鐘']
 ]
 const aliases=points.flatMap((p,i)=>[p.name,p.kana,...p.alias||[],...extra[i]||[]].map(n=>[fold(n),i])).sort((a,b)=>b[0].length-a[0].length)
 const digit=['','いち','に','さん','よん','ご','ろく','なな','はち','きゅう']
 const numbers=points.map((_,i)=>{
   const n=i+1,tens=Math.floor(n/10)
   const word='〇一二三四五六七八九'[n%10]
   const kanji=(tens?(tens>1?'〇一二三四五六七八九'[tens]:'')+'十':'')+(n%10?word:'')
   const sound=(tens?(tens>1?digit[tens]:'')+'じゅう':'')+digit[n%10]
   return [kanji+'番',kanji+'ばん',sound+'ばん',sound+'番']
 })
 function locate(t,phonetic=false){
  const found=[]
  function add(i,at,len){
   if(found.some(m=>m.at<at+len&&at<m.at+m.len))return
   found.push({i,at,len})
  }
  for(let m of t.matchAll(/(?<![0-9])([0-9]{1,3})(?:番|ばん|$)/g))add(+m[1]-1,m.index,m[0].length)
  for(let i=numbers.length-1;i>=0;i--)for(let k of numbers[i]){
   const at=t.indexOf(k)
   if(at>=0&&!/いちばん(大|小|広|高|古|低|近|遠|長|おすすめ)/.test(t))add(i,at,k.length)
  }
  for(const [term,i] of aliases){
   if(!term)continue
   const at=t.indexOf(term)
   if(at>=0)add(i,at,term.length)
  }
  return [...new Set(found.sort((a,b)=>a.at-b.at).map(m=>m.i))]
 }
 const order={建築:[3,7,16,12,0,10,15],歴史:[4,5,7,6,11,16,1,8,2],石垣:[5,1,7,2,11,9],城下町:[14,15,17,16,13],眺望:[5,3,16,9,13],散策:guide.stops}
 const more=['次のおすすめは？','ここをもっと']
 const tour=new Set(),read=new Set()
 const directions=['甲府駅南口からお城に向かう側の入口です','内松陰門の内側、城の西側です','本丸へ上る石段の途中です','本丸の南側にあります','天守台の西側、鉄門の内側です','本丸の東側、一段高い場所です','本丸の広場に立つ、先のとがった石の塔です','城の北東に立つ白い櫓です','稲荷曲輪の北西にあります','お城の東の端です','稲荷櫓のある曲輪と鍛冶曲輪をつなぐ門です','遊亀橋から城に入ったところの広場です','県庁側から鍛冶曲輪に入る門です','お城の南で堀を渡る橋です','お城の南側、甲府駅南口から歩いておよそ１０分です','甲府駅南口から徒歩約１０分、花小路の隣です','線路の北側、甲府市歴史公園にあります','甲府駅北口から歩いておよそ３分です']
 const summaries=['二の丸への入口を守った門','古い石垣が残る西側の区画','山の岩肌を観察できる石段の途中の門跡','２階から甲府のまちを望む櫓門','御殿が建っていた広場','大きな鏡石や兄弟石が見られる高台','恩賜林の歴史を伝える石の塔','武具をしまった北東の櫓','地下に火薬をしまった蔵の跡','お城のいちばん東にあった櫓の跡','南の広場と稲荷櫓のある区画をつなぐ門','米蔵やワイン醸造所があった場所','大きな扉の脇にくぐり戸のある門','堀を越えてお城と花小路を結ぶ橋','お城の南で江戸のにぎわいを楽しむ路地','芝居小屋を思わせる甲府市の交流施設','線路の北側に復元されたお城の出入口','甲府駅の北で明治から昭和初めの町並みを楽しめる一角']
 let active=-1,interest='散策',last=null,proposed=-1,quiet=false,choices=null
 const name=i=>points[i].name
 function say(reply){
   const v={index:active,suggestions:start(),...reply}
   v.suggestions=[...new Set(v.suggestions.filter(Boolean))]
   active=v.index
   last=v
   return v
 }
 const fresh=()=>[...order[interest],...order.散策].find(i=>!tour.has(i)&&i!==active)??(active+1)%points.length
 function recommend(){
   const j=fresh();proposed=j
   return say({text:'次は、'+(j+1)+'番の'+name(j)+'はいかがですか。'+summaries[j]+'です。',suggestions:['地図で見る','別のおすすめ',active>=0?more[1]:common.history.title]})
 }
 function select(i,key='intro'){
  if(!points[i])return say({text:'番号は１番から'+points.length+'番までです。気になる場所の名前でも聞けます。'})
  proposed=-1;choices=null;tour.add(i);read.add(i+':'+key)
  const p=points[i],opening=key==='intro',index=guide.keys.indexOf(key)
  const qs=p.qs.map((q,j)=>({q,k:guide.keys[j+1]})).filter(z=>z.k!==key)
  const fav=({建築:'why',歴史:'detail',石垣:'look',城下町:'look',眺望:'look'})[interest]
  qs.sort((a,b)=>(read.has(i+':'+a.k)*3-(a.k===fav))-(read.has(i+':'+b.k)*3-(b.k===fav)))
  const suggestions=qs.slice(0,3).map(z=>z.q)
  const route=window.gyoenTrails?.current,step=route?.order.indexOf(i)??-1
  if(!quiet&&step>=0){
    const next=route.order[step+1]
    suggestions.unshift(next===undefined?'ルート全体を見る':'次の地点へ・'+name(next))
  }else if(!quiet)suggestions.push(more[0])
  return say({index:i,text:p[key],source:p[key],card:key,opening,targeted:active!==i||opening,suggestions})
 }
 function answer(key){
  const g=common[key]
  const mapping={
   intro:['history','walls',14],history:['purpose','lord',5],purpose:['history','hill',7],lord:[16,'history','walls'],hill:[2,'walls','history'],
   walls:[5,'carvings','holes'],holes:[11,'walls','carvings'],carvings:[7,'holes','walls'],view:[3,5,16],
   sakura:[13,14,'walk'],autumn:[7,5,'walls'],summer:[14,'shops','walk'],winter:[3,5,'view'],
   access:[0,14,16],shops:[14,15,17],parking:['access','hours','fee'],accessibility:['access','hours',7],fee:['hours','closed','access'],closed:['hours','fee','access']
  }
  const n={sakura:13,autumn:7,summer:14,winter:5,view:3,shops:14,carvings:7,holes:11,walls:5,hill:2}[key]??-1
  if(key==='walk')return say({index:-1,topic:key,overview:true,text:g.text,source:g.text,suggestions:['城下町をひと巡り','短いコースは？','お城と花小路のルート']})
  return say({index:n,topic:key,overview:n<0,targeted:n>=0,text:g.text,source:g.text,url:g.source,season:({sakura:'spring',summer:'summer',winter:'winter',autumn:'autumn'})[key],suggestions:(mapping[key]||['access','closed','fee']).map(k=>typeof k==='number'?name(k)+'を見たい':common[k].title)})
 }
 function compare(a,b,t){
   const dist=Math.round(Math.hypot(points[a].xy[0]-points[b].xy[0],points[a].xy[1]-points[b].xy[1]))
   const section=/高低|標高|高さ|断面|高い|低い|起伏|ひょうこう/.test(t)
   let text=name(a)+'は'+summaries[a]+'、'+name(b)+'は'+summaries[b]+'です。'
   if(section){
     const u=points[a].elevation,v=points[b].elevation
     if(Number.isFinite(u)&&Number.isFinite(v))text=name(a)+'は標高約'+u+'メートル、'+name(b)+'は約'+v+'メートル。'+(u===v?'ほぼ同じ高さです。':name(u>v?a:b)+'のほうが約'+Math.abs(u-v)+'メートル高くなっています。')+'断面図は２つのピンの間を直線で測ったものです。'
     else text='標高データを読み込んでから、もう一度お試しください。'
   }else if(/距離|どのくらい|離れ|何めーとる|何分|行き方|歩/.test(t))text=name(a)+'と'+name(b)+'を結ぶ直線は約'+dist+'メートルです。実際に歩く距離は通る道によって変わります。'
   return say({index:a,pair:[a,b],section,text,suggestions:[name(a)+'を見たい',name(b)+'を見たい',name(a)+'と'+name(b)+(section?'の違いは？':'の高低差は？')]})
 }
 // A request for a walk displays the path only. GPS is always a separate action.
 function routeRequest(t,sound){
   const routes=window.gyoenTrails
   if(!routes||/最寄|駐車|行き方|乗換|あくせす|公式|通行|規制|立入|料金|休館/.test(t))return
   const current=routes.current
   const next=t.match(/^次の地点へ(.+)$/)
   if(next){
     const n=points.findIndex(p=>fold(p.name)===next[1])
     if(n>=0)return select(n)
   }
   if(current&&/^(次へ|つぎへ|次の地点|次の見どころ|次の場所|次はどこ|次は)$/.test(t)){
     const n=current.order[current.order.indexOf(active)+1]
     if(n!==undefined)return select(n)
     return say({index:-1,trail:current.id,text:'このコースの最後の見どころです。ゴールは'+current.to+'です。',suggestions:['ルート全体を見る','散策ルートを消して']})
   }
   const key=/散策|さんさく|さんぽこーす|散歩こーす|るーと|こーす|こうす|一周したい|ひと巡り|ひとめぐり|石垣めぐり|いしがきめぐり|花小路からお城へ|お城と花小路|おしろとはなこうじ|から.*(歩きたい|あるきたい|めぐりたい|出発)/
   if(!key.test(t)||/どうやって.*(行|いく)|比較|高低差/.test(t))return
   proposed=-1;choices=null
   if(/消し|消す|解除|非表示|隠し|おわり|終了|けして|かくして/.test(t))return say({index:-1,trail:'clear',text:'散策ルートを非表示にしました。',suggestions:start()})
   let id=current?.id||'loop'
   const both=t+' '+(sound||'')
   if(/短い|みじかい|短時間|手軽|近道|石垣|いしがき/.test(both))id='short'
   else if(/城下町|じょうかまち|ひと巡り|ひとめぐり|一周|いっしゅう|山手|夢小路|ゆめこうじ|北口|長い/.test(both))id='loop'
   else if(/(花小路|はなこ[うー]じ|亀屋座|かめやざ)(から|発|はつ)/.test(both)&&routes.get('reverse'))id='reverse'
   else if(/花小路|花こうじ|はなこ[うー][じず]|亀屋座|かめやざ/.test(both))id='south'
   if(current&&/逆向き|逆から|逆方向/.test(t)&&['south','reverse'].includes(current.id)&&routes.get('reverse'))id=current.id==='south'?'reverse':'south'
   const c=routes.get(id)
   if(!c)return answer('walk')
   const round=c.from===c.to
   const lead=round?c.from+'を出て、'+c.from+'に戻る「'+c.name+'」です。':c.from+'から'+c.to+'に向かう「'+c.name+'」です。'
   const length='距離は約'+(c.metres/1000).toFixed(1).replace(/\.0$/,'')+'キロ、歩くだけなら約'+c.minutes+'分です。'
   const first=c.order[0]
   const other=['south','reverse'].includes(id)&&routes.get('reverse')?'逆向きのルートを見せて':id==='short'?'お城と花小路のルート':'短いコースは？'
   return say({index:-1,trail:id,text:lead+c.description+length+'現地の通行案内に従ってください。',suggestions:[name(first)+'を見たい',other,'散策ルートを消して']})
 }
 function plan(raw,kana=''){
  const x=raw.normalize('NFKC').trim(),t=fold(x),direct=reply=>({reply})
  if(/案内.*りせっと|最初から|履歴.*消/.test(t)){
    active=proposed=-1;read.clear();tour.clear();interest='散策';choices=null;quiet=false
    return direct(say({text:'見た場所と興味の記録をリセットしました。どこから始めましょうか。',resetInterest:true}))
  }
  if(/もう一度|もう1度|もういちど|繰り返|もう一回|もう1回|聞き直|りぴーと/.test(t))return direct(last?{...last,replay:true,opening:false}:answer('intro'))
  // Accessibility must take precedence over a scenic route or a comparison of two places.
  const stepFree=t+' '+fold(kana)
  const toilet=/といれ|お手洗い|おてあらい|便所/.test(stepFree)
  if(!toilet&&(/車椅子|車いす|くるまいす|ばりあふりー|すろーぷ/.test(stepFree)||
      /(?:階段|かいだん|石段|いしだん|段差|だんさ)(?:を|が|の)?(?:なし|なく|ない|避け|さけ|使わず|つかわず|通らず|とおらず|少な|すくな)/.test(stepFree))){
    proposed=-1;choices=null
    return direct(say({index:-1,topic:'stepFree',contextual:true,
      text:'このガイドの散策コースには石段があるため、階段のないコースとしては表示しません。本丸・稲荷櫓・天守曲輪周辺へは、第2駐車場付近の北西側入口からの道を山梨県が案内しています。坂があります。花小路からの全区間や天守台の上まで、車いすで通れると確認したものではありません。県の公式地図をご覧ください。',
      url:'https://www.pref.yamanashi.jp/ch-kensetsu/kouen/20240712.html',
      suggestions:['車いすで使えるトイレは？','本丸を見たい']}))
  }
  if(choices){
    const num=/^(1|一|ひと|最初|前者)/.test(t)?0:/^(2|二|ふた|後者)/.test(t)?1:-1
    const pick=choices[num];choices=null
    if(pick)return direct(card(pick))
  }
  if(proposed>=0){
    const n=proposed;proposed=-1
    if(/^(はい|うん|行こう|そこ|お願い|地図で見る|見たい|見てみたい|いいね|おねがい)/.test(t))return direct(select(n))
    if(/別の|ほか|他の|いいえ/.test(t)){tour.add(n);return direct(recommend())}
  }
  if(/説明だけ|質問して|問いかけ/.test(t)){
    quiet=/だけ|やめ|不要/.test(t)
    return direct(say({text:quiet?'案内を続けるときは、場所の名前や番号でお知らせください。':'場所に合わせて、次のおすすめもご紹介します。',suggestions:quiet?[]:start()}))
  }
  const walking=routeRequest(t,fold(kana))||kana&&!locate(t).length&&routeRequest(fold(kana))
  if(walking)return direct(walking)
  if(/^(次のおすすめ|次は|次の場所|つぎ|おすすめ|次へ|ほかには|別のおすすめ)/.test(t)&&!/(好き|興味|中心に|重点|関心)/.test(t))return direct(recommend())
  if(/好き|興味|中心に|重点|の話を聞きたい|関心|^景色を見たい/.test(t)){
    const choice=[[/石垣|石積|石の/,'石垣'],[/城下町|食|町並|買い物|小路/,'城下町'],[/歴史|江戸|明治/,'歴史'],[/建築|建物|門|櫓/,'建築'],[/眺望|景色|眺/,'眺望']].find(([r])=>r.test(t))
    if(choice){interest=choice[1];return direct(recommend())}
  }
  if(active>=0){
    const q=points[active].qs.findIndex(q=>fold(q)===t)
    if(q!==-1)return direct(select(active,guide.keys[q+1]))
  }
  const known=faq.find(o=>fold(o.title)===t)
  if(known)return direct(answer(known.key))
  const same=guide.documents.filter(o=>o.loc&&fold(o.title)===t)
  if(same.length===1)return direct(card(same[0]))
  let ids=locate(t)
  if(!ids.length&&kana)ids=locate(fold(kana),true)
  if(ids.some(i=>i<0||i>=points.length))return direct(select(-1))
  if(ids.length>=2)return direct(compare(ids[0],ids[1],t))
  let i=ids[0]??active
  if(ids.length&&active>=0&&active!==i&&/ここから|ここと|ここまで/.test(t))return direct(compare(active,i,t))
  const hit=topics.find(o=>o.test.test(x))
  if(!ids.length&&/^(今|いま|この)(の)?(時期|季節|しーずん)(の|は|に)?(おすすめ|楽しみ方|見どころ|みどころ)/.test(t))return direct(answer(guide.seasonTopic[guide.seasonAt()]))
  if(/(いま|今|今日|現在|きょう|明日).*(咲|開花|混雑|見頃|みごろ|営業|開いて|開館|休み|休館|閉ま|通行|工事)/.test(t))return direct(say({text:'当日の混雑や営業、通行の状況はこのガイドでは確認できません。現地の掲示や公式のお知らせをご覧ください。',url:i===14?'https://hanakouji.com/':i===15?'https://kofu-kameyaza.com/':i===17?'https://koshuyumekouji.com/':common.hours.source,suggestions:[common.hours.title,common.closed.title,common.walk.title]}))
  if(i===14&&/食べ|ほうとう|らんち|お団子|甘い|ご飯|ごはん|ぐるめ|郷土料理/.test(t))return direct(select(i,'why'))
  if(i===15&&/人くらい|何人|収容|客席|座席/.test(t))return direct(select(i,'why'))
  if(hit&&['hours','closed','fee','parking','accessibility','shops'].includes(hit.key)){
   const u=i===14?'https://hanakouji.com/':i===15?'https://www.city.kofu.lg.jp/k068/p006436.html':i===17?'https://koshuyumekouji.com/':null
   if(u){
    if(hit.key==='parking'&&i===14)return direct(say({index:i,text:'小江戸甲府花小路に専用駐車場はありません。周辺の有料駐車場を利用してください。',url:u+'access/',suggestions:[common.access.title,name(i)+'を見たい']}))
    if(hit.key==='shops'&&i===14)return direct(answer('shops'))
    if(['hours','closed','fee'].includes(hit.key))return direct(say({index:i,text:i===15?'こうふ亀屋座の開館は通常、午前９時半から午後６時まで。火曜日が休館で、祝日なら翌平日がお休みです。入館は無料ですが、公演の詳細は公式案内でご確認ください。':name(i)+'では、お店ごとに営業時間やお休みが異なります。公式案内から訪ねたいお店を選んでご確認ください。',url:u,suggestions:[name(i)+'を見たい',common.access.title]}))
    return direct(say({index:i,text:name(i)+'については、施設の公式案内でお確かめください。',url:u,suggestions:[name(i)+'を見たい',common.access.title]}))
   }
   if(i===3&&['hours','closed'].includes(hit.key))return direct(say({index:3,text:'鉄門の２階は通常、午前９時から午後４時半まで見学できます。休館は月曜日で、祝日ならその翌日と、年末年始です。',url:common.view.source,suggestions:['鉄門を見たい',common.view.title]}))
   return direct(answer(hit.key))
  }
  if(/天守(閣)?(は|って|が|も|を)?.*(あった|ある|建っ|なかった|ない|実在)|しゃちほこ|鯱瓦/.test(t)&&!/どこ|天守台(には|に何|の中|はある)/.test(t))return direct(select(5,'detail'))
  if(!ids.length&&hit&&(/甲府城|お城|舞鶴城|武田信玄|秀吉|家康|柳沢|石垣|野面積|富士山|城下町|一条小山/.test(t)||['hill','access','walk','view','holes','carvings','sakura','summer','autumn','winter'].includes(hit.key)))return direct(answer(hit.key))
  if(i>=0){
    const p=points[i]
    if(ids.length&&(/(?:番|ばん)$/.test(t)||t===fold(p.name)||t===fold(p.kana)))return direct(select(i))
    if(/標高|ひょうこう|海抜|地面の高さ/.test(t))return direct(say({index:i,text:Number.isFinite(p.elevation)?name(i)+'のピンの位置は、標高約'+p.elevation+'メートルです。':'標高の読み込み後、もう一度お試しください。',suggestions:['ここをもっと',more[0]]}))
    if(/行き方|行けば|向かう|どこにある|どこにあり|どの辺|どこから|どこ$|場所を|どこです|駅から/.test(t)){
     return direct(say({index:i,targeted:true,text:name(i)+'は地図の'+(i+1)+'番です。'+directions[i]+'。',url:i===14?'https://hanakouji.com/access/':i===15?'https://kofu-kameyaza.com/access/':i>=16?p.source:common.access.source,suggestions:[name(i)+'を見たい',common.access.title]}))
    }
    if(/高いところから|真上|横から/.test(t))return direct(say({...select(i,'look'),view:/横/.test(t)?'side':'above'}))
    if(/もっと|ここを|詳し|くわし|続き|深掘|ほかに|他に|さらに/.test(t))return direct(select(i,guide.keys.slice(1).find(k=>!read.has(i+':'+k))||'detail'))
    if(/注意|気をつけ|気を付け|見学の|ひんと/.test(t))return direct(select(i,'season'))
    if(i===5&&/兄弟石|きょうだいいし/.test(t))return direct(select(i,'look'))
    if(i===6&&/高さ|何めーとる|花崗岩/.test(t))return direct(select(i,'look'))
    if(i===6&&/なぜ|理由|由来|水害|恩賜林/.test(t))return direct(select(i,'detail'))
    if(i===8&&/広さ|大きさ/.test(t))return direct(select(i,'look'))
    if(i===14&&/なぜ|理由|どうして|由来|名前|名づけ|名付け/.test(t))return direct(select(i,'detail'))
    if(i===15&&/名前|なぜ|由来|どんな歴史/.test(t))return direct(select(i,'detail'))
    if(i===17&&/いつ|名前|なぜ|由来/.test(t))return direct(select(i,'detail'))
    if(/なぜ|理由|どうして|なんで|由来|意味|役割|役目|何のため|なんのため/.test(t))return direct(select(i,'why'))
    if(/歴史|昔|いつから|いつ.*(建|でき|造|作|復元)|造ら|できた|誰が|建て|復元|明治|江戸時代|年代|何年/.test(t))return direct(select(i,'detail'))
    if(/見えた|みえた|見つけた|見るところ|観察|何を見る|見方|注目|見どころ|みどころ|見所|見える/.test(t))return direct(select(i,'look'))
    if(ids.length){
      if(/(ごらん|見たい|みたい|へ行く|を聞く|案内して|教えて)$/.test(t)||/^[0-9]+(番|ばん)?$/.test(t))return direct(select(i))
      if(hit&&['sakura','summer','autumn','winter','walls','carvings','holes','view'].includes(hit.key))return direct(answer(hit.key))
      if(!/(いくつ|何本|深さ|何人|何年|どれくらい|何めーとる|高さ|広さ|どのくらい)/.test(t))return direct(select(i))
    }
  }
  if(hit)return direct(answer(hit.key))
  if(/^(こんにちは|おはよう|はじめまして|こんばんは|よろしく|はい|お願い|開始|すたーと)/.test(t))return direct(answer('intro'))
  if(/ありがと/.test(t))return direct(say({text:'どういたしまして。どうぞ、ゆっくりお楽しみください。',suggestions:[more[0],common.walk.title]}))
  if(/何人|天気|明日の|営業時間外/.test(t))return direct(unknown())
  return {loc:i+1,query:x}
 }
 const card=d=>d.loc?select(d.loc-1,d.key):answer(d.key)
 function unknown(){return say({text:'手元の資料ではそこまでわかりません。別の質問を選ぶか、場所の名前で聞いてみてください。',suggestions:active>=0?points[active].qs.slice(0,3):start()})}
 function finish(plan,matches){
  const [a,b]=matches
  if(!a||a.score<.89)return unknown()
  if(a.score>.91&&(!b||a.score-b.score>.016))return card(guide.documents[a.id])
  choices=matches.slice(0,2).map(m=>guide.documents[m.id])
  return say({text:'どちらの話に近いですか。'+choices.map(d=>d.title).join('　'),suggestions:choices.map(d=>d.title)})
 }
 return {select,plan,finish,overview(){active=proposed=-1;last=choices=null},begin(){return last?null:answer('intro')},setSpoken(a,text){if(last===a)last={...a,text}},get interest(){return interest}}
}
