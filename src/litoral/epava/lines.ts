/** What everybody aboard the wreck says, in English. */
const english = new Map<string, string>([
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
    'Real coffee. Twenty years empty and it still smells better than what we get for coffee.',
  ],
  [
    '„Mă întorc până la Crăciun.” Nu scrie care Crăciun.',
    '“I’ll be back by Christmas.” It doesn’t say which Christmas.',
  ],
  [
    '„Relu + Mioara, 1974.” Dedesubt, cu aceeași cretă: „Relu + Sanda, 1977.”',
    '“Relu + Mioara, 1974.” Below it, in the same chalk: “Relu + Sanda, 1977.”',
  ],
  [
    '„Accesul interzis.” E singurul lucru vopsit de pe tot vasul.',
    '“No entry.” It’s the only thing on this ship with paint on it.',
  ],
  ['Cârma e țeapănă. Oricum, nu mai avem unde.', 'The wheel is stuck. Not that there’s anywhere left to go.'],
  [
    'Nu prinde nimic. Adică exact ca televizorul după zece seara.',
    'It picks up nothing. So exactly like the television after ten at night.',
  ],
  [
    'Magazie frigorifică. Acum ține la rece numai pești.',
    'A refrigerated hold. These days it only keeps fish cold.',
  ],
  ['Plasa e nouă. Peștele, mai puțin.', 'The net is new. The fish, less so.'],
  [
    'Două căldări și nicio picătură caldă. Mă simt ca acasă.',
    'Two boilers and not a drop of hot water. I feel at home.',
  ],
  [
    'Șase cilindri cât mine de înalți. Dacia are patru și se plânge.',
    'Six cylinders, each as tall as me. The Dacia has four and complains.',
  ],
  ['Cambuza. Și aici s-a terminat butelia.', 'The galley. They’ve run out of bottled gas here too.'],
  [
    'Banca e nituită de podea. La cantină ar fi plecat acasă.',
    'The bench is riveted to the floor. In our canteen it would have gone home with somebody.',
  ],
  [
    'Trei metri pe doi și jumătate, cu vedere. La bloc ar fi confort doi.',
    'Three metres by two and a half, with a view. In a block they’d call it second-class comfort.',
  ],
  [
    'Cineva a jucat table după naufragiu. Partida e neterminată.',
    'Somebody played backgammon after the wreck. The game isn’t finished.',
  ],
  [
    'Mecanicul-șef dormea sus. Să nu audă motorul.',
    'The chief engineer slept up here. So he couldn’t hear the engine.',
  ],
  [
    'Cabina comandantului. Vedere la mare din toate părțile. Prea din toate.',
    'The captain’s cabin. A sea view on every side. A bit too much on every side.',
  ],
  ['De aici se vedea tot. Mai puțin plaja.', 'You could see everything from here. Except the beach.'],
  [
    'Tot Costineștiul: Obeliscul, Ring, Forum. Și coada la gogoși.',
    'All of Costinești: the Obelisk, Ring, Forum. And the queue for doughnuts.',
  ],
  [
    'Bine ați urcat, vecine! Hotelul e plin, dar pe teugă mai e loc.',
    'Welcome up, neighbour! The hotel’s full, but there’s room on the forecastle.',
  ],
  [
    'Suntem de la Politehnică, facem practică. Verificăm dacă ruginește.',
    'We’re from the Polytechnic, on work experience. We’re checking whether it rusts.',
  ],
  ['Știu trei acorduri. Două sunt același.', 'I know three chords. Two of them are the same one.'],
  [
    'Trambulina e după troliu. Vă strângeți în aer, vă întindeți la apă. Notăm cinstit.',
    'The diving board is past the windlass. Tuck in the air, stretch out for the water. We mark fairly.',
  ],
  [
    'Clopotul, la răsărit! Bună dimineața, Costinești! Unii dormeau.',
    'The bell, at sunrise! Good morning, Costinești! Some of us were asleep.',
  ],
  ['Asta n-a fost săritură. A fost livrare.', 'That wasn’t a jump. That was a delivery.'],
  ['Zece! Nota asta am mai văzut-o o dată, la Montreal.', 'Ten! I’ve seen that mark once before, in Montreal.'],
  ['Aproape zece. Ați pierdut la stropi.', 'Nearly a ten. You lost it on the splash.'],
  ['La facultate, cu nota asta, luați bursă.', 'At university a mark like that gets you a grant.'],
  ['Ați trecut. La limită, dar ați trecut.', 'You passed. Only just, but you passed.'],
  ['Ne vedem la toamnă, la restanță.', 'See you in the autumn, at the resit.'],
  [
    'Dumneavoastră, de pe epavă! Coborâți! Sau măcar nu mai faceți cu mâna!',
    'You there, on the wreck! Come down! Or at least stop waving!',
  ],
  [
    'E interzis! Am scris și pe tablă! Eu am scris-o!',
    'It’s forbidden! It says so on the sign! I wrote the sign!',
  ],
  ['Am coborât. Repede.', 'I came down. Quickly.'],
  [
    'Pentru albumul de familie. „Tata, comandant de cursă scurtă.”',
    'For the family album. “Dad, captain of a very short voyage.”',
  ],
])
export const wreckEnglish = (line: string) => english.get(line)
