import * as T from 'three'
import { elevation, passAt, tunnel } from '../../../carpati/terrain.ts'
import { noise } from '../../../carpati/terrain/field.ts'
import { smooth } from '../../../carpati/terrain/shore.ts'
import { Batch, type Vec } from '../../../city/batch.ts'
import type { Enamel } from './enamel.ts'
import type { Palette } from './paint.ts'
import { linePoint, type Detail } from './road.ts'

const radius = 8.26,
  spring = 3.79,
  rise = 5.1,
  steps = 22
const vault = (i: number, expand: number, y: number, d: number): Vec => {
  const f = Math.PI * (i / steps)
  return [(radius + expand) * Math.cos(f), y + spring + (rise + expand) * Math.sin(f), d]
}

// Separate roof, never part of wheel or foot elevation. Feather the sides
// through the cut so a camera at the upper station sees one continuous ridge.
function capra(root: T.Group, palette: Palette) {
  const values: number[] = [],
    triangles: number[] = []
  const count = 26
  for (let j = 0; j <= 54; j++) {
    const k = j / 54,
      p = passAt(tunnel.start + (tunnel.end - tunnel.start) * k)
    const profile = Math.sin(Math.PI * k) ** 0.89
    for (let i = 0; i <= count; i++) {
      const x = (i / count - 0.5) * 68
      const w = noise(x * 0.057, p.z * 0.036),
        seam = noise(x * 0.19, p.z * 0.11)
      const h = (14.07 + profile * (102 + w * 17 + seam * 6)) * (1 - smooth(14, 32, Math.abs(x)))
      values.push(p.x + x, p.y + h, p.z)
      const n = i + (count + 1) * j
      if (i && j) triangles.push(n - count - 2, n - count - 1, n, n, n - 1, n - count - 2)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(values, 3))
  geo.setIndex(triangles)
  geo.computeVertexNormals()
  const skin = new T.Mesh(geo, palette.land)
  skin.name = 'Șaua Caprei / acoperiș de granit'
  skin.receiveShadow = true
  root.add(skin)
}
function entrance(g: Batch, fine: Batch, letters: Enamel, exit: boolean) {
  const p = passAt(exit ? tunnel.end : tunnel.start),
    height = p.y,
    yaw = exit ? Math.PI : 0
  const z = p.z + (exit ? -1 : 1) * 1.02
  g.frame(p.x, z, yaw)
  fine.frame(p.x, z, yaw)
  for (let i = 0; i < steps; i++) {
    const a = vault(i, 0, height, 0.04),
      b = vault(i + 1, 0, height, 0.04)
    const c = vault(i, 1.18, height, 0.46),
      d = vault(i + 1, 1.18, height, 0.46)
    g.quad(a, c, d, b, [0xcac0ad, 0xb5ab9a, 0xc0b7a9][i % 3])
    g.quad(a, b, [b[0], b[1], -1.11], [a[0], a[1], -1.11], 0x605e58)
    g.quad([c[0], c[1], 0], [d[0], d[1], 0], [d[0], height + 11.47, 0], [c[0], height + 11.47, 0], 0xaba496)
    g.quad(c, [c[0], c[1], -0.04], [d[0], d[1], -0.04], d, 0x848071)
    fine.strut(a, c, 0.021, 0x535553)
  }
  g.box(0, height + 12.826, -0.61, 30.23, 2.822, 1.27, 0xb5b0a2, true)
  g.box(0, height + 14.28, -0.43, 30.84, 0.32, 1.6, 0xc8beac, true)
  g.box(0, height + 11.42, -0.45, 29.89, 0.3, 1.46, 0x877e71, true)
  g.box(0, height + 12.85, 0.092, 15.36, 1.885, 0.27, 0x5c635f, true)
  letters.add(
    p.x,
    height + 12.85,
    z + (exit ? -0.248 : 0.248),
    yaw,
    15.14,
    1.733,
    'TUNELUL CAPRA    1974',
    '#f8f2d9',
    '#384747'
  )
  for (const d of [-1, 1]) {
    g.box(d * (radius + 0.59), height + 1.79, -0.33, 1.18, 4, 1.49, 0xaba397, true)
    g.box(d * 12.23, height + 5.51, -0.882, 5.6, 11.86, 1.79, 0xa69f93, true)
    g.box(d * 14.36, height + 6.84, -0.35, 1.55, 14.4, 1.57, 0x908e88, true)
    for (let j = 0; j < 7; j++) {
      g.box(
        d * 8.859,
        height + 0.22 + j * 0.495,
        0.44,
        1.19,
        0.47,
        0.12,
        (j + (d < 0 ? 1 : 0)) % 2 === 0 ? 0x36393a : 0xdfdbca
      )
    }
    for (let i = 0; i < 4; i++) {
      const x = d * (15.44 + i * 1.52),
        y = 13.73 - i * 1.66
      g.box(x, height + 0.5 * y - 1, -1.34, 1.69, y + 2.01, 2.63, 0x948e80, true)
      g.box(x, height + y, -1.41, 1.87, 0.35, 3.21, 0xc4bbae, true)
    }
    for (let j = 0; j < 15; j++) {
      fine.box(d * 11.54, height + 0.644 + j * 0.708, 0.044, 4.19, 0.047, 0.046, 0x7d786b)
    }
    g.box(d * 11.49, height + 5.54, 0.41, 1.94, 0.37, 1.16, 0x686966, true)
    for (let k = 0; k < 5; k++) fine.box(d * 11.53, height + 5.055 + k * 0.087, 0.368, 1.64, 0.054, 0.21, 0xe5cc8c)
    g.box(d * 10.67, height + 10.06, 0.08, 0.56, 1.36, 0.196, 0x444441)
    for (const h of [9.68, 10.05, 10.42])
      fine.box(d * 10.68, height + h, 0.227, 0.28, 0.261, 0.137, h < 9.9 ? 0x88ce8a : 0x303634)
  }
}
// A lined drainage channel and battered revetment where the two portal
// cuts break through the natural stone. The first 9.4 m remain untouched.
function cutting(g: Batch) {
  g.frame()
  function toe(s: number, side: number, row: number): Vec {
    const r = side * (9.43 + row * 0.91),
      q = passAt(s, r),
      h = elevation(q.x, q.z)
    return [q.x, h + 0.133 + row * 0.046, q.z]
  }
  for (const driver of [-1, 1])
    for (const side of [-1, 1]) {
      const portal = driver < 0 ? tunnel.start : tunnel.end
      for (let i = 0; i < 22; i++) {
        const lo = portal + driver * (i * 2.7 + 1),
          hi = lo + driver * 2.7
        for (let j = 0; j < 4; j++) {
          const c = (i + j) % 3 === 0 ? 0x86867a : (i + j) % 3 === 1 ? 0x929285 : 0x8c8d80
          g.quad(toe(lo, side, j), toe(hi, side, j), toe(hi, side, j + 1), toe(lo, side, j + 1), c)
        }
        g.strut(toe(lo, side, 4), toe(hi, side, 4), 0.088, 0xb8b3a5)
        const u = linePoint(lo, side * 9.34, 0.056),
          v = linePoint(hi, side * 9.34, 0.056)
        g.strut(u, v, 0.104, 0xa69e90)
        if (i % 3 === 0) {
          const p = passAt(lo, side * 9.61)
          g.frame(p.x, p.z, p.yaw)
          for (let q = 0; q < 7; q++) g.box(0, p.y + 0.141, q * 0.098, 0.425, 0.048, 0.045, 0x444749)
          g.frame()
        }
      }
    }
}

export function capraTunnel(root: T.Group, palette: Palette, details: Detail[], letters: Enamel) {
  capra(root, palette)
  const body = new Batch(),
    detailsBatch = new Batch(),
    bulbs = new Batch()
  const first = passAt(tunnel.start)
  const n = 28,
    increment = (tunnel.end - tunnel.start) / n
  for (let j = 0; j < n; j++) {
    const a = passAt(tunnel.start + j * increment),
      b = passAt(tunnel.start + (j + 1) * increment)
    const x = first.x,
      z = a.z
    body.frame(x, z)
    detailsBatch.frame(x, z)
    bulbs.frame(x, z)
    const v = b.z - z
    const near = Math.min(j, n - 1 - j)
    const intensity = near < 2 ? 0.53 : near < 4 ? 0.27 : 0.097
    for (let i = 0; i < steps; i++) {
      const a0 = vault(i, 0, a.y, 0),
        a1 = vault(i + 1, 0, a.y, 0)
      const b0 = vault(i, 0, b.y, v),
        b1 = vault(i + 1, 0, b.y, v)
      const shade = 0.97 - 0.22 * Math.sin((Math.PI * i) / steps)
      body.quad(a0, b0, b1, a1, j % 2 ? 0xa9a28d : 0xaba48e, undefined, intensity * shade)
      if (j % 2 === 0) {
        const c = vault(i, -0.147, a.y, -0.33),
          d = vault(i + 1, -0.147, a.y, -0.33)
        detailsBatch.quad(a0, a1, d, c, 0x595747, undefined, Math.max(intensity, 0.29))
        detailsBatch.quad(
          c,
          d,
          vault(i + 1, 0, a.y, -0.55),
          vault(i, 0, a.y, -0.55),
          0x6c655b,
          undefined,
          intensity
        )
      }
    }
    for (const dir of [-1, 1]) {
      const x = radius * dir
      function strip(h: number, t: number, d: number, tint: number, shade: number) {
        body.quad(
          [x - d * dir, a.y + h, 0],
          [x - d * dir, b.y + h, v],
          [x - d * dir, b.y + t, v],
          [x - d * dir, a.y + t, 0],
          tint,
          undefined,
          shade
        )
      }
      strip(-0.5, spring, 0, 0x8e8879, intensity)
      strip(0.31, 1.87, 0.013, 0xbcb9a3, 0.285 + intensity)
      strip(1.74, 1.91, 0.039, 0xb99353, 0.58 + intensity)
      strip(0.28, 0.59, 0.041, 0x846845, 0.41)
      for (const h of [2.41, 2.68, 2.78, 3.42])
        detailsBatch.strut([x - 0.09 * dir, a.y + h, 0], [x - 0.09 * dir, b.y + h, v], 0.056, 0x262727)
      detailsBatch.box(x - 0.13 * dir, a.y + 2.88, -1.6, 0.24, 1.43, 0.078, 0x504b3f)
      detailsBatch.box(x - 0.117 * dir, a.y + 0.97, -1.873, 0.23, 0.46, 0.115, 0x8a8778)
      bulbs.box(x - 0.24 * dir, a.y + 0.987, -1.882, 0.03, 0.214, 0.108, dir < 0 ? 0xeedaae : 0xff5339)
      if ((j + (dir < 0 ? 1 : 0)) % 2 === 0) {
        const y = a.y + 5.593
        detailsBatch.box(dir * 7.31, y + 0.223, 0, 0.73, 0.302, 2.04, 0x535046, true)
        bulbs.box(dir * 7.25, y, 0, 0.559, 0.183, 1.95, 0xffcf82, true)
      }
    }
  }
  for (const exit of [false, true]) entrance(body, detailsBatch, letters, exit)
  cutting(detailsBatch)
  body.emit(root, palette.stone, 'Tunelul Bîlea / bolta')
  const small = detailsBatch.emit(root, palette.stone, 'Tunelul Bîlea / rosturi')
  details.push({ mesh: small, distance: 163 })
  const q = bulbs.emit(root, new T.MeshBasicMaterial({ vertexColors: true }), 'Tunelul Bîlea / lămpi')
  q.castShadow = false
  details.push({ mesh: q, distance: 263 })
}
