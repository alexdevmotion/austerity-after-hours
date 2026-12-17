import * as T from 'three'
import { clamp, smooth, tau } from './fabrication.ts'
import type { Axles, makeEnamel } from './enamel.ts'
import { windscreen } from './blades.ts'
import { sweep } from './rain.ts'

// Visual response of the sprung body. The powertrain and collision hull stay
// in the simulation. Pitch/roll limits are in radians, pivot height in metres.
const suspension = {
  saloon: { hz: 1.57, damping: 0.63, pitch: 0.025, roll: 0.053, pivot: 0.41, lock: 0.51 },
  sport: { hz: 2.12, damping: 0.78, pitch: 0.016, roll: 0.032, pivot: 0.33, lock: 0.49 },
  utility: { hz: 1.34, damping: 0.6, pitch: 0.029, roll: 0.063, pivot: 0.59, lock: 0.52 },
  freight: { hz: 1.23, damping: 0.71, pitch: 0.018, roll: 0.038, pivot: 0.72, lock: 0.46 },
}
type Spring = { value: number; rate: number }
const road = (d: number) =>
  0.0051 * Math.sin(d * 0.478) + 0.0038 * Math.sin(d * 1.53) + 0.0027 * Math.sin(d * 2.99)

/** Follow the actual chassis turn rate. The outside wheels travel farther
 * in a bend. Traffic keeps its single batched set of tyres while articulated
 * vehicles also have independent knuckles and suspension damage. */
export class Ride {
  private style: (typeof suspension)[keyof typeof suspension]
  private roll: Spring = { value: 0, rate: 0 }
  private pitch: Spring = { value: 0, rate: 0 }
  private heave: Spring = { value: 0, rate: 0 }
  private wheelbase: number
  private previous = -Infinity
  private velocity = 0
  private stroke = 0
  private yaw = 0
  private travel = 0
  private arc = 0
  private step = 0
  private turn = 0
  private reset = false
  private cosine = 0
  private sine = 0
  private angular = 0
  private drag = 0
  steer = 0

  constructor(
    private body: T.Group,
    private finish: ReturnType<typeof makeEnamel>,
    private hub: Axles,
    kind: keyof typeof suspension,
    private batched: boolean,
    style: number
  ) {
    this.wheelbase = (hub.rear + (hub.rear2 ?? hub.rear)) * 0.5 - hub.front
    this.style = suspension[kind]
    const frame = windscreen(style)
    if (frame) {
      this.stroke = frame.axis.w
      finish.shafts.copy(frame.pivots)
      finish.curve.copy(frame.bow)
      finish.rotation.set(frame.axis.x, frame.axis.y, 1, 0)
    }
    this.angular = this.style.hz * tau
    this.drag = this.style.damping * this.angular
  }

  update(time: number, speed: number, steer: number, brake: boolean, running: boolean, metres?: number) {
    const { body, style } = this
    const blade = running ? sweep(time) * this.stroke : 0
    this.finish.rotation.z = Math.cos(blade)
    this.finish.rotation.w = Math.sin(blade)
    const elapsed = time - this.previous
    // At PECO, skipping a place in line can move the car several metres in
    // one frame. Settle the springs instead of interpreting that as a bump.
    this.reset =
      elapsed < 0 ||
      elapsed > 0.25 ||
      (metres !== undefined && Math.abs(metres - this.travel - speed * elapsed) > 0.05)
    const dt = this.reset ? Math.min(0.1, Math.max(time, 0)) : elapsed
    const heading = body.parent!.rotation.y
    if (this.reset) {
      this.yaw = heading
      this.velocity = speed
      this.steer = 0
      this.travel = this.finish.axle.x = 0
      this.roll.rate = this.roll.value = 0
      this.pitch.rate = this.pitch.value = 0
      this.heave.rate = this.heave.value = 0
    }
    const change = heading - this.yaw
    const yaw = Math.atan2(Math.sin(change), Math.cos(change))
    const turnRate = dt > 0 ? T.MathUtils.clamp(-yaw / dt, -3.2, 3.2) : 0
    const diff = speed - this.velocity
    const accel = dt > 0 ? T.MathUtils.clamp(diff / dt, -16, 16) : 0
    this.velocity = speed
    this.previous = time
    this.yaw = heading
    this.steer += (T.MathUtils.clamp(steer, -1, 1) - this.steer) * (1 - Math.exp(-dt * 31))

    const v = Math.abs(speed)
    this.step = dt * speed
    if (metres === undefined) {
      this.travel += this.step
      this.finish.axle.x -= this.step / this.hub.y
    } else {
      this.travel = metres
      this.finish.axle.x = -metres / this.hub.y
    }
    const limit = Math.abs(this.step) * 0.67
    this.arc = T.MathUtils.clamp(yaw * this.hub.x, -limit, limit)
    const lock = style.lock * (1 - 0.73 * smooth((v - 5) / 30))
    this.turn = -lock * this.steer
    this.finish.axle.y = this.turn

    // A front bump reaches the rear axle a wheelbase later, even in reverse.
    const rough = smooth(v / 8)
    const front = road(this.travel) * rough
    const rear = road(this.travel - this.wheelbase) * rough
    const lateral = 0.78 * Math.tanh((speed * turnRate) / 10.4) + 0.22 * this.steer * clamp(v / 10)
    const braking = brake ? -Math.sign(speed) * smooth(v / 2.6) : 0
    const load = brake ? braking * 0.73 + accel * 0.017 : Math.tanh(accel / 11)
    const shock = T.MathUtils.clamp(Math.abs(diff) - dt * 19, 0, 9)
    this.pitch.rate += Math.sign(diff) * shock * 0.023
    this.heave.rate -= shock * 0.011
    // Exact damped spring step with common coefficients across all axes.
    const w = Math.sqrt(this.angular ** 2 - this.drag ** 2)
    const decay = Math.exp(-dt * this.drag)
    this.cosine = Math.cos(dt * w) * decay
    this.sine = (Math.sin(dt * w) * decay) / w
    const roll = this.follow(this.roll, lateral * style.roll)
    const pitch = this.follow(this.pitch, load * style.pitch + (front - rear) / this.wheelbase)
    const lift = this.follow(this.heave, (front + rear) * 0.5)
    body.rotation.z = roll
    body.rotation.x = pitch
    const idle = running ? 0.00087 * Math.sin(time * 48.7) * (1 - rough) : 0
    body.position.set(
      style.pivot * Math.sin(roll),
      lift + idle + style.pivot * (1 - Math.cos(pitch) * Math.cos(roll)),
      -style.pivot * Math.sin(pitch) * Math.cos(roll)
    )
    if (this.batched) {
      // Cancel the body's roll and pitch for wheels inside the steel draw.
      body.updateMatrix()
      this.finish.unsprung.copy(body.matrix).invert()
    }
  }

  private follow(axis: Spring, target: number) {
    const difference = axis.value - target
    axis.value = target + difference * this.cosine + (axis.rate + this.drag * difference) * this.sine
    axis.rate = axis.rate * this.cosine - (this.drag * axis.rate + this.angular ** 2 * difference) * this.sine
    return axis.value
  }

  wheel(mesh: T.Mesh) {
    const { position, rotation } = mesh
    const side = Math.sign(position.x)
    const along = this.step + side * this.arc
    const travel =
      position.z < 0 && this.arc
        ? Math.sign(along) * Math.hypot(along, (this.arc * this.wheelbase) / this.hub.x)
        : along
    rotation.x = (this.reset ? 0 : rotation.x) - travel / this.hub.y
    // Ackermann steering gives the inside tyre a tighter lock than the outside.
    const t = Math.tan(this.turn)
    rotation.y = position.z < 0 ? Math.atan2(this.wheelbase * t, this.wheelbase + side * this.hub.x * t) : 0
  }
}
