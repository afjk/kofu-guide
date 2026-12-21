// Kitten TTS 2 Nano US English. Only guide vocabulary is shipped. The phone
// alphabet and selected entries are adapted from KittenML/kitten-tts-2-nano
// (vocab.json, g2p/cmu_misaki_us.json). See NOTICE.txt for credits and licenses.
// The test in tools/check-vincent-words.mjs checks the spoken content offline.
const ids = {
  ";":1, ":":2, ",":3, ".":4, "!":5, "?":6, "—":9, "…":10, "\"":11, "(":12,
  ")":13, "“":14, "”":15, " ":16, "̃":17, "ʣ":18, "ʥ":19, "ʦ":20, "ʨ":21, "ᵝ":22,
  "ꭧ":23, "A":24, "I":25, "O":31, "Q":33, "S":35, "T":36, "W":39, "Y":41, "ᵊ":42,
  "a":43, "b":44, "c":45, "d":46, "e":47, "f":48, "h":50, "i":51, "j":52, "k":53,
  "l":54, "m":55, "n":56, "o":57, "p":58, "q":59, "r":60, "s":61, "t":62, "u":63,
  "v":64, "w":65, "x":66, "y":67, "z":68, "ɑ":69, "ɐ":70, "ɒ":71, "æ":72, "β":75,
  "ɔ":76, "ɕ":77, "ç":78, "ɖ":80, "ð":81, "ʤ":82, "ə":83, "ɚ":85, "ɛ":86, "ɜ":87,
  "ɟ":90, "ɡ":92, "ɥ":99, "ɨ":101, "ɪ":102, "ʝ":103, "ɯ":110, "ɰ":111, "ŋ":112, "ɳ":113,
  "ɲ":114, "ɴ":115, "ø":116, "ɸ":118, "θ":119, "œ":120, "ɹ":123, "ɾ":125, "ɻ":126, "ʁ":128,
  "ɽ":129, "ʂ":130, "ʃ":131, "ʈ":132, "ʧ":133, "ʊ":135, "ʋ":136, "ʌ":138, "ɣ":139, "ɤ":140,
  "χ":142, "ʎ":143, "ʒ":147, "ʔ":148, "ˈ":156, "ˌ":157, "ː":158, "ʰ":162, "ʲ":164, "↓":169,
  "→":171, "↗":172, "↘":173, "ᵻ":177, "ʕ":7, "ħ":8, "ˤ":26, "ʑ":27, "ʏ":28,
}

const words = {
  // Local names, context-specific pronunciations and weak forms.
  to:'tə', for:'fəɹ', and:'ənd', can:'kən', of:'əv',
  from:'fɹəm', was:'wəz', an:'ən', is:'ɪz', are:'əɹ',
  lead:'lˈid', use:'jˈuz', separate:'sˈɛpəɹət', gps:'ʤˌi pˌi ˈɛs', edo:'ˈɛdO',
  showa:'ʃˈOwɑ', meiji:'mˈAʤi', fuji:'fˈuʤi', yamanashi:'jˌɑmɑnˈɑʃi', tokyo:'tˈOkjO',
  kofu:'kˈOfu', uchimatsukage:'ˌuʧimɑtsukˈɑɡɛ', uchimatsukagemon:'ˌuʧimɑtsukˈɑɡɛmˌOn', sotomatsukage:'sˌOtOmɑtsukˈɑɡɛ', yakata:'jɑkˈɑtɑ',
  maizuru:'mˈIzuɹu', butokuden:'bˌutOkudˈɛn', nozurazumi:'nˌOzuɹɑzˈumi', ninomaru:'nˌinOmˈɑɹu', naka:'nˈɑkɑ',
  mon:'mˈOn', ato:'ˈɑtO', kuroganemon:'kˌuɹOɡˈɑnɛmˌOn', kurogane:'kuɹˌOɡˈɑnɛ', honmaru:'hOnmˈɑɹu',
  tenshu:'tˈɛnʃu', tenshudai:'tˌɛnʃudˈI', shaonhi:'ʃɑˈOnhi', inari:'inˈɑɹi', yagura:'jˈɑɡuɹɑ',
  ushitora:'ˌuʃitˈOɹɑ', enshogura:'ɛnʃˌOɡˈuɹɑ', sukiya:'sukˈijɑ', kuruwa:'kuɹˈuwɑ', kuruwamon:'kuɹˌuwɑmˈOn',
  kaji:'kˈɑʤi', yuki:'jˈuki', yukibashi:'jˌukibˈɑʃi', koedo:'kOˈɛdO', hanakoji:'hˌɑnɑkˈOʤi',
  kameyaza:'kˌɑmɛjˈɑzɑ', yamanote:'jˌɑmɑnˈOtɛ', gomon:'ɡˈOmOn', koshu:'kˈOʃu', yume:'jˈumɛ',
  koji:'kˈOʤi', takeda:'tɑkˈɛdɑ', shingen:'ʃˈɪŋɡɛn', tokugawa:'tˌOkuɡˈɑwɑ', ieyasu:'ˌiɛjˈɑsu',
  hideyoshi:'hˌidɛjˈOʃi', toyotomi:'tˌOjOtˈOmi', kato:'kˈɑtO', asano:'ɑsˈɑnO', anagura:'ˌɑnɑɡˈuɹɑ',
  bishamon:'bˌiʃɑmˈOn', easternmost:'ˈistəɹnmˌOst', gakuya:'ɡɑkˈujɑ', gateposts:'ɡˈAtpˌOsts', hoto:'hˈOtO',
  ichijo:'ˌiʧiʤˈO', ichirenji:'ˌiʧiɹˈɛnʤi', kanto:'kˈɑntO', kugurido:'kˌuɡuɹˈidO', miso:'mˈisO',
  partway:'pˈɑɹtwˌA', paulownia:'pɔlˈOniə', quarried:'kwˈɔɹid', sakuramachi:'sˌɑkuɹɑmˈɑʧi', stonework:'stˈOnwˌɜɹk',
  tatsumi:'tɑtsˈumi', yaguramon:'jˌɑɡuɹˈɑmOn', yakuimon:'jˌɑkuˈimOn', yanagisawa:'jˌɑnɑɡisˈɑwɑ', yoshiyasu:'jˌOʃijˈɑsu',

  // CMU subset
  a:'ə', about:'əbˈWt', above:'əbˈʌv', access:'ˈæksˌɛs', accessible:'əksˈɛsəbᵊl',
  across:'əkɹˈɔs', added:'ˈædᵻd', admission:'ədmˈɪʃən', after:'ˈæftəɹ', afternoon:'ˌæftəɹnˈun',
  again:'əɡˈɛn', against:'əɡˈɛnst', ahead:'əhˈɛd', alive:'əlˈIv', all:'ˈɔl',
  along:'əlˈɔŋ', also:'ˈɔlsO', always:'ˈɔlwˌAz', am:'ˈæm', another:'ʌnˈʌðəɹ',
  answer:'ˈænsəɹ', any:'ˈɛni', apart:'əpˈɑɹt', approach:'əpɹˈOʧ', archaeologists:'ˌɑɹkiˈɑləʤɪsts',
  area:'ˈɛɹiə', armor:'ˈɑɹməɹ', arms:'ˈɑɹmz', around:'əɹˈWnd', art:'ˈɑɹt',
  as:'ˈæz', ask:'ˈæsk', asking:'ˈæskɪŋ', at:'ˈæt', attack:'ətˈæk',
  autumn:'ˈɔTəm', avoid:'əvˈYd', away:'əwˈA', back:'bˈæk', backward:'bˈækwəɹd',
  bailey:'bˈAli', baileys:'bˈAliz', bare:'bˈɛɹ', base:'bˈAs', beams:'bˈimz',
  bearing:'bˈɛɹɪŋ', became:'bɪkˈAm', bedrock:'bˈɛdɹˌɑk', been:'bˈɪn', before:'bəfˈɔɹ',
  began:'bəɡˈæn', begin:'bəɡˈɪn', begins:'bəɡˈɪnz', behind:'bəhˈInd', bell:'bˈɛl',
  below:'bəlˈO', beneath:'bənˈiθ', beside:'bəsˈId', best:'bˈɛst', between:'bətwˈin',
  beyond:'bɪˈɑnd', big:'bˈɪɡ', birds:'bˈɜɹdz', block:'blˈɑk', blocks:'blˈɑks',
  blossoms:'blˈɑsəmz', border:'bˈɔɹdəɹ', both:'bˈOθ', boxes:'bˈɑksᵻz', braces:'bɹˈAsᵻz',
  branches:'bɹˈænʧəz', break:'bɹˈAk', bridge:'bɹˈɪʤ', bring:'bɹˈɪŋ', bringing:'bɹˈɪŋɪŋ',
  brings:'bɹˈɪŋz', brother:'bɹˈʌðəɹ', build:'bˈɪld', builders:'bˈɪldəɹz', building:'bˈɪldɪŋ',
  buildings:'bˈɪldɪŋz', built:'bˈɪlt', buried:'bˈɛɹid', buses:'bˈʌsᵻz', bustle:'bˈʌsᵊl',
  bustling:'bˈʌsᵊlɪŋ', but:'bˈʌt', buy:'bˈI', by:'bˈI', called:'kˈɔld',
  came:'kˈAm', "can't":'kˈænt', cannot:'kˈænɑt', care:'kˈɛɹ', carved:'kˈɑɹvd',
  carvings:'kˈɑɹvɪŋz', castle:'kˈæsᵊl', catching:'kˈæʧɪŋ', center:'sˈɛntəɹ', chamber:'ʧˈAmbəɹ',
  chat:'ʧˈæt', check:'ʧˈɛk', cherry:'ʧˈɛɹi', choose:'ʧˈuz', city:'sˈɪTi',
  clad:'klˈæd', clan:'klˈæn', clear:'klˈɪɹ', climb:'klˈIm', clock:'klˈɑk',
  close:'klˈOs', closed:'klˈOzd', closer:'klˈOsəɹ', closes:'klˈOzəz', closing:'klˈOzɪŋ',
  closures:'klˈOʒəɹz', clues:'klˈuz', colors:'kˈʌləɹz', come:'kˈʌm', coming:'kˈʌmɪŋ',
  compare:'kəmpˈɛɹ', confirm:'kənfˈɜɹm', connect:'kənˈɛkt', connects:'kənˈɛkts', construction:'kənstɹˈʌkʃən',
  continue:'kəntˈɪnju', copper:'kˈɑpəɹ', corner:'kˈɔɹnəɹ', corners:'kˈɔɹnəɹz', course:'kˈɔɹs',
  courtyards:'kˈɔɹtjˌɑɹdz', covered:'kˈʌvəɹd', crest:'kɹˈɛst', crests:'kɹˈɛsts', cross:'kɹˈɔs',
  crosses:'kɹˈɔsᵻz', crossing:'kɹˈɔsɪŋ', crosswalk:'kɹˈɑswˌɑk', crowds:'kɹˈWdz', current:'kˈɜɹənt',
  cut:'kˈʌt', cutting:'kˈʌTɪŋ', dance:'dˈæns', data:'dˈATə', dates:'dˈAts',
  day:'dˈA', days:'dˈAz', dedicated:'dˈɛdəkATᵻd', dee:'dˈi', deep:'dˈip',
  defenses:'dəfˈɛnsᵻz', depends:'dəpˈɛndz', design:'dəzˈIn', destroyed:'dəstɹˈYd', details:'dətˈAlz',
  did:'dˈɪd', different:'dˈɪfəɹənt', disabilities:'dɪsəbˈɪləTiz', dish:'dˈɪʃ', dishes:'dˈɪʃəz',
  distance:'dˈɪstᵊns', divided:'dəvˈIdᵻd', dividing:'dəvˈIdɪŋ', do:'dˈu', does:'dˈʌz',
  "don't":'dˈOnt', door:'dˈɔɹ', doors:'dˈɔɹz', doorway:'dˈɔɹwˌA', down:'dˈWn',
  draws:'dɹˈɔz', dressing:'dɹˈɛsɪŋ', drew:'dɹˈu', drove:'dɹˈOv', dumplings:'dˈʌmplɪŋz',
  during:'dˈʊɹɪŋ', each:'ˈiʧ', early:'ˈɜɹli', earthen:'ˈɜɹθᵊn', east:'ˈist',
  eastern:'ˈistəɹn', eat:'ˈit', eaves:'ˈivz', edge:'ˈɛʤ', edges:'ˈɛʤəz',
  eight:'ˈAt', eighteen:'Atˈin', eighty:'ˈATi', either:'ˈiðəɹ', elevation:'ˌɛləvˈAʃən',
  elevations:'ˌɛləvˈAʃənz', eleven:'əlˈɛvən', else:'ˈɛls', elsewhere:'ˈɛlswˌɛɹ', emperor:'ˈɛmpəɹəɹ',
  enclose:'ɪnklˈOz', enclosed:'ɪnklˈOzd', end:'ˈɛnd', ended:'ˈɛndᵻd', ends:'ˈɛndz',
  english:'ˈɪŋɡlɪʃ', enjoy:'ˌɛnʤˈY', enormous:'ɪnˈɔɹməs', entered:'ˈɛntəɹd', entrance:'ˈɛntɹəns',
  entrances:'ˈɛntɹənsᵻz', entry:'ˈɛntɹi', etched:'ˈɛʧt', even:'ˈivən', evening:'ˈivnɪŋ',
  event:'əvˈɛnt', ever:'ˈɛvəɹ', everyone:'ˈɛvɹiwˌʌn', evidence:'ˈɛvədᵊns', exactly:'ɪɡzˈæktli',
  excavated:'ˈɛkskəvˌATᵻd', excavation:'ˌɛkskəvˈAʃən', excavations:'ˌɛkskəvˈAʃənz', exhibition:'ˌɛksəbˈɪʃən', exhibits:'ɪɡzˈɪbəts',
  exit:'ˈɛɡzət', exposed:'ɪkspˈOzd', extended:'ɪkstˈɛndᵻd', eyes:'ˈIz', face:'fˈAs',
  faces:'fˈAsᵻz', facts:'fˈækts', fall:'fˈɔl', families:'fˈæməliz', family:'fˈæməli',
  far:'fˈɑɹ', farther:'fˈɑɹðəɹ', feel:'fˈil', feet:'fˈit', fence:'fˈɛns',
  fields:'fˈildz', fifteen:'fəftˈin', fifty:'fˈɪfti', find:'fˈInd', fine:'fˈIn',
  fire:'fˈIəɹ', firmer:'fˈɜɹməɹ', first:'fˈɜɹst', fish:'fˈɪʃ', fitted:'fˈɪTᵻd',
  five:'fˈIv', flat:'flˈæt', flight:'flˈIt', flights:'flˈIts', flooding:'flˈʌdɪŋ',
  floor:'flˈɔɹ', flower:'flˈWəɹ', flowers:'flˈWəɹz', follow:'fˈɑlO', following:'fˈɑlOɪŋ',
  follows:'fˈɑlOz', food:'fˈud', foot:'fˈʊt', forced:'fˈɔɹst', forests:'fˈɔɹəsts',
  form:'fˈɔɹm', former:'fˈɔɹməɹ', fort:'fˈɔɹt', forty:'fˈɔɹTi', found:'fˈWnd',
  foundation:'fWndˈAʃən', four:'fˈɔɹ', fourteen:'fˈɔɹtˈin', fourth:'fˈɔɹθ', fragile:'fɹˈæʤəl',
  frame:'fɹˈAm', free:'fɹˈi', front:'fɹˈʌnt', fruit:'fɹˈut', full:'fˈʊl',
  galleries:'ɡˈæləɹiz', garden:'ɡˈɑɹdᵊn', gate:'ɡˈAt', gates:'ɡˈAts', gateway:'ɡˈAtwˌA',
  gave:'ɡˈAv', get:'ɡˈɛt', gift:'ɡˈɪft', give:'ɡˈɪv', gives:'ɡˈɪvz',
  go:'ɡˈO', going:'ɡˈOɪŋ', gold:'ɡˈOld', good:'ɡˈʊd', goodbye:'ɡˌʊdbˈI',
  goods:'ɡˈʊdz', granite:'ɡɹˈænət', grant:'ɡɹˈænt', gratitude:'ɡɹˈæTətˌud', great:'ɡɹˈAt',
  ground:'ɡɹˈWnd', grounds:'ɡɹˈWndz', groups:'ɡɹˈups', guard:'ɡˈɑɹd', guards:'ɡˈɑɹdz',
  guide:'ɡˈId', gunpowder:'ɡˈʌnpˌWdəɹ', had:'hˈæd', half:'hˈæf', hall:'hˈɔl',
  halves:'hˈævz', happened:'hˈæpənd', has:'hˈæz', have:'hˈæv', he:'hˈi',
  head:'hˈɛd', hear:'hˈɪɹ', heart:'hˈɑɹt', heavy:'hˈɛvi', height:'hˈIt',
  held:'hˈɛld', hello:'həlˈO', help:'hˈɛlp', helped:'hˈɛlpt', here:'hˈɪɹ',
  hidden:'hˈɪdᵊn', higher:'hˈIəɹ', hill:'hˈɪl', hilltop:'hˈɪltˌɑp', him:'hˈɪm',
  his:'hˈɪz', history:'hˈɪstəɹi', hold:'hˈOld', holes:'hˈOlz', holiday:'hˈɑlədˌA',
  hollow:'hˈɑlO', hope:'hˈOp', hours:'ˈWəɹz', houses:'hˈWsᵻz', how:'hˈW',
  hundred:'hˈʌndɹəd', i:'ˈI', "i'll":'ˈIl', identify:'IdˈɛntəfˌI', if:'ˈɪf',
  imagine:'ˌɪmˈæʤᵊn', imperial:'ˌɪmpˈɪɹiəl', improved:'ˌɪmpɹˈuvd', improves:'ˌɪmpɹˈuvz', in:'ɪn',
  include:'ˌɪnklˈud', including:'ˌɪnklˈudɪŋ', ingredients:'ˌɪnɡɹˈidiənts', inside:'ˌɪnsˈId', instead:'ˌɪnstˈɛd',
  into:'ˈɪntu', iron:'ˈIəɹn', irregular:'ˌɪɹɹˈɛɡjələɹ', it:'ˈɪt', "it's":'ˈɪts',
  its:'ˈɪts', japanese:'ʤˌæpənˈiz', joints:'ʤˈYnts', juice:'ʤˈus', just:'ʤˈʌst',
  jutting:'ʤˈʌTɪŋ', kai:'kˈI', keep:'kˈip', kept:'kˈɛpt', kilometers:'kəlˈɑmˌʌTəɹz',
  kitchen:'kˈɪʧən', know:'nˈO', known:'nˈOn', koyama:'kOjˈɑmə', label:'lˈAbᵊl',
  laid:'lˈAd', land:'lˈænd', landmark:'lˈændmˌɑɹk', lands:'lˈændz', lane:'lˈAn',
  lanterns:'lˈæntəɹnz', large:'lˈɑɹʤ', last:'lˈæst', later:'lˈATəɹ', latest:'lˈATᵻst',
  lay:'lˈA', leading:'lˈidɪŋ', leads:'lˈidz', leaf:'lˈif', leaning:'lˈinɪŋ',
  leaves:'lˈivz', leaving:'lˈivɪŋ', left:'lˈɛft', let:'lˈɛt', lets:'lˈɛts',
  level:'lˈɛvᵊl', lie:'lˈI', lies:'lˈIz', light:'lˈIt', like:'lˈIk',
  line:'lˈIn', lined:'lˈInd', lines:'lˈInz', linked:'lˈɪŋkt', links:'lˈɪŋks',
  listening:'lˈɪsᵊnɪŋ', little:'lˈɪTᵊl', loaded:'lˈOdᵻd', local:'lˈOkᵊl', locate:'lˈOkˌAt',
  location:'lOkˈAʃən', lock:'lˈɑk', long:'lˈɔŋ', look:'lˈʊk', looked:'lˈʊkt',
  looking:'lˈʊkɪŋ', lord:'lˈɔɹd', lot:'lˈɑt', lots:'lˈɑts', made:'mˈAd',
  main:'mˈAn', make:'mˈAk', many:'mˈɛni', map:'mˈæp', mark:'mˈɑɹk',
  marker:'mˈɑɹkəɹ', markings:'mˈɑɹkɪŋz', marks:'mˈɑɹks', masonry:'mˈAsᵊnɹi', masons:'mˈAsᵊnz',
  massive:'mˈæsɪv', matching:'mˈæʧɪŋ', may:'mˈA', me:'mˈi', mean:'mˈin',
  means:'mˈinz', measured:'mˈɛʒəɹd', measures:'mˈɛʒəɹz', members:'mˈɛmbəɹz', memory:'mˈɛməɹi',
  meters:'mˈiTəɹz', middle:'mˈɪdᵊl', might:'mˈIt', minute:'mˈɪnət', minutes:'mˈɪnəts',
  mirror:'mˈɪɹəɹ', mistake:'mɪstˈAk', moat:'mˈOt', moisture:'mˈYsʧəɹ', monday:'mˈʌndi',
  mondays:'mˈʌndiz', money:'mˈʌni', monument:'mˈɑnjumənt', moon:'mˈun', more:'mˈɔɹ',
  morning:'mˈɔɹnɪŋ', mount:'mˈWnt', mountain:'mˈWntən', mountains:'mˈWntənz', moved:'mˈuvd',
  much:'mˈʌʧ', museum:'mjuzˈiəm', mystery:'mˈɪstəɹi', name:'nˈAm', natural:'nˈæʧəɹəl',
  near:'nˈɪɹ', nearby:'nˈɪɹbˈI', nearly:'nˈɪɹli', need:'nˈid', new:'nˈu',
  next:'nˈɛkst', nine:'nˈIn', nineteen:'nˈIntˈin', ninety:'nˈInti', no:'nˈO',
  noodle:'nˈudᵊl', noodles:'nˈudᵊlz', normally:'nˈɔɹməli', north:'nˈɔɹθ', northeast:'nˌɔɹθˈist',
  northwest:'nˌɔɹθwˈɛst', not:'nˈɑt', notices:'nˈOTəsᵻz', now:'nˈW', number:'nˈʌmbəɹ',
  occupy:'ˈɑkjəpˌI', off:'ˈɔf', office:'ˈɔfəs', offices:'ˈɔfəsᵻz', official:'əfˈɪʃᵊl',
  often:'ˈɔfən', oh:'ˈO', old:'ˈOld', on:'ˈɑn', once:'wˈʌns',
  one:'wˈʌn', open:'ˈOpən', opened:'ˈOpənd', opening:'ˈOpənɪŋ', opens:'ˈOpənz',
  or:'ˈɔɹ', ornamental:'ˌɔɹnəmˈɛntᵊl', other:'ˈʌðəɹ', out:'ˈWt', outer:'ˈWTəɹ',
  outline:'ˈWtlˌIn', outlines:'ˈWtlˌInz', outside:'ˈWtsˈId', over:'ˈOvəɹ', overlooking:'ˈOvəɹlˌʊkɪŋ',
  own:'ˈOn', paid:'pˈAd', pair:'pˈɛɹ', palace:'pˈæləs', pale:'pˈAl',
  park:'pˈɑɹk', parking:'pˈɑɹkɪŋ', part:'pˈɑɹt', pass:'pˈæs', passage:'pˈæsəʤ',
  passing:'pˈæsɪŋ', past:'pˈæst', pasta:'pˈɑstə', patch:'pˈæʧ', path:'pˈæθ',
  pause:'pˈɔz', paved:'pˈAvd', paving:'pˈAvɪŋ', pedestrian:'pədˈɛstɹiən', people:'pˈipᵊl',
  performance:'pəɹfˈɔɹməns', performers:'pəɹfˈɔɹməɹz', period:'pˈɪɹiəd', person:'pˈɜɹsᵊn', photograph:'fˈOTəɡɹˌæf',
  pick:'pˈɪk', pin:'pˈɪn', pinpoint:'pˈɪnpˌYnt', pins:'pˈɪnz', place:'plˈAs',
  places:'plˈAsᵻz', plan:'plˈæn', plans:'plˈænz', plates:'plˈAts', platform:'plˈætfˌɔɹm',
  playhouse:'plˈAhˌWs', please:'plˈiz', plenty:'plˈɛnti', point:'pˈYnt', pointed:'pˈYntᵻd',
  possible:'pˈɑsəbᵊl', post:'pˈOst', posts:'pˈOsts', prefectural:'pɹifˈɛkʧəɹəl', prefecture:'pɹˈifˌɛkʧəɹ',
  present:'pɹˈɛzᵊnt', price:'pɹˈIs', probably:'pɹˈɑbəblˌi', produce:'pɹədˈus', profile:'pɹˈOfˌIl',
  projection:'pɹəʤˈɛkʃən', protected:'pɹətˈɛktᵻd', province:'pɹˈɑvəns', public:'pˈʌblɪk', put:'pˈʊt',
  questions:'kwˈɛsʧənz', railway:'ɹˈAlwˌA', reach:'ɹˈiʧ', real:'ɹˈil', rebuilt:'ɹibˈɪlt',
  recall:'ɹˈikˌɔl', reconstruct:'ɹˌikənstɹˈʌkt', reconstructed:'ɹˌikənstɹˈʌktᵻd', reconstruction:'ɹˌikənstɹˈʌkʃən', records:'ɹəkˈɔɹdz',
  recover:'ɹəkˈʌvəɹ', recreate:'ɹˈɛkɹiˌAt', region:'ɹˈiʤᵊn', regions:'ɹˈiʤənz', relate:'ɹəlˈAt',
  remains:'ɹəmˈAnz', removed:'ɹimˈuvd', repaired:'ɹəpˈɛɹd', resembles:'ɹəzˈɛmbᵊlz', reservation:'ɹˌɛzəɹvˈAʃən',
  restroom:'ɹˈɛstɹˌum', reveal:'ɹəvˈil', revealed:'ɹəvˈild', reverse:'ɹəvˈɜɹs', revived:'ɹəvˈIvd',
  rice:'ɹˈIs', right:'ɹˈIt', rise:'ɹˈIz', rises:'ɹˈIzəz', rising:'ɹˈIzɪŋ',
  road:'ɹˈOd', rock:'ɹˈɑk', roof:'ɹˈuf', roofs:'ɹˈufs', room:'ɹˈum',
  rooms:'ɹˈumz', roughly:'ɹˈʌfli', route:'ɹˈut', row:'ɹˈO', rows:'ɹˈOz',
  ruled:'ɹˈuld', run:'ɹˈʌn', running:'ɹˈʌnɪŋ', runs:'ɹˈʌnz', rushing:'ɹˈʌʃɪŋ',
  safe:'sˈAf', safely:'sˈAfli', same:'sˈAm', say:'sˈA', schedule:'skˈɛʤʊl',
  sea:'sˈi', seam:'sˈim', seats:'sˈits', second:'sˈɛkənd', section:'sˈɛkʃən',
  see:'sˈi', select:'səlˈɛkt', sense:'sˈɛns', serve:'sˈɜɹv', served:'sˈɜɹvd',
  serves:'sˈɜɹvz', set:'sˈɛt', sets:'sˈɛts', seven:'sˈɛvən', seventeen:'sˈɛvəntˈin',
  seventy:'sˈɛvənti', severe:'səvˈɪɹ', shade:'ʃˈAd', shadow:'ʃˈædˌO', shall:'ʃˈæl',
  shape:'ʃˈAp', shapes:'ʃˈAps', sharp:'ʃˈɑɹp', shop:'ʃˈɑp', shopping:'ʃˈɑpɪŋ',
  shops:'ʃˈɑps', short:'ʃˈɔɹt', should:'ʃˈʊd', show:'ʃˈO', shows:'ʃˈOz',
  shrine:'ʃɹˈIn', side:'sˈId', sides:'sˈIdz', sidewalk:'sˈIdwˌɔk', sign:'sˈIn',
  signal:'sˈɪɡnəl', signs:'sˈInz', silvery:'sˈɪlvəɹi', single:'sˈɪŋɡᵊl', site:'sˈIt',
  sits:'sˈɪts', six:'sˈɪks', sixteen:'səkstˈin', sixty:'sˈɪksti', size:'sˈIz',
  slopes:'slˈOps', small:'smˈɔl', smoked:'smˈOkt', snack:'snˈæk', so:'sˈO',
  soft:'sˈɑft', solid:'sˈɑləd', some:'sˈʌm', soon:'sˈun', sorry:'sˈɑɹi',
  sound:'sˈWnd', south:'sˈWθ', souvenirs:'sˌuvənˈɪɹz', space:'spˈAs', spans:'spˈænz',
  sparkled:'spˈɑɹkᵊld', split:'splˈɪt', splitting:'splˈɪTɪŋ', spot:'spˈɑt', spring:'spɹˈɪŋ',
  square:'skwˈɛɹ', stacked:'stˈækt', stage:'stˈAʤ', staggered:'stˈæɡəɹd', stand:'stˈænd',
  standing:'stˈændɪŋ', stands:'stˈændz', start:'stˈɑɹt', starts:'stˈɑɹts', station:'stˈAʃən',
  status:'stˈæTəs', stay:'stˈA', step:'stˈɛp', steps:'stˈɛps', still:'stˈɪl',
  stone:'stˈOn', stones:'stˈOnz', stood:'stˈʊd', stop:'stˈɑp', stops:'stˈɑps',
  store:'stˈɔɹ', storehouse:'stˈɔɹhˌWs', storehouses:'stˈɔɹhˌWzəz', stories:'stˈɔɹiz', story:'stˈɔɹi',
  storytelling:'stˈɔɹitˌɛlɪŋ', straight:'stɹˈAt', street:'stɹˈit', streets:'stɹˈits', stroll:'stɹˈOl',
  style:'stˈIl', suggest:'səɡʤˈɛst', suggests:'səɡʤˈɛsts', summer:'sˈʌməɹ', sun:'sˈʌn',
  support:'səpˈɔɹt', supported:'səpˈɔɹTᵻd', supports:'səpˈɔɹts', surrounding:'səɹˈWndɪŋ', surrounds:'səɹˈWndz',
  survive:'səɹvˈIv', survived:'səɹvˈIvd', survives:'səɹvˈIvz', sweet:'swˈit', sweets:'swˈits',
  taisho:'tˈAʃO', take:'tˈAk', taken:'tˈAkən', takes:'tˈAks', taking:'tˈAkɪŋ',
  tall:'tˈɔl', taste:'tˈAst', tell:'tˈɛl', temple:'tˈɛmpᵊl', ten:'tˈɛn',
  terrace:'tˈɛɹəs', terraces:'tˈɛɹəsᵻz', than:'ðˈæn', thank:'θˈæŋk', thanks:'θˈæŋks',
  that:'ðˈæt', "that's":'ðˈæts', the:'ðə', theater:'θˈiəTəɹ', their:'ðˈɛɹ',
  them:'ðˈɛm', theme:'θˈim', then:'ðˈɛn', there:'ðˈɛɹ', "there's":'ðˈɛɹz',
  these:'ðˈiz', they:'ðˈA', thick:'θˈɪk', thirteen:'θˈɜɹtˈin', thirty:'θˈɜɹdˌi',
  this:'ðˈɪs', those:'ðˈOz', thousand:'θˈWzᵊnd', three:'θɹˈi', through:'θɹˈu',
  ticket:'tˈɪkət', tiers:'tˈɪɹz', tiled:'tˈIld', tiles:'tˈIlz', tilt:'tˈɪlt',
  timber:'tˈɪmbəɹ', timbers:'tˈɪmbəɹz', time:'tˈIm', today:'tᵻdˈA', "today's":'tᵻdˈAz',
  together:'təɡˈɛðəɹ', told:'tˈOld', too:'tˈu', took:'tˈʊk', top:'tˈɑp',
  topic:'tˈɑpɪk', touching:'tˈʌʧɪŋ', toward:'təwˈɔɹd', tower:'tˈWəɹ', town:'tˈWn',
  townhouses:'tˈWnhˌWsᵻz', trace:'tɹˈAs', traces:'tɹˈAsᵻz', track:'tɹˈæk', tracks:'tɹˈæks',
  traditional:'tɹədˈɪʃᵊnəl', traffic:'tɹˈæfɪk', tree:'tɹˈi', try:'tɹˈI', tuesday:'tˈuzdi',
  tuesdays:'tˈuzdˌAz', turn:'tˈɜɹn', turret:'tˈɜɹət', turrets:'tˈɜɹəts', twelve:'twˈɛlv',
  twenty:'twˈɛnti', two:'tˈu', under:'ˈʌndəɹ', underground:'ˈʌndəɹɡɹˌWnd', until:'ʌntˈɪl',
  unusually:'ʌnjˈuʒˌuəli', up:'ˈʌp', upper:'ˈʌpəɹ', upstairs:'əpstˈɛɹz', us:'ˈʌs',
  used:'jˈuzd', using:'jˈuzɪŋ', usually:'jˈuʒəwəli', variety:'vəɹˈIəTi', vary:'vˈɛɹi',
  vast:'vˈæst', venue:'vˈɛnju', verified:'vˈɛɹəfˌId', vertical:'vˈɜɹTəkᵊl', very:'vˈɛɹi',
  view:'vjˈu', viewing:'vjˈuɪŋ', visible:'vˈɪzəbᵊl', visit:'vˈɪzət', visitors:'vˈɪzəTəɹz',
  walk:'wˈɔk', walking:'wˈɔkɪŋ', walks:'wˈɔks', wall:'wˈɔl', walls:'wˈɔlz',
  wanted:'wˈɔntᵻd', watch:'wˈɑʧ', water:'wˈɔTəɹ', way:'wˈA', we:'wˈi',
  weapons:'wˈɛpənz', wedges:'wˈɛʤəz', weekday:'wˈikdˌA', welcome:'wˈɛlkəm', well:'wˈɛl',
  wells:'wˈɛlz', went:'wˈɛnt', were:'wˈɜɹ', west:'wˈɛst', what:'wˈʌt',
  "what's":'wˈʌts', wheelchair:'wˈilʧˌɛɹ', when:'wˈɛn', whenever:'wɛnˈɛvəɹ', where:'wˈɛɹ',
  whether:'wˈɛðəɹ', which:'wˈɪʧ', while:'wˈIl', white:'wˈIt', who:'hˈu',
  whole:'hˈOl', why:'wˈI', wide:'wˈId', windows:'wˈɪndOz', winery:'wˈInəɹi',
  winter:'wˈɪntəɹ', with:'wˈɪð', without:'wɪθˈWt', wooden:'wˈʊdᵊn', word:'wˈɜɹd',
  work:'wˈɜɹk', workers:'wˈɜɹkəɹz', working:'wˈɜɹkɪŋ', would:'wˈʊd', year:'jˈɪɹ',
  years:'jˈɪɹz', yes:'jˈɛs', yet:'jˈɛt', you:'jˈu', "you're":'jˈʊɹ',
  your:'jˈɔɹ', zero:'zˈɪɹO',
}

const small = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ')
const tens = '  twenty thirty forty fifty sixty seventy eighty ninety'.split(' ')
function cardinal(n) {
  if (n < 20) return small[n]
  if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 ? ' ' + small[n % 10] : '')
  const unit = n < 1000 ? 100 : 1000
  return cardinal(Math.floor(n / unit)) + (unit === 100 ? ' hundred' : ' thousand') +
    (n % unit ? ' ' + cardinal(n % unit) : '')
}
function number(value) {
  const [whole, fraction] = value.replaceAll(',', '').split('.')
  if (whole.length > 6) throw new Error('Unsupported guide number')
  if (fraction) return cardinal(+whole) + ' point ' + [...fraction].map(v => small[+v]).join(' ')
  // Read four-digit years naturally, but keep comma-separated counts intact.
  if (/^1[5-9]\d{2}$/.test(value)) {
    const year = +whole % 100
    return cardinal(Math.floor(+whole / 100)) +
      (!year ? ' hundred' : (year < 10 ? ' oh ' : ' ') + cardinal(year))
  }
  return cardinal(+whole)
}

function lookup(word) {
  if (Object.hasOwn(words, word)) return words[word]
  if (word.endsWith("'s")) {
    const stem = word.slice(0, -2)
    if (Object.hasOwn(words, stem)) {
      const p = words[stem]
      return p + (/[szʃʒʤʧ]$/.test(p) ? 'ᵻz' : /[ptkfθ]$/.test(p) ? 's' : 'z')
    }
  }
  // Avoid guessing new names or echoing any visitor text into an error log.
  throw new Error('Missing guide pronunciation')
}

const limit = 180 // including all three pads, well below the 510 style rows
function encode(phones) {
  return {tokens:[0, ...Array.from(phones, p => {
    if (!Object.hasOwn(ids, p)) throw new Error('Invalid guide phone')
    return ids[p]
  }), 10, 0]}
}

export function tokenize(text) {
  const normalized = text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replaceAll('’', "'").replace(/[“”"]/g, '').replace(/[-‐‑–()]/g, ' ').replace(/&/g, ' and ')
    .replace(/\bmt\.\s+/g, 'mount ').replace(/\bkm\b/g, 'kilometers')
    .replace(/\b([0-9]+)\s*m\b/g, '$1 meters').replace(/\b3d\b/g, 'three dee')
    .replace(/\b([12]\d{2}0)s\b/g, (_, n) => number(n).replace(/y$/, 'ie') + 's')
    .replace(/\d+(?:,\d{3})*(?:\.\d+)?/g, number).replace(/(?<![a-z])'|'(?![a-z])/g, '').replace(/\s+/g, ' ').trim()
  if (!normalized) return []
  if (/[^a-z' .!?,:;—…]/.test(normalized)) throw new Error('Unsupported guide text')
  const chunks = []
  for (const sentence of normalized.split(/(?<=[.?!]) /)) {
    const phones = sentence.replace(/[a-z]+(?:'[a-z]+)?/g, lookup)
    let line = /[.!?,:;…]$/.test(phones) ? phones : phones + '.'
    while (line.length + 3 > limit) {
      // For long passages, split after a clause where possible, never inside a word.
      const prefix = line.slice(0, limit - 3)
      const clause = Math.max(prefix.lastIndexOf(', '), prefix.lastIndexOf('; ')) + 1
      const cut = clause >= limit / 3 ? clause : prefix.lastIndexOf(' ')
      if (cut < 1) throw new Error('Guide word too long')
      chunks.push(encode(line.slice(0, cut)))
      line = line.slice(cut + 1)
    }
    chunks.push(encode(line))
  }
  return chunks
}
