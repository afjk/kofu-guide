/* The same Japanese source cards feed direct replies, local retrieval and narration. */
window.faq=(()=>{
 const city='https://www.city.kofu.lg.jp/k068/p003087.html'
 const history='https://www.city.kofu.lg.jp/k096/p005568.html'
 const approach='https://www.pref.yamanashi.jp/maizou-bnk/ko-fu_zyou/koufu_jo_new/koufu_jo_access.html'
 const stone='https://www.pref.yamanashi.jp/maizou-bnk/topics/201-300/0257.html'
 const tower='https://www.pref.yamanashi.jp/bunka/maibun/kuroganemon.html'
 const street='https://hanakouji.com/'
 const card=(key,title,text,source,match)=>({key,title,text,source,match})
 return [
 card('parking','駐車場はある？','一般の車は甲府駅周辺の有料駐車場を利用できます。舞鶴城公園の駐車場は、バスやお体の不自由な方のための予約制です。',city,'駐車|車で|車を|パーキング'),
 card('accessibility','車いすで見学できる？','稲荷櫓には車いすで利用できるトイレがあります。城内には坂や石段があり、この地図では段差のない経路を判別できません。通れる場所は管理事務所にご確認ください。','https://www.pref.yamanashi.jp/shogai-fks/fks-map/detail/o_30334.html','車椅子|車いす|バリアフリー|段差|スロープ|トイレ|お手洗い'),
 card('closed','休館日はいつ？','舞鶴城公園の散策は通年楽しめます。稲荷櫓と山手御門の展示は月曜がお休みで、祝日の場合は翌日がお休みです。年末年始にも休館期間があります。',city,'休館|休園|休み|定休|閉館日|月曜|年末年始'),
 card('hours','何時まで見学できる？','舞鶴城公園は常時開放されています。稲荷櫓は午前９時から午後４時半まで。入館は午後４時までです。山手御門の展示室は午前９時から午後５時までです。',city,'開館|開園|閉園|閉館|営業時間|何時|なんじ|時間帯|いつまで開'),
 card('fee','入園料はかかる？','舞鶴城公園の散策は無料です。稲荷櫓や、線路の北にある山手御門の展示室も無料で見学できます。',city,'料金|入館料|入場料|入園料|有料|無料|チケット|いくら|お金'),
 card('access','甲府駅からの行き方は？','甲府駅南口を出て、東へ歩くと、約２分で舞鶴城公園です。小江戸甲府花小路はお城の南側。山手御門と甲州夢小路には北口が便利です。',approach,'アクセス|行き方|甲府駅から|駅から|最寄|何口|どうやって行'),
 card('shops','食事やお土産なら？','お城の南にある小江戸甲府花小路には、食事や買い物を楽しめるお店が並びます。営業時間やお休みはお店ごとに違うので、公式サイトでお確かめください。',street,'土産|みやげ|食事|グルメ|食べ|ごはん|ご飯|カフェ|お店|店舗|買い物|ランチ|お茶|休憩'),
 card('walk','散策ルートを見せて','お城の石垣をじっくり見るなら短いコース、城下町の雰囲気も楽しむなら花小路を訪ねるコースがおすすめです。',approach,'歩きたい|歩く順|散策|ルート|コース|所要時間|何分かかる|まわり方|回り方'),
 card('carvings','石垣の絵はどこにある？','稲荷櫓の近くの石垣に、鳥や魚の姿が細い線で刻まれています。誰が何のために描いたのかは謎です。線に触れず、光と影を手がかりに探してみてください。',city,'線刻|刻まれ|鳥や魚|石垣の絵|石の絵|落書き'),
 card('holes','石に四角い穴があるのはなぜ？','石を割るためにつけた、矢穴と呼ばれる跡です。甲府城では、築城のころの穴と、江戸時代の中ごろの穴とで、大きさが違うんです。',city,'矢穴|四角い穴|石.*穴|石.*割っ'),
 card('walls','野面積みって何？','甲府城の石垣の多くは、自然の石をそのまま、あるいはざっくりと割って積んだ野面積みです。石の形がばらばらなのに、どこでかみ合っているのか、目でたどってみてください。',stone,'野面|のづら|石垣|石積|石の積み方|いしがき'),
 card('hill','城を築く前はどんな場所？','もともと一条小山と呼ばれていた丘です。ここには武田氏の砦や一蓮寺がありました。地図を横から眺めると、城の中心に向かって土地が高くなる様子がわかります。',history,'一条小山|一蓮寺|地形|もともと|元々|築城前|築く前|城ができる前|丘の名前'),
 card('purpose','なぜ甲府に城を築いたの？','関東に入った徳川家康の動きを見張るためと考えられています。甲斐は、豊臣秀吉が治める地域と家康の領地との境にありました。',history,'家康|築いた理由|なぜ.*(甲府|城)|なんで.*(甲府|城)|何のために.*(城|築)'),
 card('lord','江戸時代の城主は？','江戸時代には徳川家の一族が城主を務めました。のちに城主となった柳沢吉保は、石垣を直し、城下町を整えました。',history,'城主|柳沢|吉保|徳川家|誰が住|江戸時代の甲府城'),
 card('history','甲府城は誰が築いたの？','甲府城が築かれたのは、武田氏が滅んだあとのことです。豊臣秀吉の家臣の加藤氏や浅野氏が築城を進めました。発掘された瓦の家紋にも、その手がかりが残っています。',history,'誰が|だれが|築城|いつ.*(城|でき|作|造|築)|信玄|武田|豊臣|秀吉|浅野|加藤|歴史|れきし|つくった|作った|造った|築いた'),
 card('view','富士山はどこから見える？','晴れて見通しのよい日は、鉄門の２階の窓から南を眺めてみてください。甲府のまちの向こうに富士山が見えることがあります。',tower,'富士山|景色|富士が|眺望|眺め|見晴らし|絶景|見渡せ'),
 card('sakura','春の見どころは？','春は石垣と桜を一緒に眺めてみませんか。お城の南にある花小路から見ると、石の重なりに桜の淡い色がよく映えます。',street,'桜|春|さくら|開花|花見'),
 card('summer','夏の楽しみ方は？','夏はお城の南の花小路で、木陰を選びながらひと休み。石畳に落ちる影の形を見て、上を見上げてみましょう。',street,'夏|なつの'),
 card('autumn','秋の見どころは？','秋は、稲荷櫓の白い壁と、まわりの木々の色に注目してみてください。少し離れて眺めると、石垣の輪郭も引き立ちます。',city,'秋|紅葉|もみじ'),
 card('winter','冬の見どころは？','冬は葉を落とした木々の間から、石垣の角や石段を探してみましょう。地図を横に傾けると、段ごとに高さが変わる様子を見比べられます。',stone,'冬|ふゆの'),
 card('intro','甲府城ってどんなところ？','甲府城へようこそ。石垣の上の天守台からは、城下町を見渡せます。お城の南には小江戸甲府花小路もあります。まずは、どこを見てみましょうか。',history,'甲府城|舞鶴城|こうふじょう|まいづるじょう|お城|城下町|見どころ|みどころ|どんな場所')
 ]
})()
window.guide=(()=>{
 const keys=['intro','detail','why','look','season']
 const documents=[...faq.map(({key,title,text})=>({loc:0,key,title,text}))]
 points.forEach((p,i)=>keys.forEach((key,n)=>documents.push({loc:i+1,key,title:n?p.qs[n-1]:p.name+'はどんなところ？',text:p[key]})))
 // Use the local calendar even when the visitor is in a different time zone.
 const seasonAt=(date=new Date())=>{
   const month=Number(new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Tokyo',month:'numeric'}).format(date))
   return ['winter','spring','summer','autumn'][Math.floor(month%12/3)]
 }
 const seasonTopic={spring:'sakura',summer:'summer',autumn:'autumn',winter:'winter'}
 const stops=points.map((_,i)=>i)
 const pronunciations=points.map(p=>[p.name,p.kana.replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+96))])
 return {documents,keys,seasonAt,seasonTopic,season:seasonAt(),stops,pronunciations}
})()
