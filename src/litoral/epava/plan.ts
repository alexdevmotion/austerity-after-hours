import { horizontalSlice, outline, railings, shipStations, type Station } from '../../city/litoral/hulls.ts'

/** The E. Evangelia in her own frame: +X to the bow, +Z to starboard, which
 * is the side of the beach, and y = 0 where the hull meets the sandbar. The
 * list is left out, so every deck here is level. The walker, the camera and
 * the drawing all take their steel from this file. */
export type Box = {
  x0: number
  x1: number
  y0: number
  y1: number
  z0: number
  z1: number
  /** Rails and wires stop a body and let the lens through. */
  open?: boolean
}
export type Floor = {
  x0: number
  x1: number
  z0: number
  z1: number
  y: number
  /** Height at the far (x1 or z1) end of a flight of stairs. */
  y1?: number
  axis?: 'x' | 'z'
  /** Follows the sheer of the weather deck. */
  sheer?: true
  /** The sand and scrap that the breach let into the hold. */
  bed?: true
  kind: 'plate' | 'grate' | 'wood' | 'stair' | 'sand'
  /** Thickness, down from the surface. */
  t: number
}
export type Zone = 'deck' | 'hold' | 'boilers' | 'engine' | 'main' | 'upper' | 'boat' | 'bridge'

/** Heights of the decks above the keel line. */
export const level = {
  water: 0.24,
  plates: 0.95,
  tween: 3.2,
  gallery: 3.55,
  main: 6.12,
  upper: 8.42,
  boat: 10.92,
  bridge: 13.77,
  monkey: 16.97,
} as const
export const house = { x0: -16.96, x1: 5.76, z: 5.58 } as const
/** Open hatch, casing and the way through the hull. */
export const hatch = { x0: 11.5, x1: 21.3, z: 4.73 } as const
export const casing = { x0: -15, x1: -4, z0: -2.45, z1: 1.7 } as const
export const breach = { x0: 14.3, x1: 17.7, y0: -0.9, y1: 2.35 } as const
export const bulkheads = { stern: -17, engine: -1, hold: 10, fore: 30 } as const

/** Height of the weather deck, which rises to both ends. */
export function deckAt(x: number) {
  const s = shipStations
  if (x <= s[0][0]) return s[0][2]
  for (let i = 1; i < s.length; i++)
    if (x <= s[i][0]) {
      const t = (x - s[i - 1][0]) / (s[i][0] - s[i - 1][0])
      return s[i - 1][2] + t * (s[i][2] - s[i - 1][2])
    }
  return s[s.length - 1][2]
}
const step = 0.5
const slices: Station[][] = Array.from({ length: 24 }, (_, i) => horizontalSlice(-1.5 + i * step))
/** Metres in from the shell plating at this height. Negative is overboard. */
export const inboard = (x: number, y: number, z: number) =>
  -outline(x, z, slices[Math.max(0, Math.min(slices.length - 1, Math.round((y + 1.5) / step)))])

/** Sand banked against the port side, sloping from the breach. */
export function bedAt(x: number, z: number) {
  const bank = Math.exp(-(((x - 24.5) / 4.6) ** 2 + ((z + 3.6) / 3.4) ** 2))
  const lip = Math.exp(-(((x - 16) / 2.4) ** 2 + ((z - 7.6) / 1.9) ** 2))
  return -0.56 + 1.36 * bank + 0.34 * lip + 0.05 * Math.sin(x * 1.7 + z) * Math.sin(z * 1.3 - x * 0.4)
}
export function heightOf(f: Floor, x: number, z: number) {
  if (f.bed) return bedAt(x, z)
  if (f.sheer) return deckAt(x) + f.y
  if (f.y1 === undefined) return f.y
  const t = f.axis === 'x' ? (x - f.x0) / (f.x1 - f.x0) : (z - f.z0) / (f.z1 - f.z0)
  return f.y + (f.y1 - f.y) * Math.max(0, Math.min(1, t))
}

type Area = readonly [x0: number, x1: number, z0: number, z1: number]
const floor = (kind: Floor['kind'], y: number, a: Area, more: Partial<Floor> = {}): Floor => ({
  kind,
  x0: a[0],
  x1: a[1],
  z0: a[2],
  z1: a[3],
  y,
  t: kind === 'grate' ? 0.05 : 0.12,
  ...more,
})
/** Flights of stairs, bottom first. */
export type Flight = { x0: number; x1: number; z0: number; z1: number; axis: 'x' | 'z'; y: number; y1: number }
const flights: readonly Flight[] = [
  // Hold to the boiler room door, plates to gallery, gallery to main deck.
  { x0: 10, x1: 12.6, z0: -6.4, z1: -5, axis: 'x', y: level.plates, y1: -0.52 },
  { x0: -9.2, x1: -5.2, z0: 2.95, z1: 3.9, axis: 'x', y: level.gallery, y1: level.plates },
  { x0: -13.4, x1: -9.2, z0: -2.4, z1: -1.45, axis: 'x', y: level.main, y1: level.gallery },
  // Up through the house, one deck above the other.
  { x0: -1.9, x1: -0.8, z0: 0.3, z1: 3.7, axis: 'z', y: level.upper, y1: level.main },
  { x0: -0.55, x1: 0.5, z0: 0.1, z1: 3.8, axis: 'z', y: level.upper, y1: level.boat },
  { x0: -0.55, x1: 0.5, z0: -4.4, z1: -0.9, axis: 'z', y: level.bridge, y1: level.boat },
]
export { flights }

const { main, upper, boat, bridge, monkey, plates, gallery, tween } = level
const sheer = (a: Area) => floor('plate', 0, a, { sheer: true, t: 0.14 })
export const floors: readonly Floor[] = [
  sheer([-68.64, house.x0, -9, 9]),
  sheer([house.x0, house.x1, house.z, 9]),
  sheer([house.x0, house.x1, -9, -house.z]),
  sheer([house.x1, hatch.x0, -9, 9]),
  sheer([hatch.x0, hatch.x1, hatch.z, 9]),
  sheer([hatch.x0, hatch.x1, -9, -hatch.z]),
  sheer([hatch.x1, 68.64, -9, 9]),
  // Main deck, inside the house.
  floor('plate', main, [house.x0, casing.x0, -house.z, house.z]),
  floor('plate', main, [casing.x0, casing.x1, casing.z1, house.z]),
  floor('plate', main, [casing.x0, casing.x1, -house.z, casing.z0]),
  floor('plate', main, [casing.x1, house.x1, -house.z, house.z]),
  floor('grate', main, [casing.x0, -13.4, casing.z0, casing.z1]),
  // Upper deck and the promenade around it.
  floor('plate', upper, [house.x0, casing.x0, -house.z, house.z]),
  floor('plate', upper, [casing.x0, casing.x1, casing.z1, house.z]),
  floor('plate', upper, [casing.x0, casing.x1, -house.z, casing.z0]),
  floor('plate', upper, [casing.x1, -1.9, -house.z, house.z]),
  floor('plate', upper, [-1.9, -0.8, -house.z, 0.3]),
  floor('plate', upper, [-1.9, -0.8, 3.7, house.z]),
  floor('plate', upper, [-0.8, house.x1, -house.z, house.z]),
  floor('wood', upper, [-17.72, 7.52, house.z, 8.2], { t: 0.16 }),
  floor('wood', upper, [-17.72, 7.52, -8.2, -house.z], { t: 0.16 }),
  // Boat deck.
  floor('wood', boat, [-17.93, casing.x0, -7.57, 7.57], { t: 0.18 }),
  floor('wood', boat, [casing.x0, casing.x1, casing.z1, 7.57], { t: 0.18 }),
  floor('wood', boat, [casing.x0, casing.x1, -7.57, casing.z0], { t: 0.18 }),
  floor('wood', boat, [casing.x1, -0.55, -7.57, 7.57], { t: 0.18 }),
  floor('wood', boat, [-0.55, 0.5, -7.57, 0.1], { t: 0.18 }),
  floor('wood', boat, [-0.55, 0.5, 3.8, 7.57], { t: 0.18 }),
  floor('wood', boat, [0.5, 7.73, -7.57, 7.57], { t: 0.18 }),
  // Bridge, its wings, and the roof over it.
  floor('wood', bridge, [-1.36, -0.55, -7.9, 7.9], { t: 0.2 }),
  floor('wood', bridge, [-0.55, 0.5, -7.9, -4.4], { t: 0.2 }),
  floor('wood', bridge, [-0.55, 0.5, -0.9, 7.9], { t: 0.2 }),
  floor('wood', bridge, [0.5, 7.45, -7.9, 7.9], { t: 0.2 }),
  floor('wood', monkey, [-0.3, 7.75, -7.16, 7.16], { t: 0.36 }),
  // Below the main deck.
  floor('sand', 0, [bulkheads.hold, bulkheads.fore, -9, 9], { bed: true, t: 0.4 }),
  floor('plate', tween, [hatch.x1, bulkheads.fore, -9, 9], { t: 0.14 }),
  floor('plate', tween, [bulkheads.hold, hatch.x1, hatch.z, 9], { t: 0.14 }),
  floor('plate', tween, [bulkheads.hold, hatch.x1, -9, -hatch.z], { t: 0.14 }),
  floor('grate', plates, [bulkheads.stern, bulkheads.hold, -9, 9]),
  floor('grate', gallery, [-14.4, -3.4, 1.42, 2.95]),
  floor('grate', gallery, [-14.4, -3.4, -3.6, -1.42]),
  floor('grate', gallery, [-14.4, -13.3, -1.42, 1.42]),
  floor('grate', gallery, [-4.5, -3.4, -1.42, 1.42]),
  floor('grate', gallery, [-10.4, -9.2, 2.95, 3.9]),
  ...flights.map((f) => floor('stair', f.y, [f.x0, f.x1, f.z0, f.z1], { y1: f.y1, axis: f.axis, t: 0.3 })),
]

export type Hole = {
  a: number
  b: number
  y0: number
  y1: number
  /** `shut` is a door rusted into its frame. `glass` lost its panes. */
  kind: 'door' | 'shut' | 'port' | 'glass'
}
/** A plate standing across `axis` at `at`, running from `from` to `to`. */
export type Wall = {
  axis: 'x' | 'z'
  at: number
  from: number
  to: number
  y0: number
  y1: number
  holes: Hole[]
  /** Side towards the weather, for the coat of paint. 0 is indoors. */
  out: -1 | 0 | 1
  zone: Zone
}
const wall = (
  zone: Zone,
  axis: 'x' | 'z',
  at: number,
  from: number,
  to: number,
  y0: number,
  y1: number,
  out: Wall['out'] = 0,
  holes: Hole[] = []
): Wall => ({ zone, axis, at, from, to, y0, y1, out, holes })
const doorway = (a: number, y: number, kind: 'door' | 'shut' = 'door', w = 0.9): Hole => ({
  a,
  b: a + w,
  y0: y,
  y1: y + 1.98,
  kind,
})
const port = (x: number, y: number): Hole => ({
  a: x - 0.19,
  b: x + 0.19,
  y0: y - 0.19,
  y1: y + 0.19,
  kind: 'port',
})
const pane = (x: number, y: number, w: number, h: number): Hole => ({
  a: x - w / 2,
  b: x + w / 2,
  y0: y - h / 2,
  y1: y + h / 2,
  kind: 'glass',
})
const mains = [main, upper - 0.12] as const,
  uppers = [upper, boat - 0.18] as const,
  boats = [boat, bridge - 0.2] as const,
  wheels = [bridge, monkey - 0.36] as const
const upperPanes = [0, 1, 2, 3, 4].map((i) => pane(-14.307 + i * 2.04, 9.738, 1.27, 0.877))
const bridgePanes = Array.from({ length: 15 }, (_, i) => pane(-5.7 + i * 0.814, 15.74, 0.68, 1.42))
export const walls: readonly Wall[] = [
  // Main deck house.
  wall('main', 'z', house.z, house.x0, house.x1, ...mains, 1, [
    ...[-15.6, -14, -11.4, -9.6, -7.1, -5.2].map((x) => port(x, 7.5)),
    doorway(-3.4, main),
    ...[1.9, 3.9].map((x) => port(x, 7.5)),
  ]),
  wall('main', 'z', -house.z, house.x0, house.x1, ...mains, -1, [
    port(-15.4, 7.5),
    doorway(-13.6, main),
    ...[-11.8, -9.4, -7.6, -5.4].map((x) => port(x, 7.5)),
    doorway(-3.4, main),
    ...[1.9, 3.9].map((x) => port(x, 7.5)),
  ]),
  wall('main', 'x', house.x0, -house.z, house.z, ...mains, -1, [
    port(-4, 7.5),
    doorway(-0.5, main),
    port(2.4, 7.5),
    port(4.4, 7.5),
  ]),
  wall(
    'main',
    'x',
    house.x1,
    -house.z,
    house.z,
    ...mains,
    1,
    [-4.2, -2.1, 0, 2.1, 4.2].map((z) => port(z, 7.5))
  ),
  wall('main', 'x', casing.x0, casing.z0, casing.z1, ...mains, 0, [doorway(-1.1, main)]),
  wall('main', 'x', casing.x1, casing.z0, casing.z1, ...mains),
  wall('main', 'z', casing.z1, casing.x0, casing.x1, ...mains),
  wall('main', 'z', casing.z0, house.x0, casing.x1, ...mains, 0, [doorway(-16.5, main)]),
  wall('main', 'z', 3.05, house.x0, casing.x1, ...mains, 0, [
    doorway(-15.2, main),
    doorway(-10.9, main),
    doorway(-6.6, main),
  ]),
  wall('main', 'x', -12.65, 3.05, house.z, ...mains),
  wall('main', 'x', -8.35, 3.05, house.z, ...mains),
  wall('main', 'x', casing.x1, 3.05, house.z, ...mains),
  wall('main', 'x', -10.95, -house.z, casing.z0, ...mains, 0, [doorway(-3.7, main)]),
  wall('main', 'x', casing.x1, -house.z, casing.z0, ...mains, 0, [doorway(-4.4, main)]),
  wall('main', 'x', 0.9, -house.z, house.z, ...mains, 0, [
    doorway(-3.2, main, 'shut'),
    doorway(4.1, main, 'shut'),
  ]),
  // Upper deck house.
  wall('upper', 'z', house.z, house.x0, house.x1, ...uppers, 1, [
    ...upperPanes,
    doorway(-3.4, upper),
    ...[2, 4].map((x) => port(x, 9.8)),
  ]),
  wall('upper', 'z', -house.z, house.x0, house.x1, ...uppers, -1, [
    ...upperPanes,
    doorway(-3.4, upper),
    ...[2, 4].map((x) => port(x, 9.8)),
  ]),
  wall('upper', 'x', house.x0, -house.z, house.z, ...uppers, -1, [port(-4, 9.8), port(3.6, 9.8)]),
  wall(
    'upper',
    'x',
    house.x1,
    -house.z,
    house.z,
    ...uppers,
    1,
    [-4.2, -2.1, 0, 2.1, 4.2].map((z) => port(z, 9.8))
  ),
  wall('upper', 'x', casing.x0, casing.z0, casing.z1, ...uppers),
  wall('upper', 'x', casing.x1, casing.z0, casing.z1, ...uppers),
  wall('upper', 'z', casing.z1, house.x0, casing.x1, ...uppers),
  wall('upper', 'z', casing.z0, house.x0, casing.x1, ...uppers),
  wall('upper', 'x', casing.x1, -house.z, casing.z0, ...uppers, 0, [doorway(-4.4, upper)]),
  wall('upper', 'x', casing.x1, casing.z1, house.z, ...uppers, 0, [doorway(2.3, upper)]),
  wall('upper', 'x', -10, casing.z1, house.z, ...uppers, 0, [doorway(2.3, upper)]),
  wall('upper', 'x', 0.9, -house.z, house.z, ...uppers, 0, [doorway(-1.6, upper, 'shut')]),
  // Captain's cabin, chart room and the stairs between them.
  wall('boat', 'x', -0.78, -6.28, 6.28, ...boats, -1, [pane(-3.4, 12.376, 1.013, 1.135), doorway(4.7, boat)]),
  wall('boat', 'x', 6.66, -6.28, 6.28, ...boats, 1, [
    ...[-4.6, -2.3, 2.3, 4.6].map((z) => pane(z, 12.376, 1.013, 1.135)),
  ]),
  ...([-6.28, 6.28] as const).map((z) =>
    wall(
      'boat',
      'z',
      z,
      -0.78,
      6.66,
      ...boats,
      z < 0 ? -1 : 1,
      [0, 1, 2, 3].map((i) => pane(1.256 + i * 1.5, 12.376, 1.013, 1.135))
    )
  ),
  wall('boat', 'x', 2.1, -6.28, 6.28, ...boats, 0, [doorway(-2.5, boat), doorway(4.4, boat)]),
  wall('boat', 'z', 0, 2.1, 6.66, ...boats),
  // Wheelhouse.
  wall('bridge', 'x', 0.55, -6.47, 6.47, ...wheels, -1, [doorway(-5.5, bridge), pane(2.6, 15.7, 1.1, 1)]),
  wall('bridge', 'x', 6.89, -6.47, 6.47, ...wheels, 1, bridgePanes),
  ...([-6.47, 6.47] as const).map((z) =>
    wall('bridge', 'z', z, 0.55, 6.89, ...wheels, z < 0 ? -1 : 1, [
      doorway(1, bridge),
      ...[2.75, 4.4, 6.05].map((x) => pane(x, 15.74, 1.3, 1.42)),
    ])
  ),
  // Watertight bulkheads.
  wall('engine', 'x', bulkheads.stern, -9, 9, -1.5, 6.1),
  wall('engine', 'x', bulkheads.engine, -9, 9, -1.5, 6.1, 0, [doorway(5.6, plates, 'door', 1)]),
  wall('boilers', 'x', bulkheads.hold, -9, 9, -1.5, 6.15, 0, [doorway(-6.2, plates, 'door', 1)]),
  wall('hold', 'x', bulkheads.fore, -9, 9, -1.5, 6.5),
]
const plate = 0.06
/** The solid parts of a wall. Only an open door lets a body through. */
export function solidsOf(w: Wall): Box[] {
  const box = (a: number, b: number, y0: number, y1: number): Box =>
    w.axis === 'x'
      ? { x0: w.at - plate, x1: w.at + plate, z0: a, z1: b, y0, y1 }
      : { x0: a, x1: b, z0: w.at - plate, z1: w.at + plate, y0, y1 }
  const boxes: Box[] = []
  let from = w.from
  for (const h of w.holes.filter((h) => h.kind === 'door').sort((p, q) => p.a - q.a)) {
    boxes.push(box(from, h.a, w.y0, w.y1), box(h.a, h.b, h.y1, w.y1))
    from = h.b
  }
  boxes.push(box(from, w.to, w.y0, w.y1))
  return boxes
}

export type Kind =
  | 'hatch'
  | 'coaming'
  | 'mast'
  | 'winch'
  | 'windlass'
  | 'poop'
  | 'casing'
  | 'funnel'
  | 'vent'
  | 'bollard'
  | 'tent'
  | 'plank'
  | 'engine'
  | 'boiler'
  | 'pump'
  | 'switchboard'
  | 'bench'
  | 'crate'
  | 'reel'
  | 'range'
  | 'counter'
  | 'table'
  | 'settee'
  | 'bunk'
  | 'locker'
  | 'desk'
  | 'safe'
  | 'console'
  | 'wheel'
  | 'telegraph'
  | 'binnacle'
  | 'radio'
  | 'lifeboat'
  | 'compass'
/** `y` is the foot, `w` runs along the ship and `d` across her. */
export type Piece = Box & { kind: Kind; x: number; y: number; z: number; w: number; d: number; h: number }
const piece = (
  kind: Kind,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  h: number,
  open?: boolean
): Piece => ({
  kind,
  x,
  y,
  z,
  w,
  d,
  h,
  x0: x - w / 2,
  x1: x + w / 2,
  z0: z - d / 2,
  z1: z + d / 2,
  y0: y - 0.1,
  y1: y + h,
  open,
})
/** Stands on the weather deck. */
const topside = (kind: Kind, x: number, z: number, w: number, d: number, h: number, open?: boolean) =>
  piece(kind, x, deckAt(x), z, w, d, h, open)
const middle = (hatch.x0 + hatch.x1) / 2
export const pieces: readonly Piece[] = [
  topside('hatch', -43, 0, 9.4, 9.45, 0.72),
  topside('hatch', -23.2, 0, 9.9, 9.45, 0.72),
  topside('hatch', 34.6, 0, 9.34, 9.45, 0.72),
  topside('hatch', 51.22, 0, 9.09, 9.45, 0.72),
  topside('coaming', hatch.x0 - 0.06, 0, 0.12, 2 * hatch.z + 0.24, 0.72),
  topside('coaming', hatch.x1 + 0.06, 0, 0.12, 2 * hatch.z + 0.24, 0.72),
  topside('coaming', middle, hatch.z + 0.06, 9.8, 0.12, 0.72),
  topside('coaming', middle, -hatch.z - 0.06, 9.8, 0.12, 0.72),
  topside('mast', -33.04, 0, 1.5, 1.5, 12.3),
  topside('mast', 25.26, -3.07, 1.5, 1.5, 11),
  topside('mast', 25.26, 3.07, 1.5, 1.5, 11),
  topside('mast', 43.52, 0, 1.5, 1.5, 12.3),
  topside('winch', -35.6, -2.6, 1.5, 2, 1.1),
  topside('winch', -30.4, 2.6, 1.5, 2, 1.1),
  topside('winch', 27.8, 0, 1.5, 2, 1.1),
  topside('winch', 45.4, -2.9, 1.2, 1.9, 1.1),
  topside('winch', 41.6, 2.9, 1.2, 1.9, 1.1),
  topside('windlass', 61.1, 0, 1.9, 3.3, 1.35),
  topside('poop', -57.19, 0, 8.47, 8.18, 2.1),
  topside('vent', -49.6, -3.4, 0.8, 0.8, 1.9),
  topside('vent', 8.6, 5.6, 0.8, 0.8, 1.9),
  topside('vent', 23.4, -5.9, 0.7, 0.7, 1.7),
  topside('vent', -36.4, 5.4, 0.8, 0.8, 1.9),
  topside('bollard', -63.6, 4.6, 1.2, 0.5, 0.5),
  topside('bollard', -63.6, -4.6, 1.2, 0.5, 0.5),
  topside('bollard', 57.4, -5, 1.2, 0.5, 0.5),
  topside('tent', 57.5, 2.9, 1.5, 2.1, 1.2),
  piece('plank', 62.5, deckAt(62.5) + 0.24, 4.35, 0.56, 3.5, 0.06),
  piece('casing', -10.74, boat, 0, 12.8, 7.2, 2.16),
  piece('funnel', -10.9, boat + 2.16, 0, 4.86, 4, 6),
  piece('lifeboat', -11.4, boat, -5.9, 6.4, 1.9, 1.5),
  // Engine and boiler rooms.
  piece('engine', -8.9, -0.6, 0, 8.6, 2.6, 5.7),
  piece('pump', -15.2, plates, -4.6, 1.3, 1.1, 1.3),
  piece('pump', -15.2, plates, 4.9, 1.3, 1.1, 1.3),
  piece('pump', -2.6, plates, -6.3, 1.4, 1.2, 1.4),
  piece('switchboard', -11.4, plates, -6.9, 4.4, 0.7, 2.1),
  piece('bench', -12.6, plates, 6.9, 3, 0.8, 0.95),
  piece('boiler', 3.4, plates, 3.1, 6, 3.3, 3.75),
  piece('boiler', 3.4, plates, -3.1, 6, 3.3, 3.75),
  // Hold and 'tween deck.
  piece('crate', 19.4, -0.5, -1.2, 1.5, 1.4, 1.3),
  piece('crate', 27.8, 0.05, 4.6, 1.6, 1.6, 1.4),
  piece('crate', 28.4, tween, -3.4, 1.3, 1.4, 1.15),
  piece('crate', 26.7, tween, -5.6, 1.1, 1.2, 0.95),
  piece('reel', 24, tween, 5.9, 1.2, 1.2, 0.85),
  // Crew.
  piece('range', -13.9, main, -3, 2.2, 0.9, 0.95),
  piece('counter', -11.45, main, -5, 0.7, 1.1, 0.92),
  piece('counter', -16.45, main, -5, 0.75, 1, 0.92),
  piece('table', -7.6, main, -4.65, 3.4, 0.8, 0.78),
  piece('settee', -7.6, main, -5.3, 3.4, 0.4, 0.46),
  piece('bunk', -14, main, 5.05, 2, 0.85, 1.65),
  piece('locker', -16.6, main, 4.5, 0.55, 1.2, 1.9),
  piece('bunk', -9.7, main, 5.05, 2, 0.85, 1.65),
  piece('locker', -12.3, main, 5.1, 0.55, 0.8, 1.9),
  piece('bunk', -5.4, main, 5.05, 2, 0.85, 1.65),
  piece('locker', -8, main, 5.1, 0.55, 0.8, 1.9),
  // Officers.
  piece('table', -9.6, upper, -4, 3.6, 1, 0.78),
  piece('settee', -9.6, upper, -5.2, 4.6, 0.5, 0.46),
  piece('radio', -8, upper, 5.15, 2.4, 0.7, 1.7),
  piece('bunk', -15.8, upper, 5.05, 2, 0.85, 0.7),
  piece('desk', -12.2, upper, 5.1, 1.4, 0.7, 0.78),
  piece('desk', 4.4, boat, -5.7, 2.6, 0.9, 0.95),
  piece('locker', 6.3, boat, -1.6, 0.6, 1.8, 1.4),
  piece('bunk', 6.05, boat, 2.6, 1, 2.1, 0.62),
  piece('desk', 3.6, boat, 0.5, 1.7, 0.8, 0.78),
  piece('safe', 6.25, boat, 5.75, 0.7, 0.75, 1),
  // Wheelhouse, front to back.
  piece('console', 6.45, bridge, 0, 0.6, 5.4, 0.85),
  piece('telegraph', 5.3, bridge, 1.7, 0.42, 0.42, 1.15),
  piece('wheel', 4.4, bridge, 0, 0.75, 1, 1.25),
  piece('binnacle', 5.4, bridge, 0, 0.5, 0.5, 1.2),
  piece('compass', 4.2, monkey, 0, 0.5, 0.5, 1.2),
]

const rail = (x0: number, x1: number, z0: number, z1: number, y: number, h = 1.1): Box => ({
  x0,
  x1,
  z0,
  z1,
  y0: y - 0.1,
  y1: y + h,
  open: true,
})
export const guardrails: readonly Box[] = [
  // Around the promenade, the boat deck, the wings and the monkey island.
  ...[-1, 1].flatMap((s) => {
    const band = (z: number): [number, number] => (s > 0 ? [z, z + 0.06] : [-z - 0.06, -z])
    return [
      rail(-17.7, 7.5, ...band(7.2), upper),
      rail(-17.9, -15.6, ...band(7.45), boat),
      rail(-12.4, -7.9, ...band(7.45), boat),
      rail(-4.8, 7.7, ...band(7.45), boat),
      rail(-1.36, 7.45, ...band(7.8), bridge),
      rail(-0.3, 5.2, ...band(7.06), monkey),
    ]
  }),
  ...[-17.72, 7.46].flatMap((x) => [rail(x, x + 0.06, 5.6, 7.2, upper), rail(x, x + 0.06, -7.2, -5.6, upper)]),
  rail(-17.93, -17.87, -7.45, 4.7, boat),
  rail(-17.93, -17.87, 5.9, 7.45, boat),
  rail(7.66, 7.72, -7.45, 7.45, boat),
  rail(-1.36, -1.3, -7.8, 7.8, bridge),
  rail(7.39, 7.45, -7.8, 7.8, bridge),
  rail(7.68, 7.74, -7, 7, monkey),
  rail(-0.3, -0.24, -7, 4.6, monkey),
  rail(-0.3, -0.24, 5.8, 7, monkey),
  // Stairwells.
  rail(-2, -1.94, 0.3, 3.7, upper),
  rail(-0.78, -0.72, 0.4, 3.7, upper),
  rail(-1.9, -0.8, 3.7, 3.76, upper),
  rail(0.54, 0.6, 0.1, 3.7, boat),
  rail(-0.55, 0.5, 0.04, 0.1, boat),
  rail(-0.62, -0.56, -4.3, -0.9, bridge),
  rail(-0.55, 0.5, -0.9, -0.84, bridge),
  // Engine room, where the grating looks down on black water.
  rail(-13.4, -13.34, -1.4, 1.7, main),
  rail(-14.4, -10.4, 2.9, 2.96, gallery),
  rail(-9.1, -3.4, 2.9, 2.96, gallery),
  rail(-10.4, -9.2, 3.84, 3.9, gallery),
  rail(-10.4, -10.34, 2.95, 3.9, gallery),
  rail(-14.4, -3.4, -3.6, -3.54, gallery),
  rail(-14.4, -14.34, -3.6, 2.95, gallery),
  rail(-3.46, -3.4, -3.6, 2.95, gallery),
  // Edge of the 'tween deck, broken away at the after end.
  rail(hatch.x1, hatch.x1 + 0.06, -4.7, 1.8, tween),
  rail(hatch.x1, hatch.x1 + 0.06, 3.1, 4.7, tween),
  rail(13.6, hatch.x1, hatch.z, hatch.z + 0.06, tween),
  rail(16, hatch.x1, -hatch.z - 0.06, -hatch.z, tween),
]
/** The plating that shields the walk beside the house. */
export const bulwarks: readonly Box[] = [-1, 1].map((s) => ({
  x0: -17.13,
  x1: 6.95,
  z0: s * 7.78 - 0.1,
  z1: s * 7.78 + 0.1,
  y0: 5.9,
  y1: 7.66,
}))

export type Ladder = {
  id: 'rope' | 'hold' | 'tween' | 'boat' | 'monkey'
  name: string
  x: number
  z: number
  /** From the rungs towards whoever climbs them. */
  nx: number
  nz: number
  y0: number
  y1: number
  /** Where the climber steps off at the top. */
  top: { x: number; z: number }
}
export const ladders: readonly Ladder[] = [
  {
    id: 'rope',
    name: 'Climb the rope ladder',
    x: -50,
    z: 8.62,
    nx: 0,
    nz: 1,
    y0: -0.55,
    y1: deckAt(-50) + 0.42,
    top: { x: -50, z: 7.7 },
  },
  {
    id: 'hold',
    name: 'Climb down into the hold',
    x: hatch.x0 + 0.02,
    z: -2.2,
    nx: 1,
    nz: 0,
    y0: -0.5,
    y1: deckAt(hatch.x0) + 0.72,
    top: { x: hatch.x0 - 0.6, z: -2.2 },
  },
  {
    id: 'tween',
    name: 'Climb the ladder',
    x: hatch.x1 - 0.02,
    z: 2.45,
    nx: -1,
    nz: 0,
    y0: -0.5,
    y1: tween,
    top: { x: hatch.x1 + 0.6, z: 2.45 },
  },
  {
    id: 'boat',
    name: 'Climb to the boat deck',
    x: -17.98,
    z: 5.3,
    nx: -1,
    nz: 0,
    y0: 6.09,
    y1: boat,
    top: { x: -17.35, z: 5.3 },
  },
  {
    id: 'monkey',
    name: 'Climb to the monkey island',
    x: -0.36,
    z: 5.2,
    nx: -1,
    nz: 0,
    y0: bridge,
    y1: monkey,
    top: { x: 0.35, z: 5.2 },
  },
]

/** Breaks in the rail: the rope ladder, and where the students dive. */
export const gaps = [
  { x0: -50.8, x1: -49.2, side: 1 },
  { x0: 61.7, x1: 63.3, side: 1 },
  { x0: 26.4, x1: 28.2, side: -1 },
] as const
/** Top of whatever still stands along the edge of the weather deck. */
export function rim(x: number, z: number) {
  const side = z < 0 ? -1 : 1
  if (gaps.some((g) => g.side === side && x > g.x0 && x < g.x1)) return 0
  if (x > 59.413) return 0.946
  for (const r of railings) {
    const a = shipStations[r.span][0],
      b = shipStations[r.span + 1][0]
    if (r.side === side && x >= a && x < b && r.tops[Math.floor(((x - a) / (b - a)) * r.tops.length)]) return 1.22
  }
  return 0.413
}

export type RoomId =
  | 'aft'
  | 'fore'
  | 'forecastle'
  | 'hold'
  | 'tween'
  | 'boilers'
  | 'engine'
  | 'corridor'
  | 'lobby'
  | 'galley'
  | 'mess'
  | 'cabinA'
  | 'cabinB'
  | 'cabinC'
  | 'landing'
  | 'saloon'
  | 'radio'
  | 'engineer'
  | 'boatdeck'
  | 'stairs'
  | 'chart'
  | 'captain'
  | 'bridge'
  | 'monkey'
export type Room = { id: RoomId; name: string; zone: Zone; area: Area; y0: number; y1: number }
const room = (id: RoomId, name: string, zone: Zone, area: Area, y0: number, y1: number): Room => ({
  id,
  name,
  zone,
  area,
  y0,
  y1,
})
const { x0: h0, x1: h1, z: hz } = house
/** First match wins, so the rooms come before the decks around them. */
export const rooms: readonly Room[] = [
  room('galley', 'Cambuza', 'main', [h0, -10.95, -hz, casing.z0], main - 0.5, upper - 0.2),
  room('mess', 'Popota echipajului', 'main', [-10.95, casing.x1, -hz, casing.z0], main - 0.5, upper - 0.2),
  room('cabinA', 'Cabina fochiștilor', 'main', [h0, -12.65, 3.05, hz], main - 0.5, upper - 0.2),
  room('cabinB', 'Cabina marinarilor', 'main', [-12.65, -8.35, 3.05, hz], main - 0.5, upper - 0.2),
  room('cabinC', 'Cabina bucătarului', 'main', [-8.35, casing.x1, 3.05, hz], main - 0.5, upper - 0.2),
  room('engine', 'Sala mașinilor', 'engine', [casing.x0, casing.x1, casing.z0, casing.z1], -2, boat + 2),
  room('lobby', 'Scara principală', 'main', [casing.x1, 0.9, -hz, hz], main - 0.5, upper - 0.2),
  room('corridor', 'Coridorul echipajului', 'main', [h0, casing.x1, casing.z0, 3.05], main - 0.5, upper - 0.2),
  room('saloon', 'Salonul ofițerilor', 'upper', [h0, casing.x1, -hz, casing.z0], upper - 0.5, boat - 0.2),
  room('radio', 'Cabina radio', 'upper', [-10, casing.x1, casing.z1, hz], upper - 0.5, boat - 0.2),
  room('engineer', 'Cabina mecanicului-șef', 'upper', [h0, -10, casing.z1, hz], upper - 0.5, boat - 0.2),
  room('landing', 'Puntea de promenadă', 'upper', [-17.8, 7.6, -8.4, 8.4], upper - 0.3, boat - 0.2),
  room('chart', 'Camera hărților', 'boat', [2.1, 6.66, -6.28, 0], boat - 0.5, bridge - 0.2),
  room('captain', 'Cabina comandantului', 'boat', [2.1, 6.66, 0, 6.28], boat - 0.5, bridge - 0.2),
  room('stairs', 'Scara comenzii', 'boat', [-0.78, 2.1, -6.28, 6.28], boat - 0.5, bridge - 0.2),
  room('boatdeck', 'Puntea bărcilor', 'deck', [-18.2, 7.9, -7.8, 7.8], boat - 0.3, bridge - 0.2),
  room('bridge', 'Comanda', 'bridge', [0.55, 6.89, -6.47, 6.47], bridge - 0.5, monkey - 0.3),
  room('monkey', 'Puntea etalon', 'deck', [-0.5, 7.9, -7.3, 7.3], monkey - 0.4, 30),
  room('bridge', 'Comanda', 'deck', [-1.5, 7.6, -8, 8], bridge - 0.5, monkey - 0.3),
  room('engine', 'Sala mașinilor', 'engine', [bulkheads.stern, bulkheads.engine, -9, 9], -2, 5.9),
  room('boilers', 'Sala căldărilor', 'boilers', [bulkheads.engine, bulkheads.hold, -9, 9], -2, 5.9),
  room('tween', 'Coridorul magaziei', 'hold', [bulkheads.hold, bulkheads.fore, -9, 9], tween - 0.2, 6),
  room('hold', 'Magazia numărul 3', 'hold', [bulkheads.hold, bulkheads.fore, -9, 9], -2, 6),
  room('forecastle', 'Teuga', 'deck', [56, 70, -9, 9], 7, 30),
  room('fore', 'Puntea din față', 'deck', [h1, 56, -9, 9], 5.8, 30),
  room('aft', 'Puntea din spate', 'deck', [-70, h1, -9, 9], 5.8, 30),
]
export const roomAt = (x: number, y: number, z: number) =>
  rooms.find((r) => {
    const [x0, x1, z0, z1] = r.area
    return x >= x0 && x <= x1 && z >= z0 && z <= z1 && y >= r.y0 && y < r.y1
  })

/** Everything that stops a body, sorted by nothing in particular: there are
 * few enough to test them all. */
export const solids: readonly Box[] = [...walls.flatMap(solidsOf), ...pieces, ...guardrails, ...bulwarks]
