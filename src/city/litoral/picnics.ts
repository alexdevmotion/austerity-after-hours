import type { Pose } from '../../world.ts'
import { surface, type Batch, type Vec } from '../batch.ts'
import { turn } from './shape.ts'
import { art } from './paint.ts'
import { azure, blue, coral, navy, sand, white, yellow } from './props.ts'

// The first group occupies the two little bays on either side of the
// monument. The next groups live on the quieter stretches of shore.
// Bearings are degrees off the sea-facing axis of a blanket.
// The optional last number puts the pole on its left or right shoulder.
type Pitch = [x: number, z: number, angle: number, shade?: -1 | 1]
const blankets: Pitch[] = [
  [1050.7, 921.4, 32, -1],
  [1060.7, 924.7, -8, -1],
  [1068.7, 926.3, -27, -1],
  [1074.6, 923.1, 18, 1],
  [1074.5, 909.4, -12],
  [1057.2, 906.1, 31],
  [1062.6, 917.7, 9, -1],
  [1081, 910.5, -50],
  [1050.2, 946.7, -23],
  [1065.8, 948.9, 14, 1],
  [1073.4, 946.2, -4, -1],
  [1060.4, 956.6, 27, 1],
  [1079.5, 964.8, 38, 1],
  [1050.6, 976.2, 10, 1],
  [1062.4, 984.6, -7, -1],
  [1053.3, 709.9, 36, -1],
  [1071.3, 729.8, -14, -1],
  [1065.1, 750.8, 12, 1],
  [1076.9, 767.3, 23, -1],
  [1055.3, 779.6, -36, -1],
  [1064.4, 801.7, 34, -1],
  [1075.5, 820.5, -5, 1],
  [1052.8, 857.4, -34, -1],
  [1074.3, 864, -11, 1],
  [1054.5, 882.1, 41, 1],
  [1064.4, 1002.6, -21, 1],
  [1060.3, 1022.7, 16, 1],
  [1054.9, 1037.1, 26, -1],
  [1080.1, 1062.2, -21, -1],
  [1060.2, 1092.2, 11, 1],
]
const angle = (degrees: number) => (degrees * Math.PI) / 180
export const holidayTowels: Pose[] = blankets.map(([x, z, a]) => ({ x, z, yaw: angle(a - 90) }))

const chats: Pitch[] = [
  [1063.62, 924.53, 43],
  [1076.22, 911.96, -37],
  [1056.23, 918.46, 19],
  [1061.7, 946.12, -29],
  [1077.26, 951.72, 57],
  [1052.48, 971.44, 6],
  [1062.37, 730.82, -46],
  [1069.45, 790.42, 19],
  [1062.36, 864.42, 76],
  [1072.33, 1010.72, -43],
  [1065.62, 1057.78, 37],
  [1056.28, 1099.18, 61],
]
// Consecutive pairs face their companion across a 1.5 m opening.
export const holidayFriends: Pose[] = chats.flatMap(([x, z, a]) =>
  [-1, 1].map((s) => ({
    x: x + s * 0.75 * Math.sin(angle(a)),
    z: z + s * 0.75 * Math.cos(angle(a)),
    yaw: angle(a) + (s < 0 ? Math.PI : 0),
  }))
)

// Scattered over the sand, these groups keep a broad corridor beside
// the water and leave both approaches to Radio Vacanța open.
const outings: Pitch[] = [
  [1047.6, 919.2, -28, -1],
  [1050.2, 916.3, 36, 1],
  [1054.5, 907.2, 12, -1],
  [1062.9, 907.4, 39],
  [1066.4, 906.5, 14],
  [1071.8, 908.7, -17, 1],
  [1078.9, 907.8, -39, -1],
  [1081.2, 915.6, 31],
  [1091.4, 922.27, -40],
  [1091.5, 906.9, 8, 1],
  [1092.3, 913.5, 24, -1],
  [1090.2, 916.1, 7],
  [1060.7, 920.4, 17, -1],
  [1067.8, 919.3, -17, -1],
  [1071.5, 921.4, 39, -1],
  [1055.3, 926.6, -19],
  [1058.7, 928.3, 18, 1],
  [1067.1, 929.4, 6],
  [1075.5, 926.5, -17],
  [1050.7, 924.7, 26, -1],
  [1047.6, 926.8, 4, 1],
  [1054.3, 946.8, -12],
  [1059.3, 944.9, -41],
  [1070.1, 946.8, 29, -1],
  [1080.3, 950.4, -12, -1],
  [1076.9, 944.7, -16, -1],
  [1054.2, 953.4, -34],
  [1064.9, 954.5, 14, -1],
  [1053.3, 959.3, -6, -1],
  [1063.8, 963.3, 38],
  [1075.7, 963.2, -39, 1],
  [1092.3, 960.1, 33, 1],
  [1093.2, 956.3, -8, -1],
  [1058.4, 969.4, -19],
  [1064.6, 971.3, 11, -1],
  [1079.7, 978.1, -19, 1],
  [1070.2, 981.9, 14, 1],
  [1059.3, 988.6, -7],
  [1057.4, 702.9, 4, 1],
  [1056.9, 710.2, -13, -1],
  [1074.5, 717.2, 39],
  [1054.4, 732.2, -15, 1],
  [1077.6, 733.8, 36, 1],
  [1068.8, 746.9, -37, -1],
  [1056.5, 759.3, -26],
  [1077.5, 771.2, 4, -1],
  [1052.4, 779.3, 19, 1],
  [1060.7, 782.2, -11, 1],
  [1091.7, 794.3, 27],
  [1066.3, 803.9, 38, 1],
  [1052.7, 808.7, 14, -1],
  [1054, 814, -24],
  [1076.4, 815.7, -24, -1],
  [1055.2, 844.4, -19, 1],
  [1069.6, 851.4, 47, -1],
  [1050.6, 861.2, -4],
  [1048.1, 882.4, 13, -1],
  [1049.5, 886.8, -23, 1],
  [1054.3, 892.6, 15, 1],
  [1059.2, 995.7, 29],
  [1075.3, 998.5, 32, -1],
  [1068.7, 1006.4, -43, -1],
  [1080.3, 1014.3, -19],
  [1057.1, 1018.7, -18, -1],
  [1064.3, 1024.5, -5, 1],
  [1052.3, 1041.1, 12, 1],
  [1077.2, 1034.1, 42],
  [1064.2, 1061.4, 47],
  [1053.3, 1077.3, -13, 1],
  [1076.4, 1083.9, 36, 1],
  [1063.3, 1087.1, 31],
  [1059.8, 1105.4, -18, 1],
  [1074.8, 1108.3, 22, 1],
]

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
const groups = [...blankets, ...outings]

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
    const yaw = angle(a - 90)
    g.frame(x, z, yaw)
    b.frame(x, z, yaw)
    const color = colors[(i * 7 + Math.floor(i / 4)) % colors.length]
    if (pole) parasol(g, b, 0.64 * pole, 1.34, i, color)
    if (i >= blankets.length && i % 4 === 0) airbed(g, color)
    else bedding(g, 2 + (i % 4))
    const u = -(pole ?? 1) * 0.983,
      v = 0.423 * Math.sin(i * 7.7)
    const [px, , pz] = g.point(u, 0, v)
    b.frame(px, pz, yaw + Math.PI + 0.51 * Math.sin(i))
    g.pool(u, v, 0.91, 0.713)
    switch (i % 6) {
      case 0:
        transistor(b)
        break
      case 1:
        bag(b)
        break
      case 4:
        holdall(b, color)
        break
      case 2:
        float(b, color)
        break
      default:
        summerReading(b, color)
    }
  }
}
