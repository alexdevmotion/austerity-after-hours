import { boat } from './sizes.ts'
import {
  bulkheads,
  floors,
  hatch,
  house,
  level,
  roomAt,
  rooms,
  walls,
  breach,
  type RoomId,
} from '../../../litoral/epava/plan.ts'

/** Daylight that reaches a point indoors, worked out once per vertex from
 * the openings of the room it stands in. The sun itself comes through the
 * same openings live, by way of the shadow map. */
export type Portal = {
  rooms: readonly RoomId[]
  at: readonly [number, number, number]
  /** Into the room. */
  into: readonly [number, number, number]
  area: number
  power: number
}
/** Holes rusted or torn through the plating: along the ship, the row of
 * the shell's ribs, and half sizes in both. */
/** The upper ones share two courses, which keeps the shell's grid coarse. */
export type Wound = { x: number; row: number; side: 1 | -1; w: number; h: number }
export const wounds: readonly Wound[] = [
  // The breach that lets a swimmer in, then smaller ones above and aft.
  { x: (breach.x0 + breach.x1) / 2, row: 1.31, side: 1, w: 2.15, h: 0.97 },
  { x: 12.1, row: 2.61, side: 1, w: 0.42, h: 0.11 },
  { x: 24.6, row: 2.61, side: 1, w: 0.75, h: 0.11 },
  { x: 27.6, row: 2.39, side: 1, w: 0.34, h: 0.11 },
  { x: 20.4, row: 2.61, side: -1, w: 0.5, h: 0.11 },
  { x: 26.2, row: 2.39, side: -1, w: 0.62, h: 0.11 },
  { x: 1.4, row: 2.61, side: 1, w: 0.5, h: 0.11 },
  { x: 5.6, row: 2.39, side: 1, w: 0.36, h: 0.11 },
  { x: -13.4, row: 2.61, side: 1, w: 0.6, h: 0.11 },
  { x: -5.8, row: 2.39, side: 1, w: 0.34, h: 0.11 },
  { x: -7.6, row: 2.61, side: -1, w: 0.45, h: 0.11 },
]
/** Barred openings in the weather deck over the boilers, and the skylight
 * on top of the engine casing. */
export const lights = {
  boilers: [
    { x0: 7.1, x1: 8.3, z0: 2.4, z1: 4 },
    { x0: 7.1, x1: 8.3, z0: -4, z1: -2.4 },
  ],
  engine: { x0: -8.2, x1: -4.7, z0: -1.7, z1: 1 },
} as const

const portals: Portal[] = [
  {
    rooms: ['hold', 'tween'],
    at: [(hatch.x0 + hatch.x1) / 2, 6.5, 0],
    into: [0, -1, 0],
    area: (hatch.x1 - hatch.x0) * 2 * hatch.z,
    power: 0.9,
  },
  {
    rooms: ['engine'],
    at: [(lights.engine.x0 + lights.engine.x1) / 2, boat.top, 0],
    into: [0, -1, 0],
    area: 9,
    power: 4.2,
  },
  // Sun on the control plates, thrown back up at the engine.
  { rooms: ['engine'], at: [-4.6, 0.9, 4.4], into: [0, 1, 0], area: 7, power: 2.4 },
  { rooms: ['engine'], at: [-9.4, 0.9, 3.4], into: [0, 1, 0], area: 7, power: 1.1 },
  ...lights.boilers.map((l): Portal => ({
    rooms: ['boilers'],
    at: [(l.x0 + l.x1) / 2, 6.1, (l.z0 + l.z1) / 2],
    into: [0, -1, 0],
    area: 1.9,
    power: 1.5,
  })),
  ...wounds.map((w): Portal => ({
    rooms: w.x > bulkheads.hold ? ['hold', 'tween'] : w.x > bulkheads.engine ? ['boilers'] : ['engine'],
    at: [w.x, w.row < 2 ? 0.8 : 1.45 + (w.row - 2) * 4.3, 8.5 * w.side],
    into: [0, 0, -w.side],
    area: 3 * w.w * w.h * (w.row < 2 ? 1.6 : 4.3),
    power: w.row < 2 ? 0.9 : 1.6,
  })),
]
for (const w of walls)
  for (const h of w.holes) {
    if (h.kind === 'shut') continue
    const mid = (h.a + h.b) / 2,
      y = (h.y0 + h.y1) / 2
    const at: [number, number, number] = w.axis === 'x' ? [w.at, y, mid] : [mid, y, w.at]
    const sides = [-1, 1].map((s) =>
      w.axis === 'x' ? roomAt(w.at + 0.5 * s, y, mid) : roomAt(mid, y, w.at + 0.5 * s)
    )
    const open = sides.map(
      (r) => !r || r.zone === 'deck' || (r.id === 'landing' && Math.abs(at[2]) > house.z - 0.1)
    )
    for (const k of [0, 1]) {
      const room = sides[k]
      if (!room || open[k]) continue
      const s = k ? 1 : -1
      portals.push({
        rooms: [room.id],
        at,
        into: w.axis === 'x' ? [s, 0, 0] : [0, 0, s],
        area: (h.b - h.a) * (h.y1 - h.y0),
        power: open[1 - k] ? (h.kind === 'port' ? 1.7 : 1.15) : 0.2,
      })
    }
  }
// Stairwells share their light between the decks.
portals.push(
  { rooms: ['lobby'], at: [-1.3, level.upper, 2], into: [0, -1, 0], area: 3.4, power: 0.5 },
  { rooms: ['stairs'], at: [0, level.bridge, -2.6], into: [0, -1, 0], area: 3.4, power: 0.9 },
  { rooms: ['landing'], at: [0, level.boat, 2], into: [0, -1, 0], area: 3.6, power: 0.4 }
)

const local = new Map<RoomId, { from: Portal[]; base: number }>()
for (const r of rooms) {
  const from = portals.filter((p) => p.rooms.includes(r.id))
  const [x0, x1, z0, z1] = r.area
  const w = x1 - x0,
    d = Math.min(z1 - z0, 17),
    h = Math.min(r.y1 - r.y0, 9)
  const skin = 2 * (w * d + w * h + d * h)
  const light = from.reduce((sum, p) => sum + p.area * p.power, 0)
  if (!local.has(r.id)) local.set(r.id, { from, base: 0.022 + Math.min(0.2, (1.15 * light) / skin) })
}

/** Share of the open sky on deck, where only an overhang shades it. */
function outdoors(x: number, y: number, z: number, ny: number) {
  let sky = 1
  for (const f of floors) {
    if (f.sheer || f.bed || f.kind === 'stair' || f.kind === 'grate') continue
    const up = f.y - y
    if (up < 0.25 || up > 3.4 || x < f.x0 || x > f.x1 || z < f.z0 || z > f.z1) continue
    const rim = Math.min(8.2 - Math.abs(z), x + 18.2, 8 - x)
    sky = Math.min(sky, 0.74 - 0.34 * Math.min(1, Math.max(0, rim) / 2.2))
  }
  return ny < -0.5 ? Math.min(sky, 0.5) : sky
}

/** 0 to 1, for a point just off a surface. `id` settles which room a wall
 * between two of them belongs to. */
export function skyAt(x: number, y: number, z: number, nx: number, ny: number, nz: number, id?: RoomId) {
  const px = x + nx * 0.28,
    py = y + ny * 0.28,
    pz = z + nz * 0.28
  const room = id ?? roomAt(px, py, pz)?.id
  const zone = rooms.find((r) => r.id === room)?.zone
  const promenade = room === 'landing' && (Math.abs(pz) > house.z || px < house.x0 || px > house.x1)
  const wing = room === 'bridge' && !id && (Math.abs(pz) > 6.47 || px < 0.55 || px > 6.89)
  if (!room || !zone || zone === 'deck' || promenade || wing) return outdoors(px, py, pz, ny)
  const { from, base } = local.get(room)!
  let sum = base
  for (const p of from) {
    const dx = p.at[0] - x,
      dy = p.at[1] - y,
      dz = p.at[2] - z
    const r2 = dx * dx + dy * dy + dz * dz + 0.02,
      r = Math.sqrt(r2)
    const facing = -(dx * p.into[0] + dy * p.into[1] + dz * p.into[2]) / r
    if (facing <= 0) continue
    const seen = (dx * nx + dy * ny + dz * nz) / r
    sum += (p.power * p.area * facing * Math.max(0.1, seen)) / (Math.PI * r2 + p.area)
  }
  return Math.min(1, sum)
}
