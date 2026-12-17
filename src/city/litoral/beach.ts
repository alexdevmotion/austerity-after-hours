import { beachSpeakers } from '../../litoral.ts'
import { random } from '../atlas.ts'
import { surface, type Batch, type Vec } from '../batch.ts'
import type { Place } from './index.ts'
import { art } from './paint.ts'
import { azure, blue, buoy, canopy, cocoa, coral, navy, sand, tar, white, yellow } from './props.ts'
import { sphere, turn } from './shape.ts'
import { strand } from './strand.ts'
import { seaLaunch } from './launch.ts'
import { picnics } from './picnics.ts'
export { holidayTowels, holidayFriends } from './picnics.ts'

// Gaps in the beach furniture hold the east-west walks, the ball court,
// the Obelisk sight line and an uninterrupted run beside the water.
const parasols = [
  [1051, 699],
  [1063, 706],
  [1071, 713],
  [1059, 719],
  [1078, 725],
  [1050, 729],
  [1062, 735],
  [1056, 746],
  [1050, 757],
  [1063, 766],
  [1073, 774],
  [1069, 781],
  [1077, 786],
  [1053, 789],
  [1059, 798],
  [1072, 805],
  [1066, 811],
  [1052, 820],
  [1064, 825],
  [1074, 830],
  [1052, 838],
  [1078, 845],
  [1061, 852],
  [1067, 857],
  [1050, 865],
  [1049, 893],
  [1052, 912],
  [1065, 914],
  [1078, 919],
  [1055, 923],
  [1051, 950],
  [1074, 954],
  [1066, 962],
  [1053, 965],
  [1078, 970],
  [1065, 979],
  [1056, 993],
  [1070, 995],
  [1079, 1002],
  [1059, 1009],
  [1064, 1015],
  [1076, 1023],
  [1050, 1032],
  [1066, 1035],
  [1076, 1044],
  [1059, 1050],
  [1051, 1062],
  [1073, 1063],
  [1064, 1071],
  [1075, 1079],
  [1055, 1088],
  [1065, 1095],
  [1051, 1104],
  [1063, 1111],
]

const shadeColors = [coral, azure, yellow, blue, 0xeb7929, 0x297e6b, 0xbe3930]
const clothColors = [0xf9d084, 0xdbe6e5, 0xfde9bb, 0xffe6d4, 0xfce6b2]
function settings() {
  const rand = random(88992)
  return parasols.map(([x, z], i) => {
    const yaw = -Math.PI / 2 + (rand() - 0.5) * 1.13
    const radius = 1.069 + rand() * 0.325
    const h = 1.823 + rand() * 0.281
    const pose = (u: number, v: number) => ({
      x: x + Math.cos(yaw) * u + Math.sin(yaw) * v,
      z: z + Math.cos(yaw) * v - Math.sin(yaw) * u,
      yaw,
    })
    return {
      x,
      z,
      i,
      yaw,
      h,
      radius,
      towel: pose(0, -1.469),
      color: shadeColors[Math.floor(rand() * shadeColors.length)],
    }
  })
}
const camps = settings()
export const beachTowels = camps.map((c) => c.towel)

function sandChair(g: Batch, x: number, z: number, c: number) {
  for (const s of [-1, 1]) {
    g.strut([x + 0.283 * s, 0.025, z + 0.341], [x + 0.283 * s, 0.867, z - 0.354], 0.022, sand)
    g.strut([x + 0.283 * s, 0.025, z - 0.187], [x + 0.283 * s, 0.426, z + 0.322], 0.019, cocoa)
  }
  g.strut([x - 0.297, 0.865, z - 0.354], [x + 0.297, 0.865, z - 0.354], 0.021, cocoa)
  g.strut([x - 0.29, 0.424, z + 0.315], [x + 0.29, 0.424, z + 0.315], 0.018, cocoa)
  for (let i = 0; i < 5; i++) {
    const l = x - 0.238 + i * 0.096,
      r = l + 0.096
    g.quad(
      [l, 0.292, z + 0.077],
      [r, 0.292, z + 0.077],
      [r, 0.861, z - 0.352],
      [l, 0.861, z - 0.352],
      i % 2 ? white : c
    )
    g.quad(
      [l, 0.417, z + 0.314],
      [r, 0.417, z + 0.314],
      [r, 0.292, z + 0.077],
      [l, 0.292, z + 0.077],
      i % 2 ? white : c
    )
  }
}

function shade(g: Batch, b: Batch, d: (typeof camps)[number]) {
  const { x, z, i, yaw, radius, h, towel, color } = d
  g.frame(x, z, yaw)
  canopy(g, 0, 0, h, radius, color)
  g.solid(0, 0, 0.115, 0.115, h + 0.174)
  g.pool(0.008, 0, 2.13, 1.851)
  g.frame(towel.x, towel.z, towel.yaw)
  const p = (u: number, v: number): Vec => [u, 0.047, v]
  g.quad(
    p(-0.515, 1.005),
    p(0.515, 1.005),
    p(0.515, -1.005),
    p(-0.515, -1.005),
    clothColors[i % clothColors.length],
    art.towel(i % 2)
  )
  b.frame(x, z, yaw)
  b.surface = surface.canvas
  if (i % 3 === 0) {
    sandChair(b, 0.932, 0.156, color)
    g.frame(x, z, yaw)
    g.solid(0.932, 0.156, 0.54, 0.618, 0.688)
  }
  if (i % 4 === 0) {
    b.box(-0.816, 0.209, -0.254, 0.449, 0.321, 0.315, azure)
    b.box(-0.816, 0.39, -0.254, 0.465, 0.06, 0.345, white)
    b.strut([-0.967, 0.298, -0.254], [-0.893, 0.521, -0.254], 0.024, sand)
    b.strut([-0.665, 0.298, -0.254], [-0.742, 0.521, -0.254], 0.024, sand)
    b.strut([-0.742, 0.521, -0.254], [-0.893, 0.521, -0.254], 0.026, sand)
  } else if (i % 8 === 1) {
    buoy(b, -1.13, 0.124, 0.148, 0.443)
  } else if (i % 4 === 2) {
    sphere(b, -0.734, 0.289, -0.222, 0.247, yellow, 7)
  } else {
    for (const s of [-1, 1]) {
      const u = -0.771 + 0.089 * s
      b.box(u, 0.062, -0.49, 0.128, 0.057, 0.287, navy)
      b.box(u, 0.102, -0.557, 0.126, 0.041, 0.088, coral)
    }
  }
}

function horn(g: Batch, x: number, z: number, y: number, yaw: number, small: boolean) {
  g.frame(x, z, yaw)
  const s = small ? 0.721 : 1
  const p = (j: number, d: number, r: number): Vec => {
    const a = (j * turn) / 8
    return [s * r * Math.cos(a), y + s * r * Math.sin(a) - d * 0.153, d * s]
  }
  for (let i = 0; i < 8; i++) {
    const inner = p(i, 0.225, 0.082),
      outer = p(i, 0.741, 0.306)
    g.quad(inner, p(i + 1, 0.225, 0.082), p(i + 1, 0.741, 0.306), outer, 0xe6e1d3)
    g.quad(p(i, 0.373, 0.046), p(i + 1, 0.373, 0.046), p(i + 1, 0.744, 0.286), p(i, 0.744, 0.286), 0x6a6a64)
    g.quad(outer, p(i + 1, 0.741, 0.306), p(i + 1, 0.744, 0.286), p(i, 0.744, 0.286), white)
  }
  g.box(0, y - 0.023, 0.138, 0.187, 0.178, 0.265, tar)
  g.box(0, y - 0.084, 0.438 * s, 0.127 * s, 0.122 * s, 0.246 * s, 0x454947)
}

function loudspeaker(g: Batch, b: Batch, x: number, z: number, i: number) {
  g.frame(x, z)
  g.surface = surface.canvas
  g.box(0, 2.748, 0, 0.14, 5.51, 0.138, sand)
  g.box(0, 0.622, 0, 0.227, 1.245, 0.23, navy)
  g.box(0, 0.982, 0, 0.23, 0.287, 0.232, white)
  g.box(0, 5.462, 0, 0.157, 0.129, 0.16, coral)
  g.solid(0, 0, 0.248, 0.251, 5.51)
  g.pool(0, 0, 1.48, 1.31)
  g.box(0, 3.98, 0, 0.295, 0.375, 0.264, tar)
  for (const s of [-1, 1]) horn(g, x, z, 4.783, s === 1 ? 0.593 : 2.534, false)
  horn(b, x, z, 4.362, 1.57, true)
  b.surface = surface.canvas
  for (const s of [-1, 1]) {
    b.frame(x, z, s > 0 ? 0.25 : Math.PI + 0.25)
    b.box(0, 3.273, 0.143, 1.471, 0.393, 0.06, blue, true)
    b.panel(0, 3.273, 0.179, 1.444, 0.354, art.radio)
  }
  b.frame(x, z)
  b.strut([0.13, 4.764, 0], [0.159, 4.465, 0.195], 0.014, tar)
  b.strut([0.159, 4.465, 0.195], [0.13, 4.149, 0.104], 0.014, tar)
  if (i % 2 !== 0) return
  b.box(-0.584, 5.05, 0.011, 1.211, 0.042, 0.042, navy)
  b.surface = surface.fabric
  for (let j = 0; j < 3; j++) {
    const x0 = -1.138 + j * 0.308,
      x1 = x0 + 0.309
    b.quad([x0, 3.67, 0.074], [x1, 3.67, 0.074], [x1, 5.032, 0.053], [x0, 5.032, 0.053], [blue, yellow, coral][j])
  }
}

function rescue(g: Batch, b: Batch, x: number, z: number) {
  for (const q of [g, b]) q.frame(x, z, 1.502)
  g.surface = b.surface = surface.canvas
  g.solid(0, 0, 2.139, 2.154, 4.747)
  for (const s of [-1, 1]) {
    for (const r of [-1, 1]) {
      g.strut([s * 1.073, 0.022, r * 1.122], [s * 0.734, 2.515, r * 0.655], 0.092, white)
      g.strut([s * 0.739, 2.469, r * 0.677], [s * 0.756, 4.51, r * 0.71], 0.071, coral)
    }
    g.strut([s * 1.058, 0.159, -1.107], [s * 0.741, 2.422, 0.712], 0.044, blue)
    g.strut([s * 0.728, 2.422, -0.712], [s * 1.058, 0.159, 1.107], 0.044, blue)
  }
  g.box(0, 2.462, 0, 2.14, 0.122, 2.17, blue, true)
  g.box(0, 3.033, 0.88, 1.651, 0.436, 0.059, coral, true)
  g.panel(0, 3.035, 0.924, 1.611, 0.386, art.lifeguard)
  for (let i = 0; i < 8; i++)
    b.strut([-0.532, 0.235 + i * 0.286, 0.988], [0.562, 0.235 + i * 0.286, 0.988], 0.044, white)
  buoy(b, -0.021, 1.541, 1.112, 0.488, true)
  canopy(g, 0, 0, 4.419, 1.763, coral)
  g.box(0.738, 5.31, -0.679, 0.053, 2.116, 0.055, navy)
  g.surface = surface.fabric
  g.quad([0.77, 5.687, -0.68], [2, 5.687, -0.68], [2, 6.368, -0.68], [0.77, 6.368, -0.68], yellow)
}

// Spatial strips also cull all the picnics, sandals and deck chair frames
// once the nearest edge of that beach is beyond a short walk.
export function beach(place: Place) {
  for (let i = 0; i < 4; i++) {
    place(
      'Plajă ' + (i + 1),
      (g, b) => {
        for (const d of camps) if (Math.floor((d.z - 690) / 108) === i) shade(g, b, d)
        beachSpeakers.forEach(({ x, z }, j) => {
          if (Math.floor((z - 690) / 108) === i) loudspeaker(g, b, x, z, j)
        })
        strand(g, b, i)
        picnics(g, b, i)
        if (i === 1) {
          rescue(g, b, 1060, 841)
          seaLaunch(g, b)
        }
        if (i === 3) rescue(g, b, 1057, 1074)
      },
      41,
      218
    )
  }
}
