import { elevation } from '../carpati/terrain.ts'
import { views } from './viewpoints.ts'
import { Vector3, type PerspectiveCamera } from 'three'
import { landmarks } from '../outer-capital.ts'
import { distance } from '../world.ts'
import { sights, type Sight } from '../life/places.ts'
import type { Simulation } from '../simulation.ts'

// These are the visible façades. A map pin is the nearest safe pavement,
// which can be more than a hundred metres closer than the building itself.
const landmarksInFrame: Record<Sight, [x: number, y: number, z: number, span: number]> = {
  press: [0, 38, -1105, 79],
  arch: [0, 21, -903, 24],
  committee: [-1091, 16, 0, 35],
  concert: [-1053, 15, -292, 34],
  hotel: [1094, 39, -104, 74],
  theatre: [1059, 16, 82, 35],
  unirea: [0, 15, 1048, 37],
  village: [301.5, 4.1, 1030, 10],
}
export const subjects = sights.map((id, i) => {
  const [x, y, z, span] = landmarksInFrame[id]
  const depth = id === 'village' ? 2.8 : id === 'arch' ? 9 : 12
  const range = id === 'village' ? 58 : id === 'arch' ? 109 : 211
  return { id, i, name: landmarks[id].name, pin: landmarks[id], point: new Vector3(x, y, z), span, depth, range }
})
export const travelSubjects = views.map(({ centre, height, ...view }, i) => ({
  ...view,
  i: 12 + i,
  point: new Vector3(centre.x, height, centre.z),
}))
const allSubjects = [...subjects, ...travelSubjects]
export type Subject = (typeof allSubjects)[number]
export const subjectAt = (slot: number) => allSubjects.find((subject) => subject.i === slot)
export function nearby(g: Simulation) {
  if (g.state.upstairs) return
  const stop = allSubjects.find((s) => distance(s.pin, g.player) < (s.i >= 12 ? 8 : 20))
  if (stop) return stop
  let best: Subject | undefined,
    score = Infinity
  for (const entry of allSubjects) {
    const d = distance(entry.point, g.player)
    if (d > entry.range || d > score) continue
    best = entry
    score = d
  }
  return best
}
export function shotPose(u: { x: number; y: number; z: number }, subject: Subject) {
  const p = subject.point
  return { yaw: Math.atan2(u.x - p.x, u.z - p.z), pitch: Math.atan2(u.y - p.y, distance(u, p)) }
}

const frame = new Vector3()
/** A street address alone doesn't earn a print. Check the composition
 * from the current camera and reject an intervening solid before the façade. */
export function framed(g: Simulation, view: PerspectiveCamera, subject: Subject): boolean {
  const { point: p, span } = subject
  frame.copy(p).project(view)
  if (frame.z < 0 || frame.z >= 1 || Math.abs(frame.x) > 0.694 || Math.abs(frame.y) > 0.752) return false
  const gap = view.position.distanceTo(p)
  const scale = (span * view.projectionMatrix.elements[5]) / (gap * 2)
  if (scale < 0.117 || scale > 2.65) return false
  // Fixtures use heights above local ground. Walk a short ray along a
  // mountainside to account for the rise, including ridges with no collider.
  const a = view.position
  const count = subject.i >= 16 ? Math.ceil(gap / 3.5) : 1
  let start = { x: a.x, y: a.y - elevation(a.x, a.z), z: a.z }
  if (start.y < 0) return false
  for (let n = 1; n <= count; n++) {
    const t = n / count
    const x = a.x + (p.x - a.x) * t,
      z = a.z + (p.z - a.z) * t
    const end = { x, y: a.y + (p.y - a.y) * t - elevation(x, z), z }
    if (end.y < 0 && gap * (1 - t) > subject.depth) return false
    const hit = g.space.trace(start, end, 0, (b) => b === g.hero || b === g.car || b.person || b.prop)
    if (hit.actor) return gap * (1 - (n - 1 + hit.t) / count) < subject.depth
    start = end
  }
  return true
}

export function inView(g: Simulation, view: PerspectiveCamera, preferred?: Subject) {
  if (g.state.upstairs) return
  if (preferred && framed(g, view, preferred)) return preferred
  return allSubjects.find(
    (entry) => entry !== preferred && distance(entry.point, g.player) <= entry.range && framed(g, view, entry)
  )
}
