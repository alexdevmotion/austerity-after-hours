import type { Hit, Struck } from './dynamics/contract.ts'
import {
  crumple,
  deepest,
  depthAt,
  loss,
  meeting,
  restitution,
  rubbing,
  sideOf,
  strength,
  Stroke,
  yielding,
  type Mass,
  type Side,
} from './dynamics/crash.ts'
import type { Actor } from './physics.ts'
import { clamp, type Point } from './world.ts'

/** What one blow leaves on one vehicle. */
export type Wound = { actor: Actor; side: Side; hit: Hit; lost: number }
export type Blow = {
  energy: number
  closing: number
  sliding: number
  struck: Struck
  /** A rub that goes on: no new crash, only paint and sparks. */
  rub: boolean
  wounds: Wound[]
}
export type Strike = { a: Actor; b: Actor; at: Point; normal: Point; speed: number; blow: Blow }

type Contact = {
  a: Actor
  b: Actor
  /** From a towards b, in the plane of the street. */
  nx: number
  nz: number
  /** Both ends of the touching stretch on each body, in body space. */
  pa: [Point, Point]
  pb: [Point, Point]
  stroke: Stroke | null
  /** More sections of the same wall, struck in the same instant. */
  others: Actor[]
}
type Rub = {
  a: Actor
  b: Actor
  at: Point
  nx: number
  nz: number
  wide: number
  energy: number
  slide: number
  since: number
  last: number
}

const rigid: Mass = { x: 0, z: 0, vx: 0, vz: 0, spin: 0, mass: 0, inertia: 1 }
export function massOf(a: Actor): Mass {
  if (a.kind === 'wall') return rigid
  const c = a.body.getWorldCenter(),
    v = a.body.getLinearVelocity()
  return {
    x: c.x,
    z: c.y,
    vx: v.x,
    vz: v.y,
    spin: a.body.getAngularVelocity(),
    mass: a.body.getMass(),
    inertia: a.body.isFixedRotation() ? 1e12 : a.body.getInertia(),
  }
}
export function impart(a: Actor, m: Mass) {
  if (!m.mass) return
  a.body.setLinearVelocity({ x: m.vx, y: m.vz })
  if (!a.body.isFixedRotation()) a.body.setAngularVelocity(m.spin)
}

/** What a driver would say they hit. */
export function struck(o: Actor): Struck {
  if (o.motor) return o.body.getMass() > 3500 ? 'truck' : 'car'
  if (o.person) return 'person'
  if (o.prop) return 'prop'
  const kind = o.scenery?.kind
  if (kind === 'tree' || o.material === 'tree') return 'tree'
  if (o.lamp !== undefined || kind === 'pole' || kind === 'signal' || kind === 'sign' || kind === 'bollard')
    return 'pole'
  if (kind) return 'prop'
  if (o.material === 'rail' || o.material === 'rock') return o.material
  if (o.material === 'gate') return 'rail'
  const slim = Math.max(o.w, o.d)
  if (slim < 1.3 && o.material === 'wood') return 'tree'
  return slim < 0.7 ? 'pole' : 'wall'
}
const local = (a: Actor, p: Point): Point => {
  const q = a.body.getLocalPoint({ x: p.x, y: p.z })
  return { x: q.x, z: q.y }
}
const world = (a: Actor, p: Point): Point => {
  const q = a.body.getWorldPoint({ x: p.x, y: p.z })
  return { x: q.x, z: q.y }
}
const middle = ([a, b]: [Point, Point]): Point => ({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 })
const span = ([a, b]: [Point, Point]) => Math.hypot(a.x - b.x, a.z - b.z)

/** Puts a contact on the outline of the sound body, in car space, and names
 * the panel it is driven into. (dx, dz) is the push in world space. */
function place(car: Actor, p: Point, dx: number, dz: number, wide: number) {
  const c = Math.cos(car.yaw),
    s = Math.sin(car.yaw)
  const ux = dx * c - dz * s,
    uz = dx * s + dz * c
  let x = clamp(p.x, -car.w / 2, car.w / 2),
    z = clamp(p.z, -car.d / 2, car.d / 2)
  const side = sideOf({ x, z, dx: ux, dz: uz }, car.w, car.d)
  if (side === 'front' || side === 'rear') {
    z = ((side === 'front' ? -1 : 1) * car.d) / 2
    // Keep the whole patch on the panel. A corner takes the blow as a corner.
    const room = Math.max(0, car.w / 2 - wide * 0.32)
    x = clamp(x, -room, room)
  } else x = ((side === 'left' ? -1 : 1) * car.w) / 2
  return { x, z, dx: ux, dz: uz, side }
}
const bumper = (car: Actor, other: Struck) =>
  other === 'truck' ? 0.78 : other === 'pole' || other === 'tree' ? 0.62 : car.height > 2.2 ? 0.75 : 0.52

/** Turns the solver's first touch into a crash with a duration, and long rubs
 * into scars. The solver never sees a pair while its metal is folding. */
export class Collisions {
  private live: Contact[] = []
  private fresh: Contact[] = []
  private rubs: Rub[] = []
  private readonly out: Strike[] = []

  reset() {
    this.live.length = this.fresh.length = this.rubs.length = this.out.length = 0
  }
  forget(a: Actor) {
    const other = (c: { a: Actor; b: Actor }) => c.a !== a && c.b !== a
    if (this.live.length) this.live = this.live.filter(other)
    if (this.fresh.length) this.fresh = this.fresh.filter(other)
    if (this.rubs.length) this.rubs = this.rubs.filter(other)
  }

  /** True while the pair is folding, so the solver must leave it alone. */
  holds(a: Actor, b: Actor) {
    for (const list of [this.live, this.fresh])
      for (const c of list)
        if (
          (c.a === a && (c.b === b || c.others.includes(b))) ||
          (c.a === b && (c.b === a || c.others.includes(a)))
        )
          return true
    return false
  }

  /** Called at the moment of touch, with both bodies in their touching pose.
   * Returns false where the solver should just bounce the pair. */
  begin(a: Actor, b: Actor, one: Point, two: Point, nx: number, nz: number) {
    // The first body is always a vehicle, and the normal points away from it.
    if (!a.motor) {
      ;[a, b] = [b, a]
      nx = -nx
      nz = -nz
    }
    if (!a.motor || !(b.motor || b.kind === 'wall')) return false
    const fixed = b.kind === 'wall'
    if (fixed) {
      const c = [...this.fresh, ...this.live].find(
        (c) => c.a === a && c.b.kind === 'wall' && c.nx * nx + c.nz * nz > 0.96 && struck(c.b) === struck(b)
      )
      if (c) {
        c.others.push(b)
        if (!c.stroke) {
          const ends = [...c.pa, local(a, one), local(a, two)]
          let best = -1
          for (let i = 0; i < 4; i++)
            for (let j = i + 1; j < 4; j++) {
              const gap = Math.hypot(ends[i].x - ends[j].x, ends[i].z - ends[j].z)
              if (gap <= best) continue
              best = gap
              c.pa = [ends[i], ends[j]]
              c.pb = [local(b, world(a, ends[i])), local(b, world(a, ends[j]))]
              c.b = b
            }
        }
        return true
      }
    }
    const ma = massOf(a),
      mb = massOf(b)
    const { closing, kn } = meeting(ma, mb, (one.x + two.x) / 2, (one.z + two.z) / 2, nx, nz)
    const light = fixed ? ma.mass : Math.min(ma.mass, mb.mass)
    if ((0.5 * closing * closing) / kn / light < 3.2) return false
    this.fresh.push({
      a,
      b,
      nx,
      nz,
      pa: [local(a, one), local(a, two)],
      pb: [local(b, one), local(b, two)],
      stroke: null,
      others: [],
    })
    return true
  }

  private open(c: Contact) {
    const { a, b, nx, nz } = c
    const pa = middle(c.pa),
      pb = middle(c.pb)
    const at = world(b, pb)
    const ma = massOf(a),
      mb = massOf(b)
    const { closing, sliding, kn, kt } = meeting(ma, mb, at.x, at.z, nx, nz)
    if (closing <= 0) return
    const kind = struck(b)
    const mu = rubbing[kind]
    // Sheet metal folds a hand's width beyond whatever presses on it.
    const slim = b.kind === 'wall' && Math.max(b.w, b.d) < 1.6
    const wide = clamp(slim ? Math.min(span(c.pa), Math.max(b.w, b.d)) + 0.36 : span(c.pa) + 0.12, 0.5, 2.4)
    const e = restitution(closing)
    const total = (0.5 * closing * closing * (1 - e * e)) / kn
    const press = ((1 + e) * closing) / kn
    const rub = clamp(sliding / kt, -mu * press, mu * press)
    const heat = Math.abs(rub * (sliding - 0.5 * rub * kt))
    const jx = press * nx - rub * nz,
      jz = press * nz + rub * nx
    const j = Math.hypot(jx, jz)
    const parts = [place(a, pa, -nx, -nz, wide)]
    if (b.motor) parts.push(place(b, pb, nx, nz, wide))
    const cars = b.motor ? [a, b] : [a]
    const shells = parts.map((p, i) => {
      const car = cars[i]
      return {
        side: p.side,
        strength: strength(car.body.getMass()),
        from: depthAt(car.damage.hits, p.side, p.x, p.z, car.w, car.d),
        limit: deepest(p.side, car.w, car.d),
      }
    })
    const folded = crumple(total * (1 - yielding[kind]), wide, shells[0], shells[1])
    // Glancing blows leave as much paint behind as they take metal.
    const scrape = Math.abs(sliding) / (Math.abs(sliding) + 2.2 * closing)
    let travel = 0
    const wounds = parts.map((p, i): Wound => {
      const car = cars[i],
        sign = i ? 1 : -1
      const c = Math.cos(car.yaw),
        s = Math.sin(car.yaw)
      const wx = (sign * jx) / j,
        wz = (sign * jz) / j
      const crush = folded.crush[i]
      travel += Math.max(0, crush - shells[i].from)
      const flank = p.side === 'left' || p.side === 'right'
      return {
        actor: car,
        side: p.side,
        lost: loss(folded.energy[i] + (0.1 * heat) / cars.length, car.body.getMass()) * (flank ? 0.9 : 1),
        hit: {
          x: p.x,
          y: bumper(car, i ? struck(a) : kind),
          z: p.z,
          dx: wx * c - wz * s,
          dz: wx * s + wz * c,
          crush,
          radius: wide / 2 + 0.12 + 0.3 * crush,
          scrape,
        },
      }
    })
    c.stroke = new Stroke(closing, Math.max(0.03, travel), mu, e)
    const heavy = b.motor && a.body.getMass() > b.body.getMass() ? struck(a) : kind
    return {
      a,
      b,
      at,
      normal: { x: nx, z: nz },
      speed: closing,
      blow: { energy: total + heat, closing, sliding: Math.abs(sliding), struck: heavy, rub: false, wounds },
    }
  }

  /** A blow that only the vehicle takes part in: a mast that sheared, or a
   * bear. The caller has already settled the velocities. */
  single(car: Actor, other: Actor, at: Point, nx: number, nz: number, energy: number, closing: number): Blow {
    const wide = clamp(Math.min(other.w, other.d) + 0.36, 0.5, car.w)
    const p = place(car, local(car, at), -nx, -nz, wide)
    const mass = car.body.getMass()
    const from = depthAt(car.damage.hits, p.side, p.x, p.z, car.w, car.d)
    const { crush } = crumple(energy, wide, {
      side: p.side,
      strength: strength(mass),
      from,
      limit: deepest(p.side, car.w, car.d),
    })
    const kind = struck(other)
    const hit = {
      x: p.x,
      y: bumper(car, kind),
      z: p.z,
      dx: p.dx,
      dz: p.dz,
      crush: crush[0],
      radius: wide / 2 + 0.12 + 0.3 * crush[0],
      scrape: 0,
    }
    return {
      energy,
      closing,
      sliding: 0,
      struck: kind,
      rub: false,
      wounds: [{ actor: car, side: p.side, hit, lost: loss(energy, mass) }],
    }
  }

  /** Before the solver moves anything: one more slice of every live crash. */
  advance(dt: number) {
    if (!this.live.length) return
    for (const c of this.live) {
      const { a, b, nx, nz, stroke } = c
      // A gate that has been rammed still has to be driven through.
      if (!a.active || (b.motor && !b.active)) {
        stroke!.done = true
        continue
      }
      const pa = world(a, middle(c.pa)),
        pb = world(b, middle(c.pb))
      // One of them has been towed, respawned or reset in the middle of it.
      if (Math.hypot(pa.x - pb.x, pa.z - pb.z) > 4) {
        stroke!.done = true
        continue
      }
      const travel = (pa.x - pb.x) * nx + (pa.z - pb.z) * nz
      const ma = massOf(a),
        mb = massOf(b)
      stroke!.step(ma, mb, (pa.x + pb.x) / 2, (pa.z + pb.z) / 2, nx, nz, travel, dt)
      impart(a, ma)
      impart(b, mb)
    }
    this.live = this.live.filter((c) => !c.stroke!.done)
  }

  /** Friction as the solver applied it, summed over a tenth of a second. */
  scrape(a: Actor, b: Actor, one: Point, two: Point, nx: number, nz: number, rub: number, time: number) {
    if (!a.motor) {
      ;[a, b] = [b, a]
      nx = -nx
      nz = -nz
    }
    if (!a.motor || !(b.motor || b.kind === 'wall') || !rub) return
    const at = { x: (one.x + two.x) / 2, z: (one.z + two.z) / 2 }
    const { sliding } = meeting(massOf(a), massOf(b), at.x, at.z, nx, nz)
    const slide = Math.abs(sliding)
    if (slide < 2.4) return
    let r = this.rubs.find(
      (r) => r.a === a && (r.b === b || (r.b.kind === 'wall' && b.kind === 'wall')) && r.nx * nx + r.nz * nz > 0.9
    )
    if (!r) {
      r = { a, b, at, nx, nz, wide: 0, energy: 0, slide, since: time, last: time }
      this.rubs.push(r)
    }
    r.b = b
    r.at = at
    r.nx = nx
    r.nz = nz
    r.wide = Math.max(r.wide, Math.hypot(one.x - two.x, one.z - two.z))
    r.energy += rub * slide
    r.slide = slide
    r.last = time
  }

  /** Everything that began, or went on rubbing, during the last step. */
  report(time: number): readonly Strike[] {
    const { out } = this
    out.length = 0
    if (this.fresh.length) {
      const fresh = this.fresh
      this.fresh = []
      for (const c of fresh) {
        const strike = this.open(c)
        if (!strike) continue
        this.live.push(c)
        out.push(strike)
      }
    }
    for (let i = this.rubs.length - 1; i >= 0; i--) {
      const r = this.rubs[i]
      if (time - r.last > 0.09) {
        this.rubs.splice(i, 1)
        continue
      }
      if (time - r.since < 0.1 || r.energy < 120) continue
      const kind = struck(r.b)
      const cars = r.b.motor ? [r.a, r.b] : [r.a]
      out.push({
        a: r.a,
        b: r.b,
        at: r.at,
        normal: { x: r.nx, z: r.nz },
        speed: 0,
        blow: {
          energy: r.energy,
          closing: 0,
          sliding: r.slide,
          struck: kind,
          rub: true,
          wounds: cars.map((car, k) => {
            const sign = k ? 1 : -1
            const p = place(car, local(car, r.at), sign * r.nx, sign * r.nz, 0.3)
            return {
              actor: car,
              side: p.side,
              lost: (0.05 * r.energy) / cars.length / car.body.getMass(),
              hit: {
                x: p.x,
                y: bumper(car, kind),
                z: p.z,
                dx: p.dx,
                dz: p.dz,
                crush: Math.min(0.035, 0.008 + r.energy / 4e5),
                radius: r.wide / 2 + 0.22,
                scrape: 1,
              },
            }
          }),
        },
      })
      r.energy = r.wide = 0
      r.since = time
    }
    return out
  }
}
