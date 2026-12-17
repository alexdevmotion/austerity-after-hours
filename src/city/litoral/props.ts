import { type Batch, surface, type Vec } from '../batch.ts'
import { art } from './paint.ts'
import { lathe, turn } from './shape.ts'
export const white = 0xfff1d8,
  sand = 0xe6d4ad,
  coral = 0xd94e35,
  blue = 0x1f6686,
  azure = 0x148b97,
  navy = 0x17465c,
  cocoa = 0x71503b,
  tar = 0x292c33,
  yellow = 0xf5b338

export function buoy(g: Batch, x: number, y: number, z: number, r: number, standing = false) {
  function p(i: number, j: number): Vec {
    const a = (turn * i) / 16,
      b = (turn * j) / 6
    const d = r * (0.771 + 0.229 * Math.cos(b)),
      v = 0.209 * r * Math.sin(b)
    return standing
      ? [x + d * Math.cos(a), y + d * Math.sin(a), z + v]
      : [x + d * Math.cos(a), y + v, z + d * Math.sin(a)]
  }
  for (let i = 0; i < 16; i++)
    for (let j = 0; j < 6; j++)
      g.quad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), i % 4 ? 0xec572c : white)
}

export function bed(g: Batch, x: number, z: number, w: number, d: number, tint = 0xffffff) {
  g.surface = surface.canvas
  g.box(x, 0.169, z, w, 0.338, d, 0xcbbea5)
  g.solid(x, z, w, d, 0.38)
  g.box(x, 0.325, z, w - 0.129, 0.066, d - 0.13, 0x523c2c)
  const n = Math.max(1, Math.ceil(w / 1.211))
  g.surface = surface.fabric
  for (let i = 0; i < n; i++) {
    const u = x - w / 2 + (w * (i + 0.5)) / n
    const l = (w * 0.546) / n
    for (const s of [-1, 1]) {
      const h = 0.98 + 0.086 * Math.sin(i * 17 + s * x)
      g.quad(
        [u - l, 0.32, z + s * d * 0.25],
        [u + l, 0.32, z - s * d * 0.24],
        [u + l, h, z - s * d * 0.358],
        [u - l, h, z + s * d * 0.39],
        tint,
        art.flowers
      )
    }
  }
  g.surface = surface.canvas
}

export function pennants(b: Batch, a: Vec, c: Vec, sag = 0.57) {
  const count = Math.floor(Math.hypot(a[0] - c[0], a[2] - c[2]) / 0.777)
  const at = (i: number): Vec => {
    const f = i / count
    return [a[0] + f * (c[0] - a[0]), a[1] + f * (c[1] - a[1]) - sag * 4 * f * (1 - f), a[2] + f * (c[2] - a[2])]
  }
  for (let i = 0; i < count; i++) {
    b.surface = surface.canvas
    b.strut(at(i), at(i + 1), 0.01, tar)
    if (i === 0 || i === count - 1) continue
    const [x, y, z] = at(i + 0.5),
      p: Vec = [x + 0.052, y - 0.448, z - 0.083]
    b.surface = surface.fabric
    b.quad(p, p, at(i + 0.838), at(i + 0.162), [coral, white, yellow, azure, white, blue][i % 6])
  }
  b.surface = surface.canvas
}

export function bench(g: Batch, x: number, z: number, yaw: number, color = cocoa) {
  g.frame(x, z, yaw)
  g.solid(0, 0, 2.38, 0.68, 0.77)
  g.surface = surface.canvas
  for (const s of [-1, 1]) {
    g.box(0.926 * s, 0.221, 0, 0.142, 0.451, 0.532, 0xcac1ae)
    g.strut([0.926 * s, 0.43, -0.23], [0.926 * s, 0.896, -0.367], 0.048, tar)
  }
  g.surface = surface.wood
  for (let i = 0; i < 3; i++) g.box(0, 0.468, 0.206 - i * 0.179, 2.347, 0.066, 0.153, color)
  for (let i = 0; i < 2; i++) g.box(0, 0.678 + i * 0.148, -0.247 - i * 0.044, 2.35, 0.116, 0.044, color)
  g.surface = surface.canvas
}

export function lantern(g: Batch, x: number, z: number, arms = 3) {
  g.frame(x, z)
  g.surface = surface.canvas
  g.box(0, 2.071, 0, 0.113, 4.14, 0.114, 0xe2d7be)
  g.box(0, 0.372, 0, 0.233, 0.744, 0.228, 0x746e64)
  g.solid(0, 0, 0.217, 0.217, 4.24)
  for (let i = 0; i < arms; i++) {
    const a = (turn * i) / arms
    const u = Math.sin(a) * 0.429,
      v = Math.cos(a) * 0.429
    g.strut([0, 3.713, 0], [u, 4.075, v], 0.042, 0x504438)
    g.box(u, 4.109, v, 0.197, 0.129, 0.19, navy)
    g.surface = surface.light
    lathe(
      g,
      u,
      v,
      [
        [4.151, 0.122],
        [4.312, 0.219],
        [4.458, 0.149],
        [4.521, 0],
      ],
      0xf2daae,
      5
    )
    g.surface = surface.canvas
  }
}

export function table(g: Batch, b: Batch, x: number, z: number, c: number) {
  g.surface = surface.canvas
  g.box(x, 0.081, z, 0.455, 0.101, 0.455, 0xc0ad8e)
  g.strut([x, 0.088, z], [x, 0.811, z], 0.081, white)
  lathe(
    g,
    x,
    z,
    [
      [0.801, 0.644],
      [0.865, 0.66],
      [0.865, 0],
    ],
    white,
    9
  )
  g.solid(x, z, 1.71, 1.75, 0.835)
  for (const s of [-1, 1]) {
    const a = x + s * 0.849
    b.surface = surface.canvas
    b.box(a, 0.458, z, 0.465, 0.079, 0.477, c, true)
    b.box(a + s * 0.211, 0.781, z, 0.065, 0.201, 0.511, c, true)
    for (const u of [-1, 1]) {
      b.strut([a + s * 0.214, 0.02, z + u * 0.205], [a + s * 0.214, 0.819, z + u * 0.205], 0.029, tar)
      b.strut([a - s * 0.214, 0.014, z + u * 0.205], [a - s * 0.214, 0.44, z + u * 0.205], 0.026, tar)
    }
  }
}

export function canopy(g: Batch, x: number, z: number, y: number, r: number, tone: number) {
  g.surface = surface.canvas
  g.box(x, y * 0.5, z, 0.055, y, 0.054, 0xf5dfb0)
  const n = 12
  const p = (j: number, t: number): Vec => [
    x + Math.sin((j * turn) / n) * t * r,
    y + r * (0.364 - 0.36 * t * t),
    z + Math.cos((j * turn) / n) * t * r,
  ]
  const tip = p(0, 0)
  for (let i = 0; i < n; i++) {
    const c = i % 2 ? tone : white
    const a = p(i, 0.587),
      b = p(i + 1, 0.587)
    g.quad(a, b, tip, tip, c)
    const u = p(i, 1),
      v = p(i + 1, 1)
    g.quad(u, v, b, a, c, undefined, 0.934)
    const dip: Vec = [(u[0] + v[0]) / 2, y - 0.123 * r, (u[2] + v[2]) / 2]
    g.quad(u, v, dip, dip, c, undefined, 0.82)
  }
  g.box(tip[0], tip[1], tip[2], 0.109, 0.158, 0.099, tone)
}

export function awning(g: Batch, x: number, y: number, z: number, width: number, reach: number, tone: number) {
  g.surface = surface.canvas
  const count = Math.round(width / 0.58)
  for (let j = 0; j < count; j++) {
    const a = x - width / 2 + (j * width) / count,
      b = a + width / count,
      c = j % 2 ? white : tone
    g.quad([a, y - 0.36, z + reach], [b, y - 0.36, z + reach], [b, y, z], [a, y, z], c)
    g.quad(
      [a, y - 0.623, z + reach],
      [b, y - 0.623, z + reach],
      [b, y - 0.36, z + reach],
      [a, y - 0.36, z + reach],
      c
    )
  }
  for (const side of [-0.46, 0.46]) {
    const u = x + side * width
    g.strut([u, y - 1.11, z], [u, y - 0.393, z + reach], 0.034, sand)
  }
  g.overhang(x, y - 0.176, z + reach / 2, width, 0.59, reach)
}

// Swathes of low vegetation are permeable. Each clump shares the broad
// spray with the trees, angled to let the leaves spill over paving edges.
export function hedgerow(g: Batch, x: number, z: number, width: number, seed: number) {
  const n = Math.ceil(width / 0.941)
  const tint = [0xa0cc7f, 0xddf79f, 0xc0e692, 0x98c88a]
  const finish = g.surface
  g.surface = surface.canvas
  for (let i = 0; i < n; i++) {
    const u = x + width * ((i + 0.5) / n - 0.5)
    const a = seed + i * 3.757
    const v = z + 0.231 * Math.sin(1.48 * a)
    const h = 0.735 + 0.249 * Math.cos(0.82 * a)
    const leaf = (j: number, k: number): Vec => [
      u + j * (0.675 + k * 0.293),
      -0.083 + k * h,
      v + 0.416 * j * Math.sin(a) + 0.21 * k,
    ]
    g.quad(leaf(-1, 0), leaf(1, 0), leaf(1, 1), leaf(-1, 1), tint[i % 4], i % 4 === 2 ? art.flowers : art.shrub)
    if (i % 2 === 0)
      g.quad(
        [u - 0.26, 0.021, v - 0.597],
        [u + 0.29, 0.021, v + 0.59],
        [u + 0.511, h * 0.906, v + 0.688],
        [u - 0.417, h, v - 0.679],
        white,
        art.shrub,
        0.77
      )
  }
  g.surface = finish
}
