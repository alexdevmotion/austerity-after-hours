import { hullDistance } from '../city/litoral/hulls.ts'
import { lakeDepth, seaDepth } from '../litoral.ts'
import { clamp, type Point, type Pose } from '../world.ts'

/** In-game courses compress two real resort activities into a short
 * slalom. The mechanical gate is wider than the pair of marker floats. */
export type Berth = 'seaClub' | 'lakeClub'
export type Trial = 'swimTime' | 'lakeTime' | 'seaTime'
export type Waterway = 'sea' | 'lake'
export const berth = {
  sea: { x: 1112, z: 836, yaw: -Math.PI * 0.5 },
  lake: { x: 939, z: 926, yaw: Math.PI * 0.5 },
} as const
const gates = (...pairs: [number, number][]) => pairs.map(([x, z]) => ({ x, z }))
type Course = {
  name: string
  medal: string
  ticket: Berth
  start: Pose
  region: Waterway
  marks: Point[]
  radius: number
  pay: number
  gold: number
}
export const courses: Record<Trial, Course> = {
  swimTime: {
    name: 'Școala de înot',
    medal: 'Înotător',
    ticket: 'seaClub',
    region: 'sea',
    start: { x: 1108, z: 845, yaw: -Math.PI * 0.5 },
    marks: gates([1120, 845], [1132, 839], [1147, 846], [1141, 861], [1124, 864], [1109, 856]),
    radius: 3.85,
    pay: 22,
    gold: 35,
  },
  lakeTime: {
    name: 'Slalom pe lac',
    medal: 'Canotaj',
    ticket: 'lakeClub',
    region: 'lake',
    start: berth.lake,
    marks: gates(
      [923, 929],
      [898, 936],
      [878, 929],
      [871, 910],
      [881, 888],
      [899, 878],
      [922, 884],
      [935, 898],
      [926, 909],
      [910, 912],
      [903, 901],
      [889, 896]
    ),
    radius: 4.83,
    pay: 35,
    gold: 48,
  },
  seaTime: {
    name: 'Regata Costinești',
    medal: 'Bucurie · Turism · Tinerețe',
    ticket: 'seaClub',
    region: 'sea',
    start: berth.sea,
    marks: gates(
      [1141, 836],
      [1177, 844],
      [1204, 826],
      [1216, 794],
      [1224, 761],
      [1239, 718],
      [1233, 687],
      [1213, 661],
      [1186, 671],
      [1168, 702],
      [1163, 745],
      [1151, 780],
      [1127, 801],
      [1114, 835]
    ),
    radius: 7.45,
    pay: 72,
    gold: 104,
  },
}
export const elapsed = (secs: number) => {
  const n = Math.max(0, Math.round(secs * 100))
  return (
    Math.floor(n / 6000) +
    ':' +
    String(Math.floor(n / 100) % 60).padStart(2, '0') +
    '.' +
    String(n % 100).padStart(2, '0')
  )
}
export const swimmerAt = ({ x, z }: Point): Waterway | undefined =>
  x > 1045 && x < 1270 && z >= 662 && z <= 1124
    ? 'sea'
    : x > 849 && x < 957 && z > 861 && z < 955
      ? 'lake'
      : undefined
export const channelDepth = (p: Point, sea: boolean) => (sea ? seaDepth(p.x, p.z) : lakeDepth(p.x, p.z))

export function clearance(x: number, z: number, sea: boolean, boat: boolean) {
  let margin = sea ? Math.min(1273 - x, z - 636, 1145 - z) : Infinity
  const hull = hullDistance(x, z, sea) - (boat ? 2.45 : 0.61)
  if (boat) margin = Math.min(margin, (sea ? seaDepth(x, z) : lakeDepth(x, z)) - 2.27)
  return Math.min(margin, hull)
}

// Match the six directional components and the two shoaling terms in
// sea.ts. A boat follows the average height under its hull, a swimmer
// follows the local crest. The enclosed lake stays at the ground plane.
const smooth = (n: number) => {
  const t = clamp(n, 0, 1)
  return t * t * (3 - 2 * t)
}
export function swell(x: number, z: number, time: number, sea = true) {
  if (!sea) return 0.006
  const depth = seaDepth(x, z)
  const a = Math.sin(0.34 * x + 0.104 * z + 1.874 * time)
  const b = Math.sin(0.191 * x - 0.061 * z + 1.403 * time)
  const c = Math.sin(0.53 * x - 0.196 * z + 2.351 * time)
  const bar = smooth((depth - 0.12) / 4.08)
  const standing = 0.47 + 0.12 * b
  const amplitude =
    (standing + (1 - standing) * smooth(depth / 38)) *
    bar *
    smooth((z - 554) / 119) *
    (1 - smooth((z - 1116) / 113)) *
    smooth((x - 1020) / 51)
  return Math.max(0.002, (0.368 + a * 0.162 + b * 0.11 + c * 0.057) * amplitude - 0.012)
}
