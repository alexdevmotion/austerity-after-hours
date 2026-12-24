import type { Actor, Physics } from '../physics.ts'
import { gather } from '../dynamics/pull.ts'
import { inCapital } from '../outer-capital.ts'
import { outerTrack } from '../outer.ts'
import { avenueIntercept } from './capital-patrol.ts'
import { angle, clamp, distance, forward, local, type Point, type Pose } from '../world.ts'
import { grid } from './roads.ts'

/** Side is the lane left open, from the driver's reported direction of travel. */
export type Intercept = Pose & { side: -1 | 1; started: number }

/** One pair of reserves per pursuit. They enter from a clear cross street
 * outside draw distance, drive to their marks, then join the ground chase.
 * The formation commits to the reported street even when visual contact breaks. */
export class FlyingSquad {
  intercept: Intercept | null = null
  deployed = false
  slipped = false
  private alert = 0
  private expires = 0
  private through: Actor | null = null
  private integrity = 0
  private marks: Point[] = []
  constructor(readonly cars: Actor[]) {}

  reset() {
    this.intercept = null
    this.deployed = false
    this.slipped = false
    this.through = null
    this.alert = 0
  }

  update(space: Physics, sighting: Actor | null, stars: number, dt: number, time: number) {
    this.slipped = false
    this.alert = stars >= 4 ? this.alert + dt : 0
    const gate = this.intercept
    if (gate) {
      if (
        stars < 3 ||
        time >= this.expires ||
        this.cars.some((a) => !a.active || !a.hp || a.stunned || a.reserved)
      ) {
        this.intercept = null
        return false
      }
      if (!sighting) return false
      const { x, z } = forward(gate.yaw, 1)
      const dx = gate.x - sighting.x,
        dz = gate.z - sighting.z
      const progress = -dx * x - dz * z
      const side = (dx * z - dz * x) * gate.side
      const travel = sighting.velocity.x * x + sighting.velocity.y * z
      const turned = Math.abs(side) > 11 || travel < -5
      // The rear bumper must clear the far cruiser in the posted lane.
      // Ignore cosmetic scuffs from a chasing vehicle touching the tail.
      const length = 3.25 + 0.5 * sighting.d
      const clean = sighting.motor && travel > 6 && side > 2.3 + sighting.w * 0.5 && side < 7.6
      if (progress >= length) {
        this.slipped = clean && this.through === sighting && this.integrity - sighting.hp < 0.5
        this.intercept = null
      } else if (turned || !sighting.motor || (distance(sighting, gate) < 10 && sighting.speed < 6)) {
        this.intercept = null
      } else if (progress >= -length - 4 && progress <= 0 && clean && !this.through) {
        this.through = sighting
        this.integrity = sighting.hp
      }
      return false
    }
    if (this.deployed || !sighting?.motor || this.alert < 2.85 || this.cars.length !== 2) return false
    if (this.cars.some((a) => a.active)) return false
    const v = sighting.velocity
    const horizontal = Math.abs(v.x) > Math.abs(v.y)
    const along = horizontal ? sighting.x : sighting.z,
      across = horizontal ? sighting.z : sighting.x
    const speed = horizontal ? v.x : v.y,
      sign = Math.sign(speed)
    const yaw = horizontal ? (-sign * Math.PI) / 2 : sign > 0 ? Math.PI : 0
    const lead = Math.max(168, Math.abs(speed) * 3.65)
    const capital = inCapital(sighting)
    const street = capital && avenueIntercept(sighting, horizontal, sign, lead)
    if (capital && !street) return false
    const lane = street ? street.lane : grid(across)
    // Wait for a committed line. Keep the tram corridor and dead ends clear.
    if (
      Math.abs(speed) < 13 ||
      Math.abs(horizontal ? v.y : v.x) > Math.abs(speed) * 0.19 ||
      Math.abs(angle(sighting.yaw - yaw)) > 0.29 ||
      Math.abs(across - lane) > 7.6
    )
      return false
    const junction = street ? street.junction : sign * Math.ceil((sign * along + lead) / 100) * 100
    if (!street && (Math.abs(junction) >= 400 || (horizontal ? lane : junction) === 100)) return false
    const x = horizontal ? junction : lane,
      z = horizontal ? lane : junction
    const right = sign * (horizontal ? 1 : -1)
    const openings = (across - lane) * right > 0 ? ([-1, 1] as const) : ([1, -1] as const)
    for (const side of openings) {
      const p = { x, z, yaw, side, started: time }
      if (!space.fits(local(p, side * 4.9, 0), 3.6, 18, yaw, false, 0)) continue
      const starts = this.cars.map((_, i) => ({
        ...local(p, -side * (27 + 6 * i), i ? -2.35 : 2.35),
        yaw: yaw - (side * Math.PI) / 2,
      }))
      const marks = [local(p, side * 0.12, 2.35), local(p, -side * 4.42, -2.35)]
      const clear = this.cars.every((a, i) => {
        const from = starts[i],
          travel = distance(from, marks[i])
        return (
          (street ? outerTrack(from.x, from.z) < 3.2 : Math.max(Math.abs(from.x), Math.abs(from.z)) <= 406) &&
          space.fits(local(from, 0, -travel / 2), a.w + 0.5, travel + a.d + 0.4, from.yaw, false, 0)
        )
      })
      if (!clear) continue
      this.cars.forEach((a, i) => a.reset(starts[i]))
      this.marks = marks
      this.through = null
      this.intercept = p
      this.deployed = true
      this.expires = time + clamp(Math.abs((junction - along) / speed) + 3.5, 7.5, 16)
      return true
    }
    return false
  }

  cover(a: Actor, dt: number) {
    if (!this.intercept) return false
    const i = this.cars.indexOf(a)
    if (i < 0) return false
    const mark = this.marks[i]
    const gap = distance(a, mark)
    const turn = angle(Math.atan2(a.x - mark.x, a.z - mark.z) - a.yaw)
    const speed = gap < 0.15 ? 0 : Math.min(15, gap * 3.5, Math.sqrt(23 * gap)) * Math.max(0, Math.cos(turn))
    a.body.setAngularVelocity(gap < 0.5 ? 0 : clamp(-turn * 2.5, -1.6, 1.6) * clamp(a.speed / 3, 0, 1))
    const v = forward(a.yaw, gather(a, speed, dt, 2, 3.5))
    a.seek(v.x, v.z, 14, dt)
    return true
  }
}
