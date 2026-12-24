import { clamp } from '../../world.ts'
import { advance, Ball, half, height, type Capsule, type Vec } from './ball.ts'

/** What a man in goal can do. Times in seconds, speeds in metres a second. */
export interface Nerve {
  /** From the strike to the first push. */
  react: number
  /** Top speed of his gloves in a dive. */
  dive: number
  /** Share of the bend he reads as the ball leaves the boot. */
  eye: number
}
export type KeeperMode = 'set' | 'watch' | 'block' | 'dive' | 'fall' | 'down' | 'up' | 'hold' | 'run' | 'leap'
/** From boot soles to gloves at full stretch, and how far that takes him. */
export const stretch = 2.2
export const span = 3.45
const push = 21
const dt = 1 / 60
const probe = new Ball()

/** Gloves, feet and the line between them are the simulation. The drawn man
 * is hung on those points, so what you see is what the ball hits. */
export class Keeper {
  mode: KeeperMode = 'set'
  /** Seconds in this mode. */
  time = 0
  x = 0
  z = -0.55
  readonly hand: Vec = { x: 0, y: 0.95, z: -0.9 }
  readonly foot: Vec = { x: 0, y: 0, z: -0.55 }
  readonly target: Vec = { x: 0, y: 1, z: -0.9 }
  /** −1 or +1 in X while he dives. */
  lean = 0
  /** Pace of a sideways shuffle, for his feet. */
  shuffle = 0
  /** He saw it late and stayed where he was. */
  rooted = false
  /** On his knees in his own goal, looking at the net. */
  sunk = false
  nerve: Nerve = { react: 0.24, dive: 5.2, eye: 0.3 }
  readonly bodies: Capsule[] = [
    { ax: 0, ay: 0, az: 0, bx: 0, by: 0, bz: 0, r: 0.2, bounce: 0.3, kind: 'trunk', vx: 0, vy: 0, vz: 0 },
    { ax: 0, ay: 0, az: 0, bx: 0, by: 0, bz: 0, r: 0.165, bounce: 0.22, kind: 'hands', vx: 0, vy: 0, vz: 0 },
  ]
  private drive = 0
  private since = 0
  private arrives = 0
  private from = 0
  private vx = 0
  private vy = 0
  /** Unsighted by the wall for this long. */
  blind = 0
  set(x: number, z = -0.55) {
    this.x = this.from = x
    this.z = z
    this.mode = 'set'
    this.time = this.since = this.drive = this.vx = this.vy = this.shuffle = this.lean = this.blind = 0
    this.rooted = this.sunk = false
    this.stand()
    this.dress()
  }
  private stand() {
    this.foot.x = this.x
    this.foot.y = 0
    this.foot.z = this.z
    this.hand.x = this.x
    this.hand.y = 0.98
    this.hand.z = this.z - 0.36
  }
  private enter(mode: KeeperMode) {
    this.mode = mode
    this.time = 0
  }
  /** Drift along the line towards where he expects it, before the kick. */
  shade(to: number, step = dt) {
    if (this.mode !== 'set') return
    const d = clamp(to - this.x, -0.85 * step, 0.85 * step)
    this.shuffle = d / step
    this.x += d
    this.from = this.x
    this.stand()
    this.dress()
  }
  /** The ball has been struck. */
  watch(blind = 0) {
    this.blind = blind
    this.since = this.arrives = 0
    this.shuffle = 0
    this.enter('watch')
  }
  /** Where he thinks it will cross the plane of his gloves. He sees the
   * line at once and learns the bend as the ball travels. */
  private read(ball: Ball, dice: number) {
    const seen = clamp(this.nerve.eye + (this.since - this.nerve.react) * 0.95, 0, 1)
    probe.copy(ball)
    probe.frame = false
    probe.seam = 0
    probe.wx *= seen
    probe.wy *= seen
    probe.wz *= seen
    const plane = this.z - 0.36
    let t = 0
    for (; t < 2.6 && probe.z < plane; t += dt) {
      if (probe.rolling && probe.speed < 1) break
      advance(probe, dt)
    }
    this.arrives = this.since + t
    const blur = (1 - seen) * 0.24
    const side = half + (this.z < -2 ? 4 : 0.25)
    this.target.x = clamp(probe.x + (dice - 0.5) * blur, -side, side)
    this.target.y = clamp(probe.y, 0.12, height + 0.12)
    this.target.z = plane
  }
  private commit(ball: Ball, dice: number) {
    this.read(ball, dice)
    const d = this.target.x - this.x
    const left = this.arrives - this.since
    const need = Math.hypot(d, this.target.y - 0.98)
    const can = this.dive(left)
    this.lean = d < 0 ? -1 : 1
    // Far out of reach he may as well not get his kit dirty.
    this.rooted = need > can * 1.75 + 0.3 && dice > 0.42
    if (this.rooted) return this.enter('block')
    this.enter(Math.abs(d) < 0.62 ? 'block' : 'dive')
  }
  /** Metres his gloves cover in t seconds from a standing start. */
  dive(t: number) {
    const top = this.nerve.dive
    const ramp = top / push
    return t < ramp ? 0.5 * push * t * t : top * (t - 0.5 * ramp)
  }
  tick(ball: Ball, dice: number, step = dt) {
    this.time += step
    this.since += step
    const { hand: h, foot: f, target: goal } = this
    const hx = h.x,
      hy = h.y,
      hz = h.z
    switch (this.mode) {
      case 'watch':
        h.y += (0.86 - h.y) * 0.12
        if (this.since < this.nerve.react + this.blind) break
        if (Math.round(this.time / step) % 5 === 0 || this.arrives <= 0) this.read(ball, dice)
        if (this.arrives - this.since > 1.02) {
          // A slow one leaves time to get there on his feet.
          const s = clamp(goal.x - this.x, -3.1 * step, 3.1 * step)
          this.shuffle = s / step
          this.x += s
          f.x = h.x = this.from = this.x
        } else this.commit(ball, dice)
        break
      case 'block':
      case 'dive': {
        if (this.rooted) {
          h.y += (0.7 - h.y) * 0.06
          if (ball.z > 0.4 || this.time > 1.4) this.enter('set')
          break
        }
        const left = this.arrives - this.since
        if (left > 0.13 && Math.round(this.time / step) % 3 === 0) {
          const { x, y } = goal
          this.read(ball, dice)
          // Once he has pushed off he can only correct so much.
          const give = this.mode === 'dive' ? 0.16 : 0.3
          goal.x = clamp(goal.x, x - give, x + give)
          goal.y = clamp(goal.y, y - give, y + give)
        }
        this.drive = Math.min(this.nerve.dive, this.drive + push * step)
        const reach = this.from + clamp(goal.x - this.from, -span, span)
        const dx = reach - h.x,
          dy = goal.y - h.y,
          dz = goal.z - h.z
        const d = Math.hypot(dx, dy, dz)
        const go = d > 1e-4 ? Math.min(1, (this.drive * step) / d) : 0
        h.x += dx * go
        h.y += dy * go
        h.z += dz * go
        this.vx = (h.x - hx) / step
        this.vy = (h.y - hy) / step
        if (this.mode === 'block') {
          // Get the body behind it with one short step.
          const s = clamp(h.x - f.x, -2.2 * step, 2.2 * step)
          f.x += s
          this.x = f.x
          this.shuffle = s / step
          if (this.since > this.arrives + 0.4) this.enter('set')
          break
        }
        if (this.time < 0.17) f.x += this.lean * 2.7 * step
        this.pull()
        if (go === 1 ? this.since > this.arrives + 0.03 : this.since > this.arrives + 0.16) this.enter('fall')
        break
      }
      case 'fall': {
        this.vy = Math.min(this.vy, 1.6) - 9.81 * step
        const lie = 0.17
        h.y = Math.max(lie, h.y + this.vy * step)
        f.y = Math.max(0.1, f.y + (this.vy - 0.6) * step)
        const low = h.y <= lie
        this.vx *= Math.exp(-(low ? 6.5 : 0.6) * step)
        h.x += this.vx * step
        f.x += this.vx * step
        this.pull()
        if (low && f.y <= 0.101 && Math.abs(this.vx) < 0.25) this.enter('down')
        break
      }
      case 'down':
        if (this.sunk) h.y += (0.9 - h.y) * 0.08
        else if (this.time > 0.85) this.enter('up')
        break
      case 'up': {
        const u = clamp(this.time / 0.95, 0, 1)
        const s = u * u * (3 - 2 * u)
        this.x = f.x + (h.x - f.x) * 0.45
        h.x += (this.x - h.x) * 0.09
        h.y += (0.98 - h.y) * s * 0.2
        h.z += (this.z - 0.36 - h.z) * 0.09
        f.x += (this.x - f.x) * 0.09
        f.y *= 0.9
        if (u === 1) {
          this.enter('set')
          this.from = this.x = f.x
        }
        break
      }
      case 'run':
      case 'leap':
        this.backpedal(ball, step)
        break
    }
    const c = this.bodies[1]
    c.vx = clamp((h.x - hx) / step, -7, 7)
    c.vy = clamp((h.y - hy) / step, -5, 5)
    c.vz = clamp((h.z - hz) / step, -3, 3) - (this.mode === 'dive' || this.mode === 'block' ? 1.4 : 0)
    this.dress()
  }
  /** His boots stay where they pushed off until he is fully stretched. */
  private pull() {
    const { hand: h, foot: f } = this
    const dx = h.x - f.x,
      dy = h.y - f.y,
      dz = h.z - f.z
    const d = Math.hypot(dx, dy, dz)
    if (d <= stretch) return
    const k = 1 - stretch / d
    f.x += dx * k
    f.y = Math.max(0, f.y + dy * k)
    f.z += dz * k * 0.4
  }
  /** Off his line for a cross that never came. */
  chase(delay: number) {
    this.nerve = { ...this.nerve, react: delay }
    this.since = 0
    this.arrives = Infinity
    this.enter('run')
  }
  private backpedal(ball: Ball, step: number) {
    const { hand: h, foot: f } = this
    if (this.since < this.nerve.react) return
    if (this.arrives === Infinity) {
      // Is it going over him at all? A short one he simply waits for.
      probe.copy(ball)
      probe.frame = false
      let t = 0
      for (; t < 5 && probe.z < this.z - 0.4 && !(probe.rolling && probe.speed < 1); t += dt) advance(probe, dt)
      if (probe.y < 2.55) {
        this.arrives = 0
        this.enter('watch')
        return
      }
    }
    if (this.mode === 'run') {
      if (this.arrives === Infinity || Math.round(this.since / step) % 6 === 0) {
        probe.copy(ball)
        probe.frame = false
        let t = 0
        // Head for the first place he could reach up and touch it.
        for (; t < 3 && !(probe.vy < 0 && probe.y < 2.6) && probe.z < -0.2; t += dt) advance(probe, dt)
        this.arrives = this.since + t
        this.target.x = clamp(probe.x, -4.4, 4.4)
        this.target.z = Math.min(-0.25, probe.z)
        this.target.y = 2.6
      }
      const dx = this.target.x - f.x,
        dz = this.target.z - f.z
      const d = Math.hypot(dx, dz)
      this.drive = Math.min(4.45, this.drive + 9 * step)
      const go = d > 1e-3 ? Math.min(1, (this.drive * step) / d) : 0
      f.x += dx * go
      f.z += dz * go
      this.shuffle = go === 1 ? 0 : this.drive
      this.lean = dx < 0 ? -1 : 1
      this.x = f.x
      this.z = f.z
      h.x = f.x
      h.z = f.z - 0.2
      h.y += (1.25 - h.y) * 0.08
      if (this.arrives - this.since < 0.26) {
        this.vx = d > 0.3 ? (dx / d) * 2.4 : 0
        this.enter('leap')
      }
      return
    }
    // One last leap, back and up, with whatever arm is nearer.
    const t = this.time - 0.1
    const jump = t < 0 ? 0 : Math.max(0, 2.9 * t - 4.9 * t * t)
    f.y = jump
    if (jump || t < 0) {
      f.x += this.vx * step
      f.z = Math.min(-0.2, f.z + 1.9 * step)
      h.z = f.z - 0.2
    }
    const top = 2.3 + jump
    // Reach for the point where it will pass his gloves, not where it is.
    const ahead = clamp((h.z - ball.z) / Math.max(1, ball.vz), 0, 0.4)
    const px = ball.x + ball.vx * ahead,
      py = ball.y + ball.vy * ahead - 4.9 * ahead * ahead
    const near = ball.z < 0.2 && Math.abs(px - f.x) < 1.5
    const quick = Math.min(8.5, 30 * this.time) * step
    h.x += clamp((near ? f.x + clamp(px - f.x, -0.95, 0.95) : f.x) - h.x, -quick, quick)
    h.y += clamp((near ? clamp(py, 0.8, top) : top) - h.y, -quick, quick)
    if (t > 0.1 && jump === 0) {
      this.x = f.x
      this.from = f.x
      this.sunk = true
      this.enter('down')
    }
  }
  hold() {
    this.enter('hold')
  }
  /** Fold the two points into what the ball can hit. */
  private dress() {
    const { hand: h, foot: f } = this
    const [body, gloves] = this.bodies
    gloves.ax = gloves.bx = h.x
    gloves.ay = gloves.by = h.y
    gloves.az = gloves.bz = h.z
    const dx = h.x - f.x,
      dy = h.y - f.y,
      dz = h.z - f.z
    const d = Math.hypot(dx, dy, dz) || 1
    const flat = clamp((Math.abs(dx) - 0.35) / 1.1, 0, 1)
    const arm = 0.66 / d
    body.ax = f.x
    body.ay = f.y + 0.2
    body.az = f.z
    body.bx = f.x + dx * (1 - arm) * flat
    body.by = Math.max(0.2, (f.y + 1.45) * (1 - flat) + (h.y - dy * arm) * flat)
    body.bz = f.z + dz * (1 - arm) * flat
  }
}
