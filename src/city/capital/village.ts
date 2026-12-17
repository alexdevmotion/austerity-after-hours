import type * as T from 'three'
import { local, type Pose } from '../../world.ts'
import { random } from '../atlas.ts'
import { Batch, surface, type Vec } from '../batch.ts'
import type { District } from '../beltway.ts'
import { turned } from '../estuary.ts'
import { orchardTree } from './arbor.ts'
import { face, casement, lettering, type Architecture, ivory, bronzeTrim, glass } from './masonry.ts'
import { relief, bronze, detail, linen } from './skin.ts'
import type { Clearance } from './placement.ts'

const tau = 2 * Math.PI,
  wood = 0x6a4836,
  oak = 0x93724b,
  zinc = 0x727975,
  coal = 0x342b27
const chalk = [0xe8ddbe, 0xecdbc9, 0xcac395, 0xd1e0cf]
const trim = [0x3d7985, 0x62694e, 0x825640, 0x395c89]
const snow = [0xebe9dc, 0xd4e1e9, 0xeee7d7, 0xdde2e4]

// The front pair of hips extends over the prispa. The cut of each roof
// varies with the span of the ridge, even on adjacent one-storey houses.
function tiledRoof(
  g: Batch,
  w: number,
  d: number,
  h: number,
  lift: number,
  ink: number,
  hip: number,
  near: boolean
) {
  const ridge = w - hip,
    top = h + lift
  for (const s of [-1, 1]) {
    const a: Vec = [-s * w, h, s * d],
      b: Vec = [s * w, h, s * d],
      c: Vec = [s * ridge, top, 0],
      e: Vec = [-s * ridge, top, 0]
    g.surface = surface.shingle
    g.quad(a, b, c, e, ink, undefined, s > 0 ? 0.96 : 0.74)
    g.quad(b, [s * w, h, -s * d], c, c, ink, undefined, s > 0 ? 0.73 : 0.89)
    if (!near) continue
    g.surface = surface.wood
    for (const k of [-1, 1]) g.strut([s * w, h, d * k], c, 0.087, wood)
    g.box(0, h - 0.065, s * d, 2 * w, 0.174, 0.15, wood, true)
    g.box(w * s, h - 0.065, 0, 0.15, 0.174, 2 * d, wood, true)
    g.surface = surface.frost
    for (const k of [-1, 1]) g.strut([s * w, h + 0.055, d * k], [c[0], top + 0.055, 0], 0.066, ink)
    g.box(0, h + 0.029, s * d, 2 * w + 0.09, 0.1, 0.196, ink)
    // The shallow eaves over the porch carry a few irregular runs of ice.
    if (d > 2)
      for (let k = -2; k <= 2; k++) {
        const centre = w * (k * 0.386 + 0.082 * Math.cos(k * 11 + w))
        for (let j = 0; j < 3; j++) {
          const x = centre + 0.11 * j,
            h0 = h - 0.043,
            h1 = h0 - 0.217 - 0.115 * Math.cos(w * 32 + j + 6 * k)
          const tip: Vec = [x + 0.009, h1, s * (d + 0.132)]
          g.quad([x - 0.039, h0, s * (d + 0.091)], [x + 0.038, h0, s * (d + 0.091)], tip, tip, 0xcddeeb)
        }
      }
  }
  g.surface = surface.frost
  g.box(0, top, 0, ridge * 2 + 0.24, 0.18, 0.27, ink, true)
  g.surface = surface.canvas
}

function farmhouse(g: Batch, p: Pose, i: number, near: boolean) {
  const w = 5.8 + (i % 4) * 0.59,
    d = 3.54 + ((i * 3) % 5) * 0.24,
    h = 3.64 + (i % 3) * 0.19
  const paint = chalk[i % 4],
    colour = trim[i % 4]
  face(g, p)
  g.surface = surface.render
  g.solid(0, 0, w * 2, d * 2, h + 1.6)
  g.box(0, h * 0.5, 0, w * 2, h, d * 2, paint)
  g.box(0, 0.37, 0, w * 2 + 0.09, 0.74, d * 2 + 0.09, colour)
  g.pool(0.1, 0.68, w * 3.23, d * 4.04)
  g.surface = surface.wood
  g.box(0, h - 0.14, 0.8, w * 2 + 0.82, 0.28, 2 * d + 2.42, wood, true)
  g.surface = surface.brick
  g.box(-w * 0.54, h + 1.17, -0.41, 0.63, 3.98, 0.61, 0x9c5e40)
  g.box(-w * 0.54, h + 3.09, -0.41, 0.79, 0.18, 0.84, coal, true)
  g.surface = surface.frost
  g.box(-w * 0.54, h + 3.19, -0.41, 0.84, 0.069, 0.89, snow[0])
  face(g, p, 0, 0.73)
  tiledRoof(g, w + 0.6, d + 1.51, h, 2.38 + (i % 3) * 0.31, snow[i % 4], 2.65 + (i % 3) * 0.81, near)
  face(g, p)
  for (const s of [-1, 1]) {
    const z = s * d
    for (const j of [1, 2]) {
      const x = w * s * (0.37 + (j - 1) * 0.39)
      g.box(x, 1.96, d + 0.052, 1.74, 1.95, 0.13, colour)
      if (s === (i % 2 ? 1 : -1) && j === 1) {
        g.surface = surface.canvas
        g.panel(x, 1.94, d + 0.139, 1.47, 1.7, detail(2))
      } else casement(g, x, 1.94, d + 0.139, 1.47, 1.7, j + i)
      if (!near) continue
      g.box(x, 1.02, d + 0.18, 1.91, 0.121, 0.38, ivory, true)
      casement(g, x, 1.91, -d - 0.091, -1.47, 1.7, j + i + 7)
    }
    if (!near) continue
    g.box(0, h - 0.51, z, 2 * w, 0.083, 0.15, colour)
    g.box(0, 0.77, z, 2 * w + 0.13, 0.088, 0.22, ivory)
    face(g, p, w * s, 0, Math.PI * 0.5 * s)
    for (const j of [-1, 1]) {
      const x = j * 1.79
      g.box(x, 1.94, 0.04, 1.72, 1.9, 0.13, colour)
      casement(g, x, 1.94, 0.144, 1.53, 1.67, j + i)
      g.box(x, 1, 0.21, 1.92, 0.1, 0.42, ivory)
    }
    face(g, p)
  }
  if (near) g.box(0, 1.57, -d - 0.036, 1.41, 2.86, 0.13, colour)
  g.box(0, 1.65, d + 0.049, 1.63, 2.83, 0.14, colour)
  g.panel(0, 1.62, d + 0.145, 1.44, 2.49, bronze)
  g.box(0, 0.16, d + 0.8, 2 * w, 0.32, 1.73, 0x867969)
  g.solid(0, d + 0.81, 2 * w, 1.71, 0.32, 'stair')
  g.box(0, 0.08, d + 1.92, 2.47, 0.16, 0.61, 0x9a8b7b)
  g.solid(0, d + 1.92, 2.47, 0.61, 0.16, 'stair')
  g.surface = surface.wood
  const over = d + 1.48
  g.box(0, h - 0.39, over, 2 * w + 0.22, 0.31, 0.22, colour)
  for (const s of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const x = s * (1.17 + k * (w - 1.32) * 0.5)
      g.solid(x, over, 0.2, 0.2, h, 'wood')
      g.box(x, h * 0.5, over, 0.18, h, 0.18, colour)
      if (!near) continue
      for (const y of [0.51, 1.04, h - 0.68]) g.box(x, y, over, 0.26, 0.23, 0.26, wood)
      for (const side of [-1, 1])
        if (k < 2 || s * side < 0) {
          g.strut([x, h - 0.97, over], [x + 0.48 * side, h - 0.4, over], 0.064, colour)
        }
    }
    if (!near) continue
    const l = w - 1.37,
      x = s * (l * 0.5 + 1.17)
    g.solid(x, over, l, 0.16, 1.1, 'wood')
    g.box(x, 0.97, over, l, 0.15, 0.19, colour)
    g.box(x, 0.46, over, l, 0.13, 0.16, colour)
    for (let j = 0; j < 7; j++) {
      const u = x + ((j - 3) * l) / 7
      g.box(u, 0.72, over, 0.13, 0.52, 0.11, wood)
      g.panel(u, h - 0.4, over + 0.119, l / 7, 0.26, relief)
    }
    g.box(s * (w + 0.07), 1.6, d + 0.03, 0.09, 3.2, 0.11, zinc)
  }
  if (!near) return
  g.surface = surface.light
  g.box(0, h - 0.7, d + 0.31, 0.27, 0.25, 0.24, 0xffcf7c, true)
  g.surface = surface.canvas
  g.pool(0, d + 1.82, 5.87, 4.62, 0x85471b)
  const x = w * 0.66,
    y = h + 3.69
  g.strut([x, h + 0.85, 0.15], [x, y, 0.15], 0.027, coal)
  g.strut([x - 0.97, y, 0.15], [x + 0.97, y, 0.15], 0.021, zinc)
  for (const v of [-1, 1]) {
    for (let k = -2; k <= 2; k++) g.strut([x + 0.39 * k, y, 0.15], [x + 0.39 * k, y, 0.15 + 0.46 * v], 0.015, zinc)
  }
}

// Low drifts settle between pickets. Keep the two openings and the cart
// tracks at the centre of the field clear of snow geometry.
function snowbank(g: Batch, x: number, z: number, r: number) {
  g.surface = surface.frost
  const centre: Vec = [x, 0.226, z]
  const at = (i: number): Vec => [
    x + Math.cos((i * tau) / 10) * r,
    -0.017,
    z + Math.sin((i * tau) / 10) * (0.86 + 0.19 * Math.sin(i * 17 + x)),
  ]
  for (let i = 0; i < 10; i++) g.quad(at(i), at(i + 1), centre, centre, snow[i % 4])
}

function splitFence(g: Batch, p: Pose, paint: number) {
  face(g, p)
  for (const s of [-1, 1]) {
    for (let k = 0; k < 2; k++) {
      const x = s * (4.8 + k * 5.1)
      snowbank(g, x - 0.14, 0, 3.376)
      g.surface = surface.wood
      g.beginProp('fence')
      g.solid(x, 0, 5.08, 0.22, 1.31, 'wood')
      g.pool(x, 0.05, 6.41, 1.77)
      for (const h of [0.3, 1]) g.box(x, h, 0, 5.2, 0.11, 0.14, wood)
      g.surface = surface.vertical
      for (let j = -7; j <= 7; j++) {
        const a = x + j * 0.34,
          h = 1.27 + 0.055 * Math.cos(x + j * 0.48)
        g.panel(a, h / 2, 0.095, 0.266, h, undefined, paint)
        const peak: Vec = [a, h + 0.11, 0.095]
        g.quad([a - 0.133, h, 0.095], [a + 0.133, h, 0.095], peak, peak, paint)
      }
      g.surface = surface.wood
      g.box(x + s * 2.39, 0.72, -0.09, 0.17, 1.44, 0.21, wood)
      g.endProp()
    }
    g.box(s * 2.27, 1.54, 0, 0.31, 3.08, 0.34, wood)
    g.solid(s * 2.27, 0, 0.32, 0.34, 3.08, 'wood')
    g.strut([s * 2.27, 2.19, 0], [s * 1.48, 2.96, 0], 0.088, wood)
    g.surface = surface.canvas
    g.panel(s * 2.27, 2.04, 0.181, 0.24, 0.63, relief)
  }
  g.box(0, 3.01, 0, 4.88, 0.27, 0.35, wood, true)
  g.overhang(0, 3.11, 0, 5.59, 0.48, 1.37)
  tiledRoof(g, 2.81, 0.68, 3.21, 0.48, snow[2], 0.71, true)
  g.panel(0, 3.01, 0.192, 3.4, 0.21, relief)
}

function hay(g: Batch, p: Pose, h: number) {
  face(g, p)
  g.solid(0, 0, h * 0.76, h * 0.76, h, 'wood')
  g.pool(0.2, 0.37, 2 * h, 1.81 * h)
  g.surface = surface.canvas
  turned(
    g,
    0,
    0,
    [
      [0.04, h * 0.42],
      [h * 0.38, h * 0.46],
      [h * 0.67, h * 0.31, 0xc69150],
      [h * 0.89, h * 0.14, 0xb98542],
      [h, 0.09],
    ],
    0x94703f,
    14
  )
  g.surface = surface.frost
  turned(
    g,
    0,
    0,
    [
      [h * 0.78, h * 0.256],
      [h * 0.902, h * 0.161],
      [h + 0.051, 0.067],
    ],
    snow[0],
    14
  )
  g.surface = surface.wood
  g.box(0, h, 0.02, 0.13, 1.02, 0.16, wood)
  g.surface = surface.canvas
  for (let i = 0; i < 37; i++) {
    const a = i * 2.4,
      r = h * (0.438 + 0.015 * Math.cos(a * 11.2))
    const x = r * Math.cos(a),
      z = r * Math.sin(a)
    g.strut([x, 0.11, z], [x * 1.03, h * 0.41, z * 1.03], 0.035, i % 3 ? 0xba8a4c : 0xe6b95d)
    g.strut([x * 1.03, h * 0.41, z * 1.03], [x * 0.16, h * 0.96, z * 0.16], 0.042, i % 4 ? 0xbb8448 : 0xe2ad46)
  }
}

function washing(g: Batch, p: Pose) {
  face(g, p)
  g.beginProp('fence')
  for (const x of [-3.88, 3.88]) {
    g.box(x, 1.15, 0, 0.128, 2.3, 0.16, wood)
    g.solid(x, 0, 0.14, 0.16, 2.28, 'wood')
  }
  for (const q of [-1, 1]) g.strut([q * 3.88, 2.24, 0], [0, 2.07, 0], 0.018, coal)
  for (let k = -2; k <= 2; k++) {
    const x = k * 1.39,
      y = 2.078 + Math.abs(x) * 0.043,
      b = y - (k % 2 ? 1.32 : 1.04)
    g.surface = surface.fabric
    g.quad(
      [x - 0.54, b, 0.06],
      [x + 0.57, b + 0.05, 0.14],
      [x + 0.61, y, 0],
      [x - 0.58, y - 0.015, 0],
      k % 2 ? 0xfff9e9 : 0xe1b694,
      k % 2 ? undefined : linen
    )
    g.surface = surface.canvas
    for (const s of [-1, 1]) g.box(x + s * 0.41, y, 0.03, 0.046, 0.16, 0.063, oak)
  }
  g.endProp()
}

function granary(g: Batch, near: boolean) {
  const origin = { x: 304, z: 888, yaw: 0 }
  face(g, origin)
  const wall = 0xae7951
  g.surface = surface.boarding
  g.solid(0, -5, 57, 1.09, 7.4)
  g.pool(0, 0.4, 73, 28)
  g.box(0, 3.51, -5, 57.4, 7.02, 1.14, wall)
  for (const s of [-1, 1]) {
    g.solid(s * 28, 0, 1.13, 11.67, 7.53)
    g.box(s * 28, 3.66, 0, 1.14, 7.32, 11.67, wall)
  }
  g.surface = surface.wood
  for (let i = -4; i <= 4; i++) {
    const x = i * 7
    g.box(x, 3.46, 5.11, 0.48, 6.92, 0.48, ivory)
    if (Math.abs(i) < 4) g.solid(x, 5.11, 0.48, 0.48, 6.92)
    if (near)
      for (const s of [-1, 1]) {
        g.strut([x, 6.92, 5.11], [x, 7.53, -3.96], 0.12, coal)
        if (Math.abs(x + 3.35 * s) < 28) g.strut([x, 5.46, 5.11], [x + 3.35 * s, 6.84, 5.11], 0.128, coal)
      }
  }
  for (const v of [-1, 1]) g.box(0, 6.98, 5.31 * v, 58.4, 0.63, 0.54, zinc, true)
  g.overhang(0, 7.34, 0, 59, 1.02, 13.43)
  g.surface = surface.canvas
  tiledRoof(g, 29.8, 6.74, 7.33, 2.14, snow[1], 2.63, near)
  g.box(0, 8.35, 6.58, 26, 2.03, 0.22, 0x822f23, true)
  lettering(g, 'C A P   SATUL NOU', 0, 8.34, 6.72, 1.19, ivory)
  for (const x of [-17, -8, 1, 10, 19]) {
    const r = 4.23,
      h = x < 0 ? 22 : 16
    g.solid(x, -12, 7.64, 7.64, h + 1.34, 'metal')
    g.pool(x, -12, 12, 16)
    g.surface = surface.canvas
    turned(
      g,
      x,
      -12,
      [
        [0, r],
        [0.86, r + 0.12],
        [0.93, r],
        [h, r, 0x9e9d8b],
        [h + 0.29, r + 0.13, coal],
        [h + 2.36, 0.71, zinc],
        [h + 2.89, 0.59],
      ],
      0xad8a69,
      near ? 18 : 9
    )
    if (near)
      for (let y = 1.94; y < h; y += 1.13)
        turned(
          g,
          x,
          -12,
          [
            [y, r + 0.038],
            [y + 0.088, r + 0.038],
          ],
          0x5c635f,
          18
        )
  }
  g.box(-4.4, 27.34, -12, 51.2, 0.76, 1.71, 0x554340, true)
  g.box(-28, 14.18, -12, 6.38, 28.36, 5.44, 0xafa785)
  g.solid(-28, -12, 6.38, 5.44, 28.36)
  g.box(-28, 25.89, -12, 6.47, 2.8, 5.56, glass)
  for (let k = 0; k < 4; k++) g.box(-28, 26.01, -9.21 + k * -1.83, 6.63, 2.94, 0.24, ivory)
  if (near)
    for (const x of [-17, -8, 1, 10, 19]) {
      const h = x < 0 ? 24 : 18
      g.box(x, (27 + h) * 0.5, -12, 0.76, 27 - h, 0.93, zinc)
      g.strut([x, 26.95, -12], [x + 3.24, h - 1.38, -12], 0.145, bronzeTrim)
    }
}

// Housing clusters leave the farm yard and its approaches free. The
// unpaved lane at z=1127 is a second way into the hamlet from either end.
const cottages: Pose[][] = [
  [
    { x: 231, z: 1017, yaw: 3.21 },
    { x: 235, z: 1059, yaw: -1.55 },
    { x: 233, z: 1097, yaw: -1.68 },
  ],
  [
    { x: 371, z: 1017, yaw: 3.02 },
    { x: 369, z: 1055, yaw: 1.64 },
    { x: 368, z: 1097, yaw: 1.48 },
  ],
  [
    { x: 229, z: 1158, yaw: 3.21 },
    { x: 267, z: 1154, yaw: 3.04 },
    { x: 309, z: 1157, yaw: 3.17 },
    { x: 350, z: 1155, yaw: 3.08 },
  ],
  [
    { x: 242, z: 947, yaw: 0.04 },
    { x: 353, z: 949, yaw: -0.09 },
  ],
]

export function village(
  d: District,
  material: T.Material,
  foliage: T.Material,
  build: Architecture,
  room: Clearance,
  plots: number[]
) {
  build('Satul Nou / baza de recepție', granary, 82)
  const rng = random(26128)
  for (const [block, row] of cottages.entries()) {
    build(
      'Satul Nou / prispe ' + block,
      (g, near) => {
        for (let j = 0; j < row.length; j++) farmhouse(g, row[j], block * 3 + j, near)
      },
      71
    )
    d.patch(
      'Satul Nou / curți ' + block,
      (g) => {
        for (const [j, p] of row.entries()) {
          const gate = local(p, 0, 13.38)
          splitFence(g, { ...gate, yaw: p.yaw }, j % 2 ? 0x997d67 : 0x986c49)
          const line = local(p, j % 2 ? -9 : 9, -1.1)
          washing(g, { ...line, yaw: p.yaw + Math.PI * 0.5 })
          if (j === 0 && block !== 2) continue
          const stack = local(p, -9.07, 5.85)
          hay(g, { ...stack, yaw: p.yaw }, 3.67 + rng() * 1.23)
        }
      },
      material
    )
  }
  d.patch(
    'Satul Nou / șire de paie',
    (g) => {
      for (const [x, z] of [
        [248, 879],
        [255, 879],
        [261, 879],
        [244, 902],
        [249, 907],
        [345, 904],
        [348, 910],
        [356, 909],
        [376, 1150],
        [376, 1157],
        [367, 1163],
      ])
        hay(g, { x, z, yaw: rng() }, 3.6 + 1.49 * rng())
    },
    material
  )
  d.patch(
    'Satul Nou / livadă',
    (g) => {
      for (let i = 0; i < 9; i++)
        for (let j = 0; j < 5; j++) {
          const x = 263 + i * 8 + rng() * 0.82,
            z = 929 + j * 8 + rng() * 0.78
          if (room({ x, z }, 3)) orchardTree(g, rng, { x, z })
        }
      for (let j = 0; j < 138; j++) {
        const x = 215 + rng() * 169,
          z = 1001 + rng() * 177
        if (Math.abs(z - 1127) < 6 || (x > 246 && x < 358 && z < 1094)) continue
        if (!room({ x, z }, 5.6)) continue
        orchardTree(g, rng, { x, z }, rng() < 0.34)
      }
      for (let j = 0; j < 978; j++) {
        const x = 215 + rng() * 169,
          z = 1001 + rng() * 177
        if (Math.abs(z - 1127) < 4 || (x > 246 && x < 358 && z < 1094) || !room({ x, z }, 0.28)) continue
        plots.push(x, z, 0.08 + rng() * 0.21, rng() * tau)
      }
    },
    foliage
  )
}
