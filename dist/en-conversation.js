'use strict'
// Match text and local speech to the same cards, place IDs and camera cues.
// The English path never needs a translation service or the Japanese search model.
window.makeEnglishConversation=function({guide}){
  const {points,faq,gyoenTrails:routes}=window
  const {keys,documents}=guide
  const normalize=s=>String(s??'').normalize('NFKD').toLowerCase()
    .replace(/[\u0300-\u036f'’]/g,'').replace(/#/g,' number ').replace(/[^a-z0-9]+/g,' ').trim()
  const questions=new Map(documents.map(d=>[normalize(d.title),d]))
  const topics=Object.fromEntries(faq.map(f=>[f.key,f]))
  const patterns=faq.map(f=>[f.key,new RegExp(f.match,'i')])
  const local=points.map(p=>p.match.map(m=>new RegExp(m,'i')))
  const aliases=new Map()
  for(const [i,p] of points.entries()){
    for(const alias of [p.name,p.kana,...p.alias]){
      const term=normalize(alias)
      if(term&&!aliases.has(term))aliases.set(term,i)
    }
  }
  // Consume the longest name first. Place names can also contain adjectives used
  // in a height comparison. Standalone dates and quantities are not pins.
  const names=new RegExp('\\b(?:'+[...aliases.keys()].sort((a,b)=>b.length-a.length).join('|')+')\\b','g')
  const words='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ')
  const ordinals='first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth thirteenth fourteenth fifteenth sixteenth seventeenth eighteenth nineteenth twentieth'.split(' ')
  const ordinalPin=new RegExp('\\b('+ordinals.join('|')+') (?:pin|stop|marker|point)\\b','g')
  const numbers=new RegExp('\\b(?:(?:pins?|stops?|markers?|points?|sites?|places?|numbers?|no) )?(?:number )?(\\d+|'+words.join('|')+')\\b','g')
  function locations(q){
    const found=[]
    for(const m of q.matchAll(names))found.push([m.index,aliases.get(m[0])])
    for(const m of q.matchAll(ordinalPin))found.push([m.index,ordinals.indexOf(m[1])])
    for(const m of q.matchAll(numbers)){
      const [term,n]=m
      const lead=q.slice(0,m.index).trim(),after=q.slice(m.index+term.length).trim()
      if(term===n){
        if(/^\d{3,}$/.test(n)||/^(?:meters?|metres?|kilometers?|kilometres?|m|km|feet|steps?|days?|years?|months?|hours?|minutes?|o clock|yen|am|pm|gardens?|ponds?)\b/.test(after))continue
        if(lead&&!/^compare /.test(q)&&!/\b(?:show|me|about|what is|whats|is|at|see|visit|to|go|please|explain|on|of|compare|and|with|versus|vs|between|from|than)$/.test(lead))continue
        if(!lead&&after&&!/^(?:please|thanks|now|again|and|vs|versus|to|what|who|where|why|how|tell|show)\b/.test(after))continue
      }
      found.push([m.index,(Number.isNaN(+n)?words.indexOf(n):+n)-1])
    }
    return [...new Set(found.sort((a,b)=>a[0]-b[0]).map(([,i])=>i))]
  }

  const title=k=>topics[k].title
  const name=i=>points[i].name
  const show=i=>'Show me '+name(i)
  const season=()=>guide.seasonTopic[guide.seasonAt()]
  const nextQuestion='What should I see next?'
  const shortRoute='Show the short route',fullRoute='Show the whole route'
  const hideRoute='Clear route',reverseRoute='Reverse this route'
  const start=()=>['history','walls',season()].map(title)
  const themes=[
    [/stone|walls?|masonry|archaeology/, 'walls', 'look', [5,1,7,2,11,9]],
    [/shopping|town|streets?|food|shops?/, 'town', 'look', [14,15,17,16,13]],
    [/history|edo|meiji/, 'history', 'detail', [4,5,7,6,11,16,1,8,2]],
    [/architecture|buildings?|gates?|turrets?|castles?/, 'architecture', 'why', [3,7,16,12,0,10,15]],
    [/views?|landscapes?|scenery/, 'views', 'look', [5,3,16,9,13]]
  ]
  const focus={sakura:13,autumn:7,summer:14,winter:5,view:3,shops:14,carvings:7,holes:11,walls:5,hill:2}
  const related={
    intro:['history','walls',14],history:['purpose','lord',5],purpose:['history','hill',7],lord:[16,'history','walls'],hill:[2,'walls','history'],
    walls:[5,'carvings','holes'],holes:[11,'walls','carvings'],carvings:[7,'holes','walls'],view:[3,5,16],
    sakura:[13,14,'walk'],autumn:[7,5,'walls'],summer:[14,'shops','walk'],winter:[3,5,'view'],
    access:[0,14,16],shops:[14,15,17],parking:['access','hours','fee'],accessibility:['access','hours',7],fee:['hours','closed','access'],closed:['hours','fee','access']
  }
  const routeOptions=['Show the Castle Town Walk',shortRoute,'Show the Castle to Hanakoji route']
  const comparisons=['Compare 4 and 7','Compare 6 and 15','Compare 15 and 18']
  function routeChoice(q){
    if(/short|quick|stone walls?/.test(q))return 'short'
    if(/long|loop|castle town|yamanote|yume ?koji|north exit/.test(q))return 'loop'
    if(/from (?:koedo )?(?:kofu )?(?:hana ?kou?ji|kameya ?za)|hana ?kou?ji to (?:the )?castle/.test(q))return 'reverse'
    if(/south|hana ?kou?ji|kameya ?za/.test(q))return 'south'
  }
  const official=i=>({14:'https://hanakouji.com/',15:'https://kofu-kameyaza.com/',17:'https://koshuyumekouji.com/'})[i]
  function directions(i){
    return say({index:i,targeted:true,text:name(i)+' is pin '+(i+1)+'. '+points[i].direction,
      url:[14,15].includes(i)?official(i)+'access/':i>=16?points[i].source:topics.access.source,suggestions:[show(i),title('access')]})
  }
  function accessible(){
    return say({index:-1,topic:'stepFree',
      text:'The walks on this map include stone steps. The prefecture’s map shows an approach from the northwest entrance near parking lot two, but there are slopes. I can’t confirm a step-free path from Hanakoji or to the top of the Keep Platform. Please check the official map.',
      url:'https://www.pref.yamanashi.jp/ch-kensetsu/kouen/20240712.html',suggestions:[title('accessibility'),show(4)]})
  }
  function alerts(i){
    return say({text:'I can’t check today’s opening hours, crowds, flowers or closures. Please check the latest notices on site.',
      url:official(i)||topics.hours.source,suggestions:[title('hours'),title('closed'),title('walk')]})
  }
  function siteQuestion(q,i,explicit,topic){
    // The platform and the hypothetical keep are distinct. A 3D model cannot establish that a keep existed.
    if((/\b(?:keep|tenshu|shachihoko)\b/.test(q)&&!/keep platform|keep going/.test(q))||
      i===5&&/\b(?:real|really built|ever built|actually built|hypothetical|exist|existed|reconstruction)\b/.test(q))return select(5,'detail')
    if(/\b(?:the gate|a gate|which gate|the main gate)\b/.test(q)&&!explicit&&i<0)
      return say({text:'Which gate do you mean?',suggestions:[0,3,10,12,16].map(show)})
    if(!explicit&&/^(?:is the tower real|is the model real|is that keep real)$/.test(q))return select(5,'detail')
    if(!explicit&&/^(?:what happened here|what happened to (?:the|this|kofu) castle)$/.test(q)&&i<0)return answer('history')
    if(!explicit&&/\bmonument\b/.test(q)&&/^(?:can i see|show|tell me about|what is|whats)/.test(q)&&!/\bfor\b/.test(q))return select(6)
    if(!explicit&&/\bwhere (?:is|are).*(?:castle|maizuru)\b/.test(q))return answer('access')
    if(!explicit&&/\b(?:how old|what year|what date|which year|date of construction)\b.*\b(?:castle|maizuru)\b/.test(q))return answer('history')
    if(!explicit&&![14,15,17].includes(i)&&/\b(?:gifts?|shops?|souvenirs?)\b/.test(q))return answer('shops')
    if((i===6||/\b(?:monument|obelisk)\b/.test(q))&&/\b(?:purpose|why|for)\b/.test(q))return select(6,'detail')
    if(/\b(?:fuji|mountain view)\b/.test(q))return answer('view')
    if(!explicit&&/\b(?:what (?:was|is) (?:this |the |kofu )?castle for|why.*(?:castle|built|build|here))\b/.test(q))return answer('purpose')
    if(!explicit&&/\bwalls?\b/.test(q)&&!['carvings','holes'].includes(topic))return answer('walls')
    if(!explicit&&/\b(?:park|castle|maizuru)\b/.test(q)&&['hours','closed','fee','parking'].includes(topic))return answer(topic)
    if(!explicit&&/\b(?:who built|who made|who founded|did (?:takeda )?shingen (?:build|make)|builder)\b/.test(q))return answer('history')
    if(i===14&&/\b(?:eat|food|lunch|dishes|dinner|specialties|noodles|hot[o]+)\b/.test(q))return select(i,'why')
    if(i===15&&/\b(?:capacity|people|seats|audience)\b/.test(q))return select(i,'why')
    if(['hours','closed','fee','parking','accessibility','shops'].includes(topic)){
      const url=official(i)
      if(url){
        if(topic==='parking'&&i===14)return say({index:i,text:'Hanakoji has no parking lot of its own. Use a nearby paid lot.',url:url+'access/',suggestions:[title('access'),show(i)]})
        if(topic==='shops'&&i===14)return answer('shops')
        const text=['hours','closed','fee'].includes(topic)?i===15?
          'Kofu Kameyaza usually opens at nine thirty in the morning and closes at six in the evening. It closes on Tuesdays, or the next working day after a Tuesday holiday. Entry is free. Check the official site for shows.':
          'Opening hours and days off vary by shop at '+name(i)+'. Check the official site for details.':
          'Please check the official site for '+name(i)+'.'
        return say({index:i,text,url,suggestions:[show(i),title('access')]})
      }
      if(i===3&&['hours','closed'].includes(topic))return say({index:i,
        text:'The upper floor of the Iron Gate is usually open from nine in the morning to four thirty in the afternoon. It closes on Mondays, or the day after a Monday holiday, and over the New Year.',
        url:topics.view.source,suggestions:[show(3),title('view')]})
      return answer(topic)
    }
    if(!explicit&&topic&&topic!=='intro'&&(/\b(?:castle|shingen|hideyoshi|ieyasu|walls?|stonework)\b/.test(q)||['hill','access','walk','view','holes','carvings','sakura','summer','autumn','winter'].includes(topic)))return answer(topic)
    if(i>=0&&/\b(?:visiting tips?|any advice|what should i know|watch out)\b/.test(q))return select(i,'season')
  }

  let active=-1,previous=-1,last=null,preference=null,quiet=false
  const read=new Set(),seen=new Set()
  function overview(){last=null;active=previous=-1}
  function say(reply){
    const index=reply.index??active
    if(index>=0&&index!==active&&active>=0)previous=active
    active=index
    const suggestions=[...new Set((reply.suggestions||start()).filter(Boolean))]
    return last={contextual:true,...reply,index,suggestions}
  }
  function unknown(){
    return say({unknown:true,text:'I don’t have a verified answer to that. Try one of these questions.',
      suggestions:active>=0?points[active].qs.slice(0,3):start()})
  }
  function select(i,key='intro'){
    const p=points[i]
    if(!p)return say({text:'The map has pins 1 through '+points.length+'. Which one would you like to see?',suggestions:['Pin 1','Pin 2','Pin 3']})
    seen.add(i)
    read.add(i+':'+key)
    const fav=preference?.[2]
    const score=k=>3*read.has(i+':'+k)-(k===fav)
    const suggestions=keys.slice(1).filter(k=>k!==key).sort((a,b)=>score(a)-score(b))
      .slice(0,3).map(k=>p.qs[keys.indexOf(k)-1])
    const route=routes?.current,step=route?.order.indexOf(i)??-1
    if(!quiet&&step>=0){
      const next=route.order[step+1]
      suggestions.unshift(next===undefined?fullRoute:'Next stop, '+name(next))
    }else if(!quiet)suggestions.push(nextQuestion)
    const opening=key==='intro'
    return say({index:i,text:p[key],source:p[key],card:key,opening,targeted:opening||active!==i,suggestions})
  }
  function answer(key){
    const f=topics[key],index=focus[key]??-1
    const suggestions=key==='walk'?routeOptions:(related[key]||['access','hours','fee']).filter(k=>k!==key)
      .map(k=>typeof k==='number'?show(k):title(k))
    const season=({sakura:'spring',summer:'summer',autumn:'autumn',winter:'winter'})[key]
    return say({index,topic:key,overview:index<0,targeted:index>=0,text:f.text,source:f.text,url:f.source,season,suggestions})
  }
  function recommend(){
    const order=[...(preference?.[3]||[]),...guide.stops]
    const i=order.find(n=>n!==active&&!seen.has(n))??(active+1)%points.length
    const r=select(i)
    r.text='Take a look at pin '+(i+1)+', '+name(i)+'. '+r.text
    return r
  }
  const height=/\b(?:elevations?|altitudes?|higher|lower|heights?|how high|sea level|profile|section)\b/
  function compare(a,b,q){
    const x=points[a],y=points[b],section=height.test(q)
    let text
    if(section){
      const u=x.elevation,v=y.elevation
      if([u,v].every(Number.isFinite)){
        text=x.name+' is about '+u+' meters above sea level. '+y.name+' is about '+v+' meters above sea level. '+
          (u===v?'They are at about the same height.':(u>v?x:y).name+' is about '+Math.abs(u-v)+' meters higher.')+
          ' The profile follows a straight line between the two pins.'
      }else text='Please try again when the elevation data has loaded.'
    }else if(/\b(?:far|apart|distance|meters?|metres?|walking|how long)\b/.test(q)){
      const d=Math.round(Math.hypot(x.xy[0]-y.xy[0],x.xy[1]-y.xy[1]))
      text=x.name+' and '+y.name+' are about '+d+' meters apart in a straight line. The walking distance depends on the path.'
    }else text='Pin '+(a+1)+' is '+x.name+'. '+x.fact+' Pin '+(b+1)+' is '+y.name+'. '+y.fact
    const pins=(a+1)+' and '+(b+1)
    return say({index:a,pair:[a,b],section,targeted:true,text,suggestions:[show(a),show(b),section?'Compare '+pins:'Compare the elevations of pins '+pins]})
  }
  function whichPair(){
    return say({text:'Which two places would you like to compare?',suggestions:comparisons})
  }

  // Returning a trail ID changes only the map. GPS always requires a separate action.
  function walking(q){
    if(!routes)return
    const current=routes.current
    const next=q.match(/^next stop (.+)$/)
    if(next&&aliases.has(next[1]))return select(aliases.get(next[1]))
    if(current&&/^(?:next|next (?:stop|pin|place)|whats next|what is next|where to next)$/.test(q)){
      const i=current.order[current.order.indexOf(active)+1]
      if(i!=null)return select(i)
      return say({index:-1,trail:current.id,text:'That’s the last stop. The walk ends at '+current.to+'.',suggestions:[fullRoute,hideRoute]})
    }
    const label=q.replace(/^(?:show|take|follow)(?: me)? (?:the |a )?/,'').replace(/ (?:tour|route)$/,'')
    const labeled=routes.courses.find(c=>label===normalize(c.name))
    if(!labeled&&!/\b(?:routes?|trails?|loops?|shortcut|walking (?:tour|path|course)|short walk|long walk|walk from|show me a walk|reverse it)\b/.test(q))return
    if(/\b(?:comparison|compare|between|difference|train|station|parking|fee|height|elevation)\b/.test(q))return
    if(/\b(?:remove|clear|hide|stop|end|close|cancel|turn off)\b/.test(q))
      return say({index:-1,trail:'clear',text:'The route is hidden.'})
    let id=labeled?.id||routeChoice(q)||current?.id||'loop'
    if(/\b(?:reverse|backwards|other way|opposite direction)\b/.test(q))id=current?.id==='reverse'?'south':'reverse'
    const c=routes.get(id)
    if(!c)return answer('walk')
    const endpoints=c.from===c.to?'starts and ends at '+c.from:'runs from '+c.from+' to '+c.to
    const text=c.name+' '+endpoints+'. '+c.description+' It’s about '+Math.round(c.metres/10)*10+' meters, or '+c.minutes+' minutes of walking. Follow the signs on site.'
    return say({index:-1,trail:id,text,suggestions:[show(c.order[0]),id==='loop'?shortRoute:id==='short'?routeOptions[0]:reverseRoute,hideRoute]})
  }
  function decide(raw){
    const q=normalize(raw).replace(/^(?:could|can|would) you /,'').replace(/^please | please$/g,'')
    // Resolve chips before keyword matching, even when the question names a
    // different point or includes a word such as "second" or "route".
    const doc=questions.get(normalize(raw))||questions.get(q)
    if(doc)return doc.loc?select(doc.loc-1,doc.key):answer(doc.key)
    if(aliases.has(q))return select(aliases.get(q))
    if(/^(?:repeat(?: that| it)?|say (?:that|it) again|play (?:it )?again|again|replay|once more)$/.test(q))
      return last?{...last,replay:true,opening:false}:answer('intro')
    if(/^(?:reset|start over|reset (?:my )?(?:interests|tour|guide)|clear history)$/.test(q)){
      overview();read.clear();seen.clear();preference=null;quiet=false
      return say({...answer('intro'),resetInterest:true})
    }
    if(/^(?:hi|hello|hey|good morning|good afternoon|good evening|help|start|lets begin|start the tour|overview)$/.test(q))return answer('intro')
    if(/^(?:thanks|thank you|thanks a lot|thank you very much)$/.test(q))return say({text:'You’re welcome. Enjoy your visit.',suggestions:[nextQuestion,title('walk')]})
    if(/^(?:no questions|stop asking questions|just (?:give me )?the facts|turn off questions)$/.test(q)){
      quiet=true
      return say({text:'Of course. I’ll keep to the facts.'})
    }
    if(/^(?:ask me questions|turn on questions)$/.test(q)){quiet=false;return answer('intro')}
    if(/^(?:no|no thanks|not now|maybe later|no thank you)$/.test(q))return say({text:'You can pick another place or ask about a different topic.'})
    const choice=q.match(/^(?:the )?(first|second|third|fourth)(?: one| option| question)?$/)
    if(choice&&last){
      const option=last.suggestions[['first','second','third','fourth'].indexOf(choice[1])]
      if(option&&normalize(option)!==q)return decide(option)
    }
    if(/^(?:where am i|where are we|where is this|what is this place|whats here|what is here|what is this|what is it|whats this|tell me about (?:it|this|this place))$/.test(q))
      return active>=0?select(active):answer('intro')
    if(/^(?:more|tell me more(?: about (?:it|this|that|this place|the site))?|go on|sounds good|yes|yes please|please|continue|interesting|wow|go deeper|more details|i see|what else|keep going|of course|sure|and then|what happened next)$/.test(q)){
      if(active>=0)return select(active,keys.slice(1).find(k=>!read.has(active+':'+k))||'detail')
      return last?.suggestions[0]?decide(last.suggestions[0]):answer('intro')
    }
    const ids=locations(q)
    // Ignore names during intent matching. For example, a question about the
    // location of a pin should not become a season, history or height question.
    const intent=q.replace(names,' ').replace(/ +/g,' ').trim()
    const i=ids[0]??active
    if(/\b(?:wheelchairs?|wheel chairs?|accessibility|accessible|step free|barrier free|no stairs|avoid (?:the )?(?:stairs|steps)|without (?:the )?(?:stairs|steps))\b/.test(q))
      return /\b(?:toilets?|restrooms?|bathrooms?)\b/.test(q)?answer('accessibility'):accessible()
    if(/\b(?:weather|forecast|president|cats|moon|mars|born|birthday|favorite color|wifi|wi fi|hotels?)\b/.test(q))return unknown()
    if(/\b(?:now|current|currently|right now|today|tomorrow|this week)\b/.test(q)&&/\b(?:closed?|opening|open|crowds?|crowded|busy|flower\w*|bloom\w*|blossom\w*|leaves|foliage|construction|closures?)\b/.test(q))return alerts(i)
    if(/\b(?:need to|have to|must i)\b.*\b(?:reach|go to|walk to|stand at)\b.*\b(?:pin|marker|point|stop)\b/.test(q))
      return say({text:'There’s no need to reach the marker. Select a pin or say its number to hear the guide.'})
    if(!/\b(?:what time|when|how late)\b/.test(q)&&/\b(?:safe|restricted|off limits|walkable|permitted|private property)\b|\b(?:can|could|may|should) (?:i|we|visitors) (?:still )?(?:go into|enter|swim|climb|cross|walk to|walk on|drive|access)|possible to (?:enter|visit|climb|cross)/.test(q))
      return say({text:'I can’t confirm current access. Please follow the signs on site. You can select the pin from here.'})
    if(/^(?:when|what time|how late) (?:can|may) (?:i|we) (?:enter|get in|visit)$/.test(q))return siteQuestion(q,i,false,'hours')||answer('hours')
    if(/^(?:what is there to see|what is famous here|what are the highlights|whats special about this place|what is your favorite)$/.test(q))return answer('intro')
    if(/^(?:what can (?:i|you|we) see from here|what can i see here)$/.test(q))return active>=0?select(active,'look'):answer('intro')
    if(active<0&&/^(?:how (?:do|can) (?:i|we) get there|where is it|where is this place)$/.test(q))return answer('access')
    const route=walking(q)
    if(route)return route
    if(/^(?:next(?: (?:place|pin|stop|one))?|which (?:stop|pin|point) is next|what else should i see|what (?:do|would) you (?:recommend|suggest)|whats next|what is next|what should i see(?: next)?|where (?:to|should i go) next|recommend\w*|any recommendations|another (?:place|story)|something else|surprise me|skip)$/.test(q))return recommend()
    if(!ids.length&&/^(?:i(?:m| am) interested in |i (?:like|love|enjoy|prefer|would like to see|want to see) |focus on |show me more |tell me more about )/.test(q)){
      const chosen=themes.find(([re])=>re.test(q))
      if(chosen){preference=chosen;return recommend()}
    }
    if(/\b(?:this season|this time of year|seasonal highlights)\b/.test(q)&&!ids.length)return answer(season())
    if(ids.some(n=>!points[n]))return select(-1)
    if(ids.length>2)return whichPair()
    if(ids.length===2)return compare(ids[0],ids[1],intent)
    if(/\b(?:compare|versus|vs|difference|how do they differ|how are they different|from here to|far from here|higher than|lower than)\b/.test(intent)){
      if(ids.length&&active>=0&&active!==i)return compare(active,i,intent)
      if(!ids.length&&active>=0&&previous>=0)return compare(active,previous,intent)
      return whichPair()
    }
    if(/\b(?:castle keep|castle tower|tenshukaku)\b/.test(q)&&!/\b(?:platform|base)\b/.test(q))return select(5,'detail')
    if(ids.length&&/^(?:(?:show|visit|select|open|tell me about|go to|take me to|show me|what is|whats) )?(?:the )?(?:(?:pin|stop|marker|point|place|site|no) )?(?:number )?(?:\d+|[a-z]+)(?: pin| stop| marker| point)?$/.test(q))return select(i)
    if(ids.length&&/^(?:show|show me|tell me about|take me to|lets see|explain|visit|go to|open|select|see|what is|whats|tell me about number|what about|lets visit|id like to see)(?: the)?$/.test(intent))return select(i)
    if(i===6&&/\b(?:monument|obelisk|tower)\b/.test(q)&&/\b(?:height|how high|tall)\b/.test(q)&&!/elevation|sea level/.test(q))return select(6,'look')
    if(i>=0){
      if(/\b(?:what|which) (?:pin|stop|marker|point|number)\b/.test(intent))return say({index:i,targeted:true,text:name(i)+' is pin '+(i+1)+'.',suggestions:[show(i),nextQuestion]})
      if(/\b(?:from above|overhead|side view|from the side|birds eye view|top down)\b/.test(q))
        return say({...select(i,'look'),view:/side/.test(q)?'side':'above'})
      if(height.test(intent)){
        const n=points[i].elevation
        return say({index:i,targeted:!!ids.length,text:Number.isFinite(n)?name(i)+' is about '+n+' meters above sea level.':'Please try again when the elevation data has loaded.',suggestions:[show(i),'Tell me more',nextQuestion]})
      }
      if(/^(?:where(?: is|s| are| exactly)|how (?:do|can) (?:i|we) get to|how to get to|directions to|locate)\b/.test(q)&&
         (ids.length||/^(?:where is it|where exactly|where is that|how do i get there)$/.test(q)))return directions(i)
    }
    const topic=patterns.find(([,re])=>re.test(q))?.[0]
    const special=siteQuestion(q,i,!!ids.length,topic)
    if(special)return special
    if(i>=0){
      // Generic words like "why" must not pull an unrelated question into
      // the previous stop. Specific words still resolve a local follow-up.
      const slot=local[i].findIndex(re=>re.test(intent))
      if(!ids.length&&!topic&&slot>=0&&/^(?:why|what|when|how) (?:is|are|does|do|was|were) /.test(q)&&
          !/\b(?:it|they|we|these|those|here|there|that|this|its|their|you)\b/.test(q)&&
          !local[i][slot].test(q.replace(/^\w+ /,'')))return unknown()
      if(slot>=0)return select(i,keys[slot+1])
      if(/^(?:why|why is that|what for|how come|whats it for|why was it built|what was it used for)$/.test(intent))return select(i,'why')
      if(/\b(?:what should i (?:look|see|notice)|look for|what can i see|what to see|what to look at|closer look)\b/.test(intent))return select(i,'look')
      if(/^(?:history|its history|tell me (?:its|the) history|tell me about its history|when was it built|when|how old is it|more about it)$/.test(intent))return select(i,'detail')
      if(ids.length&&/\b(?:tell me more|details|more about)\b/.test(intent))return select(i,'detail')
      if(ids.length&&!/\b(?:who|why|when|how|what year|whose|where|cost|price|deep|timing)\b/.test(intent))return select(i)
    }
    if(topic)return answer(topic)
    return unknown()
  }
  return {
    select,overview,
    begin(){return last?null:answer('intro')},
    plan(text){return {reply:decide(text)}},
    setSpoken(answer,text){if(last===answer)last={...answer,text}},
    get interest(){return preference?.[1]||'walk'}
  }
}
