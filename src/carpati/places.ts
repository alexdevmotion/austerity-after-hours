import { terraces } from './terrain.ts'
import type { Pose } from '../world.ts'

export type TerraceName = keyof typeof terraces
export type MountainStop = 'control' | 'hydro' | 'chalet' | 'rescue' | 'workshop' | 'cableLow' | 'cableHigh'

/** Positive depth runs from the road towards the back of the forecourt.
 * Keep the desks, collision gaps and the actors in one local frame. */
export function inside(p: Pose, x: number, depth: number, turn = 0): Pose {
  const c = Math.cos(p.yaw)
  const s = Math.sin(p.yaw)
  return { x: p.x + c * x - s * depth, z: p.z - s * x - c * depth, yaw: p.yaw + turn }
}

const lower = inside(terraces.falls, 30, 53)
const upper = inside(terraces.summit, 30, 53)
const direction = Math.atan2(lower.x - upper.x, lower.z - upper.z)

/** Each origin faces the front counter from the visitor's side. The
 * telecabins additionally share a single station-to-station axis. */
export const entrances = {
  control: inside(terraces.gate, 0, 16.3),
  hydro: inside(terraces.dam, 0, 21),
  chalet: inside(terraces.summit, -6, 24),
  rescue: inside(terraces.falls, -7, 21),
  workshop: inside(terraces.village, 0, 33),
  cableLow: { ...lower, yaw: direction },
  cableHigh: { ...upper, yaw: direction - Math.PI },
} satisfies Record<MountainStop, Pose>

export const mountainStops: Record<MountainStop, Pose> = {
  control: inside(entrances.control, 0, -1),
  hydro: inside(entrances.hydro, 0, 5.85),
  chalet: inside(entrances.chalet, 0, 6.05),
  rescue: inside(entrances.rescue, 0, 4.65),
  workshop: inside(entrances.workshop, 0, 4.25),
  cableLow: inside(entrances.cableLow, 0, -10.25),
  cableHigh: inside(entrances.cableHigh, 0, -10.25),
}

const clerk = (id: MountainStop) => inside(mountainStops[id], 0, 1.95, Math.PI)
export const mountainClerks: Record<MountainStop, Pose> = {
  control: clerk('control'),
  hydro: clerk('hydro'),
  chalet: clerk('chalet'),
  rescue: clerk('rescue'),
  workshop: clerk('workshop'),
  cableLow: clerk('cableLow'),
  cableHigh: clerk('cableHigh'),
}

export const mountainStart = {
  hero: inside(mountainStops.control, -1.727, -1.708, -0.191),
  car: inside(terraces.gate, 5, 7.2, Math.PI),
}

export const shelters = {
  workshopBay: inside(terraces.gate, 17.1, 28.2, -0.164),
  rest: inside(terraces.gate, -20.71, 34.328, 0.197),
  hotel: inside(terraces.falls, -36.933, 30.581, 0.115),
  barn: inside(terraces.village, 23.61, 64.427, -0.094),
}

export const villageFronts = {
  bread: inside(terraces.village, -41.061, 28.294, -0.026),
  post: inside(terraces.village, 56.318, 28.971, -0.012),
  church: inside(terraces.village, -48.11, 69.705, 0.164),
}
export const villageBelfry = inside(villageFronts.church, 0, 2.531)

function hatch(front: Pose, offset: number) {
  const customer = inside(front, offset, -1.118)
  return { customer, clerk: inside(customer, 0, 1.95, Math.PI) }
}
export const villageWindows = {
  bread: hatch(villageFronts.bread, 2.6686),
  post: hatch(villageFronts.post, -2.5332),
}

// Use the same oriented footprints as the renderer, including covered
// porches and the ticket canopies below the two platforms.
function covered(p: Pose, width: number, front: number, back: number, offset = 0) {
  return { x: p.x, z: p.z, c: Math.cos(p.yaw), s: Math.sin(p.yaw), radius: width * 0.5, front, back, offset }
}
const roofs = [
  covered(entrances.control, 9.82, -2.613, 5.951),
  covered(entrances.hydro, 18.79, -2.297, 10.878),
  covered(entrances.chalet, 36.681, -0.624, 16.91, 2.158),
  covered(entrances.chalet, 11.685, -2.879, 0.174),
  covered(entrances.rescue, 15.48, -2.587, 10.165),
  covered(entrances.workshop, 15.22, -1.301, 9.691),
  covered(shelters.workshopBay, 17.788, -2.633, 9.691),
  covered(shelters.rest, 12.737, -2.653, 10.943),
  covered(shelters.hotel, 26.555, -2.766, 23.665),
  covered(shelters.barn, 16.765, -1.686, 14.062),
  ...Object.values(villageWindows).map(({ customer }) => covered(customer, 3.514, -0.521, 3.193)),
  ...[entrances.cableLow, entrances.cableHigh].flatMap((p) => [
    covered(p, 19.875, -7.067, 5.573),
    covered(p, 7.433, -11.16, -5.93),
  ]),
]

export function mountainInterior(x: number, z: number) {
  if (x > -607 || z > -607) return false
  for (const roof of roofs) {
    const dx = x - roof.x,
      dz = z - roof.z
    if (Math.abs(dx * roof.c - dz * roof.s - roof.offset) > roof.radius) continue
    const d = -roof.s * dx - roof.c * dz
    if (d >= roof.front && d <= roof.back) return true
  }
  return false
}
