import { clamp, distance, type Point } from '../world.ts'
import { metroStops } from '../metro-stops.ts'
import {
  trainCars,
  trainDoorWidth,
  trainHalfBody,
  trainHalfWidth,
  type TrainCar,
  type TrainObstacle,
  type TrainSeat,
} from '../city/metro/train-layout.ts'
import type { MetroTrainSound } from '../audio.ts'

export type Direction = 1 | -1
export const track = 5.64
export const span = 360
export const cycle = 36
export const sideName = (dir: Direction) => (dir > 0 ? 'Pipera' : 'Depoul I.M.G.B.')
export const end = (i: number, dir: Direction) => !metroStops[i + dir]
export const relative = (position: number) => position - span * Math.floor((position + span / 2) / span)
const smooth = (t: number) => t * t * (3 - 2 * t)

/** Each train is one station apart from the next. At speed the origin
 * follows the coach, keeping the passenger independent of scene motion. */
export class Service implements MetroTrainSound {
  phase: number
  constructor(
    readonly direction: Direction,
    first: boolean
  ) {
    this.phase = first ? cycle - 3.1 : cycle - 11.1
  }
  get doors() {
    return smooth(clamp(Math.min(this.phase - 1, 17 - this.phase), 0, 1))
  }
  get untilClose() {
    return this.phase > 16 ? undefined : 16 - this.phase
  }
  get canBoard() {
    return this.doors > 0.96 && this.phase < 15.15
  }
  get rolling() {
    return this.phase > 18
  }
  get progress() {
    return Math.max(0, (this.phase - 18) / 18)
  }
  get speed() {
    const t = this.progress
    return (span * 6 * t * (1 - t)) / 18
  }
  get metres() {
    return this.direction * span * smooth(this.progress)
  }
  get offset() {
    return relative(this.metres)
  }
  get wait() {
    return this.phase < 2 ? 2 - this.phase : this.canBoard ? 0 : cycle + 2 - this.phase
  }
  advance(dt: number) {
    this.phase += dt
    if (this.phase < cycle) return false
    this.phase -= cycle
    return true
  }
  at(point: Point) {
    const z = point.z * this.direction
    let gap = Infinity,
      door = 0,
      car = trainCars[0]
    for (const c of trainCars)
      for (const d of c.doors)
        if (Math.abs(d - z) < gap) {
          gap = Math.abs(d - z)
          door = d * this.direction
          car = c
        }
    return { gap, door, car }
  }
}

export const platformEdge = track - trainHalfBody
const bodyRadius = 0.23
export const doorPassage = trainDoorWidth / 2 - bodyRadius - 0.014

export function nearestSeat(c: TrainCar, dir: Direction, point: Point, yaw: number) {
  let nearest: TrainSeat | undefined,
    score = 1.94
  for (const s of c.seats) {
    if (!s.available) continue
    const dx = (track + s.x) * dir - point.x,
      dz = s.z * dir - point.z
    const gap = Math.hypot(dx, dz)
    if (gap > 1.68) continue
    const match = gap + 0.53 * (1 + (Math.sin(yaw) * dx + Math.cos(yaw) * dz) / gap)
    if (match < score) {
      score = match
      nearest = s
    }
  }
  return nearest
}

type Limits = { w: number; min: number; max: number; obstacles: readonly TrainObstacle[] }
const clear = (p: Point, w: number, boxes: readonly TrainObstacle[]) => {
  if (Math.abs(p.x) > w - bodyRadius + 1e-6) return false
  return !boxes.some(
    (box) => Math.abs(p.x - box.x) < box.w / 2 + bodyRadius && Math.abs(p.z - box.z) < box.d / 2 + bodyRadius
  )
}
/** Ankle-level geometry is shared with the seats, passengers and columns
 * drawn by the game. Sliding on one axis keeps narrow aisles walkable. */
export function slide(p: Point, dx: number, dz: number, { w, min, max, obstacles }: Limits) {
  const px = p.x,
    pz = p.z
  const side = w - bodyRadius
  p.x = clamp(px + dx, -side, side)
  if (!clear(p, w, obstacles)) p.x = px
  p.z = clamp(pz + dz, min + bodyRadius, max - bodyRadius)
  if (!clear(p, w, obstacles)) p.z = pz
  return distance(p, { x: px, z: pz })
}
export function coachSlide(p: Point, dir: Direction, car: TrainCar, dx: number, dz: number) {
  const local = { x: p.x * dir - track, z: p.z * dir }
  const moved = slide(local, dir * dx, dir * dz, {
    w: trainHalfWidth,
    min: car.minZ,
    max: car.maxZ,
    obstacles: car.obstacles,
  })
  p.x = dir * (local.x + track)
  p.z = dir * local.z
  return moved
}
