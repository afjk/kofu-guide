// The map, photos, source URLs and Japanese speech dictionary stay in points.js
// and dialogue.js. Match the English cards to those records by stop and topic.
;(() => {
  'use strict'
  if (window.guideLang !== 'en') return

  // Each follow-up is [question, answer, words that identify this topic].
  const stops = [
    {
      name: 'Uchimatsukage Gate', kana: 'Uchimatsukagemon',
      alias: ['Uchimatsukage', 'Uchi Matsukage Gate', 'Uchi Matsukage Mon', 'Inner Matsukage Gate', 'Matsukage Gate'],
      direction: 'This entrance faces the south exit of Kofu Station.',
      caption: 'Uchimatsukage Gate above the stone steps',
      fact: 'This wooden gate linked two of the castle courtyards.',
      introQuestion: 'What is Uchimatsukage Gate?',
      intro: 'As you approach the castle from Kofu Station, look for a wooden gate between the stone walls. Uchimatsukage Gate connects the Yakata Bailey to the Second Bailey.',
      follow: [
        ['When was this wooden gate rebuilt?', 'A gate stood here until the early Meiji period. Builders used old plans and evidence from excavations to reconstruct it in 1999.', 'rebuilt|reconstruction|original gate|old plans|meiji'],
        ['Was there an outer gate too?', 'Yes. The outer gate was called Sotomatsukage. The castle once extended as far as the present prefectural offices and Maizuru Street.', 'outer|sotomatsukage|another gate|how far'],
        ['How did these walls block the view?', 'Compare the view on either side of the gate. How much of the path ahead can you see past those walls?', 'view|see past|block|visibility'],
        ['Where can I see the whole gate?', 'People often pass through the gate. From a little farther away you can see the roof and both stone walls together.', 'whole gate|best spot|stand|photograph|photo']
      ]
    },
    {
      name: 'Second Bailey', kana: 'Ninomaru',
      alias: ['Ni no Maru', 'Second Courtyard', 'Second Enclosure', 'Outer Bailey'],
      direction: 'It lies just inside Uchimatsukage Gate, on the west side of the castle.',
      caption: 'The Butokuden hall and stone wall in the Second Bailey',
      fact: 'The west wall dates back to the building of the castle.',
      introQuestion: 'What is the Second Bailey?',
      intro: 'Look at the west wall of the Second Bailey. When the castle was built, masons fitted irregular stones together with very little cutting. This style is called nozurazumi.',
      follow: [
        ['Did the west wall always run straight?', 'Today the wall follows the road. Old plans show it jutting out toward the prefectural offices. That projection supported the Moon Viewing Turret.', 'straight|old plans|jut|moon|projection'],
        ['Was this always one open space?', 'A stone wall once divided it in two. Some Edo period plans label the north side the Well Bailey and the south side the Kitchen Bailey.', 'one space|open space|divid|two parts|kitchen'],
        ['What does the vertical seam tell us?', 'From outside the west wall, look for a line of joints running straight up. This was probably a corner before the wall was extended.', 'joint|vertical|seam|corner|extended'],
        ['How can I see the outside wall safely?', 'Choose a safe spot on the sidewalk and stay out of the road when looking at the outer face of the wall.', 'safely|sidewalk|outside wall|traffic']
      ]
    },
    {
      name: 'Middle Gate Site', kana: 'Naka no Mon Ato',
      alias: ['Middle Gate', 'Middle Gate Ruins', 'Naka no Mon', 'Nakanomon', 'Nakanomon Ato', 'Central Gate'],
      direction: 'It is partway up the stone steps to the Main Bailey.',
      caption: 'Stone steps leading to the site of the Middle Gate',
      fact: 'You can see the bare rock of the hill that supports the castle.',
      introQuestion: 'Where did the Middle Gate stand?',
      intro: 'The Middle Gate stood partway up the stone steps to the Main Bailey. Look nearby for a patch of bare rock. That is the hill beneath the castle.',
      follow: [
        ['What did the Middle Gate look like?', 'Old plans show a gate that looked like a fence. The steps above it lead to the Tenshu Bailey, which surrounds the Main Bailey.', 'fence|look like|old plans|above the gate'],
        ['Why are there so many stone steps?', 'The builders put the Main Bailey and the Keep Platform at the top of the hill. They cut terraces around them, so each flight of steps takes you closer to the center.', 'many steps|many stone steps|stairs|terraces|levels|why.*steps'],
        ['How can I tell bedrock from masonry?', 'Look for the joints between stacked stones, then find a solid face of rock rising from the ground. The builders cut stone from this very hill.', 'bedrock|masonry|rock|stone came from|joint'],
        ['Where should I pause on the steps?', 'Keep the steps clear for people going up and down while you look for the exposed rock.', 'pause|stop|clear|stand']
      ]
    },
    {
      name: 'Iron Gate', kana: 'Kuroganemon',
      alias: ['Kurogane Gate', 'Kurogane Mon', 'Kurogane', 'Iron Gatehouse', 'Kuro Gane Gate'],
      direction: 'It guards the south entrance to the Main Bailey.',
      caption: 'The reconstructed Iron Gate and the Gratitude Monument above the walls',
      fact: 'A long room spans the gateway.',
      introQuestion: 'What is the Iron Gate?',
      intro: 'The Iron Gate guards the south entrance to the Main Bailey. See the long room above the doorway? A gate with a turret on top is called a yaguramon.',
      follow: [
        ['Is the Iron Gate a reconstruction?', 'A gate stood here by the early Edo period. It was taken down in the early Meiji period and rebuilt about 140 years later. The new gate opened to visitors in 2013.', 'reconstruct|original|rebuilt|edo|meiji|what year'],
        ['Why is it called the Iron Gate?', 'Kurogane means iron. Iron plates protected the doors against attack. The room upstairs held weapons.', 'why|name|means|plates|weapons|armou?r'],
        ['What can I see from the upstairs windows?', 'Look across Kofu to the mountains beyond the city. On a clear day you might even spot Mount Fuji.', 'windows|mount|fuji|view|mountains|see from'],
        ['Can I go upstairs whenever the gate is open?', 'The passage through the gate and the upstairs room have different hours. Check the sign at the gate for days when the room is open.', 'hours|upstairs|enter|go inside|open']
      ]
    },
    {
      name: 'Main Bailey', kana: 'Honmaru',
      alias: ['Hon Maru', 'Inner Bailey', 'Main Enclosure', 'Inner Ward', 'Main Courtyard', 'Honmaru Palace'],
      direction: 'It is just inside the Iron Gate, west of the Keep Platform.',
      caption: 'The Main Bailey and the Gratitude Monument seen from the Keep Platform',
      fact: 'This level space measures about 60 meters from east to west.',
      introQuestion: 'What is the Main Bailey?',
      intro: 'The Main Bailey is a level space about 60 meters from east to west and 50 from north to south. On the east side, the Keep Platform rises one level higher.',
      follow: [
        ['What happened to the palace?', 'A palace once stood in this open space. A great fire in 1727 destroyed both the palace and the Copper Gate on the west side.', 'happened|fire|burn|1727|palace$'],
        ['What else stood in the Main Bailey?', 'When the Yanagisawa family ruled the castle, there was also a hall dedicated to Bishamon. The hall survives today at a temple elsewhere in Kofu.', 'else|hall|temple|bishamon|yanagisawa'],
        ['Why would the palace roof have sparkled?', 'Archaeologists found roof tiles near the Iron Gate bearing the paulownia crest of the Toyotomi family. Imagine the gold leaf on that crest catching the sun.', 'roof|gold|tile|crest|sparkle'],
        ['What remains of the Copper Gate?', 'Look on the west side for the foundation stones that once supported the gateposts. Watch your step as you look.', 'copper|foundation|gateposts|remains']
      ]
    },
    {
      name: 'Keep Platform', kana: 'Tenshudai',
      alias: ['Castle Keep Platform', 'Keep Foundation', 'Keep Base', 'Castle Tower Base', 'Castle Keep', 'Main Keep', 'Tenshu Dai', 'Tenshu', 'Tenshukaku', 'Mirror Stone', 'Brother Stones', 'Twin Stones'],
      direction: 'It rises one level above the east side of the Main Bailey.',
      caption: 'The lawn in the Main Bailey and the stone walls of the Keep Platform',
      fact: 'The unusually large stone in the wall is called the Mirror Stone.',
      introQuestion: 'What is the Keep Platform?',
      intro: 'One enormous block stands out in the wall of the Keep Platform. It is called the Mirror Stone. Can you also spot the two matching blocks known as the Brother Stones?',
      follow: [
        ['Did a keep ever stand here?', 'We still do not know whether Kofu Castle had a keep. Large ornamental roof tiles found here suggest a tall building. The keep on this map shows one possible design.', 'ever|real|actually|exist|tower|design|roof|tile|reconstruct|was there|did.*(?:keep|stand)|had a keep|evidence'],
        ['What is inside the platform?', 'The walls enclose a hollow called an anagura. A plan from the time of the Yanagisawa family shows a gate leading into it from the Main Bailey.', 'inside|within|hollow|anagura|interior'],
        ['How did the Brother Stones get their shape?', 'From the Main Bailey, look for two blocks with nearly matching outlines. Splitting one large stone and using both halves can produce a pair like this.', 'brother|twin|pair|split|halves|matching'],
        ['Where can I compare the stones safely?', 'Stand a little way back from the foot of the wall to compare the shapes. If you are on top of the platform, keep away from the edge.', 'safe|edge|stand back|best view|best place']
      ]
    },
    {
      name: 'Gratitude Monument', kana: 'Shaonhi',
      alias: ['Shaon Hi', 'Shaonto', 'Shaon Tower', 'Monument of Gratitude', 'Thanksgiving Monument', 'Obelisk', 'Stone Monument', 'Stone Tower'],
      direction: 'Look for the pointed stone tower in the Main Bailey.',
      caption: 'The Gratitude Monument in the Main Bailey',
      fact: 'The pointed stone monument dates from the Taisho period.',
      introQuestion: 'What is the Gratitude Monument?',
      intro: 'Look for the pointed stone tower visible from the streets of Kofu. The Gratitude Monument dates from the Taisho period, and its story begins in the forests of Yamanashi.',
      follow: [
        ['Who was the monument built to thank?', 'In 1911, Emperor Meiji gave Yamanashi a vast area of land to help the region recover from severe flooding. The monument thanks him for that gift, which became the imperial grant forests.', 'thank|why|gift|forest|emperor|flood|1911'],
        ['How did they bring the stone up here?', 'Workers removed part of the wall south of Inari Turret to make a road for the heavy stone. That road still serves as a park entrance.', 'bring|transport|move|carry|carried|road|haul'],
        ['How tall is the monument?', 'It stands about 30 meters tall including the base. The granite came from one of the imperial grant forests in what is now Koshu City.', 'tall|high|height|granite|meters|metres|quarry'],
        ['How can I see the whole monument?', 'Choose a spot with plenty of room on the open side of the square. Stop before you look up, so you do not step backward by mistake.', 'see the whole|stand|safe|backward|view']
      ]
    },
    {
      name: 'Inari Turret', kana: 'Inari Yagura',
      alias: ['Inari Tower', 'Inari Watchtower', 'Inariyagura', 'Ushitora Turret', 'Northeast Turret', 'White Turret'],
      direction: 'It is the white turret on the northeast side of the castle.',
      caption: 'Inari Turret on top of the stone wall',
      fact: 'This turret held arms and armor during the Edo period.',
      introQuestion: 'What is Inari Turret?',
      intro: 'Look for a white building with two stories in the northeast corner of the castle. This is Inari Turret. During the Edo period it held arms and armor.',
      follow: [
        ['Why is it also called the Northeast Turret?', 'Ushitora is an old word for northeast, so the turret also went by that name. Builders used excavated remains and old plans to reconstruct it in 2004.', 'ushitora|northeast|other name|reconstruct|rebuilt|2004'],
        ['Where does the name Inari come from?', 'An Inari shrine stood on this hill before the castle was built. The surrounding bailey probably took its name from that shrine. The shrine is now east of Yuki Bridge.', 'shrine|name inari|called inari|inari name|origin'],
        ['What is carved on the stones nearby?', 'Look below the roof and the white walls at the surrounding stonework. Fine lines cut into the stone form the outlines of birds and fish.', 'carv|bird|fish|drawing|fine line'],
        ['Can I visit the inside of the turret?', 'You can go inside on opening days. Outside, please look at the fragile carvings without touching them.', 'enter|inside|touch|visit|fragile']
      ]
    },
    {
      name: 'Gunpowder Store Site', kana: 'Enshogura Ato',
      alias: ['Gunpowder Store', 'Gunpowder Magazine', 'Powder Magazine', 'Powder Store', 'Gunpowder Storehouse', 'Enshogura', 'Ensho Gura', 'Gunpowder Warehouse'],
      direction: 'It is in the northwest corner of the Inari Bailey.',
      caption: 'The northwest corner of the Inari Bailey and Koshu Yume Koji across the tracks',
      fact: 'The underground chamber was more than two meters deep.',
      introQuestion: 'What is the Gunpowder Store Site?',
      intro: 'The outline on the ground marks a storehouse for gunpowder. Beneath your feet there was a chamber more than two meters deep.',
      follow: [
        ['What did the excavation reveal?', 'Archaeologists found the store in 1997 in the northwest corner of the Inari Bailey. The builders had lined the floor with flat stones and taken care to keep moisture out.', 'excavat|found|discover|damp|moisture|1997'],
        ['Was there a floor above ground?', 'Old plans show a single story above ground. The buried stone floor suggests there was a second level below it.', 'above ground|levels|stories|old plans|floor'],
        ['How large was the underground room?', 'The floor measured about 4.8 meters east to west and 4.2 meters north to south. Trace the outline with your eyes to get a sense of the space.', 'large|wide|long|size|measure|dimensions|area'],
        ['Can I go underground here?', 'The markings show the location and shape of the store. There is no underground room open to visitors.', 'go underground|go down|enter|visit|access|inside']
      ]
    },
    {
      name: 'Sukiya Turret Site', kana: 'Sukiya Yagura Ato',
      alias: ['Sukiya Turret', 'Sukiya Tower', 'Sukiya Yagura', 'Sukiyayagura', 'Tatsumi Turret', 'Tatsumi Tower', 'Southeast Turret'],
      direction: 'This is the eastern edge of the castle.',
      caption: 'The stone walls at the site of Sukiya Turret',
      fact: 'This was the easternmost turret in the castle.',
      introQuestion: 'What stood at the Sukiya Turret Site?',
      intro: 'Sukiya Turret stood farther east than any other turret in the castle. It also went by the name Tatsumi Turret.',
      follow: [
        ['How do we know the turret survived into the Meiji period?', 'An old photograph shows the turret still standing in the early Meiji period. Archaeologists also found tiles bearing the crest of the Asano family in this bailey.', 'meiji|photograph|surviv|asano|crest'],
        ['What did Sukiya Turret look like?', 'Edo period records show three tiers of roofs. The turret stood at the south end of the Sukiya Bailey. A guard post was added to the northeast later.', 'look like|roof|tiers|guard post|shape'],
        ['How does this site relate to Inari Turret?', 'The tall wall east of the Sukiya Bailey dates back to the building of the castle. Find Inari Turret on the map to see where the two turrets stood along the walls.', 'inari|compare|east wall|position'],
        ['What is a good way to see the tall wall?', 'Look up from the road to the east, or check the height on the map. Please avoid leaning over the wall.', 'safe|lean|road|see the tall wall']
      ]
    },
    {
      name: 'Inari Bailey Gate', kana: 'Inari Kuruwamon',
      alias: ['Inari Gate', 'Inari Kuruwa Gate', 'Inarikuruwamon', 'Inari Kuruwa Mon', 'Inari Bailey', 'Inari Kuruwa'],
      direction: 'It links the Inari Bailey to the Kaji Bailey.',
      caption: 'Inari Bailey Gate between the stone walls',
      fact: 'This gate connects the turret area to the open square to the south.',
      introQuestion: 'What is Inari Bailey Gate?',
      intro: 'Inari Bailey Gate connects the area around Inari Turret to the square to the south. A bailey is a section of a castle enclosed by walls or other defenses.',
      follow: [
        ['Did this gate survive the palace fire?', 'Yes. It survived the great fire that destroyed the palace and stood until the early Meiji period. Archaeologists found traces of the posts. The gate was rebuilt in 1999.', 'fire|survive|posts|rebuilt|reconstruct|1999'],
        ['What lay beyond Inari Bailey Gate?', 'The Inari Bailey had a turret for arms and armor and a store for gunpowder. Excavations also revealed two wells.', 'beyond|wells|behind|other side|inside'],
        ['Where does the earthen wall lead?', 'Before passing under the tiled roof, follow the earthen wall to the east with your eyes. It marks the dividing line between the two baileys.', 'earth|boundar|divid|wall|east'],
        ['How wide is Inari Bailey Gate?', 'The opening is about 2.7 meters wide. There is more room to take a good look on either side of the gate.', 'wide|width|opening|stand|view']
      ]
    },
    {
      name: 'Kaji Bailey', kana: 'Kaji Kuruwa',
      alias: ['Kajikuruwa', 'Kaji Enclosure', 'Open Square', 'Freedom Square', 'Jiyu Hiroba'],
      direction: 'This is the square just inside the castle across Yuki Bridge.',
      caption: 'Cherry trees in bloom in the open square of the Kaji Bailey',
      fact: 'A Japanese garden sits at the foot of the walls.',
      introQuestion: 'What is the Kaji Bailey?',
      intro: 'The open square across Yuki Bridge is part of the Kaji Bailey. Look along the foot of the stone walls for a Japanese garden.',
      follow: [
        ['What became of the rice store?', 'This area held a rice store when the castle was in use. In 1877, during the Meiji period, a winery opened here.', 'winery|wine|brew|meiji|1877|became'],
        ['What food did the castle store here?', 'Separate storehouses held rice and miso. In the later Edo period the castle also had an office here to keep track of money coming in and going out.', 'rice|miso|food|account|office|money|storehouse'],
        ['What are those holes in the bedrock?', 'Some stone for the castle was quarried here. A row of square holes may mark where workers drove wedges into the rock to split it.', 'hole|bedrock|quarr|wedge|split'],
        ['Can I see the garden from the path?', 'Please enjoy the garden and the exposed rock from the path. When an event is taking place, follow the signs in the square.', 'garden|event|path|visit|see from']
      ]
    },
    {
      name: 'Kaji Bailey Gate', kana: 'Kaji Kuruwamon',
      alias: ['Kaji Gate', 'Kaji Kuruwa Gate', 'Kajikuruwa Gate', 'Kaji Kuruwa Mon', 'Kajikuruwamon'],
      direction: 'It leads from the prefectural offices into the Kaji Bailey.',
      caption: 'Kaji Bailey Gate and the adjoining white wall',
      fact: 'A small door beside the large doors lets one person through at a time.',
      introQuestion: 'What is Kaji Bailey Gate?',
      intro: 'This gate links the prefectural offices with the open square inside the castle. Can you find the little door for one person beside the big doors?',
      follow: [
        ['What did this gate connect in the past?', 'The prefectural offices stand on former castle grounds. This gate once linked the Gakuya and Kaji baileys. Its reconstruction draws on old plans and excavations.', 'former|past|old plans|link|connect|reconstruct'],
        ['Why did the path turn at the gate?', 'Staggered stone walls east of the gate forced people to turn as soon as they entered. This kept large groups from rushing straight in.', 'stagger|turn|bend|defense|attack|rush'],
        ['How do the posts support the roof?', 'Look from the side. The thick front posts and the braces behind them support a single roof. This design is called a yakuimon. The little door is called a kugurido.', 'post|brace|roof|door|yakuimon|kugurido'],
        ['Which side of the gate is best for viewing?', 'There is traffic on the road to the west. Look at the gate from a safe spot on the square side.', 'safe|traffic|road|best|viewing|stand']
      ]
    },
    {
      name: 'Yuki Bridge', kana: 'Yukibashi',
      alias: ['Yuki Bashi', 'Yuuki Bridge', 'Yuukibashi', 'Moat Bridge', 'Yuki Bridge Entrance'],
      direction: 'The bridge crosses the moat on the south side of the castle.',
      caption: 'The stone walls of Kofu Castle beyond Yuki Bridge',
      fact: 'The bridge over the moat is the main entrance to Maizuru Castle Park.',
      introQuestion: 'What is Yuki Bridge?',
      intro: 'Yuki Bridge crosses the moat at the main entrance to Maizuru Castle Park. The castle walls lie to the north. Koedo Kofu Hanakoji lies to the south.',
      follow: [
        ['When was Yuki Bridge first built?', 'The castle grounds opened as a park in 1904. Two years later a bridge was built here for an exhibition of goods from different regions.', 'built|first|when|exhibition|opened|1904|1906'],
        ['What supports the walls by the moat?', 'The ground is soft along the south edge of the Kaji Bailey. Builders laid timbers under the stone walls to give them a firmer base.', 'support|timber|wood|soft|ground|foundation'],
        ['What can I see from the end of the bridge?', 'Let your eyes rise from the water to the stone walls and then to the hilltop. You get a real sense of the height of the castle. In spring, look for cherry blossoms along the walls.', 'water|cherry|spring|height|see from|view'],
        ['How do I cross toward Hanakoji?', 'Watch for people crossing the bridge. If you continue south toward Hanakoji, please use the crosswalk.', 'cross|pedestrian|traffic|toward|hanakoji']
      ]
    },
    {
      name: 'Koedo Kofu Hanakoji', kana: 'Koedo Kofu Hanakoji',
      alias: ['Hanakoji', 'Hana Koji', 'Kofu Hanakoji', 'Koedo Kofu Hana Koji', 'Kofu Hana Koji', 'Hanakouji', 'Koedo', 'Little Edo', 'Little Edo Kofu', 'Flower Lane'],
      direction: 'It lies south of the castle, about a ten minute walk from the south exit of Kofu Station.',
      caption: 'Townhouse style buildings along Koedo Kofu Hanakoji',
      fact: 'Look for lanterns made with smoked roof tiles.',
      introQuestion: 'What is Koedo Kofu Hanakoji?',
      intro: 'Look for lanterns made with silvery smoked roof tiles. Along this stone paved lane, shops serve dishes and sweets made with ingredients from Yamanashi.',
      follow: [
        ['How did Hanakoji get its name?', 'The lane brings back some of the bustle of Kofu when it was known as Little Edo. Its name means flower lane, after the spring cherry blossoms you can see along the castle walls.', 'name|why|origin|meaning|called|little edo|flower'],
        ['What local food can I try here?', 'Try hoto, a local noodle dish. One shop even serves the noodles as pasta. For a snack as you stroll, look for fruit juice or sweet rice dumplings.', 'food|eat|hoto|pasta|noodle|snack|sweet|dish|lunch|dumpling|juice'],
        ['Where can I see the town and castle together?', 'Look at the eaves of the townhouses, then turn toward the castle. You can take in the lane and the old walls across the moat in a single view.', 'eaves|townhouse|view|moat|together|castle walls'],
        ['Is this the shopping street north of the station?', 'Hanakoji is south of the castle. The shopping street by the north exit of Kofu Station is a different place, Koshu Yume Koji. Each shop sets its own hours and closing days.', 'north|station|shopping street|different|hours|yume']
      ]
    },
    {
      name: 'Kofu Kameyaza', kana: 'Kofu Kameyaza',
      alias: ['Kameyaza', 'Kameya Za', 'Kofu Kameya Za', 'Kameyaza Theater', 'Kameyaza Theatre', 'Playhouse', 'Kameyaza Hall', 'Theater', 'Theatre', 'Theater Hall'],
      direction: 'It is next to Hanakoji, about a ten minute walk from the south exit of Kofu Station.',
      caption: 'The sign and banners at Kofu Kameyaza',
      fact: 'You can still enjoy storytelling and dance in this theater.',
      introQuestion: 'What is Kofu Kameyaza?',
      intro: 'Next to Hanakoji, look for a building that resembles an Edo period playhouse. Kofu Kameyaza is a city venue for traditional variety shows, storytelling and dance.',
      follow: [
        ['Why is the venue called Kameyaza?', 'In the Edo period a playhouse called Kameyaza stood in the bustling heart of Kofu. The city revived its name in the hope of bringing people together again.', 'why|name|old theater|old theatre|edo|called|origin'],
        ['How many people can the theater hold?', 'The hall seats up to 120 people. There are 75 seats on the ground floor and boxes overlooking the stage upstairs. Performers have dressing rooms on both sides of the stage.', 'seats|seating|capacity|people|boxes|audience|how many|hold'],
        ['What gives the building its playhouse feel?', 'Follow the wooden posts up to the beams running across them. Leaving that timber frame in full view gives the hall the feel of an old playhouse.', 'post|wood|beam|timber|style|feel|frame'],
        ['When can I visit Kameyaza?', 'The hall normally closes on Tuesdays. If Tuesday is a public holiday, it closes on the next weekday instead. Entry is free. Check the schedule and ticket price for each performance.', 'tuesday|performance|ticket|visit|open|cost|show|hours']
      ]
    },
    {
      name: 'Yamanote Gate', kana: 'Yamanote Gomon',
      alias: ['Yamanote', 'Yamanotegomon', 'Yamanote Mon', 'Yamanote Gate Complex', 'Yamanote Watariyaguramon', 'Yamate Gate', 'Kofu City History Park', 'Kofu City Historical Park'],
      direction: 'It is in Kofu City History Park, north of the railway tracks.',
      caption: 'The reconstructed turret gate at Yamanote Gate',
      fact: 'This was one of three entrances to the castle.',
      introQuestion: 'What is Yamanote Gate?',
      intro: 'Kofu Castle once extended north of the railway tracks. One of its three entrances, Yamanote Gate, has been rebuilt there in Kofu City History Park.',
      follow: [
        ['How was Yamanote Gate reconstructed?', 'Builders used excavated walls and old plans to recreate the entrance as it looked under Yanagisawa Yoshiyasu. Yamanote Gate is the name for both the first gate and the turret gate beyond it.', 'reconstruct|rebuilt|yanagisawa|old plans|first gate'],
        ['Why did visitors have to turn right?', 'The path straight ahead across the bridge ended at a wall. Visitors made a sharp right turn to pass under the turret gate.', 'turn|right|angle|bridge|two gates|defense'],
        ['What can I spot across the railway tracks?', 'From the viewing area beyond the exhibition room, look for the white Inari Turret across the tracks. The distance between the two buildings gives you a sense of the size of the castle.', 'see|view|spot|across|inari|size'],
        ['How can I get here from the castle park?', 'Use the pedestrian passage across the railway tracks from Maizuru Castle Park. The viewing area and exhibition room have set opening hours.', 'pedestrian|get here|passage|hours|walk|access']
      ]
    },
    {
      name: 'Koshu Yume Koji', kana: 'Koshu Yume Koji',
      alias: ['Yume Koji', 'Yumekoji', 'Koshu Yumekoji', 'Koshu Yume Kouji', 'Koushuu Yume Kouji', 'Dream Lane', 'Time Bell', 'Bell Tower', 'Clock Tower'],
      direction: 'It is about a three minute walk from the north exit of Kofu Station.',
      caption: 'Koshu Yume Koji and the bell tower',
      fact: 'A tall tower covered in copper marks the lane.',
      introQuestion: 'What is Koshu Yume Koji?',
      intro: 'East of the north exit of Kofu Station, look for a tall tower clad in copper. The streets here recall Kofu from the Meiji period to the early Showa period.',
      follow: [
        ['When was the bell made?', 'In the Edo period, people in Kofu told the time by listening for a bell. A new bell was made here in 2013 to keep that memory alive.', '2013|when|built|made|history|new bell'],
        ['What did the bell tell people to do?', 'Before everyone had a clock, the sound of the bell told people when to start work in the fields and when to open or close the town gates.', 'time|told|tell|meaning|signal|farm|field|town gate'],
        ['What can I find along the lane?', 'Use the bell tower as your landmark. It stands about 15 meters tall. Shops occupy old houses and storehouses moved here from other places. There is a small art museum farther in.', 'find|shops|tall|height|museum|houses|storehouses'],
        ['How is Yume Koji different from Hanakoji?', 'Shops and galleries here set their own hours. Koedo Kofu Hanakoji, with its Edo period theme, is across the tracks to the south of the castle.', 'difference|different|hanakoji|galleries|hours']
      ]
    }
  ]

  const topics = {
    parking: [
      'Where can I park?',
      'There are paid parking lots around Kofu Station. The park lot is for buses and visitors with disabilities, by reservation.',
      'parking|park a car|can i park|by car|car park'
    ],
    accessibility: [
      'Is there an accessible restroom?',
      'Inari Turret has a wheelchair accessible restroom. The castle grounds have slopes and stone steps. This map cannot identify a step free route. Check with the park office about access.',
      'rest ?rooms?|toilets?|bathrooms?|washrooms?|wheelchairs?|accessible|accessibility|step free'
    ],
    closed: [
      'Which days are the exhibits closed?',
      'The park is open all year. The exhibits at Inari Turret and Yamanote Gate close on Mondays, or the following day if Monday is a public holiday. They also close around New Year.',
      'closed|closing days|days off|monday|new year|holiday'
    ],
    hours: [
      'What are the opening hours?',
      'Maizuru Castle Park is always open. Inari Turret opens at nine in the morning and closes at half past four in the afternoon. Last entry is at four. The exhibition room at Yamanote Gate opens at nine and closes at five in the afternoon.',
      'hours|what time|when.*(?:open|close)s?|opening times|last entry|how late|always open|is.*open|closing time'
    ],
    fee: [
      'Is admission free?',
      'The park is free to visit. Admission to Inari Turret and the exhibition room at Yamanote Gate, north of the tracks, is also free.',
      'admission|fees?|tickets?|costs?|prices?|free entry|is it free|how much'
    ],
    access: [
      'How do I get here from Kofu Station?',
      'Walk east from the south exit of Kofu Station. Maizuru Castle Park is about two minutes away. Hanakoji is south of the castle. For Yamanote Gate or Koshu Yume Koji, use the north exit.',
      'station|how (?:do|can) (?:i|we) get|directions|nearest exit|which exit|by train|public transport'
    ],
    shops: [
      'Where can I eat or buy souvenirs?',
      'South of the castle, Koedo Kofu Hanakoji has places to eat and shop. Each shop sets its own hours and closing days. Check the official site before you go.',
      'eat|eating|dining|lunch|dinner|souvenirs?|shops?|shopping|food|meals?|cafes?|coffee|restaurants?|snacks?'
    ],
    walk: [
      'What walks can I take?',
      'Try the short walk for a closer look at the stone walls. For a taste of the castle town as well, choose a route through Hanakoji.',
      'walks|walking route|route options|how long.*walk|which route|what routes'
    ],
    carvings: [
      'Where are the carvings on the walls?',
      'Near Inari Turret, look for birds and fish etched into the stone. Who drew them and why is still a mystery. Let light and shadow reveal the fine lines, and please avoid touching them.',
      'carvings?|carved|etched|etchings?|graffiti|birds?|fish|drawings?|pictures on the stone'
    ],
    holes: [
      'Why do some stones have square holes?',
      'Workers made these holes for wedges to split the stone. At Kofu Castle the marks left during construction are a different size from those made in the middle of the Edo period.',
      'square holes?|wedges?|split.*stones?|holes?.*stones?|stones?.*holes?'
    ],
    walls: [
      'How were the stone walls built?',
      'For many walls here, builders fitted natural or roughly split stones together. This style is called nozurazumi. See if you can trace the edges where the irregular shapes lock together.',
      'stone walls?|stonework|masonry|nozura ?zumi|stacked stones|building technique'
    ],
    hill: [
      'What was here before the castle?',
      'The hill was called Ichijo Koyama. A Takeda fort and Ichirenji Temple once stood here. Tilt the map for a side view and see how the ground rises toward the center of the castle.',
      'ichijo|ichirenji|before.*(?:castle|built)|used to be here|original hill|hill called|terrain'
    ],
    purpose: [
      'Why was a castle built in Kofu?',
      'The builders probably wanted to watch Tokugawa Ieyasu after he moved into the Kanto region. Kai Province lay on the border between his lands and those ruled by Toyotomi Hideyoshi.',
      'ieyasu|purpose|why.*(?:castle|kofu|built|build)|watch over'
    ],
    lord: [
      'Who ruled the castle in the Edo period?',
      'Members of the Tokugawa family held the castle during the Edo period. A later lord, Yanagisawa Yoshiyasu, repaired the walls and improved the town around the castle.',
      'lords?|ruled|lived|yanagisawa|yoshiyasu|tokugawa|in charge'
    ],
    history: [
      'Who built Kofu Castle?',
      'Work began after the fall of the Takeda clan. The Kato and Asano families, who served Toyotomi Hideyoshi, helped build the castle. Family crests on excavated roof tiles give us clues about their work.',
      'who.*(?:built|build|made|created|founded)|when.*(?:built|build)|history|takeda|shingen|kato|asano|toyotomi|hideyoshi'
    ],
    view: [
      'Where can I see Mount Fuji?',
      'On a clear day, look south through the upstairs windows of the Iron Gate. You may see Mount Fuji beyond the city of Kofu.',
      'fuji|panorama|best view|viewpoint|scenery|mountains'
    ],
    sakura: [
      'What can I see in spring?',
      'Look back at the castle from Hanakoji to the south. In spring the pale cherry blossoms stand out against the rows of stone.',
      'spring|sakura|cherry|blossoms?|hanami'
    ],
    summer: [
      'What can I do in summer?',
      'Take a break in the shade of a tree along Hanakoji, south of the castle. Look at the shape of its shadow on the paving stones, then look up.',
      'summer|hot weather'
    ],
    autumn: [
      'What can I see in autumn?',
      'Look at the colors of the leaves against the white walls of Inari Turret. From a little farther away, the outline of the stone wall stands out too.',
      'autumn|fall colors|fall colours|in fall|in the fall|foliage'
    ],
    winter: [
      'What can I see in winter?',
      'Look between the bare branches for corners in the walls and flights of stone steps. Tilt the map to see how much higher each terrace is than the one below.',
      'winter|bare branches'
    ],
    intro: [
      'What is Kofu Castle like?',
      'Welcome to Kofu Castle. From the Keep Platform you can look out over the castle town. To the south is the lane called Koedo Kofu Hanakoji. Where shall we start?',
      'kofu castle|maizuru|castle town|main attractions|what to see|highlights|overview'
    ]
  }

  for (const [index, stop] of stops.entries()) {
    const {caption, follow, ...label} = stop
    const point = window.points[index]
    Object.assign(point, label, {qs: [], match: []})
    if (point.photoCredit) Object.assign(point.photoCredit, {name: point.name, caption})
    for (const [i, [question, answer, pattern]] of follow.entries()) {
      point.qs.push(question)
      point.match.push(pattern)
      point[window.guide.keys[i + 1]] = answer
    }
  }
  for (const topic of window.faq) {
    const [title, text, match] = topics[topic.key]
    // A word such as "theater" must not trigger the "eat" dining hint.
    Object.assign(topic, {title, text, match: '\\b(?:' + match + ')\\b'})
  }
  for (const card of window.guide.documents) {
    const {loc, key} = card
    if (loc) {
      const point = window.points[loc - 1]
      const i = window.guide.keys.indexOf(key)
      card.title = i ? point.qs[i - 1] : point.introQuestion
      card.text = point[key]
    } else {
      const [title, text] = topics[key]
      Object.assign(card, {title, text})
    }
  }
})()
