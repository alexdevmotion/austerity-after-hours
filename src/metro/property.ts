import * as T from 'three'
import { Batch } from '../city/batch.ts'
import { lathe, tube, ellipsoid } from '../render/life/craft.ts'
import type { Metro } from './journey.ts'
import { leftBehind, missing, parcels } from './lost.ts'

const vermilion = 0xc83324,
  white = 0xf1edcc,
  brass = 0xd6ac60,
  ink = 0x202428,
  royal = 0x1d4e85,
  nickel = 0xb8c5c6
function handle(g: Batch, x: number, y: number, z: number, r: number, h: number, w: number, color: number) {
  for (const s of [-1, 1]) {
    g.box(x + s * r, y + h * 0.5, z, w, h, w, color)
    g.box(x + s * r, y, z, w * 1.6, w, w * 2.7, brass)
  }
  g.box(x, y + h, z, 2 * r + w, w, w, color, true)
}
function pail(g: Batch) {
  for (let i = 0; i < 3; i++) {
    const y = 0.096 * i
    lathe(
      g,
      0,
      y,
      0,
      [
        [0.079, 0.004],
        [0.096, 0.011],
        [0.099, 0.028],
        [0.099, 0.087],
        [0.105, 0.09],
      ],
      white,
      28
    )
    lathe(
      g,
      0,
      y,
      0,
      [
        [0.104, 0.087],
        [0.109, 0.091],
        [0.109, 0.096],
        [0.086, 0.096],
      ],
      royal,
      28
    )
    tube(g, 0, y + 0.021, 0, 0.1, 0.006, 0x356296, 28)
  }
  for (const s of [-1, 1]) g.box(s * 0.106, 0.154, 0, 0.011, 0.308, 0.018, nickel)
  lathe(
    g,
    0,
    0.288,
    0,
    [
      [0.108, 0],
      [0.103, 0.012],
      [0.074, 0.022],
      [0.024, 0.022],
    ],
    white,
    28
  )
  handle(g, 0, 0.302, 0, 0.106, 0.064, 0.013, nickel)
  g.box(0, 0.366, 0, 0.139, 0.026, 0.026, vermilion, true)
  g.box(0.046, 0.329, 0.024, 0.044, 0.086, 0.004, 0xf6c868, true)
  for (let i = 0; i < 5; i++) g.box(0.046, 0.302 + i * 0.01, 0.026, 0.031 - (i % 2) * 0.012, 0.003, 0.001, ink)
}
function receiver(g: Batch) {
  g.box(0, 0.101, 0, 0.302, 0.202, 0.094, 0x8c3323)
  g.box(0, 0.101, 0.047, 0.29, 0.184, 0.01, brass)
  g.box(-0.025, 0.101, 0.056, 0.222, 0.172, 0.008, 0xceb987)
  for (let i = 0; i < 23; i++) g.box(-0.025, 0.024 + i * 0.007, 0.061, 0.209, 0.003, 0.005, 0x58312a)
  g.box(0.112, 0.101, 0.055, 0.046, 0.179, 0.01, ink)
  for (let i = 0; i < 20; i++) g.box(0.111, 0.081 + i * 0.0057, 0.062, i % 5 ? 0.011 : 0.031, 0.0014, 0.002, white)
  g.box(0.112, 0.117, 0.063, 0.039, 0.003, 0.002, vermilion)
  for (const x of [-0.117, -0.092, -0.067]) g.box(x, 0.209, -0.021, 0.019, 0.016, 0.025, ink)
  g.strut([0.114, 0.193, 0.008], [0.141, 0.51, -0.008], 0.0037, nickel)
  for (const y of [0.028, 0.06]) ellipsoid(g, 0.112, y, 0.068, 0.025, 0.025, 0.025, brass, 12)
  handle(g, 0, 0.206, 0, 0.122, 0.054, 0.013, ink)
}
function shopping(g: Batch) {
  for (const side of [-1, 1]) {
    const x = side * 0.073
    lathe(
      g,
      x,
      0.019,
      0,
      [
        [0.049, 0],
        [0.058, 0.01],
        [0.059, 0.213],
        [0.05, 0.238],
        [0.024, 0.26],
        [0.024, 0.309],
      ],
      0x86afa0,
      19
    )
    lathe(
      g,
      x,
      0.321,
      0,
      [
        [0.024, 0],
        [0.032, 0.004],
        [0.032, 0.014],
        [0.027, 0.017],
      ],
      0xa8d2ba,
      19
    )
    tube(g, x, 0.339, 0, 0.021, 0.002, 0x265143, 16)
    handle(g, 0, 0.231, side * 0.063, 0.081, 0.183, 0.013, white)
  }
  const plaid = [0xc84230, 0xedc17d, royal, white, 0x3f9185]
  for (let i = 0; i < 19; i++) g.box(0, 0.007 + i * 0.012, 0, 0.345, 0.013, 0.176, plaid[Math.floor(i / 2) % 5])
  for (let i = 0; i < 24; i++)
    for (const side of [-1, 1])
      g.box(-0.164 + 0.0143 * i, 0.113, side * 0.089, 0.006, 0.226, 0.003, plaid[(i + 2) % 5])
  g.box(0, 0.225, 0, 0.351, 0.019, 0.186, royal)
}
function suitcase(g: Batch) {
  g.box(0, 0.177, 0, 0.558, 0.354, 0.17, 0xac652b)
  g.box(0, 0.177, 0.067, 0.566, 0.359, 0.039, 0xbc7636)
  for (const s of [-1, 1]) {
    g.box(0.18 * s, 0.18, 0, 0.027, 0.369, 0.181, 0x6a371c)
    g.box(0.18 * s, 0.286, 0.094, 0.035, 0.038, 0.009, brass)
    g.box(0.18 * s, 0.29, 0.101, 0.024, 0.023, 0.005, 0x412319)
    for (const k of [-1, 1]) g.box(0.258 * s, 0.18 + k * 0.157, 0, 0.051, 0.041, 0.19, 0x542a19)
  }
  handle(g, 0, 0.36, 0, 0.074, 0.044, 0.019, 0x512d19)
  g.strut([-0.066, 0.392, 0.009], [-0.094, 0.296, 0.091], 0.004, vermilion)
  g.box(-0.092, 0.249, 0.096, 0.073, 0.102, 0.008, white)
  g.box(-0.092, 0.29, 0.101, 0.014, 0.014, 0.005, brass)
  for (let i = 0; i < 4; i++) g.box(-0.093, 0.218 + i * 0.013, 0.101, 0.052 - i * 0.005, 0.004, 0.002, ink)
}
export function property(scene: T.Scene) {
  const mat = new T.MeshStandardMaterial({
    roughness: 0.65,
    metalness: 0.1,
    vertexColors: true,
    side: T.DoubleSide,
  })
  const lost = [pail, receiver, shopping, suitcase].map((draw, i) => {
    const g = new Batch(),
      group = new T.Group()
    draw(g)
    g.emit(group, mat, parcels[i].name)
    group.rotation.y = Math.PI / 2 + 0.1
    scene.add(group)
    return group
  })
  return (m: Metro) => {
    for (const [i, group] of lost.entries()) {
      group.visible = m.visual === i && missing(m.g.pocket, i) && Math.abs(m.travel) < 85
      if (group.visible) group.position.set(leftBehind.x, 0.473, leftBehind.z - m.travel)
    }
  }
}
