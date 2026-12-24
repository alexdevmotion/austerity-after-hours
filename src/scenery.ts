import { impart, massOf } from './collisions.ts'
import { exchange, meeting } from './dynamics/crash.ts'
import type { Actor, Impact } from './physics.ts'
import { clamp, type Point, type PropKind, type Scenery } from './world.ts'

// Closing speed at which a 1 t car shears the anchors (the energy is the same
// for every vehicle), fraction of speed carried through by the loose weight,
// share of the energy that bends the car and the number of hand strikes.
const materials = {
  tree: [6.8, 0.78, 0.85, 6],
  pole: [5.4, 0.86, 0.75, 4],
  signal: [5.7, 0.84, 0.75, 5],
  bench: [3.1, 0.9, 0.5, 2],
  shelter: [4.1, 0.81, 0.45, 3],
  bin: [1.35, 0.97, 0.3, 1],
  fence: [2.4, 0.92, 0.4, 2],
  barrier: [6.2, 0.75, 0.7, 5],
  wreck: [6.9, 0.69, 0.6, 6],
  rubble: [3.8, 0.83, 0.6, 3],
  stall: [3.9, 0.83, 0.35, 3],
  barrel: [1.85, 0.95, 0.5, 1],
  rail: [3.6, 0.9, 0.6, 3],
  sign: [1.6, 0.97, 0.4, 1],
  planter: [5.3, 0.81, 0.85, 4],
  cabinet: [3.5, 0.85, 0.55, 3],
  bollard: [3.6, 0.91, 0.8, 2],
  glass: [1.5, 0.95, 0.2, 1],
  monument: [8.6, 0.7, 0.95, 8],
  crate: [1.5, 0.96, 0.4, 1],
} satisfies Record<PropKind, number[]>

export type Broken = Scenery &
  Point & {
    at: number
    floor: number
    dx: number
    dz: number
    speed: number
    height: number
    slide: number
    side: number
    duration: number
    /** Joules that bent the vehicle rather than the prop. */
    absorbed: number
  }
type Joint = {
  prop: Scenery
  bases: Actor[]
  strain: number
  contact: number
  last: number
}

export function equipment(id: string) {
  return (
    id === 'tvr' ||
    id === 'meter' ||
    id === 'projector' ||
    id === 'queue:ticket' ||
    id === 'reception' ||
    id.startsWith('job:') ||
    id.startsWith('relay:')
  )
}

// Choose the shortest deflection that lets a falling trunk or mast lie
// alongside a facade. Run the sweep once at detachment, never per frame.
function landing(base: Actor, part: Broken, upright: boolean) {
  const { x, z, dx, dz, side, slide, height, kind } = part
  const world = base.body.getWorld()
  const reach = upright
    ? height + (kind === 'tree' ? 2.4 : kind === 'signal' ? 1.5 : 0.45)
    : 0.5 * Math.min(base.w, base.d)
  const length = reach + slide + 0.2
  const turn = side < 0 ? -1 : 1
  let best = -Infinity
  for (let i = 0; i <= (upright ? 12 : 0); i++) {
    const theta = (Math.ceil(i / 2) * (i % 2 ? turn : -turn) * Math.PI) / 8
    const s = Math.sin(theta),
      c = Math.cos(theta)
    const vx = dx * c + dz * s,
      vz = dz * c - dx * s
    const across = side * Math.max(0, c)
    let free = length
    world.rayCast(
      { x, y: z },
      { x: x + vx * length + vz * across, y: z + vz * length - vx * across },
      (fixture, _p, _n, fraction) => {
        const a = (fixture.getUserData() ?? fixture.getBody().getUserData()) as Actor
        if (
          a.kind !== 'wall' ||
          a.scenery ||
          a.material === 'stair' ||
          a.top <= base.lift ||
          (a.floor !== -1 && a.floor !== base.floor)
        )
          return -1
        free = fraction * length
        return fraction
      }
    )
    if (!i && free === length) return
    const score = Math.min(reach, free) * 2 + Math.max(0, free - reach) * 0.42 - Math.abs(theta) * 1.6
    if (score > best) {
      best = score
      part.dx = vx
      part.dz = vz
      part.slide = clamp(free - reach - 0.2, 0, slide)
      part.side = across
    }
    if (free === length) return
  }
}

/** One joint per assembly, even on a shelter with a dozen contact shapes.
 * A joint can give way in pre-solve. Disable its contacts immediately and
 * detach fixtures after Planck unlocks the world, once per assembly. */
export class SceneryField {
  readonly broken = new Map<string, Broken>()
  readonly joints = new Map<string, Joint>()
  private pending: Joint[] = []
  revision = 0

  attach(a: Actor, prop: Scenery) {
    a.scenery = prop
    let joint = this.joints.get(prop.id)
    if (!joint) {
      joint = { prop, bases: [], strain: 0, contact: 0, last: -Infinity }
      this.joints.set(prop.id, joint)
    }
    joint.bases.push(a)
  }

  reset() {
    this.pending.length = 0
    for (const [id, j] of this.joints) {
      j.strain = j.contact = 0
      j.last = -Infinity
      if (this.broken.has(id)) for (const a of j.bases) a.active = true
    }
    this.broken.clear()
    this.revision++
  }

  restore(id: string) {
    if (!this.broken.delete(id)) return
    const j = this.joints.get(id)!
    j.strain = j.contact = 0
    j.last = -Infinity
    for (const a of j.bases) a.active = true
    this.revision++
  }

  private shear(j: Joint, at: number, dx: number, dz: number, speed: number, vehicle?: Actor) {
    const { id, kind } = j.prop
    const first = j.bases[0]
    const len = Math.hypot(dx, dz) || 1
    dx /= len
    dz /= len
    let x = 0,
      z = 0,
      height = 0
    for (const a of j.bases) {
      x += a.x
      z += a.z
      height = Math.max(height, a.height)
    }
    x /= j.bases.length
    z /= j.bases.length
    const bolted =
      kind === 'tree' || kind === 'signal' || kind === 'pole' || kind === 'monument' || kind === 'sign'
    const lamp = first.lamp !== undefined
    // Bins, crates and drums keep most of the speed they are given and tumble
    // on for longer. Concrete and scrap grind to a halt, and masts just topple.
    const loose = equipment(id) ? 0 : clamp((materials[kind][1] - 0.86) / 0.1, bolted ? 0 : -1, 1)
    const duration = lamp
      ? clamp(1.34 - speed * 0.031, 0.56, 1.18)
      : clamp(0.47 + Math.sqrt(height) * 0.22 - speed * 0.013, 0.43, 1.42) * (1 + 0.6 * Math.max(0, loose))
    const slide = lamp
      ? speed * duration * 0.62
      : clamp(
          speed * duration * (bolted ? 0.36 : kind === 'wreck' ? 0.29 : 0.33) * (1 + 0.45 * Math.min(0, loose)),
          0.26,
          equipment(id) ? 1.05 : bolted ? 11 : 8
        )
    const offset = vehicle ? (x - vehicle.x) * dz - (z - vehicle.z) * dx : 0
    const side =
      vehicle && !equipment(id)
        ? (offset > 0 ? 1 : -1) * Math.max(0, vehicle.w * 0.5 + 0.28 - Math.abs(offset))
        : 0
    const part: Broken = {
      id,
      kind,
      x,
      z,
      at,
      dx,
      dz,
      speed,
      height,
      slide,
      side,
      duration,
      floor: Math.max(0, first.floor) * 5.1 + first.lift,
      absorbed: 0,
    }
    landing(first, part, bolted)
    this.broken.set(id, part)
    this.pending.push(j)
    this.revision++
    return part
  }

  strike(a: Actor, at: number, dx: number, dz: number, power: number) {
    if (!a.scenery || !a.active) return
    const j = this.joints.get(a.scenery.id)!
    j.strain += power / materials[j.prop.kind][3]
    if (j.strain < 0.99999) return
    const part = this.shear(j, at, dx, dz, power > 1 ? 8 : 4)
    this.commit()
    return part
  }

  contact(hit: Impact, time: number) {
    const { a, b, speed, normal } = hit
    const base = a.scenery ? a : b,
      mover = base === a ? b : a
    if (!base.scenery || !mover.motor) return
    const j = this.joints.get(base.scenery.id)!
    const [rated, carry] = materials[j.prop.kind]
    const mass = Math.sqrt(1000 / Math.max(100, mover.body.getMass()))
    const threshold =
      base.lamp === undefined ? Math.max(rated * 0.4, rated * mass) : Math.max(3.7, Math.sqrt(42) * mass)
    // Count sustained engine pressure at a standstill, but never a parked
    // vehicle resting against a support or two contacts on the same step.
    const fresh = time > j.last
    if (fresh) {
      if (time - j.last > 0.12) j.contact = 0
      if (speed > 0.04) j.contact += Math.min(0.2, speed) * 0.48
      j.last = time
    }
    const ratio = speed / threshold
    if (ratio < 1 && j.contact < threshold && (!fresh || j.strain + ratio * ratio < 0.9999)) {
      if (fresh && ratio > 0.28) j.strain += ratio * ratio * 0.62
      return
    }
    const sign = mover === a ? 1 : -1
    const dx = normal.x * sign,
      dz = normal.z * sign
    const part = this.shear(j, time, dx, dz, speed, mover)
    // Take only what the anchors absorbed and the loose weight carries off,
    // at the point of contact, so clipping a post turns the car about it. The
    // solver still resolves an adjacent building or another car this step.
    const body = massOf(mover),
      still = massOf(base)
    const { closing, kn } = meeting(body, still, hit.at.x, hit.at.z, dx, dz)
    const vn = Math.max(0, closing)
    const left = Math.max(0, vn * vn - threshold * threshold)
    const after = Math.sqrt(left) * (1 - (1 - carry) * Math.min(1, mass))
    const push = (vn - after) / kn
    exchange(body, still, hit.at.x, hit.at.z, push * dx, push * dz)
    impart(mover, body)
    part.absorbed = ((0.5 * (vn * vn - left)) / kn) * materials[j.prop.kind][2]
    return part
  }
  commit() {
    for (const j of this.pending) for (const a of j.bases) a.active = false
    this.pending.length = 0
  }
}
