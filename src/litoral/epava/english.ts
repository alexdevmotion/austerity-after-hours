/** English for everything said aboard the wreck, without the speaker. */
const lines = new Map([
  // What Ilie finds
  [
    '„Empire Strength, 1942.” Evangelia e numele de după căsătorie.',
    '“Empire Strength, 1942.” Evangelia is her married name.',
  ],
  [
    'Harland și Wolff, Belfast. Tot ei au făcut și Titanicul. Măcar ăsta a găsit plaja.',
    'Harland and Wolff, Belfast. They built the Titanic too. At least this one found the beach.',
  ],
  [
    '„Toată viteza înainte.” Singurul ordin executat întocmai.',
    '“Full ahead.” The only order ever carried out to the letter.',
  ],
  [
    'Gol. A lăsat cineva un bilet: „Am fost și eu. Nimic.”',
    'Empty. Somebody left a note: “I looked too. Nothing.”',
  ],
  [
    'Cafea adevărată. Goală de douăzeci de ani și tot miroase mai bine decât nechezolul.',
    'Real coffee. Empty for twenty years and it still smells better than the ersatz.',
  ],
  ['„Mă întorc până la Crăciun.” Nu scrie care Crăciun.', '“Back by Christmas.” It doesn’t say which Christmas.'],
  [
    '„Relu + Mioara, 1974.” Dedesubt, cu aceeași cretă: „Relu + Sanda, 1977.”',
    '“Relu + Mioara, 1974.” Below, in the same chalk: “Relu + Sanda, 1977.”',
  ],
  [
    '„Accesul interzis.” E singurul lucru vopsit de pe tot vasul.',
    '“No entry.” It’s the only painted thing on the whole ship.',
  ],
  ['Cârma e țeapănă. Oricum, nu mai avem unde.', 'The wheel is stiff. There’s nowhere left to go anyway.'],
  [
    'Nu prinde nimic. Adică exact ca televizorul după zece seara.',
    'It picks up nothing. Just like the television after ten at night.',
  ],
  // What he makes of each room
  ['Magazie frigorifică. Acum ține la rece numai pești.', 'A cold store. These days it only chills fish.'],
  ['Plasa e nouă. Peștele, mai puțin.', 'The net is fresh. The fish, less so.'],
  [
    'Două căldări și nicio picătură caldă. Mă simt ca acasă.',
    'Two boilers and not one warm drop. I feel at home.',
  ],
  [
    'Șase cilindri cât mine de înalți. Dacia are patru și se plânge.',
    'Six cylinders as tall as I am. The Dacia has four and complains.',
  ],
  ['Cambuza. Și aici s-a terminat butelia.', 'The galley. They ran out of bottled gas here too.'],
  [
    'Banca e nituită de podea. La cantină ar fi plecat acasă.',
    'The bench is riveted to the floor. At the canteen it would have gone home with someone.',
  ],
  [
    'Trei metri pe doi și jumătate, cu vedere. La bloc ar fi confort doi.',
    'Three metres by two and a half, with a view. In a block of flats that’s second-class comfort.',
  ],
  [
    'Cineva a jucat table după naufragiu. Partida e neterminată.',
    'Somebody played backgammon after the wreck. The game is unfinished.',
  ],
  [
    'Mecanicul-șef dormea sus. Să nu audă motorul.',
    'The chief engineer slept up here. So he couldn’t hear the engine.',
  ],
  [
    'Cabina comandantului. Vedere la mare din toate părțile. Prea din toate.',
    'The captain’s cabin. Sea views on every side. Rather too many sides.',
  ],
  ['De aici se vedea tot. Mai puțin plaja.', 'You could see everything from here. Except the beach.'],
  [
    'Tot Costineștiul: Obeliscul, Ring, Forum. Și coada la gogoși.',
    'All of Costinești: the Obelisk, Ring, Forum. And the doughnut queue.',
  ],
  ['Am coborât. Repede.', 'I came down. Quickly.'],
  [
    'Pentru albumul de familie. „Tata, comandant de cursă scurtă.”',
    'For the family album. “Dad, captain on a short run.”',
  ],
  // The students on the forecastle and the lifeguard ashore
  [
    'Bună seara, vecine! Hotelul e plin, dar pe teugă mai e loc.',
    'Evening, neighbour! The hotel is full, but there’s room on the forecastle.',
  ],
  [
    'Suntem de la Politehnică, facem practică. Verificăm dacă ruginește.',
    'We’re from the Polytechnic, on work placement. We’re checking whether it rusts.',
  ],
  ['Știu trei acorduri. Două sunt același.', 'I know three chords. Two of them are the same one.'],
  [
    'Trambulina e după troliu. Vă strângeți în aer, vă întindeți la apă. Notăm cinstit.',
    'The plank is behind the winch. Tuck in the air, open up for the water. We mark honestly.',
  ],
  [
    'Clopotul, la răsărit! Bună dimineața, Costinești! Unii dormeau.',
    'The bell, at sunrise! Good morning, Costinești! Some people were asleep.',
  ],
  ['Asta n-a fost săritură. A fost livrare.', 'That wasn’t a dive. That was a delivery.'],
  [
    'Zece! Nota asta am mai văzut-o o dată, la Montreal.',
    'Ten! I’ve only seen that mark once before, in Montreal.',
  ],
  ['Aproape zece. Ați pierdut la stropi.', 'Nearly a ten. You lost it on the splash.'],
  ['La facultate, cu nota asta, luați bursă.', 'At university, that mark gets you a grant.'],
  ['Ați trecut. La limită, dar ați trecut.', 'You passed. Only just, but you passed.'],
  ['Ne vedem la toamnă, la restanță.', 'See you in autumn, for the resit.'],
  [
    'Dumneavoastră, de pe epavă! Coborâți! Sau măcar nu mai faceți cu mâna!',
    'You there, on the wreck! Come down! Or at least stop waving!',
  ],
  ['E interzis! Am scris și pe tablă! Eu am scris-o!', 'It’s forbidden! It’s on the board! I wrote it myself!'],
])

export const epavaEnglish = (line: string) => lines.get(line)
