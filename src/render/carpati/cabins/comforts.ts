import type * as T from 'three'
import { entrances, inside, villageFronts } from '../../../carpati/places.ts'
import { terraces } from '../../../carpati/terrain.ts'
import { Batch, surface, type Vec } from '../../../city/batch.ts'
import { lathe, slab, turn } from '../../../city/litoral/shape.ts'
import { vapour } from '../../life/vapour.ts'
import { art } from './art.ts'
import { blue, bone, dark, iron, oak, red, slate, zinc } from './fixtures.ts'
import { halo } from './lamps.ts'

export function cup(g: Batch, x: number, y: number, z: number, color = bone) {
  g.surface = surface.canvas
  lathe(
    g,
    x,
    z,
    [
      [y, 0.044],
      [y + 0.101, 0.065],
      [y + 0.106, 0.055],
    ],
    color,
    8
  )
  lathe(
    g,
    x,
    z,
    [
      [y + 0.099, 0.068],
      [y + 0.108, 0.066],
    ],
    blue,
    8
  )
  lathe(
    g,
    x,
    z,
    [
      [y + 0.093, 0.058],
      [y + 0.093, 0],
    ],
    0x4d3021,
    8
  )
  g.strut([x + 0.065, y + 0.081, z], [x + 0.094, y + 0.067, z], 0.007, color)
  g.strut([x + 0.094, y + 0.067, z], [x + 0.086, y + 0.028, z], 0.007, color)
  g.strut([x + 0.086, y + 0.028, z], [x + 0.045, y + 0.021, z], 0.007, color)
}

export function jar(g: Batch, x: number, y: number, z: number, color: number, h = 0.31) {
  g.surface = surface.canvas
  lathe(
    g,
    x,
    z,
    [
      [y, 0.067],
      [y + 0.69 * h, 0.069],
      [y + 0.856 * h, 0.05],
      [y + 0.88 * h, 0.05],
    ],
    color,
    8
  )
  lathe(
    g,
    x,
    z,
    [
      [y + 0.27 * h, 0.071],
      [y + 0.58 * h, 0.071],
    ],
    0xe4c491,
    8
  )
  lathe(
    g,
    x,
    z,
    [
      [y + 0.88 * h, 0.064],
      [y + h, 0.064],
      [y + h, 0],
    ],
    0xc9ae71,
    8
  )
}

export function stove(g: Batch, f: Batch, r: Batch, x: number, z: number, ceiling: number) {
  halo(g, x, 0.693, z + 0.884, 2.44, 1.267, 1.921)
  g.surface = surface.render
  g.box(x, 0.107, z, 1.431, 0.18, 1.309, slate)
  g.box(x, 0.998, z, 1.183, 1.765, 1.103, 0x617556)
  g.box(x, 1.916, z, 1.293, 0.163, 1.208, 0x374634, true)
  g.solid(x, z, 1.374, 1.263, 2.025, 'concrete')
  g.pool(x, z, 2.615, 2.367)
  g.surface = surface.metal
  lathe(
    g,
    x,
    z - 0.158,
    [
      [1.991, 0.186],
      [2.12, 0.191],
      [2.181, 0.144],
      [ceiling, 0.144],
    ],
    iron,
    10
  )
  f.surface = surface.canvas
  for (let n = 0; n < 6; n++)
    for (let j = 0; j < 4; j++) {
      const u = x - 0.442 + j * 0.294,
        y = 0.352 + n * 0.276
      r.box(u, y, z + 0.562, 0.278, 0.252, 0.069, (j + n) % 3 ? 0x4b5943 : 0x626e53)
      r.box(u, y, z + 0.607, 0.207, 0.185, 0.034, 0x69785b)
    }
  f.box(x, 0.704, z + 0.669, 0.681, 0.714, 0.144, 0x3c3934, true)
  f.box(x, 0.729, z + 0.739, 0.542, 0.456, 0.058, 0x4f3126)
  f.surface = surface.canvas
  f.panel(x, 0.736, z + 0.777, 0.518, 0.402, art.embers)
  for (let j = -2; j <= 2; j++) r.box(x + j * 0.093, 0.744, z + 0.792, 0.018, 0.429, 0.026, iron)
  for (const s of [-1, 1]) r.box(x, 0.731 + s * 0.209, z + 0.792, 0.554, 0.044, 0.027, iron)
  r.strut([x - 0.238, 0.579, z + 0.786], [x + 0.11, 0.693, z + 0.804], 0.021, 0x522317)
  r.strut([x + 0.243, 0.572, z + 0.791], [x - 0.03, 0.715, z + 0.8], 0.024, 0x642915)
  f.box(x + 0.343, 0.809, z + 0.802, 0.254, 0.051, 0.041, iron)
  f.box(x, 0.302, z + 0.698, 0.583, 0.168, 0.132, dark)
  for (const y of [2.302, ceiling - 0.31])
    lathe(
      f,
      x,
      z - 0.158,
      [
        [y, 0.157],
        [y + 0.053, 0.157],
      ],
      zinc,
      10
    )
  // Blue enamel kettle, its curved spout and high handle.
  lathe(
    r,
    x + 0.291,
    z + 0.21,
    [
      [1.998, 0.137],
      [2.065, 0.169],
      [2.223, 0.13],
      [2.239, 0.081],
      [2.261, 0],
    ],
    blue,
    10
  )
  r.strut([x + 0.195, 2.079, z + 0.237], [x + 0.036, 2.244, z + 0.255], 0.042, blue)
  r.strut([x + 0.19, 2.159, z + 0.21], [x + 0.213, 2.371, z + 0.21], 0.014, dark)
  r.strut([x + 0.213, 2.371, z + 0.21], [x + 0.382, 2.371, z + 0.21], 0.017, dark)
  r.strut([x + 0.382, 2.371, z + 0.21], [x + 0.399, 2.159, z + 0.21], 0.014, dark)
}

/** Wind catches the smoke above the chimney cap. The kettle and teacups
 * share an indoor draw and remain sheltered from the crosswind. */
export function kitchen(parent: T.Group) {
  const { chalet } = entrances
  const { bread } = villageFronts
  function flue(p: typeof chalet, x: number, y: number, d: number, life: number) {
    const u = inside(p, x, d)
    const drift = vapour(parent, [
      {
        source: [u.x, y, u.z],
        wind: [-6.46, 7.61, -2.576],
        size: 2.45,
        colour: 0xbdb6a6,
        alpha: 0.171,
        seconds: life,
        count: 14,
      },
    ])
    return (at: T.Vector3, time: number) => drift(time, (at.x - u.x) ** 2 + (at.z - u.z) ** 2 < 206 ** 2)
  }
  const y = terraces.summit.y
  const stove = flue(chalet, -4.25, y + 11.976, 8.35, 6.17)
  const oven = flue(bread, 2.861, terraces.village.y + 8.432, 8.998, 8.32)
  const steam = vapour(
    parent,
    [
      [-4.214, 2.242, 8.095, 0.141, 0.74, 0.34],
      [-2.348, 1.368, 7.021, 0.151, 0.353, 0.252],
      [-1.677, 1.174, 6.913, 0.094, 0.343, 0.285],
      [1.131, 1.174, 6.913, 0.097, 0.297, 0.221],
      [-4.49, 0.994, 4.781, 0.146, 0.299, 0.227],
      [3.452, 0.994, 1.861, 0.162, 0.371, 0.211],
    ].map(([x, h, d, size, lift, alpha]) => {
      const p = inside(chalet, x, d)
      return {
        source: [p.x, h + y, p.z],
        wind: [-0.061, lift, 0.038],
        size,
        alpha,
        colour: 0xe9e9de,
        seconds: 1.75,
        count: 7,
      }
    })
  )
  return (at: T.Vector3, time: number) => {
    stove(at, time)
    oven(at, time)
    steam(time, (at.x - chalet.x) ** 2 + (at.z - chalet.z) ** 2 < 29 ** 2)
  }
}

export function blanketRack(g: Batch, r: Batch, x: number, z: number) {
  g.surface = surface.vertical
  g.box(x, 1.257, z - 0.393, 2.472, 2.491, 0.093, 0x523729)
  g.solid(x, z, 2.533, 0.91, 2.556, 'wood')
  g.pool(x, z, 3.519, 1.754)
  g.surface = surface.wood
  for (const s of [-1, 1]) g.box(x + s * 1.229, 1.283, z, 0.117, 2.566, 0.948, oak)
  for (let i = 0; i <= 3; i++) g.box(x, 0.117 + i * 0.793, z, 2.463, 0.111, 0.954, 0x744429, true)
  const colors = [0x724237, 0x8e744d, 0x5a6243, 0x555c60]
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 4; i++) {
      const u = x - 0.884 + i * 0.581,
        y = 0.447 + j * 0.793,
        R = 0.252 + 0.016 * Math.sin(i * 12 + j * 4.8)
      const wool = colors[(i + 2 * j) % 4]
      const end = z + 0.495 - 0.069 * Math.cos(i * 2.7 + j * 3.1)
      function vertex(k: number, d: number, r: number): Vec {
        const a = (k * turn) / 9
        return [u + Math.cos(a) * r, y + Math.sin(a) * r, d]
      }
      const center: Vec = [u, y, end + 0.009]
      for (let k = 0; k < 9; k++) {
        r.surface = surface.canvas
        r.quad(
          vertex(k, z - 0.361, R),
          vertex(k + 1, z - 0.361, R),
          vertex(k + 1, end, R),
          vertex(k, end, R),
          wool
        )
        r.quad(vertex(k, end, R), vertex(k + 1, end, R), center, center, wool)
        // Visible rolled edge and the tied webbing around each blanket.
        const a = R * (0.91 - k / 17),
          b = R * (0.91 - (k + 1) / 17)
        r.strut(vertex(k, end + 0.016, a), vertex(k + 1, end + 0.016, b), 0.016, 0xbfa882)
        r.quad(
          vertex(k, end - 0.164, R + 0.012),
          vertex(k + 1, end - 0.164, R + 0.012),
          vertex(k + 1, end - 0.101, R + 0.012),
          vertex(k, end - 0.101, R + 0.012),
          0x43332a
        )
      }
    }
}

export function skis(g: Batch, f: Batch, x: number, z: number, number = 5) {
  g.surface = surface.wood
  const w = number * 0.315
  g.box(x, 0.183, z, w + 0.117, 0.203, 0.362, oak)
  g.box(x, 0.953, z - 0.159, w + 0.116, 0.139, 0.086, oak)
  g.solid(x, z, w + 0.177, 0.428, 1.783, 'wood')
  g.pool(x, z, w + 1.168, 1.375)
  for (const s of [-1, 1]) g.box(x + (s * w) / 2, 0.529, z, 0.088, 1.059, 0.417, dark)
  for (let i = 0; i < number; i++) {
    const skiColor = [0xb83c24, 0xd69229, 0x335875, 0xe8cda9][i % 4]
    for (const j of [-1, 1]) {
      const u = x + (i - (number - 1) * 0.5) * 0.312 + j * 0.067,
        y = 1.829 + 0.233 * Math.sin(i * 3.881)
      const delta = 0.121 * Math.cos(i * 2.695)
      const v: Vec = [u + delta, y, z - 0.069]
      g.strut([u, 0.198, z + 0.127], v, 0.05, skiColor)
      f.strut(v, [v[0], y + 0.154, z + 0.058], 0.051, skiColor)
      f.strut([u + delta * 0.699, y * 0.754, z + 0.035], [u + delta * 0.882, y * 0.937, z + 0.004], 0.019, bone)
      f.box(u + delta * 0.448, 0.821, z + 0.077, 0.109, 0.213, 0.11, iron)
      f.box(u + delta * 0.322, 0.536, z + 0.124, 0.101, 0.121, 0.113, zinc)
    }
  }
}

function soup(r: Batch, x: number, z: number, y: number) {
  r.surface = surface.canvas
  lathe(
    r,
    x,
    z,
    [
      [y, 0.074],
      [y + 0.066, 0.146],
      [y + 0.076, 0.148],
      [y + 0.076, 0.121],
    ],
    bone,
    10
  )
  lathe(
    r,
    x,
    z,
    [
      [y + 0.071, 0.126],
      [y + 0.071, 0],
    ],
    0xd58637,
    10
  )
  for (let i = 0; i < 5; i++)
    r.box(
      x + 0.069 * Math.sin(i * 4.71),
      y + 0.076,
      z + 0.072 * Math.cos(i * 2.31),
      0.022,
      0.008,
      0.024,
      i % 2 ? 0x518145 : 0xf9bd57
    )
  r.strut([x + 0.157, y + 0.017, z - 0.068], [x + 0.214, y + 0.018, z + 0.151], 0.013, zinc)
}

export function dinner(g: Batch, r: Batch, x: number, z: number, cloth: boolean) {
  g.surface = surface.wood
  for (const s of [-1, 1]) {
    for (const d of [-1, 1]) {
      g.box(x + s * 0.88, 0.423, z + d * 0.301, 0.108, 0.78, 0.115, 0x71412c)
      g.box(x + s * 0.911, 0.26, z + d * 0.877, 0.161, 0.459, 0.246, 0x71412c)
    }
    g.box(x, 0.494, z + s * 0.877, 2.273, 0.106, 0.373, 0xae7243, true)
  }
  g.box(x, 0.846, z, 2.396, 0.123, 0.969, oak, true)
  g.solid(x, z, 2.394, 2.114, 0.911, 'wood')
  g.pool(x, z, 3.488, 3.029)
  r.surface = surface.textile
  const textile = cloth ? 0xecdbbe : 0xb33429
  slab(r, x, 0.913, z, 2.398, 0.976, textile)
  r.box(x, 0.811, z + 0.499, 2.407, 0.227, 0.029, textile, true)
  // Striped runners are independent of the embroidered cloth underneath.
  r.surface = surface.canvas
  for (const s of [-1, 1]) {
    for (let j = 0; j < 2; j++) {
      const u = x + s * (0.848 + j * 0.099)
      slab(r, u, 0.918, z, j ? 0.065 : 0.024, 0.988, cloth ? red : bone)
      r.box(u, 0.812, z + 0.519, j ? 0.065 : 0.022, 0.229, 0.024, cloth ? red : bone, true)
    }
    cup(r, x + s * 0.596, 0.918, z + 0.232 * s, s === 1 ? bone : blue)
  }
  soup(r, x - 0.519, z + 0.153, 0.918)
  if (cloth) soup(r, x + 0.529, z - 0.163, 0.918)
  jar(r, x + 0.075, 0.916, z - 0.124, 0x584b21, 0.217)
  lathe(
    r,
    x - 0.011,
    z + 0.161,
    [
      [0.917, 0.115],
      [0.971, 0.149],
      [0.995, 0.138],
      [0.995, 0],
    ],
    0xb4804b,
    8
  )
  for (let j = 0; j < 3; j++)
    r.box(x - 0.073 + 0.054 * j, 1.017 + j * 0.013, z + 0.147, 0.059, 0.089, 0.129, 0xeabb76)
}
