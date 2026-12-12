import { local, pos, street, type Box, type Pose } from '../world.ts'

export const jobs = ['press', 'power', 'video', 'taxi', 'rally'] as const
export type Job = (typeof jobs)[number]
export type StreetJob = Exclude<Job, 'press' | 'power'>
export type Stand = Pose & { id: string; kind: Job | 'cache'; label: string }
const east = Math.PI / 2,
  west = -east,
  north = Math.PI,
  south = 0

// Each prop faces the street along local +Z. Offer a pavement target on foot
// and a kerbside one for drivers. Do not send GPS through the back of a kiosk.
function office(id: Job, label: string, x: number, z: number, yaw: number) {
  const door = { x, z, yaw }
  const car = id !== 'press' && id !== 'power'
  return { id, kind: id, label, ...door, car, goal: local(door, 0, car ? 7.5 : 1.64) }
}
export const offices = {
  press: office('press', 'TIPOGRAFIA', -311, 266, east),
  power: office('power', 'ELECTRICA', 189, 55, east),
  video: office('video', 'VIDEO CLUB', 11, 132, west),
  taxi: office('taxi', 'TAXI COLECTIV', -246, -289, north),
  rally: office('rally', 'RALIUL R.S.R.', 137, 311, north),
}
/** Garage runs meet at the same kerbs as the campaign. The press and the
 * substation start on foot, with a car left at the edge of the road. */
export function rendezvous(job: Job) {
  const o = offices[job]
  const yaw = job === 'video' ? 0 : -Math.PI / 2
  const hero = { ...o.goal, yaw: o.yaw }
  const car = o.car ? { ...o.goal, yaw } : { x: o.x + 5.7, z: o.z + 6, yaw: Math.PI }
  return { hero, car, driving: o.car }
}
export const officeWalls: Box[] = Object.values(offices).map(({ x, z, yaw, id }) => ({
  x,
  z,
  yaw,
  w: 2.6,
  d: 1.4,
  height: id === 'power' ? 3.2 : 2.7,
  kind: 'metal',
  prop: { id: 'job:' + id, kind: id === 'power' ? 'cabinet' : 'stall' },
}))

export const papers: Record<Job, { name: string; brief: string; start: string; scrap: string; line: string }> = {
  press: {
    name: 'Ediție specială',
    brief:
      'Mara found a registered typewriter. Replace the three censored words and send the front page to every state screen.',
    start: 'On foot, use the typewriter across from AFI.',
    scrap:
      'ANEXA 1   /   Din 1983, bunicul își declara mașina de scris la Miliție. Azi declarăm tastatura. Formularul acceptă numai litere de mână.',
    line: 'Mara|Tasta cu Ă se bloca. Așa a recunoscut tata mașina lui în poza din dosar.',
  },
  power: {
    name: 'Lumină la bloc',
    brief:
      'The Ministry sells the same kilowatt to three families. Reconnect the lift, the kitchen and the borrowed television.',
    start: 'Find the switchboard in Obor on foot.',
    scrap:
      'ANEXA 2   /   La opt se stingea lumina. Mama urca șapte etaje cu sacoșele. În tabelul de la partid, blocul nostru economisise un lift întreg.',
    line: 'Nicușor LAN|S-a aprins scara! La șapte aștepta o femeie cu două sacoșe. I-am trimis liftul.',
  },
  video: {
    name: 'Caseta cu probă',
    brief:
      'A banned movie has a second ending. Pass three copy points before the tape shreds, then lose the Miliția.',
    start: 'Stop by the Video Club in a car. Face north.',
    scrap:
      'ANEXA 3   /   După film n-a oprit nimeni videoul. Sub generic, un funcționar dicta adresele clădirilor de confiscat. Ultima era a noastră.',
    line: 'Alex Need-Aid|Ai prins tot. Și când a zis «opriți camera». Mai ales atunci.',
  },
  taxi: {
    name: 'Ultima tură',
    brief:
      'The night bus was privatised. Give three neighbours a lift. Stop and honk at each yellow bay. Rough driving costs tips.',
    start: 'Stop at the Gara de Nord taxi stand in any vehicle.',
    scrap:
      'ANEXA 4   /   Șoferul ultimei curse a păstrat foaia de parcurs. Când autobuzele n-au mai venit, motorina lor pleca la coloana oficială.',
    line: 'Dispecerat|Au ajuns toți. Banii de benzină sunt sub preș. Și-un borcan de zacuscă.',
  },
  rally: {
    name: 'Depășirea planului',
    brief: 'Finish five gates for the file. Beat 57 s for a medal. Your quickest run becomes the next ghost.',
    start: 'Stop at the river checkpoint. Start facing east.',
    scrap:
      'ANEXA 5   /   Raliul avea un singur concurent înscris. Fiul ministrului. Pe spatele diplomei am găsit tabelul cu mașinile de protocol.',
    line: 'Ilie|Fiul ministrului are aurul. Eu am cheile de la garaj. Facem schimb?',
  },
}

function tape(
  n: number,
  label: string,
  x: number,
  z: number,
  yaw: number,
  clue: string,
  voice: string,
  transcript: string
) {
  // The hand-drawn search circle names an area. Its centre isn't the tape.
  const quadrant = Math.floor(n / 2)
  const near = street(pos(x + (n % 2 ? 14 : -18), z + (quadrant % 2 ? 11 : -14)))
  return { id: 'vhs-' + n, kind: 'cache' as const, label, x, z, yaw, n, clue, voice, transcript, near }
}

export const tapes = [
  tape(
    1,
    'LOTO 6/49',
    -266,
    289,
    north,
    'South of Ghișeul Unic, on the north pavement by the river road.',
    'Tanti Geta',
    'În fiecare joi puneam aceleași șase numere. Etajul, scara, apartamentul și cele trei zile în care venea apa caldă. Anul ăsta joc doar trei.'
  ),
  tape(
    2,
    'NECHEZOL',
    -247,
    -11,
    south,
    'Look along the south edge of the square with the APROZAR.',
    'Nea Costel',
    'Cafeaua avea înlocuitor. Zahărul avea înlocuitor. Directorul n-avea. Ia dă trei claxoane scurte la APROZAR, să vezi ce-a sosit.'
  ),
  tape(
    3,
    'PEȘTE PE TV',
    -143,
    -89,
    north,
    'South-east of the TV tower, across the next boulevard.',
    'Tata',
    'Pe televizor, un pește de sticlă. Sub el, mileul. Sub mileu, antena pe care-am întors-o spre bulgari. La televizorul plat nu mai stă nici adevărul drept.'
  ),
  tape(
    4,
    'DECRET 98',
    -107,
    -389,
    north,
    'On the palace road. One crossing west of the centre line.',
    'Dactilografa',
    'La Miliție au luat o probă de scris. Punctul bătea strâmb. Treizeci de ani mai târziu l-am văzut pe ordinul de evacuare de la AFI.'
  ),
  tape(
    5,
    'BLOCUL 7',
    289,
    -151,
    east,
    'On the west side of the long east boulevard, north of Obor.',
    'Administratorul',
    'Când au venit cu tabelele, am trecut toți vecinii la întreținere. Și pe cei plecați. Să nu le ia casa cât lipseau.'
  ),
  tape(
    6,
    'PEPSI LA LITRU',
    246,
    111,
    north,
    'On the south platform of the tram line, east of Obor.',
    'Vânzătoarea',
    'În vitrină aveam o singură sticlă. Veneau copiii să-i citească eticheta. Acum am și eu vitrină pe net. Livrăm în trei cincinale.'
  ),
  tape(
    7,
    'BUTELIA',
    -371,
    189,
    north,
    'West of the mall, along its southern road. Check the north pavement.',
    'Ilie',
    'Țineam loc la coadă cu butelia. Într-o dimineață am găsit-o cu un bilet legat de mâner. «Plec la schimbul doi. Ține-mi și mie.»'
  ),
  tape(
    8,
    'ULTIMUL CADRU',
    -89,
    319,
    west,
    'Walk down to the north bank, one bridge west of Unirii.',
    'Mara',
    'Am derulat până la capăt. În geamul autobuzului se vede operatorul. Era mama. A ținut camera pornită când toți credeau că s-a terminat.'
  ),
]
export type Tape = (typeof tapes)[number]

export const coda = {
  n: 9,
  label: 'ANEXA ZERO',
  voice: 'Mama Marei',
  transcript:
    'Mara, dacă vezi asta, înseamnă că n-au șters tot. M-au pus să filmez un bloc gol. Atunci am bătut din palme. Și uite câte ferestre s-au aprins.',
}
export const projector = {
  x: -12.5,
  z: -389.3,
  yaw: Math.atan2(-12.5, 31.7),
  w: 1.24,
  d: 1.06,
  height: 1.84,
  kind: 'metal' as const,
  prop: { id: 'projector', kind: 'cabinet' } as const,
}
export const booth = local(projector, 0, 1.53)
export const stands: Stand[] = [...Object.values(offices), ...tapes]

export const rally = [pos(137, 300), pos(300, 300), pos(300, 40), pos(300, -300), pos(24, -300), pos(-300, -300)]
export const copies = [pos(0, -72), pos(0, -200), pos(-200, -200)]
export const copyLines = [
  'Mara|Prima copie e la mine. Ai grijă la curba de după pasaj!',
  'Video Club|S-a blocat banda la discurs. Peste el tragem filmul.',
  'Alex Need-Aid|Am dat caseta din mână în mână. Acum du-i pe băieți la plimbare!',
]
export const stops = [
  {
    at: pos(-69.5, -296),
    stand: pos(-69.5, -290),
    line: 'Tanti Geta|La Universitate, maică. Am prins loc la ouă. Să nu te iei după semafor, e de anul trecut.',
  },
  {
    at: pos(-4, -134),
    stand: pos(-10, -134),
    line: 'Doru|Sunt de la gaze. Mergem la Obor. Vă rog să nu fumați, nici mașina.',
  },
  {
    at: pos(144, -96),
    stand: pos(144, -90),
    line: 'Doina|La ultima stație de tramvai, te rog. Am o foaie pentru Ilie. Pe tine cum te cheamă?',
  },
  { at: pos(196, 74), stand: pos(190, 74), line: '' },
]
export const routes: Record<StreetJob, { x: number; z: number }[]> = {
  video: copies,
  rally: rally.slice(1),
  taxi: stops.map((s) => s.at),
}
