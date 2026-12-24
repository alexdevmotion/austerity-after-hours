import type { Actor } from '../physics.ts'
import type { Simulation } from '../simulation.ts'
import { angle, clamp, distance, local, type Box, type Pose, type Scenery } from '../world.ts'

function spot(x: number, z: number, yaw: number, office: boolean | undefined, marks: number[][]) {
  const centre = { x, z, yaw }
  const line = marks.map(([u, v, seed, turn]) => ({
    ...local(centre, u, v),
    seed,
    yaw: yaw + turn,
  }))
  return { ...centre, office, line }
}

// Both kiosks occupy the pedestrian forecourt, behind the perimeter footpaths.
// The third queue has no kiosk. It keeps to the wall by a street tap, clear of
// the passers-by, who walk 9.9 to 11.3 m from the middle of the road.
export const counters = [
  spot(-280.7, 245.4, -Math.PI / 2, true, [
    [-0.71, 2.47, 33, 0.12],
    [-0.46, 3.64, 42, -0.02],
    [-0.68, 4.93, 37, 0.17],
  ]),
  spot(-222.5, -56.2, Math.PI / 2, false, [
    [-0.8, 2.44, 32, -0.11],
    [-0.52, 3.62, 36, 0.27],
    [-0.75, 4.78, 20, -0.25],
    [-0.58, 5.94, 38, 0.12],
  ]),
  spot(-212.55, -114.4, Math.PI, undefined, [
    [-0.04, 1.12, 24, 0.1],
    [-0.01, 2.36, 31, -0.21],
    [-0.09, 3.52, 41, 0.16],
    [-0.02, 4.8, 29, -0.1],
  ]),
]
export type Counter = (typeof counters)[number]

export const ramp = (t: number, a: number, b: number) => {
  const u = clamp((t - a) / (b - a), 0, 1)
  return u * u * (3 - 2 * u)
}

// The person at the front takes a step. Each successive customer follows
// a fraction of a second later, then reluctantly retreats to their mark.
function advance(a: Actor, mark: Pose, stall: Counter, t: number, dt: number, g: Simulation) {
  const step = (ramp(t, 0, 0.55) - ramp(t, 2.3, 3.4)) * 0.41
  const p = local({ ...mark, yaw: stall.yaw }, 0, -step)
  const gap = distance(a, p)
  const proximity = distance(a, g.player)
  const startled = a.panic > 0.7 && proximity < 2.3
  const face = Math.atan2(a.x - g.player.x, a.z - g.player.z)
  const angleToMark = Math.atan2(a.x - p.x, a.z - p.z)
  const complain = (ramp(t, 1.15, 1.65) - ramp(t, 3.5, 4.3)) * 0.52
  const look = proximity < 1.65 ? face : mark.yaw + complain
  const pace = gap < 0.027 || (proximity < 0.85 && Math.cos(face - angleToMark) > 0) ? 0 : Math.min(1.43, gap * 8)
  const heading = startled ? face + Math.PI : angleToMark
  a.walk(heading, startled ? 1.98 : pace, dt, gap > 0.8 ? angle(heading) : look)
}

export function queueLife(stall: Counter) {
  const visitors: Actor[] = []
  const view = { visitors, t: -20, closed: 0, free: false, range: Infinity }
  let previous = -1,
    start = -20,
    forced = false
  function trigger(g: Simulation) {
    start = g.time
    forced = true
    view.t = 0
    view.closed = 0
  }
  function update(g: Simulation) {
    const range = distance(stall, g.player)
    const dt = previous < 0 ? 0 : clamp(g.time - previous, 0, 0.1)
    previous = g.time
    const free = g.state.stage === 'free'
    if (g.time > start + 7.36) forced = false
    if (!free && range < 7.7 && g.time > start + 13.2) start = g.time
    const t = free && !forced ? -20 : g.time - start
    for (const [i, mark] of stall.line.entries()) {
      if (range > 82) {
        if (visitors[i]?.active) visitors[i].active = false
        continue
      }
      let a = visitors[i]
      if (!a) {
        a = visitors[i] = g.space.actor('walker', mark)
        a.active = false
      }
      // A loaded game may have the player or a parked car in this spot.
      if (!a.active) {
        if (!g.space.canSpawn(a, mark)) continue
        a.reset(mark)
      }
      if (dt) advance(a, mark, stall, t - i * 0.22, dt, g)
    }
    const closed = ramp(t, 0.93, 1.31) - ramp(t, 6.2, 7.35)
    view.t = t
    view.closed = closed
    view.range = range
    view.free = free
    return view
  }
  return { update, view, trigger }
}

// Each belt pulls its three stanchions down together. Each pair of stacked
// crates has its own footprint, including the fruit in the top tray.
export const queueRails = [-1.77, 0.35].map((x, i) => ({ x, id: 'queue:rail:' + i }))
export const marketCrates = [
  { x: -2.01, z: 1.95, w: 0.832, d: 0.805 },
  { x: 1.328, z: 2.01, w: 0.702, d: 0.914 },
  { x: 2.056, z: 2.01, w: 0.702, d: 0.914 },
].map((stack, i) => ({ ...stack, id: 'queue:produce:' + i }))

// Both kiosks face along the X axis, so widths and depths exchange axes.
// Thin overhead awnings remain open underneath for a person on the pavement.
export const queueSolids = counters.flatMap((p) => {
  if (p.office === undefined) return []
  const block = (
    x: number,
    z: number,
    width: number,
    depth: number,
    height: number,
    kind = 'metal',
    prop?: Scenery
  ): Box => ({
    ...local(p, x, z),
    w: depth,
    d: width,
    height,
    kind,
    prop,
  })
  return p.office
    ? [
        block(0, 0, 4.46, 2.16, 3.28),
        block(-0.67, 1.174, 2.51, 0.57, 1.29, 'wood', { id: 'queue:counter', kind: 'bench' }),
        block(1.38, 1.73, 0.66, 0.54, 1.53, 'metal', { id: 'queue:ticket', kind: 'cabinet' }),
        ...queueRails.map(({ x, id }) => block(x, 3.15, 0.1, 3, 0.94, 'metal', { id, kind: 'rail' })),
        block(2.64, 0.47, 0.75, 0.9, 0.74, 'wood', { id: 'queue:files', kind: 'crate' }),
      ]
    : [
        block(0, 0, 5.4, 2.2, 3.47, 'wood'),
        block(0, 1.22, 4.857, 0.68, 1.71, 'wood', { id: 'queue:produce:counter', kind: 'bench' }),
        ...marketCrates.map(({ x, z, w, d, id }) => block(x, z, w, d, 0.84, 'wood', { id, kind: 'crate' })),
      ]
})

export const standpipe: Box = { x: counters[2].x, z: counters[2].z, w: 0.36, d: 0.36, height: 1.42, kind: 'metal' }
