import { swell } from '../../litoral/waters.ts'
import { oarlock, rowGrip } from '../../models/water-sports.ts'
import { angle, clamp } from '../../world.ts'
import type { Plunge } from '../../litoral/aquatics.ts'
import type { Simulation } from '../../simulation.ts'
import { boatFrame } from './rowboat.ts'

const tau = Math.PI * 2
const frequency = 30
const sides = [-1, 1] as const
const lerp = (a: number, b: number, q: number) => a + (b - a) * q
const unit = (a: number) => clamp(a, 0, 1)

type Side = -1 | 1
export const eddy = -1,
  crest = 0,
  churn = 1,
  splash = 2
const parcel = () => ({
  kind: crest,
  x: 0,
  y: 0,
  z: 0,
  vx: 0,
  vy: 0,
  vz: 0,
  tx: 0,
  tz: 0,
  width: 0,
  length: 0,
  alpha: 0,
  seed: 0,
  born: -Infinity,
  life: 0,
})
export type Parcel = ReturnType<typeof parcel>
const frame = () => ({
  x: 0,
  y: 0,
  z: 0,
  yaw: 0,
  pitch: 0,
  roll: 0,
  time: 0,
  phase: 0,
  effort: 0,
  steer: 0,
  blend: 0,
  fast: false,
  boat: false,
  sea: false,
})
type Frame = ReturnType<typeof frame>

/** Distance along the actual shaft to the blade, in the skiff's pitched and
 * rolled frame. Local +Z points toward the bow, opposite the rower's gaze. */
export function bladeContact(p: Frame, side: Side) {
  const grip = rowGrip(side, p),
    lock = oarlock(side)
  const lever = 1.745 / 0.602
  const x = lock.x + (lock.x - grip.x) * lever,
    y = lock.y + (lock.y - grip.y) * lever,
    z = lock.z + (lock.z - grip.z) * lever
  const across = x * Math.cos(p.roll) - y * Math.sin(p.roll)
  const up = x * Math.sin(p.roll) + y * Math.cos(p.roll)
  const fore = z * Math.cos(p.pitch) + up * Math.sin(p.pitch)
  const c = Math.cos(p.yaw),
    s = Math.sin(p.yaw)
  const wx = p.x - c * across - s * fore,
    wz = p.z + s * across - c * fore
  const height = p.y + up * Math.cos(p.pitch) - z * Math.sin(p.pitch)
  return { x: wx, z: wz, dip: swell(wx, wz, p.time, p.sea) - height }
}

/** A wake stays where it was shed. Resample world motion on a fixed clock,
 * including the interval across phase 1 and either direction of the oars. */
export class WakeTrail {
  readonly foam = Array.from({ length: 336 }, parcel)
  readonly spray = Array.from({ length: 152 }, parcel)
  private prior = frame()
  private point = frame()
  private latest = frame()
  private tick = 0
  private next = 0
  private timer = 0
  private phase = 0
  private foamHead = 0
  private dropHead = 0
  private seed = 1989
  private wet = [false, false]
  private world?: Simulation
  private plunge?: Plunge

  private noise() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0
    return this.seed / 4294967296
  }
  clear() {
    if (!this.world) return
    this.world = undefined
    for (const pool of [this.foam, this.spray]) for (const p of pool) p.born = -Infinity
    this.wet.fill(false)
    this.tick = this.foamHead = this.dropHead = 0
    this.seed = 1989
  }
  private patch(
    kind: number,
    x: number,
    z: number,
    tx: number,
    tz: number,
    vx: number,
    vz: number,
    width: number,
    length: number,
    alpha: number,
    life: number,
    hand = 1
  ) {
    const p = this.foam[this.foamHead++ % this.foam.length]
    const len = Math.max(0.001, Math.hypot(tx, tz))
    p.born = this.point.time
    p.life = life
    p.seed = this.noise() * hand
    p.kind = kind
    p.tx = tx / len
    p.tz = tz / len
    p.vx = vx
    p.vz = vz
    p.x = x
    p.z = z
    p.width = width
    p.length = length
    p.alpha = alpha
  }

  private burst(x: number, z: number, vx: number, vz: number, strength: number, count: number) {
    const a = this.point
    const base = swell(x, z, a.time, a.sea)
    for (let i = 0; i < count * strength; i++) {
      const p = this.spray[this.dropHead++ % this.spray.length]
      const theta = tau * this.noise(),
        dx = Math.cos(theta),
        dz = Math.sin(theta)
      const scatter = (0.27 + this.noise() * 1.08) * strength
      p.kind = splash
      p.born = a.time
      p.life = 0.84
      p.seed = this.noise()
      p.x = x + 0.053 * dx
      p.z = z + 0.053 * dz
      p.y = base + 0.013
      p.vx = vx * (0.58 + 0.67 * this.noise()) + dx * scatter
      p.vz = vz * (0.58 + 0.67 * this.noise()) + dz * scatter
      p.vy = (1.03 + 2.28 * this.noise()) * strength
      p.width = (0.009 + 0.023 * p.seed) * (0.72 + 0.28 * strength)
      p.alpha = 0.54 + 0.35 * this.noise()
    }
  }

  /** Somebody from the height of a deck: a crown of drops, a column that
   * stands up behind it, and foam that takes its time. */
  private entry({ x, z, force }: Plunge) {
    const a = this.point
    const base = swell(x, z, a.time, a.sea)
    for (let i = 0; i < 16; i++) {
      const c = Math.cos((i / 16) * tau),
        s = Math.sin((i / 16) * tau),
        v = force * (1.25 + 0.4 * this.noise())
      this.patch(crest, x + 0.4 * c, z + 0.4 * s, -s, c, v * c, v * s, 0.55, 0.62, 0.95 * force, 2.4)
    }
    for (let i = 0; i < 14; i++) {
      const t = tau * this.noise(),
        r = 0.75 * force * Math.sqrt(this.noise()),
        c = Math.cos(t),
        s = Math.sin(t)
      this.patch(churn, x + r * c, z + r * s, c, s, 0.3 * c, 0.3 * s, 0.8, 0.8, 0.9 * force, 2.6 + this.noise())
    }
    for (let i = 0; i < this.spray.length * force; i++) {
      const p = this.spray[this.dropHead++ % this.spray.length]
      const t = tau * this.noise(),
        c = Math.cos(t),
        s = Math.sin(t),
        column = i % 5 > 2
      const out = force * (column ? 0.55 * this.noise() : 1 + 1.7 * this.noise())
      p.kind = splash
      p.born = a.time + (column ? 0.09 + 0.12 * this.noise() : 0)
      p.life = 1.7
      p.seed = this.noise()
      p.x = x + 0.22 * c
      p.z = z + 0.22 * s
      p.y = base + 0.02
      p.vx = out * c
      p.vz = out * s
      p.vy = force * (column ? 3.2 + 3.6 * this.noise() : 1.9 + 2.2 * this.noise())
      p.width = (column ? 0.035 : 0.022) * (0.7 + p.seed)
      p.alpha = 0.6 + 0.35 * this.noise()
    }
  }

  private shed(dx: number, dz: number) {
    const a = this.point,
      boat = a.boat
    const c = Math.cos(a.yaw),
      s = Math.sin(a.yaw)
    const forward = -(dx * s + dz * c),
      speed = Math.abs(forward),
      sign = forward < 0 ? -1 : 1
    const flow = unit(speed / (boat ? 5.4 : 2.55)),
      pace = unit(speed / 0.52)
    const effort = a.effort * unit((a.blend - 0.53) * 2.5)
    const beat = a.phase * tau
    const tail = sign * (boat ? (sign > 0 ? 1.82 : 2.17) : 1.24)
    if (a.blend < 0.33) return
    for (const k of sides) {
      const offset = a.fast && !boat && k === -1 ? 0.5 : 0
      const phase = (a.phase + offset) % 1,
        last = (this.phase + offset) % 1
      const crossed = (at: number) => (last <= phase ? last < at && phase >= at : last < at || phase >= at)
      const wave = Math.sin(a.time * 9 + k * 0.88) + 0.34 * Math.sin(a.time * 22 + k)
      if (speed > 0.085) {
        // The beam displaces water outwards. A turn loads the outside
        // shoulder, and the blunt transom becomes the leading edge astern.
        const turn = a.steer * k * sign
        const surge = 1 + 0.2 * wave + 0.24 * turn
        const spread = (boat ? 0.21 : 0.109) + speed * (boat ? 0.234 : 0.178) * surge
        const r = k * ((boat ? (sign > 0 ? 0.529 : 0.411) : 0.236) + wave * 0.037)
        const d = boat ? (sign > 0 ? -1.072 : 1.393) : -0.302
        const x = a.x + c * r + s * d,
          z = a.z - s * r + c * d
        const vx = k * c * spread,
          vz = -k * s * spread
        const shoulder = boat ? 1 : 0.64 + 0.33 * Math.cos(tau * (phase - 0.22))
        const power = pace * (0.31 + 0.59 * flow) * surge * unit(a.blend * 1.6) * shoulder
        this.patch(
          crest,
          x,
          z,
          vx - dx,
          vz - dz,
          vx,
          vz,
          (boat ? 0.395 : 0.206) * (0.86 + 0.24 * this.noise()),
          0.078 + speed * 0.103,
          power * (boat ? 0.623 : 0.531),
          boat ? 2.73 : 1.5,
          k * sign
        )
        if (boat && flow > 0.67 && (this.tick + Number(k === 1)) % 3 === 0)
          this.burst(x + vx * 0.084, z + vz * 0.084, vx * 0.63 + dx * 0.29, vz * 0.63 + dz * 0.29, 0.44 * flow, 5)
      }

      if (boat) {
        const i = k === 1 ? 1 : 0,
          blade = bladeContact(a, k)
        const wet = blade.dip > (this.wet[i] ? -0.021 : 0.007)
        // The blade runs opposite local +X on this side of the hull.
        const vx = -k * c * 0.353,
          vz = k * s * 0.353
        const stroke = Math.sign(angle((a.phase - this.phase) * tau))
        if (this.tick && wet !== this.wet[i] && effort > 0.125) {
          const drive = (wet ? 0.33 : 1.43) * stroke
          const power = Math.sqrt(effort) * (wet ? 1.03 : 0.86)
          this.burst(blade.x, blade.z, vx + drive * s + dx * 0.19, vz + drive * c + dz * 0.19, power, 23)
          this.patch(
            eddy,
            blade.x,
            blade.z,
            s,
            c,
            vx + drive * 0.25 * s,
            vz + drive * 0.25 * c,
            0.493,
            0.61,
            1.08 * power,
            wet ? 1.03 : 1.53,
            k * stroke
          )
        }
        this.wet[i] = wet
        if (wet && effort > 0.082) {
          const drag = stroke * 0.48 * effort
          const dip = unit(0.34 + 4.3 * blade.dip)
          if (this.tick % 4 === 0)
            this.burst(blade.x, blade.z, vx + s * drag, vz + c * drag, 0.48 * dip * effort, 6)
          this.patch(
            churn,
            blade.x,
            blade.z,
            s + k * c * 0.22,
            c - k * s * 0.22,
            vx + drag * s,
            vz + drag * c,
            0.238,
            0.316,
            0.333 * dip * effort,
            0.932
          )
        }
      } else if (effort > 0.105) {
        // Fingertips enter together in breaststroke. In crawl the two
        // hands pass the surface half a cycle apart, with three flutter kicks.
        const pull = unit(phase / (a.fast ? 0.598 : 0.43))
        const reach = Math.sin(pull * Math.PI)
        const r = k * (a.fast ? 0.233 + 0.046 * pull : 0.086 + 0.528 * reach)
        const d = a.fast ? -0.67 + 1.092 * pull : -0.695 + 0.73 * pull
        const x = a.x + c * r + s * d,
          z = a.z - s * r + c * d
        const vx = k * c * 0.33,
          vz = -k * s * 0.33
        if (pull < 1) {
          const force = a.fast ? 0.86 - 0.57 * reach : 0.32 + 0.42 * reach
          this.patch(
            churn,
            x,
            z,
            s + k * c * 0.39,
            c - k * s * 0.39,
            vx + 0.28 * s,
            vz + 0.28 * c,
            0.23,
            0.29,
            0.573 * effort * force,
            1.12
          )
        }
        if (a.fast && (crossed(0.018) || crossed(0.579))) {
          const entry = pull < 0.4
          this.burst(
            x,
            z,
            vx + dx * (entry ? 0.076 : 0.75),
            vz + dz * (entry ? 0.076 : 0.75),
            effort * (entry ? 0.72 : 0.81),
            21
          )
          this.patch(eddy, x, z, s, c, vx * 0.83, vz * 0.83, 0.316, 0.412, 0.856 * effort, 0.912, k)
        } else if (!a.fast && crossed(0.197)) {
          this.burst(x, z, vx * 1.79, vz * 1.79, effort * 0.44, 11)
        }
        const kick = a.fast ? crossed(0.098) || crossed(0.431) || crossed(0.765) : crossed(0.712)
        if (kick) {
          const foot = a.fast ? 0.128 : 0.298
          const x = a.x + s * tail + k * c * foot,
            z = a.z + c * tail - k * s * foot
          this.burst(x, z, vx * 0.48 + 0.69 * s, vz * 0.48 + 0.69 * c, effort * (a.fast ? 0.585 : 0.415), 12)
          this.patch(
            churn,
            x,
            z,
            s,
            c,
            vx * 0.28 + 0.42 * s,
            vz * 0.28 + 0.42 * c,
            0.36,
            0.489,
            0.73 * effort,
            0.884
          )
        }
      }
    }
    if (speed > 0.13) {
      const r = (this.noise() - 0.5) * (boat ? 0.78 : 0.264)
      this.patch(
        churn,
        a.x + c * r + s * tail,
        a.z - s * r + c * tail,
        s + c * r,
        c - s * r,
        c * r + 0.11 * s * sign,
        -s * r + 0.11 * c * sign,
        boat ? 0.536 : 0.313,
        0.18 + 0.114 * speed,
        (0.125 + 0.187 * flow) * pace * (0.69 + 0.26 * Math.cos(beat)),
        boat ? 1.85 : 1.13
      )
    } else if (this.tick % 9 === 0) {
      const k = this.tick % 2 ? 1 : -1
      const x = k * (boat ? 0.712 : 0.265),
        z = (this.noise() - 0.5) * (boat ? 2.2 : 0.49)
      this.patch(
        churn,
        a.x + c * x + s * z,
        a.z - s * x + c * z,
        s,
        c,
        k * c * 0.139,
        -k * s * 0.139,
        0.137,
        0.283,
        0.158,
        1.282
      )
    }
  }

  step(g: Simulation) {
    const a = g.hero,
      w = g.life.aquatics
    // Aboard, only somebody wading in the hold stirs the water.
    if (!w.active || (w.ship.aboard && w.ship.walker.wading < 0.08)) {
      this.clear()
      return
    }
    const m = this.latest,
      b = this.prior,
      q = this.point
    m.x = a.x
    m.z = a.z
    m.yaw = a.yaw
    m.time = w.time
    m.boat = w.boat
    m.sea = w.sea
    m.fast = w.fast
    m.blend = w.blend
    m.steer = w.steer
    m.effort = w.effort
    m.phase = w.boat ? w.row.phase : w.phase
    if (w.boat) {
      const mount = boatFrame(g)
      m.y = mount.y
      m.roll = mount.rotation.z
      m.pitch = mount.rotation.x
    }
    const dt = m.time - b.time
    const jump = Math.hypot(m.x - b.x, m.z - b.z) > dt * 11.7 + 0.294
    if (
      g !== this.world ||
      m.sea !== b.sea ||
      m.boat !== b.boat ||
      w.timer < this.timer ||
      jump ||
      dt < 0 ||
      dt > 1.08
    ) {
      this.clear()
      this.world = g
      this.phase = m.phase
      this.next = m.time
      Object.assign(b, m)
      Object.assign(q, m)
    }
    this.timer = w.timer
    const dir = w.flip ? -1 : 1
    let stroke = m.phase - b.phase
    if (stroke * dir < 0) stroke += dir
    const rotation = angle(m.yaw - b.yaw)
    for (; this.next <= m.time + 1e-8; this.next += 1 / frequency, this.tick++) {
      const f = dt > 0 ? unit((this.next - b.time) / dt) : 1
      const x = lerp(b.x, m.x, f),
        z = lerp(b.z, m.z, f)
      const dx = (x - q.x) * frequency,
        dz = (z - q.z) * frequency
      q.time = this.next
      q.x = x
      q.z = z
      q.yaw = b.yaw + rotation * f
      q.y = lerp(b.y, m.y, f)
      q.roll = lerp(b.roll, m.roll, f)
      q.pitch = lerp(b.pitch, m.pitch, f)
      q.phase = (b.phase + stroke * f + 1) % 1
      q.blend = lerp(b.blend, m.blend, f)
      q.effort = lerp(b.effort, m.effort, f)
      q.steer = lerp(b.steer, m.steer, f)
      q.fast = m.fast
      this.shed(dx, dz)
      this.phase = q.phase
    }
    if (w.plunge !== this.plunge) {
      this.plunge = w.plunge
      if (w.plunge && m.time - w.plunge.at < 0.4) this.entry(w.plunge)
    }
    this.prior = m
    this.latest = b
  }
}
