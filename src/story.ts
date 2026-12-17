import { sites, type Point } from './world.ts'
export const acts = [
  'Ordin de Evacuare',
  'Bootstrap Resistance',
  'Term Sheet for the Republic',
  'Exit Through the Gift Shop',
]
export const stages = [
  'brief',
  'server',
  'load',
  'escape',
  'alex',
  'nicu',
  'evade',
  'tower',
  'hold',
  'gate',
  'lift',
  'desk',
  'free',
] as const
export type Stage = (typeof stages)[number]
export const act = (s: Stage) =>
  s === 'free'
    ? 4
    : s === 'gate' || s === 'lift' || s === 'desk'
      ? 3
      : s === 'hold' || s === 'tower'
        ? 2
        : ['evade', 'alex', 'nicu'].includes(s)
          ? 1
          : 0
type Beat = { title: string; hint: string; verb?: string; line: string; heat?: number }
export const beats: Record<Stage, Beat> = {
  brief: {
    title: 'Meet the builders',
    hint: 'Find Mara outside AFI Park 1 in Cotroceni.',
    verb: 'Talk to Mara',
    line: 'George Georgescu|Constructorii independenți destabilizează națiunea. De azi, statul construiește singur.',
  },
  server: {
    title: 'Recover the Last Server',
    hint: 'Check the fire stairs beside the House.',
    verb: 'Take the server',
    line: 'Mara|Au sigilat Casa! Ilie, ia serverul de sub scară. Fără el pierdem tot.',
  },
  load: {
    title: 'Load the server',
    hint: 'Take the yellow Dacia or grab another vehicle with F.',
    verb: 'Load server & drive',
    line: 'Ilie Bolojan-Agatinei|La naiba, iar o luăm de la capăt.',
    heat: 1,
  },
  escape: {
    title: 'Break the cordon',
    hint: 'Drive 180 m away from the House.',
    line: 'Ilie|Tușește, dar merge. Ca toată țara.',
  },
  alex: {
    title: 'Collect the Recorder footage',
    hint: 'Meet Alex Need-Aid in Piața Victoriei on foot.',
    verb: 'Take the evidence',
    line: 'Alex Need-Aid|Am prins sigilarea pe cameră. Și semnătura lui Georgescu. Ne vedem în piață.',
  },
  nicu: {
    title: 'Get the broadcast credentials',
    hint: 'Find Nicușor LAN at Curtea Startup on foot.',
    verb: 'Get credentials',
    line: 'Alex Need-Aid|Patru ore de filmare. Dacă dai asta pe post, n-ai unde să te mai întorci.',
    heat: 2,
  },
  evade: {
    title: 'Lose the Ministry',
    hint: 'Drive fast or break contact until the stars fade.',
    line: 'Nicușor LAN|Ai acces la turn. Dar întâi scapă de băieții cu girofar. Nu-i aduce la mine!',
    heat: 3,
  },
  tower: {
    title: 'Hijack the national address',
    hint: 'Reach the transmitter on foot and tune in.',
    verb: 'Connect the server',
    line: 'Nicușor LAN|Fibra e a noastră. Ai trei frecvențe de prins înainte de discurs.',
  },
  hold: {
    title: 'Keep the signal alive',
    hint: 'Stay within 55 m of the tower. Keep moving!',
    line: 'Ilie|Bună seara. Nu suntem instabilitate. Suntem întreținerea.',
    heat: 4,
  },
  gate: {
    title: 'Break the Ministry blockade',
    hint: 'Ram the gate at 25 km/h or dismantle it on foot.',
    verb: 'Remove the barricade',
    line: 'Ce Ne Enervează|Toată țara a văzut ordinul! Toate dubele sunt după tine. Du-te acasă, Ilie!',
    heat: 5,
  },
  lift: {
    title: 'Enter AFI Park 1',
    hint: 'On foot, take the lobby lift to the first floor.',
    verb: 'Ride to Builders House  /  01',
    line: 'Mara|Etajul unu, Ilie. Încă avem cheia de la lift.',
  },
  desk: {
    title: 'Liberate Builders House',
    hint: 'Restore the power at first-floor reception.',
    verb: 'Restore the power',
    line: 'Ilie|Aceeași ușă. De data asta o deschid eu.',
  },
  free: {
    title: 'Builders House is free',
    hint: 'Press M for the five-year plan, lost tapes and more.',
    line: 'Ilie|Aprindeți luminile. Deschideți ușile. Chemați pe toată lumea!',
    heat: 0,
  },
}
export function destination(s: Stage, car: Point) {
  if (s === 'load') return car
  if (s === 'hold') return sites.tower
  if (s === 'escape' || s === 'evade' || s === 'free') return null
  return sites[s]
}
export function next(s: Stage) {
  return stages[Math.min(stages.indexOf(s) + 1, stages.length - 1)]
}
export const reports = [
  'Ce Ne Enervează|În sfârșit, liniște. Nici măcar un dosar cu șină.',
  'Ce Ne Enervează|O stea! Ai pornit o afacere fără să ceri voie.',
  'Ce Ne Enervează|Două stele. Ai deranjat un director în pauza de masă.',
  'Ce Ne Enervează|Trei stele! Vin dubele. Pe banii tăi, evident.',
  'Ce Ne Enervează|Patru stele! S-au aprins toate becurile din minister.',
  'Ce Ne Enervează|Cinci stele. Țara arde și ei caută parola de Wi-Fi.',
]
export const pirate = [
  'ORE SUPLIMENTARE',
  'PLANUL CINCINAL',
  'COTA DE PIXELI',
  'MUNCA E LIBERTATE',
  'LUMINA SE RAȚIONALIZEAZĂ',
  'FĂRĂ INIȚIATIVĂ',
]
