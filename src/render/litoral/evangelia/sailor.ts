import { groundY } from '../../carpati/grade.ts'
import { change, channels, ch, flatten, stance, type Pose } from '../../../models/legends/nadia-pose.ts'
import { Rig } from '../../../models/legends/nadia-rig.ts'
import type { PersonAction } from '../../../models/people.ts'
import type { Epava } from '../../../litoral/epava/index.ts'
import { body } from '../../../litoral/epava/walker.ts'
import type { Simulation } from '../../../simulation.ts'

const { sin, PI, min, max, exp } = Math
const free = { w: 0 } as const
const standing = change(stance, {
  arms: { d: [0.2, -1, 0.05], x: 0.96 },
  ll: { p: [0.02, 0.1, 0] },
  rl: { p: [-0.02, -0.1, 0] },
})
const hanging = change(stance, {
  f: -0.15,
  u: 1,
  pitch: 4,
  bend: 2,
  nod: -10,
  arms: { w: 1 },
  legs: { w: 1, o: 20, heel: 8 },
  ll: { q: 6 },
  rl: { q: -6 },
})
const low = change(stance, {
  f: -0.06,
  u: 0.66,
  pitch: 16,
  bend: 30,
  nod: -30,
  arms: { d: [0.22, -0.8, 0.5], x: 0.72 },
  legs: { heel: 24, o: 20 },
  ll: { q: 8 },
  rl: { q: -8 },
})
const tucked = change(stance, {
  u: 0.82,
  pitch: 12,
  bend: 44,
  nod: 22,
  arms: { d: [-0.02, -0.72, 0.7], x: 0.66 },
  legs: { ...free, d: [0.05, -0.36, 0.52], x: 0.5, toe: 0.7 },
})
const open = change(stance, {
  u: 1.05,
  bend: -6,
  nod: 4,
  arms: { d: [0.24, 1, 0.08], x: 0.97 },
  legs: { ...free, d: [0.02, -1, -0.03], x: 0.99, toe: 1 },
})
const salute = change(standing, {
  nod: -4,
  ra: { w: 1, p: [0.13, -0.13, 1.63], q: 60, k: 20 },
  la: { d: [0.1, -1, 0.02], x: 0.98 },
})

/** What the walker is doing, as joints. Ladders and low places need hands
 * and feet on real steel, so the street's own gait steps aside there. */
export class Sailor {
  private readonly rig = new Rig(1)
  private readonly goal = new Float32Array(channels)
  private last = -1
  private stride = 0
  private live = 0
  private climb(ship: Epava, rope: boolean): Pose {
    const l = ship.walker.ladder!
    // Limbs hold a rung while the body passes it, two diagonals in turn.
    const beat = (ship.walker.y - l.y0) / 0.62
    const reach = rope ? 0.27 : 0.18
    const limb = (offset: number, rung: number) => {
      const t = beat + offset - Math.floor(beat + offset)
      const held = t < 0.62 ? t : 0.62 * (1 - (t - 0.62) / 0.38)
      const away = t < 0.62 ? 0 : sin(((t - 0.62) / 0.38) * PI) * 0.09
      return [reach - away, (rope ? 0 : 0.12) + 0.31 * rung - 0.62 * held] as const
    }
    const a = limb(0, 5),
      b = limb(0.5, 5),
      c = limb(0.5, 1),
      d = limb(0, 1)
    return change(hanging, {
      side: 3 * sin(beat * PI * 2),
      la: { p: [a[0], 0.17, a[1]] },
      ra: { p: [b[0], -0.17, b[1]] },
      ll: { p: [c[0] - 0.02, 0.11, c[1] + 0.02] },
      rl: { p: [d[0] - 0.02, -0.11, d[1] + 0.02] },
    })
  }
  private creep(speed: number, depth: number): Pose {
    const move = min(1, speed / 0.7)
    const foot = (offset: number) => {
      const t = (this.stride + offset) % 1
      const planted = t < 0.58
      const along = planted ? 0.2 - 0.4 * (t / 0.58) : -0.2 + 0.4 * ((t - 0.58) / 0.42)
      return [
        along * move + (offset ? -0.14 : 0.16) * (1 - move),
        planted ? 0 : 0.1 * sin(((t - 0.58) / 0.42) * PI) * move,
      ]
    }
    const [a, b] = [foot(0), foot(0.5)]
    const pose = change(low, {
      ll: { p: [a[0], 0.12, a[1]] },
      rl: { p: [b[0], -0.12, b[1]] },
      side: 2 * sin(this.stride * PI * 2) * move,
    })
    const k = 1 - depth
    const mix = (p: number, q: number) => p + (q - p) * k
    return {
      ...pose,
      f: mix(pose.f, 0),
      u: mix(pose.u, 1.066),
      pitch: mix(pose.pitch, 0),
      bend: mix(pose.bend, 0),
      nod: mix(pose.nod, 0),
    }
  }
  pose(
    g: Simulation
  ):
    | { pose: { x: number; y: number; z: number; yaw: number }; speed: number; action: Partial<PersonAction> }
    | undefined {
    const { ship } = g.life.aquatics
    if (!ship.aboard) {
      this.live = 0
      return
    }
    const w = ship.walker
    const { x, z, yaw } = g.hero
    const [, y] = ship.feet
    const dt = g.time > this.last && g.time - this.last < 0.3 ? g.time - this.last : 0
    this.last = g.time
    const speed = Math.hypot(w.vx, w.vz)
    this.stride += (speed * dt) / 0.8
    const depth = max(0, min(1, (body.tall - w.height) / (body.tall - body.low)))
    const { leap } = ship
    const wanted = w.ladder
      ? this.climb(ship, w.ladder.id === 'rope')
      : ship.portrait > 0
        ? salute
        : leap?.bow
          ? leap.tucked
            ? tucked
            : open
          : depth > 0.04
            ? this.creep(speed, depth)
            : undefined
    const place = { x, y: y - groundY({ x, z }), z, yaw }
    const common: Partial<PersonAction> = {
      wardrobe: 'vacanta',
      indoors: ship.sheltered,
      forward: speed,
      strafe: 0,
      immersion: 0,
      jump: !w.grounded && leap ? min(0.78, 0.04 + leap.time * 0.95) : 0,
    }
    if (!wanted) {
      this.live = 0
      return { pose: place, speed, action: common }
    }
    const { pose } = this.rig
    flatten(wanted, 1, this.goal)
    if (this.live) {
      // Hands keep up with the rungs. Everything looser may trail.
      const k = 1 - exp(-dt * (w.ladder ? 30 : 11))
      const same =
        pose[ch.q] * this.goal[ch.q] +
        pose[ch.q + 1] * this.goal[ch.q + 1] +
        pose[ch.q + 2] * this.goal[ch.q + 2] +
        pose[ch.q + 3] * this.goal[ch.q + 3]
      for (let i = 0; i < channels; i++) {
        const to = same < 0 && i >= ch.q && i < ch.q + 4 ? -this.goal[i] : this.goal[i]
        pose[i] += (to - pose[i]) * k
      }
    } else pose.set(this.goal)
    this.live = 1
    return { pose: place, speed: 0, action: { ...common, jump: 0, choreography: this.rig.choreography } }
  }
}
