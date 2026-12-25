import { Vector3 } from 'three'
import { random } from '../../city/atlas.ts'
import type { DishId } from '../../pile/goods.ts'
import { midnight } from '../../pile/scenes.ts'

/** Apartment 16, in the metres of its own plot: x along the block, y up,
 * z negative into it. `src/pile/places.ts` holds the same table for the
 * simulation. */
export const table = { x: 4.95, y: 0.756, z: -17.1, long: 3, deep: 1 }
export type Seat = { x: number; z: number; yaw: number; high: number; plate: [x: number, z: number] }
const at = (x: number, z: number, yaw: number, high: number, px: number, pz: number): Seat => ({
  x,
  z,
  yaw,
  high,
  plate: [px, pz],
})
const { sin, cos, PI } = Math
/** Three on the day bed, one chair beside it, four with their backs to the
 * kitchen, the window end and the sideboard end. A person at yaw 0 faces −z. */
export const chairs: Seat[] = [
  at(3.92, -16.2, 0, 0.45, 3.92, -16.765),
  at(4.56, -16.2, 0, 0.45, 4.56, -16.765),
  at(5.2, -16.2, 0, 0.45, 5.2, -16.765),
  at(5.98, -16.24, 0, 0.45, 5.98, -16.765),
  at(3.98, -17.98, PI, 0.45, 3.98, -17.435),
  at(4.62, -17.98, PI, 0.45, 4.62, -17.435),
  at(5.28, -17.98, PI, 0.45, 5.28, -17.435),
  at(5.94, -17.98, PI, 0.45, 5.94, -17.435),
  at(3, -17.1, -PI / 2, 0.45, 3.62, -17.1),
  at(6.9, -17.1, PI / 2, 0.45, 6.28, -17.1),
]
/** Where guests sit, in the order they arrive: Mama nearest the kitchen,
 * the first neighbours in the middle of the bed. Ilie keeps his own chair. */
export const order = [9, 1, 2, 0, 8, 5, 3, 6, 4]
export const ilieSeat = 7
/** Between two chairs, on the kitchen side: where he leans over the cloth. */
export const gaps = [3.62, 4.3, 4.95, 5.61, 6.24]
export const lean = (x: number) => gaps.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a))

export const bulbAt = [4.95, 2.055, -17.1] as const
export const candlesAt = [
  [4.28, 1.03, -17.08],
  [5.62, 1.03, -17.12],
  [7.42, 1.24, -18.86],
] as const
export const ringsAt = [
  [5.075, 0.925, -27.295],
  [5.345, 0.925, -27.545],
] as const
export const firAt = [2.62, 0, -19.62] as const
export const bufet = { x: 7.45, y: 0.99, z: -19.02 }
export const tv = { x: 7.42, y: 0.565, z: -15.98, yaw: -PI / 2 - 0.72 }

export type Pane = [x: number, z: number, y: number, yaw: number, w: number, h: number]
export const ornament: Pane[] = [
  [3.3537, -20.3, 1.185, 0, 0.8875, 0.57],
  [3.3537, -20.3, 1.85, 0, 0.8875, 0.6],
  [6.4962, -20.3, 1.185, 0, 0.8875, 0.57],
  [6.4962, -20.3, 1.85, 0, 0.8875, 0.6],
  [3.8141, -19.7529, 1.185, -1.7308, 0.8875, 0.57],
  [3.8141, -19.7529, 1.85, -1.7308, 0.8875, 0.6],
  [6.0152, -19.75, 1.185, -1.4508, 0.8875, 0.57],
  [6.0152, -19.75, 1.85, -1.4508, 0.8875, 0.6],
  [4.925, -20.3, 2.415, 0, 4.15, 0.26],
]
export const frosted: Pane[] = [
  [1.88, -16.4417, 1.56, PI / 2, 0.4833, 1.22],
  [1.88, -17.025, 1.56, PI / 2, 0.4833, 1.22],
  [1.88, -17.6083, 1.56, PI / 2, 0.4833, 1.22],
  [1.88, -18.6, 1.53, PI / 2, 0.6, 1.24],
]
export type Paper = { kind: string; x: number; y: number; z: number; yaw: number; w: number; h: number }
const paper = (kind: string, x: number, z: number, y: number, yaw: number, w: number, h: number): Paper => ({
  kind,
  x,
  y,
  z,
  yaw,
  w,
  h,
})
export const papers: Paper[] = [
  paper('nunta', 7.914, -16.86, 1.72, -PI / 2, 0.24, 0.32),
  paper('mama', 6.42, -15.475, 1.75, PI, 0.2, 0.26),
  paper('calendar', 6.98, -15.467, 1.62, PI, 0.3, 0.43),
  paper('unu', 12.4, -15.475, 1.7, PI, 0.34, 0.26),
  paper('doi', 13, -15.475, 1.85, PI, 0.2, 0.28),
  paper('trei', 13.45, -15.475, 1.62, PI, 0.26, 0.2),
]

export type Spot = { x: number; y: number; z: number; yaw: number }
/** The top of the tablecloth. */
export const cloth = table.y + 0.004
const on = (x: number, z: number, yaw = 0): Spot => ({ x, y: cloth, z, yaw })
/** Down the middle of the cloth, between two rows of plates, with the
 * demijohn, the coffee and the second salad at the corners. */
export const places: Record<Exclude<DishId, 'lumina'>, Spot> & { boeuf2: Spot; vin2: Spot; lumina: Spot } = {
  boeuf: on(3.94, -17.1, 0.06),
  boeuf2: on(3.59, -16.74, 1.32),
  vin: on(3.6, -17.47, 0.4),
  vin2: on(4.2, -16.99, 0),
  paine: on(4.5, -17.12, 0.12),
  sarmale: on(4.96, -17.09, 0.35),
  cozonac: on(5.36, -17.1, -0.1),
  oua: on(5.79, -17.08, 0),
  portocale: on(6.05, -17.05, 0.5),
  cafea: on(6.29, -16.75, -0.7),
  brad: { x: firAt[0], y: 0, z: firAt[2], yaw: 0.4 },
  lumina: { x: firAt[0], y: 1.1, z: firAt[2], yaw: 0 },
  muzica: { x: bufet.x - 0.08, y: bufet.y + 0.002, z: bufet.z, yaw: -PI / 2 - 0.12 },
}
/** Where the camera looks when a dish has just arrived. */
export const heart = (id: DishId) => {
  const p = places[id]
  const up = {
    brad: 1.15,
    lumina: 0.1,
    muzica: 0.09,
    sarmale: 0.11,
    vin: 0.16,
    cozonac: 0.06,
    paine: 0.06,
  } as Partial<Record<DishId, number>>
  return new Vector3(p.x, p.y + (up[id] ?? 0.04), p.z)
}

/** The glass by a plate, a hand's width beyond the knife. */
export function glassAt(s: Seat, i: number): [number, number] {
  const ahead = i > 7 ? 0.74 : 0.62,
    aside = i > 7 ? 0.17 : 0.2
  return [s.x + cos(s.yaw) * aside - sin(s.yaw) * ahead, s.z - sin(s.yaw) * aside - cos(s.yaw) * ahead]
}

/** Signal rockets over the blocks: when each leaves the ground, from where in
 * the metres of the balcony, how high, and red, green or white. */
export type Launch = { at: number; x: number; z: number; high: number; lean: number; shade: number }
const salvo = random(1990)
export const launches: Launch[] = Array.from({ length: 26 }, (_, k) => ({
  at: midnight - 0.6 + k * 0.68 + 0.4 * salvo(),
  x: (k % 2 ? 1 : -1) * (3 + 40 * salvo()),
  z: -62 - 52 * salvo(),
  high: 30 + 19 * salvo(),
  lean: 5 * (salvo() - 0.5),
  shade: (k + (k >> 2)) % 3,
}))
// This one is for the hole in the flag.
Object.assign(launches[10], { at: 74.55, x: -6.8, z: -70, high: 44, lean: 0, shade: 2 })
