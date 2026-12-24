import type { Point, Pose } from '../../world.ts'

/** The pitch lies north to south inside the block at Universitate, 105 by
 * 68 m, with the free kicks taken at the goal on its south side. */
export const pitch = { x: 1112, z: 280.5, w: 68, d: 105 } as const
/** Piece coordinates are metres from the middle of the south goal line.
 * +Z runs behind the net, so a kicker looks along +Z and has −X to his right. */
export const goal = { x: pitch.x, z: pitch.z + pitch.d / 2 } as const
export const northGoal = { x: pitch.x, z: pitch.z - pitch.d / 2 } as const

export const hagiStations = {
  hagi: { x: 1113.4, z: 306.4, yaw: 0 },
} as const satisfies Record<string, Pose>
export const hagiStops = [{ id: 'hagi', radius: 5.2, verb: 'Gheorghe Hagi · Lovitură liberă' }] as const
/** Where the outing begins, and where the bus leaves him. */
export const hagiStart = {
  hero: { x: 1110.9, z: 302.8, yaw: Math.PI },
  /** The bus stops on the boulevard, by the gate in the north-west corner. */
  landing: { x: 1004.6, z: 262, yaw: -Math.PI / 2 },
  car: { x: 980, z: 262, yaw: Math.PI },
} as const
/** The lamps strike at a quarter past five in December and stay on for as
 * long as anybody wants to play. */
export function lampsLit(hour: number) {
  if (hour < 4) return 1
  const u = Math.max(0, Math.min(1, (hour - 17.2) / 0.35))
  return u * u * (3 - 2 * u)
}
const racks = [
  { x: 1159.2, z: 329.5, power: 1250 },
  { x: 1063, z: 326.5, power: 1350 },
  { x: 1063, z: 240.5, power: 1350 },
] as const
/** Lamps that reach somebody standing at p, if he is on the ground. */
export const floodlit = (p: Point) => Math.abs(p.x - pitch.x) < 60 && Math.abs(p.z - pitch.z) < 74 && racks
