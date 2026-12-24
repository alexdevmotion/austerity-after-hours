import { engineFor, nextGear } from '../../audio/engines.ts'
import { inPass } from '../../carpati.ts'
import { clamp } from '../../world.ts'
import { vehicleFor } from '../../fleet.ts'
import type { Actor } from '../../physics.ts'
import { mountainGrade } from '../motoring.ts'

const gravity = 9.81
// The pass is drawn at a fraction of its real length, so its steepest
// tarmac is only 8%. This is the extra pull that makes a compressed ramp
// cost the engine as much as the full climb. It arrives over that first 8%.
const haul = 3
const ramp = 0.08
/** Share of top speed where the engine reaches full power. Beyond it, thrust
 * falls with speed and the hill decides how fast the car can go. */
const peak = 0.2
/** What the driven wheels can push into scree or wet grass, in m/s². */
const bite = { road: 6.4, offroad: 9.6 }

/** How much of the climbing resistance applies, from level ground to 1. */
export const strain = (grade: number) => Math.min(1, Math.max(0, grade) / ramp)
/** Fraction of a vehicle's thrust left at this speed on a climb. */
export function climbingPower(vehicle: { top: number }, speed: number, grade: number) {
  const full = vehicle.top * peak
  return 1 + strain(grade) * (full / Math.max(full, Math.abs(speed)) - 1)
}
/** Deceleration of a car pointed up a slope, before any engine or drag. */
export const uphillPull = (grade: number) => (gravity * grade) / Math.hypot(1, grade) + haul * strain(grade)

/** Road speed drives the same shift gates as the sound and dashboard.
 * On a grade, briefly unload the transmission while changing up. */
export class HillDrive {
  grade = 0
  gear = 0
  private interruption = 0
  private style = -1
  private duration = 0
  road = false

  engage(car: Actor, parked: boolean, speed: number, dt: number) {
    this.road = inPass(car)
    if (!this.road || parked || car.hp <= 0) {
      this.gear = this.interruption = this.grade = 0
      return
    }
    this.grade = mountainGrade(car)
    const engine = engineFor(car.style)
    if (car.style !== this.style) {
      this.gear = this.interruption = 0
      this.style = car.style
    }
    this.interruption = Math.max(0, this.interruption - dt)
    if (speed < -0.15) {
      this.gear = -1
      this.interruption = 0
      return
    }
    const previous = this.gear
    this.gear = previous ? nextGear(engine, Math.max(0, previous - 1), speed) + 1 : 1
    // Crossing a bridge at speed is not an upshift from a standing start.
    if (!previous) while (this.gear <= engine.shifts.length && speed > engine.shifts[this.gear - 1]) this.gear++
    if (previous > 0 && this.gear > previous && Math.abs(this.grade) > 0.008)
      this.duration = this.interruption = engine.clutch ?? (car.d > 6 ? 0.29 : 0.185)
  }

  /** Tyres scrabbling at the limit of a loose slope. */
  spinning = false

  /** Net push along the nose. Positive speed and drive point uphill when
   * the grade is positive. Level ground returns the drive untouched. */
  force(car: Actor, drive: number, braking: boolean, speed: number, loose = 0) {
    this.spinning = false
    const shift =
      this.interruption && !braking && drive > 0
        ? 0.76 * Math.sin((Math.PI * this.interruption) / this.duration)
        : 0
    const thrust = drive * (1 - shift)
    // Backing up a hill is a climb too. Mirror it into the forward case.
    const way = this.grade < 0 && (speed < -0.15 || drive < 0) ? -1 : 1
    const grade = this.grade * way
    if (grade <= 0) return thrust - (gravity * this.grade) / Math.hypot(1, this.grade)
    const vehicle = vehicleFor(car)
    const pull = uphillPull(grade)
    let push = thrust * way
    if (push > 0 && !braking) {
      const labour = strain(grade)
      push *= climbingPower(vehicle, speed, grade)
      // Even a wrecked lorry must be able to crawl up tarmac in first gear.
      if (!loose && !shift)
        push = Math.max(push, pull * labour * clamp(4.5 - Math.abs(speed), 0, 1) + 1.6 * labour)
      const hold = (vehicle.offroad ? bite.offroad : bite.road) * loose + push * (1 - loose)
      const limit = push + (hold - push) * labour
      if (push > limit + 0.4) this.spinning = true
      push = Math.min(push, limit)
    }
    return (push - pull) * way
  }
}
