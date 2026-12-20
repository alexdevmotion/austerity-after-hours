import { cast } from './cast.ts'
import { sites, type Point } from './world.ts'

export const acts = ['Lista de întreținere', 'Bazinul electoral', 'Duș în direct', 'Marea repartizare']
export const stages = [
  'brief',
  'meter',
  'load',
  'escape',
  'alex',
  'nicu',
  'evade',
  'petition',
  'tower',
  'hold',
  'gate',
  'lift',
  'desk',
  'free',
] as const
export type Stage = (typeof stages)[number]
export type WaterSupply = 'block' | 'city'

/** Keep the old fire-stair checkpoint and its achievement in sync. */
export function readStory(raw: string | null) {
  const state = JSON.parse(raw || 'null')
  if (state?.stage === 'server') state.stage = 'meter'
  return state
}

export const meterSerial = '2436'
export const act = (s: Stage) =>
  s === 'free'
    ? 4
    : s === 'gate' || s === 'lift' || s === 'desk'
      ? 3
      : s === 'hold' || s === 'tower' || s === 'petition'
        ? 2
        : ['evade', 'alex', 'nicu'].includes(s)
          ? 1
          : 0

type Beat = { title: string; hint: string; verb?: string; line: string; heat?: number }
export const beats: Record<Stage, Beat> = {
  brief: {
    title: 'The bill for Scara B',
    hint: `Meet ${cast.mara} by the red seal. Press E to see the bill.`,
    verb: 'Read the maintenance bill',
    line: 'Mama|Ilie, ia dă pe Canal 0. Suntem la televizor! Zic că avem apă caldă.',
  },
  meter: {
    title: 'Steal the water meter',
    hint: 'Grab the red meter under the metal stairs, by the Ministry door.',
    verb: 'Break the seal',
    line: 'Mara|Nouă sute șaptezeci și doi de metri cubi, Ilie. Și eu mă spăl cu ibricul. Ia apometrul de sub scară!',
  },
  load: {
    title: 'Find a getaway car',
    hint: 'Load the meter in the yellow Dacia, or take another car with F.',
    verb: 'Load meter & drive',
    line: 'Ilie|Ia uite, se învârte! Și nici nu mai e legat la țeavă.',
    heat: 1,
  },
  escape: {
    title: 'Break the cordon',
    hint: 'Drive 180 m from the Ministry with the meter.',
    line: 'Mara|Bagă-i a treia. Într-a doua ne ajunge tanti Anica pe jos.',
  },
  alex: {
    title: 'Follow the bill',
    hint: `Meet ${cast.alex}, the bookkeeper, on foot in Piața Victoriei.`,
    verb: 'Compare the meter rolls',
    line: 'Alex, contabilul|Sunt la Victoriei. Adu-mi seria. Am lista de la avizier și lista care nu se pune la avizier.',
  },
  nicu: {
    title: `Find ${cast.nicu}`,
    hint: 'Bring the pool invoice to the TV repair yard at Universitate on foot.',
    verb: 'Put the pool on TV',
    line: 'Alex, contabilul|Felicitări, Ilie. Aveți piscină la bloc. Bazinul e în Primăverii. La voi e doar factura.',
    heat: 2,
  },
  evade: {
    title: 'Lose the Miliția',
    hint: 'Turn down a side street and break their sightline. Blue stars mean they’re searching.',
    line: 'Nicu, antenistul|Ți-am tras un cablu până la Televiziune. Vezi că ți-au tras și ei o dubă în spate.',
    heat: 3,
  },
  petition: {
    title: 'Wake up Scara B',
    hint: 'B for the bus to Alimentara. Go past the fruit stand to Anica at No. 17.',
    verb: 'Knock on the heating pipes',
    line: 'Mara|Vor acordul tuturor pentru transmisie. Du-te acasă, la Anica. Ea are grupul blocului. Pe țeavă.',
  },
  tower: {
    title: 'Interrupt the Telejurnal',
    hint: 'Reach the TV tower on foot. Lock all three feeds.',
    verb: 'Patch in the pool camera',
    line: 'Nicu, antenistul|Pe unu ai ședința de partid. Pe doi, vestiarul. Pe trei se vede cine înoată în apa voastră.',
  },
  hold: {
    title: 'Keep the pool on air',
    hint: 'Stay within 55 m of the tower. Take cover in the yard.',
    line: 'Ilie · în direct|Bună seara. Sunt Ilie de la 16. Rog pe cine e în apa mea să iasă.',
    heat: 4,
  },
  gate: {
    title: 'Storm the Ministry',
    hint: 'Return to Cotroceni. Ram the gate at 25 km/h or open it on foot.',
    verb: 'Rip off the Ministry seal',
    line: 'Mara|A ieșit tot blocul pe balcoane! Du-te la dispecerat, Ilie. Apa tot la ei curge.',
    heat: 5,
  },
  lift: {
    title: 'Take the lift',
    hint: 'Walk into AFI Park 1 and take the lift to the dispatch office.',
    verb: 'Dispecerat  /  Etajul 01',
    line: 'Portarul|La unu, la repartizare. Dacă vă întreabă, de mine ați trecut cu programare.',
  },
  desk: {
    title: 'Open the valves',
    hint: 'Use the red console. Decide who gets the pool’s hot water.',
    verb: 'Choose where the water goes',
    line: 'Mara|Vezi că scrie „selectează tot”. Eu am crezut că-i pentru șters și n-am avut curaj.',
  },
  free: {
    title: 'Apă caldă pentru toți',
    hint: 'M → City to find Scara B and four warm fountains.',
    line: 'Mama|A venit, mamă! Închid, că se duce.',
    heat: 0,
  },
}
const blockEnding: Beat = {
  title: 'Scara B are apă caldă',
  hint: 'Warm up at Scara B. M → City to find three radio relays and share the water.',
  line: 'Mama|Avem apă! Vezi că te caută cineva la ușă. De la scara A. Cu prosopul.',
}
export function storyBeat(stage: Stage, supply?: WaterSupply) {
  return stage === 'free' && supply === 'block' ? blockEnding : beats[stage]
}

// Each cut is heard once per broadcast, even when Ilie leaves the signal radius.
export const onAir = [
  [7, 'Canal 0|Din motive tehnice, ședința Comitetului Central se ține în costum de baie.'],
  [14, 'Tanti Anica · Ap. 17|Ăla cu colac e de la noi! El ne-a citit apometrele!'],
  [20, 'Nicu, antenistul|Stai că dau mai tare. Se aude cum bat oamenii în țevi tocmai din Titan.'],
] as const

export function destination(s: Stage, car: Point, neighbour: Point) {
  if (s === 'petition') return neighbour
  if (s === 'load') return car
  if (s === 'hold') return sites.tower
  if (s === 'escape' || s === 'evade' || s === 'free') return null
  return sites[s]
}
export function next(s: Stage) {
  return stages[Math.min(stages.indexOf(s) + 1, stages.length - 1)]
}
export const reports = [
  'Radio Bloc|Gata, au plecat. Să nu uite cineva să stingă lumina pe scară.',
  'Radio Bloc|O stea. Te-a trecut doamna de la doi în tabel.',
  'Radio Bloc|Două stele. Ai deranjat un director în pauza de masă.',
  'Radio Bloc|Trei stele! Vin dubele. Pe banii tăi, evident.',
  'Radio Bloc|Patru stele! S-au aprins toate becurile din minister.',
  'Radio Bloc|Cinci stele. Acum ești și pe grupul de părinți.',
]
export const pirate = [
  'DUȘ CU PROGRAMARE',
  'PLANUL CINCINAL',
  'COTA DE ABUR',
  'APĂ CU PORȚIA',
  'LUMINA SE RAȚIONALIZEAZĂ',
  'NU BATEȚI ÎN ȚEVI',
]
