import * as T from 'three'
import { arch, passAt } from '../../../carpati/terrain.ts'
import { hash, viaducts } from '../../../carpati/terrain/field.ts'
import { Batch, type Vec } from '../../../city/batch.ts'
import type { Enamel } from './enamel.ts'
import type { Palette } from './paint.ts'
import { beam, beside, linePoint, type Detail } from './road.ts'

const concrete = 0x9e9d8f,
  shale = 0x706f68,
  iron = 0x424947,
  ochre = 0xc28b47

// The road crosses the crest. Twenty-two casting joints run the full
// height of the arch, with the downstream face flaring toward the toe.
function vidraru(root: T.Group, palette: Palette, details: Detail[], letters: Enamel) {
  const dam = new Batch(),
    minor = new Batch(),
    light = new Batch()
  const stride = (arch.end - arch.start) / 22,
    middle = (arch.start + arch.end) / 2
  const wall = (s: number, h: number, bias = 0): Vec =>
    linePoint(s, -8.77 - Math.pow(Math.max(0, -h / 62), 1.6) * 11.8 - bias, h)
  const strip = (a: number, b: number, h0: number, h1: number, bias: number, tint: number) => {
    const n = Math.max(1, Math.ceil((h1 - h0) / 9))
    for (let j = 0; j < n; j++) {
      const l = h0 + ((h1 - h0) * j) / n,
        u = h0 + ((h1 - h0) * (j + 1)) / n
      dam.quad(wall(a, l, bias), wall(b, l, bias), wall(b, u, bias), wall(a, u, bias), tint)
    }
  }
  for (let i = 0; i < 22; i++) {
    const a = arch.start + i * stride,
      b = a + stride
    const c = [0xb8b3a5, 0xa9a89f, 0xb5b3aa, 0xb5b4ab, 0xacaba3][i % 5]
    strip(a, b, -65, -0.88, 0, c)
    strip(a - 0.095, a + 0.095, -63, -0.88, 0.17, 0x646665)
    strip(a + 0.108, a + 0.27, -63, -0.9, 0.13, 0xcac7b8)
    for (let t = 0; t < 3; t++) {
      const s = a + 0.66 + t * 3.9 + hash(i, t) * 0.35
      const w = 2.3 + hash(t + 7, i + 28) * 1.3
      strip(s, s + w, -30 + 21 * hash(t, i * 3), -2.36, 0.21 + t * 0.009, t % 2 ? 0xa9a89d : 0xafada3)
    }
    for (let k = 1; k <= 5; k++) {
      const h = -k * 10 - 3.4
      strip(a, b, h - 0.14, h, 0.2, 0x909188)
    }
    for (let j = 0; j < 4; j++) {
      const u = a + (stride * j) / 4,
        v = u + stride / 4
      const p = passAt(u),
        q = passAt(v)
      dam.quad(beside(p, 8.94, -16), beside(q, 8.94, -16), beside(q, 8.94, -0.32), beside(p, 8.94, -0.32), c)
      for (const side of [-1, 1]) {
        beam(dam, p, q, side * 8.97, -0.68, 0.7, 1.31, concrete)
        beam(dam, p, q, side * 9.18, -0.171, 0.47, 0.29, 0xe1d6c1)
        beam(dam, p, q, side * 9.05, -1.69, 0.485, 0.93, shale)
        beam(dam, p, q, side * 9.16, -2.31, 0.352, 0.31, 0xc9beaa)
      }
      beam(minor, p, q, 9.23, -4.87, 0.36, 0.19, 0x4c554d)
    }
    const k = passAt(a + 0.64)
    const frame = (g: Batch) => g.frame(k.x, k.z, k.yaw)
    for (const box of [dam, minor]) frame(box)
    dam.box(-9.13, k.y - 2.87, 0, 0.9, 5.25, 0.78, 0x8c8a83, true)
    dam.box(-9.05, k.y - 5.62, 0, 1.02, 0.37, 0.98, 0xbab5a8)
    minor.box(-9.23, k.y - 8.06, 0, 0.214, 5.9, 0.23, iron)
    minor.box(-9.54, k.y - 9.16, 0, 0.77, 0.24, 0.25, iron)
    if (i % 2 === 0) {
      // Thin, cranked poles keep the roadway open at every height.
      const y = k.y
      dam.box(8.67, y + 3.46, 0, 0.162, 7.05, 0.162, 0x505b5a)
      minor.box(8.67, y + 0.97, 0, 0.31, 1.85, 0.29, 0x676863)
      minor.box(8.67, y + 1.32, -0.17, 0.23, 0.47, 0.08, 0xb5b9ab)
      dam.strut([8.67, y + 6.84, 0], [6.62, y + 7.61, 0], 0.065, iron)
      dam.box(6.32, y + 7.64, 0, 1.09, 0.175, 0.42, 0x6a7777, true)
      light.frame(k.x, k.z, k.yaw)
      light.box(6.31, y + 7.505, 0, 0.92, 0.123, 0.325, 0xffd790, true)
    }
    dam.frame()
    minor.frame()
  }
  // Service equipment on the lake side, inaccessible from the deck.
  for (const side of [-1, 1]) {
    const k = passAt(middle + side * 84.2)
    dam.frame(k.x, k.z, k.yaw)
    minor.frame(k.x, k.z, k.yaw)
    for (let j = 0; j < 3; j++) {
      const z = -9 + j * 9
      dam.box(12.74, 53.35, z, 6.52, 18.3, 1.46, concrete, true)
      dam.box(12.37, 60.57, z, 6.69, 0.27, 1.63, 0xd7cfba)
      dam.box(12.46, 62.56, z, 6.8, 0.38, 1.61, 0x8d8982)
      minor.box(9.46, 60.97, z, 0.36, 0.27, 0.54, iron)
      for (const x of [10.08, 14.4]) {
        dam.box(x, 64.16, z, 0.32, 3.54, 0.41, 0x326178)
        minor.strut([x, 63.02, z - 0.14], [x, 65.56, z - 2.08], 0.08, 0x437a8d)
        minor.strut([x, 63.02, z + 0.14], [x, 65.56, z + 2.08], 0.08, 0x437a8d)
      }
    }
    for (const z of [-4.5, 4.5]) {
      dam.box(12.66, 55.58, z, 1.87, 9.01, 7.65, 0x4a747e)
      for (let q = 0; q < 7; q++) minor.box(13.71, 56.02 + q * 0.585, z, 0.3, 0.28, 7.63, 0x365364)
      dam.box(12.32, 66.43, z, 4.74, 0.34, 1.47, ochre, true)
      minor.box(12.53, 64, z, 0.19, 5.76, 0.18, 0x665b43)
      minor.box(12.53, 66.93, z, 2.4, 0.69, 0.79, 0xb05d32, true)
    }
    for (const x of [10.08, 14.4]) {
      dam.box(x, 65.93, 0, 0.4, 0.6, 21.7, 0x467e90, true)
      minor.box(x, 66.27, 0, 0.48, 0.12, 21.75, 0x85a4a8)
      for (let j = -10; j <= 10; j++) minor.box(x, 67.02, j, 0.055, 1.36, 0.062, 0xac663a)
      for (const h of [66.86, 67.68]) minor.box(x, h, 0, 0.061, 0.064, 20.11, ochre)
    }
    dam.frame()
    minor.frame()
  }
  // A stained inspection gallery below the coping and a raised nameplate.
  for (let j = -12; j <= 12; j++) {
    const a = middle + 4.3 * j,
      k = passAt(a)
    dam.frame(k.x, k.z, k.yaw)
    dam.box(-10.38, 45.21, 0, 1.38, 2.39, 4.35, 0x858681, true)
    dam.box(-11.09, 45.34, 0, 0.1, 1.12, 3.71, 0x373f3d)
    dam.box(-10.72, 46.54, 0, 2.32, 0.42, 4.39, 0xbdbaa9, true)
    dam.box(-11.16, 45.3, 0, 0.09, 1.3, 0.19, 0xb1b1a3)
  }
  const p = passAt(middle)
  dam.frame(p.x, p.z)
  dam.box(0, 51.58, 11.43, 29.9, 5.53, 1.64, 0x817c70, true)
  dam.box(0, 54.39, 11.51, 30.52, 0.38, 2.45, 0xcac7ba)
  letters.add(p.x, 51.65, p.z + 12.26, 0, 29.4, 5.2, 'V I D R A R U   1966', '#eae5ce', '#666a64')
  dam.emit(root, palette.stone, 'Vidraru / bolta de beton')
  const fittings = minor.emit(root, palette.stone, 'Vidraru / macarale')
  details.push({ mesh: fittings, distance: 340 })
  const lamps = light.emit(root, new T.MeshBasicMaterial({ vertexColors: true }), 'Vidraru / sodiu')
  lamps.castShadow = false
  details.push({ mesh: lamps, distance: 665 })
}

function flyovers(root: T.Group, paint: Palette) {
  for (const { start, end, drop } of viaducts) {
    const deck = new Batch()
    const spans = Math.round((end - start) / 29),
      interval = (end - start) / spans
    for (let j = 0; j < spans; j++) {
      const s = start + interval * j,
        k = passAt(s),
        y = k.y
      if (j) {
        deck.frame(k.x, k.z, k.yaw)
        const h = 7.1 + drop * Math.sin((Math.PI * j) / spans)
        for (const side of [-1, 1]) {
          deck.box(side * 4.04, y - 0.5 * h - 3, 0, 2.18, h, 2.71, concrete)
          deck.box(side * 4.04, y - h + 1, 0, 3.29, 5.28, 4.24, shale)
          for (const z of [-1.4, 1.4]) deck.box(side * 4.04, y - 0.5 * h - 3, z, 0.72, h, 0.16, 0x888780)
          deck.strut([side * 4.04, y - 7.5, 0], [side * 7.52, y - 2.28, 0], 0.83, 0x89857a)
        }
        deck.box(0, y - 3.67, 0, 16.54, 1.46, 3.75, shale, true)
        deck.box(0, y - 2.84, 0, 17.1, 0.42, 3.87, concrete, true)
        deck.frame()
      }
      for (let i = 0; i < 6; i++) {
        const a = passAt(s + (i * interval) / 6),
          b = passAt(s + ((i + 1) * interval) / 6)
        deck.quad(beside(a, -9, -0.85), beside(a, 9, -0.85), beside(b, 9, -0.85), beside(b, -9, -0.85), 0x6d6c66)
        for (const side of [-1, 1]) {
          beam(deck, a, b, side * 8.81, -0.442, 0.61, 0.787, 0xb4afa0)
          beam(deck, a, b, side * 6.41, -1.53, 1.08, 2.11, concrete)
          beam(deck, a, b, side * 6.41, -2.61, 1.74, 0.35, shale)
        }
      }
    }
    deck.emit(root, paint.stone, 'DN 7C / viaduct ' + Math.round(start))
  }
}
export function bridges(root: T.Group, paint: Palette, details: Detail[], letters: Enamel) {
  vidraru(root, paint, details, letters)
  flyovers(root, paint)
}
