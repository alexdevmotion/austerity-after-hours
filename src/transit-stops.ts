import { clamp, local, type Pose } from './world.ts'

const west = Math.PI / 2,
  north = 0,
  east = -west,
  south = Math.PI

export interface TransitStop extends Pose {
  key: string
  name: string
  board: string
  line: number
  stand?: boolean
}

/** Origins are the middle of the shelter, with +z facing the street.
 * The two terminus bays contain stationary buses. All animated arrivals
 * use the strip between the shelter and through pedestrians. */
export const transitStops: readonly TransitStop[] = [
  { key: 'line', name: 'Alimentara', board: 'ALIMENTARA', line: 105, x: 616, z: -24.6, yaw: west },
  { key: 'works', name: 'Uzina 23 August', board: '23 AUGUST', line: 105, x: -648.05, z: 303.42, yaw: west },
  { key: 'promenade', name: 'La Universitate', board: 'UNIVERSITATE', line: 131, x: 967.4, z: -145.4, yaw: west },
  { key: 'ignat', name: 'Satul Nou', board: 'SATUL NOU', line: 331, x: 317.65, z: 967.52, yaw: north },
  { key: 'see-press', name: 'Casa Scînteii', board: 'P SCÎNTEII', line: 131, x: 7.96, z: -1000.42, yaw: north },
  {
    key: 'see-arch',
    name: 'Arcul de Triumf',
    board: 'ARCUL DE TRIUMF',
    line: 131,
    x: -43.6,
    z: -848.42,
    yaw: north,
    stand: true,
  },
  {
    key: 'see-committee',
    name: 'Piața Palatului',
    board: 'P PALATULUI',
    line: 105,
    x: -1000.42,
    z: -7.96,
    yaw: west,
  },
  {
    key: 'see-concert',
    name: 'Sala Palatului',
    board: 'SALA PALATULUI',
    line: 105,
    x: -1000.42,
    z: -317.2,
    yaw: west,
    stand: true,
  },
  {
    key: 'see-hotel',
    name: 'Hotel Intercontinental',
    board: 'INTER',
    line: 331,
    x: 1000.42,
    z: -84.25,
    yaw: east,
  },
  {
    key: 'see-theatre',
    name: 'Teatrul Național',
    board: 'TEATRUL NAȚIONAL',
    line: 331,
    x: 1000.42,
    z: 112.1,
    yaw: east,
  },
  { key: 'see-unirea', name: 'Magazinul Unirea', board: 'UNIREA', line: 131, x: -7.96, z: 1000.42, yaw: south },
  { key: 'sea', name: 'Costinești', board: 'COSTINEȘTI', line: 331, x: 997.6, z: 957, yaw: east },
  { key: 'pass', name: 'Poarta A.C.R.', board: 'TRANSFĂGĂRĂȘAN', line: 204, x: -972, z: -768, yaw: east },
  { key: 'hagi', name: 'Stadion', board: 'STADION', line: 131, x: 1000.42, z: 262, yaw: east },
  {
    key: 'nadia',
    name: 'Sala de gimnastică',
    board: 'SALA DE GIMNASTICĂ',
    line: 131,
    x: 1000.42,
    z: -262,
    yaw: east,
  },
  { key: 'dracula', name: 'Pasul Bârgăului', board: 'BÂRGĂU', line: 204, x: 995.6, z: -664, yaw: east },
  { key: 'afi', name: 'Cotroceni', board: 'COTROCENI', line: 105, x: -286, z: 252.7, yaw: east },
]

export const boardingPlaces = transitStops.map((s) => ({
  ...local(s, 0, 1.58),
  key: s.key,
  name: s.name,
  yaw: s.yaw,
}))

// Cotroceni's short bay sits between two street trees. Begin that
// arrival past the first trunk, keeping the driver and board in view.
export function approachLength(stop: TransitStop) {
  return stop.key === 'afi' ? 7.26 : 13.8
}

// A short tracking shot ends with the front door at the bay. Travel
// speed is in metres per normalised ride, with constant braking.
export function busArrival(stop: TransitStop, progress: number): Pose {
  const phase = clamp(1 - progress / 0.79, 0, 1)
  return { ...local(stop, 4.59 + approachLength(stop) * phase * phase, 3.54), yaw: stop.yaw + Math.PI / 2 }
}
