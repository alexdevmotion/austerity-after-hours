import { engineFor, nextGear } from '../../audio/engines.ts'
import { inPass } from '../../carpati.ts'
import type { Actor } from '../../physics.ts'
import { mountainGrade } from '../motoring.ts'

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

  force(drive: number, braking: boolean) {
    const shift =
      this.interruption && !braking && drive > 0
        ? 0.76 * Math.sin((Math.PI * this.interruption) / this.duration)
        : 0
    return drive * (1 - shift) - (9.81 * this.grade) / Math.hypot(1, this.grade)
  }
}

/** Limit lateral acceleration on the pass. Countersteer stays available
 * in a slide, but braking hard or leaving the tarmac costs cornering grip. */
export function cornerRate(requested: number, speed: number, grip: number, brake: boolean, loose: number) {
  const gripLimit = (2.1 + grip * 1.07) * (brake ? 0.84 : 1) * (1 - 0.35 * loose)
  const lateral = Math.abs(requested * speed)
  if (lateral <= gripLimit) return requested
  return (Math.sign(requested) * gripLimit) / speed
}
