import { angle, clamp, type Point, type Pose } from '../../world.ts'
import { advance, Ball } from './ball.ts'
import { northGoal, pitch } from './places.ts'

/** The kids have the north goal. Same frame as the free kicks, turned
 * round: the goal line is z = 0 and the net hangs towards +Z. */
export const toStreet = (x: number, z: number): Point => ({ x: northGoal.x - x, z: northGoal.z - z })
export interface Kid {
  x: number
  z: number
  /** Heading in the street, like any other Pose. */
  yaw: number
  speed: number
  /** Seconds since he last kicked it. */
  kicked: number
  /** 1 while he celebrates, fading. */
  joy: number
}
const homes = [
  { x: 0.4, z: -0.7 },
  { x: -7.5, z: -9 },
  { x: 6.8, z: -11.5 },
  { x: -1.2, z: -17.5 },
] as const
const jog = 3.3,
  sprint = 5
const facing = (dx: number, dz: number) => angle(Math.atan2(dx, dz))

/** One ball, four kids and whoever walks by. Ilie moves it by walking into
 * it: at a stroll it stays at his feet, at a run he hits it. */
export class Kickabout {
  readonly ball = new Ball()
  readonly kids: Kid[] = homes.map((h) => ({ ...h, yaw: 0, speed: 0, kicked: 9, joy: 0 }))
  goals = 0
  /** Events for the ear, newest last. */
  readonly cues: { id: number; kind: string; power: number }[] = []
  private cue = 0
  private turn = 0
  private idle = 0
  private scored = 0
  private touch = 0
  private lastX = 0
  private lastZ = 0
  /** Seconds since Ilie last had it. */
  since = 99
  onGoal?: (ilie: boolean) => void
  constructor() {
    this.ball.place(-1.5, -15)
  }
  private note(kind: string, power: number) {
    this.cues.push({ id: ++this.cue, kind, power })
    if (this.cues.length > 10) this.cues.shift()
  }
  private hit(dx: number, dz: number, speed: number, rise: number, curl = 0) {
    const d = Math.hypot(dx, dz) || 1
    const b = this.ball
    b.vx = (dx / d) * speed
    b.vz = (dz / d) * speed
    b.vy = rise
    b.wx = b.vz / 0.11 / 3
    b.wz = -b.vx / 0.11 / 3
    b.wy = curl
    b.rolling = rise < 0.6
    this.note('kick', speed)
  }
  tick(hero: Pose & { speed: number }, dt: number) {
    const b = this.ball
    const hx = northGoal.x - hero.x,
      hz = northGoal.z - hero.z
    this.since += dt
    this.touch = Math.max(0, this.touch - dt)
    this.idle += dt
    this.withIlie(hx, hz, hero, dt)
    advance(b, dt)
    for (const h of b.hits) if (h.kind !== 'grass' || h.speed > 2.5) this.note(h.kind, h.speed)
    b.hits.length = 0
    if (b.scored && !this.scored) {
      this.scored = 0.001
      this.goals++
      const mine = this.since < 3.5
      for (const k of this.kids) k.joy = 1
      this.onGoal?.(mine)
    }
    const lost = b.z > 0.6 || b.z < -pitch.d - 2 || Math.abs(b.x) > pitch.w / 2 + 3 || this.idle > 14
    if (this.scored) this.scored += dt
    // Out of play, or in the net: the one in goal throws it back in.
    if (this.scored > 2.6 || (lost && !this.scored && (b.speed < 1 || b.z > 3 || this.idle > 14))) {
      const k = this.kids[0]
      b.place(k.x, -1.4, 1)
      this.scored = this.idle = 0
      this.hit(-k.x - 2 + 4 * (this.turn++ % 2), -11, 8.5, 4)
    }
    this.play(dt, hx, hz)
  }
  private withIlie(hx: number, hz: number, hero: Pose & { speed: number }, dt: number) {
    const b = this.ball
    const moved = Math.hypot(hx - this.lastX, hz - this.lastZ) / dt
    const vx = (hx - this.lastX) / dt,
      vz = (hz - this.lastZ) / dt
    this.lastX = hx
    this.lastZ = hz
    if (this.touch || moved > 12 || moved < 0.4 || b.y > 1) return
    const dx = b.x - hx,
      dz = b.z - hz
    const d = Math.hypot(dx, dz)
    // In front of him, or he has walked right over it.
    if (d > 0.62 || (d > 0.3 && dx * vx + dz * vz < 0)) return
    this.since = this.idle = 0
    if (moved > 4.4) {
      this.touch = 0.55
      const goalward = Math.abs(b.x + (vx / Math.max(0.1, vz)) * -b.z) < 5 && vz > 0 && b.z > -34
      this.hit(
        vx,
        vz,
        15.5 + moved * 0.9,
        goalward ? clamp(-b.z * 0.2, 1.4, 4.8) : 3.4,
        dx * vz > dz * vx ? 9 : -9
      )
      return
    }
    this.touch = 0.24
    // A soft tap ahead that he catches up with in a step or two.
    this.hit(vx + dx * 1.5, vz + dz * 1.5, moved * 1.45 + 0.6, 0)
  }
  private play(dt: number, hx: number, hz: number) {
    const b = this.ball
    const near = Math.hypot(b.x - hx, b.z - hz)
    // Children leave a grown-up alone while he has it.
    const his = near < 3.2 && this.since < 4
    let chaser = -1,
      best = Infinity
    if (!his && !this.scored && b.z < 0.4)
      for (let i = 1; i < this.kids.length; i++) {
        const k = this.kids[i]
        const d = Math.hypot(b.x + b.vx * 0.5 - k.x, b.z + b.vz * 0.5 - k.z) + (k.kicked < 1.6 ? 40 : 0)
        if (d < best) {
          best = d
          chaser = i
        }
      }
    for (let i = 0; i < this.kids.length; i++) {
      const k = this.kids[i]
      k.kicked += dt
      k.joy = Math.max(0, k.joy - dt * 0.42)
      let tx: number = homes[i].x,
        tz: number = homes[i].z,
        pace = jog
      if (i === 0) {
        tx = clamp(b.x * 0.35, -2.4, 2.4)
        tz = -0.7
      } else if (i === chaser) {
        tx = b.x + b.vx * 0.22
        tz = b.z + b.vz * 0.22
        pace = sprint
      }
      const dx = tx - k.x,
        dz = tz - k.z
      const d = Math.hypot(dx, dz)
      const want = k.joy > 0.25 ? 0 : clamp(d * 2.2 - 0.5, 0, pace)
      k.speed += clamp(want - k.speed, -14 * dt, 7 * dt)
      if (d > 0.05 && k.speed > 0.05) {
        k.x += (dx / d) * k.speed * dt
        k.z += (dz / d) * k.speed * dt
      }
      const look = k.speed > 0.5 ? facing(dx, dz) : facing(b.x - k.x, b.z - k.z)
      k.yaw += angle(look - k.yaw) * (1 - Math.exp(-9 * dt))
      if (i === chaser && Math.hypot(b.x - k.x, b.z - k.z) < 0.75 && b.y < 0.7 && k.kicked > 0.7) this.pass(i)
    }
  }
  private pass(i: number) {
    const k = this.kids[i]
    k.kicked = this.idle = 0
    const n = this.turn++
    const b = this.ball
    if (b.z > -20 && n % 4 === 3) {
      // Have a go. The top corners are safe from a ten-year-old.
      const x = ((n * 7) % 5) * 1.35 - 2.7
      this.hit(x - b.x, -b.z, 12.5, 1.6 + ((n * 3) % 4) * 0.45)
      return
    }
    const mate = this.kids[1 + ((i + (n % 2)) % 3)]
    const to = mate === k ? this.kids[1 + (i % 3)] : mate
    const dx = to.x - b.x,
      dz = to.z - b.z
    this.hit(dx, dz, clamp(Math.hypot(dx, dz) * 0.62 + 2.4, 4.5, 11), n % 3 ? 0 : 2.6)
  }
}
