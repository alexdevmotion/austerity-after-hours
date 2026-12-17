import { atSea } from '../litoral.ts'
import { bonusSights, frontage, landmarks, sector, sectorPoint } from '../outer-capital.ts'
import type { Actor, Physics } from '../physics.ts'
import { distance, type Point, type Pose } from '../world.ts'
import { offCamera } from './visibility.ts'

// Keep the first 22 residents on the streets. The last ten can visit a
// nearby landmark without increasing the number of people being animated.
export const firstVisitor = 22

/** One promenade on either side of the entrance. The wider walks pass
 * between the benches and trees. Both keep the central aisle, steps,
 * bus boarding point and shop doors free. All dimensions are metres. */
function square(stop: Pose, end: number, phase: number) {
  const side = sector(stop.x, stop.z),
    centre = frontage(side, stop)
  const paths = [-1, 1].map((sign) => {
    const point = (x: number, d: number) => sectorPoint(side, centre + sign * x, d)
    // At Timpuri Noi the public walk ends at the construction piers.
    // At the Athenaeum the return passes between a basin and a bench.
    const works = stop === bonusSights.market
    const basin = stop === bonusSights.athenaeum
    return [
      point(6.7, 1004.5),
      point(10.2, 1006.8),
      point(10.7, 1013.15),
      point(14.55, 1013.25),
      point(16.2, 1014.7),
      point(16.3, 1028.4),
      point(14.55, 1031.4),
      point(10.72, works ? 1031.8 : 1033.2),
      point(works ? 9.5 : 10.18, works ? 1031.9 : end - 2.6),
      { ...point(7.5, end), linger: true },
      point(basin ? 6.5 : 4.5, end - 2.4),
      point(basin ? 7.16 : 5.5, works ? 1026.6 : 1033.6),
      point(3.9, 1023),
      point(5.86, 1013.5),
      point(4.24, 1007.6),
    ]
  })
  return { stop, paths, phase, centre: sectorPoint(side, centre, (1004.5 + end) / 2) }
}
const squares = [
  square(landmarks.unirea, 1044.4, 0),
  square(landmarks.concert, 1043.8, 5),
  square(landmarks.theatre, 1051, 10),
  square(bonusSights.pavilion, 1039.7, 3),
  square(bonusSights.athenaeum, 1062.4, 7),
  square(bonusSights.market, 1032, 11),
]
// Two narrow circuits run along the promenade and the hard sand.
// Visitors keep these walks free of the chess board, net and loungers.
const walks = [757, 894, 1032].map((z, phase) => ({
  stop: { x: 1056, z, yaw: -Math.PI / 2 },
  centre: { x: 1056, z },
  phase,
  paths: [1037.63, 1085].map((x) =>
    Array.from({ length: 24 }, (_, i) => ({
      x: x + (i < 12 ? -0.58 : 0.58),
      z: z + 10 * ((i < 12 ? i : 23 - i) - 5.5),
      linger: i === 6 || i === 20,
    }))
  ),
}))
export const nearbySquare = (p: Point) =>
  atSea(p)
    ? walks.find((s) => Math.abs(p.z - s.centre.z) < 69 && Math.abs(p.x - 1055) < 136)
    : squares.find((s) => distance(p, s.centre) < 139)

export type Stroll = {
  points: (Point & { linger?: boolean })[]
  next: number
  step: number
  pause: number
  face: number
}

export function startStroll(
  square: (typeof squares)[number],
  space: Physics,
  a: Actor,
  index: number,
  camera: Pose,
  initial: boolean
) {
  const points = square.paths[index % 2]
  const step = (index + square.phase) % 2 ? 1 : -1
  const n = points.length
  // Five starts on each side, staggered differently at each square. A
  // continuous approach can only move people outside the current view.
  if (!initial && a.active && !offCamera(camera, a, false)) return
  for (let i = 0; i < n; i++) {
    const j = (Math.floor(index / 2) * 3 + (index % 2) * 2 + square.phase + i) % n
    const p = points[j],
      gap = distance(camera, p)
    if (gap < (initial ? 4 : 28) || gap > 114 || (!initial && !offCamera(camera, p, false))) continue
    if (!space.fits(p, 1.66, 1.66, 0, true, 0, a)) continue
    const next = (j + step + n) % n
    const q = points[next]
    a.reset({ ...p, yaw: Math.atan2(p.x - q.x, p.z - q.z) })
    return { points, next, step, pause: 0, face: square.stop.yaw }
  }
}

export function stroll(a: Actor, walk: Stroll, dt: number, index: number) {
  walk.pause = Math.max(0, walk.pause - dt)
  const p = walk.points[walk.next]
  if (!walk.pause && distance(a, p) < 0.65) {
    // Linger by the display or the box office, facing the facade.
    if (p.linger) walk.pause = 1.6 + (index % 5) * 0.49
    walk.next = (walk.next + walk.step + walk.points.length) % walk.points.length
  }
  return walk.points[walk.next]
}
