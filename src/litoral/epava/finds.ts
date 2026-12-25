import { deckAt, level, type RoomId } from './plan.ts'

/** Something to press E on. Finds take one bit each in the family ledger,
 * in this order, so new ones may only be added at the end. */
export type Spot = {
  id: string
  /** Plain English for the prompt. */
  verb: string
  x: number
  /** Height of the floor it is read from. */
  y: number
  z: number
  radius?: number
  /** Said the first time, and again if asked. */
  line?: string
}
export const finds = [
  {
    id: 'bell',
    verb: 'Ring the ship’s bell',
    title: 'Clopotul',
    x: 59.5,
    y: deckAt(59.5),
    z: 0,
    line: 'Ilie|„Empire Strength, 1942.” Evangelia e numele de după căsătorie.',
  },
  {
    id: 'log',
    verb: 'Read the last page of the log',
    title: 'Jurnalul de bord',
    x: 4.3,
    y: level.boat,
    z: -5.5,
  },
  {
    id: 'plate',
    verb: 'Wipe the maker’s plate',
    title: 'Plăcuța constructorului',
    x: -4.5,
    y: level.plates,
    z: 0,
    line: 'Ilie|Harland și Wolff, Belfast. Tot ei au făcut și Titanicul. Măcar ăsta a găsit plaja.',
  },
  {
    id: 'telegraph',
    verb: 'Try the engine telegraph',
    title: 'Telegraful',
    x: 5.3,
    y: level.bridge,
    z: 1.7,
    line: 'Ilie|„Toată viteza înainte.” Singurul ordin executat întocmai.',
  },
  {
    id: 'safe',
    verb: 'Look inside the safe',
    title: 'Seiful comandantului',
    x: 6.2,
    y: level.boat,
    z: 5.7,
    line: 'Ilie|Gol. A lăsat cineva un bilet: „Am fost și eu. Nimic.”',
  },
  {
    id: 'coffee',
    verb: 'Open the coffee tin',
    title: 'Cutia de cafea',
    x: -13.4,
    y: level.main,
    z: -3,
    line: 'Ilie|Cafea adevărată. Goală de douăzeci de ani și tot miroase mai bine decât nechezolul.',
  },
  {
    id: 'postcard',
    verb: 'Turn over the postcard',
    title: 'Vederea din Pireu',
    x: -9.7,
    y: level.main,
    z: 4.9,
    line: 'Ilie|„Mă întorc până la Crăciun.” Nu scrie care Crăciun.',
  },
  {
    id: 'chalk',
    verb: 'Read the chalk',
    title: 'Dragoste cu cretă',
    x: 29.8,
    y: level.tween,
    z: 1.6,
    radius: 1.9,
    line: 'Ilie|„Relu + Mioara, 1974.” Dedesubt, cu aceeași cretă: „Relu + Sanda, 1977.”',
  },
] as const satisfies readonly (Spot & { title: string })[]
export type Find = (typeof finds)[number]['id']
export const allFinds = (1 << finds.length) - 1
/** Two more bits: the photograph, and the bell rung at sunrise. */
export const extras = { portrait: 1 << 8, sunrise: 1 << 9 } as const
export const bookLimit = (1 << 10) - 1
export const found = (book: number) => finds.reduce((n, _, i) => n + ((book >> i) & 1), 0)

export const notes: readonly Spot[] = [
  {
    id: 'sign',
    verb: 'Read the sign',
    x: -51.8,
    y: deckAt(-51.8),
    z: 6.9,
    line: 'Ilie|„Accesul interzis.” E singurul lucru vopsit de pe tot vasul.',
  },
  {
    id: 'wheel',
    verb: 'Take the wheel',
    x: 4.4,
    y: level.bridge,
    z: 0,
    line: 'Ilie|Cârma e țeapănă. Oricum, nu mai avem unde.',
  },
  {
    id: 'radio',
    verb: 'Try the radio',
    x: -8,
    y: level.upper,
    z: 5,
    line: 'Ilie|Nu prinde nimic. Adică exact ca televizorul după zece seara.',
  },
  {
    id: 'camp',
    verb: 'Talk to the students',
    x: 57.6,
    y: deckAt(57.6),
    z: -1.9,
    radius: 2.3,
  },
  {
    id: 'portrait',
    verb: 'Take a photograph for the album',
    x: 4.2,
    y: level.monkey,
    z: 0,
    radius: 1.7,
  },
]
/** Said once, on the first visit to each room in an outing. */
export const remarks: Partial<Record<RoomId, string>> = {
  hold: 'Ilie|Magazie frigorifică. Acum ține la rece numai pești.',
  tween: 'Ilie|Plasa e nouă. Peștele, mai puțin.',
  boilers: 'Ilie|Două căldări și nicio picătură caldă. Mă simt ca acasă.',
  engine: 'Ilie|Șase cilindri cât mine de înalți. Dacia are patru și se plânge.',
  galley: 'Ilie|Cambuza. Și aici s-a terminat butelia.',
  mess: 'Ilie|Banca e nituită de podea. La cantină ar fi plecat acasă.',
  cabinA: 'Ilie|Trei metri pe doi și jumătate, cu vedere. La bloc ar fi confort doi.',
  saloon: 'Ilie|Cineva a jucat table după naufragiu. Partida e neterminată.',
  engineer: 'Ilie|Mecanicul-șef dormea sus. Să nu audă motorul.',
  captain: 'Ilie|Cabina comandantului. Vedere la mare din toate părțile. Prea din toate.',
  bridge: 'Ilie|De aici se vedea tot. Mai puțin plaja.',
  monkey: 'Ilie|Tot Costineștiul: Obeliscul, Ring, Forum. Și coada la gogoși.',
}
/** Between the two students on the forecastle, from dusk to breakfast. */
export const campfire = { x: 56.35, z: -0.2, lit: (hour: number) => hour > 18.6 || hour < 7.2 } as const
export const camp = {
  hello: [
    'Bogdan|Bine ați urcat, vecine! Hotelul e plin, dar pe teugă mai e loc.',
    'Carmen|Suntem de la Politehnică, facem practică. Verificăm dacă ruginește.',
    'Bogdan|Știu trei acorduri. Două sunt același.',
    'Carmen|Trambulina e după troliu. Vă strângeți în aer, vă întindeți la apă. Notăm cinstit.',
  ],
  sunrise: 'Carmen|Clopotul, la răsărit! Bună dimineața, Costinești! Unii dormeau.',
} as const
/** One judge speaks for both. Marks are in tenths. */
export const verdict = (mark: number, bomb: boolean) =>
  bomb
    ? 'Bogdan|Asta n-a fost săritură. A fost livrare.'
    : mark >= 100
      ? 'Carmen|Zece! Nota asta am mai văzut-o o dată, la Montreal.'
      : mark >= 88
        ? 'Bogdan|Aproape zece. Ați pierdut la stropi.'
        : mark >= 74
          ? 'Carmen|La facultate, cu nota asta, luați bursă.'
          : mark >= 50
            ? 'Bogdan|Ați trecut. La limită, dar ați trecut.'
            : 'Carmen|Ne vedem la toamnă, la restanță.'
export const patrol = [
  'Romică|Dumneavoastră, de pe epavă! Coborâți! Sau măcar nu mai faceți cu mâna!',
  'Romică|E interzis! Am scris și pe tablă! Eu am scris-o!',
] as const
