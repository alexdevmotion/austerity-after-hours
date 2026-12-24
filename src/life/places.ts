import { mountainStart, mountainStops, villageWindows } from '../carpati/places.ts'
import { trailStop } from '../carpati/terrain.ts'
import { coast } from '../litoral.ts'
import { DaciaRally, Dacia1310 } from '../fleet.ts'
import { hagiStations, hagiStart } from '../legends/hagi/places.ts'
import { nadiaStations, nadiaStart } from '../legends/nadia/places.ts'
import { draculaStations, draculaStart } from '../legends/dracula/places.ts'
import { landmarks, lots, unireaFloor } from '../outer-capital.ts'
import { peco } from '../peco-site.ts'
import { circus } from '../outer.ts'
import { metroStops } from '../metro-stops.ts'
import { concertSpot } from './concert.ts'
import { tableSpot } from '../pile/places.ts'
import { local, start, type Pose } from '../world.ts'
import type { SoundPlace } from '../audio.ts'
import type { Delivery } from './pocket.ts'

export type Lot = keyof typeof lots
export const place = (id: Lot, x: number, depth: number, turn = 0): Pose => ({
  ...local(lots[id], x, -depth),
  yaw: lots[id].yaw + turn,
})

/** Queue locations, the production line and the table use the same metre
 * coordinates as the façades and their collision shapes. */
export const stations = {
  ...mountainStops,
  ...hagiStations,
  ...nadiaStations,
  ...draculaStations,
  villageBread: villageWindows.bread.customer,
  villagePost: villageWindows.post.customer,
  hiker: trailStop,
  seaClub: coast.seaDesk,
  lakeClub: coast.lakeDesk,
  camp: coast.desk,
  forum: coast.hotel,
  loudspeaker: coast.radio,
  lostKey: coast.key,
  catalin: coast.pickUp,
  discoteca: { ...coast.dance, yaw: 0 },
  beach: { x: coast.court.x, z: coast.court.z + 10.35, yaw: 0 },
  board: coast.board,
  concert: concertSpot,
  marquee: circus.entry,
  peco: peco.window,
  circus: circus.seat,
  ration: place('alimentara', -6.5, 15.9),
  fruit: place('alimentara', 9.5, 10.1),
  shelf: place('alimentara', -15, 15.95),
  returns: place('alimentara', -19.86, 10.51),
  basket: place('alimentara', 1, 5.3),
  landing: place('alimentara', 21.03, 15.92),
  stove: place('alimentara', 5.21, 25.56),
  wireless: place('alimentara', 10.36, 25.89),
  television: place('alimentara', 12.14, 25.12),
  neighbour: place('alimentara', 20.48, 25.57),
  phone: place('alimentara', 15.34, 23.89),
  masa: tableSpot,
  inspection: place('factory', -8, 13.9),
  press: place('factory', 8, 13.9),
  foreman: place('factory', -0.5, 3.75),
  paper: place('promenade', -1.6, 8.7),
  cafe: place('promenade', -20.6, 16.4),
  parts: place('promenade', 19.5, 15.4),
  hire: place('promenade', 28, 15.4),
  bank: place('promenade', 7.8, 12.2),
  host: place('village', -4.5, 14),
  pen: place('village', -10.6, 17.1),
  table: place('village', 4.2, 19.6),
  porter: place('village', 8.7, 17),
  well: place('village', 14.6, 29.5),
  fire: place('village', -1.5, 27.1),
  clothes: unireaFloor.clothes,
  fitting: unireaFloor.fitting,
  electro: { x: 11.72, z: 1063.5, yaw: Math.PI },
  pots: { x: 11.72, z: 1077.2, yaw: Math.PI },
}
export type Station = keyof typeof stations
// Bit order is part of the household ledger. These are small, portable
// carriers. The crates behind the returns window belong to the shop.
export const bottleSites = [
  { title: 'Alimentara · between the doors', at: place('alimentara', -8.65, 11.17, 0.18), count: 2 },
  { title: 'Alimentara · by the stools', at: place('alimentara', -16.13, 8.66, -0.36), count: 4 },
  { title: 'Fructe și legume · wooden crates', at: place('alimentara', 18.06, 8.95, 0.53), count: 4 },
  { title: 'Scara B · on the landing', at: place('alimentara', 19.56, 19.02, -0.3), count: 2 },
  { title: 'Uzina 23 August · workshop', at: place('factory', -15.85, 10.44, 0.24), count: 6 },
  { title: 'Uzina 23 August · gate', at: place('factory', 9.84, 3.06, -0.46), count: 4 },
  { title: 'PECO · service window', at: { x: -678.47, z: 349.28, yaw: 0.19 }, count: 2 },
  { title: 'Cofetăria · terrace', at: place('promenade', -25.45, 7.52, -0.29), count: 6 },
  { title: 'Tehnometal · colonnade', at: place('promenade', 13.82, 9.42, 0.51), count: 2 },
  { title: 'Satul Nou · by the fence', at: place('village', -10.58, 8.63, 0.37), count: 4 },
  { title: 'Satul Nou · courtyard', at: place('village', 12.35, 22.87, -0.59), count: 4 },
  { title: 'Unirea · by the entrance', at: { x: 7.24, z: 1047.13, yaw: 3.3 }, count: 2 },
] as const
export const numberAhead: Record<Delivery, number> = { ration: 8, fruit: 3 }
export function linePlace(id: Delivery, ordinal: number) {
  if (id === 'fruit') return place('alimentara', 9.5, 10.1 - 1.3 * ordinal)
  const bend = Math.max(0, ordinal - 4)
  // Keep the doorway clear and curl the tail towards the forecourt.
  return place('alimentara', -6.5 + bend * 0.87, 15.9 - Math.min(4, ordinal) * 1.3 - bend * 0.97, bend ? 0.73 : 0)
}

export const neighbours = [
  { id: 'porter', name: 'Nea Petre', hint: 'by the gate', response: 'Să fiți sănătoși, măi copii!' },
  { id: 'well', name: 'Lenuța', hint: 'at the well', response: 'I-am păstrat și bunicii o farfurie.' },
  { id: 'fire', name: 'Tanti Veta', hint: 'by the cauldron', response: 'Acum ia loc și tu. Se răcește mămăliga!' },
] as const
export const soundPlaces: readonly SoundPlace[] = [
  { ...linePlace('ration', 5), kind: 'queue' },
  { ...stations.fruit, kind: 'shop' },
  { ...stations.shelf, kind: 'shop' },
  { ...stations.inspection, kind: 'factory' },
  { ...stations.press, kind: 'factory' },
  { ...stations.paper, kind: 'shop' },
  { ...stations.parts, kind: 'shop' },
  { ...stations.cafe, kind: 'food' },
  { ...stations.pen, kind: 'ignat' },
  { ...stations.table, kind: 'food' },
  { ...stations.clothes, kind: 'shop' },
  { ...stations.electro, kind: 'shop' },
]

export const outings = ['line', 'works', 'promenade', 'ignat', 'sea', 'pass', 'hagi', 'nadia', 'dracula'] as const
export type Outing = (typeof outings)[number]
export const isOuting = (id: unknown): id is Outing => outings.some((k) => k === id)
const routes = {
  line: {
    title: 'Alimentara',
    label: 'Coada la lapte',
    guide: 'Get in line for milk and bread. Leave bottles to hold your place while you look for oranges.',
    hint: 'Join the long queue for bread and milk.',
    location: 'Cartierul Est',
    hero: place('alimentara', -1.82, 3.54, 0.68),
    lot: 'alimentara',
    car: { x: 626.35, z: 8, yaw: Math.PI },
    goal: linePlace('ration', numberAhead.ration),
    style: 2,
  },
  works: {
    title: 'Uzina 23 August',
    label: 'Schimbul doi',
    guide: 'Inspect the parts or take the second line. Your shift earns lei and a fresh set of food coupons.',
    hint: 'A paid shift restocks both shops.',
    location: 'Platforma industrială',
    hero: place('factory', -8.6, 9.9),
    lot: 'factory',
    car: { x: -638, z: 305, yaw: 0 },
    goal: stations.inspection,
    style: 1,
  },
  promenade: {
    title: 'La Universitate',
    label: 'Ziare de mâine',
    guide: 'Read tomorrow’s newspaper, try an amandină or take a car home from the state hire desk.',
    hint: 'Try the newsstand between the shops.',
    location: 'Bd. Nicolae Bălcescu',
    hero: place('promenade', -3.85, 4.66, -0.294),
    lot: 'promenade',
    car: { x: 980, z: -102, yaw: Math.PI },
    goal: stations.paper,
    style: 8,
  },
  ignat: {
    title: 'Ignat în sat',
    label: '20 decembrie',
    guide:
      'Visit Veta’s household for the winter tradition. Decide what happens at the pen, then help serve the meal.',
    hint: 'Find Veta at the farmyard gate.',
    location: 'Satul Nou',
    hero: place('village', -2.7, 10.6, 0.18),
    lot: 'village',
    car: { x: 315, z: 988.2, yaw: -Math.PI / 2 },
    goal: stations.host,
    style: 15,
  },
  pass: {
    title: 'Transfăgărășan',
    label: 'Raliul Făgărașului',
    guide: 'Race a Dacia up to Bâlea Lac, ride the red cable car and answer a call from Salvamont.',
    hint: 'Visit the A.C.R. timekeeper or drive to the dam.',
    location: 'Munții Făgăraș',
    ...mountainStart,
    lot: 'pass',
    goal: mountainStops.control,
    style: DaciaRally,
  },
  sea: {
    title: 'Costinești',
    label: 'Bilet la mare',
    guide:
      'Meet the summer crowd at the Obelisk. Play beach volleyball, look for the shipwreck and listen for a message over the loudspeakers.',
    hint: 'Visit the B.T.T. counter for a summer pass.',
    location: 'Litoral',
    hero: coast.arrival,
    lot: 'resort',
    car: coast.car,
    goal: coast.desk,
    style: Dacia1310,
  },
  hagi: {
    title: 'Hagi',
    label: 'Lovitură liberă',
    guide:
      'Meet Gheorghe Hagi at the floodlit ground behind the boulevard. Bend free kicks over the wall, then try his goal from forty metres.',
    hint: 'Talk to Hagi beside the ball.',
    location: 'Stadionul din cartier',
    ...hagiStart,
    lot: 'stadium',
    goal: hagiStations.hagi,
    style: Dacia1310,
  },
  nadia: {
    title: 'Nadia Comăneci',
    label: 'Nota 10',
    guide:
      'Train on the beam with Nadia Comăneci. Keep your balance, time each element and hold the landing. The scoreboard only has room for 1.00.',
    hint: 'Talk to Nadia beside the beam.',
    location: 'Sala de gimnastică',
    ...nadiaStart,
    lot: 'gymnasium',
    goal: nadiaStations.nadia,
    style: Dacia1310,
  },
  dracula: {
    title: 'Castelul Dracula',
    label: 'Pasul Bârgăului',
    guide:
      'Drive the forest road over the Borgo Pass to a castle run by the state tourist office. The night porter is a Count, and he is on rations too.',
    hint: 'Ask at Hanul Coroana de Aur about the castle.',
    location: 'Munții Bârgăului',
    ...draculaStart,
    lot: 'borgo',
    goal: draculaStations.innkeeper,
    style: Dacia1310,
  },
} satisfies Record<
  Outing,
  {
    title: string
    label: string
    guide: string
    hint: string
    location: string
    hero: Pose
    lot: Lot
    car: Pose
    goal: Pose
    style: number
  }
>
export { routes }
export function lifeStart(id: Outing) {
  const { hero, car } = routes[id]
  // The simulation writes to a save's poses every step.
  return { hero: { ...hero }, car: { ...car }, driving: false }
}
export const sights = ['press', 'arch', 'committee', 'concert', 'hotel', 'theatre', 'unirea', 'village'] as const
export type Sight = (typeof sights)[number]
const destinations: Record<Exclude<Sight, 'village'>, string> = {
  press: 'Turnul presei',
  arch: 'Kiseleff · Foto',
  committee: 'Balconul C.C.',
  concert: 'Play țambal live',
  hotel: 'Universitate · M2',
  theatre: 'T.N.B. · Foto',
  unirea: 'Coats, radios & pans',
}
export const stops = [
  ...outings
    .filter((id) => id !== 'sea' && id !== 'pass')
    .map((id) => ({
      ...routes[id].goal,
      key: id as string,
      name: routes[id].title,
      label: routes[id].label,
      landing: id === 'hagi' ? hagiStart.landing : id === 'nadia' ? nadiaStart.landing : routes[id].hero,
    })),
  ...sights
    .filter((id) => id !== 'village')
    .map((id) => ({
      ...landmarks[id],
      key: 'see-' + id,
      label: destinations[id],
      landing: landmarks[id],
    })),
]
stops.push({ ...coast.desk, key: 'sea', name: routes.sea.title, label: routes.sea.label, landing: coast.arrival })
stops.push({
  ...mountainStops.control,
  key: 'pass',
  name: routes.pass.title,
  label: routes.pass.label,
  landing: mountainStart.hero,
})
export const stopByKey = (key?: string) => stops.find((s) => s.key === key)

const shortLabels: Record<string, string> = {
  line: 'Alimentara',
  works: '23 August',
  promenade: 'Presa',
  ignat: 'Ignat',
  sea: 'Costinești',
  pass: 'A.C.R.',
  hagi: 'Stadion',
  nadia: 'Gimnastică',
  dracula: 'Borgo',
  'see-press': 'Casa Scînteii',
  'see-arch': 'Arcul de Triumf',
  'see-concert': 'Sala Palatului',
  'see-hotel': 'Inter',
  'see-theatre': 'T.N.B.',
  'see-unirea': 'Unirea',
  'see-committee': 'C.C. al P.C.R.',
}
// The first four addresses are readable at country scale. Secondary
// counters open up as the player unfolds a district and zooms in.
export const symbols = {
  letter: 'M-13-9H13V9H-13ZM-10-6 0 1 10-6ZM-10-2V6H10V-2L0 5Z',
  chalet: 'M-12 0 0-10 12 0V10H4V3H-4V10H-12Z',
  cross: 'M-4-12H4V-4H12V4H4V12H-4V4H-12V-4H-4Z',
  cable: 'M-14-10 13-14V-11L2-9V-5H9L12 3V10H-12V3L-9-5H-2V-8L-14-6ZM-7-2-8 4H-2V-2ZM2-2V4H8L7-2Z',
  power: 'M1-13-10 1H-2L-5 13 11-3H2L6-13Z',
  car: 'M-12-3-7-10H7L12-3V8H9V11H5V8H-5V11H-9V8H-12ZM-5-7-8-2H8L5-7ZM-9 1V4H-5V1ZM5 1V4H9V1Z',
  trail: 'M-2-13H2V-10H9L13-6 9-2H2V1H9V8H2V13H-2V8H-9L-13 4-9 1H-2V-2H-9V-10H-2Z',
  music: 'M-4-10 10-13V5C10 12-1 13-1 7Q-1 2 6 2V-6L0-5V8C0 14-12 15-12 9Q-12 4-4 5Z',
  sea: 'M-14 3H14L9 10H-8ZM-3 0-3-13 9 0ZM-6 0H-12L-6-10Z',
  club: 'M0-13 4-4 14-4 6 2 9 12 0 6-9 12-6 2-14-4-4-4Z',
  pila: 'M-13-2H-9Q-9-11 0-11Q9-11 9-2H13V1H11Q11 11 3 11H-3Q-11 11-11 1H-13ZM-6-2H6Q6-8 0-8Q-6-8-6-2Z',
  bag: 'M-12-5H-6Q-6-13 0-13Q6-13 6-5H12L10 11H-10ZM-3-5H3Q3-10 0-10Q-3-10-3-5Z',
  fuel: 'M-12 11H4V8H2V-2Q6-2 6 4C6 10 13 10 13 4V-7L8-12H5L10-6V3Q10 6 9 3Q9-6 2-6V-12H-10V8H-12ZM-7-9V-3H-1V-9Z',
} as const
export type PlaceMark = keyof typeof symbols
export const countersOnMap = (
  [
    ['chalet', 'Bâlea Lac', 'Cabana Bâlea Lac', 'chalet', 1],
    ['rescue', 'Salvamont', 'Bâlea Cascadă · Salvamont', 'cross', 1],
    ['hydro', 'Vidraru', 'Barajul Vidraru', 'power', 1],
    ['workshop', 'Cârțișoara', 'Atelier · Cârțișoara', 'car', 1],
    ['cableHigh', 'Telecabină', 'Telecabină · Lac', 'cable', 1.85],
    ['cableLow', 'Telecabină', 'Telecabină · Cascadă', 'cable', 1.85],
    ['villagePost', 'P.T.T.R.', 'Poșta satului', 'letter', 1.85],
    ['villageBread', 'Pâine', 'Pâine cu cartofi', 'bag', 1.85],
    ['hiker', 'Poteca', 'Poteca de pe mal', 'trail', 1.85],
    ['forum', 'Hotel Forum', 'Hotel Forum', 'chalet', 2.1],
    ['discoteca', 'Ring', 'Disco Ring', 'music', 2.1],
    ['seaClub', 'Salvamar', 'Salvamar · Regata', 'sea', 2.5],
    ['lakeClub', 'Debarcader', 'Lac · Debarcader', 'sea', 2.5],
    ['beach', 'Volei', 'Volei pe plajă', 'club', 3.3],
    ['board', 'Șah', 'Grădina de șah', 'club', 3.3],
    ['loudspeaker', 'Radio', 'Radio Vacanța', 'music', 3.9],
    ['catalin', 'Obelisc', 'Obeliscul', 'trail', 4.5],
    ['castleGate', 'Castel', 'Hotel Castel Dracula', 'chalet', 1],
    ['marquee', 'Circul de Stat', 'Circul de Stat', 'club', 1.45],
    ['peco', 'PECO', 'Stația PECO', 'fuel', 1.45],
    ['landing', 'Blocul 32', 'Blocul 32 · Scara B', 'chalet', 2.6],
    ['hire', 'Închirieri', 'Închirieri auto', 'car', 2.6],
    ['cafe', 'Cofetărie', 'Cofetăria', 'bag', 3.3],
    ['clothes', 'Confecții', 'Unirea · Confecții', 'bag', 3.3],
    ['fruit', 'Fructe', 'Fructe și legume', 'bag', 3.3],
    ['bank', 'C.E.C.', 'Casa de Economii', 'bag', 4.8],
    ['parts', 'Tehnometal', 'Tehnometal', 'power', 4.8],
    ['returns', 'Ambalaje', 'Recuperări', 'bag', 4.8],
    ['inspection', 'Control', 'Controlul tehnic', 'power', 4.8],
    ['press', 'Presă', 'Linia de presare', 'power', 4.8],
  ] as const satisfies readonly [Station, string, string, PlaceMark, number][]
).map(([id, label, name, mark, zoom]) => ({
  ...stations[id],
  id,
  label,
  name,
  mark,
  zoom,
  key: 'desk-' + id,
}))
export const mapStops = [
  ...countersOnMap,
  { ...start, key: 'afi', label: 'AFI Park 1', name: 'AFI Park 1' },
  ...stops.map((s) => ({ ...s, label: shortLabels[s.key] ?? s.label })),
  ...metroStops.map((s) => ({
    ...s.landing,
    label: s.name.replace('Piața ', '').replace(' II', ''),
    name: s.name,
    key: 'metro-' + s.key,
  })),
]
