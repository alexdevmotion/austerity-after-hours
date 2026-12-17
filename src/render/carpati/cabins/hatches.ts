import { inside, villageFronts, villageWindows } from '../../../carpati/places.ts'
import { Batch, surface, type Vec } from '../../../city/batch.ts'
import { lathe, slab } from '../../../city/litoral/shape.ts'
import { art } from './art.ts'
import { churn } from './atelier.ts'
import { blue, bone, desk, iron, lamp, ledger, masonry, oak, print, red, sign, telephone } from './fixtures.ts'

export type Counter = keyof typeof villageWindows

function envelope(g: Batch, x: number, y: number, z: number) {
  g.surface = surface.canvas
  g.box(x, y + 0.017, z, 0.203, 0.033, 0.122, 0xe4d2a7)
  g.strut([x - 0.101, y + 0.035, z - 0.061], [x, y + 0.035, z + 0.023], 0.002, 0x927c61)
  g.strut([x + 0.101, y + 0.035, z - 0.061], [x, y + 0.035, z + 0.023], 0.002, 0x927c61)
  slab(g, x + 0.068, y + 0.036, z - 0.032, 0.039, 0.045, 0x93492b)
}

function correspondence(f: Batch, r: Batch) {
  f.surface = surface.wood
  f.box(-0.48, 1.617, -2.208, 1.744, 1.241, 0.129, 0x4c3422)
  for (let i = 0; i < 5; i++) {
    const y = 1.011 + i * 0.307
    f.box(-0.479, y, -2.167, 1.748, 0.053, 0.327, oak)
    for (let j = 0; j < 5; j++) {
      const x = -1.349 + j * 0.435
      if (i < 4) f.box(x, y + 0.153, -2.159, 0.032, 0.311, 0.312, 0x996c42)
      if (j < 4 && i < 4 && (i + j) % 3 !== 1) {
        r.box(x + 0.196, y + 0.072, -2.056, 0.318, 0.08, 0.173, (j + i) % 2 ? bone : 0xb69256)
        r.box(x + 0.187, y + 0.071, -2.056, 0.031, 0.087, 0.184, 0x826042)
      }
      if (j < 4) r.box(x + 0.202, y, -1.994, 0.096, 0.037, 0.021, bone)
    }
  }
  f.surface = surface.canvas
  f.panel(0.889, 1.681, -2.24, 0.816, 1.154, art.calendar)
  f.panel(0.316, 1.478, -2.227, 0.286, 0.413, art.rally)
  telephone(r, 1.056, -0.014, 1.071, 0x623327)
  ledger(r, -0.673, 0.129, 1.072)
  envelope(r, 0.351, 1.071, 0.124)
  envelope(r, 0.272, 1.108, 0.099)
  print(r, 0.621, 1.072, 0.081, 0.167, 0.246, art.ski)
}

function loaf(g: Batch, x: number, y: number, z: number) {
  g.surface = surface.canvas
  lathe(
    g,
    x,
    z,
    [
      [y, 0.132],
      [y + 0.044, 0.174],
      [y + 0.109, 0.161],
      [y + 0.151, 0.093],
      [y + 0.159, 0],
    ],
    0xae5931,
    10
  )
  lathe(
    g,
    x,
    z,
    [
      [y + 0.099, 0.167],
      [y + 0.153, 0.094],
      [y + 0.164, 0],
    ],
    0xcf7f3b,
    10
  )
  for (const s of [-1, 0, 1])
    g.strut(
      [x - 0.064 + 0.029 * s, y + 0.159, z + 0.068 * s - 0.029],
      [x + 0.064 + 0.029 * s, y + 0.16, z + 0.061 * s + 0.014],
      0.009,
      0xe8c288
    )
}

function bread(f: Batch, r: Batch) {
  f.surface = surface.wood
  for (const y of [0.873, 1.415, 1.961]) {
    f.box(-0.166, y, -2.068, 2.273, 0.069, 0.439, oak, true)
    f.box(-0.166, y + 0.071, -1.874, 2.299, 0.105, 0.038, 0x98603d)
    if (y < 1.6) {
      for (let j = 0; j < (y < 1 ? 5 : 3); j++) loaf(r, -1.091 + j * 0.419, y + 0.036, -2.041)
    }
  }
  for (const x of [-1.273, 0.926]) f.box(x, 1.381, -2.192, 0.072, 1.616, 0.163, iron)
  f.panel(1.158, 1.628, -2.174, 0.338, 0.481, art.calendar)
  churn(f, 1.039, -0.115, 1.074, 0.744)
  ledger(r, -0.572, 0.12, 1.069)
  r.surface = surface.canvas
  slab(r, 0.531, 1.073, 0.092, 0.441, 0.449, bone)
  loaf(r, 0.539, 1.077, 0.091)
  r.box(-1.122, 1.148, -0.202, 0.258, 0.147, 0.162, 0x38534c, true)
  r.box(-1.11, 1.231, -0.227, 0.227, 0.029, 0.11, iron, true)
}

function awning(g: Batch, f: Batch, accent: number) {
  g.surface = surface.canvas
  const w = 3.517
  for (let i = 0; i < 13; i++) {
    const a = w * (i / 13 - 0.5),
      b = w * ((i + 1) / 13 - 0.5)
    const color = i % 2 ? bone : accent
    const l: Vec = [a, 2.587, 1.637],
      r: Vec = [b, 2.587, 1.637]
    g.quad(l, r, [b, 2.836, 0.131], [a, 2.836, 0.131], color)
    g.quad([a, 2.444, 1.64], [b, 2.444, 1.64], r, l, color)
  }
  for (const s of [-1, 1]) {
    const x = s * 1.574
    g.strut([x, 2.201, 0.094], [x, 2.572, 1.61], 0.035, iron)
    f.box(x, 2.287, 0.118, 0.145, 0.286, 0.107, iron)
  }
  g.box(0, 2.544, 1.572, w, 0.054, 0.072, iron, true)
  g.overhang(0, 2.661, 0.842, w, 0.35, 1.645)
}

/** Remove the display bay all the way through to the clerk. The remaining
 * walls wrap the counter, with an unobstructed shared line of sight. */
export function hatch(
  g: Batch,
  f: Batch,
  r: Batch,
  key: Counter,
  width: number,
  depth: number,
  wall: number,
  height: number
) {
  const p = villageFronts[key],
    client = villageWindows[key].customer
  const hatch = inside(client, 0, 1.118)
  const offset = (client.x - p.x) * Math.cos(p.yaw) - (client.z - p.z) * Math.sin(p.yaw)
  const half = 1.499,
    inset = 2.271
  for (const [a, b] of [
    [-width / 2, offset - half],
    [offset + half, width / 2],
  ]) {
    const x = (a + b) / 2
    g.surface = surface.canvas
    g.box(x, height * 0.5, -depth / 2, b - a, height, depth, wall)
    g.solid(x, -depth / 2, b - a, depth, height, 'concrete')
    masonry(g, x, 0.427, 0.012, b - a, 0.83, 0.797)
    g.box(x, 0.902, 0.066, b - a, 0.164, 0.18, 0xc3b490, true)
  }
  for (const b of [g, f, r]) b.frame(hatch.x, hatch.z, hatch.yaw)
  g.surface = surface.canvas
  g.box(0, height * 0.5, -(depth + inset) * 0.5, 2 * half, height, depth - inset, 0xc2ac82)
  g.solid(0, -(depth + inset) * 0.5, 2 * half, depth - inset, height, 'concrete')
  g.box(0, (height + 2.803) * 0.5, -inset / 2, 2 * half, height - 2.803, inset, wall, true)
  g.overhang(0, 3.291, -inset / 2, 2 * half, 1.042, inset)
  slab(g, 0, 0.026, -1.099, 2 * half, 2.296, 0x8c8171)
  const accent = key === 'post' ? blue : red
  for (const s of [-1, 1]) {
    g.box(half * s, 1.438, 0, 0.121, 2.829, 0.247, accent)
    g.box(half * 0.881 * s, 2.168, 0.016, 0.051, 1.316, 0.099, accent)
  }
  g.box(0, 2.706, 0, 2 * half, 0.173, 0.192, accent, true)
  g.box(0, 2.376, 0, 2 * half, 0.065, 0.114, accent)
  desk(g, 0, 0.054, 2.951, accent)
  sign(g, 0, 0.544, 0.518, 2.119, 0.447, key === 'post' ? art.postcard : art.loaf, bone)
  awning(g, f, accent)
  lamp(f, 0.002, 2.819, -0.863, 0.189, 0.798)
  if (key === 'post') correspondence(f, r)
  else bread(f, r)
  for (const b of [g, f, r]) b.frame(p.x, p.z, p.yaw)
}
