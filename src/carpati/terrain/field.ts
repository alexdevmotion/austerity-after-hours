import { arch, passRoad, terraces, trailStop } from './line.ts'
import { nearestPass, passAt, type Nearest } from './chain.ts'
import {
  highLake,
  reservoir,
  pool,
  riverAxis,
  tailrace,
  coastDistance,
  ogee,
  smooth,
  mix,
  waters,
} from './shore.ts'

const lots = Object.values(terraces).map((p) => ({ ...p, sin: Math.sin(p.yaw), cos: Math.cos(p.yaw) }))
export const footings = [0.16, 0.38, 0.655, 0.926].map((t, i) => ({
  y: [116, 156, 184, 199][i],
  x: -1240 - t * 420,
  z: -2214 + t * 322,
  t,
}))
export const viaducts = [
  { start: 2612, end: 2784, drop: 52 },
  { start: 3264, end: 3400, drop: 31 },
  { start: 9555, end: 9644, drop: 29 },
]
export function hash(x: number, z: number) {
  let k = Math.imul(x, 11959) ^ Math.imul(z, 57859)
  k = Math.imul(k ^ (k >>> 15), 0x2c1b3c6d)
  k = Math.imul(k ^ (k >>> 12), 0x297a2d39)
  return ((k ^ (k >>> 15)) >>> 0) / 2147483648 - 1
}
export function noise(x: number, z: number) {
  const i = Math.floor(x),
    j = Math.floor(z),
    a = x - i,
    b = z - j,
    t = a * a * (3 - 2 * a)
  return mix(mix(hash(i, j), hash(i + 1, j), t), mix(hash(i, j + 1), hash(i + 1, j + 1), t), b * b * (3 - 2 * b))
}
export function padDistance(x: number, z: number, p: (typeof lots)[number]) {
  const dx = x - p.x,
    dz = z - p.z,
    u = Math.abs(dx * p.cos - dz * p.sin) - p.w * 0.5,
    d = -p.sin * dx - p.cos * dz
  return Math.max(u, -d - 11.4, d - p.d)
}
// The broad divide is a set of broken folds. Peak slopes are horizontal
// metres per vertical metre, with separate long and cross-ridge axes.
const peaks = [
  [762, 1870, 187, 1.3, 1.9],
  [1020, 1530, 273, 1.22, 1.6],
  [1220, 1470, 246, 1.45, 1.15],
  [1310, 1668, 335, 1.3, 1.2],
  [1518, 1580, 376, 1.38, 1.16],
  [1660, 1520, 394, 1.04, 0.94],
  [1760, 1523, 352, 1, 0.95],
  [1965, 1533, 419, 1.03, 1.17],
  [2096, 1621, 415, 1.23, 0.95],
  [2300, 1734, 444, 1.52, 1.09],
  [2408, 1840, 431, 1.36, 1.5],
  [2158, 2020, 359, 1.2, 1.87],
  [2368, 2170, 409, 1.5, 1.4],
  [2000, 2340, 241, 1.55, 1.7],
  [1640, 2450, 312, 1.56, 1.16],
  [1337, 2421, 211, 1.95, 1.12],
  [946, 2444, 274, 1.76, 1.02],
  [729, 2371, 213, 1.26, 1.34],
  [986, 1931, 214, 1.3, 1.27],
  [1100, 2050, 188, 1.18, 1.17],
  [2310, 1091, 197, 1.21, 1.63],
  [2065, 941, 159, 0.98, 1.02],
  [1936, 1391, 246, 1.21, 1.14],
  [1400, 738, 171, 1.1, 1.17],
  [1855, 699, 172, 1.02, 1],
  [2024, 651, 100, 1.4, 1.2],
  [846, 1024, 106, 1.28, 1.17],
  [1257, 1129, 144, 1.05, 1.2],
  [2231, 634, 178, 1.42, 1.21],
  [2441, 933, 212, 1.17, 1.75],
]
function geology(u: number, v: number) {
  const wx = u + noise(u * 0.0091, v * 0.0091) * 47,
    wz = v + noise(v * 0.0074 + 13.6, u * 0.0074) * 59
  const mountain = smooth(1010, 1810, v) * smooth(735, 1300, u)
  let h = 28 + mountain * (138 - 95 * smooth(2030, 2400, v)) + smooth(1400, 2100, u) * 56
  for (const [x, z, height, rx, rz] of peaks) {
    const dx = Math.abs((wx - x) / rx),
      dz = Math.abs((wz - z) / rz)
    if (dx > height || dz > height) continue
    h = Math.max(h, height - Math.max(0.94 * dx + 0.39 * dz, 0.81 * dz + 0.53 * dx))
  }
  const folded = 1 - Math.abs(noise((u + v * 0.33) * 0.019, v * 0.008))
  return h + noise(u * 0.008, v * 0.01) * 24 + (folded - 0.64) * Math.min(47, h * 0.145)
}
const span = 12,
  origin = 564,
  N = 165
const id = (i: number, j: number) => i + j * N
let surface: Float32Array | undefined
function relief() {
  const base = new Float32Array(N * N),
    pin = new Float32Array(N * N),
    pull = new Float32Array(N * N)
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const k = id(i, j)
      base[k] = geology(origin + i * span, origin + j * span)
    }
  pin.set(base)
  function anchor(x: number, z: number, y: number, strength = 1) {
    const u = (-x - origin) / span,
      v = (-z - origin) / span,
      i = Math.floor(u),
      j = Math.floor(v)
    if (i < 0 || j < 0 || i > N - 2 || j > N - 2) return
    for (let b = j; b <= j + 1; b++)
      for (let a = i; a <= i + 1; a++) {
        const n = id(a, b),
          w = Math.min(1, strength * 1.6 * (1 - Math.abs(a - u)) * (1 - Math.abs(b - v)))
        if (w > pull[n]) {
          pin[n] = y
          pull[n] = w
          base[n] = y
        }
      }
  }
  for (const p of passRoad) {
    if (p.s > arch.start + 8 && p.s < arch.end - 8) continue
    anchor(p.x, p.z, p.y)
  }
  for (const p of lots)
    for (let u = -p.w / 2; u < p.w / 2 + 4; u += 6)
      for (let v = 0; v <= p.d + 4; v += 6) {
        anchor(p.x + u * p.cos - v * p.sin, p.z - u * p.sin - v * p.cos, p.y)
      }
  for (let b = 0; b < 44; b++) {
    const t = b / 44
    anchor(-1240 - t * 420, -2214 + t * 322, 66 + t * 172 + 31 * Math.sin(t * Math.PI), 0.35)
  }
  // Diffuse the residual, not the topography. The long ridgelines and
  // scree fans survive while a road cut loses its influence across a valley.
  const bias = base.slice()
  for (let n = 0; n < 31; n++)
    for (let j = 1; j < N - 1; j++)
      for (let i = 1; i < N - 1; i++) {
        const k = id(i, j)
        const avg = (base[k - 1] + base[k + 1] + base[k - N] + base[k + N]) * 0.25
        base[k] = mix(mix(avg, bias[k], 0.051), pin[k], pull[k])
      }
  return (surface = base)
}
function broad(u: number, v: number) {
  const a = surface ?? relief(),
    x = (u - origin) / span,
    z = (v - origin) / span,
    i = Math.floor(x),
    j = Math.floor(z),
    k = id(i, j)
  return mix(mix(a[k], a[k + 1], x - i), mix(a[k + N], a[k + N + 1], x - i), z - j)
}
function shore(h: number, d: number, y: number, width: number, rate: number) {
  if (d < -width) return h
  if (d > 0) return y - Math.min(y - 0.025, d * 0.45)
  return mix(y - rate * d, Math.max(y - 0.035 * d, h), smooth(0, width, -d))
}
function guide(h: number, x: number, z: number, p: Nearest) {
  const u = -x,
    v = -z
  if (u > 1160 && u < 1740 && v > 1840 && v < 2280) {
    const t = ((u - 1240) * 420 + (2214 - v) * 322) / (420 ** 2 + 322 ** 2),
      lateral = Math.abs((u - 1240) * 322 + (v - 2214) * 420) / 529.22
    if (t > 0 && t < 1 && lateral < 56) {
      const cap = t < 0.18 ? 66 + t * 353 : t > 0.9 ? 238 - (1 - t) * 152 : 103 + t * 140
      const w = 1 - smooth(16, 56, lateral)
      h = mix(h, Math.min(h, cap), w)
    }
  }
  for (const t of lots) {
    if (Math.abs(x - t.x) > 168 || Math.abs(z - t.z) > 168) continue
    const gap = padDistance(x, z, t)
    if (gap < 3) return t.y
    const m = t === lots[2] || t === lots[3] ? 24 : 39
    if (gap < m) h = mix(t.y, h, smooth(3, m, gap))
  }
  const rise = mix(p.y, h, smooth(8.7, 34, p.distance))
  if (u > 1200 && u < 1700 && v > 1895 && v < 2200)
    for (const t of footings) {
      const rr = (x - t.x) ** 2 + (z - t.z) ** 2
      if (rr < 11 * 11) return mix(t.y, rise, smooth(5, 11, Math.sqrt(rr)))
    }
  if (u > 1778 && u < 1806 && v > 1766 && v < 1794) {
    return mix(236, rise, smooth(6, 11, Math.hypot(x - trailStop.x, z - trailStop.z)))
  }
  return rise
}
function rock(x: number, z: number, p: Nearest) {
  const u = -x,
    v = -z
  let h = broad(u, v)
  const amp = Math.min(1, h / 173)
  const crag =
    (noise(u * 0.034 + v * 0.012, v * 0.029) * 8 +
      noise(v * 0.109, u * 0.073) * 2.4 +
      noise(u * 0.211, v * 0.25) * 0.7) *
    (0.3 + 0.7 * amp)
  h += crag
  if (u > 1150 && u < 2040 && v > 790 && v < 1620) {
    const d = reservoir(x, z)
    h = shore(h, d, waters.vidraru.y, 89, 0.54)
  }
  if (u > 1500 && u < 2110 && v > 1510 && v < 1920) {
    const d = highLake(x, z)
    h = shore(h, d, waters.balea.y, 73, 0.43)
    // Bare rock and a low moraine along the walking shore.
    const bank = (1 - smooth(34, 66, Math.abs(u - 1793))) * smooth(1730, 1780, v) * (1 - smooth(1801, 1830, v))
    if (d < 0) h = mix(h, 235.25 + Math.min(2.75, -0.055 * d), bank)
  }
  if (u > 945 && u < 1180 && v > 1990 && v < 2300) {
    const inner = (1 - smooth(35, 106, Math.abs(u - 1064))) * smooth(2020, 2090, v) * (1 - smooth(2212, 2270, v))
    const bed = 65.1 + 61 * (1 - smooth(2107, 2187, v)) + 9 * (1 - smooth(2135, 2162, v))
    h = mix(h, bed + crag * 0.25, inner)
    h = shore(h, pool(x, z), waters.cataract.y, 48, 0.21)
  }
  if (u > 1400 && u < 1800 && v < 1060) {
    const lateral = Math.abs(u - riverAxis(v))
    const incision = 1 - smooth(20, 126, lateral)
    if (v < 1022)
      h = mix(h, 1.15 + Math.max(0, lateral - 10) * 0.51 + crag * 0.21, incision * (1 - smooth(993, 1022, v)))
    h = shore(h, tailrace(x, z), waters.arges.y, 21, 0.14)
  }
  if (p.s > arch.start - 45 && p.s < arch.end + 45 && p.distance < 110) {
    const dy = ogee(x, z)
    const mouth = smooth(arch.start - 8, arch.start + 51, p.s) * (1 - smooth(arch.end - 51, arch.end + 8, p.s))
    const gap = mouth * (1 - smooth(27, 95, Math.abs(dy)))
    h = mix(h, mix(1.02 + Math.abs(u - 1600) * 0.21, 47, smooth(-5, 5, dy)), gap)
  }
  // The old village sits on an alluvial fan. Carry a low shoulder behind
  // the church and ease it back into the divide beyond the farm track.
  if (u < 1200 && v > 1120 && v < 1950) {
    const dx = Math.max(0, u - 847, 736 - u),
      dz = Math.max(0, Math.abs(v - 1535) - 76)
    const d = Math.hypot(dx, dz)
    const bench =
      21 + d * (0.107 + 0.00156 * d) + (0.61 * crag + 5 * noise(u * 0.017, v * 0.012)) * smooth(6, 87, d)
    h = mix(h, Math.min(h, bench), 1 - smooth(203, 332, d))
  }
  h = guide(h, x, z, p)
  return h
}

function drySurface(x: number, z: number, p: Nearest) {
  if (p.distance < 8.7) {
    // Correct the small along-strip displacement between a chord normal
    // and the interpolated kerb normal. Wheels share the same crossfall.
    const correction = (p.x - x) * Math.sin(p.yaw) + (p.z - z) * Math.cos(p.yaw)
    if (Math.abs(correction) < 0.0002) return p.y
    const first = passAt(p.s + correction)
    const d = (first.x - x) * Math.sin(first.yaw) + (first.z - z) * Math.cos(first.yaw)
    return Math.abs(d) < 0.002 ? first.y : passAt(first.s + d).y
  }
  let h = rock(x, z, p)
  if (p.s > arch.start - 15 && p.s < arch.end + 15 && p.distance < 60) {
    const t = smooth(arch.start - 5, arch.start + 44, p.s) * (1 - smooth(arch.end - 44, arch.end + 5, p.s))
    h = mix(h, ogee(x, z) > 0 ? 52 : 1.4 + Math.abs(x + 1600) * 0.29, t * (1 - smooth(10, 55, p.distance)))
  }
  for (const b of viaducts)
    if (p.s > b.start && p.s < b.end && p.distance < 110) {
      const t = Math.sin((Math.PI * (p.s - b.start)) / (b.end - b.start))
      h -= b.drop * t * (1 - smooth(19, 110, p.distance))
    }
  const edge = coastDistance(x, z)
  const shore = (1 - smooth(0, 46, -edge)) * smooth(8.7, 22, p.distance)
  return Math.max(0, mix(h, 0, shore))
}
export function elevation(x: number, z: number) {
  if (x > -610 || z > -610 || x < -2480 || z < -2480 || x + z > -1370 || coastDistance(x, z) > 0) return 0
  const p = nearestPass(x, z)
  return drySurface(x, z, p)
}
export function bedrock(x: number, z: number, p: Nearest) {
  if (coastDistance(x, z) >= 0 || x > -610 || z > -610) return -0.23
  if (p.s > arch.start - 34 && p.s < arch.end + 34 && p.distance < 8.72) {
    const d = ogee(x, z),
      amp = smooth(arch.start - 6, arch.start + 46, p.s) * (1 - smooth(arch.end - 46, arch.end + 6, p.s))
    return mix(p.y - 0.061, mix(1.4 + Math.abs(x + 1600) * 0.29, 52, smooth(-4, 5, d)), amp)
  }
  if (p.distance < 8.72) {
    for (const b of viaducts)
      if (p.s >= b.start && p.s <= b.end)
        return p.y - b.drop * Math.sin((Math.PI * (p.s - b.start)) / (b.end - b.start)) - 0.3
    return p.y - 0.057
  }
  return drySurface(x, z, p) - 0.057 * (1 - smooth(8.7, 9.84, p.distance))
}
