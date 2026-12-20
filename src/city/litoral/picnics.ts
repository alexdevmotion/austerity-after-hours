import { picnics as groups, holidayTowels } from '../../litoral/pitches.ts'
import { surface, type Batch, type Vec } from '../batch.ts'
import { turn } from './shape.ts'
import { art } from './paint.ts'
import { gear } from './gear.ts'
import { azure, blue, coral, navy, sand, white, yellow } from './props.ts'

const colors = [
  coral,
  0xe47531,
  blue,
  0xeea532,
  0x347968,
  0xc44243,
  azure,
  0xce5838,
  0x377b9c,
  0x72933b,
  0x8e3546,
  yellow,
]

// Larger, slightly tilted cotton parasols. Alternate scalloped pinwheels
// with solid spoked panels edged in cream tape and a coloured valance.
function parasol(g: Batch, b: Batch, u: number, v: number, i: number, tone: number) {
  const r = 1.09 + ((i * 19) % 11) * 0.03,
    twist = (i % 5) * 0.084
  const tilt = 0.121 * Math.sin(i * 12.3),
    h = 1.92 + ((i * 7) % 13) * 0.021 + Math.abs(tilt) * r * 0.83
  const tip: Vec = [u, h + 0.389 * r, v]
  g.strut([u + 0.09, 0, v + 0.076], tip, 0.025, sand)
  b.strut(tip, [u, tip[1] + 0.117, v], 0.04, tone)
  const at = (j: number, t: number): Vec => {
    const a = (turn * j) / 8 + twist * t
    return [u + r * Math.sin(a) * t, tip[1] + r * t * (tilt * Math.cos(a) - 0.375 * t), v + r * Math.cos(a) * t]
  }
  for (let j = 0; j < 8; j++) {
    const a = at(j, 0.72),
      c = at(j + 1, 0.72),
      l = at(j, 1),
      k = at(j + 1, 1)
    const dip: Vec = [(l[0] + k[0]) / 2, (l[1] + k[1]) / 2 - 0.086 * r, (l[2] + k[2]) / 2]
    const panel = j % 2 ? tone : white
    g.quad(a, c, tip, tip, i % 3 === 0 ? tone : panel)
    g.quad(a, c, k, l, i % 3 === 0 ? white : i % 3 === 1 ? panel : tone, undefined, 0.937)
    g.quad(l, k, dip, dip, i % 3 === 0 ? tone : panel, undefined, 0.82)
  }
  g.pool(u, v, 1.98 * r, 1.81 * r)
}

function bedding(g: Batch, tile: number) {
  g.quad(
    [-0.525, 0.047, 1.01],
    [0.525, 0.047, 1.01],
    [0.525, 0.047, -1.01],
    [-0.525, 0.047, -1.01],
    white,
    art.towel(tile)
  )
  g.pool(0, 0, 1.47, 2.4)
}

function airbed(g: Batch, tone: number) {
  // Raised chambers share the silhouette and low seam along each side.
  for (let j = 0; j < 6; j++) {
    const x = -0.411 + j * 0.137
    const c = j === 1 || j === 4 ? white : tone
    const a: Vec = [x, 0.049, -0.899],
      b: Vec = [x + 0.069, 0.152, -0.856],
      d: Vec = [x + 0.137, 0.049, -0.899]
    const l: Vec = [x, 0.049, 0.867],
      m: Vec = [x + 0.069, 0.152, 0.807],
      k: Vec = [x + 0.137, 0.049, 0.867]
    g.quad(a, b, m, l, c)
    g.quad(b, d, k, m, c, undefined, 0.784)
    g.quad(a, d, b, b, c)
  }
  g.box(0, 0.141, 0.763, 0.835, 0.196, 0.393, tone)
  g.pool(0, 0, 1.3, 2.375)
}

function bag(b: Batch) {
  for (const s of [-1, 1]) {
    const a: Vec = [-0.25, 0.381, 0.13 * s],
      c: Vec = [0.25, 0.381, 0.13 * s]
    b.quad([-0.194, 0.038, 0.098 * s], [0.194, 0.038, 0.098 * s], c, a, sand, art.basket)
    b.quad(
      [s * 0.194, 0.038, -0.098],
      [s * 0.194, 0.038, 0.098],
      [s * 0.25, 0.381, 0.13],
      [s * 0.25, 0.381, -0.13],
      sand,
      art.basket,
      0.84
    )
  }
  b.quad([-0.25, 0.381, -0.13], [0.25, 0.381, -0.13], [0.25, 0.381, 0.13], [-0.25, 0.381, 0.13], 0x72513a)
  for (const s of [-1, 1]) b.strut([s * 0.147, 0.363, 0], [s * 0.081, 0.547, 0], 0.017, 0x935b36)
  b.strut([-0.081, 0.547, 0], [0.081, 0.547, 0], 0.018, 0x995431)
}
function holdall(b: Batch, tone: number) {
  b.box(0, 0.177, 0, 0.549, 0.285, 0.248, tone)
  for (const s of [-1, 1]) {
    b.panel(s * 0.152, 0.176, 0.126, 0.041, 0.272, undefined, white)
    b.strut([s * 0.152, 0.316, 0.101], [s * 0.08, 0.445, 0.023], 0.018, white)
    b.quad(
      [s * 0.132, 0.322, 0.124],
      [s * 0.171, 0.322, 0.124],
      [s * 0.171, 0.322, -0.124],
      [s * 0.132, 0.322, -0.124],
      white
    )
  }
  b.strut([-0.08, 0.445, 0.023], [0.08, 0.445, 0.023], 0.018, navy)
  b.panel(0, 0.194, 0.127, 0.144, 0.051, undefined, white)
}
function transistor(b: Batch) {
  b.box(0, 0.187, 0, 0.419, 0.298, 0.137, navy)
  b.panel(0, 0.188, 0.071, 0.409, 0.281, art.transistor)
  b.strut([0.131, 0.32, 0], [0.343, 0.909, 0.019], 0.008, white)
  for (const s of [-1, 1]) b.strut([0.156 * s, 0.313, 0], [0.156 * s, 0.394, 0], 0.011, navy)
  b.strut([-0.156, 0.394, 0], [0.156, 0.394, 0], 0.012, navy)
}
function float(b: Batch, tone: number) {
  const p = (j: number, r: number, y: number): Vec => [
    Math.cos((j * turn) / 9) * r,
    y,
    Math.sin((j * turn) / 9) * r,
  ]
  for (let j = 0; j < 9; j++) {
    const c = j % 3 ? tone : white
    const l = p(j, 0.224, 0.183),
      k = p(j + 1, 0.224, 0.183),
      a = p(j, 0.331, 0.174),
      d = p(j + 1, 0.331, 0.174)
    b.quad(a, d, p(j + 1, 0.389, 0.036), p(j, 0.389, 0.036), c, undefined, 0.91)
    b.quad(l, k, d, a, c)
    b.quad(l, k, p(j + 1, 0.169, 0.035), p(j, 0.169, 0.035), c, undefined, 0.78)
  }
}
function summerReading(b: Batch, tone: number) {
  b.box(0, 0.052, 0, 0.213, 0.023, 0.278, tone)
  b.quad(
    [-0.107, 0.067, 0.14],
    [0.107, 0.067, 0.14],
    [0.107, 0.067, -0.14],
    [-0.107, 0.067, -0.14],
    white,
    art.annual
  )
}

export function picnics(g: Batch, b: Batch, strip: number) {
  g.surface = b.surface = surface.canvas
  for (const [i, [x, z, a, pole]] of groups.entries()) {
    if (Math.floor((z - 690) / 108) !== strip) continue
    const yaw = ((a - 90) * Math.PI) / 180
    g.frame(x, z, yaw)
    b.frame(x, z, yaw)
    const color = colors[(i * 7 + Math.floor(i / 4)) % colors.length]
    if (pole)
      gear(g, b, 'parasol', 0.64 * pole + 0.055, 1.39, 0.11, 0.11, 2.38, () =>
        parasol(g, b, 0.64 * pole, 1.34, i, color)
      )
    if (i >= holidayTowels.length && i % 4 === 0)
      gear(g, b, 'mattress', 0, 0, 0.82, 1.76, 0.18, () => airbed(g, color))
    else bedding(g, 2 + (i % 4))
    const u = -(pole ?? 1) * 0.983,
      v = 0.423 * Math.sin(i * 7.7)
    const [px, , pz] = g.point(u, 0, v)
    const turn = yaw + Math.PI + 0.51 * Math.sin(i)
    b.frame(px, pz, turn)
    g.frame(px, pz, turn)
    const patch = () => g.pool(0, 0, 0.91, 0.713)
    switch (i % 6) {
      case 0:
        gear(g, b, 'radio', 0, 0, 0.42, 0.15, 0.39, () => {
          patch()
          transistor(b)
        })
        break
      case 1:
        gear(g, b, 'bag', 0, 0, 0.5, 0.26, 0.42, () => {
          patch()
          bag(b)
        })
        break
      case 4:
        gear(g, b, 'bag', 0, 0, 0.55, 0.25, 0.37, () => {
          patch()
          holdall(b, color)
        })
        break
      case 2:
        gear(g, b, 'float', 0, 0, 0.6, 0.6, 0.18, () => {
          patch()
          float(b, color)
        })
        break
      default:
        gear(g, b, 'almanac', 0, 0, 0.21, 0.28, 0.067, () => {
          patch()
          summerReading(b, color)
        })
    }
  }
}
