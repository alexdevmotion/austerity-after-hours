import type { Pose } from '../../world.ts'

/** Sala de gimnastică: 48 by 36 m, entered from the west. */
export const hall = { x: 1096, z: -300, w: 48, d: 36, h: 11 } as const
export const nadiaStations = {
  nadia: { x: 1093, z: -297, yaw: -Math.PI / 2 },
} as const satisfies Record<string, Pose>
export const nadiaStops = [{ id: 'nadia', radius: 4.6, verb: 'Nadia Comăneci · Bârna' }] as const
export const nadiaStart = {
  hero: { x: 1089.6, z: -297, yaw: -Math.PI / 2 },
  /** The bus stops on the boulevard. */
  landing: { x: 1004.6, z: -262, yaw: -Math.PI / 2 },
  car: { x: 980, z: -262, yaw: Math.PI },
} as const
