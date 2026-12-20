import { beachedBoats, cabinSites } from '../../litoral/pitches.ts'
import { type Batch, surface, type Vec } from '../batch.ts'
import { dinghy } from './lake.ts'
import { gear } from './gear.ts'
import { art } from './paint.ts'
import { blue, canopy, coral, navy, sand, white, azure, yellow } from './props.ts'
import { slab, turn } from './shape.ts'

function cabins(g: Batch, b: Batch, i: number, tone: number) {
  const front = Math.PI / 2,
    { x, z } = cabinSites[i]
  g.frame(x, z, front)
  g.solid(0, 0, 4.804, 1.687, 2.528)
  g.pool(0.36, 0.24, 7.131, 3.813)
  g.surface = surface.vertical
  g.box(0, 1.241, 0, 4.838, 2.341, 1.619, tone)
  g.surface = b.surface = surface.canvas
  for (const s of [-1, 1]) {
    g.frame(x, z, front * s)
    b.frame(x, z, front * s)
    for (let i = -1; i <= 1; i++) {
      const u = i * 1.584
      const peak: Vec = [u, 2.961, 0.821]
      g.quad([u - 0.787, 2.41, 0.822], [u + 0.787, 2.41, 0.822], peak, peak, white)
      const ridge: Vec = [u, 2.991, 1.071]
      g.quad(ridge, [u - 0.836, 2.434, 1.071], [u - 0.836, 2.434, -1.071], [u, 2.991, -1.071], i ? navy : coral)
      g.strut(ridge, [u - 0.836, 2.434, 1.071], 0.046, white)
      g.strut(ridge, [u + 0.836, 2.434, 1.071], 0.046, white)
      g.panel(u, 1.254, 0.838, 1.187, 2.13, undefined, white)
      for (let j = -1; j <= 1; j++) g.panel(u + j * 0.356, 1.254, 0.855, 0.172, 2.089, undefined, tone)
      b.box(u + 0.424, 1.129, 0.888, 0.081, 0.084, 0.085, navy)
      for (let j = 0; j < 3; j++) b.panel(u, 1.972 + 0.088 * j, 0.867, 0.671, 0.057, undefined, navy)
    }
    g.box(0, 0.121, 0.81, 4.927, 0.198, 0.629, sand)
    g.box(0, 2.488, 0.894, 2.485, 0.456, 0.15, navy, true)
    g.panel(0, 2.488, 0.982, 2.422, 0.394, art.quiet)
    b.frame(x, z, s > 0 ? 0 : Math.PI)
    for (let j = -2; j <= 2; j++) b.panel(j * 0.338, 1.247, 2.434, 0.176, 2.33, undefined, white)
  }
}

// Small groups have wind screens, rush mats and spare furled sunshades.
// They leave the continuous seaward walking route and the key view open.
function screen(g: Batch, b: Batch, x: number, z: number, a: number, tone: number) {
  g.frame(x, z, a)
  b.frame(x, z, a)
  g.surface = b.surface = surface.canvas
  const p = (j: number, y: number): Vec => [j * 1.594, y, j === 0 ? 0 : 0.416]
  gear(g, b, 'screen', 0, 0.213, 3.16, 0.428, 1.206, () => {
    for (let i = -1; i <= 1; i++) {
      g.strut(p(i, 0.046), p(i, 1.243), 0.027, sand)
      if (i === 1) break
      for (let j = 0; j < 6; j++) {
        const v = 0.148 + j * 0.166
        g.quad(p(i, v), p(i + 1, v), p(i + 1, v + 0.166), p(i, v + 0.166), j % 2 ? tone : white)
      }
    }
    g.pool(0.086, 0.126, 4.818, 1.942)
  })
  for (const s of [-1, 1]) {
    const u = s * 0.535
    slab(g, u, 0.047, 1.674, 0.964, 1.809, 0xd8af6a)
    b.surface = surface.vertical
    slab(b, u, 0.051, 1.692, 0.875, 1.68, 0xeab66f)
    b.surface = surface.canvas
    for (const v of [0.911, 2.453]) slab(b, u, 0.053, v, 0.931, 0.071, tone)
  }
}

function dayCamp(g: Batch, b: Batch, x: number, z: number, i: number) {
  const tone = [blue, 0xea782a, azure, coral, yellow][i % 5]
  const yaw = 0.734 + 3.99 * i
  for (const q of [g, b]) {
    q.frame(x, z, yaw)
    q.surface = surface.canvas
  }
  const folded = i % 4 === 0
  gear(g, b, 'parasol', 0, 0, folded ? 0.32 : 0.117, folded ? 0.32 : 0.117, 2.127, () => {
    if (folded) {
      g.strut([0, 0.021, 0], [0, 2.341, 0], 0.035, sand)
      const p = (j: number, h: number, r: number): Vec => [
        r * Math.cos((turn * j) / 12),
        h,
        r * Math.sin((turn * j) / 12),
      ]
      for (let j = 0; j < 12; j++) {
        const c = j % 2 ? white : tone
        const tip: Vec = [0, 2.269, 0]
        g.quad(p(j, 1.429, 0.088), p(j + 1, 1.429, 0.088), tip, tip, c)
        g.quad(p(j, 0.816, 0.239), p(j + 1, 0.816, 0.239), p(j + 1, 1.429, 0.088), p(j, 1.429, 0.088), c)
      }
      b.box(0, 1.408, 0, 0.202, 0.048, 0.207, navy)
    } else {
      canopy(g, 0, 0, 1.491 + (i % 3) * 0.122, 0.936 + (i % 3) * 0.153, tone)
      g.pool(0, 0, 2.069, 1.879)
    }
  })
  g.quad([0.401, 0.048, 1], [1.317, 0.048, 1], [1.317, 0.048, -1], [0.401, 0.048, -1], sand, art.towel(i % 2))
  gear(g, b, 'bag', 0.812, -0.828, 0.518, 0.232, 0.36, () => {
    b.box(0.812, 0.204, -0.828, 0.518, 0.314, 0.232, navy)
    for (const u of [0.696, 0.938]) b.strut([u, 0.339, -0.831], [0.818, 0.538, -0.831], 0.013, sand)
  })
}

export function strand(g: Batch, b: Batch, i: number) {
  // Keep the new clusters out of the route from the shore to the hotel.
  const groups = [
    [
      [1066, 704],
      [1055, 718],
      [1079, 722],
      [1059, 744],
      [1053, 756],
      [1062, 769],
      [1066, 765],
      [1074, 784],
      [1055, 791],
    ],
    [
      [1075, 804],
      [1060, 811],
      [1054, 817],
      [1061, 826],
      [1067, 824],
      [1077, 842],
      [1070, 860],
      [1064, 859],
      [1052, 868],
      [1050, 896],
    ],
    [
      [1055, 914],
      [1069, 915],
      [1075, 918],
      [1064, 922],
      [1070, 951],
      [1076, 958],
      [1068, 959],
      [1056, 964],
      [1075, 972],
      [1065, 974],
      [1067, 997],
    ],
    [
      [1055, 1008],
      [1073, 1024],
      [1079, 1023],
      [1068, 1032],
      [1059, 1039],
      [1055, 1048],
      [1075, 1066],
      [1068, 1073],
      [1053, 1085],
      [1063, 1098],
    ],
  ]
  groups[i].forEach(([x, z], j) => dayCamp(g, b, x, z, i * 9 + j))
  cabins(g, b, i, i % 2 === 0 ? blue : azure)
  const screens = [
    [
      [1060, 715],
      [1058, 749],
      [1067, 788],
    ],
    [
      [1071, 816],
      [1052, 831],
      [1063, 848],
      [1049, 877],
    ],
    [
      [1060, 910],
      [1058, 949],
      [1070, 969],
    ],
    [
      [1068, 1011],
      [1051, 1047],
      [1061, 1062],
      [1070, 1081],
    ],
  ]
  screens[i].forEach(([x, z], j) => screen(g, b, x, z, 1.886 - 0.259 * j, j % 2 ? blue : coral))
  const { x, z, yaw } = beachedBoats[i]
  dinghy(g, b, x, z, yaw, [azure, coral, blue, azure][i], false, true)
}
