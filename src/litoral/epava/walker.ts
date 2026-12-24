import { clamp } from '../../world.ts'
import {
  bedAt,
  breach,
  deckAt,
  floors,
  heightOf,
  inboard,
  ladders,
  level,
  rim,
  solids,
  type Box,
  type Floor,
  type Ladder,
} from './plan.ts'

const { hypot, max, min, abs, exp } = Math
const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - exp(-dt * k))
/** Shoulders, standing and crouching height, and the highest step taken
 * without a jump. */
export const body = { radius: 0.27, tall: 1.76, low: 1.12, step: 0.34 } as const
export const pace = { crouch: 1.3, walk: 2.5, run: 5.1, climb: 1.75, wade: 1.7 } as const
const gravity = 9.81,
  spring = 4.65

export type Foothold = { y: number; floor?: Floor; box?: Box }
/** The highest thing to stand on at or below `reach`. */
export function footing(x: number, z: number, reach: number): Foothold | undefined {
  let best: Foothold | undefined
  for (const f of floors) {
    if (x < f.x0 || x > f.x1 || z < f.z0 || z > f.z1) continue
    const y = heightOf(f, x, z)
    if (y > reach || (best && best.y >= y)) continue
    if ((f.sheer || f.bed || f.kind === 'grate' || f.y === level.tween) && inboard(x, y, z) < 0) continue
    best = { y, floor: f }
  }
  const e = 0.12
  for (const b of solids) {
    if (b.open || b.y1 > reach || (best && best.y >= b.y1)) continue
    if (x < b.x0 - e || x > b.x1 + e || z < b.z0 - e || z > b.z1 + e) continue
    best = { y: b.y1, box: b }
  }
  return best
}
/** Lowest underside above a pair of shoulders at `y`. */
export function headroom(x: number, z: number, y: number) {
  let top = Infinity
  for (const f of floors) {
    if (x < f.x0 || x > f.x1 || z < f.z0 || z > f.z1) continue
    const under = heightOf(f, x, z) - f.t
    if (under > y && under < top) top = under
  }
  for (const b of solids) if (b.y0 > y && b.y0 < top && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) top = b.y0
  return top
}

export type Landing = { speed: number; wet: boolean }
/** One person inside or on top of the hull. Pure arithmetic on the plan, at
 * the simulation's own rate, so a scripted walk always ends in one place. */
export class Walker {
  x = 0
  y = 0
  z = 0
  vx = 0
  vy = 0
  vz = 0
  /** Heading in the ship's frame, where 0 looks to port. */
  yaw = 0
  height: number = body.tall
  crouched = false
  grounded = true
  ladder?: Ladder
  /** Rung phase while climbing. */
  rung = 0
  /** Eased feet, so that stairs and steps do not jolt the view. */
  foot = 0
  /** Outside the shell, on the way down to the sea. */
  overboard = false
  under?: Foothold
  /** Highest point of the current fall. */
  peak = 0
  landing?: Landing
  private safe = { x: 0, y: 0, z: 0 }

  get speed() {
    return this.ladder ? abs(this.vy) : hypot(this.vx, this.vz)
  }
  /** Depth of the flood around the legs. */
  get wading() {
    return this.overboard || this.y > level.water ? 0 : level.water - this.y
  }
  put(x: number, y: number, z: number, yaw: number) {
    Object.assign(this, { x, y, z, yaw, foot: y, peak: y, vx: 0, vy: 0, vz: 0 })
    this.ladder = this.landing = undefined
    this.crouched = this.overboard = false
    this.height = body.tall
    this.under = footing(x, z, y + body.step)
    this.grounded = !!this.under && this.under.y > y - 0.1
    this.safe = { x, y, z }
  }
  /** Take hold with both hands. */
  mount(l: Ladder, y = this.y) {
    this.ladder = l
    this.crouched = this.grounded = this.overboard = false
    this.x = l.x + l.nx * 0.31
    this.z = l.z + l.nz * 0.31
    this.y = this.foot = clamp(y, l.y0, l.y1 - 0.35)
    this.vx = this.vy = this.vz = 0
    this.yaw = Math.atan2(l.nx, l.nz)
  }
  release(push = 0) {
    const l = this.ladder
    if (!l) return
    this.ladder = undefined
    this.vx = l.nx * push
    this.vz = l.nz * push
    this.vy = 0
    this.peak = this.y
    this.overboard = inboard(this.x, this.y, this.z) < 0
  }
  /** A ladder within arm's reach, at a height where it can be taken. */
  reachable(): Ladder | undefined {
    return ladders.find((l) => {
      const dx = this.x - (l.x + l.nx * 0.35),
        dz = this.z - (l.z + l.nz * 0.35)
      const low = hypot(dx, dz) < 0.85 && this.y >= l.y0 - 0.6 && this.y < l.y1 - 0.9
      const high = hypot(this.x - l.top.x, this.z - l.top.z) < 0.95 && abs(this.y - (l.y1 - 0.4)) < 0.75
      return low || high
    })
  }
  jump() {
    if (this.ladder) return this.release(1.9)
    if (!this.grounded || this.wading > 0.75) return
    if (this.crouched && !this.stand()) return
    this.vy = spring * (this.wading > 0.3 ? 0.72 : 1)
    this.grounded = false
    this.peak = this.y
  }
  /** Straighten up, unless there is a deck in the way. */
  stand() {
    if (headroom(this.x, this.z, this.y + 0.6) < this.y + body.tall + 0.02) return false
    this.crouched = false
    return true
  }
  /** `wx`, `wz` is the wanted direction in the ship's frame, 0 to 1 long.
   * On a ladder `up` moves the hands. */
  step(wx: number, wz: number, run: boolean, up: number, dt: number) {
    this.landing = undefined
    if (this.ladder) return this.climb(up, dt)
    const { radius, step } = body
    const wet = this.wading
    const rate = this.crouched
      ? pace.crouch
      : wet > 0.35
        ? pace.wade * (run ? 1.3 : 1)
        : run
          ? pace.run
          : pace.walk
    const grip = this.grounded ? 13 : 1.6
    this.vx = damp(this.vx, wx * rate, grip, dt)
    this.vz = damp(this.vz, wz * rate, grip, dt)
    if (hypot(this.vx, this.vz) < 0.01) this.vx = this.vz = 0
    this.height = damp(this.height, this.crouched ? body.low : body.tall, 12, dt)
    this.slide(this.vx * dt, 0)
    this.slide(0, this.vz * dt)
    // Feet.
    const falling = !this.grounded
    if (falling) {
      this.vy -= gravity * dt
      const lid = headroom(this.x, this.z, this.y + this.height - 0.12)
      if (this.vy > 0 && this.y + this.vy * dt + body.tall > lid) this.vy = 0
    }
    const next = falling ? this.y + this.vy * dt : this.y
    const reach = falling ? max(this.y, next) + 0.02 : this.y + step
    const at = this.overboard && this.y < this.edge() ? this.plank(reach) : footing(this.x, this.z, reach)
    if (falling) {
      this.peak = max(this.peak, next)
      if (at && next <= at.y && this.vy <= 0) {
        this.landing = { speed: -this.vy, wet: at.y < level.water - 0.2 }
        this.y = at.y
        this.vy = 0
        this.grounded = true
        this.under = at
      } else this.y = next
    } else if (at && at.y > this.y - 0.36) {
      this.y = at.y
      this.under = at
    } else {
      this.grounded = false
      this.vy = 0
      this.peak = this.y
      this.under = undefined
    }
    this.foot = this.grounded ? damp(this.foot, this.y, 16, dt) : this.y
    if (abs(this.foot - this.y) > 0.5) this.foot = this.y
    this.overboard = inboard(this.x, this.y + 0.2, this.z) < -radius * 0.5
    if (this.grounded && !this.overboard) this.safe = { x: this.x, y: this.y, z: this.z }
    // Nothing on the plan is this low. Whatever got here goes back.
    if (this.y < -3 || !Number.isFinite(this.x + this.y + this.z)) {
      const { x, y, z } = this.safe
      this.put(x, y, z, this.yaw)
    }
  }
  private plank(reach: number) {
    const at = footing(this.x, this.z, reach)
    return at?.box ? at : undefined
  }
  private edge() {
    return deckAt(this.x) - 0.05
  }
  private climb(up: number, dt: number) {
    const l = this.ladder!
    this.vy = damp(this.vy, up * pace.climb, 14, dt)
    this.y += this.vy * dt
    this.rung = (this.rung + (this.vy * dt) / 0.62 + 1) % 1
    if (this.y >= l.y1 - 0.02) {
      this.ladder = undefined
      this.x = l.top.x
      this.z = l.top.z
      const at = footing(this.x, this.z, l.y1 + 0.4)
      this.y = at ? at.y : l.y1
      this.vy = 0
      this.grounded = !!at
      this.under = at
      this.overboard = false
      this.safe = { x: this.x, y: this.y, z: this.z }
      this.peak = this.y
    } else if (up < 0 && l.id !== 'rope') {
      const at = footing(this.x, this.z, this.y + 0.3)
      if (at && this.y <= at.y + 0.03) {
        this.ladder = undefined
        this.y = at.y
        this.vy = 0
        this.grounded = true
        this.under = at
      }
    }
    this.y = max(this.y, l.y0)
    this.foot = this.y
  }
  /** One axis at a time, so a wall takes only the part that runs into it. */
  private slide(dx: number, dz: number) {
    if (!dx && !dz) return
    const { radius: r, step } = body
    const x = this.x + dx,
      z = this.z + dz
    const feet = this.y + (this.grounded ? step : 0.05),
      head = this.y + this.height
    const speed = dx ? this.vx : this.vz
    const blocked = () => {
      if (dx) this.vx = 0
      else this.vz = 0
    }
    for (const b of solids) {
      if (b.y1 <= feet || b.y0 >= head) continue
      const px = x - clamp(x, b.x0, b.x1),
        pz = z - clamp(z, b.z0, b.z1)
      const d = px * px + pz * pz
      if (d >= r * r) continue
      // Already touching: let a body leave, never press further in.
      const qx = this.x - clamp(this.x, b.x0, b.x1),
        qz = this.z - clamp(this.z, b.z0, b.z1)
      if (d >= qx * qx + qz * qz && d > 1e-9) continue
      blocked()
      // The edge of a door frame turns the shoulders instead of stopping
      // them, as long as most of the way ahead is clear.
      const aside = dx ? pz : px
      if (px && pz && abs(aside) > 0.06) {
        if (dx && abs(speed) > abs(this.vz) * 0.6) this.vz = Math.sign(aside) * 1.1
        else if (dz && abs(speed) > abs(this.vx) * 0.6) this.vx = Math.sign(aside) * 1.1
      }
      return
    }
    if (this.shell(x, z, feet, head)) return blocked()
    // Too low to walk under: a flight of stairs, or a deck beam.
    if (this.grounded) {
      const at = footing(x, z, this.y + step)
      const y = at && at.y > this.y - 0.36 ? at.y : this.y
      const lid = headroom(x, z, y + 0.4)
      if (
        lid < y + min(this.height, this.crouched ? body.low : body.tall) &&
        lid < headroom(this.x, this.z, this.y + 0.4) + 1e-6 + (y - this.y)
      )
        return blocked()
    }
    this.x = x
    this.z = z
  }
  /** The plating from inside and outside, and the rail on top of it. */
  private shell(x: number, z: number, feet: number, head: number) {
    const margin = body.radius + 0.1
    const deck = deckAt(x)
    const inside = inboard(x, this.y + 0.5, z),
      before = inboard(this.x, this.y + 0.5, this.z)
    if (this.y > deck - 0.3) {
      const top = deck + rim(x, z)
      const now = inboard(x, deck, z),
        then = inboard(this.x, deck, this.z)
      if (feet >= top) return false
      // Standing at the rail, or dropping past it on the far side.
      return now > -margin && now < margin && abs(now) < abs(then) && now * then >= 0
    }
    if (x > breach.x0 && x < breach.x1 && z > 0 && this.y > breach.y0 && head < breach.y1 + 0.5) {
      const ledge = min(x - breach.x0, breach.x1 - x)
      if (ledge > body.radius || abs(inside) > margin) return false
    }
    if (before < 0) return inside > -margin && inside > before
    return inside < margin && inside < before
  }
}
/** Is this point in the breach, or already through it? */
export const throughBreach = (w: Walker) =>
  w.x > breach.x0 - 0.3 && w.x < breach.x1 + 0.3 && w.z > 0 && w.y < 1.2 && inboard(w.x, w.y + 0.5, w.z) < -0.15
export const wadeDepth = (x: number, z: number) => level.water - bedAt(x, z)
