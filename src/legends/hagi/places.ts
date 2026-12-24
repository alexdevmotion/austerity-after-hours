import type { Pose } from '../../world.ts'

/** The pitch lies north to south inside the block at Universitate, 105 by
 * 68 m, with the free kicks taken at the goal on its south side. */
export const pitch = { x: 1112, z: 300, w: 68, d: 105 } as const
export const hagiStations = {
  hagi: { x: 1113.4, z: 326, yaw: Math.PI },
} as const satisfies Record<string, Pose>
export const hagiStops = [{ id: 'hagi', radius: 5.2, verb: 'Gheorghe Hagi · Lovitură liberă' }] as const
/** Where the outing begins, and where the bus leaves him. */
export const hagiStart = {
  hero: { x: 1112, z: 322.4, yaw: Math.PI },
  /** The bus stops on the boulevard. */
  landing: { x: 1004.6, z: 262, yaw: -Math.PI / 2 },
  car: { x: 980, z: 262, yaw: Math.PI },
} as const
