import { AABB, Body, Box as Rect, Circle, Transform, Vec2, World, testOverlap, type Fixture } from 'planck'
import { Collisions, impart, massOf, struck, type Blow } from './collisions.ts'
import type { Wounds } from './dynamics/contract.ts'
import { columns, outline, restitution, rubbing, scrub } from './dynamics/crash.ts'
import { doorSpace, vehicleFor, vehicles } from './fleet.ts'
import { shotProfile } from './models/vehicles/shot-profile.ts'
import { type Fall, updateFall } from './streets/fall.ts'
import { angle, clamp, forward, type Point, type Box, type Pose, type Scenery } from './world.ts'
import { SceneryField, type Broken } from './scenery.ts'
import { drySite, Water } from './water.ts'

export const panels = (): Wounds => ({ front: 0, rear: 0, left: 0, right: 0 })
export type Damage = Wounds
export const chassis = {
  dacia: [1.76, 4.42, 1.46, 995],
  car: [1.78, 4.46, 1.5, 1160],
  van: [2.12, 5.04, 2.43, 2100],
  tram: [2.56, 13.64, 3.2, 17000],
} as const
export type Motor = keyof typeof chassis
export type Role = 'hero' | 'walker' | 'friend' | 'inspector' | 'bear'
export type Cargo = 'drum' | 'cone' | 'crate' | 'fence'
export const cargo = {
  drum: [0.61, 0.61, 0.91, 48],
  cone: [0.38, 0.38, 0.71, 5],
  crate: [0.85, 0.72, 0.76, 32],
  fence: [2.05, 0.42, 1.03, 64],
} as const
/** A grown brown bear on all fours. */
const bruin = [1.24, 1.24, 1.32, 265] as const
/** Everyone who comes at the player on foot. They share the lock-on, the
 * guard cue and the threat bar. */
export const hostile = (a: { kind: string }) => a.kind === 'inspector' || a.kind === 'bear'
const shapeOf = (w: number, d: number, round: boolean) => (round ? new Circle(w / 2) : new Rect(w / 2, d / 2))
const plane = (p: Point) => new Vec2(p.x, p.z)
const vec = (x: number, z: number) => new Vec2(x, z)
const empty = () => ({ x: 0, z: 0, yaw: 0 })
const wild = (a: { kind: string; material: string; scenery?: unknown }) =>
  a.kind === 'wall' && !a.scenery && (a.material === 'tree' || a.material === 'rock')
/** Dry road under tyres that are locked or dragged sideways, m/s². */
const tread = 7.2

/** Maps Three's horizontal (X,Z) plane onto Planck's (X,Y). Rotation signs are opposite. */
export class Actor implements Pose {
  body: Body
  fixture: Fixture
  private attached = true
  private grouped = false
  private opening: { fixture: Fixture; x: number; z: number; w: number; d: number } | null = null
  get openDoor() {
    return this.opening
  }
  reserved = false
  // The home Dacia never belongs to the traffic pool. At its doors it
  // still needs the same space as a car claimed from passing traffic.
  get claimed() {
    return this.reserved || this.kind === 'dacia'
  }
  motor: boolean
  person: boolean
  prop: boolean
  round: boolean
  tumble: { age: number; duration: number; spin: number; tilt: number; turns: number } | null = null
  lift = 0
  reaction = 0
  stunned = 0
  fallen = 0
  down = 0
  fall?: Fall
  drop = 0
  panic = 0
  punch = 0
  nextAttack = 0
  hp = 100
  damage = panels()
  /** Seconds a driver needs before taking the wheel again. Until then the
   * wheels are locked and the car slides where the blow sent it. */
  adrift = 0
  /** Beyond driving. Others may pass it, and it leaves once nobody looks. */
  wreck = false
  hazards = false
  /** Nobody is going to drive it any further. */
  get disabled() {
    return !this.hp || this.wreck
  }
  /** The full footprint, whatever is left of the metal. */
  readonly footprint: Rect | null
  private crushed: Wounds['hits']
  private folds: Fixture[] = []
  private weight?: { mass: number; center: Vec2; I: number }
  material: string
  lamp?: number
  scenery?: Scenery
  immersion = 0
  x = 0
  z = 0
  yaw = 0
  constructor(
    world: World,
    readonly kind: Role | Motor | Cargo | 'ball' | 'wall',
    readonly w: number,
    public d: number,
    public height: number,
    mass: number,
    p: Pose,
    public floor = 0,
    readonly style = 0,
    ground?: Body
  ) {
    this.motor = kind in chassis
    this.prop = kind in cargo || kind === 'ball'
    this.person = !this.motor && !this.prop && kind !== 'wall'
    this.round = this.person || kind === 'drum' || kind === 'cone' || kind === 'ball'
    this.material = this.person ? 'person' : kind
    this.x = p.x
    this.z = p.z
    this.yaw = p.yaw
    this.footprint = this.motor ? new Rect(w / 2, d / 2) : null
    if (ground && kind === 'wall') {
      this.body = ground
      this.grouped = true
      this.fixture = this.mount()
      return
    }
    this.body = world.createBody({
      type: mass ? 'dynamic' : 'static',
      position: plane(p),
      angle: -p.yaw,
      fixedRotation: this.person || kind === 'tram',
      bullet: this.motor || kind === 'hero',
      angularDamping: this.prop ? 3.2 : 1.45,
      linearDamping: kind === 'ball' ? 1.15 : this.prop ? 2.5 : 0,
      userData: this,
    })
    this.fixture = this.body.createFixture(shapeOf(w, d, this.round), {
      density: mass / (this.round ? (Math.PI * w * w) / 4 : w * d),
      friction: this.person ? 0.015 : this.prop ? 0.44 : 0.28,
      restitution: this.motor ? 0.18 : kind === 'ball' ? 0.72 : this.prop ? 0.24 : 0,
    })
    if (this.motor) {
      this.weight = { mass: 0, center: new Vec2(0, 0), I: 0 }
      this.body.getMassData(this.weight)
    }
  }
  private mount() {
    const shape = new Rect(this.w / 2, this.d / 2, this.body.getLocalPoint(plane(this)), -this.yaw)
    return this.body.createFixture(shape, { friction: 0.28, userData: this })
  }
  /** A sunbather covers the length of a towel until they get up. Keep
   * the same mass and velocity when changing between the two footprints. */
  recline(on: boolean) {
    if (!this.person || this.round === !on) return
    const mass = this.body.getMass()
    this.body.destroyFixture(this.fixture)
    this.round = !on
    this.d = on ? 1.62 : this.w
    this.height = on ? 0.77 : 1.81
    if (on) this.body.setAngle(-this.yaw)
    this.fixture = this.body.createFixture(shapeOf(this.w, this.d, this.round), {
      density: mass / (on ? this.w * this.d : (Math.PI * this.w * this.w) / 4),
      friction: 0.015,
    })
  }
  /** Fits the solid outline to the dents, so a folded nose rests against the
   * wall that folded it. Mass and inertia stay those of the whole car. */
  private reshape() {
    this.crushed = this.damage.hits
    const cut = outline(this.crushed, this.w, this.d)
    if (!cut && !this.folds.length) return
    const { body, w, d } = this
    const friction = this.fixture.getFriction(),
      restitution = this.fixture.getRestitution()
    for (const f of this.folds) body.destroyFixture(f)
    this.folds = []
    body.destroyFixture(this.fixture)
    const block = (x0: number, x1: number, z0: number, z1: number) =>
      body.createFixture(new Rect((x1 - x0) / 2, (z1 - z0) / 2, vec((x0 + x1) / 2, (z0 + z1) / 2), 0), {
        friction,
        restitution,
        density: 0,
      })
    const most = (list?: number[]) => (list ? Math.max(...list) : 0)
    const left = -w / 2 + most(cut?.left),
      right = w / 2 - most(cut?.right),
      front = -d / 2 + most(cut?.front),
      rear = d / 2 - most(cut?.rear)
    this.fixture = block(left, right, front, rear)
    // Whatever still stands in front of the deepest dent, in strips.
    const strips = (
      depths: number[],
      from: number,
      to: number,
      put: (a: number, b: number, depth: number) => void
    ) => {
      const size = (to - from) / columns
      for (let i = 0; i < columns;) {
        let j = i + 1
        while (j < columns && Math.abs(depths[j] - depths[i]) < 0.02) j++
        put(from + i * size, from + j * size, depths[i])
        i = j
      }
    }
    const strip = (x0: number, x1: number, z0: number, z1: number) => {
      if (x1 - x0 > 0.03 && z1 - z0 > 0.03) this.folds.push(block(x0, x1, z0, z1))
    }
    if (cut) {
      strips(cut.front, -w / 2, w / 2, (a, b, t) => strip(a, b, -d / 2 + t, front))
      strips(cut.rear, -w / 2, w / 2, (a, b, t) => strip(a, b, rear, d / 2 - t))
      strips(cut.left, front, rear, (a, b, t) => strip(-w / 2 + t, left, a, b))
      strips(cut.right, front, rear, (a, b, t) => strip(right, w / 2 - t, a, b))
    }
    this.weigh()
  }
  /** Changing any fixture makes the solver weigh the body again from its
   * outline. A vehicle keeps the mass of the sound one. */
  private weigh() {
    if (this.weight) this.body.setMassData(this.weight)
  }
  /** Locked wheels over dry road, until the car stands still. */
  skid(dt: number, grip = 1) {
    const m = massOf(this)
    if (!m.vx && !m.vz && !m.spin) return
    const { wheelbase } = vehicleFor(this)
    scrub(m, this.yaw, Math.min(wheelbase, this.d * 0.66), this.w * 0.84, tread * grip, dt)
    impart(this, m)
  }
  /** A blow takes the wheel out of the driver's hands. */
  reel(seconds: number) {
    if (this.motor && this.kind !== 'tram') this.adrift = Math.max(this.adrift, seconds)
  }
  get active() {
    return this.grouped ? this.attached : this.body.isActive()
  }
  set active(on: boolean) {
    if (on === this.active) return
    if (!this.grouped) {
      this.body.setActive(on)
      return
    }
    // Break only this fixture. The other walls in the same cell keep
    // their contacts and retain their place in the broad phase.
    if (on) this.fixture = this.mount()
    else this.body.destroyFixture(this.fixture)
    this.attached = on
  }
  get top() {
    return this.lift + this.height * (1 - this.down * 0.77)
  }
  /** Only a new spawn can return a defeated NPC to play. Ilie and the
   * boxing rounds have their own explicit recovery and reset sequences. */
  get dead() {
    return this.hp <= 0 && this.person && this.kind !== 'hero'
  }
  injure(damage: number) {
    // Story contacts and shopkeepers can stagger, but must remain available.
    // Thick fur, fat and muscle take the edge off everything short of a bonnet.
    if (this.kind === 'bear') damage *= 0.55
    this.hp = Math.max(this.kind === 'friend' ? 1 : 0, this.hp - damage)
  }
  /** Shared by the chassis, its occupants and people wading on foot. */
  get sink() {
    return this.immersion * (this.person ? 0.96 : Math.min(1, this.height * 0.48))
  }
  get velocity() {
    return this.body.getLinearVelocity()
  }
  get speed() {
    return this.velocity.length()
  }
  get longitudinal() {
    const d = forward(this.yaw, 1),
      v = this.velocity
    return d.x * v.x + d.z * v.y
  }
  place(p: Point & { yaw?: number }, floor = this.floor) {
    if (this.grouped) throw new Error('A fixed city fixture cannot move independently')
    this.immersion = 0
    this.floor = floor
    this.x = p.x
    this.z = p.z
    this.yaw = p.yaw ?? this.yaw
    this.body.setTransform(plane(p), -this.yaw)
    this.body.setLinearVelocity(Vec2.zero())
    this.body.setAngularVelocity(0)
    this.body.setAwake(true)
  }
  // Reserve the combined swept volume of the door and the leaning occupant.
  // This light fixture belongs to the chassis, so pedestrians go around them
  // and a side impact can still push the whole car during the animation.
  protectDoor(side: number, pair = false) {
    if (this.opening) {
      this.body.destroyFixture(this.opening.fixture)
      this.weigh()
    }
    this.opening = null
    if (!side) return
    const b = doorSpace(this, pair)
    const x = side * b.x,
      w = b.w - 0.02
    const fixture = this.body.createFixture(new Rect(w / 2, b.d / 2, vec(x, b.z), 0), {
      friction: 0.15,
      restitution: 0.12,
      density: 0,
    })
    this.opening = { fixture, x, z: b.z, w, d: b.d }
  }
  reset(p: Pose = empty()) {
    if (this.opening) this.protectDoor(0)
    if (this.tumble) {
      this.tumble = null
      this.propShape(true)
    }
    this.active = true
    this.reserved = false
    this.fall = undefined
    this.drop = 0
    this.place(p)
    this.stunned =
      this.panic =
      this.fallen =
      this.reaction =
      this.down =
      this.punch =
      this.nextAttack =
      this.lift =
        0
    this.hp = 100
    this.adrift = 0
    this.wreck = this.hazards = false
    this.damage = panels()
    if (this.motor) this.reshape()
  }
  sync() {
    const p = this.body.getPosition()
    this.x = p.x
    this.z = p.y
    if (!this.person) this.yaw = angle(-this.body.getAngle())
  }
  tick(dt: number) {
    if (this.motor) {
      if (this.damage.hits !== this.crushed) this.reshape()
      // Nobody steers a car that is still spinning.
      if (this.adrift) {
        const moving = this.speed > 0.01 || Math.abs(this.body.getAngularVelocity()) > 0.01
        this.adrift = Math.max(moving ? 0.05 : 0, this.adrift - dt)
      }
    }
    if (this.tumble) this.roll(dt)
    this.reaction = Math.max(0, this.reaction - 3.1 * dt)
    this.panic = Math.max(0, this.panic - dt)
    this.stunned = Math.max(0, this.stunned - dt)
    this.fallen = Math.max(0, this.fallen - dt)
    this.down = clamp(this.down + (this.dead || this.fallen > 0 ? 3.9 : -1.85) * dt, 0, 1)
    if (this.dead) {
      // No walking controller will brake the final impulse. A fast
      // impact loses speed in the air, then scrubs off on the pavement.
      const speed = this.speed
      if (speed) this.seek(0, 0, this.lift ? Math.max(8, speed) : Math.max(21, speed * 4), dt)
    }
  }
  private propShape(upright: boolean) {
    const [, d, h, mass] = cargo[this.kind as Cargo]
    this.body.destroyFixture(this.fixture)
    this.round = upright
    this.d = upright ? d : h
    this.height = upright ? h : this.w
    const area = upright ? Math.PI * this.w * this.w * 0.25 : this.w * this.d
    this.fixture = this.body.createFixture(shapeOf(this.w, this.d, upright), {
      density: mass / area,
      friction: upright ? 0.44 : 0.37,
      restitution: 0.24,
    })
  }
  topple(speed: number) {
    if (this.tumble || !(this.kind === 'drum' || this.kind === 'cone')) return
    const drum = this.kind === 'drum'
    if (speed < (drum ? 4.5 : 2.1)) return
    const v = this.velocity
    this.yaw = Math.atan2(v.x, v.y) + (drum ? Math.PI * 0.5 : 0)
    this.body.setAngle(-this.yaw)
    this.tumble = {
      age: 0,
      duration: clamp(0.24 + speed * (drum ? 0.013 : 0.024), 0.34, 0.83),
      spin: 0,
      tilt: 0,
      turns: drum || speed < 9 ? 0 : speed > 22 ? 2 : 1,
    }
  }
  private roll(dt: number) {
    const a = this.tumble!,
      h = cargo[this.kind as Cargo][2]
    if (a.age < a.duration) {
      a.age = Math.min(a.duration, a.age + dt)
      const t = a.age / a.duration
      a.tilt = (Math.PI * 0.5 + a.turns * Math.PI * 2) * t
      this.lift = 4.905 * a.age * (a.duration - a.age)
      this.height = Math.abs(Math.cos(a.tilt)) * h + Math.abs(Math.sin(a.tilt)) * this.w
      // The centre falls onto its long side. Exchange the footprint after
      // the contact solver releases the world, preserving mass and velocity.
      if (a.age === a.duration) this.propShape(false)
    }
    if (this.kind === 'drum') {
      const across = this.velocity.x * Math.cos(this.yaw) - this.velocity.y * Math.sin(this.yaw)
      a.spin -= (across * dt * 2) / this.w
    }
  }
  // Limit motor force, preserving impulses such as getting shoved or sideswiped.
  seek(vx: number, vz: number, accel: number, dt: number) {
    const v = this.velocity
    const a = clamp((accel * dt) / (Math.hypot(vx - v.x, vz - v.y) || 1), 0, 1)
    this.body.setLinearVelocity(vec(v.x + (vx - v.x) * a, v.y + (vz - v.y) * a))
  }
  walk(yaw: number, speed: number, dt: number, facing = yaw, grounded = this.lift === 0) {
    if (this.dead || this.fall?.rolling) return
    if (this.stunned || this.down || this.fall) {
      this.seek(0, 0, this.fall ? (this.lift > 0 ? 8 : 21) : 13, dt)
      return
    }
    const v = forward(yaw, speed)
    this.seek(v.x, v.z, grounded ? (speed ? 40 : 52) : 12, dt)
    this.yaw += angle(facing - this.yaw) * (1 - Math.exp(-dt * 17))
    this.yaw = angle(this.yaw)
  }
  shove(dx: number, dz: number, force: number) {
    const k = (force * this.body.getMass()) / (Math.hypot(dx, dz) || 1)
    this.body.applyLinearImpulse(vec(dx * k, dz * k), this.body.getWorldCenter(), true)
  }
  dent(point: Point, amount: number) {
    const p = this.body.getLocalPoint(plane(point))
    const panel =
      Math.abs(p.x / this.w) > Math.abs(p.y / this.d) ? (p.x < 0 ? 'left' : 'right') : p.y < 0 ? 'front' : 'rear'
    this.damage[panel] = clamp(this.damage[panel] + amount, 0, 1)
    this.hp = clamp(this.hp - amount * 53, 0, 100)
    return panel
  }
}
export type Impact = {
  a: Actor
  b: Actor
  at: Point
  speed: number
  normal: Point
  broken?: Broken
  /** Set where metal gave way: what was absorbed, and the dents it left. */
  blow?: Blow
}
export type Trace = { actor: Actor | null; x: number; z: number; y: number; t: number }
const who = (f: Fixture) => (f.getUserData() ?? f.getBody().getUserData()) as Actor
const onFloor = (actor: Actor, floor: number) => actor.floor === floor || actor.floor === -1

export class Physics {
  world = new World({ gravity: Vec2.zero(), allowSleep: true, continuousPhysics: true })
  readonly scenery = new SceneryField()
  readonly water = new Water()
  readonly collisions = new Collisions()
  actors: Actor[] = []
  private pending: Impact[] = []
  private time = 0
  private lastContact = new WeakMap<Actor, WeakMap<Actor, number>>()
  constructor(solids: Box[] = []) {
    // Planck walks every body repeatedly per tick, including static
    // ones. Keep fixed geometry in local cells. Individual fixtures
    // still carry floor, material, height and destructible identity.
    const cells = new Map<string, Body>()
    for (const b of solids) {
      const x = Math.round(b.x / 96) * 96,
        z = Math.round(b.z / 96) * 96
      const key = x + ',' + z
      let ground = cells.get(key)
      if (!ground) {
        ground = this.world.createBody({ type: 'static', position: vec(x, z) })
        cells.set(key, ground)
      }
      this.wall(b, ground)
    }
    this.world.on('pre-solve', (contact) => {
      const a = who(contact.getFixtureA()),
        b = who(contact.getFixtureB())
      // A falling body still stops at walls. Traffic and walkers can pass
      // over it without dragging it along or causing a second impact.
      if ((a.dead && b.kind !== 'wall') || (b.dead && a.kind !== 'wall')) {
        contact.setEnabled(false)
        return
      }
      // Only a fully prone impact victim can pass under a chassis. The
      // initial hit and standing characters always take real contact.
      const prone = a.motor ? b : b.motor ? a : null
      if (prone?.fall && prone.down > 0.86 && prone.lift < 0.04) {
        contact.setEnabled(false)
        return
      }
      // The lobby and first floor share plan coordinates. Vertical clearance
      // is evaluated on every substep so a jumper can land on low obstacles.
      if ((!onFloor(a, b.floor) && !onFloor(b, a.floor)) || a.lift >= b.top - 0.002 || b.lift >= a.top - 0.002) {
        contact.setEnabled(false)
        return
      }
      // Bears know their forest. They weave between trunks they never touch.
      if (a.kind === 'bear' ? wild(b) : b.kind === 'bear' && wild(a)) {
        contact.setEnabled(false)
        return
      }
      // Only authored risers can be climbed. A car still hits the face
      // of the steps, and the cheek walls keep their full height.
      const step = a.person ? b : b.person ? a : undefined
      if (step?.material === 'stair') {
        const walker = step === a ? b : a
        if (!walker.fall && step.top - walker.lift <= 0.19) {
          walker.lift = step.top
          contact.setEnabled(false)
          return
        }
      }
      if ((a.motor || b.motor) && this.collisions.holds(a, b)) {
        contact.setEnabled(false)
        return
      }
      const m = contact.getWorldManifold(null)
      if (!m || !m.pointCount) return
      const prop = a.scenery ?? b.scenery
      if (prop && this.scenery.broken.has(prop.id)) {
        contact.setEnabled(false)
        return
      }
      const point = m.points[0],
        normal = m.normal
      const v1 = a.body.getLinearVelocityFromWorldPoint(point),
        v2 = b.body.getLinearVelocityFromWorldPoint(point)
      const closing = (v1.x - v2.x) * normal.x + (v1.y - v2.y) * normal.y
      if ((a.motor || b.motor) && !a.person && !b.person) {
        contact.setRestitution(restitution(closing))
        contact.setFriction(rubbing[struck(a.motor ? b : a)])
      }
      const pressing = prop && (a.motor || b.motor)
      if (closing < (pressing ? 0.04 : a.person && b.person ? 1.7 : 0.9)) return
      const other = m.pointCount === 2 ? m.points[1] : point
      const at = { x: (point.x + other.x) / 2, z: (point.y + other.y) / 2 }
      const event: Impact = { a, b, speed: closing, at, normal: { x: normal.x, z: normal.y } }
      if (pressing) {
        event.broken = this.scenery.contact(event, this.time)
        if (event.broken) {
          const sign = a.motor ? 1 : -1
          event.blow = this.collisions.single(
            a.motor ? a : b,
            a.motor ? b : a,
            at,
            normal.x * sign,
            normal.y * sign,
            event.broken.absorbed,
            closing
          )
          contact.setEnabled(false)
          this.pending.push(event)
          return
        }
        if (closing < 0.9) return
      }
      const prior = this.lastContact.get(a)?.get(b)
      if (prior !== undefined && this.time - prior < 0.24) return
      const far = m.pointCount === 2 ? m.points[1] : point
      if (
        closing > 2.4 &&
        this.collisions.begin(a, b, { x: point.x, z: point.y }, { x: far.x, z: far.y }, normal.x, normal.y)
      ) {
        this.touched(a, b)
        contact.setEnabled(false)
        return
      }
      this.touched(a, b)
      // A facade is often assembled from several coplanar sections. Let the
      // solver handle all its contacts, but count a simultaneous strike once.
      if (a.kind === 'wall' || b.kind === 'wall') {
        const mover = a.kind === 'wall' ? b : a
        const fixed = mover === a ? b : a
        for (let i = 0; i < this.pending.length; i++) {
          const e = this.pending[i]
          const previous = e.a === mover ? e.b : e.b === mover ? e.a : null
          if (
            previous?.kind !== 'wall' ||
            previous.material !== fixed.material ||
            previous.lamp !== fixed.lamp ||
            previous.scenery?.id !== fixed.scenery?.id
          )
            continue
          const parallel = Math.abs(e.normal.x * normal.x + e.normal.z * normal.y)
          const gap = Math.abs((at.x - e.at.x) * normal.x + (at.z - e.at.z) * normal.y)
          if (parallel > 0.999 && gap < 0.075) {
            if (closing > e.speed) this.pending[i] = event
            return
          }
        }
      }
      this.pending.push(event)
    })
    this.world.on('post-solve', (contact, impulse) => {
      const a = who(contact.getFixtureA()),
        b = who(contact.getFixtureB())
      if (!a.motor && !b.motor) return
      const rub = Math.abs(impulse.tangentImpulses[0] ?? 0) + Math.abs(impulse.tangentImpulses[1] ?? 0)
      if (rub < 4) return
      const m = contact.getWorldManifold(null)
      if (!m || !m.pointCount) return
      const p = m.points[0],
        q = m.pointCount === 2 ? m.points[1] : p
      this.collisions.scrape(a, b, { x: p.x, z: p.y }, { x: q.x, z: q.y }, m.normal.x, m.normal.y, rub, this.time)
    })
  }
  private touched(a: Actor, b: Actor) {
    const pair = this.lastContact.get(a) ?? new WeakMap<Actor, number>()
    pair.set(b, this.time)
    this.lastContact.set(a, pair)
  }
  wall(b: Box, ground?: Body) {
    const a = new Actor(
      this.world,
      'wall',
      b.w,
      b.d,
      b.height ?? 60,
      0,
      { x: b.x, z: b.z, yaw: b.yaw ?? 0 },
      b.floor ?? 0,
      0,
      ground
    )
    a.material = b.kind ?? 'concrete'
    a.lift = b.lift ?? 0
    a.lamp = b.lamp
    if (b.prop) this.scenery.attach(a, b.prop)
    else if (b.lamp !== undefined) this.scenery.attach(a, { id: 'lamp:' + b.lamp, kind: 'pole' })
    return a
  }
  ball(p: Pose, diameter: number, mass: number) {
    const a = new Actor(this.world, 'ball', diameter, diameter, diameter, mass, p)
    this.actors.push(a)
    return a
  }
  actor(kind: Motor | Role | Cargo, p: Pose = empty(), floor = 0, style = 0) {
    const v = kind === 'dacia' || (kind === 'car' && style !== 0) ? vehicles[style] : null
    const [w, d, h, kg] = v
      ? [v.w, v.d, v.height, v.mass]
      : kind in chassis
        ? chassis[kind as Motor]
        : kind in cargo
          ? cargo[kind as Cargo]
          : kind === 'bear'
            ? bruin
            : [0.72, 0.72, 1.81, kind === 'hero' ? 91 : kind === 'inspector' ? 89 : 75]
    const a = new Actor(this.world, kind, w, d, h, kg, p, floor, style)
    this.actors.push(a)
    return a
  }
  step(dt: number, time = this.time + dt) {
    this.time = time
    this.collisions.advance(dt)
    for (const a of this.actors) if (a.adrift && a.active) a.skid(dt)
    this.world.step(dt, 10, 5)
    this.scenery.commit()
    this.water.events.length = 0
    for (const a of this.actors)
      if (a.active) {
        a.sync()
        this.water.step(a, this, dt)
        if (a.fall) updateFall(a, this, dt)
        else if (a.person && a.kind !== 'hero' && a.lift > 0) {
          const support = this.support(a, a.lift)
          a.drop += 19 * dt
          a.lift = Math.max(support, a.lift - a.drop * dt)
          if (a.lift === support) a.drop = 0
        }
        a.tick(dt)
      }
    const events = this.pending
    this.pending = []
    for (const strike of this.collisions.report(time)) events.push(strike)
    return events
  }
  each(x1: number, z1: number, x2: number, z2: number, fn: (a: Actor, f: Fixture) => boolean) {
    // Keep resting bodies visible without obstructing aim, navigation or doors.
    this.world.queryAABB(new AABB(vec(x1, z1), vec(x2, z2)), (fixture) => {
      const a = who(fixture)
      return a.dead || fn(a, fixture)
    })
  }
  fits(p: Point, w: number, d: number, yaw: number, round: boolean, floor: number, ...ignore: Actor[]) {
    if (floor === 0 && !drySite(p, w, d, yaw, round)) return false
    return this.clear(p, w, d, yaw, round, floor, ...ignore)
  }
  /** Physical clearance independent of the dry-ground rule for new spawns. */
  clear(p: Point, w: number, d: number, yaw: number, round: boolean, floor: number, ...ignore: Actor[]) {
    const r = Math.hypot(w, d) * 0.5 + 0.03
    const shape = shapeOf(w, d, round)
    const transform = new Transform(plane(p), -yaw)
    let free = true
    this.each(p.x - r, p.z - r, p.x + r, p.z + r, (a, f) => {
      if (ignore.includes(a) || !onFloor(a, floor) || (round && a.material === 'stair')) return true
      free = !testOverlap(shape, 0, f.getShape(), 0, transform, a.body.getTransform())
      return free
    })
    return free
  }
  fitsPerson(p: Point, floor: number, ...ignore: Actor[]) {
    return this.fits(p, 0.74, 0.74, 0, true, floor, ...ignore)
  }
  /** An authored fixture may touch its mounting wall. A pedestrian or parked
   * vehicle in that footprint must be clear before the fixture returns. */
  occupied(base: Actor) {
    let occupied = false
    const r = Math.hypot(base.w, base.d) * 0.5 + 0.03
    this.each(base.x - r, base.z - r, base.x + r, base.z + r, (a, f) => {
      if (a.kind === 'wall' || !onFloor(a, base.floor)) return true
      occupied = testOverlap(
        base.fixture.getShape(),
        0,
        f.getShape(),
        0,
        base.body.getTransform(),
        a.body.getTransform()
      )
      return !occupied
    })
    return occupied
  }
  above(p: Actor): Actor | null {
    let vehicle: Actor | null = null
    const r = p.w / 2
    this.each(p.x - r, p.z - r, p.x + r, p.z + r, (a, f) => {
      if (!a.motor || !onFloor(a, p.floor)) return true
      if (!testOverlap(p.fixture.getShape(), 0, a.footprint!, 0, p.body.getTransform(), a.body.getTransform()))
        return true
      vehicle = a
      return false
    })
    return vehicle
  }
  canSpawn(a: Actor, p: Pose, ...ignore: Actor[]) {
    return this.fits(p, a.w + 0.08, a.d + 0.08, p.yaw, a.round, a.floor, a, ...ignore)
  }
  support(hero: Actor, previousHeight: number, stairsOnly = false) {
    let h = 0
    const r = hero.w * 0.5
    this.each(hero.x - r, hero.z - r, hero.x + r, hero.z + r, (a) => {
      if (stairsOnly && a.material !== 'stair') return true
      if (!onFloor(a, hero.floor) || a === hero || a.person || a.top > previousHeight + 0.002 || a.top <= h)
        return true
      if (
        testOverlap(
          hero.fixture.getShape(),
          0,
          a.footprint ?? a.fixture.getShape(),
          0,
          hero.body.getTransform(),
          a.body.getTransform()
        )
      )
        h = a.top
      return true
    })
    return h
  }
  /** Intersect a 3D segment with the occupied volume, including tops of cover.
   * The broad phase is the same dynamic tree used by the contact solver. */
  trace(
    start: Point & { y: number },
    end: Point & { y: number },
    floor: number,
    ignore: (a: Actor) => boolean,
    pad = 0,
    purpose: 'solid' | 'shot' = 'solid'
  ): Trace {
    const dx = end.x - start.x,
      dz = end.z - start.z,
      dy = end.y - start.y
    const hit: Trace = { actor: null, x: end.x, y: end.y, z: end.z, t: 1 }
    const margin = pad + 0.01
    this.each(
      Math.min(start.x, end.x) - margin,
      Math.min(start.z, end.z) - margin,
      Math.max(start.x, end.x) + margin,
      Math.max(start.z, end.z) + margin,
      (a, fixture) => {
        if (ignore(a) || !onFloor(a, floor)) return true
        let min = 0,
          max = hit.t
        function slab(at: number, v: number, low: number, high: number) {
          if (Math.abs(v) < 1e-8) return at >= low && at <= high
          const enter = (low - at) / v,
            exit = (high - at) / v
          min = Math.max(min, Math.min(enter, exit))
          max = Math.min(max, Math.max(enter, exit))
          return min <= max
        }
        if (!slab(start.y, dy, a.lift - pad, a.top + pad)) return true
        const rx = start.x - a.x,
          rz = start.z - a.z
        if (a.round) {
          const c = rx * rx + rz * rz - (a.w / 2 + pad) ** 2,
            b = rx * dx + rz * dz,
            length = dx * dx + dz * dz
          const disc = b * b - length * c
          if (disc < 0 || (length < 1e-10 && c > 0)) return true
          if (length >= 1e-10) {
            const q = Math.sqrt(disc)
            min = Math.max(min, (-b - q) / length)
            max = Math.min(max, (-b + q) / length)
            if (min > max) return true
          }
        } else {
          const c = Math.cos(a.yaw),
            s = Math.sin(a.yaw),
            x = rx * c - rz * s,
            z = rx * s + rz * c,
            vx = dx * c - dz * s,
            vz = dx * s + dz * c
          // The person leaves the solver while getting in. Keep oncoming
          // drivers braking for the door that now occupies the same space.
          const open = purpose === 'solid' ? a.openDoor : null
          const door = open?.fixture === fixture ? open : undefined
          const w = (door?.w ?? a.w) / 2 + pad,
            d = (door?.d ?? a.d) / 2 + pad
          if (!slab(x - (door?.x ?? 0), vx, -w, w) || !slab(z - (door?.z ?? 0), vz, -d, d)) return true
          if (purpose === 'shot' && (a.kind === 'car' || a.kind === 'dacia')) {
            const hull = shotProfile(a.style)
            if (hull) {
              const y = start.y - a.lift + a.sink
              const { taper } = hull
              const side = hull.side + pad * hull.sideNormal
              if (
                !slab(x + taper * y, vx + taper * dy, -Infinity, side) ||
                !slab(-x + taper * y, -vx + taper * dy, -Infinity, side)
              )
                return true
              // A segment can enter above the bonnet and still strike
              // the windscreen. Clip each section against the same ray.
              const from = min,
                to = max
              let contact = Infinity
              for (const section of hull.sections) {
                min = from
                max = Math.min(to, contact)
                if (!slab(z, vz, section.from, section.to)) continue
                const { slope, intercept, camber } = section
                const height = y - slope * z,
                  rise = dy - slope * vz
                if (!slab(height, rise, -Infinity, intercept + pad * section.normal)) continue
                if (camber) {
                  const edge = intercept + section.bevel + pad * section.bevelNormal
                  if (
                    !slab(height + camber * x, rise + camber * vx, -Infinity, edge) ||
                    !slab(height - camber * x, rise - camber * vx, -Infinity, edge)
                  )
                    continue
                }
                contact = min
              }
              min = contact
            }
          }
        }
        if (min < hit.t) {
          hit.actor = a
          hit.t = min
          hit.x = start.x + dx * min
          hit.z = start.z + dz * min
          hit.y = start.y + dy * min
        }
        return true
      }
    )
    return hit
  }
}
