import type { Point } from '../../world.ts'

/** The house, in its own frame: +X east, +Z south, metres, with y = 0 on the
 * flags of the great hall. The walkable rooms, the furniture drawn in them
 * and the Count's routes all come from this file. */
export type RoomId =
  | 'vestibule'
  | 'hall'
  | 'library'
  | 'dining'
  | 'service'
  | 'pantry'
  | 'stairs'
  | 'landing'
  | 'gallery'
  | 'guest'
  | 'office'
  | 'climb'
  | 'tower'
  | 'descent'
  | 'cellar'
  | 'crypt'
  | 'secret'
  | 'passage'
export type Area = { x0: number; z0: number; x1: number; z1: number }
export type Room = Area & {
  id: RoomId
  /** What the objective line calls it. */
  name: string
  y: number
  /** Floor height at the far (x1 or z1) end of a flight of stairs. */
  y1?: number
  axis?: 'x' | 'z'
  /** Clear height above the floor, for the drawing. */
  h: number
  /** Sides that run straight on into the next room, without a wall. A
   * capital also carries the floor a step into a room with walls there. */
  open?: string
}
const room = (
  id: RoomId,
  name: string,
  [x0, z0, x1, z1]: [number, number, number, number],
  y: number,
  h: number,
  more: Partial<Room> = {}
): Room => ({ id, name, x0, z0, x1, z1, y, h, ...more })

export const floors = { cellar: -4.4, ground: 0, gallery: 5.2, tower: 10 } as const
const { cellar, gallery, tower } = floors
export const rooms: readonly Room[] = [
  room('vestibule', 'Vestibul', [-13.4, 3, -1, 6.4], 0, 4.3),
  room('hall', 'Sala Mare', [0, -13, 16, 13], 0, 10.4),
  room('library', 'Biblioteca', [-13, -8.6, -1, 1.6], 0, 4.5),
  room('dining', 'Sala de mese', [3.6, 14, 16, 26], 0, 4.5),
  room('service', 'Scara de serviciu', [0, 14, 2.6, 23.4], gallery, 4, { y1: 0, axis: 'z', open: 'ns' }),
  room('pantry', 'Oficiul', [0, 23.4, 2.6, 26], 0, 4.5, { open: 'n' }),
  room('stairs', 'Scara mare', [4.4, -13, 13.6, -9.6], gallery, 5.2, { y1: 0, axis: 'x', open: 'Ew' }),
  room('landing', 'Palierul', [0, -13, 4.4, -9.4], gallery, 5.2, { open: 'es' }),
  room('gallery', 'Galeria', [0, -9.4, 3, 13], gallery, 5.2, { open: 'n' }),
  room('guest', 'Camera 4', [-13, 3, -1, 12], gallery, 3.7),
  room('office', 'Biroul directorului', [-13, -9, -1, 2], gallery, 3.7),
  room('climb', 'Scara turnului', [0.4, -22, 2.8, -14], tower, 3.6, { y1: gallery, axis: 'z', open: 'Ns' }),
  room('tower', 'Turnul cu ceas', [-2.6, -32, 5.8, -22], tower, 6.4),
  room('descent', 'Scara pivniței', [-9.6, -12.5, -1, -10.3], cellar, 3, { y1: 0, axis: 'x', open: 'eW' }),
  room('cellar', 'Pivnița', [-24, -15, -9.6, -2], cellar, 3.7),
  room('crypt', 'Cripta', [-34, -10, -25, 3], cellar, 4.4),
  room('secret', 'Pasajul secret', [-23, -0.7, -14, 1.2], cellar, 2.6, { y1: 0, axis: 'x', open: 'ew' }),
  room('passage', 'Pasajul secret', [-25, -0.7, -23, 1.2], cellar, 2.6, { open: 'eW' }),
]
export const roomOf = new Map(rooms.map((r) => [r.id, r]))
export const house = (id: RoomId) => roomOf.get(id)!

export type Door = {
  a: RoomId
  b: RoomId
  x: number
  z: number
  /** Clear width, and the thickness of wall it passes through. */
  w: number
  depth: number
  /** Direction of travel through the opening. */
  along: 'x' | 'z'
  h: number
  /** An arch without leaves, or a hidden panel. */
  kind?: 'arch' | 'hidden'
}
const door = (
  a: RoomId,
  b: RoomId,
  along: 'x' | 'z',
  x: number,
  z: number,
  w: number,
  depth = 1,
  h = 2.7,
  kind?: Door['kind']
): Door => ({ a, b, along, x, z, w, depth, h, kind })
export const doors: readonly Door[] = [
  door('vestibule', 'hall', 'x', -0.5, 4.7, 2.7, 1, 3.6, 'arch'),
  door('library', 'hall', 'x', -0.5, -6.3, 1.5),
  door('descent', 'hall', 'x', -0.5, -11.4, 1.5, 1, 2.4),
  door('hall', 'dining', 'z', 10, 13.5, 2.2, 1, 3.2),
  door('pantry', 'dining', 'x', 3.1, 24.7, 1.4, 1, 2.6, 'arch'),
  door('gallery', 'service', 'z', 1.4, 13.5, 1.4, 1, 2.6, 'arch'),
  door('office', 'gallery', 'x', -0.5, -4, 1.4),
  door('guest', 'gallery', 'x', -0.5, 8, 1.4),
  door('office', 'guest', 'z', -8, 2.5, 1.4),
  door('climb', 'landing', 'z', 1.6, -13.5, 1.6, 1, 2.6, 'arch'),
  door('secret', 'library', 'x', -13.5, 0.3, 1.2, 1, 2.2, 'hidden'),
  door('crypt', 'cellar', 'x', -24.5, -6.4, 1.6, 1, 2.6, 'arch'),
]

export type Kind =
  | 'flight'
  | 'column'
  | 'hearth'
  | 'counter'
  | 'oak'
  | 'armour'
  | 'piano'
  | 'chairs'
  | 'stack'
  | 'television'
  | 'shelf'
  | 'desk'
  | 'globe'
  | 'curtain'
  | 'ladder'
  | 'table'
  | 'banquet'
  | 'sideboard'
  | 'mirror'
  | 'chest'
  | 'bed'
  | 'wardrobe'
  | 'nightstand'
  | 'safe'
  | 'files'
  | 'clockwork'
  | 'trunk'
  | 'pillar'
  | 'washers'
  | 'linen'
  | 'barrels'
  | 'cask'
  | 'sheet'
  | 'coffin'
  | 'tomb'
  | 'fridge'
  | 'crate'
/** `yaw` turns the front from +Z. `solid` false is cloth: it hides a
 * person and lets them walk through. */
export type Piece = Point & {
  kind: Kind
  room: RoomId
  yaw: number
  w: number
  d: number
  h: number
  solid: boolean
}
const E = Math.PI / 2,
  W = -Math.PI / 2,
  N = Math.PI,
  S = 0
const piece = (
  kind: Kind,
  room: RoomId,
  x: number,
  z: number,
  yaw: number,
  w: number,
  d: number,
  h: number,
  solid = true
): Piece => ({ kind, room, x, z, yaw, w, d, h, solid })

/** The six tall windows of the great hall, east side. */
export const shutters = [-7.4, -3.9, -0.4, 3.1, 6.6, 10.1] as const
export const pieces: readonly Piece[] = [
  piece('flight', 'hall', 9, -11.3, S, 9.2, 3.4, 5.2),
  ...[-8.7, -4.2, 2.2, 7.2, 12.5].map((z) => piece('column', 'hall', 3.1, z, S, 0.56, 0.56, 5.2)),
  piece('hearth', 'hall', 0.45, -1, E, 3.6, 0.9, 5),
  piece('counter', 'hall', 3.1, 9.85, E, 4.2, 0.8, 1.14),
  piece('oak', 'hall', 9.2, 1.2, S, 1.5, 5.4, 0.8),
  piece('armour', 'hall', 7.7, 12.4, N, 0.8, 0.8, 2.1),
  piece('armour', 'hall', 12.3, 12.4, N, 0.8, 0.8, 2.1),
  piece('piano', 'hall', 7.2, 8.3, 2.5, 1.5, 1.7, 1),
  piece('television', 'hall', 5.6, -8.7, S, 0.9, 0.6, 1.2),
  piece('stack', 'hall', 15.4, 12.4, W, 0.7, 0.9, 1.5),
  piece('armour', 'vestibule', -10.6, 3.5, S, 0.8, 0.8, 2.1),
  piece('armour', 'vestibule', -5, 5.95, N, 0.8, 0.8, 2.1),
  piece('chest', 'vestibule', -7.8, 3.36, S, 1.3, 0.6, 0.9),
  piece('shelf', 'library', -7.4, -8.3, S, 9.6, 0.6, 3.4),
  piece('shelf', 'library', -12.7, -4.6, E, 5.8, 0.6, 3.4),
  piece('shelf', 'library', -1.3, -2.1, W, 4.6, 0.6, 3.4),
  piece('desk', 'library', -7, -3, S, 2.4, 1.2, 0.8),
  piece('globe', 'library', -2.2, 0.8, S, 0.8, 0.8, 1.2),
  piece('curtain', 'library', -7.4, 1.25, N, 2.2, 0.5, 3, false),
  piece('banquet', 'dining', 10, 20.2, S, 1.7, 6.2, 0.78),
  piece('table', 'dining', 5.4, 17, S, 1, 1, 0.76),
  piece('table', 'dining', 5.4, 21, S, 1, 1, 0.76),
  piece('table', 'dining', 14.2, 18.4, S, 1, 1, 0.76),
  piece('table', 'dining', 14.2, 23, S, 1, 1, 0.76),
  piece('sideboard', 'dining', 14.3, 14.35, S, 2.6, 0.65, 1.05),
  piece('mirror', 'dining', 3.72, 19, E, 1.6, 0.2, 2.6),
  piece('chest', 'gallery', 0.42, 2.2, E, 1.5, 0.6, 0.62),
  piece('mirror', 'gallery', 2.5, 12.86, N, 0.9, 0.2, 2.5),
  piece('curtain', 'gallery', 0.3, -1.3, E, 1.7, 0.5, 3.3, false),
  piece('bed', 'guest', -11.7, 8.2, E, 2, 2.3, 0.7),
  piece('nightstand', 'guest', -12.6, 6.6, E, 0.6, 0.5, 0.66),
  piece('wardrobe', 'guest', -4.6, 3.42, S, 1.7, 0.7, 2.2),
  piece('mirror', 'guest', -5, 11.86, N, 1.1, 0.2, 2.1),
  piece('desk', 'office', -7, -5.6, S, 2.3, 1.1, 0.8),
  piece('safe', 'office', -12.3, -8.3, S, 0.9, 0.8, 1.2),
  piece('files', 'office', -7.6, -8.7, S, 4, 0.55, 2),
  piece('curtain', 'office', -11.4, 1.7, N, 1.7, 0.5, 2.9, false),
  piece('clockwork', 'tower', 1.6, -30.4, S, 2.6, 1.5, 2.3),
  piece('trunk', 'tower', 5, -25.4, W, 1.2, 0.8, 0.8),
  piece('pillar', 'cellar', -14.6, -8.4, S, 0.9, 0.9, 3.7),
  piece('pillar', 'cellar', -19.4, -8.4, S, 0.9, 0.9, 3.7),
  piece('washers', 'cellar', -14.2, -14.6, S, 4.6, 0.75, 0.95),
  piece('linen', 'cellar', -20.6, -14.65, S, 2.6, 0.65, 2),
  piece('barrels', 'cellar', -14, -2.7, N, 4.6, 1.2, 1.7),
  piece('cask', 'cellar', -21.6, -2.9, N, 1.8, 1.6, 1.9),
  piece('sheet', 'cellar', -17, -11.6, S, 3.4, 0.1, 2.1, false),
  piece('sheet', 'cellar', -20.6, -10.6, S, 2.6, 0.1, 2.1, false),
  piece('coffin', 'crypt', -31.6, -3.5, S, 1.3, 2.7, 1),
  piece('tomb', 'crypt', -28.2, -8.6, S, 2.3, 1.1, 1.15),
  piece('tomb', 'crypt', -33.1, 1.2, E, 2.2, 1.1, 1.15),
  piece('fridge', 'crypt', -25.6, -8.9, W, 0.75, 0.75, 1.3),
  piece('crate', 'crypt', -29.4, 2.35, N, 1.5, 0.8, 0.95),
]

/** Somewhere to crouch out of sight. */
export type Nook = Point & {
  room: RoomId
  yaw: number
  name: string
  /** Where he peers from there, how high, and what he peers past. */
  out: number
  eye: number
  veil: 'cloth' | 'wood' | 'stone'
}
const nook = (
  room: RoomId,
  x: number,
  z: number,
  yaw: number,
  name: string,
  veil: Nook['veil'] = 'cloth',
  eye = 1.5,
  out = yaw + Math.PI
): Nook => ({ room, x, z, yaw, name, out, eye, veil })
export const nooks: readonly Nook[] = [
  nook('vestibule', -10.6, 4.35, 0, 'Hide behind the armour', 'stone', 1.4, -Math.PI / 2),
  nook('library', -7.4, 0.9, Math.PI, 'Hide behind the curtain'),
  nook('dining', 11.6, 22, Math.PI / 2, 'Hide under the banquet table', 'cloth', 0.62, 0),
  nook('gallery', 0.62, -1.3, -Math.PI / 2, 'Hide behind the curtain', 'cloth', 1.5, -Math.PI / 2),
  nook('guest', -4.6, 4.3, 0, 'Hide in the wardrobe', 'wood'),
  nook('office', -11.4, 1.35, Math.PI, 'Hide behind the curtain'),
  nook('cellar', -21.6, -4.1, Math.PI, 'Hide in the empty cask', 'wood', 1.1),
  nook('crypt', -28.2, -7.6, 0, 'Hide behind the tomb', 'stone', 1),
  nook('tower', 4.2, -25.4, -Math.PI / 2, 'Hide in the trunk', 'wood', 0.85),
]
export const mirrors: readonly (Point & { room: RoomId })[] = [
  { room: 'dining', x: 4.6, z: 19 },
  { room: 'gallery', x: 1.7, z: 11.6 },
  { room: 'guest', x: -5, z: 10.8 },
]

/** The voivode’s portrait, on the gallery wall next to Room 4, and the slab
 * in the crypt that bears his name. */
export const portrait = { room: 'gallery', x: 0, z: 10.75 } as const
export const slab = { room: 'crypt', x: -33.1, z: 1.2 } as const
/** Cards of the county museum. `x` and `z` are where the reader stands. */
export type Plaque = Point & {
  room: RoomId
  yaw: number
  line: 'plaqueVlad' | 'plaqueDragon' | 'plaqueArmour' | 'plaqueChronicle' | 'plaqueTomb'
  /** Where the card hangs, and the way it faces. */
  card: { x: number; y: number; z: number; yaw: number }
}
const plaque = (
  line: Plaque['line'],
  room: RoomId,
  x: number,
  z: number,
  yaw: number,
  card: [number, number, number, number]
): Plaque => ({ line, room, x, z, yaw, card: { x: card[0], y: card[1], z: card[2], yaw: card[3] } })
export const plaques: readonly Plaque[] = [
  plaque('plaqueVlad', 'gallery', 1.1, 10.75, E, [0.03, 6.42, 11.62, E]),
  plaque('plaqueArmour', 'vestibule', -5, 5.1, N, [-4.1, 1.3, 6.37, N]),
  plaque('plaqueDragon', 'hall', 1.6, 2.1, E, [0.03, 1.45, 2.1, E]),
  plaque('plaqueChronicle', 'library', -7, -1.7, S, [-7.55, 0.86, -2.62, S]),
  plaque('plaqueTomb', 'crypt', -31.5, 1.2, E, [-32.52, -3.74, 1.2, E]),
]

/** Candles, fire and the odd bulb: the lighting picks the nearest few. */
export type Flame = Point & {
  room: RoomId
  y: number
  power: number
  /** Metres it reaches on the drawing and in the Count's eyes. */
  reach: number
  kind: 'candle' | 'fire' | 'bulb' | 'lantern' | 'moon'
}
const flame = (
  room: RoomId,
  x: number,
  y: number,
  z: number,
  power = 1,
  reach = 5,
  kind: Flame['kind'] = 'candle'
): Flame => ({ room, x, y, z, power, reach, kind })
export const flames: readonly Flame[] = [
  flame('hall', 0.9, 0.55, -1, 5.2, 9, 'fire'),
  flame('hall', 9.2, 1.42, 0.2, 1.5, 6),
  flame('hall', 3.2, 1.62, 11.4, 1.2, 5),
  flame('hall', 14.4, 2.1, -10, 1, 5),
  flame('vestibule', -7.8, 1.5, 3.4, 1.1, 5),
  flame('library', -7.7, 1.36, -3, 1.4, 6),
  flame('dining', 10, 1.36, 19, 1.4, 6),
  flame('pantry', 0.35, 1.8, 25.6, 0.8, 4),
  flame('landing', 0.35, 7.2, -11, 1.5, 6),
  flame('gallery', 0.3, 7.2, 5.2, 1.7, 6.5),
  flame('gallery', 0.3, 6.95, 9.35, 1.1, 3.6),
  flame('guest', -12.5, 6.34, 6.6, 1.1, 5),
  flame('office', -7.8, 6.5, -5.6, 1.1, 5),
  flame('tower', -1.9, 11.5, -26, 1.2, 6, 'lantern'),
  flame('climb', 0.6, 9.4, -18, 0.8, 4, 'lantern'),
  flame('descent', -5.4, -0.4, -10.5, 0.8, 4, 'lantern'),
  flame('secret', -18.6, -0.4, -0.5, 0.8, 4, 'lantern'),
  flame('cellar', -12, -2.2, -8.4, 1.2, 6, 'lantern'),
  flame('cellar', -21.8, -2.3, -8.4, 0.9, 5, 'lantern'),
  flame('crypt', -31.6, -2.9, -6, 1.5, 6),
  flame('crypt', -26, -2.6, 1.6, 1, 5),
]

export const radius = 0.32
/** Someone in the house. `room` settles which floor they stand on. */
export type Body = Point & { yaw: number; room: Room }

type Walk = Area & { of: Room }
const inside = (a: Area, x: number, z: number, m = 0) =>
  x >= a.x0 - m && x <= a.x1 + m && z >= a.z0 - m && z <= a.z1 + m
const trimmed = (r: Room): Walk => {
  const side = (s: string) => (r.open?.includes(s) ? 0.02 : r.open?.includes(s.toUpperCase()) ? 0.42 : -radius)
  return { of: r, x0: r.x0 - side('w'), x1: r.x1 + side('e'), z0: r.z0 - side('n'), z1: r.z1 + side('s') }
}
const floor = new Map(rooms.map((r) => [r.id, trimmed(r)]))
/** The strip of floor through a doorway, reaching into both rooms. */
const thresholds = doors.map((d) => {
  const across = d.w / 2 - radius * 0.62,
    along = d.depth / 2 + radius + 0.04
  const x = d.along === 'x' ? along : across,
    z = d.along === 'x' ? across : along
  return { ...d, x0: d.x - x, x1: d.x + x, z0: d.z - z, z1: d.z + z }
})
const beside = new Map<RoomId, RoomId[]>(rooms.map((r) => [r.id, []]))
const linked: [RoomId, RoomId][] = [
  ['service', 'pantry'],
  ['stairs', 'landing'],
  ['stairs', 'hall'],
  ['landing', 'gallery'],
  ['climb', 'tower'],
  ['descent', 'cellar'],
  ['secret', 'passage'],
  ['passage', 'crypt'],
]
for (const [a, b] of linked) {
  beside.get(a)!.push(b)
  beside.get(b)!.push(a)
}
const gates = new Map<RoomId, typeof thresholds>(
  rooms.map((r) => [r.id, thresholds.filter((d) => d.a === r.id || d.b === r.id)])
)
const things = new Map(rooms.map((r) => [r.id, pieces.filter((p) => p.room === r.id)]))

/** Half extents of a piece once it has been turned. */
export function extent(p: Pick<Piece, 'yaw' | 'w' | 'd'>) {
  const c = Math.abs(Math.cos(p.yaw)),
    s = Math.abs(Math.sin(p.yaw))
  return { x: (p.w * c + p.d * s) / 2, z: (p.w * s + p.d * c) / 2 }
}
const bulk = new Map(pieces.map((p) => [p, extent(p)]))

/** Height of the floor under a point in a room. Doorways are level. */
export function heightAt(r: Room, x: number, z: number) {
  if (r.y1 === undefined) return r.y
  const t = r.axis === 'x' ? (x - r.x0) / (r.x1 - r.x0) : (z - r.z0) / (r.z1 - r.z0)
  return r.y + (r.y1 - r.y) * Math.max(0, Math.min(1, t))
}
export const footing = (b: Body) => heightAt(b.room, b.x, b.z)

function blocked(id: RoomId, x: number, z: number, m: number) {
  for (const p of things.get(id)!) {
    if (!p.solid) continue
    const e = bulk.get(p)!
    if (Math.abs(x - p.x) < e.x + m && Math.abs(z - p.z) < e.z + m) return p
  }
}
/** The room a step from `r` to this point ends in, if there is floor. */
export function reach(r: Room, x: number, z: number, m = radius): Room | undefined {
  if (inside(floor.get(r.id)!, x, z) && !blocked(r.id, x, z, m)) return r
  for (const id of beside.get(r.id)!) {
    const next = roomOf.get(id)!
    if (inside(floor.get(id)!, x, z) && !blocked(id, x, z, m)) return next
  }
  for (const d of gates.get(r.id)!) {
    if (!inside(d, x, z)) continue
    // The middle of the wall is where the next room begins.
    const a = roomOf.get(d.a)!,
      b = roomOf.get(d.b)!
    const past = d.along === 'x' ? x - d.x : z - d.z
    const first = (d.along === 'x' ? a.x1 : a.z1) < (d.along === 'x' ? d.x : d.z) ? a : b
    return past < 0 ? first : first === a ? b : a
  }
}
export function roomAt(x: number, z: number, y: number) {
  let best: Room | undefined
  for (const r of rooms)
    if (inside(r, x, z) && Math.abs(heightAt(r, x, z) - y) < 1.6)
      if (!best || Math.abs(heightAt(r, x, z) - y) < Math.abs(heightAt(best, x, z) - y)) best = r
  return best
}
/** Walk, sliding along walls and furniture. Returns the distance covered. */
export function walk(b: Body, dx: number, dz: number) {
  const x = b.x,
    z = b.z
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.12))
  for (let i = 0; i < steps; i++) {
    const u = dx / steps,
      v = dz / steps
    const both = reach(b.room, b.x + u, b.z + v)
    if (both) {
      b.x += u
      b.z += v
      b.room = both
      continue
    }
    const wide = u && reach(b.room, b.x + u, b.z)
    if (wide) {
      b.x += u
      b.room = wide
      continue
    }
    const deep = v && reach(b.room, b.x, b.z + v)
    if (deep) {
      b.z += v
      b.room = deep
      continue
    }
    break
  }
  return Math.hypot(b.x - x, b.z - z)
}
const probe: Body = { x: 0, z: 0, yaw: 0, room: rooms[0] }
/** True when the straight line can be walked without touching anything. */
export function clear(from: Body, to: Point & { room: Room }, m = radius) {
  const d = Math.hypot(to.x - from.x, to.z - from.z)
  const n = Math.max(1, Math.ceil(d / 0.16))
  let r = from.room
  for (let i = 1; i <= n; i++) {
    const next = reach(r, from.x + ((to.x - from.x) * i) / n, from.z + ((to.z - from.z) * i) / n, m)
    if (!next) return false
    r = next
  }
  return r === to.room
}

/** The room at a point in the air of this one or just past a doorway. */
export const airy = (r: Room, x: number, z: number): Room | undefined => {
  if (inside(r, x, z, 0.02)) return r
  for (const id of beside.get(r.id)!) if (inside(roomOf.get(id)!, x, z, 0.02)) return roomOf.get(id)
  for (const d of gates.get(r.id)!) {
    const across = d.w / 2,
      along = d.depth / 2 + 0.1
    const u = d.along === 'x' ? x - d.x : z - d.z,
      v = d.along === 'x' ? z - d.z : x - d.x
    if (Math.abs(u) > along || Math.abs(v) > across) continue
    const other = roomOf.get(d.a === r.id ? d.b : d.a)!
    const here = d.along === 'x' ? (r.x0 + r.x1) / 2 - d.x : (r.z0 + r.z1) / 2 - d.z
    return u * here >= 0 ? r : other
  }
}
/** A line of sight through open doors. Cloth and anything taller than the
 * target's eyes blocks it, a table only hides somebody who crouches. */
export function sees(from: Body, to: Body, low = false) {
  const d = Math.hypot(to.x - from.x, to.z - from.z)
  if (Math.abs(footing(from) - footing(to)) > 3.4) return false
  const n = Math.max(1, Math.ceil(d / 0.22))
  let r = from.room
  const tall = low ? 0.7 : 1.45
  for (let i = 1; i < n; i++) {
    const x = from.x + ((to.x - from.x) * i) / n,
      z = from.z + ((to.z - from.z) * i) / n
    const next = airy(r, x, z)
    if (!next) return false
    r = next
    for (const p of things.get(r.id)!) {
      if (p.h < tall) continue
      const e = bulk.get(p)!
      if (Math.abs(x - p.x) < e.x && Math.abs(z - p.z) < e.z) return false
    }
  }
  return r === to.room || !!airy(r, to.x, to.z)
}

// -- Routes -----------------------------------------------------------------
export type Node = Point & { room: Room; near: { n: number; d: number }[] }
const at = (id: RoomId, ...points: [number, number][]) =>
  points.map(([x, z]): Node => ({ x, z, room: roomOf.get(id)!, near: [] }))
export const nodes: readonly Node[] = [
  ...at('vestibule', [-12.4, 4.8], [-8, 4.9], [-2.4, 4.7]),
  ...at(
    'hall',
    [1.5, 4.7],
    [1.5, -6.3],
    [1.5, -8.2],
    [1.2, -11.4],
    [5.2, 4.7],
    [5.2, -3.4],
    [5.4, -7.4],
    [12.6, -6.4],
    [14.7, -9],
    [14.7, -11.3],
    [13.6, -1],
    [13.6, 4.7],
    [12, 9.2],
    [10, 11.6],
    [5, 6.6],
    [1.4, 7],
    [1.3, 11.4],
    [5.6, 11.4]
  ),
  ...at('library', [-2.4, -6.3], [-7, -6.4], [-11.2, -6.6], [-11.3, -1.4], [-7, -0.4], [-11.6, 0.3], [-3, -5]),
  ...at(
    'dining',
    [10, 15.2],
    [7.4, 16],
    [7.4, 20],
    [7.4, 24.7],
    [4.6, 24.7],
    [12.6, 24.8],
    [12.4, 20.6],
    [12.4, 16.2]
  ),
  ...at('pantry', [1.3, 24.7]),
  ...at('service', [1.4, 22.6], [1.4, 15]),
  ...at('stairs', [13, -11.3], [5.4, -11.3]),
  ...at('landing', [3.6, -11.3], [1.6, -11.8]),
  ...at('gallery', [1.7, -8.6], [1.7, -4], [1.7, 2.2], [1.7, 8], [1.4, 12]),
  ...at('guest', [-2, 8], [-8, 8], [-8, 4.2], [-9.6, 10.6], [-5, 9.6]),
  ...at('office', [-2, -4], [-4.6, -2.2], [-8, -1.4], [-8, 1.2], [-11, -4], [-10.4, -7]),
  ...at('climb', [1.6, -15], [1.6, -21.4]),
  ...at('tower', [1.6, -23.4], [1.6, -27.2], [-1.2, -27.2], [3.8, -27.2]),
  ...at('descent', [-1.8, -11.4], [-9, -11.4]),
  ...at(
    'cellar',
    [-10.6, -11.4],
    [-12, -6],
    [-17, -6],
    [-17, -12.9],
    [-22.6, -12.6],
    [-22.8, -6.4],
    [-17, -9.6],
    [-12.4, -12.9]
  ),
  ...at('crypt', [-26.4, -6.4], [-29.4, -4], [-29.4, 0.4], [-26.2, 0.3], [-29.6, -6.8], [-33.1, -6]),
  ...at('passage', [-24, 0.3]),
  ...at('secret', [-22, 0.3], [-15, 0.3]),
]
let woven = false
function weave() {
  if (woven) return
  woven = true
  for (let i = 0; i < nodes.length; i++)
    for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i],
        b = nodes[j]
      const d = Math.hypot(a.x - b.x, a.z - b.z)
      // A little room to spare, for somebody not quite on the node.
      if (d > 13 || !clear({ ...a, yaw: 0 }, b, radius + 0.14)) continue
      a.near.push({ n: j, d })
      b.near.push({ n: i, d })
    }
}
/** The closest node with a clear walk, or simply the closest in the room. */
export function nearest(b: Point & { room: Room }) {
  weave()
  let best = -1,
    far = Infinity,
    loose = -1,
    any = Infinity
  Object.assign(probe, b)
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i]
    if (n.room !== b.room && !beside.get(b.room.id)!.includes(n.room.id)) {
      if (!gates.get(b.room.id)!.some((g) => g.a === n.room.id || g.b === n.room.id)) continue
    }
    const d = Math.hypot(n.x - b.x, n.z - b.z)
    if (d < any) {
      any = d
      loose = i
    }
    if (d < far && clear(probe, n)) {
      far = d
      best = i
    }
  }
  return best < 0 ? loose : best
}
const cost = new Float64Array(nodes.length),
  prior = new Int16Array(nodes.length),
  done = new Uint8Array(nodes.length)
/** Shortest walk between two nodes, both ends included. */
export function route(from: number, to: number, out: number[] = []) {
  weave()
  out.length = 0
  if (from < 0 || to < 0) return out
  cost.fill(Infinity)
  done.fill(0)
  prior.fill(-1)
  cost[from] = 0
  for (;;) {
    let i = -1
    for (let j = 0; j < nodes.length; j++) if (!done[j] && cost[j] < (i < 0 ? Infinity : cost[i])) i = j
    if (i < 0 || i === to) break
    done[i] = 1
    for (const { n, d } of nodes[i].near)
      if (cost[i] + d < cost[n]) {
        cost[n] = cost[i] + d
        prior[n] = i
      }
  }
  if (cost[to] === Infinity) return out
  for (let i = to; i >= 0; i = prior[i]) out.unshift(i)
  return out
}
/** Length of the last route found. */
export const span = (to: number) => cost[to]
