import type { Capsule } from './ball.ts'

/** The wall stands 9.15 m from the ball and covers the near post. */
export const wallDistance = 9.15
const spacing = 0.5
const rise = 0.13,
  spring = 2.95
const g = 9.81

export interface Mate {
  x: number
  z: number
  /** Metres off the grass. */
  y: number
  yaw: number
}
export class Wall {
  readonly men: Mate[] = []
  readonly bodies: Capsule[] = []
  private jumpAt = Infinity
  time = 0
  /** Spread n men across the line from the ball to the post they cover. */
  build(ball: { x: number; z: number }, n: number, cover: number) {
    this.men.length = this.bodies.length = 0
    this.jumpAt = Infinity
    this.time = 0
    if (!n) return
    const dx = cover - ball.x,
      dz = -ball.z
    const d = Math.hypot(dx, dz)
    const ux = dx / d,
      uz = dz / d
    const cx = ball.x + ux * wallDistance,
      cz = ball.z + uz * wallDistance
    // The outside man stands just past the line to the post; the rest fill in
    // towards the middle of the goal.
    const towards = cover > 0 ? -1 : 1
    for (let i = 0; i < n; i++) {
      const o = (i - 0.6) * spacing * towards
      const x = cx + uz * o,
        z = cz - ux * o
      this.men.push({ x, z, y: 0, yaw: Math.atan2(x - ball.x, z - ball.z) })
      this.bodies.push({
        ax: x,
        ay: 0.24,
        az: z,
        bx: x,
        by: 1.6,
        bz: z,
        r: 0.225,
        bounce: 0.28,
        kind: 'body',
        vx: 0,
        vy: 0,
        vz: 0,
      })
    }
  }
  /** Seconds after the strike at which they leave the ground, if they do. */
  react(jumps: boolean, delay = 0.045) {
    this.time = 0
    this.jumpAt = jumps ? delay : Infinity
  }
  /** −1 before the jump, then seconds since they began to bend. */
  get jumping() {
    return this.time - this.jumpAt
  }
  tick(dt: number) {
    this.time += dt
    for (let i = 0; i < this.men.length; i++) {
      // Nobody in a Sunday wall ever jumps together.
      const t = this.time - this.jumpAt - rise - ((i * 7) % 5) * 0.012
      const y = t > 0 ? Math.max(0, spring * t - 0.5 * g * t * t) : 0
      const m = this.men[i],
        c = this.bodies[i]
      m.y = y
      c.vy = y > 0 ? spring - g * t : 0
      c.ay = 0.24 + y
      c.by = 1.6 + y
    }
  }
}
