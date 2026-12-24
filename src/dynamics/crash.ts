import { hitLimit, type Hit, type Struck, type Wounds } from './contract.ts'

/** The crash model. Pure and deterministic: it reads and writes plain records,
 * knows nothing of the solver, and drives the physics, the tests and the save
 * file alike. The plane is the solver's: x east, z south, spin positive from
 * +x towards +z, which is minus the yaw rate. */

export type Side = 'front' | 'rear' | 'left' | 'right'
export type Mass = {
  x: number
  z: number
  vx: number
  vz: number
  spin: number
  /** Zero marks a body that never moves. */
  mass: number
  inertia: number
}
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x))
const smooth = (t: number) => {
  t = clamp(t, 0, 1)
  return t * t * (3 - 2 * t)
}

/** Share of the closing speed returned. Bumpers rebound at a walking pace,
 * folded steel hardly at all. */
export const restitution = (closing: number) => 0.05 + 0.33 * Math.exp(-0.3 * Math.max(0, closing))

/** Coulomb friction of car bodies on what they hit. Rails are made to be
 * slid along; two deformed bodies interlock. */
export const rubbing: Record<Struck, number> = {
  car: 0.5,
  truck: 0.45,
  wall: 0.4,
  pole: 0.35,
  tree: 0.4,
  rock: 0.5,
  rail: 0.2,
  kerb: 0.5,
  prop: 0.3,
  person: 0.1,
}
/** Share of the energy that the obstacle takes itself. */
export const yielding: Record<Struck, number> = {
  car: 0,
  truck: 0,
  wall: 0.04,
  pole: 0.1,
  tree: 0.1,
  rock: 0.02,
  rail: 0.45,
  kerb: 0.2,
  prop: 0.5,
  person: 0.5,
}

/** Force per metre of contact width: a + b·c newtons after c metres of crush,
 * and `hard` times stiffer past `stop`, where the engine, the rear axle or the
 * floor pan takes over. After the CRASH3 fits for small saloons of the 1970s:
 * 56 km/h into a barrier folds about 55 cm of nose. */
type Metal = { a: number; b: number; stop: number; hard: number }
const metal: Record<Side, Metal> = {
  front: { a: 45e3, b: 330e3, stop: 0.52, hard: 3 },
  rear: { a: 42e3, b: 270e3, stop: 0.66, hard: 4 },
  left: { a: 27e3, b: 430e3, stop: 0.26, hard: 4 },
  right: { a: 27e3, b: 430e3, stop: 0.26, hard: 4 },
}
/** Engine bay and tail are longer than a door is thick. */
export const deepest = (side: Side, w: number, d: number) =>
  side === 'front' ? Math.min(1.15, d * 0.26) : side === 'rear' ? Math.min(1, d * 0.23) : Math.min(0.42, w * 0.25)

export type Shell = {
  w: number
  d: number
  mass: number
  wounds: Wounds
}
/** Lorries and trams meet the world with a chassis frame, not with folded sheet. */
export const strength = (mass: number) => (mass > 3500 ? 5 + mass / 4000 : clamp(mass / 1000, 0.6, 1.9))

const force = (m: Metal, c: number) => m.a + m.b * (Math.min(c, m.stop) + m.hard * Math.max(0, c - m.stop))
const work = (m: Metal, c: number) => {
  const soft = Math.min(c, m.stop),
    over = Math.max(0, c - m.stop)
  return (m.a + 0.5 * m.b * soft) * soft + over * (m.a + m.b * m.stop + 0.5 * m.hard * m.b * over)
}
/** Crush at which this metal answers with a given force. */
const depth = (m: Metal, f: number) => {
  const knee = m.a + m.b * m.stop
  return f < m.a ? 0 : f < knee ? (f - m.a) / m.b : m.stop + (f - knee) / (m.b * m.hard)
}

/** Folds two shells, or one against something rigid, until they have absorbed
 * the energy. Both feel the same force, so the softer one gives way. `from` is
 * what earlier blows have already crushed there. */
export function crumple(
  energy: number,
  wide: number,
  a: { side: Side; strength: number; from: number; limit: number },
  b?: { side: Side; strength: number; from: number; limit: number }
) {
  const parts = b ? [a, b] : [a]
  const reach = (p: typeof a, f: number) =>
    clamp(depth(metal[p.side], f / (p.strength * wide)), p.from, Math.max(p.from, p.limit))
  const taken = (p: typeof a, c: number) =>
    (work(metal[p.side], c) - work(metal[p.side], p.from)) * p.strength * wide
  let lo = 0,
    hi = 1
  for (const p of parts) hi = Math.max(hi, force(metal[p.side], Math.max(p.limit, p.from)) * p.strength * wide)
  for (let i = 0; i < 26; i++) {
    const f = (lo + hi) / 2
    let sum = 0
    for (const p of parts) sum += taken(p, reach(p, f))
    if (sum < energy) lo = f
    else hi = f
  }
  const crush = parts.map((p) => reach(p, hi))
  const share = parts.map((p, i) => taken(p, crush[i]))
  const sum = share.reduce((s, e) => s + e, 0)
  // Whatever exceeds the last centimetre bends frames without leaving a dent.
  const scale = sum > 1 ? energy / sum : 0
  return { crush, energy: share.map((e) => (sum > 1 ? e * scale : energy / parts.length)) }
}

/** Relative motion of two bodies at a point, along the normal from a to b and
 * across it, with the inverse of the mass that resists in each direction. */
export function meeting(a: Mass, b: Mass, x: number, z: number, nx: number, nz: number) {
  const ax = x - a.x,
    az = z - a.z,
    bx = x - b.x,
    bz = z - b.z
  const vx = a.vx - a.spin * az - b.vx + b.spin * bz,
    vz = a.vz + a.spin * ax - b.vz - b.spin * bx
  const inverse = (m: Mass, rx: number, rz: number, ux: number, uz: number) =>
    m.mass ? 1 / m.mass + (rx * uz - rz * ux) ** 2 / m.inertia : 0
  return {
    closing: vx * nx + vz * nz,
    sliding: -vx * nz + vz * nx,
    kn: inverse(a, ax, az, nx, nz) + inverse(b, bx, bz, nx, nz),
    kt: inverse(a, ax, az, -nz, nx) + inverse(b, bx, bz, -nz, nx),
  }
}
/** Equal and opposite impulses at a point: b receives (jx, jz). */
export function exchange(a: Mass, b: Mass, x: number, z: number, jx: number, jz: number) {
  for (const [m, s] of [
    [a, -1],
    [b, 1],
  ] as const) {
    if (!m.mass) continue
    m.vx += (s * jx) / m.mass
    m.vz += (s * jz) / m.mass
    m.spin += (s * ((x - m.x) * jz - (z - m.z) * jx)) / m.inertia
  }
}

/** One blow in progress. The bodies fold into each other for a few hundredths
 * of a second. Each step takes the closing speed down the quarter wave of a
 * mass on a spring, so the travel equals the crush and the impulses always
 * balance, whoever else pushes in the meantime. */
export class Stroke {
  travel = 0
  age = 0
  done = false
  absorbed = 0
  constructor(
    readonly speed: number,
    readonly depth: number,
    readonly friction: number,
    readonly rebound = restitution(speed)
  ) {}
  /** `travel` is how far the two contact points have passed each other. */
  step(a: Mass, b: Mass, x: number, z: number, nx: number, nz: number, travel: number, dt: number) {
    this.travel = travel
    this.age++
    const { closing, sliding, kn, kt } = meeting(a, b, x, z, nx, nz)
    if (closing <= 0 || !kn) {
      this.done = true
      return
    }
    const room = this.depth - travel
    let to = closing
    for (let i = 0; i < 4; i++) {
      const at = clamp((travel + 0.5 * to * dt) / this.depth, 0, 1)
      to = Math.min(closing, this.speed * Math.sqrt(1 - at * at), Math.max(0, room) / dt)
    }
    if (room < 0.012 || to < 0.1 * this.speed || this.age > 14) {
      to = -this.rebound * this.speed
      this.done = true
    }
    const press = (closing - to) / kn
    const rub = clamp(sliding / kt, -this.friction * press, this.friction * press)
    const before = energyOf(a) + energyOf(b)
    exchange(a, b, x, z, press * nx - rub * nz, press * nz + rub * nx)
    this.absorbed += Math.max(0, before - energyOf(a) - energyOf(b))
  }
}
export const energyOf = (m: Mass) =>
  m.mass ? 0.5 * m.mass * (m.vx ** 2 + m.vz ** 2) + 0.5 * m.inertia * m.spin ** 2 : 0

/** Integrity lost to a blow, in points of a hundred: nothing at a walking pace,
 * a tenth at 25 km/h into a wall, over half at 60. */
export const loss = (energy: number, mass: number) => Math.max(0, 0.43 * (energy / mass - 3.6))
/** Share of one side's total. Both the front and the engine survive 60 km/h. */
export const share = (lost: number) => lost / 66

/** Depth of the metal already pushed in at a place on the outline. */
export function depthAt(hits: readonly Hit[] | undefined, side: Side, x: number, z: number, w: number, d: number) {
  let most = 0
  if (hits)
    for (const h of hits) {
      if (sideOf(h, w, d) !== side) continue
      const t = Math.hypot(h.x - x, h.z - z) / h.radius
      if (t < 1) most = Math.max(most, h.crush * (1 - smooth((t - 0.72) / 0.28)))
    }
  return most
}
/** The panel a push lands on. A corner belongs to whichever face it is driven into. */
export function sideOf(h: { x: number; z: number; dx: number; dz: number }, w: number, d: number): Side {
  const across = w / 2 - Math.abs(h.x),
    along = d / 2 - Math.abs(h.z)
  const flank = Math.abs(across - along) < 0.45 ? Math.abs(h.dx) > Math.abs(h.dz) : across < along
  return flank ? (h.x < 0 ? 'left' : 'right') : h.z < 0 ? 'front' : 'rear'
}

/** Adds a blow to those remembered. Blows on the same metal become one, so a
 * crash that touches twice leaves one dent and a long rub leaves one scar. The
 * shallowest memory gives way when the list is full. */
export function remember(wounds: Wounds, hit: Hit, w: number, d: number) {
  const list = wounds.hits ? [...wounds.hits] : []
  const side = sideOf(hit, w, d)
  const rub = hit.scrape > 0.7
  const twin = list.findIndex((h) => {
    if (sideOf(h, w, d) !== side || h.scrape > 0.7 !== rub) return false
    const gap = Math.hypot(h.x - hit.x, h.z - hit.z)
    return rub ? gap < h.radius + hit.radius + 0.35 : gap < 0.55 * Math.max(h.radius, hit.radius)
  })
  if (twin < 0) list.push(hit)
  else {
    const old = list[twin],
      a = old.crush + 0.004,
      b = hit.crush + 0.004,
      t = b / (a + b)
    const mix = (u: number, v: number) => u + (v - u) * t
    let dx = mix(old.dx, hit.dx),
      dz = mix(old.dz, hit.dz)
    const n = Math.hypot(dx, dz) || 1
    dx /= n
    dz /= n
    const gap = Math.hypot(old.x - hit.x, old.z - hit.z)
    // A scar covers both ends. A dent stays centred on the deeper blow.
    const span = Math.max(old.radius, hit.radius, (gap + old.radius + hit.radius) / 2)
    const u = rub ? clamp(0.5 + (hit.radius - old.radius) / (2 * Math.max(gap, 1e-6)), 0, 1) : t
    list[twin] = {
      x: old.x + (hit.x - old.x) * u,
      y: mix(old.y, hit.y),
      z: old.z + (hit.z - old.z) * u,
      dx,
      dz,
      crush: Math.max(old.crush, hit.crush),
      radius: Math.min(rub ? d / 2 : 1.4, rub ? span : Math.max(old.radius, hit.radius)),
      scrape: mix(old.scrape, hit.scrape),
    }
  }
  if (list.length > hitLimit) {
    let least = 0
    for (let i = 1; i < list.length; i++) if (list[i].crush < list[least].crush) least = i
    list.splice(least, 1)
  }
  wounds.hits = list
  return side
}

/** What is left of the outline: how far each face stands back from the sound
 * body, sampled in five columns from left to right, or front to back. */
export type Outline = Record<Side, number[]>
export const columns = 5
export function outline(hits: readonly Hit[] | undefined, w: number, d: number): Outline | null {
  if (!hits?.some((h) => h.crush > 0.05)) return null
  const all = {} as Outline
  for (const side of ['front', 'rear', 'left', 'right'] as const) {
    const end = side === 'front' || side === 'rear'
    const long = end ? w : d
    const sign = side === 'front' || side === 'left' ? -1 : 1
    all[side] = Array.from({ length: columns }, (_, i) => {
      let most = 0
      for (const t of [0.1, 0.5, 0.9]) {
        const at = ((i + t) / columns - 0.5) * long
        const x = end ? at : (sign * w) / 2,
          z = end ? (sign * d) / 2 : at
        most = Math.max(most, depthAt(hits, side, x, z, w, d))
      }
      return most < 0.04 ? 0 : Math.min(most, deepest(side, w, d))
    })
  }
  return all
}

/** Four locked or dragging tyres scrubbing over the road. Each wheel pushes
 * against its own direction of travel, so a spinning car slides straight on
 * and a slow one digs in and stops. */
export function scrub(m: Mass, yaw: number, wheelbase: number, track: number, grip: number, dt: number, held = 1) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw)
  const speed = Math.hypot(m.vx, m.vz)
  if (speed < grip * dt && Math.abs(m.spin) * wheelbase * 0.5 < grip * dt * 2) {
    m.vx = m.vz = m.spin = 0
    return
  }
  let fx = 0,
    fz = 0,
    turn = 0
  const load = (grip * m.mass) / 4
  for (let i = 0; i < 4; i++) {
    const lx = (i % 2 ? 0.5 : -0.5) * track,
      lz = (i < 2 ? -0.5 : 0.5) * wheelbase
    const rx = lx * c + lz * s,
      rz = lz * c - lx * s
    const vx = m.vx - m.spin * rz,
      vz = m.vz + m.spin * rx
    // Along the wheel only the brake resists; across it the whole tyre does.
    const roll = -vx * s - vz * c,
      slip = vx * c - vz * s
    const n = Math.max(0.35, Math.hypot(roll, slip))
    const along = (-roll / n) * held,
      across = -slip / n
    const px = (-along * s + across * c) * load,
      pz = (-along * c - across * s) * load
    fx += px
    fz += pz
    turn += rx * pz - rz * px
  }
  m.vx += (fx / m.mass) * dt
  m.vz += (fz / m.mass) * dt
  m.spin += (turn / m.inertia) * dt
}

/** Dents travel in saves as whole centimetres, millimetres, hundredths and degrees. */
export const packHits = (hits: readonly (Hit | number[])[]) =>
  hits.map((h) => {
    if (Array.isArray(h)) return h
    const cm = (v: number) => Math.round(v * 100)
    const angle = Math.round((Math.atan2(h.dz, h.dx) * 180) / Math.PI)
    return [cm(h.x), cm(h.y), cm(h.z), angle, Math.round(h.crush * 1000), cm(h.radius), cm(h.scrape)]
  })
/** Accepts packed dents, plain ones and nonsense, which it drops. */
export function unpackHits(raw: unknown): Hit[] | undefined {
  if (!Array.isArray(raw)) return
  const list: Hit[] = []
  for (const r of raw.slice(0, hitLimit)) {
    let h = r as Hit
    if (Array.isArray(r)) {
      const [x, y, z, angle, crush, radius, scrape] = r as number[]
      const a = (angle * Math.PI) / 180
      h = {
        x: x / 100,
        y: y / 100,
        z: z / 100,
        dx: Math.cos(a),
        dz: Math.sin(a),
        crush: crush / 1000,
        radius: radius / 100,
        scrape: scrape / 100,
      }
    }
    if (!h || typeof h !== 'object') continue
    const { x, y, z, dx, dz, crush, radius, scrape } = h
    if (![x, y, z, dx, dz, crush, radius, scrape].every(Number.isFinite)) continue
    if (Math.abs(x) > 2 || Math.abs(z) > 9 || y < 0 || y > 4 || radius < 0.05) continue
    if (Math.abs(Math.hypot(dx, dz) - 1) > 0.02) continue
    list.push({
      x,
      y,
      z,
      dx,
      dz,
      crush: clamp(crush, 0, 1.2),
      radius: Math.min(radius, 7),
      scrape: clamp(scrape, 0, 1),
    })
  }
  return list.length ? list : undefined
}
