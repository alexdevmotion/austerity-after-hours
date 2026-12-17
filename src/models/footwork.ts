import { angle, clamp } from '../world.ts'

/** One cycle is the interval between consecutive plants of the same boot.
 * These lengths come from the planted portions of the authored clips. */
const walkStride = 1.61
const runStride = 2.59
const cadenceLimit = 2.28
export const footContact = (run: number) => 0.061 + 0.127 * run
export const footPhase = (gait: Pick<Footwork, 'run' | 'cycle'>) => gait.cycle - footContact(gait.run)

function ease(t: number) {
  t = clamp(t, 0, 1)
  return t * t * (3 - 2 * t)
}

/** The visual rig follows measured speed, never the movement keys. It can
 * therefore settle against a wall or bank through a forced turn too. */
export class Footwork {
  cycle: number
  move = 0
  run = 0
  bank = 0
  pitch = 0
  stance = 0
  cross = 0
  along = 0
  landing = 0
  firstFoot = 0
  starting = Infinity
  pivot = 0
  pivotFoot = 0
  /** Metres travelled in one cycle at the present blend and cadence. */
  get stride() {
    return Math.max(this.strideLength(), this.speed / cadenceLimit)
  }
  private strideLength() {
    return (walkStride + (runStride - walkStride) * this.run) * this.scale * (0.44 + 0.56 * this.move)
  }
  private yaw = 0
  private speed = 0
  private time?: number
  private readonly start: number
  private readonly scale: number
  constructor(seed = 0, scale = 1) {
    this.start = this.cycle = (seed * 0.34) % 1
    this.scale = scale
  }
  update(
    time: number,
    speed: number,
    yaw: number,
    fighting: boolean,
    weight: number,
    action?: { strafe?: number; forward?: number; landing?: number }
  ) {
    const elapsed = this.time === undefined ? 0 : time - this.time
    const dt = clamp(elapsed, 0, 0.15)
    const blend = 1 - Math.exp(-dt * 19)
    const moving = ease(speed / 0.88)
    const running = ease((speed - 1.96) / 1.77)
    const stance = fighting ? 1 - ease((speed - 3.2) / 1.4) : 0
    // A boot in contact with the ground cannot change direction instantly
    // when the body stops or starts moving in the opposite direction.
    const cross = -(action?.strafe ?? 0) / Math.max(1, speed)
    const along = (action?.forward ?? 0) / Math.max(1, speed)
    const landing = action?.landing ?? 0
    // A resumed world or new spawn must not inherit the previous turn.
    if (this.time === undefined || elapsed < 0 || elapsed > 0.33) {
      if (elapsed < 0) this.cycle = this.start
      this.move = moving
      this.run = running
      this.starting = Infinity
      this.stance = stance
      this.bank = this.pitch = this.pivot = 0
      this.cross = cross
      this.along = along
      this.landing = landing
    } else if (dt) {
      // Start on whichever leg was already behind when the actor stopped.
      // The phase can only reset while the walking clip is fully faded.
      if (this.speed < 0.14 && speed >= 0.14 && this.move < 0.001 && weight > 0.999) {
        this.firstFoot = this.cycle < 0.25 || this.cycle >= 0.75 ? 0 : 1
        this.cycle = this.firstFoot * 0.5
        this.starting = 0
      }
      this.starting = weight > 0.999 ? this.starting + dt : Infinity
      this.move += (moving - this.move) * blend
      this.run += (running - this.run) * blend
      this.stance += (stance - this.stance) * (1 - Math.exp(-dt * (fighting ? 10 : 15)))
      this.cross += (cross - this.cross) * blend
      this.along += (along - this.along) * blend
      this.landing += (landing - this.landing) * blend
      const bend = clamp(angle(yaw - this.yaw) / (dt * 9.5), -1, 1)
      const push = clamp((speed - this.speed) / (dt * 26), -1, 1)
      const sprint = ease((speed - 4.1) / 3.3)
      const brace =
        fighting || this.starting < 0.18 || (speed < 0.1 && this.move < 0.17)
          ? 0
          : ease((Math.abs(bend) - 0.36) / 0.64) * (1 - ease((speed - 1.86) / 4.47)) * weight
      if (brace > 0 && this.pivot < 0.01) this.pivotFoot = this.cycle >= 0.34 && this.cycle < 0.84 ? 0 : 1
      this.pivot += (brace - this.pivot) * (1 - Math.exp(-dt * (brace > this.pivot ? 36 : 14)))
      const spring = 1 - Math.exp(-dt * 12)
      this.bank += (-0.235 * bend * moving * weight - this.bank) * spring
      this.pitch += ((0.145 * push + 0.116 * sprint) * weight - this.pitch) * spring
      const length = this.strideLength()
      // At a sprint the extra distance comes from stride extension.
      // The outside leg still has to swing around the supporting foot,
      // even at the instant forward velocity drops to zero.
      const pivotStep = this.pivot * (1 - ease((speed - 1) / 2.5)) * 1.13
      const cadence = Math.min(cadenceLimit, ((speed + this.speed) * 0.5) / length + pivotStep)
      this.cycle = (this.cycle + cadence * dt * weight) % 1
    }
    this.time = time
    this.speed = speed
    this.yaw = yaw
  }
}
