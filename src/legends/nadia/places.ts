import type { Point, Pose } from '../../world.ts'

/** Sala de gimnastică: 48 by 36 m, entered from the west. The long north wall is glass. */
export const hall = { x: 1096, z: -300, w: 48, d: 36, h: 11 } as const

/** The competition beam runs east. `half` is measured along it, `top` from the floor. */
export const beam = { x: 1098.5, z: -303, half: 2.5, top: 1.25, width: 0.1 } as const

/** Height of the parquet and of the landing mats above the street. */
export const floor = 0.02
export const mat = 0.12
export const mats = { x0: beam.x - 4.6, x1: beam.x + 6.4, z0: beam.z - 1.95, z1: beam.z + 1.95 } as const

export const door = { z: -297, w: 3.2, h: 2.7 } as const

export const nadiaStations = {
  nadia: { x: 1094.2, z: -299.2, yaw: Math.PI / 2 },
} as const satisfies Record<string, Pose>
export const nadiaStops = [{ id: 'nadia', radius: 3.4, verb: 'Nadia Comăneci · Bârna' }] as const
export const nadiaStart = {
  hero: { x: 1091.2, z: -298.3, yaw: -Math.PI / 2 - 0.12 },
  /** The bus stops on the boulevard. */
  landing: { x: 1004.6, z: -262, yaw: -Math.PI / 2 },
  car: { x: 980, z: -262, yaw: Math.PI },
} as const

/** What stands on the floor besides the beam. Footprints are x, z, width along x, depth along z. */
export const apparatus = {
  bars: { x: 1083.6, z: -309.6, w: 2.4, d: 1.8 },
  vault: { x: 1110.4, z: -286.4, w: 1.6, d: 0.5 },
  carpet: { x: 1112, z: -302.5, w: 12, d: 12 },
  chalk: { x: 1092.5, z: -304.9, w: 0.7, d: 0.7 },
  piano: { x: 1104.4, z: -311.4, w: 2.1, d: 1.6 },
  judges: { x: 1094.4, z: -310.6, w: 4.4, d: 0.8 },
  ribbons: { x: 1117.6, z: -286.6, w: 2.2, d: 0.6 },
  benches: { x: 1080.2, z: -303.2, w: 1.9, d: 6.6 },
} as const

export function inside(p: Point, margin = 0) {
  return Math.abs(p.x - hall.x) < hall.w / 2 - margin && Math.abs(p.z - hall.z) < hall.d / 2 - margin
}
