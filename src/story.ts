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
    hint: `Meet ${cast.mara} by the red SIGILAT sign at the Ministry gate. Press E to read the bill.`,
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
    hint: 'Load the meter into the yellow Dacia, or take another car with F.',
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
    hint: `Drive to Piața Victoriei. Get out with F and meet ${cast.alex}, the bookkeeper.`,
    verb: 'Check the meter register',
    line: 'Alex, contabilul|Sunt la Victoriei. Adu-mi seria. Am lista de la avizier și lista care nu se pune la avizier.',
  },
  nicu: {
    title: `Find ${cast.nicu}`,
    hint: 'Drive to the TV repair yard at Universitate. Get out with F and hand over the pool invoice.',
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
    hint: 'Press B for the bus to Alimentara. Scara B is past the fruit stand. Anica lives at No. 17.',
    verb: 'Knock on the heating pipes',
    line: 'Mara|Vor acordul tuturor pentru transmisie. Du-te acasă, la Anica. Ea are grupul blocului. Pe țeavă.',
  },
  tower: {
    title: 'Interrupt the Telejurnal',
    hint: 'Drive to the TV tower and park outside the fence. Get out with F and lock all three feeds.',
    verb: 'Patch in the pool camera',
    line: 'Nicu, antenistul|Pe unu ai ședința de partid. Pe doi, vestiarul. Pe trei se vede cine înoată în apa voastră.',
  },
  hold: {
    title: 'Keep the pool on air',
    hint: 'Stay within 55 m of the tower for 25 seconds. Take cover in the yard.',
    line: 'Ilie · în direct|Bună seara. Sunt Ilie de la 16. Rog pe cine e în apa mea să iasă.',
    heat: 4,
  },
  gate: {
    title: 'Storm the Ministry',
    hint: 'Drive back to the Ministry in Cotroceni. Ram the gate at 25 km/h, or get out and press E.',
    verb: 'Rip off the Ministry seal',
    line: 'Mara|A ieșit tot blocul pe balcoane! Du-te la dispecerat, Ilie. Apa tot la ei curge.',
    heat: 5,
  },
  lift: {
    title: 'Take the lift',
    hint: 'Walk into the Ministry and take the lift to the dispatch office on the first floor.',
    verb: 'Lift to dispatch',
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
    hint: 'Everyone has warm water. M → City shows Scara B and four warm fountains.',
    line: 'Mama|A venit, mamă! Închid, că se duce.',
    heat: 0,
  },
}
const blockEnding: Beat = {
  title: 'Scara B are apă caldă',
  hint: 'Only Scara B has hot water. Take over three radio relays to share it. M → City finds them.',
  line: 'Mama|Avem apă! Vezi că te caută cineva la ușă. De la scara A. Cu prosopul.',
}
export function storyBeat(stage: Stage, supply?: WaterSupply) {
  return stage === 'free' && supply === 'block' ? blockEnding : beats[stage]
}

/** The neighbours have no hot water either, so they chip in. */
export function storyPay(stage: Stage, supply?: WaterSupply): [string, number] | undefined {
  if (stage === 'alex') return ['Mara · bani de benzină', 45]
  if (stage === 'tower') return ['Scara B · chetă', 90]
  if (stage === 'free')
    return supply === 'block' ? ['Scara A · dușuri cu ora', 240] : ['Scara B · regularizare la apă', 240]
}

// Each cut is heard once per broadcast, even when Ilie leaves the signal radius.
export const onAir = [
  [7, 'Canal 0|Din motive tehnice, ședința Comitetului Central se ține în costum de baie.'],
  [14, 'Tanti Anica · Ap. 17|Ăla cu colac e de la noi! El ne-a citit apometrele!'],
  [20, 'Nicu, antenistul|Stai că dau mai tare. Se aude cum bat oamenii în țevi tocmai din Titan.'],
] as const

export function destination(s: Stage, car: Point, neighbour: Point, driving = false) {
  if (s === 'petition') return neighbour
  if (s === 'load') return car
  if (s === 'hold') return sites.tower
  // Any road out of the cordon will do. The next meeting gives it a direction.
  if (s === 'escape') return driving ? sites.alex : car
  if (s === 'evade' || s === 'free') return null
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
