import * as T from 'three'
import { Batch, surface, tagProp, type Vec } from './batch.ts'
import { random, type Tile } from './atlas.ts'
import { ink } from './queue-paper.ts'
import { marketCrates, queueRails, ramp } from './queue-life.ts'

const dark = 0x202120,
  steel = 0x808781,
  linen = 0xecd9b1,
  trim = 0xe6e1d3
const cobalt = 0x1a4f82,
  red = 0xc42920,
  amber = 0xffb03f,
  green = 0x155345,
  mint = 0x90bca3
const tau = 2 * Math.PI

function round(g: Batch, x: number, y: number, z: number, profile: number[][], color: number, faces = 10) {
  function at(i: number, j: number): Vec {
    const radius = profile[j][0]
    return [x + Math.sin((i * tau) / faces) * radius, y + profile[j][1], z + Math.cos((i * tau) / faces) * radius]
  }
  for (let i = 0; i < faces; i++)
    for (let j = 1; j < profile.length; j++)
      g.quad(
        at(i, j - 1),
        at(i + 1, j - 1),
        at(i + 1, j),
        at(i, j),
        color,
        undefined,
        0.8 + 0.17 * Math.cos((i * tau) / faces)
      )
}

function hanging(g: Batch, a: Vec, b: Vec, fall: number, radius: number, tint: number) {
  let prev = a
  for (let i = 1; i <= 9; i++) {
    const t = i / 9
    const next: Vec = [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t - 4 * t * (1 - t) * fall,
      a[2] + (b[2] - a[2]) * t,
    ]
    g.strut(prev, next, radius, tint)
    prev = next
  }
}

function placard(g: Batch, x: number, y: number, z: number, w: number, h: number, tile: Tile) {
  const prior = g.surface
  g.surface = surface.canvas
  g.box(x, y, z, w + 0.035, h + 0.035, 0.034, dark, true)
  g.panel(x, y, z + 0.019, w, h, tile)
  for (const s of [-1, 1])
    for (const v of [-1, 1])
      g.box(x + s * (w * 0.5 - 0.026), y + v * (h * 0.5 - 0.026), z + 0.023, 0.016, 0.016, 0.007, steel)
  g.surface = prior
}

function shell(g: Batch, office: boolean) {
  const width = office ? 4.46 : 5.4,
    edge = width * 0.5
  const enamel = office ? cobalt : green
  const first = office ? trim : mint
  const box = g.box.bind(g)
  const roof = office ? 3.22 : 3.37
  g.pool(0, 0.27, width * 1.6, 4.6)
  g.pool(0, -0.7, width * 1.47, 2.4)
  g.surface = surface.metal
  box(0, 0.1, 0, width, 0.2, 2.12, dark)
  box(0, 1.67, -1.02, width, 3, 0.12, first)
  for (const s of [-1, 1]) {
    box((edge - 0.055) * s, 1.62, 0, 0.11, 3.04, 2.14, enamel)
    for (let i = 0; i < 18; i++) box((edge + 0.005) * s, 1.57, -1.01 + i * 0.119, 0.036, 2.86, 0.062, first)
    box((edge - 0.034) * s, 1.6, 1.047, 0.118, 3.02, 0.101, enamel)
    box((edge + 0.027) * s, 1.22, 0, 0.05, 0.083, 2.21, enamel)
  }
  for (let i = 0; i < 30; i++) box(((i - 14.5) * width) / 30, 1.62, -1.092, 0.07, 2.93, 0.047, enamel)
  box(0, 0.54, 1.01, width - 0.07, 0.9, 0.13, enamel)
  for (let i = 0; i < 32; i++)
    box(((i - 15.5) * (width - 0.21)) / 32, 0.566, 1.083, (width - 0.21) / 32 - 0.012, 0.692, 0.028, first)
  box(0, 0.965, 0.11, width - 0.21, 0.097, 1.98, dark)
  box(0, 0.125, 1.073, width, 0.103, 0.08, steel)
  box(0, 2.717, 0, width + 0.085, 0.126, 2.45, enamel, true)
  box(0, roof - 0.31, 0, width, 0.59, 2.16, enamel)
  box(0, roof, 0, width + 0.23, 0.092, 2.48, steel, true)
  box(0, roof - 0.048, 1.224, width + 0.245, 0.109, 0.066, enamel)
  box(0, roof + 0.047, -0.06, width - 0.1, 0.029, 1.98, dark)
  for (let i = -9; i <= 9; i++) box((i * width) / 20, roof + 0.069, -0.06, 0.16, 0.028, 1.96, steel)
  g.surface = surface.canvas
  box(0, 1.55, -0.935, width - 0.17, 1.94, 0.04, 0x383b30)
  box(0, 2.647, 0.11, width - 0.12, 0.04, 2.16, dark, true)
  for (const x of [-1.23, 0.12, 1.25]) {
    box(x, 2.563, 0.49, 0.79, 0.095, 0.152, steel, true)
    g.surface = surface.light
    box(x, 2.495, 0.49, 0.74, 0.052, 0.095, 0xffdf98, true)
    g.surface = surface.canvas
  }
  hanging(g, [-edge, 2.64, 0.94], [edge, 2.68, 0.64], 0.126, 0.013, dark)
  // Large hand-painted fascias with deep returns on both corners.
  const fasciaHeight = office ? 0.556 : 0.635
  box(0, 2.93, 1.195, width + 0.08, fasciaHeight + 0.056, 0.18, dark, true)
  g.panel(0, 2.93, 1.29, width + 0.051, fasciaHeight, office ? ink.office : ink.produce)
  for (const sign of [-1, 1]) {
    g.frame(edge * sign, 0, sign * Math.PI * 0.5)
    placard(g, 0, 2.74, 0.073, 1.98, 0.342, office ? ink.office : ink.sales)
    g.frame()
  }
}

function archive(g: Batch, x: number, y: number, z: number, count: number) {
  const colors = [0xaeb8a9, 0xc57247, 0x9ca5c5, 0xc29165, 0x748e78, 0xe6dabc]
  for (let i = 0; i < count; i++) {
    const u = x + i * 0.075
    g.box(u, y + 0.165, z, 0.071, 0.324, 0.242, colors[(i + Math.round(y * 31)) % colors.length])
    g.box(u, y + 0.198, z + 0.126, 0.047, 0.165, 0.007, linen)
    g.box(u, y + 0.067, z + 0.127, 0.024, 0.024, 0.009, dark)
    if (i % 3 === 0) g.box(u, y + 0.237, z + 0.132, 0.042, 0.016, 0.006, red)
  }
}

function officeFixture(g: Batch) {
  const b = g.box.bind(g)
  g.surface = surface.canvas
  // Binders in the pass-through, a bulky monitor, fanfold paper and stamp pad.
  for (let k = 0; k < 3; k++) {
    const y = 1 + k * 0.467
    b(-0.61, y, -0.678, 2.75, 0.046, 0.53, 0x796247, true)
    archive(g, -1.91, y + 0.023, -0.71, 12 + k * 4)
    archive(g, 0.23, y + 0.023, -0.71, 6)
    for (let i = 0; i < 5 - k; i++)
      b(0.038, y + 0.04 + i * 0.06, -0.6, 0.303, 0.055, 0.35, i % 2 ? 0xa4895e : linen)
  }
  g.beginProp('bench', 'queue:counter')
  g.pool(-0.67, 1.3, 3.2, 0.81)
  b(-0.67, 0.975, 1.174, 2.5, 0.111, 0.557, 0x392d26, true)
  b(-0.67, 1.035, 1.174, 2.51, 0.017, 0.57, 0xbe9767)
  g.endProp()
  b(-1.41, 1.153, 0.54, 0.39, 0.218, 0.36, 0x81796a)
  b(-1.41, 1.405, 0.538, 0.57, 0.45, 0.46, 0xb6b6a8)
  b(-1.41, 1.417, 0.776, 0.479, 0.355, 0.029, dark)
  g.panel(-1.41, 1.417, 0.792, 0.428, 0.32, ink.dial)
  for (let j = 0; j < 4; j++) b(-1.209 - j * 0.026, 1.218, 0.773, 0.016, 0.014, 0.026, steel)
  g.beginProp('bench', 'queue:counter')
  for (let i = 0; i < 10; i++)
    b(0.123 + i * 0.003, 1.065 + i * 0.023, 1.107, 0.306, 0.02, 0.322, i % 3 ? linen : 0xdb814b)
  b(-1.12, 1.07, 1.23, 0.124, 0.05, 0.078, red)
  round(
    g,
    -1.12,
    1.085,
    1.23,
    [
      [0.048, 0],
      [0.019, 0.05],
      [0.031, 0.083],
      [0, 0.1],
    ],
    dark
  )
  g.endProp()
  for (const x of [-1.97, 0.623]) b(x, 1.815, 1.038, 0.106, 1.67, 0.137, cobalt)
  for (let i = 0; i < 9; i++) b(-1.912 + i * 0.302, 1.893, 0.882, 0.022, 1.321, 0.027, steel)
  b(-0.682, 1.22, 0.888, 2.522, 0.038, 0.051, steel)
  b(1.43, 1.811, 1.023, 1.504, 1.67, 0.124, trim)
  placard(g, 1.432, 2.199, 1.112, 1.365, 0.738, ink.online)
  placard(g, 1.13, 1.371, 1.118, 0.559, 0.695, ink.file)
  placard(g, 1.788, 1.555, 1.117, 0.605, 0.298, ink.hours)
  for (let k = 0; k < 6; k++) b(1.799, 1.052 + 0.051 * k, 1.107, 0.564, 0.028, 0.049, steel)
  placard(g, -0.65, 0.78, 1.116, 2.164, 0.314, ink.stamp)
  // Exposed rooftop compressor and a lopsided television aerial.
  g.surface = surface.metal
  b(1.18, 3.573, 0.072, 1.267, 0.589, 0.548, trim)
  for (let j = 0; j < 9; j++) b(1.049, 3.333 + j * 0.054, 0.363, 0.806, 0.035, 0.057, dark)
  for (let j = 0; j < 4; j++) b(1.451 + j * 0.089, 3.562, 0.361, 0.024, 0.475, 0.038, steel)
  g.strut([-1.57, 3.28, -0.43], [-1.71, 4.41, -0.49], 0.018, steel)
  for (let i = 0; i < 3; i++)
    g.strut(
      [-2.14 + i * 0.103, 4.37 - i * 0.104, -0.46],
      [-1.15 - i * 0.081, 4.36 - i * 0.104, -0.54],
      0.014,
      steel
    )
  hanging(g, [-1.69, 4.08, -0.43], [0.91, 3.62, -0.13], 0.52, 0.012, dark)
  g.beginProp('crate', 'queue:files')
  g.pool(2.64, 0.47, 1.35, 1.61)
  for (let k = 0; k < 2; k++) {
    b(2.64, 0.181 + k * 0.37, 0.47, 0.733, 0.36, 0.867, 0xa48663)
    b(2.64, 0.354 + k * 0.37, 0.47, 0.758, 0.05, 0.883, 0xd1ae7c)
    g.panel(2.64, 0.189 + k * 0.37, 0.91, 0.44, 0.173, ink.stamp)
  }
  g.endProp()
  // Individually cast posts and drooping red belts define two physical rails.
  for (const { x, id } of queueRails) {
    g.beginProp('rail', id)
    for (let i = 0; i < 3; i++) {
      const z = 1.65 + i * 1.5
      g.pool(x, z, 0.57, 0.57)
      round(
        g,
        x,
        0,
        z,
        [
          [0.161, 0.014],
          [0.157, 0.041],
          [0.043, 0.076],
          [0.033, 0.807],
          [0.052, 0.83],
          [0.052, 0.943],
          [0, 0.951],
        ],
        steel
      )
      b(x, 0.894, z, 0.094, 0.084, 0.093, dark)
      if (!i) continue
      for (let j = 0; j < 8; j++) {
        const point = (k: number, h: number): Vec => [
          x,
          0.913 - 0.136 * Math.sin((k * Math.PI) / 8) + h,
          z - 1.5 + k * 0.1875,
        ]
        g.quad(point(j, -0.054), point(j, 0), point(j + 1, 0), point(j + 1, -0.054), red)
      }
    }
    g.endProp()
  }
  g.beginProp('cabinet', 'queue:ticket')
  g.pool(1.38, 1.73, 1.41, 1.09)
  b(1.38, 0.054, 1.73, 0.655, 0.107, 0.52, dark)
  b(1.38, 0.56, 1.694, 0.416, 1.031, 0.318, cobalt)
  b(1.38, 1.219, 1.73, 0.654, 0.614, 0.54, red, true)
  b(1.38, 1.212, 2.019, 0.553, 0.489, 0.048, dark)
  g.surface = surface.canvas
  g.panel(1.38, 1.299, 2.047, 0.463, 0.29, ink.bon)
  b(1.38, 1.091, 2.056, 0.318, 0.04, 0.034, steel)
  g.endProp()
  for (let k = 0; k < 5; k++) {
    g.frame(1.12 + k * 0.137, 2.3 + (k % 2) * 0.178, k * 1.414)
    g.quad(
      [-0.06, 0.026, 0.07],
      [0.06, 0.026, 0.07],
      [0.06, 0.028, -0.07],
      [-0.06, 0.028, -0.07],
      trim,
      ink.ticket
    )
  }
  g.frame()
}

function crate(g: Batch, x: number, y: number, z: number, w: number, d: number) {
  const b = g.box.bind(g)
  g.surface = surface.canvas
  b(x, y + 0.028, z, w, 0.049, d, 0x725031)
  for (const s of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const plank = [0xa17347, 0xcf9d5a, 0xb4854f][j]
      b(x, y + 0.072 + j * 0.103, z + s * (d / 2 - 0.022), w, 0.083, 0.045, plank)
      b(x + s * (w / 2 - 0.022), y + 0.072 + j * 0.103, z, 0.045, 0.086, d - 0.081, plank)
    }
    for (const k of [-1, 1])
      b(x + s * (w / 2 - 0.061), y + 0.179, z + k * (d / 2 - 0.057), 0.065, 0.36, 0.067, 0x8e5e3a)
  }
  g.panel(x - 0.049, y + 0.164, z + d * 0.5 + 0.002, 0.264, 0.17, ink.label)
}

function orange(g: Batch, x: number, y: number, z: number, r = 0.073) {
  round(
    g,
    x,
    y,
    z,
    [
      [0, -r],
      [r * 0.55, -r * 0.84],
      [r * 0.87, -r * 0.53],
      [r, 0],
      [r * 0.85, r * 0.58],
      [r * 0.42, r * 0.89],
      [0, r],
    ],
    0xff720d,
    r > 0.1 ? 16 : 8
  )
  g.quad(
    [x, y + r, z],
    [x + r * 0.08, y + r, z + 0.019],
    [x + r * 0.8, y + r * 0.97, z + 0.014],
    [x + r * 0.59, y + r * 1.17, z - 0.026],
    green
  )
}

function market(g: Batch) {
  const b = g.box.bind(g)
  const rnd = random(86)
  g.surface = surface.canvas
  g.beginProp('bench', 'queue:produce:counter')
  g.pool(0, 1.26, 5.4, 0.85)
  b(0, 0.981, 1.197, 4.85, 0.115, 0.637, 0x71412e, true)
  b(0, 1.046, 1.199, 4.857, 0.031, 0.641, 0xb68146)
  g.endProp()
  // Scalloped striped fabric and metal awning supports.
  for (let i = 0; i < 24; i++) {
    const x = -2.83 + (i * 5.66) / 24,
      w = 5.66 / 24,
      tint = i % 2 ? linen : 0xac2d1d
    g.quad([x, 2.658, 1.08], [x + w, 2.658, 1.08], [x + w, 2.38, 2.1], [x, 2.38, 2.1], tint)
    for (let j = 0; j < 4; j++) {
      const end = (u: number): Vec => [x + w * u, 2.28 - 0.057 * Math.sin(u * Math.PI), 2.114]
      const a = j / 4,
        c = (j + 1) / 4
      g.quad(end(a), end(c), [x + w * c, 2.38, 2.1], [x + w * a, 2.38, 2.1], tint)
    }
  }
  for (const s of [-1, 1]) {
    const x = 2.64 * s
    g.strut([x, 1.83, 1.1], [x, 2.37, 2.065], 0.029, green)
    g.strut([x, 2.621, 1.122], [x, 2.37, 2.065], 0.026, steel)
    b(x, 1.818, 1.068, 0.107, 1.67, 0.17, green)
  }
  b(0, 2.345, 2.051, 5.622, 0.042, 0.049, steel)
  b(-2.075, 1.83, 1.038, 1, 1.58, 0.121, mint)
  placard(g, -2.047, 1.694, 1.14, 0.704, 0.923, ink.ration)
  b(2.156, 1.83, 1.038, 0.853, 1.58, 0.121, mint)
  for (let i = 0; i < 5; i++) b(2.154, 1.931 + i * 0.061, 1.125, 0.657, 0.038, 0.102, green)
  for (let i = 0; i < 3; i++) {
    const y = 1.006 + i * 0.451
    b(0, y, -0.624, 5.07, 0.049, 0.603, 0x937759, true)
    for (let j = -2; j <= 2; j++) {
      if (i === 2 && j === 1) continue
      const x = j * 0.966
      b(x, y + 0.118, -0.42, 0.853, 0.174, 0.196, 0x725335)
      for (let k = 0; k < 2; k++)
        b(x, y + 0.071 + 0.104 * k, -0.316, 0.856, 0.063, 0.029, i % 2 ? 0xa4894c : 0xb79464)
      b(x + 0.12, y + 0.119, -0.288, 0.216, 0.102, 0.018, linen)
    }
  }
  // Old mechanical scales with a brass pan.
  g.beginProp('bench', 'queue:produce:counter')
  b(0.96, 1.12, 1.224, 0.504, 0.097, 0.38, green)
  b(0.96, 1.306, 1.18, 0.393, 0.414, 0.304, mint)
  g.panel(0.96, 1.314, 1.34, 0.378, 0.354, ink.scale)
  round(
    g,
    0.96,
    1.509,
    1.18,
    [
      [0.064, 0],
      [0.062, 0.076],
      [0.178, 0.09],
      [0.276, 0.191],
      [0.25, 0.197],
      [0.154, 0.118],
      [0, 0.112],
    ],
    0xceb894,
    17
  )
  // A single display orange lives on a plinth under a brass wire cage.
  round(
    g,
    0.05,
    1.062,
    1.223,
    [
      [0.247, 0],
      [0.247, 0.061],
      [0.203, 0.082],
      [0, 0.085],
    ],
    0x973728,
    16
  )
  orange(g, 0.05, 1.273, 1.223, 0.131)
  for (let i = 0; i < 7; i++) {
    const a = (i * tau) / 7
    const base: Vec = [0.05 + 0.22 * Math.cos(a), 1.136, 1.223 + 0.22 * Math.sin(a)]
    const edge: Vec = [base[0], 1.409, base[2]]
    g.strut(base, edge, 0.0038, 0xbd9641)
    g.strut(edge, [0.05, 1.51, 1.223], 0.0042, 0xd7b659)
  }
  round(
    g,
    0.05,
    1.476,
    1.223,
    [
      [0.014, 0],
      [0.039, 0.044],
      [0.034, 0.073],
      [0, 0.08],
    ],
    0xb49644
  )
  placard(g, 0.437, 0.807, 1.542, 1.039, 0.434, ink.sample)
  b(-0.56, 1.148, 1.27, 0.23, 0.18, 0.176, 0x544d40)
  b(-0.56, 1.179, 1.362, 0.194, 0.073, 0.018, dark)
  g.endProp()
  for (const { x, z, w, d, id } of marketCrates) {
    g.beginProp('crate', id)
    for (let i = 0; i < 2; i++) crate(g, x, 0.01 + i * 0.36, z, w, d)
    g.pool(x, z, w * 1.8, d * 1.8)
    if (x > 0)
      for (let i = 0; i < 8; i++) {
        const u = x - w * 0.4 + rnd() * w * 0.61,
          v = z - d * 0.32 + rnd() * d * 0.56
        g.quad(
          [u, 0.427, v],
          [u + 0.075, 0.43, v + 0.093],
          [u + 0.151, 0.447, v + 0.057],
          [u + 0.067, 0.454, v - 0.03],
          i % 2 ? green : 0x727655
        )
      }
    g.endProp()
  }
  placard(g, 2.16, 1.668, 1.126, 0.767, 0.349, ink.dossiers)
  // The hand-painted fruit-shop sign is visible to pedestrians arriving along the kerb.
  g.strut([2.68, 3.051, 0.47], [3.821, 3.051, 0.47], 0.031, dark)
  for (const x of [2.876, 3.64]) g.strut([x, 3.04, 0.47], [x, 2.829, 0.47], 0.011, dark)
  placard(g, 3.252, 2.31, 0.47, 0.86, 1.09, ink.ration)
}

function ledNumber(root: T.Group, material: T.Material, value: string) {
  const g = new Batch()
  const digits: Record<string, string> = { '0': 'abcdef', '8': 'abcdefg', '9': 'abcdfg' }
  g.surface = surface.light
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.211
    const segments = digits[value[i]]
    const bars = ['a', 'g', 'd']
    for (let k = 0; k < 3; k++)
      if (segments.includes(bars[k])) g.box(x, (1 - k) * 0.15, 0, 0.131, 0.03, 0.022, 0xff6211)
    for (let j = 0; j < 4; j++)
      if (segments.includes('bcef'[j]))
        g.box(x + (j < 2 ? 0.08 : -0.08), j === 0 || j === 3 ? 0.074 : -0.074, 0, 0.029, 0.116, 0.026, 0xff6211)
  }
  const mesh = g.emit(root, material, 'Bon ' + value)
  mesh.position.set(-0.646, 2.359, 1.319)
  return mesh
}

// A jerrycan or a zinc pail, hanging by its handle from (x, y, z).
function vessel(g: Batch, x: number, y: number, z: number, i: number) {
  if (i % 3 === 2) {
    const zinc = 0xa9b2b0
    round(
      g,
      x,
      y - 0.45,
      z,
      [
        [0, 0.02],
        [0.1, 0],
        [0.142, 0.272],
        [0.151, 0.28],
        [0.138, 0.272],
        [0.13, 0.215],
        [0, 0.215],
      ],
      zinc,
      12
    )
    for (const s of [-1, 1]) g.strut([x, y, z + s * 0.03], [x, y - 0.18, z + s * 0.143], 0.006, steel)
    g.strut([x, y, z - 0.035], [x, y, z + 0.035], 0.012, 0x79553a)
    return
  }
  const tint = [0x2f6fa8, 0xd8d4c2, 0, 0x3f7d5a, 0xb6402f][i % 5] || 0xd9a92f
  g.box(x, y - 0.27, z, 0.152, 0.3, 0.26, tint, true)
  g.box(x, y - 0.09, z + 0.012, 0.118, 0.06, 0.2, tint)
  g.box(x, y - 0.045, z + 0.082, 0.05, 0.05, 0.05, i % 2 ? red : dark)
  g.box(x, y - 0.002, z - 0.02, 0.032, 0.026, 0.15, tint, true)
  for (const s of [-1, 1]) {
    g.box(x, y - 0.035, z - 0.02 + s * 0.064, 0.032, 0.05, 0.022, tint)
    g.box(x + s * 0.078, y - 0.27, z, 0.008, 0.21, 0.17, tint)
  }
}

// A cast-iron street tap over its drain, and the canisters which hold a
// place in the line for neighbours who went back upstairs.
function tap(g: Batch) {
  const b = g.box.bind(g)
  g.surface = surface.metal
  g.pool(0, 0.2, 1.3, 1.9)
  b(0, 0.05, 0.2, 0.74, 0.1, 0.98, 0x77756d)
  b(0, 0.103, 0.42, 0.42, 0.012, 0.4, dark)
  for (let i = -3; i <= 3; i++) b(i * 0.056, 0.113, 0.42, 0.018, 0.012, 0.4, steel)
  round(
    g,
    0,
    0.1,
    0,
    [
      [0.178, 0],
      [0.178, 0.09],
      [0.128, 0.14],
      [0.112, 0.78],
      [0.15, 0.82],
      [0.15, 0.9],
      [0.122, 0.94],
      [0.122, 1.1],
      [0.16, 1.14],
      [0.128, 1.24],
      [0.03, 1.31],
      [0, 1.32],
    ],
    green,
    12
  )
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) * tau) / 12
    g.strut(
      [0.13 * Math.sin(a), 0.26, 0.13 * Math.cos(a)],
      [0.115 * Math.sin(a), 0.86, 0.115 * Math.cos(a)],
      0.009,
      mint
    )
  }
  g.strut([0, 0.98, 0.1], [0, 1, 0.36], 0.036, steel)
  g.strut([0, 1, 0.35], [0, 0.9, 0.42], 0.036, steel)
  g.strut([-0.1, 1.12, 0], [-0.36, 1.3, 0.02], 0.02, steel)
  b(-0.37, 1.31, 0.02, 0.07, 0.07, 0.07, red)
  g.strut([0, 1.38, 0], [0, 2.22, 0], 0.022, steel)
  g.surface = surface.canvas
  vessel(g, 0, 0.565, 0.42, 2)
  for (const [i, [x, z]] of [
    [0.03, 1.8],
    [-0.03, 4.2],
    [0.02, 5.36],
    [-0.08, 5.72],
    [0.05, 6.1],
  ].entries())
    vessel(g, x, 0.425, z, [1, 3, 0, 4, 6][i])
  g.frame(0, 0, -Math.PI / 2)
  placard(g, 0, 1.95, 0.03, 0.86, 0.42, ink.hours)
  g.frame()
}

export function luggage(root: T.Group, material: T.Material, office: boolean | undefined, index: number) {
  const g = new Batch()
  g.surface = surface.canvas
  if (office === undefined) vessel(g, 0, 0, 0, index)
  else if (office) {
    g.box(0, -0.106, 0, 0.274, 0.356, 0.049, index ? 0xb37646 : 0x26718a, true)
    for (let i = 0; i < 5; i++) g.box(0, -0.103, 0.026 + i * 0.004, 0.259, 0.338, 0.004, linen)
    g.panel(0.014, -0.109, 0.048, 0.207, 0.311, ink.clip)
    g.box(-0.11, -0.108, 0.049, 0.015, 0.326, 0.011, steel)
    for (const s of [-1, 1]) g.box(-0.11, -0.106 + s * 0.073, 0.06, 0.025, 0.02, 0.025, dark)
  } else {
    const tone = index ? 0x9e4439 : 0xcca267
    for (const side of [-1, 1]) {
      g.strut([0, 0, 0], [side * 0.068, -0.15, -0.096], 0.012, tone)
      g.strut([0, 0, 0], [side * 0.068, -0.15, 0.096], 0.012, tone)
    }
    g.box(0, -0.272, 0, 0.161, 0.266, 0.275, tone, true)
    for (let i = -3; i <= 3; i++) g.box(0, -0.272, i * 0.041, 0.169, 0.269, 0.012, linen)
    for (let i = -2; i <= 2; i++) g.box(0, -0.274 + i * 0.055, 0, 0.17, 0.011, 0.279, index ? 0xe7a894 : 0x594133)
    round(
      g,
      0,
      -0.142,
      0.058,
      [
        [0.031, 0],
        [0.035, 0.035],
        [0.015, 0.065],
        [0.013, 0.111],
        [0, 0.118],
      ],
      green
    )
  }
  return g.emit(root, material, office === undefined ? 'Canistră' : office ? 'Dosar cu șină' : 'Sacoșă')
}

export function buildCounter(root: T.Group, g: Batch, material: T.Material, office?: boolean) {
  if (office === undefined) {
    tap(g)
    const post = g.emit(root, material, 'Cișmea')
    const jet = new Batch()
    jet.surface = surface.canvas
    jet.strut([0, 0.9, 0.42], [0, 0.34, 0.43], 0.013, 0xbfdde6)
    const water = jet.emit(root, material, 'Apă')
    return (t: number, _closed: number, free: boolean, range: number) => {
      post.castShadow = range < 71
      // It coughs up a little whenever the line moves, and runs once the water is back.
      water.visible = free || (t > 0 && t < 2.3)
    }
  }
  shell(g, office)
  if (office) officeFixture(g)
  else market(g)
  const building = g.emit(root, material, office ? 'Ghișeu' : 'Legume și fructe')
  const blind = new Batch()
  const width = office ? 2.492 : 3.281,
    height = office ? 1.061 : 1.168
  blind.surface = surface.metal
  blind.box(0, -height * 0.5, 0, width, height, 0.043, 0x818283)
  for (let i = 0; i < 12; i++)
    blind.box(0, (-height * (i + 0.58)) / 12, 0.032, width, 0.061, 0.052, office ? 0x708094 : 0x567566)
  blind.box(0, -height, 0.043, width, 0.055, 0.092, dark)
  placard(
    blind,
    office ? 0 : -0.34,
    -height * (office ? 0.55 : 0.353),
    0.079,
    1.64,
    0.482,
    office ? ink.closed : ink.pause
  )
  const shutter = blind.emit(root, material, 'Pauză')
  shutter.position.set(office ? -0.671 : 0.078, office ? 2.12 : 2.238, office ? 1.026 : 0.95)
  let current: T.Mesh | undefined, next: T.Mesh | undefined, slip: T.Mesh | undefined, stock: T.Mesh | undefined
  if (office) {
    const reads = new Batch()
    reads.box(-0.646, 2.36, 1.2, 0.857, 0.46, 0.206, dark, true)
    reads.box(-0.646, 2.36, 1.303, 0.789, 0.387, 0.01, 0x301c1b)
    reads.emit(root, material, 'Afișaj')
    current = ledNumber(root, material, '089')
    next = ledNumber(root, material, '090')
    const paper = new Batch()
    paper.surface = surface.canvas
    for (let j = 0; j < 6; j++) {
      const point = (k: number, s: number): Vec => [
        s * 0.116,
        -k * 0.043,
        0.013 + Math.sin(k * 1.47) * 0.036 + k * 0.037,
      ]
      paper.quad(point(j + 1, -1), point(j + 1, 1), point(j, 1), point(j, -1), linen, ink.ticket)
    }
    slip = paper.emit(root, material, 'Bon de ordine')
    slip.position.set(1.38, 1.088, 2.071)
    tagProp(slip, 'queue:ticket', 'hide')
  } else {
    const produce = new Batch()
    produce.surface = surface.canvas
    const rnd = random(2312)
    for (const { x, z, id } of marketCrates) {
      produce.beginProp('crate', id)
      for (let j = 0; j < 3; j++)
        for (let k = 0; k < 4; k++) {
          orange(produce, x + (j - 1) * 0.18, 0.697 + rnd() * 0.057, z - 0.27 + k * 0.18, 0.092)
        }
      produce.endProp()
    }
    stock = produce.emit(root, material, 'Marfă')
  }
  return (t: number, closed: number, free: boolean, range: number) => {
    const near = range < 71
    building.castShadow = near
    shutter.visible = closed > 0.001
    shutter.scale.y = Math.max(0.001, closed)
    const advance = free || (t > 0 && t < 1.46)
    if (current && next && slip) {
      current.visible = !advance
      next.visible = advance
      slip.visible = near
      slip.scale.y = slip.scale.x = 0.15 + 0.805 * (ramp(t, 0, 0.89) - ramp(t, 1.33, 1.72))
    }
    if (stock) stock.visible = free
  }
}
