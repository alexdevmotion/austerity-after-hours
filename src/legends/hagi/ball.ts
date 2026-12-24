/** A football in flight. SI units, in the piece's coordinates: the goal
 * line is z = 0 between x = ±3.66 and the net hangs towards +Z. Nothing in
 * here knows who struck it, so the kicks, the roaming kids and the drawn
 * trajectory all share one set of rules. */
export const radius = 0.11
export const mass = 0.43
export const gravity = 9.81
export const steps = 4
export const half = 3.66
export const height = 2.44
export const tube = 0.06
const air = (0.5 * 1.2 * Math.PI * radius * radius) / mass
/** Moment of inertia of a thin shell over m·r². */
const shell = 2 / 3

export type Vec = { x: number; y: number; z: number }
export type Contact = 'grass' | 'post' | 'bar' | 'net' | 'body' | 'trunk' | 'hands' | 'board' | 'stand'
/** A person or an arm: a segment with thickness, and how lively it is. */
export interface Capsule {
  ax: number
  ay: number
  az: number
  bx: number
  by: number
  bz: number
  r: number
  bounce: number
  /** A man in the wall, the keeper himself, or his gloves. */
  kind: 'body' | 'trunk' | 'hands'
  /** Velocity of the surface, for a keeper who punches it away. */
  vx: number
  vy: number
  vz: number
}
export interface Goal {
  /** Depth of the net at the ground and under the bar. */
  foot: number
  top: number
}
export const net: Goal = { foot: 2.15, top: 1.05 }
/** The board behind the net and the first step of the terrace. */
export const board = { z: 5.4, height: 0.92 }
const mouth = 0,
  inside = 1,
  side = 2,
  roof = 3,
  back = 4

export class Ball implements Vec {
  x = 0
  y = radius
  z = 0
  vx = 0
  vy = 0
  vz = 0
  /** Spin in radians a second. */
  wx = 0
  wy = 0
  wz = 0
  /** Phase of the wobble a ball without spin picks up. */
  seam = 0
  /** How far the net is pushed out where the ball lies in it. */
  push = 0
  /** Which side of the netting it is on. */
  net = mouth
  /** The whole ball has crossed the line under the bar. */
  scored = false
  rolling = false
  /** Contacts since the last reset, by kind, for sounds and the referee. */
  hits: { kind: Contact; speed: number; x: number; y: number; z: number }[] = []
  /** The goal frame and net, or an open field. */
  frame = true
  place(x: number, z: number, y = radius) {
    this.x = x
    this.y = y
    this.z = z
    this.vx = this.vy = this.vz = this.wx = this.wy = this.wz = 0
    this.push = 0
    this.net = mouth
    this.scored = this.rolling = false
    this.hits.length = 0
  }
  copy(b: Ball) {
    this.x = b.x
    this.y = b.y
    this.z = b.z
    this.vx = b.vx
    this.vy = b.vy
    this.vz = b.vz
    this.wx = b.wx
    this.wy = b.wy
    this.wz = b.wz
    this.seam = b.seam
    this.push = b.push
    this.net = b.net
    this.scored = b.scored
    this.rolling = b.rolling
    this.frame = b.frame
    this.hits.length = 0
    return this
  }
  get speed() {
    return Math.hypot(this.vx, this.vy, this.vz)
  }
  get energy() {
    const v = this.vx ** 2 + this.vy ** 2 + this.vz ** 2
    const w = this.wx ** 2 + this.wy ** 2 + this.wz ** 2
    return mass * (0.5 * v + 0.5 * shell * radius * radius * w + gravity * this.y)
  }
}

const smooth = (x: number) => {
  const t = Math.max(0, Math.min(1, x))
  return t * t * (3 - 2 * t)
}
/** The boundary layer turns turbulent between 9 and 14 m/s, and the drag of
 * a football drops to less than half. A struck ball is on the fast side. */
export const drag = (speed: number, spin = 0) => 0.47 - 0.27 * smooth((speed - 9) / 5) + 0.18 * Math.min(0.5, spin)
export const lift = (spin: number) => (1.12 * spin) / (1 + 2.1 * spin)

function note(b: Ball, kind: Contact, speed: number) {
  if (b.hits.length < 24) b.hits.push({ kind, speed, x: b.x, y: b.y, z: b.z })
}

/** Push off a surface with unit normal n, moving at u. Friction turns part of
 * the slide into spin, never more than it takes to roll. */
function bounce(b: Ball, nx: number, ny: number, nz: number, e: number, grip: number, u?: Capsule) {
  const vx = b.vx - (u?.vx ?? 0),
    vy = b.vy - (u?.vy ?? 0),
    vz = b.vz - (u?.vz ?? 0)
  const into = vx * nx + vy * ny + vz * nz
  if (into >= 0) return 0
  const j = -(1 + e) * into
  // Velocity of the point of contact, at −r·n from the centre.
  const sx = vx - into * nx - radius * (b.wy * nz - b.wz * ny)
  const sy = vy - into * ny - radius * (b.wz * nx - b.wx * nz)
  const sz = vz - into * nz - radius * (b.wx * ny - b.wy * nx)
  const slide = Math.hypot(sx, sy, sz)
  const take = slide > 1e-6 ? Math.min(grip * j, slide / (1 + 1 / shell)) / slide : 0
  const fx = -sx * take,
    fy = -sy * take,
    fz = -sz * take
  b.vx += j * nx + fx
  b.vy += j * ny + fy
  b.vz += j * nz + fz
  const k = 1 / (shell * radius)
  b.wx -= k * (ny * fz - nz * fy)
  b.wy -= k * (nz * fx - nx * fz)
  b.wz -= k * (nx * fy - ny * fx)
  return -into
}

/** Netting gives, takes nearly all the speed and hands a little back. */
function mesh(b: Ball, nx: number, ny: number, nz: number, depth: number, dt: number) {
  if (depth <= 0) return
  const v = b.vx * nx + b.vy * ny + b.vz * nz
  const hold = 9 + 62 * depth
  let a = 46 * depth
  if (v < 0) a += -v * hold
  // The cords can stop the ball but only throw it back at walking pace.
  const next = Math.min(v + a * dt, Math.max(v, 1.7))
  const d = next - v
  b.vx += d * nx
  b.vy += d * ny
  b.vz += d * nz
  const rub = Math.exp(-(2.2 + 7 * depth) * dt)
  const tx = b.vx - next * nx,
    ty = b.vy - next * ny,
    tz = b.vz - next * nz
  b.vx = tx * rub + next * nx
  b.vy = ty * rub + next * ny
  b.vz = tz * rub + next * nz
  b.wx *= rub
  b.wy *= rub
  b.wz *= rub
  if (!b.push && v < -2) note(b, 'net', -v)
  b.push = Math.max(b.push, depth)
}

/** Depth of the net at a height: it slopes from the bar down to the pegs. */
export const slope = (y: number) => net.foot + (net.top - net.foot) * Math.max(0, Math.min(1, y / height))

function netting(b: Ball, px: number, py: number, pz: number, dt: number) {
  const wide = half + tube
  b.push = 0
  const behind = b.z > 0.02 && b.z < net.foot + 0.6
  if (b.net === mouth) {
    if (!behind || Math.abs(b.x) > wide + radius || b.y > height + tube + radius || b.z > slope(b.y) + radius)
      return
    if (pz <= 0.02) {
      if (Math.abs(b.x) < half && b.y < height) b.net = inside
      else return
    } else if (Math.abs(px) >= wide + radius) b.net = side
    else if (py >= height + tube + radius) b.net = roof
    else b.net = back
  }
  // Unit normal of the sloping back panel, pointing into the goal.
  const run = net.foot - net.top
  const len = Math.hypot(run, height)
  const ny = -run / len,
    nz = -height / len
  const deep = (b.z - net.foot) * (height / len) + b.y * (run / len)
  if (b.net === inside) {
    if (b.z < -radius) {
      b.net = mouth
      return
    }
    if (b.z > radius + tube) b.scored = true
    if (b.z > 0) {
      mesh(b, 0, ny, nz, deep + radius, dt)
      const s = Math.sign(b.x)
      mesh(b, -s, 0, 0, Math.abs(b.x) + radius - wide, dt)
      if (b.z > tube + radius) mesh(b, 0, -1, 0, b.y + radius - height - tube, dt)
    }
    return
  }
  if (b.net === side) {
    const s = Math.sign(px || b.x)
    const depth = wide + radius - s * b.x
    if (!behind || depth <= 0 || b.z > slope(b.y) + radius) b.net = mouth
    else mesh(b, s, 0, 0, depth, dt)
  } else if (b.net === roof) {
    const depth = height + tube + radius - b.y
    if (!behind || depth <= 0) b.net = mouth
    else {
      mesh(b, 0, 1, 0, depth, dt)
      // The roof sags to the back, so a ball never rests up there.
      b.vz += 2.6 * dt
    }
  } else {
    const depth = radius - deep
    if (depth <= 0) b.net = mouth
    else mesh(b, 0, -ny, -nz, depth, dt)
  }
}

/** Earliest touch of a circle of radius r around (cx, cy) by the segment
 * p → q in that plane, as a fraction of the step. Swept, so that a top
 * corner at 40 m/s cannot slip through between two steps. */
function touch(px: number, py: number, qx: number, qy: number, cx: number, cy: number, r: number) {
  const dx = qx - px,
    dy = qy - py
  const fx = px - cx,
    fy = py - cy
  const c = fx * fx + fy * fy - r * r
  if (c <= 0) return fx * dx + fy * dy < 0 ? 0 : 2
  const a = dx * dx + dy * dy
  if (a < 1e-12) return 2
  const h = fx * dx + fy * dy
  const disc = h * h - a * c
  if (disc < 0) return 2
  const t = (-h - Math.sqrt(disc)) / a
  return t >= 0 && t <= 1 ? t : 2
}

function woodwork(b: Ball, px: number, py: number, pz: number) {
  const reach = radius + tube
  if (Math.min(pz, b.z) > reach || Math.max(pz, b.z) < -reach) return
  const cx = half + tube,
    cy = height + tube
  let at = 2,
    hit = 0
  for (const s of [-1, 1]) {
    const t = touch(px, pz, b.x, b.z, s * cx, 0, reach)
    if (t < at && py + (b.y - py) * t < cy + tube) {
      at = t
      hit = s
    }
  }
  const t = touch(py, pz, b.y, b.z, cy, 0, reach)
  if (t < at && Math.abs(px + (b.x - px) * t) < cx + tube) {
    at = t
    hit = 2
  }
  if (at > 1) return
  const left = 1 - at
  const x = px + (b.x - px) * at,
    y = py + (b.y - py) * at,
    z = pz + (b.z - pz) * at
  const bar = hit === 2
  let nx = bar ? 0 : x - hit * cx,
    ny = bar ? y - cy : 0,
    nz = z
  const n = Math.hypot(nx, ny, nz) || 1
  nx /= n
  ny /= n
  nz /= n
  const was = { x: b.x - px, y: b.y - py, z: b.z - pz }
  b.x = x
  b.y = y
  b.z = z
  const speed = bounce(b, nx, ny, nz, 0.62, 0.22)
  if (speed > 0.4) note(b, bar ? 'bar' : 'post', speed)
  // Spend the rest of the step on the way out.
  const long = Math.hypot(was.x, was.y, was.z)
  const v = b.speed || 1
  b.x += (b.vx / v) * long * left
  b.y += (b.vy / v) * long * left
  b.z += (b.vz / v) * long * left
}

/** Closest point of a capsule's segment, as a fraction from a to b. */
function along(c: Capsule, x: number, y: number, z: number) {
  const dx = c.bx - c.ax,
    dy = c.by - c.ay,
    dz = c.bz - c.az
  const d = dx * dx + dy * dy + dz * dz
  if (d < 1e-9) return 0
  return Math.max(0, Math.min(1, ((x - c.ax) * dx + (y - c.ay) * dy + (z - c.az) * dz) / d))
}
function person(b: Ball, c: Capsule) {
  const t = along(c, b.x, b.y, b.z)
  let nx = b.x - (c.ax + (c.bx - c.ax) * t),
    ny = b.y - (c.ay + (c.by - c.ay) * t),
    nz = b.z - (c.az + (c.bz - c.az) * t)
  const d = Math.hypot(nx, ny, nz)
  const reach = c.r + radius
  if (d >= reach) return
  if (d < 1e-6) {
    nx = 0
    ny = 0
    nz = -1
  } else {
    nx /= d
    ny /= d
    nz /= d
  }
  const speed = bounce(b, nx, ny, nz, c.bounce, 0.35, c)
  b.x += nx * (reach - d)
  b.y += ny * (reach - d)
  b.z += nz * (reach - d)
  if (speed > 0.6) note(b, c.kind, speed)
}

/** Beyond the board the terrace climbs in half-metre steps. */
export const terrace = (z: number) => (z < 7.6 ? 0 : 0.95 + Math.floor((z - 7.6) / 0.8) * 0.42)

function ground(b: Ball, dt: number) {
  const floor = b.frame ? terrace(b.z) : 0
  if (b.frame && b.z > board.z - radius && b.z < board.z + 0.35 && b.y < board.height) {
    if (b.vz > 0) {
      const speed = bounce(b, 0, 0, -1, 0.42, 0.3)
      if (speed > 0.8) note(b, 'board', speed)
    }
    b.z = board.z - radius
  }
  if (b.y > floor + radius) {
    if (b.y > floor + radius + 0.02) b.rolling = false
    return
  }
  if (floor > 0) {
    // Someone on the terrace gathers it. It never comes back to the pitch.
    if (b.y < floor + radius - 0.5) b.vz = -Math.abs(b.vz) * 0.2
    else b.y = floor + radius
    const speed = bounce(b, 0, 1, 0, 0.3, 0.6)
    if (speed > 1) note(b, 'stand', speed)
    b.vx *= 1 - 3 * dt
    b.vz *= 1 - 3 * dt
    return
  }
  const down = -b.vy
  b.y = radius
  if (down > 0.55) {
    // Wet turf takes more out of a hard landing than a soft one.
    const speed = bounce(b, 0, 1, 0, 0.62 - 0.011 * Math.min(18, down), 0.42)
    if (speed > 0.9) note(b, 'grass', speed)
    b.rolling = false
    return
  }
  b.vy = 0
  b.rolling = true
  const slide = Math.hypot(b.vx + radius * b.wz, b.vz - radius * b.wx)
  if (slide > 0.05) {
    // Skid until the turf has it turning.
    const take = Math.min(slide / (1 + 1 / shell), 0.38 * gravity * dt) / slide
    const fx = -(b.vx + radius * b.wz) * take,
      fz = -(b.vz - radius * b.wx) * take
    b.vx += fx
    b.vz += fz
    b.wx -= fz / (shell * radius)
    b.wz += fx / (shell * radius)
  }
  const v = Math.hypot(b.vx, b.vz)
  const keep = v > 1e-6 ? Math.max(0, v - (0.95 + 0.03 * v) * dt) / v : 0
  b.vx *= keep
  b.vz *= keep
  b.wx *= keep
  b.wz *= keep
  b.wy *= Math.exp(-2.4 * dt)
}

function substep(b: Ball, dt: number, people: readonly Capsule[]) {
  const px = b.x,
    py = b.y,
    pz = b.z
  const speed = b.speed
  if (speed > 1e-4 && !b.rolling) {
    const w = Math.hypot(b.wx, b.wy, b.wz)
    const spin = (radius * w) / speed
    const loss = air * drag(speed, spin) * speed
    let ax = 0,
      ay = 0,
      az = 0
    if (w > 0.01) {
      // w × v, scaled so its length is the lift coefficient.
      const k = (air * lift(spin) * speed) / w
      ax += k * (b.wy * b.vz - b.wz * b.vy)
      ay += k * (b.wz * b.vx - b.wx * b.vz)
      az += k * (b.wx * b.vy - b.wy * b.vx)
    }
    if (b.seam && spin < 0.07 && speed > 15) {
      // Seams trip the air first on one side and then the other.
      const calm = (1 - spin / 0.07) * smooth((speed - 15) / 6) * air * speed * speed * 0.07
      const s = b.z * 0.34 + b.x * 0.11 + b.seam
      const sway = Math.sin(s) + 0.6 * Math.sin(2.37 * s + 1.9),
        heave = Math.sin(1.31 * s + b.seam * 2.7) * 0.7
      const flat = Math.hypot(b.vx, b.vz) || 1
      ax += (calm * sway * b.vz) / flat
      az -= (calm * sway * b.vx) / flat
      ay += calm * heave
    }
    b.vx += ax * dt
    b.vy += ay * dt
    b.vz += az * dt
    // Lift only turns the flight. Taking the length back afterwards keeps
    // a hard-spun ball from gaining speed out of the integration.
    const now = b.speed || 1
    const keep = (speed * Math.exp(-loss * dt)) / now
    b.vx *= keep
    b.vy *= keep
    b.vz *= keep
    const fade = Math.exp(-dt / 7)
    b.wx *= fade
    b.wy *= fade
    b.wz *= fade
  } else if (speed > 1e-4) {
    const keep = Math.exp(-air * drag(speed) * speed * dt)
    b.vx *= keep
    b.vz *= keep
  }
  if (!b.rolling || b.y > radius + 1e-4) {
    b.y += b.vy * dt - 0.5 * gravity * dt * dt
    b.vy -= gravity * dt
  }
  b.x += b.vx * dt
  b.z += b.vz * dt
  if (b.frame) {
    woodwork(b, px, py, pz)
    netting(b, px, py, pz, dt)
  }
  for (const c of people) person(b, c)
  ground(b, dt)
}

/** One fixed tick, a quarter at a time. */
export function advance(b: Ball, dt: number, people: readonly Capsule[] = []) {
  for (let i = 0; i < steps; i++) substep(b, dt / steps, people)
}
