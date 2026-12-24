import {
  doors,
  house,
  pieces,
  plaques,
  rooms,
  shutters,
  type Area,
  type Kind,
  type Room,
  type RoomId,
} from '../../../legends/dracula/plan.ts'
import { dressCourt } from './court.ts'
import { furnish, picture, rug, type Sketch } from './furniture.ts'
import { archway, grainAt, Mason, type Arch, type Hole, type V } from './mason.ts'

const { PI, sin, cos, min, max, abs, ceil, hypot } = Math
type Flat = readonly [number, number]
type Side = 'n' | 's' | 'e' | 'w'
/** Rooms drawn together, because one can be seen whole from the next. */
export type ZoneId = 'hall' | 'entry' | 'library' | 'dining' | 'guest' | 'office' | 'tower' | 'cellar' | 'crypt'
export const zones: Record<ZoneId, readonly RoomId[]> = {
  hall: ['hall', 'gallery', 'landing', 'stairs'],
  entry: ['vestibule'],
  library: ['library'],
  dining: ['dining', 'service', 'pantry'],
  guest: ['guest'],
  office: ['office'],
  tower: ['tower', 'climb'],
  cellar: ['cellar', 'descent'],
  crypt: ['crypt', 'secret', 'passage'],
}
export const zoneOf = Object.fromEntries(
  Object.entries(zones).flatMap(([zone, ids]) => ids.map((id) => [id, zone]))
) as Record<RoomId, ZoneId>
/** Zones a camera in this one can see into through an open door. */
export const outlook = new Map<ZoneId, Set<ZoneId>>(
  (Object.keys(zones) as ZoneId[]).map((zone) => [
    zone,
    new Set<ZoneId>([
      zone,
      ...doors.flatMap((d) => (zoneOf[d.a] === zone ? [zoneOf[d.b]] : zoneOf[d.b] === zone ? [zoneOf[d.a]] : [])),
      // The passage behind the shelves joins two that share no door.
      ...(zone === 'crypt' ? (['library'] as const) : zone === 'library' ? (['crypt'] as const) : []),
    ]),
  ])
)

/** A window in a room: its side, its place along it, and what is behind. */
export type Pane = {
  room: RoomId
  side: Side
  at: number
  y: number
  w: number
  h: number
  arch?: Arch
  /** Index of the shutter that closes it. */
  shutter?: number
}
export const windows: readonly Pane[] = [
  ...shutters.map((at, shutter): Pane => ({
    room: 'hall',
    side: 'e',
    at,
    y: 0.9,
    w: 1.9,
    h: 5.5,
    arch: 'pointed',
    shutter,
  })),
  ...shutters.map((at): Pane => ({ room: 'hall', side: 'e', at, y: 7.3, w: 1.3, h: 2.5, arch: 'pointed' })),
  ...[16.6, 20.4, 24.2].map((at): Pane => ({
    room: 'dining',
    side: 'e',
    at,
    y: 1,
    w: 1.5,
    h: 2.9,
    arch: 'pointed',
  })),
  ...[6.4, 10, 13.6].map((at): Pane => ({ room: 'dining', side: 's', at, y: 1, w: 1.5, h: 2.9, arch: 'pointed' })),
  { room: 'guest', side: 'w', at: 10.4, y: 0.9, w: 1.3, h: 2.2, arch: 'pointed' },
  { room: 'guest', side: 'w', at: 4.6, y: 0.9, w: 1.3, h: 2.2, arch: 'pointed' },
  { room: 'office', side: 'w', at: -4.9, y: 0.9, w: 1.3, h: 2.2, arch: 'pointed' },
  { room: 'office', side: 'w', at: -1.6, y: 0.9, w: 1.3, h: 2.2, arch: 'pointed' },
  { room: 'climb', side: 'w', at: -18, y: 2.1, w: 0.6, h: 1.7, arch: 'pointed' },
]
export const wallDepth = 0.85

type Style = {
  wall: string
  /** Panelling up to this height, over the wall. */
  dado?: number
  floor: string
  ceiling: 'beams' | 'vault' | 'groin' | 'flat' | 'none' | 'coffer'
  hue?: V
}
const styles: Partial<Record<RoomId, Style>> = {
  vestibule: { wall: 'ashlar', floor: 'flags', ceiling: 'vault' },
  library: { wall: 'damask', dado: 1.15, floor: 'parquet', ceiling: 'coffer', hue: [0.55, 0.78, 0.6] },
  dining: { wall: 'plaster', dado: 1.3, floor: 'parquet', ceiling: 'beams' },
  pantry: { wall: 'tiles', floor: 'flags', ceiling: 'flat' },
  service: { wall: 'plaster', floor: 'none', ceiling: 'none' },
  guest: { wall: 'damask', dado: 1, floor: 'boards', ceiling: 'beams', hue: [1, 0.78, 0.52] },
  office: { wall: 'damask', dado: 1.1, floor: 'parquet', ceiling: 'coffer', hue: [0.95, 0.46, 0.4] },
  climb: { wall: 'ashlar', floor: 'none', ceiling: 'none' },
  tower: { wall: 'ashlar', floor: 'boards', ceiling: 'beams' },
  descent: { wall: 'masonry', floor: 'none', ceiling: 'none' },
  cellar: { wall: 'masonry', floor: 'flags', ceiling: 'groin' },
  crypt: { wall: 'ashlar', floor: 'flags', ceiling: 'groin' },
  secret: { wall: 'crag', floor: 'none', ceiling: 'none' },
  passage: { wall: 'crag', floor: 'rubble', ceiling: 'flat' },
}

/** Corners gather dark and dust. Set per room before drawing in it. */
export class Shade {
  box = { x0: 0, x1: 1, y0: 0, y1: 1, z0: 0, z1: 1 }
  loose = false
  readonly tint = (x: number, y: number, z: number, ny: number, out: number[]) => {
    const b = this.box
    const soft = (d: number, r: number) => {
      const t = max(0, min(1, d / r))
      return t * (2 - t)
    }
    const stain = grainAt(x * 0.5 + 7, y * 0.45, z * 0.5 + 3),
      grit = grainAt(x * 2.1, y * 1.6 + 11, z * 2.1)
    let v = 0.8 + 0.26 * stain + 0.12 * grit
    if (this.loose) v *= 0.62 + 0.38 * soft(y - b.y0 + (ny > 0.5 ? 0.3 : 0), 0.6)
    else {
      const near = [x - b.x0, b.x1 - x, y - b.y0, b.y1 - y, z - b.z0, b.z1 - z].map(abs).sort((p, q) => p - q)
      v *= (0.46 + 0.54 * soft(near[1], 1.15)) * (0.72 + 0.28 * soft(near[2], 1.4))
    }
    out[0] = v
    out[1] = v * 0.99
    out[2] = v * 0.97
  }
}

const along = (r: Area, side: Side): { a: Flat; b: Flat; s: (p: number) => number } =>
  side === 'n'
    ? { a: [r.x0, r.z0], b: [r.x1, r.z0], s: (x) => x - r.x0 }
    : side === 's'
      ? { a: [r.x1, r.z1], b: [r.x0, r.z1], s: (x) => r.x1 - x }
      : side === 'w'
        ? { a: [r.x0, r.z1], b: [r.x0, r.z0], s: (z) => r.z1 - z }
        : { a: [r.x1, r.z0], b: [r.x1, r.z1], s: (z) => z - r.z0 }
const facing: Record<Side, number> = { n: 0, s: PI, w: PI / 2, e: -PI / 2 }

const across: Record<Side, Side> = { n: 's', s: 'n', e: 'w', w: 'e' }

/** Openings of a room on one side: doors both ways and glass. */
function openings(ids: readonly RoomId[], r: Area, side: Side) {
  const { s } = along(r, side)
  const holes: Hole[] = []
  for (const d of doors) {
    const own = ids.includes(d.a) ? d.a : ids.includes(d.b) ? d.b : undefined
    if (!own || (d.along === 'x') !== (side === 'e' || side === 'w')) continue
    const line = side === 'n' ? r.z0 : side === 's' ? r.z1 : side === 'w' ? r.x0 : r.x1
    const at = d.along === 'x' ? d.x : d.z
    const outward = side === 'n' || side === 'w' ? line - at : at - line
    if (outward < 0 || outward > d.depth) continue
    const room = house(own)
    // The floor at this end of a stair.
    const y = room.y1 !== undefined && abs(at - (room.axis === 'x' ? room.x1 : room.z1)) < 1.2 ? room.y1 : room.y
    const mid = s(d.along === 'x' ? d.z : d.x)
    holes.push({
      s0: mid - d.w / 2,
      s1: mid + d.w / 2,
      y0: y,
      y1: y + d.h,
      arch: d.kind === 'hidden' ? 'flat' : 'pointed',
      rise: d.kind === 'hidden' ? 0 : d.w * 0.5,
      // One of the two rooms draws the thickness of the wall.
      depth: own === d.a ? d.depth : 0,
      reveal: 'ashlar',
    })
  }
  // A stair or passage that runs straight in, without a door of its own.
  for (const o of rooms) {
    const far = across[side]
    if (ids.includes(o.id) || !o.open?.includes(far.toUpperCase())) continue
    const line = { n: r.z0, s: r.z1, w: r.x0, e: r.x1 }[side],
      end = { n: o.z0, s: o.z1, w: o.x0, e: o.x1 }[far]
    if (abs(line - end) > 0.01) continue
    const [p, q] = far === 'n' || far === 's' ? [s(o.x0), s(o.x1)] : [s(o.z0), s(o.z1)]
    const y = o.y1 !== undefined && (far === 's' || far === 'e') ? o.y1 : o.y
    holes.push({
      s0: min(p, q),
      s1: max(p, q),
      y0: y,
      y1: y + o.h - 0.15,
      arch: 'pointed',
      rise: abs(p - q) * 0.28,
      depth: 0,
    })
  }
  for (const p of windows) {
    if (!ids.includes(p.room) || p.side !== side) continue
    const y = house(p.room).y + p.y
    const mid = s(p.at)
    holes.push({
      s0: mid - p.w / 2,
      s1: mid + p.w / 2,
      y0: y,
      y1: y + p.h,
      arch: p.arch ?? 'flat',
      rise: p.arch === 'pointed' ? p.w * 0.8 : 0,
      depth: wallDepth,
      reveal: 'ashlar',
      pane: 'moonpane',
    })
  }
  return holes
}
/** The outer face of a wall with windows, drawn for its shadow alone. The
 * inner one stands too close to its own panelling to keep the sun off it. */
function skin(m: Mason, side: Side, a: Flat, b: Flat, y0: number, y1: number, holes: readonly Hole[]) {
  const panes = holes.filter((h) => h.pane).map((h): Hole => ({ ...h, pane: undefined, depth: 0 }))
  if (!panes.length) return
  const d = wallDepth * 0.9
  const x = side === 'e' ? d : side === 'w' ? -d : 0,
    z = side === 's' ? d : side === 'n' ? -d : 0
  m.wall('skin', [a[0] + x, a[1] + z], [b[0] + x, b[1] + z], y0, y1, panes, 6)
}
/** Dressed stone round an opening, inside. */
function frame(m: Mason, r: Area, side: Side, h: Hole, mat = 'ashlar') {
  const { a, b } = along(r, side)
  m.at(a[0], 0, a[1], Math.atan2(-(b[1] - a[1]), b[0] - a[0]), () => {
    const rise = h.rise ?? 0,
      spring = h.y1 - rise,
      wide = 0.24,
      out = 0.09
    for (const [s, k] of [
      [h.s0, -1],
      [h.s1, 1],
    ])
      m.box(mat, s + (k * wide) / 2, h.y0, out / 2, wide, spring - h.y0, out, 0.025, { back: true })
    if (!rise) {
      m.box(mat, (h.s0 + h.s1) / 2, h.y1, out / 2, h.s1 - h.s0 + wide * 2, wide, out, 0.025, { back: true })
      return
    }
    const inner = archway(h.s0, h.s1, spring, rise, h.arch!),
      outer = archway(h.s0 - wide, h.s1 + wide, spring, rise * 1.12 + wide * 0.6, h.arch!)
    for (let i = 0; i + 1 < inner.length; i++) {
      const [p, q, r2, s2] = [inner[i], outer[i], outer[i + 1], inner[i + 1]]
      m.face(mat, [
        [p[0], p[1], out],
        [s2[0], s2[1], out],
        [r2[0], r2[1], out],
        [q[0], q[1], out],
      ])
      m.face(mat, [
        [q[0], q[1], out],
        [r2[0], r2[1], out],
        [r2[0], r2[1], 0],
        [q[0], q[1], 0],
      ])
      m.face(mat, [
        [s2[0], s2[1], out],
        [p[0], p[1], out],
        [p[0], p[1], 0],
        [s2[0], s2[1], 0],
      ])
    }
  })
}
/** Panelling between the openings of a wall. */
function panelling(m: Mason, r: Area, side: Side, y: number, high: number, holes: Hole[]) {
  const { a, b } = along(r, side)
  const len = hypot(b[0] - a[0], b[1] - a[1])
  const free: [number, number][] = [[0, len]]
  for (const h of holes)
    if (h.y0 < y + high)
      for (let i = free.length - 1; i >= 0; i--) {
        const [p, q] = free[i]
        if (h.s1 + 0.24 < p || h.s0 - 0.24 > q) continue
        free.splice(
          i,
          1,
          ...(
            [
              [p, h.s0 - 0.24],
              [h.s1 + 0.24, q],
            ] as [number, number][]
          ).filter(([u, v]) => v - u > 0.12)
        )
      }
  m.at(a[0], y, a[1], Math.atan2(-(b[1] - a[1]), b[0] - a[0]), () => {
    for (const [p, q] of free) {
      const n = max(1, Math.round((q - p) / 0.72)),
        w = (q - p) / n
      m.patch('wood', [p, 0, 0.03], [q, 0, 0.03], [q, high, 0.03], [p, high, 0.03], 1.2)
      m.box('wood', (p + q) / 2, high, 0.045, q - p, 0.07, 0.11, 0.02, { back: true })
      m.box('wood', (p + q) / 2, 0, 0.035, q - p, 0.16, 0.07, 0.02, { back: true, bottom: true })
      for (let i = 0; i <= n; i++)
        m.box('wood', min(q - 0.05, max(p + 0.05, p + i * w)), 0.16, 0.04, 0.1, high - 0.16, 0.05, 0.012, {
          back: true,
          bottom: true,
          top: true,
        })
    }
  })
}
function floorOf(m: Mason, r: Area, y: number, mat: string, cell = 1.3) {
  if (mat === 'none') return
  m.patch(mat, [r.x0, y, r.z1], [r.x1, y, r.z1], [r.x1, y, r.z0], [r.x0, y, r.z0], cell)
}
function beams(m: Mason, r: Area, y: number, axis: 'x' | 'z', pitch: number, thick = 0.3) {
  m.patch('planks', [r.x0, y, r.z0], [r.x1, y, r.z0], [r.x1, y, r.z1], [r.x0, y, r.z1], 1.6)
  const len = axis === 'x' ? r.z1 - r.z0 : r.x1 - r.x0
  const n = max(1, Math.round(len / pitch))
  for (let i = 0; i <= n; i++) {
    const t = max(0.12, min(len - 0.12, (len * i) / n))
    if (axis === 'x')
      m.beam(
        'planks',
        [r.x0, y - thick * 0.6, r.z0 + t],
        [r.x1, y - thick * 0.6, r.z0 + t],
        thick * 0.72,
        thick * 1.2,
        0.03
      )
    else
      m.beam(
        'planks',
        [r.x0 + t, y - thick * 0.6, r.z0],
        [r.x0 + t, y - thick * 0.6, r.z1],
        thick * 0.72,
        thick * 1.2,
        0.03
      )
  }
}
/** Pointed barrel over a passage, on ribs. */
function barrel(m: Mason, r: Area, y: number, rise: number, axis: 'x' | 'z', mat = 'ashlar') {
  const wide = axis === 'x' ? r.z1 - r.z0 : r.x1 - r.x0,
    long = axis === 'x' ? r.x1 - r.x0 : r.z1 - r.z0
  const curve = archway(-wide / 2, wide / 2, y, rise, 'pointed', 6)
  m.at((r.x0 + r.x1) / 2, 0, (r.z0 + r.z1) / 2, axis === 'x' ? PI / 2 : 0, () => {
    let run = 0
    for (let i = 0; i + 1 < curve.length; i++) {
      const [p, q] = [curve[i], curve[i + 1]]
      const l = hypot(p[0] - q[0], p[1] - q[1]),
        at = run
      m.patch(
        mat,
        [p[0], p[1], long / 2],
        [p[0], p[1], -long / 2],
        [q[0], q[1], -long / 2],
        [q[0], q[1], long / 2],
        1.4,
        (v) => [v[2], at + hypot(v[0] - p[0], v[1] - p[1])]
      )
      run += l
    }
    const ribs = max(2, Math.round(long / 2.6))
    for (let k = 0; k <= ribs; k++) {
      const z = -long / 2 + 0.16 + ((long - 0.32) * k) / ribs
      for (let i = 0; i + 1 < curve.length; i++)
        m.beam(
          'ashlar',
          [curve[i][0] * 0.975, curve[i][1] - 0.05, z],
          [curve[i + 1][0] * 0.975, curve[i + 1][1] - 0.05, z],
          0.26,
          0.2
        )
      for (const s of [-1, 1]) {
        m.box('ashlar', s * (wide / 2 - 0.1), y - 0.28, z, 0.3, 0.28, 0.36, 0.05)
        m.turn(
          'ashlar',
          s * (wide / 2 - 0.03),
          y - 2.6,
          z,
          [
            [0.13, 0],
            [0.13, 2.36],
            [0.2, 2.42],
          ],
          8,
          false
        )
      }
    }
  })
}
/** Groined vault in square bays, drawn as one crinkled sheet. */
function groin(m: Mason, r: Area, y: number, rise: number, nx: number, nz: number, mat: string) {
  const w = r.x1 - r.x0,
    d = r.z1 - r.z0
  const arc = (t: number) => {
    const u = abs((((t % 1) + 1) % 1) - 0.5) * 2
    return Math.sqrt(max(0, 1 - u ** 2.3))
  }
  const height = (x: number, z: number) => y + rise * max(arc((x - r.x0) / (w / nx)), arc((z - r.z0) / (d / nz)))
  const e = 0.03
  m.sheetOf(mat, nx * 12, nz * 12, (u, v) => {
    const x = r.x0 + w * u,
      z = r.z0 + d * v
    const h = height(x, z)
    const dx = (height(min(r.x1, x + e), z) - height(max(r.x0, x - e), z)) / (2 * e),
      dz = (height(x, min(r.z1, z + e)) - height(x, max(r.z0, z - e))) / (2 * e)
    const l = hypot(dx, 1, dz)
    return { p: [x, h, z], n: [dx / l, -1 / l, dz / l], t: abs(dx) > abs(dz) ? [z, h + x] : [x, h + z] }
  })
}
function stairs(m: Mason, r: Room, mat: string, solid: string, sides: string) {
  const down = r.y1!,
    len = r.axis === 'x' ? r.x1 - r.x0 : r.z1 - r.z0,
    wide = r.axis === 'x' ? r.z1 - r.z0 : r.x1 - r.x0
  const n = ceil(abs(r.y - down) / 0.18)
  const step = len / n,
    rise = (down - r.y) / n
  // Local frame: x runs along the flight, from its y end to its y1 end.
  const yaw = r.axis === 'x' ? 0 : -PI / 2
  m.at(r.axis === 'x' ? r.x0 : (r.x0 + r.x1) / 2, 0, r.axis === 'x' ? (r.z0 + r.z1) / 2 : r.z0, yaw, () => {
    for (let i = 0; i < n; i++) {
      const top = max(r.y + rise * i, r.y + rise * (i + 1)),
        k = grainAt(i * 1.7, r.x0, 3)
      m.dyed([0.86 + 0.24 * k, 0.86 + 0.24 * k, 0.87 + 0.22 * k], () => {
        m.box(mat, step * (i + 0.5) + (rise < 0 ? 0.015 : -0.015), top - 0.055, 0, step + 0.05, 0.055, wide, 0.012)
        m.box(solid, step * (i + 0.5), top - abs(rise) - 0.06, 0, step, abs(rise) + 0.01, wide - 0.02, 0, {
          bottom: true,
          top: true,
        })
      })
    }
  })
  void sides
}
/** Turned balusters under a moulded rail. */
function balustrade(m: Mason, a: V, b: V, high = 1.02, pitch = 0.24) {
  const len = hypot(b[0] - a[0], b[2] - a[2])
  const n = max(1, Math.round(len / pitch))
  const mix = (t: number, y = 0): V => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t + y,
    a[2] + (b[2] - a[2]) * t,
  ]
  for (let i = 0; i < n; i++) {
    const p = mix((i + 0.5) / n)
    m.turn(
      'wood',
      p[0],
      p[1] + 0.08,
      p[2],
      [
        [0.035, 0],
        [0.035, 0.12],
        [0.052, 0.28],
        [0.024, 0.52],
        [0.036, 0.62],
        [0.036, high - 0.12],
      ],
      6,
      true
    )
  }
  m.beam('wood', mix(0, high), mix(1, high), 0.13, 0.09, 0.025)
  m.beam('wood', mix(0, 0.05), mix(1, 0.05), 0.12, 0.09, 0.015)
  for (const t of [0, 1]) {
    const p = mix(t)
    m.box('wood', p[0], p[1] - 0.1, p[2], 0.19, high + 0.3, 0.19, 0.03)
    m.turn(
      'wood',
      p[0],
      p[1] + high + 0.2,
      p[2],
      [
        [0.05, 0],
        [0.11, 0.06],
        [0.11, 0.16],
        [0.02, 0.25],
      ],
      8,
      true
    )
  }
}

function greatHall(m: Mason, shade: Shade, court: boolean) {
  const r: Area = { x0: 0, z0: -13, x1: 16, z1: 13 }
  const ids = zones.hall
  const top = 10.4
  shade.box = { ...r, y0: 0, y1: top }
  shade.loose = false
  floorOf(m, r, 0, court ? 'flags' : 'parquet', 1.1)
  for (const side of ['n', 's', 'e', 'w'] as const) {
    const { a, b } = along(r, side)
    const holes = openings(ids, r, side)
    m.wall('ashlar', a, b, 0, top, holes, 1.25)
    skin(m, side, a, b, 0, top, holes)
    for (const h of holes) frame(m, r, side, h)
    panelling(m, r, side, 0, 1.7, holes)
  }
  // Clustered shafts between the windows carry the roof trusses.
  const bays = [-9.15, -5.65, -2.15, 1.35, 4.85, 8.35, 11.85]
  for (const z of bays) {
    m.turn(
      'ashlar',
      15.86,
      0,
      z,
      [
        [0.36, 0],
        [0.36, 0.5],
        [0.24, 0.62],
        [0.2, 0.7],
        [0.2, 6.4],
        [0.34, 6.7],
        [0.34, 6.85],
      ],
      10,
      false
    )
    // Curved brackets under the tie beam. Over the gallery they start
    // above the camera, which follows a head's height behind Ilie.
    for (const [x0, x1, y0] of [
      [16, 13.2, 6.9],
      [0, 2, 8.2],
    ]) {
      const pts = Array.from({ length: 6 }, (_, i): V => {
        const t = i / 5
        return [x0 + (x1 - x0) * sin((t * PI) / 2), y0 + (9.8 - y0) * (1 - cos((t * PI) / 2)), z]
      })
      for (let i = 0; i < 5; i++) m.beam('planks', pts[i], pts[i + 1], 0.24, 0.26, 0.03)
      m.beam(
        'planks',
        [x0 + (x0 ? -0.12 : 0.12), y0 - 0.1, z],
        [x0 + (x0 ? -0.12 : 0.12), 10, z],
        0.24,
        0.24,
        0.03
      )
    }
    m.beam('planks', [0, 9.95, z], [16, 9.95, z], 0.34, 0.42, 0.04)
  }
  m.patch('planks', [r.x0, top, r.z0], [r.x1, top, r.z0], [r.x1, top, r.z1], [r.x0, top, r.z1], 1.6)
  for (const x of [2, 5, 8, 11, 14]) m.beam('planks', [x, 10.24, -13], [x, 10.24, 13], 0.22, 0.26, 0.03)

  // The gallery: a deck on beams, its rail, and the landing over the stair.
  const deck = (x0: number, z0: number, x1: number, z1: number) => {
    floorOf(m, { x0, z0, x1, z1 }, 5.2, 'boards', 1.2)
    m.patch('planks', [x0, 4.9, z0], [x1, 4.9, z0], [x1, 4.9, z1], [x0, 4.9, z1], 1.4)
  }
  deck(0, -9.4, 3, 13)
  deck(0, -13, 4.4, -9.4)
  for (let z = -8.7; z < 13; z += 1.45) m.beam('planks', [0, 4.8, z], [2.95, 4.8, z], 0.18, 0.22, 0.02)
  m.box('wood', 3, 4.72, 1.8, 0.16, 0.52, 22.4, 0.03)
  m.box('wood', 3.7, 4.72, -9.42, 1.4, 0.52, 0.16, 0.03)
  balustrade(m, [3, 5.2, -9.4], [3, 5.2, 13])
  balustrade(m, [4.4, 5.2, -9.42], [3, 5.2, -9.42])
  // Arcade under the gallery: brackets springing from the columns.
  const posts = [-8.7, -4.2, 2.2, 7.2, 12.5]
  for (const z of posts)
    for (const s of [-1, 1])
      for (let i = 0; i < 4; i++) {
        const p = (t: number): V => [3.05, 3.5 + 1.25 * sin((t * PI) / 2), z + s * 1.3 * (1 - cos((t * PI) / 2))]
        if (abs(p((i + 1) / 4)[2]) < 13) m.beam('planks', p(i / 4), p((i + 1) / 4), 0.16, 0.16, 0.02)
      }
  // The great stair, with its closed side and a carpet held by rods.
  const s = house('stairs')
  shade.loose = true
  stairs(m, s, 'wood', 'wood', '')
  shade.loose = false
  const spandrel: V[] = [
    [4.4, 0, -9.58],
    [13.6, 0, -9.58],
    [4.4, 5, -9.58],
  ]
  m.face('wood', spandrel)
  for (let i = 0; i < 9; i++) {
    const x = 4.9 + i,
      h = (5 * (13.6 - x)) / 9.2
    if (h > 0.5) m.box('wood', x, 0, -9.55, 0.12, h - 0.1, 0.06, 0.015, { back: true })
  }
  m.beam('wood', [4.4, 5.05, -9.56], [13.6, -0.02, -9.56], 0.14, 0.34, 0.03)
  balustrade(m, [4.5, 5.14, -9.62], [13.5, 0.1, -9.62])
  const n = 29
  for (let i = 0; i < n; i++) {
    const x = 4.4 + (9.2 * i) / n,
      y = 5.2 - (5.2 * i) / n
    m.dyed([0.78, 0.13, 0.1], () => {
      m.box('cloth', x + 0.16, y, -11.3, 0.36, 0.014, 1.7, 0)
      m.box('cloth', x + 0.335, y - 0.18, -11.3, 0.014, 0.19, 1.7, 0)
    })
    m.beam('brass', [x + 0.02, y + 0.02, -12.2], [x + 0.02, y + 0.02, -10.4], 0.018)
  }
}
/** The clock face from behind, with the works in front of it. */
function towerRoom(m: Mason) {
  const r = house('tower')
  for (const [x, yaw] of [
    [r.x0, PI / 2],
    [r.x1, -PI / 2],
  ])
    m.at(x, r.y + 3.35, -27.2, yaw, () => {
      m.turnFace('dialback', 0, 0, 0.03, 2.1, 0, false, 40)
      const ring = 40
      for (let i = 0; i < ring; i++) {
        const a = (PI * 2 * i) / ring,
          b = (PI * 2 * (i + 1)) / ring
        m.beam('ashlar', [cos(a) * 2.2, sin(a) * 2.2, 0.06], [cos(b) * 2.2, sin(b) * 2.2, 0.06], 0.2, 0.26)
      }
      for (let i = 0; i < 4; i++)
        m.beam(
          'iron',
          [cos((i * PI) / 4) * 2.1, sin((i * PI) / 4) * 2.1, 0.09],
          [-cos((i * PI) / 4) * 2.1, -sin((i * PI) / 4) * 2.1, 0.09],
          0.05
        )
      m.turnFace('iron', 0, 0, 0.16, 0.2, 0.12)
    })
  m.turn(
    'brass',
    1.6,
    r.y + 4.2,
    -25.4,
    [
      [0.72, 0],
      [0.66, 0.1],
      [0.44, 0.5],
      [0.36, 0.95],
      [0.12, 1.12],
    ],
    18,
    true
  )
  m.beam('planks', [-2.6, r.y + 5.5, -25.4], [5.8, r.y + 5.5, -25.4], 0.3, 0.3, 0.04)
}

function plain(m: Mason, r: Room, shade: Shade) {
  const style = styles[r.id]!
  const low = min(r.y, r.y1 ?? r.y),
    high = max(r.y, r.y1 ?? r.y)
  shade.box = { x0: r.x0, x1: r.x1, z0: r.z0, z1: r.z1, y0: low, y1: high + r.h }
  shade.loose = false
  const vaulted = style.ceiling === 'vault' || style.ceiling === 'groin'
  const rise = style.ceiling === 'vault' ? 1.5 : r.h * 0.46
  const open = (r.open ?? '').toLowerCase()
  m.dyed(style.wall === 'damask' ? style.hue! : [1, 1, 1], () => undefined)
  for (const side of ['n', 's', 'e', 'w'] as const) {
    if (open.includes(side)) continue
    const { a, b } = along(r, side)
    const holes = openings([r.id], r, side)
    const wall = () => m.wall(style.wall, a, b, low, high + r.h, holes, 1.1)
    style.hue ? m.dyed(style.hue, wall) : wall()
    skin(m, side, a, b, low, high + r.h, holes)
    if (style.wall !== 'crag')
      for (const h of holes) frame(m, r, side, h, style.dado && h.y1 - h.y0 < 2.8 ? 'wood' : 'ashlar')
    if (style.dado) {
      panelling(m, r, side, r.y, style.dado, holes)
      // Picture rail and cornice.
      m.at(a[0], r.y, a[1], Math.atan2(-(b[1] - a[1]), b[0] - a[0]), () => {
        const len = hypot(b[0] - a[0], b[1] - a[1])
        m.box('wood', len / 2, r.h - 0.62, 0.03, len, 0.05, 0.06, 0.012, { back: true })
        m.box('plaster', len / 2, r.h - 0.2, 0.07, len, 0.2, 0.14, 0.05, { back: true, top: true })
      })
    }
  }
  if (r.y1 === undefined) {
    floorOf(m, r, r.y, style.floor)
    // Under a door between two rooms the floor runs on.
    for (const d of doors) {
      if (d.a !== r.id) continue
      const x = d.along === 'x' ? d.depth / 2 : d.w / 2,
        z = d.along === 'x' ? d.w / 2 : d.depth / 2
      floorOf(
        m,
        { x0: d.x - x, x1: d.x + x, z0: d.z - z, z1: d.z + z },
        r.y + 0.004,
        style.floor === 'none' ? 'flags' : style.floor
      )
    }
  } else {
    shade.loose = true
    const wood = r.id === 'service'
    stairs(m, r, wood ? 'boards' : r.id === 'secret' ? 'crag' : 'flags', wood ? 'boards' : 'ashlar', '')
    shade.loose = false
    // Ceiling at the slope of the flight.
    const y = (x: number, z: number) => {
      const t = r.axis === 'x' ? (x - r.x0) / (r.x1 - r.x0) : (z - r.z0) / (r.z1 - r.z0)
      return r.y + (r.y1! - r.y) * t + r.h
    }
    const c = (x: number, z: number): V => [x, y(x, z), z]
    m.patch(wood ? 'plaster' : style.wall, c(r.x0, r.z0), c(r.x1, r.z0), c(r.x1, r.z1), c(r.x0, r.z1), 1.2)
    for (const d of doors) {
      if (d.a !== r.id) continue
      const x = d.along === 'x' ? d.depth / 2 : d.w / 2,
        z = d.along === 'x' ? d.w / 2 : d.depth / 2
      const at = d.along === 'x' ? d.x : d.z
      const end = abs(at - (r.axis === 'x' ? r.x1 : r.z1)) < 1.2 ? r.y1 : r.y
      floorOf(m, { x0: d.x - x, x1: d.x + x, z0: d.z - z, z1: d.z + z }, end + 0.004, 'flags')
    }
  }
  const ceiling = r.y + r.h
  if (style.ceiling === 'beams') beams(m, r, ceiling, r.x1 - r.x0 < r.z1 - r.z0 ? 'x' : 'z', 1.7)
  else if (style.ceiling === 'coffer') {
    beams(m, r, ceiling, 'x', 1.9, 0.24)
    for (let x = r.x0 + 1.5; x < r.x1; x += 1.9)
      m.beam('planks', [x, ceiling - 0.12, r.z0], [x, ceiling - 0.12, r.z1], 0.16, 0.2, 0.02)
  } else if (style.ceiling === 'flat')
    m.patch(
      style.wall === 'crag' ? 'crag' : 'plaster',
      [r.x0, ceiling, r.z0],
      [r.x1, ceiling, r.z0],
      [r.x1, ceiling, r.z1],
      [r.x0, ceiling, r.z1],
      1.4
    )
  else if (style.ceiling === 'vault') barrel(m, r, ceiling - rise, rise, r.x1 - r.x0 > r.z1 - r.z0 ? 'x' : 'z')
  else if (vaulted)
    groin(
      m,
      r,
      ceiling - rise,
      rise,
      r.id === 'cellar' ? 3 : 1,
      r.id === 'cellar' ? 2 : 2,
      r.id === 'cellar' ? 'masonry' : 'ashlar'
    )
  if (r.id === 'crypt')
    for (const z of [r.z0, (r.z0 + r.z1) / 2, r.z1])
      for (const [x, s] of [
        [r.x0, 1],
        [r.x1, -1],
      ])
        for (const [w, y0, y1] of [
          [0.7, 0, 0.35],
          [0.5, 0.35, 2.3],
          [0.74, 2.3, 2.6],
        ])
          m.box('ashlar', x + (s * w) / 4, r.y + y0, z, w / 2 + 0.1, y1 - y0, w, 0.05)
  if (r.id === 'cellar') {
    // Water on the floor and pipes that have been about to be replaced.
    m.at(-17.6, r.y + 0.012, -6.4, 0, () => {
      const edge = (i: number): V => {
        const a = (PI * 2 * i) / 26,
          k = 0.72 + 0.5 * grainAt(cos(a) * 1.7 + 5, sin(a) * 1.7 + 5, 4)
        return [cos(a) * 1.9 * k, 0, sin(a) * 1.15 * k]
      }
      for (let i = 0; i < 26; i++) m.face('puddle', [edge((i + 1) % 26), edge(i), [0, 0, 0]])
    })
    for (const [z, k] of [
      [-14.7, 0.075],
      [-14.45, 0.05],
    ])
      m.beam('iron', [-24, r.y + 2.35, z], [-9.6, r.y + 2.35, z], k * 2)
    for (const x of [-22, -18, -13]) m.beam('iron', [x, r.y, -14.7], [x, r.y + 2.35, -14.7], 0.09)
    // The air vent the relatives use.
    m.box('iron', -9.64, r.y + 1.7, -4.8, 0.1, 0.6, 1, 0.01)
    for (let i = 0; i < 5; i++) m.box('iron', -9.72, r.y + 1.76 + i * 0.11, -4.8, 0.05, 0.04, 0.9)
  }
}

const hotel = new Set<Kind>(['counter', 'piano', 'television', 'stack', 'mirror', 'oak'])
/** A card of the County Museum, typed, behind a sheet of celluloid. */
function label(m: Mason, i: number) {
  const w = 0.34,
    h = 0.23,
    n = plaques.length
  m.box('wood', 0, -h / 2 - 0.012, 0.004, w + 0.024, h + 0.024, 0.014, 0.003)
  m.face(
    'cards',
    [
      [-w / 2, -h / 2, 0.0125],
      [w / 2, -h / 2, 0.0125],
      [w / 2, h / 2, 0.0125],
      [-w / 2, h / 2, 0.0125],
    ],
    [
      [0, 1 - (i + 1) / n],
      [1, 1 - (i + 1) / n],
      [1, 1 - i / n],
      [0, 1 - i / n],
    ]
  )
}
/** Furniture, then the things nobody walks into. `court` is the great hall
 * as it was in 1462, before anybody checked in. */
export function buildZone(zone: ZoneId, court = false): Mason {
  const shade = new Shade()
  const m = new Mason(shade.tint)
  const sketch: Sketch = { m, shade }
  if (zone === 'hall') greatHall(m, shade, court)
  else for (const id of zones[zone]) plain(m, house(id), shade)
  if (zone === 'tower') towerRoom(m)
  for (const id of zones[zone]) {
    const r = house(id)
    shade.box = { x0: r.x0, x1: r.x1, z0: r.z0, z1: r.z1, y0: min(r.y, r.y1 ?? r.y), y1: r.y + r.h }
    shade.loose = true
    for (const p of pieces)
      if (p.room === id && !(court && hotel.has(p.kind))) m.at(p.x, r.y, p.z, p.yaw, () => furnish(sketch, p))
  }
  shade.loose = false
  const wallPicture = (id: RoomId, side: Side, at: number, y: number, w: number, h: number, n: number) => {
    const r = house(id)
    const [x, z] = side === 'n' ? [at, r.z0] : side === 's' ? [at, r.z1] : side === 'w' ? [r.x0, at] : [r.x1, at]
    m.at(x, r.y + y, z, facing[side], () => picture(m, n, w, h))
  }
  shade.box = { x0: -99, x1: 99, y0: -99, y1: 99, z0: -99, z1: 99 }
  if (court) {
    dressCourt(m, new Set(zones.hall))
    m.at(9.2, 0.012, 1.2, 0, () => rug(m, 5.6, 9.2))
    return m
  }
  plaques.forEach(({ room, card }, i) => {
    if (zoneOf[room] === zone) m.at(card.x, card.y, card.z, card.yaw, () => label(m, i))
  })
  if (zone === 'hall') {
    // Nine ancestors and the staff photograph, up the gallery. The founder
    // hangs by Room 4, in a frame of his own.
    ;[-7.3, -5.9, -2.6, 0.6, 2.2, 3.6, 5.1].forEach((z, i) =>
      wallPicture('gallery', 'w', z, 1.45, i % 3 === 1 ? 1.15 : 0.95, i % 3 === 1 ? 1.5 : 1.25, i)
    )
    wallPicture('hall', 'n', 9, 7, 2.5, 3.2, 9)
    wallPicture('hall', 's', 5.4, 2.4, 1.15, 1.5, 10)
    wallPicture('hall', 's', 14, 2.4, 1.15, 1.5, 11)
    m.at(9.2, 0.012, 1.2, 0, () => rug(m, 5.6, 9.2))
    m.at(3.6, 0.014, 4.7, PI / 2, () => rug(m, 2, 7))
  } else if (zone === 'library') m.at(-6.8, 0.012, -3, 0, () => rug(m, 5.8, 4.4))
  else if (zone === 'guest') {
    m.at(-8, 5.212, 8, 0, () => rug(m, 2.4, 3.4))
    wallPicture('guest', 'n', -9.5, 1.5, 0.8, 1, 3)
  } else if (zone === 'office') {
    m.at(-7, 5.212, -3.6, 0, () => rug(m, 3.6, 5))
    wallPicture('office', 'e', -1.4, 1.5, 0.9, 1.15, 12)
  } else if (zone === 'dining') {
    wallPicture('dining', 'w', 22.6, 1.6, 1, 1.3, 2)
    wallPicture('dining', 'n', 6.4, 1.6, 1.1, 1.45, 5)
  }
  return m
}
