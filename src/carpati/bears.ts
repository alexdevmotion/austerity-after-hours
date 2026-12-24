import { inPass } from '../carpati.ts'
import { vehicleFor } from '../fleet.ts'
import type { Actor, Physics } from '../physics.ts'
import type { Simulation } from '../simulation.ts'
import { angle, clamp, distance, local, type Point } from '../world.ts'
import { mountainInterior } from './places.ts'
import { arch, elevation, nearestPass, passAt, passDepth, passLength, terraces, tunnel } from './terrain.ts'
import { hash } from './terrain/field.ts'

/** Bears awake around the player at once. The dens hold hundreds more. */
export const packSize = 36
/** How far apart along each verge the dens are, in metres of road. */
const spacing = 14
const wake = 172
const rest = 214
/** A gallop just under Ilie's sprint. Jogging away is not enough. */
const gallop = 7.15
/** A swipe lands at this point of its animation, like a baton. */
const contact = 0.46
/** How many come at once. The rest keep browsing until there is room. */
const party = 7
const patience = 15
/** They smell a walker from much farther off than they notice a car. */
const scent = 56
const earshot = 32
const reach = 2.5
const stand = 1.95

export type Mood = 'roam' | 'warn' | 'charge' | 'flee'
type Den = Point & { id: number; quiet: number }
export type Bear = {
  actor: Actor
  /** Size and coat vary by den, so a returning bear looks the same. */
  den?: Den
  mood: Mood
  /** Simulation time at which the current mood began. */
  since: number
  until: number
  goal: Point
  slot: number
}

// Two inhabited yards keep their fences. Everywhere else is bear country.
const havens = [terraces.gate, terraces.village]
function padGap(p: Point, t: (typeof terraces)['gate']) {
  const dx = p.x - t.x,
    dz = p.z - t.z,
    c = Math.cos(t.yaw),
    s = Math.sin(t.yaw)
  const depth = -s * dx - c * dz
  return Math.max(Math.abs(dx * c - dz * s) - t.w / 2, -depth - 11.4, depth - t.d)
}
export const inHaven = (p: Point) => havens.some((t) => padGap(p, t) < 5)

/** The mountain is one surface in plan, so a bear on the ridge above would
 * otherwise walk straight through the rock and into the tunnel. */
const sheltered = (p: Point) => {
  const here = nearestPass(p.x, p.z)
  return here.distance < 7 && here.s > tunnel.start - 6 && here.s < tunnel.end + 6
}

/** The same dens every time, on dry ground clear of the road, the yards,
 * the dam and the tunnel. */
let colony: Den[] | undefined
export function dens() {
  if (colony) return colony
  colony = []
  let id = 0
  for (let s = 150; s < passLength - 90; s += spacing)
    for (const side of [-1, 1]) {
      id++
      const drift = (hash(id, 3) - 0.5) * spacing
      const at = s + drift
      if (at > arch.start - 24 && at < arch.end + 24) continue
      if (at > tunnel.start - 30 && at < tunnel.end + 30) continue
      const p = passAt(at, side * (19 + 44 * hash(id, 11) ** 1.4))
      if (!inPass(p) || passDepth(p.x, p.z) > -3) continue
      if (nearestPass(p.x, p.z).distance < 15) continue
      if (havens.some((t) => padGap(p, t) < 24) || Object.values(terraces).some((t) => padGap(p, t) < 6)) continue
      if (Math.abs(elevation(p.x + 1.5, p.z) - elevation(p.x - 1.5, p.z)) > 3) continue
      if (Math.abs(elevation(p.x, p.z + 1.5) - elevation(p.x, p.z - 1.5)) > 3) continue
      colony.push({ x: p.x, z: p.z, id, quiet: 0 })
    }
  return colony
}

/** Too steep to climb, or wet. Bears stop at the lip and roar instead. */
function passable(a: Point, yaw: number) {
  const x = a.x - Math.sin(yaw) * 1.8,
    z = a.z - Math.cos(yaw) * 1.8
  return passDepth(x, z) < -0.7 && Math.abs(elevation(x, z) - elevation(a.x, a.z)) < 3.4
}

/** Wild brown bears along the Transfăgărășan. They browse near their den,
 * rear up as a warning, then charge anyone on foot or in a slow car. */
export class Bears {
  readonly pack: Bear[]
  /** Set when a bear knocks Ilie out, and read once by his rescue. */
  private mauling = false
  private nextStrike = 0
  private nextRoar = 0
  private nextSnarl = 0
  private nextDisplay = 0
  private survey = 0
  private warned = false
  private settled = false
  private readonly seen = { x: 0, z: 0 }
  private nextProwl = 0

  constructor(private readonly space: Physics) {
    this.pack = Array.from({ length: packSize }, (_, slot) => {
      const actor = space.actor('bear')
      actor.active = false
      return { actor, mood: 'roam', since: 0, until: 0, goal: actor, slot }
    })
  }

  get awake() {
    return this.pack.filter((b) => b.actor.active)
  }
  /** Bears coming for the player. */
  get hunting() {
    return this.pack
      .filter((b) => b.actor.active && b.actor.hp > 0 && (b.mood === 'warn' || b.mood === 'charge'))
      .map((b) => b.actor)
  }

  reset() {
    for (const b of this.pack) {
      b.actor.active = false
      b.den = undefined
    }
    if (colony) for (const den of colony) den.quiet = 0
    this.nextStrike = this.nextDisplay = this.nextSnarl = this.nextRoar = this.nextProwl = this.survey = 0
    this.mauling = this.settled = false
  }

  /** One rescue per mauling. Everything nearby gives Ilie room to get up. */
  rescue(g: Simulation) {
    const mauled = this.mauling
    this.mauling = false
    for (const b of this.pack) if (b.actor.active && b.actor.hp > 0) this.turn(b, 'flee', g.time, 9)
    return mauled
  }
  struck(hero: Actor) {
    this.mauling = !hero.hp
  }

  /** A burst of light or a hard hit sends a bear back to its den. */
  scare(actor: Actor, time: number, seconds = 11) {
    const b = this.pack.find((o) => o.actor === actor)
    if (b) this.turn(b, 'flee', time, seconds)
  }
  /** Pain gives a bear away. It turns on whoever caused it. */
  provoke(actor: Actor, time: number) {
    const b = this.pack.find((o) => o.actor === actor)
    if (b && b.mood === 'roam') this.turn(b, 'charge', time, patience)
  }

  private turn(b: Bear, mood: Mood, time: number, seconds = 0) {
    b.mood = mood
    b.since = time
    b.until = time + seconds
    if (mood !== 'charge') b.actor.punch = 0
  }

  private stream(g: Simulation) {
    const p = g.player
    // A cable car or a rescue lands in a new valley, already populated.
    if (distance(p, this.seen) > 90) this.settled = false
    this.seen.x = p.x
    this.seen.z = p.z
    for (const b of this.pack) {
      const a = b.actor
      if (!a.active) continue
      const d = distance(a, p)
      if (d > rest || (a.dead && (d > 90 || (d > 25 && g.time > b.until)))) {
        if (a.dead && b.den) b.den.quiet = g.time + 75
        a.active = false
        b.den = undefined
      }
    }
    const taken = new Set(this.pack.map((b) => b.den))
    const near = dens()
      .filter((d) => !taken.has(d) && d.quiet <= g.time && distance(d, p) < wake)
      .sort((a, b) => distance(a, p) - distance(b, p))
    // Fill the whole valley on arrival. Later bears only walk in from afar.
    const closest = this.settled ? 74 : 27
    for (const den of near) {
      if (distance(den, p) < closest) continue
      const b = this.pack.find((o) => !o.actor.active)
      if (!b) break
      const yaw = hash(den.id, 29) * Math.PI * 2
      if (!this.space.canSpawn(b.actor, { ...den, yaw })) continue
      b.actor.reset({ ...den, yaw })
      b.den = den
      b.goal = den
      this.turn(b, 'roam', g.time, hash(den.id, 31) * 4)
    }
    this.settled = true
  }

  private roam(b: Bear, time: number, dt: number) {
    const a = b.actor,
      den = b.den!
    if (time > b.until) {
      // Browse in one spot, then amble to another within sight of the den.
      const n = Math.floor(time * 3.1) + b.slot * 17
      const turn = hash(n, den.id) * Math.PI * 2,
        d = 2 + 8 * hash(den.id, n)
      const goal = { x: den.x + Math.sin(turn) * d, z: den.z + Math.cos(turn) * d }
      if (nearestPass(goal.x, goal.z).distance > 11) b.goal = goal
      b.until = time + 5 + 9 * hash(n, 7)
    }
    const gap = distance(a, b.goal)
    this.move(a, b.goal, gap > 1.1 ? (gap > 16 ? 3.1 : 1.15) : 0, dt)
  }

  private move(a: Actor, goal: Point, speed: number, dt: number, away = false) {
    if (a.stunned || a.down || a.fall) {
      a.seek(0, 0, a.fall && !a.lift ? 21 : 9, dt)
      return
    }
    const want = Math.atan2(a.x - goal.x, a.z - goal.z) + (away ? Math.PI : 0)
    const delta = angle(want - a.yaw)
    // A quarter tonne cannot turn on the spot at a gallop.
    if (speed) a.yaw = angle(a.yaw + clamp(delta, -1, 1) * (speed > 3 ? 4.6 : 2.3) * dt)
    if (speed && !passable(a, a.yaw)) speed = 0
    const pace = speed * clamp(1.25 - Math.abs(delta) * 0.62, 0.18, 1)
    a.seek(-Math.sin(a.yaw) * pace, -Math.cos(a.yaw) * pace, speed ? 15 : 11, dt)
  }

  private face(a: Actor, p: Point, dt: number) {
    // Two metres of bear need room to swing. Shuffle back from a clinch.
    const back = distance(a, p) < 1.6 && !a.stunned && !a.down && !a.fall ? 1.9 : 0
    a.seek(Math.sin(a.yaw) * back, Math.cos(a.yaw) * back, 14, dt)
    if (!a.stunned && !a.down && !a.fall)
      a.yaw = angle(a.yaw + clamp(angle(Math.atan2(a.x - p.x, a.z - p.z) - a.yaw), -1, 1) * 6.5 * dt)
  }

  update(g: Simulation, dt: number) {
    if (!inPass(g.player)) {
      if (this.settled) this.reset()
      return
    }
    const time = g.time
    this.survey -= dt
    if (this.survey <= 0) {
      this.survey = 0.4
      this.stream(g)
    }
    const { driving } = g.state
    const prey = driving ? g.car : g.hero
    // Desks, cable cars, timed stages and the seconds after a rescue are safe.
    const quarry =
      g.grace <= 0 &&
      g.hero.hp > 0 &&
      !g.transfer &&
      !g.life.busy &&
      !g.life.indoors &&
      !g.life.mountain.rally &&
      !g.night.active &&
      !inHaven(prey) &&
      !sheltered(prey) &&
      !(prey.immersion > 0.3)
    const strikers = this.pack.filter((b) => b.actor.active && b.actor.punch).length
    let hunters = this.hunting.length
    // Nobody rests for long on foot. The next one picks up the trail.
    if (quarry && !driving && hunters < 3 && time > this.nextProwl) {
      this.nextProwl = time + 7
      let next: Bear | undefined,
        nearest = 125
      for (const b of this.pack) {
        const gap = distance(b.actor, prey)
        if (b.mood !== 'roam' || !b.actor.active || !b.actor.hp || gap > nearest) continue
        next = b
        nearest = gap
      }
      if (next) {
        hunters++
        this.turn(next, 'charge', time, patience + 14)
      }
    }
    for (const b of this.pack) {
      const a = b.actor
      if (!a.active) continue
      if (a.dead) {
        if (b.mood !== 'flee') this.turn(b, 'flee', time, 26)
        continue
      }
      if (a.stunned || a.down || a.fall) {
        a.punch = 0
        this.move(a, a, 0, dt)
        continue
      }
      // Measure to the bodywork, not to the middle of a lorry.
      const target = driving ? bodywork(g.car, a) : prey
      const gap = distance(a, target)
      if (b.mood === 'flee') {
        this.move(a, prey, 6.4, dt, true)
        if (time > b.until || (!quarry && gap > 60)) this.turn(b, 'roam', time)
        continue
      }
      if (a.hp < 24 && b.mood === 'charge' && !a.punch) {
        this.turn(b, 'flee', time, 8)
        continue
      }
      if (
        !quarry ||
        gap > (b.mood === 'roam' ? (driving ? earshot : scent) : driving ? 64 : 135) ||
        (b.den && distance(a, b.den) > 170)
      ) {
        if (b.mood !== 'roam') this.turn(b, 'roam', time)
        a.punch = 0
        this.roam(b, time, dt)
        continue
      }
      if (b.mood === 'roam') {
        // A fast car has gone before they are on their feet.
        if (hunters >= party || (driving && g.car.speed > 12)) {
          this.roam(b, time, dt)
          continue
        }
        hunters++
        this.turn(b, 'warn', time, 0.75 + 0.5 * hash(b.slot, Math.floor(time)))
        this.roar(g, a)
        if (!this.warned) {
          this.warned = true
          g.notice(driving ? 'Bears   /   Keep moving' : 'Bears!   /   7  Bow   ·   8  Bear spray', 4.5)
        }
      }
      if (b.mood === 'warn') {
        this.face(a, target, dt)
        if (time > b.until) this.turn(b, 'charge', time, patience)
        continue
      }
      if (a.punch) {
        const before = a.punch
        a.punch += dt * 1.24
        this.face(a, target, dt)
        if (before < contact && a.punch >= contact && gap < reach) this.strike(g, a, target)
        if (a.punch >= 1) a.punch = 0
        continue
      }
      if (gap < stand) {
        const facing = Math.abs(angle(Math.atan2(a.x - target.x, a.z - target.z) - a.yaw)) < 0.7
        if (facing && strikers < 3 && time > this.nextStrike && time > a.nextAttack && prey.lift < 0.9) {
          a.punch = 0.001
          this.nextStrike = time + 0.52
          a.nextAttack = time + 1.25 + 0.6 * hash(b.slot, Math.floor(time * 7))
          if (time > this.nextRoar) this.roar(g, a)
        } else this.face(a, target, dt)
        continue
      }
      // A cliff or a parapet is in the way. Leave the chase to another.
      if (time > b.until && gap > 5) {
        this.turn(b, 'flee', time, 7)
        continue
      }
      // A trailing bear breaks off to display within sight. The leader
      // never waits, even when only one bear is tracking a walker.
      if (
        !driving &&
        time > this.nextDisplay &&
        gap > 13 &&
        gap < 17 &&
        this.pack.some(
          (other) =>
            other.mood === 'charge' &&
            other.actor.active &&
            other.actor.hp > 0 &&
            !other.actor.stunned &&
            distance(other.actor, prey) < gap - 1
        )
      ) {
        this.nextDisplay = time + 12
        this.turn(b, 'warn', time, 1.06)
        this.face(a, target, dt)
        this.roar(g, a)
        continue
      }
      // Prowlers can skip the distant warning. Let the closest approach
      // cut through the pack once, without interrupting the gallop.
      if (gap < 13 && gap > 5 && time > this.nextSnarl) {
        this.nextSnarl = time + 3
        g.sound('bearSnarl', a)
      }
      // Spread around the player instead of queuing nose to tail.
      const flank = gap > 5 ? ((b.slot % 5) - 2) * Math.min(1.7, gap * 0.1) : 0
      const line = Math.atan2(a.x - target.x, a.z - target.z)
      this.move(
        a,
        { x: target.x + Math.cos(line) * flank, z: target.z - Math.sin(line) * flank },
        // Brake in time to stand over the player, not on them.
        Math.min(a.hp < 60 ? gallop * 0.86 : gallop, 1.2 + Math.sqrt(18 * Math.max(0, gap - stand))),
        dt
      )
    }
  }

  private roar(g: Simulation, a: Actor) {
    this.nextRoar = g.time + 2.2
    g.sound('bearRoar', a)
    g.panic(a, 16)
  }

  private strike(g: Simulation, a: Actor, at: Point) {
    g.sound('bearSwipe', a)
    if (!g.state.driving) return g.action.defend(16, a)
    const car = g.car
    g.damageVehicle(car, at, vehicleFor(car).heavy ? 0.045 : 0.115)
    g.events.push({ type: 'impact', kind: 'car', at: { x: at.x, z: at.z }, speed: 7 })
    car.shove(car.x - a.x, car.z - a.z, vehicleFor(car).heavy ? 0.12 : 0.85)
    g.shake = Math.max(g.shake, 0.09)
  }
}

/** The closest point on a chassis to someone standing outside it. */
function bodywork(car: Actor, from: Point): Point {
  const c = Math.cos(car.yaw),
    s = Math.sin(car.yaw)
  const dx = from.x - car.x,
    dz = from.z - car.z
  return local(car, clamp(dx * c - dz * s, -car.w / 2, car.w / 2), clamp(dx * s + dz * c, -car.d / 2, car.d / 2))
}
