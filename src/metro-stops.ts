import type { Pose } from './world.ts'

/** In service order towards Pipera. A landing faces into the street
 * entrance. Turn the pedestrian around when leaving the underground. */
export const metroStops = [
  { key: 'unirii', name: 'Piața Unirii II', landing: { x: -45, z: 997.7, yaw: Math.PI } },
  { key: 'universitate', name: 'Universitate', landing: { x: 997.7, z: -125, yaw: -Math.PI / 2 } },
  { key: 'romana', name: 'Piața Romană', landing: { x: -997.7, z: 229, yaw: Math.PI / 2 } },
  { key: 'victoriei', name: 'Piața Victoriei', landing: { x: -250, z: -13.5, yaw: 0 } },
] as const satisfies readonly { key: string; name: string; landing: Pose }[]

export const platform = {
  halfWidth: 4,
  halfLength: 57,
  stairs: { x: 0, z: 42, yaw: Math.PI },
  spawn: { x: 0, z: 37, yaw: 0 },
  booth: { x: 0, z: 30, yaw: 0 },
  waiting: { x: 2.4, z: 2.27, yaw: -Math.PI / 2 },
} as const

export const columnStops = [-48, -40, -32, -24, -16, -8, 0, 8, 16, 24] as const
export const metroBenches = [-36, -20, -4, 12, 20] as const
export const ticketBooth = { x: 0, z: 27.64, w: 2.54, d: 2.42 }
export const stairBank = { x: 0, z: 49.81, w: 4.76, d: 13.42 }
export const waitingCommuters = [
  { x: -0.965, z: -31.87, yaw: 1.21 },
  { x: 0.93, z: -7.89, yaw: -1.33 },
  { x: -0.97, z: 7.83, yaw: 1.79 },
  { x: 1.01, z: 24.14, yaw: -1.88 },
]

/** Shared between the station scene and the pedestrian controller. The
 * island's continuous outer aisles give access to every train door. */
export const platformSolids = [
  ...columnStops.map((z) => ({ x: 0, z, w: 1.14, d: 1.26 })),
  ...metroBenches.map((z) => ({ x: 0, z, w: 2.14, d: 3.42 })),
  ...waitingCommuters.map(({ x, z }) => ({ x, z, w: 0.68, d: 0.645 })),
  ticketBooth,
  stairBank,
]

/** One description for both the street's cutouts and the masonry below.
 * Put each cut edge within a solid coping so the ground cannot leak in. */
export const well = { center: 5.5, width: 5.57, length: 8.44, clearWidth: 4.82, clearLength: 7.96 }
export const metroHoles = metroStops
  .map(({ landing: { x, z, yaw } }) => {
    const horizontal = Math.abs(Math.sin(yaw)) > 0.5
    const dx = (horizontal ? well.clearLength : well.clearWidth) * 0.5
    const dz = (horizontal ? well.clearWidth : well.clearLength) * 0.5
    const cx = (x - well.center * Math.sin(yaw)).toFixed(3)
    const cz = (z - well.center * Math.cos(yaw)).toFixed(3)
    return `if (all(lessThan(abs(p - vec2(${cx},${cz})), vec2(${dx.toFixed(3)},${dz.toFixed(3)})))) discard;`
  })
  .join('\n')
