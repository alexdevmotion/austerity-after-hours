import { Dacia1100, Lada1200, Tourist } from './fleet.ts'
import type { Pose } from './world.ts'

export const pecoStyles = [Lada1200, Dacia1100, Tourist] as const

const northbound = -704 + 2.36
const turn = -696 - northbound
const arc = (Math.PI / 2) * turn

/** Drive west from Centura to the service road, past the 23 August works.
 * Zero aligns the car with the pump. The other three bays are 6 m apart.
 * Departures turn north on a circular arc tangent to the near traffic lane. */
export function pecoLane(metres: number): Pose {
  if (metres <= 22) return { x: -674 - metres, z: 360, yaw: Math.PI / 2 }
  const d = metres - 22
  if (d >= arc) return { x: northbound, z: 360 - turn - (d - arc), yaw: 0 }
  const theta = d / turn
  return { x: -696 - turn * Math.sin(theta), z: 360 - turn * (1 - Math.cos(theta)), yaw: Math.PI / 2 - theta }
}

export const peco = {
  start: pecoLane(-18),
  pump: pecoLane(0),
  exit: pecoLane(12),
  attendant: { x: -674, z: 357.75, yaw: Math.PI },
  parking: { x: -657, z: 348, yaw: Math.PI / 2 },
  cashier: { x: -673, z: 347, yaw: Math.PI },
  window: { x: -673, z: 349, yaw: 0 },
} as const
