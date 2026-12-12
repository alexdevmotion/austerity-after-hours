import { blank, random, type Tile } from './atlas.ts'
import { Batch, surface, type Vec } from './batch.ts'
import { prints } from './posters.ts'

const ash = 0x262724,
  cable = 0x262523,
  steel = 0x656861,
  zinc = 0x938a76,
  ochre = 0xc59338
const quarter = Math.PI / 2
const rngAt = (x: number, z: number) => random(Math.floor(x * 757 + z * 13.47))

function section([x, y, w, h]: Tile, a: number, b: number): Tile {
  return [x + a * w, y, (b - a) * w, h]
}

function ground(g: Batch, x: number, z: number, w: number, d: number, y: number, tex: Tile, tint = 0xffffff) {
  const l = x - w * 0.5,
    r = x + w * 0.5,
    f = z + d * 0.5,
    k = z - d * 0.5
  g.quad([l, y, f], [r, y, f], [r, y, k], [l, y, k], tint, tex)
}

// Loose masonry, crushed glass, dry grass and papers are below ankle height.
// Larger heaps get a separate collider and a mound of fractured slabs.
function chunk(
  g: Batch,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  a: number,
  tint: number
) {
  const u = Math.cos(a) * w * 0.5,
    v = Math.sin(a) * w * 0.5,
    r = Math.sin(a) * d * 0.5,
    s = Math.cos(a) * d * 0.5
  const p: Vec = [x - u - r, y, z - v + s],
    q: Vec = [x + u - r, y, z + v + s],
    f: Vec = [x + u + r, y, z + v - s],
    k: Vec = [x - u + r, y, z - v - s]
  const top: Vec = [x - u * 0.71 - r, y + h * 0.68, z - v * 0.71 + s],
    edge: Vec = [x + u - r, y + h, z + v + s]
  const back: Vec = [x + u * 0.88 + r, y + h * 0.75, z + v * 0.88 - s],
    end: Vec = [x - u + r, y + h * 0.46, z - v - s]
  g.quad(p, q, edge, top, tint, blank, 0.8)
  g.quad(q, f, back, edge, tint, blank, 0.64)
  g.quad(f, k, end, back, tint, blank, 0.76)
  g.quad(k, p, top, end, tint, blank, 0.7)
  g.quad(top, edge, back, end, tint)
}

export function scattered(g: Batch, x: number, z: number, w: number, d: number, count: number) {
  const rnd = rngAt(x, z)
  for (let i = 0; i < count; i++) {
    const a = rnd() * Math.PI,
      b = 2 * rnd() * Math.PI
    const n = Math.sqrt(rnd())
    const u = x + w * 0.5 * Math.sin(b) * n,
      v = z + d * 0.5 * Math.cos(b) * n
    g.frame(u, v, a)
    const size = 0.07 + rnd() ** 2 * 0.31
    if (i % 11 === 5) {
      const y = 0.019 + rnd() * 0.006
      const t = i % 3 ? prints.scrap : prints.paper
      const s = 0.14 + rnd() * 0.13
      g.surface = surface.canvas
      const a: Vec = [s * 0.54, 0.019 + rnd() * 0.04, s * 0.06],
        b: Vec = [-s * 0.5, y + 0.016, s * 0.09]
      g.quad([-s * 0.5, y, s * 0.7], [s * 0.5, y, s * 0.7], a, b, 0xeee7d6, section(t, 0, 0.55))
      g.quad(
        b,
        a,
        [s * 0.5, 0.02 + rnd() * 0.052, -s * 0.7],
        [-s * 0.5, y, -s * 0.7],
        0xc6bda8,
        section(t, 0.55, 1)
      )
      g.surface = surface.render
    } else if (i % 7 === 2) {
      g.quad([0, 0.019, 0.096], [size, 0.024, 0], [-0.057, 0.022, -0.067], [-0.057, 0.022, -0.067], 0xa8bec2)
    } else if (i % 4 === 0) {
      chunk(
        g,
        0,
        0.005,
        0,
        size,
        size * 0.33,
        size * 0.55,
        a,
        [0x65594c, 0x443f3a, 0x827a6a, 0x964832][(i / 4) % 4]
      )
    } else {
      const b = 0.008 + rnd() * 0.012
      const wind = rnd() * 0.038
      const edge: Vec = [-0.01, b, -0.004]
      g.quad(
        [0, b, 0.026],
        [size * 0.62, b + wind, 0.021],
        [size * 0.44, b, -0.043],
        edge,
        i % 3 ? 0x574e3b : 0x8c7557
      )
      if (i % 5 === 1) g.strut(edge, [size * 0.27, b + 0.009, -0.062], 0.008, 0x625f4e)
    }
  }
}

export function weeds(g: Batch, x: number, z: number, size: number) {
  const rnd = rngAt(x, z)
  for (let k = 0; k < 3; k++) {
    g.frame(x, z, k * 1.04 + rnd() * 0.3)
    const w = size * (1.9 + rnd() * 0.2)
    g.panel(0, size * 0.47, 0, w, size, prints.weed, 0xe5d9bb)
  }
  g.pool(0, 0, size * 2.7, size * 1.53)
}

export function collapse(g: Batch, x: number, z: number, yaw: number, width: number, depth: number, h: number) {
  const rnd = rngAt(x, z)
  g.frame(x, z, yaw)
  ground(g, 0, 0, width * 1.41, depth * 1.72, 0.012, prints.scorch)
  g.beginProp('rubble')
  g.solid(0, 0, width * 0.88, depth * 0.81, h)
  g.pool(0, 0, width * 1.83, depth * 2.1)
  // The pile's lower course is a rough volume. Broken pieces sit on top
  // of that volume, so it has a slumping profile from every approach.
  const crown: Vec = [-0.08 * width, h * 0.96, 0.04 * depth]
  const flank: Vec[] = []
  for (let i = 0; i < 15; i++) {
    const a = (i / 15) * Math.PI * 2
    flank.push([
      Math.cos(a) * width * (0.42 + 0.09 * rnd()),
      0.066 + rnd() * 0.14,
      Math.sin(a) * depth * (0.41 + 0.1 * rnd()),
    ])
  }
  for (let i = 0; i < flank.length; i++) {
    const a = flank[i],
      b = flank[(i + 1) % flank.length]
    g.quad(a, b, crown, crown, i % 2 ? 0x524b42 : 0x5e4d3e)
    g.quad([a[0], 0, a[2]], [b[0], 0, b[2]], b, a, 0x443f38)
  }
  for (let i = 0; i < 47; i++) {
    const r = rnd() ** 0.59
    const a = rnd() * Math.PI * 2
    const u = Math.cos(a) * width * r * 0.48,
      v = Math.sin(a) * depth * r * 0.45
    const height = Math.max(0.012, (1 - r) * h * 0.86)
    const size = (0.26 + rnd() * 0.75) * (1.12 - 0.72 * r)
    const color = [0x75634e, 0x574e44, 0x767265, 0x9c937d, 0x615953, 0x634736][Math.floor(rnd() * 6)]
    chunk(g, u, height * 0.82, v, size * 1.6, size * (0.21 + rnd() * 0.57), size * 0.86, rnd() * Math.PI, color)
  }
  for (let i = 0; i < 6; i++) {
    const u = (rnd() - 0.5) * width * 0.59,
      v = (rnd() - 0.5) * depth * 0.41
    const y = h * (0.55 + rnd() * 0.37)
    const angle = rnd() * Math.PI
    const right: Vec = [u + Math.cos(angle) * 0.49, y, v + Math.sin(angle) * 0.49]
    const left: Vec = [u - Math.cos(angle) * 0.71, y * 0.38, v - Math.sin(angle) * 0.71]
    const frontR: Vec = [right[0] - 0.29 * Math.sin(angle), y, right[2] + 0.32 * Math.cos(angle)]
    const frontL: Vec = [left[0] - 0.35 * Math.sin(angle), left[1], left[2] + 0.41 * Math.cos(angle)]
    g.quad(frontL, frontR, right, left, zinc)
    g.quad([frontL[0], frontL[1] - 0.17, frontL[2]], [frontR[0], y - 0.15, frontR[2]], frontR, frontL, 0x453e35)
    const up: Vec = [u + 0.23, y + 0.08 + rnd() * 0.48, v]
    g.strut([u, y * 0.5, v], up, 0.021, 0x4b3324)
    g.strut(up, [u + 0.43, up[1] + 0.09, v + 0.13], 0.023, 0x4b3324)
  }
  g.endProp()
  scattered(g, x, z, width + 1, depth + 1, 36)
}

export function barrel(g: Batch, x: number, z: number, h = 0.91, r = 0.325) {
  g.frame(x, z, rngAt(x, z)() * 1.7)
  const id = g.beginProp('barrel')
  g.solid(0, 0, r * 1.95, r * 1.96, h, 'metal')
  g.pool(0, 0, 2.4, 2.4)
  g.surface = surface.metal
  const p = (j: number, y: number, s = 1): Vec => [
    Math.sin((j * Math.PI) / 6) * r * s,
    y,
    Math.cos((j * Math.PI) / 6) * r * s,
  ]
  for (let i = 0; i < 12; i++) {
    g.quad(
      p(i, 0),
      p(i + 1, 0),
      p(i + 1, h),
      p(i, h),
      0xffead1,
      section(prints.drum, (i % 4) / 4, ((i % 4) + 1) / 4)
    )
    for (const band of [0.07, 0.26, 0.7, 0.98]) {
      const y = h * band
      g.quad(
        p(i, y - 0.016, 1.04),
        p(i + 1, y - 0.016, 1.04),
        p(i + 1, y + 0.016, 1.04),
        p(i, y + 0.016, 1.04),
        steel
      )
    }
    g.quad(p(i, h), p(i + 1, h), [0, h - 0.19, 0], [0, h - 0.19, 0], ash)
  }
  g.surface = surface.render
  g.endProp()
  return id
}

export function barrier(g: Batch, x: number, z: number, yaw: number, w = 2.65) {
  g.frame(x, z, yaw)
  const id = g.beginProp('barrier')
  g.pool(0, 0, w * 1.75, 1.7)
  g.solid(0, 0, w, 0.66, 0.92)
  const l = -w * 0.5,
    r = w * 0.5,
    tint = 0x9b9b8e
  g.box(0, 0.09, 0, w, 0.18, 0.66, tint)
  for (const sign of [-1, 1]) {
    const p = sign * 0.33,
      t = sign * 0.115
    g.quad([l, 0.18, p], [r, 0.18, p], [r, 0.57, t], [l, 0.57, t], 0x8e8f84)
    g.quad([l, 0.57, t], [r, 0.57, t], [r, 0.92, t], [l, 0.92, t], 0xdcd2bc, prints.stripe)
    g.quad(
      [sign * l, 0.18, 0.33],
      [sign * l, 0.18, -0.33],
      [sign * l, 0.57, -0.115],
      [sign * l, 0.57, 0.115],
      0x7d7a70
    )
    g.quad(
      [sign * l, 0.57, 0.115],
      [sign * l, 0.57, -0.115],
      [sign * l, 0.92, -0.115],
      [sign * l, 0.92, 0.115],
      tint
    )
    g.box(sign * w * 0.36, 0.952, 0, 0.15, 0.076, 0.084, 0x5b4636)
    g.box(sign * w * 0.36, 0.96, 0, 0.081, 0.05, 0.09, 0x2d2521)
  }
  g.quad([l, 0.92, 0.115], [r, 0.92, 0.115], [r, 0.92, -0.115], [l, 0.92, -0.115], 0xafa995)
  if (rngAt(x, z)() < 0.44) {
    const u = l + 0.32
    g.box(u, 0.967, 0, 0.18, 0.094, 0.15, ash)
    g.surface = surface.beacon
    g.box(u, 1.084, 0, 0.123, 0.16, 0.12, 0xff8421)
    g.surface = surface.render
    g.box(u, 1.17, 0, 0.126, 0.018, 0.12, steel)
  }
  g.surface = surface.canvas
  if (rngAt(z, x)() > 0.32)
    g.quad(
      [r - 0.74, 0.2, 0.326],
      [r - 0.37, 0.2, 0.326],
      [r - 0.37, 0.56, 0.127],
      [r - 0.74, 0.56, 0.127],
      0xc7b99b,
      prints.curfew
    )
  g.surface = surface.render
  g.endProp()
  return id
}

export function occupationFence(g: Batch, x: number, z: number, yaw: number, w: number, sign?: Tile) {
  g.frame(x, z, yaw)
  g.beginProp('fence')
  g.solid(0, 0, w, 0.15, 2.34, 'metal')
  g.pool(0, 0, w * 1.6, 1.98)
  g.surface = surface.metal
  const n = Math.ceil(w / 2.5),
    s = w / n
  for (let i = 0; i <= n; i++) {
    const u = -w * 0.5 + i * s
    g.box(u, 1.18, 0, 0.092, 2.36, 0.094, steel)
    g.box(u, 0.083, 0, 0.31, 0.166, 0.64, 0x9f907b)
    g.solid(u, 0, 0.31, 0.64, 0.19)
    if (i === n) continue
    g.panel(u + s * 0.5, 1.17, 0, s, 1.98, prints.wire)
    if (!i || i === n - 1) g.strut([u, 0.18, 0], [u + s, 2.16, 0], 0.024, zinc)
  }
  for (const v of [0.18, 2.17, 2.3]) g.box(0, v, 0, w, 0.048, 0.067, zinc)
  g.surface = surface.canvas
  if (sign) {
    const tw = Math.min(4.5, w * 0.8)
    const th = (sign[3] / sign[2]) * tw
    g.panel(0, 1.5, 0.075, tw, th, sign)
    g.panel(0, 1.5, -0.075, -tw, th, sign, 0xb5b39a)
  }
  g.panel(0, 0.72, 0.066, w, 0.135, prints.cordon)
  g.surface = surface.render
  g.endProp()
}

export function shelter(g: Batch, x: number, z: number, yaw: number, w = 5.5, d = 4) {
  g.frame(x, z, yaw)
  const id = g.beginProp('shelter')
  g.pool(0, 0, w * 1.54, d * 1.74)
  const l = -w * 0.5,
    r = w * 0.5,
    f = d * 0.5,
    b = -f
  const peak = 3.31
  g.solid(0, b, w, 0.09, 2.21, 'wood')
  for (const side of [-1, 1]) {
    const u = side * w * 0.5
    g.solid(u, 0, 0.14, d, 2.24, 'wood')
    for (const v of [f, b]) g.box(u, 1.13, v, 0.11, 2.26, 0.11, steel)
    g.box(u, 2.16, 0, 0.12, 0.12, d, steel)
    g.surface = surface.canvas
    const color = side === 1 ? 0x736b4c : 0x586153
    const steps = 7
    for (let j = 0; j < steps; j++) {
      const a = b + (j * d) / steps,
        next = b + ((j + 1) * d) / steps
      const shade = j % 3 === 0 ? 0.81 : 1
      const drape = (t: number) => Math.sin((Math.PI * t) / steps)
      const sag1 = drape(j),
        sag2 = drape(j + 1)
      g.quad(
        [u, 0.1, a],
        [u, 0.1, next],
        [u, 2.12 - 0.08 * sag2, next],
        [u, 2.12 - 0.08 * sag1, a],
        color,
        blank,
        shade
      )
      const near: Vec = [u * 1.07, 2.09 - 0.08 * sag1, a],
        far: Vec = [u * 1.07, 2.09 - 0.08 * sag2, next]
      const end: Vec = [0, peak - 0.083 * sag2, next],
        start: Vec = [0, peak - 0.083 * sag1, a]
      const low: Vec = [u * 0.58, 2.52 - 0.26 * sag1, a],
        high: Vec = [u * 0.58, 2.52 - 0.26 * sag2, next]
      g.quad(near, far, high, low, 0x878160, blank, shade)
      g.quad(low, high, end, start, 0x918a68, blank, shade)
      if (j % 2 === 0) {
        g.strut(near, low, 0.021, 0x514b38)
        g.strut(low, start, 0.021, 0x544e38)
      }
    }
    g.surface = surface.fabric
    g.quad([u, 0.1, f], [u * 0.7, 0.1, f + 0.04], [u * 0.28, 2.15, f], [u, 2.15, f], 0x767151)
    g.surface = surface.canvas
    g.strut([u, 2.1, f], [0, peak, f], 0.061, steel)
  }
  g.quad([l, 0.1, b], [r, 0.1, b], [r, 2.15, b], [l, 2.15, b], 0x545845)
  for (const v of [b, f]) g.quad([l, 2.11, v], [r, 2.11, v], [0, peak, v], [0, peak, v], 0x5b604a)
  g.box(0, peak, 0, 0.1, 0.1, d + 0.18, cable)
  g.panel(0, 2.24, f + 0.08, w * 0.66, 0.63, prints.relief)
  g.solid(0, f - 0.42, w * 0.58, 0.64, 0.86, 'wood')
  g.box(0, 0.8, f - 0.42, w * 0.58, 0.12, 0.64, 0x8f7757)
  for (const u of [-1, 1]) {
    g.box(u, 0.37, f - 0.42, 0.08, 0.77, 0.52, 0x72583e)
    g.box(u, 0.98, f - 0.43, 0.39, 0.29, 0.26, 0x76634b)
  }
  g.surface = surface.light
  g.box(0, 2.05, 0.17, 0.94, 0.045, 0.089, 0xffd49a)
  g.surface = surface.render
  for (let i = 0; i < 3; i++) {
    const u = -w * 0.26 + i * 0.94
    g.solid(u, b + 0.43, 0.9, 0.72, 0.68, 'wood')
    g.box(u, 0.33, b + 0.43, 0.87, 0.66, 0.72, 0x655444)
    g.panel(u, 0.41, b + 0.8, 0.27, 0.25, prints.ration)
  }
  g.endProp()
  return id
}

// An original burned-out compact. The cabin is hollow, with torn pillars,
// stripped wheel rims, springs and curled metal instead of solid black glass.
export function wreck(g: Batch, x: number, z: number, yaw: number, paint = 0x764736, burning = false) {
  const rnd = rngAt(x, z)
  g.frame(x, z, yaw)
  ground(g, 0, 0, 3.71, 6.17, 0.019, prints.scorch)
  const id = g.beginProp('wreck')
  g.pool(0, 0, 3.8, 6.64)
  g.solid(0, 0, 1.83, 4.27, 1.38, 'wreck')
  g.surface = surface.metal
  g.box(0, 0.31, 0, 1.64, 0.24, 4.08, 0x302a26, true)
  g.box(0, 0.54, 1.67, 1.78, 0.44, 0.74, paint)
  g.box(0, 0.52, -1.47, 1.71, 0.32, 1.12, ash)
  g.box(0, 0.64, -0.83, 1.57, 0.41, 0.27, 0x372d29)
  g.box(0, 0.75, -1.41, 1.17, 0.31, 0.63, 0x302c28)
  for (let i = -2; i <= 2; i++) g.box(i * 0.19, 0.88, -1.41, 0.13, 0.15, 0.55, 0x4e3e32)
  for (const side of [-1, 1]) {
    const u = 0.865 * side
    g.box(u, 0.55, 0, 0.084, 0.51, 4.13, paint)
    g.box(u, 0.81, 0.13, 0.11, 0.08, 2.53, 0x58544b)
    g.box(u * 0.56, 0.57, 0.19, 0.61, 0.27, 0.64, 0x272623)
    g.box(u * 0.56, 0.81, 0.44, 0.57, 0.49, 0.15, 0x2e2f28)
    g.box(u * 0.56, 1.09, 0.45, 0.32, 0.15, 0.11, ash)
    g.box(u * 0.82, 0.61, 1.22, 0.25, 0.23, 0.26, ash)
    for (const v of [-1.4, 1.38]) {
      const h = 0.29 + rnd() * 0.047
      const pt = (i: number, r: number, m: number): Vec => [
        u * m,
        h + Math.cos((i * Math.PI) / 6) * r,
        v + Math.sin((i * Math.PI) / 6) * r,
      ]
      for (let i = 0; i < 12; i++) {
        const radius = 0.312 + rnd() * 0.016
        g.quad(
          pt(i, radius, 1.09),
          pt(i + 1, radius, 1.09),
          pt(i + 1, radius, 0.81),
          pt(i, radius, 0.81),
          0x171816
        )
        g.quad(pt(i, radius, 1.09), pt(i + 1, radius, 1.09), pt(i + 1, 0.212, 1.1), pt(i, 0.212, 1.1), 0x21211e)
        g.quad(
          pt(i, 0.212, 1.1),
          pt(i + 1, 0.212, 1.1),
          pt(i + 1, 0.06, 1.09),
          pt(i, 0.06, 1.09),
          i % 2 === 1 ? 0x514b44 : ash
        )
      }
    }
    const corner: Vec = [u * 0.85, 1.37 + rnd() * 0.07, -0.44]
    const rear: Vec = [u * 0.84, 1.35 + rnd() * 0.09, 0.82]
    g.strut([u, 0.74, -1.04], corner, 0.046, steel)
    g.strut(corner, rear, 0.055, ash)
    g.strut(rear, [u, 0.77, 1.41], 0.082, 0x442f27)
    g.strut([u, 0.82, 0.16], [u * 0.86, 1.39, 0.14], 0.042, 0x382d27)
    for (const v of [-0.54, 0.59]) g.box(u * 1.08, 0.72, v, 0.04, 0.034, 0.15, zinc)
    for (const v of [-0.97, 0.16, 1.12]) g.box(u * 1.055, 0.61, v, 0.032, 0.47, 0.026, 0x2d2521)
    g.box(u * 0.71, 0.72, 2.04, 0.42, 0.13, 0.045, 0x681b12)
    g.box(u * 0.73, 0.62, -2.05, 0.37, 0.21, 0.03, ash)
  }
  g.quad([-0.74, 1.4, 0.84], [0.72, 1.37, 0.77], [0.76, 1.42, -0.45], [-0.7, 1.38, -0.43], 0x41342f)
  g.box(0, 0.28, -2.08, 1.84, 0.13, 0.18, steel)
  g.box(0, 0.37, 2.07, 1.79, 0.124, 0.14, 0x463833)
  g.box(0, 0.58, 2.05, 0.48, 0.13, 0.025, 0x9f967e)
  const left: Vec = [-0.86, 1.01 + rnd() * 0.4, -1.58]
  g.quad([-0.84, 0.79, -0.85], [0.82, 0.81, -0.86], [0.8, 1.31, -1.77], left, paint)
  g.strut(left, [0.77, 1.28, -1.78], 0.034, cable)
  if (burning) {
    g.surface = surface.light
    for (let k = 0; k < 12; k++)
      g.box(
        (rnd() - 0.5) * 1.46,
        0.92 + rnd() * 0.06,
        -1.86 + rnd() * 0.36,
        0.036 + rnd() * 0.12,
        0.063,
        0.069,
        0xff520c
      )
  }
  g.surface = surface.render
  g.endProp()
  scattered(g, x, z, 5.2, 6.4, 49)
  return id
}

// Tall weathered containers fill the old loading bays. Separate prismatic
// boards and hinges keep their silhouettes readable against the light.
export function skip(g: Batch, x: number, z: number, yaw: number) {
  g.frame(x, z, yaw)
  g.beginProp('bin')
  g.pool(0, 0, 2.86, 2.2)
  g.solid(0, 0, 1.72, 1.04, 1.38, 'metal')
  g.surface = surface.metal
  g.box(0, 0.71, 0, 1.59, 1.17, 0.93, 0x445850)
  g.box(0, 1.22, 0, 1.73, 0.14, 1.03, 0x293a39)
  g.box(0, 1.33, -0.23, 1.68, 0.09, 0.52, 0x262822)
  g.box(0, 1.31, 0.21, 1.59, 0.05, 0.4, 0x1b201b)
  for (const u of [-0.72, 0.72]) {
    for (const v of [-0.37, 0.35]) g.box(u, 0.09, v, 0.12, 0.18, 0.17, ash)
    g.box(u, 0.7, 0.479, 0.054, 1, 0.058, 0x47604d)
    g.box(u, 0.76, -0.48, 0.055, 0.93, 0.068, 0x443d32)
    g.box(u, 0.93, 0.52, 0.11, 0.24, 0.046, ochre)
  }
  g.panel(0.14, 0.81, 0.47, 0.36, 0.48, prints.curfew)
  g.panel(-0.32, 0.56, 0.475, 0.25, 0.32, prints.ration)
  g.surface = surface.render
  g.endProp()
}

// Short sections of broken kerb sit on the painted road joint. Their highest
// lip is 8 cm. The sidewalk stays traversable even with the street clutter.
export function gutter(g: Batch, x: number, z: number, yaw: number, drain: boolean) {
  const rand = rngAt(x, z)
  g.frame(x, z, yaw)
  g.pool(0, 0, 9, 0.78)
  for (let i = 0; i < 6; i++) {
    const u = (i - 2.5) * 0.81
    const age = rand()
    const h = 0.045 + rand() * 0.028
    if (age < 0.32) {
      for (let j = 0; j < 5; j++) {
        const size = 0.064 + rand() * 0.18
        chunk(
          g,
          u + rand() * 0.62 - 0.31,
          0.004,
          (rand() - 0.5) * 0.24,
          size,
          rand() * 0.075,
          0.13,
          rand() * 0.9,
          0x776b59
        )
      }
    } else {
      const front = 0.135 + rand() * 0.04
      const chips = rand() * 0.055
      g.quad(
        [u - 0.397, h, -0.14],
        [u + 0.394, h, -0.14],
        [u + 0.39, h * 0.91, front - chips],
        [u - 0.358, h, front],
        0x928779
      )
      g.quad(
        [u - 0.358, 0, front + 0.011],
        [u + 0.39, 0, front + 0.011 - chips],
        [u + 0.39, h * 0.91, front - chips],
        [u - 0.358, h, front],
        0x5d564a
      )
      g.quad([u - 0.397, 0, -0.14], [u - 0.358, 0, front], [u - 0.358, h, front], [u - 0.397, h, -0.14], 0x545047)
    }
  }
  if (!drain) return
  g.surface = surface.metal
  ground(g, 0, 0.49, 0.82, 0.59, 0.008, blank, 0x141b1a)
  for (const s of [-1, 1]) g.box(s * 0.39, 0.023, 0.49, 0.046, 0.026, 0.64, steel)
  for (let i = 0; i < 7; i++) g.box(0, 0.026, 0.233 + i * 0.084, 0.74, 0.032, 0.038, steel)
  g.surface = surface.render
}
