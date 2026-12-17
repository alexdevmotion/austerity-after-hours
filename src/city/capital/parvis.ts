import type { Material } from 'three'
import { local, type Pose } from '../../world.ts'
import { Batch, surface, type Vec } from '../batch.ts'
import type { District } from '../beltway.ts'
import { turned } from '../estuary.ts'
import type { glints } from '../glints.ts'
import { face, site, ivory, bone, bronzeTrim, lettering } from './masonry.ts'
import { detail, season, tickets } from './skin.ts'
import { outsideStops } from './arbor.ts'
import type { Clearance } from './placement.ts'

const tau = Math.PI * 2
const iron = 0x323837,
  stone = 0xa79983,
  slate = 0x5d625f,
  brass = 0xb28556
const pearl = 0xffd595
type Lights = ReturnType<typeof glints>

// Narrow bands of dressed stone sit just above the wet pavement. The
// gaps leave most of the reflecting surface and all foot routes intact.
function paving(g: Batch, p: Pose, length: number, r: number) {
  face(g, p)
  g.surface = surface.render
  const strip = (x: number, z: number, w: number, h: number, tint: number) => {
    g.quad([x - w, 0.008, z - h], [x + w, 0.008, z - h], [x + w, 0.008, z + h], [x - w, 0.008, z + h], tint)
  }
  for (const s of [-1, 1]) {
    strip(s * 9.24, 0, 0.071, length, slate)
    strip(s * 9.59, 0, 0.108, length, stone)
    strip(s * 10.01, 0, 0.067, length, slate)
    for (const z of [-1, 1]) {
      strip(s * 4.616, z * length, 4.52, 0.11, slate)
      strip(s * 4.62, z * (length - 0.32), 4.47, 0.091, stone)
    }
  }
  const pt = (i: number, d: number): Vec => [Math.cos((tau * i) / 32) * d, 0.009, Math.sin((tau * i) / 32) * d]
  for (let i = 0; i < 32; i++) {
    for (const [w, t] of [
      [r, stone],
      [r * 0.89, slate],
      [r * 0.365, stone],
    ]) {
      g.quad(pt(i, w), pt(i + 1, w), pt(i + 1, w - 0.13), pt(i, w - 0.13), t)
    }
    const a = pt(i, 0.57 * r),
      b = pt(i + 1, 0.57 * r)
    const peak = pt(i + 0.5, (i % 2 ? 0.39 : 0.806) * r)
    g.quad(a, b, peak, peak, i % 2 ? stone : slate)
  }
}

function globe(g: Batch, p: Pose, light: Lights) {
  face(g, p)
  const id = g.beginProp('pole')
  g.solid(0, 0, 0.41, 0.42, 4.95, 'metal')
  g.pool(0.1, 0, 2.52, 2.42)
  g.surface = surface.canvas
  turned(
    g,
    0,
    0,
    [
      [0.012, 0.29],
      [0.19, 0.281],
      [0.22, 0.216],
      [0.81, 0.16],
      [0.88, 0.153, brass],
      [3.77, 0.091],
      [3.84, 0.163, brass],
      [4.12, 0.127],
      [4.6, 0.088],
    ],
    iron,
    8
  )
  for (const s of [-1, 0, 1]) {
    const x = s * 0.581,
      h = s === 0 ? 4.71 : 4.22
    g.surface = surface.canvas
    if (s !== 0) {
      g.strut([0, 3.55, 0], [x, 3.83, 0], 0.061, iron)
      g.strut([x, 3.81, 0], [x, 4.07, 0], 0.061, iron)
    }
    turned(
      g,
      x,
      0,
      [
        [h - 0.34, 0.088],
        [h - 0.211, 0.173],
        [h - 0.182, 0.161, brass],
      ],
      iron,
      8
    )
    g.surface = surface.light
    turned(
      g,
      x,
      0,
      [
        [h - 0.209, 0.116],
        [h - 0.126, 0.214],
        [h, 0.246],
        [h + 0.151, 0.192],
        [h + 0.221, 0.073],
        [h + 0.232, 0],
      ],
      pearl,
      8
    )
  }
  light.add(g.point(0, 4.56, 0.03), pearl, id)
  g.pool(0, 0.1, 7.92, 7.64, 0xa16533)
  g.endProp()
}

// The theatre bills are printed on both sides. A threshold and a back
// wall keep the ticket booth physically separate from the open square.
function boxOffice(g: Batch, p: Pose, theatre: boolean) {
  const ink = theatre ? 0x395b62 : 0x794635
  face(g, p)
  g.solid(0, 0, 4.41, 2.41, 3.23, 'metal')
  g.pool(0.1, 0.43, 8.48, 5.61)
  g.surface = surface.render
  g.box(0, 0.122, 0, 4.74, 0.243, 2.61, stone)
  g.box(0, 1.56, 0, 4.37, 2.96, 2.36, ink)
  g.surface = surface.canvas
  g.box(0, 3.022, 0.31, 5.51, 0.243, 3.85, iron, true)
  g.box(0, 3.174, 0.31, 5.61, 0.14, 3.93, bone)
  g.box(0, 2.76, 1.76, 4.24, 0.66, 0.29, ink, true)
  lettering(g, 'BILETE', 0, 2.74, 1.93, 0.36, 0xffdb94, true)
  for (const s of [-1, 1]) {
    g.surface = surface.canvas
    const x = 1.98 * s
    g.box(x, 1.54, 1.21, 0.19, 2.71, 0.19, brass)
    g.strut([x, 2.11, 1.26], [x, 2.96, 2.02], 0.068, iron)
    g.panel(s * 1.382, 1.56, 1.21, 0.79, 1.51, s > 0 ? tickets : detail(theatre ? 39 : 41))
    g.box(s * 1.347, 2.41, 1.39, 1.14, 0.11, 0.44, bronzeTrim, true)
    face(g, p, 0, 0, s * Math.PI * 0.5)
    g.panel(0, 1.59, 2.195, 1.94, 2.16, season(s > 0 ? 1 : 2))
    face(g, p)
    g.surface = surface.light
    g.box(s * 1.308, 2.356, 1.51, 0.81, 0.062, 0.14, pearl, true)
    g.pool(s * 1.43, 1.64, 3.721, 3.24, 0x95623c)
  }
  g.surface = surface.canvas
  g.box(0, 1.61, 1.22, 1.71, 1.08, 0.12, 0x273234)
  for (const s of [-1, 1]) {
    g.box(0.491 * s, 1.634, 1.29, 0.681, 0.977, 0.14, 0x968166)
    g.box(0.626 * s, 1.716, 1.39, 0.31, 0.566, 0.023, ivory)
    for (let i = 0; i < 6; i++) g.box(0.626 * s, 1.513 + i * 0.071, 1.409, 0.23, 0.015, 0.022, iron)
  }
  g.box(0, 1.086, 1.45, 2.04, 0.115, 0.59, brass, true)
  g.box(0, 1.219, 1.423, 0.474, 0.144, 0.075, iron)
  g.box(0, 1.167, 1.517, 0.297, 0.045, 0.249, ivory)
  for (let i = -1; i <= 1; i++) g.box(i * 0.066, 1.78, 1.33, 0.012, 0.689, 0.018, brass)
  face(g, p, 0, 0, Math.PI)
  for (let i = -1; i <= 1; i++) {
    const x = i * 1.286
    g.box(x, 1.54, 1.217, 1.214, 1.92, 0.17, bone)
    g.panel(x, 1.539, 1.319, 1.144, 1.818, season(i + 1))
  }
}

export function forecourts(d: District, material: Material, room: Clearance, light: Lights) {
  const entries = [
    [0, 0, 1049, 37, 5.27],
    [1, 0, 1036, 32, 5.52],
    [1, 292, 1023, 18, 4.64],
    [1, -296, 1019, 14, 4.29],
    [2, 0, 1024, 17, 5.16],
    [3, 82, 1027, 21, 6.21],
    [3, -104, 1021, 16, 5.11],
  ]
  for (const [side, u, depth, length, r] of entries) {
    d.patch(
      'Platou / ' + side + ' / ' + u,
      (g) => {
        const p = site(side, u, depth)
        paving(g, p, length, r)
        for (const s of [-1, 1]) {
          const offset = side === 2 ? 39.22 : u === 0 ? 30.18 : 28.34
          for (const z of [-length * 0.82, 0, length * 0.77]) {
            const q = { ...local(p, s * offset, z), yaw: p.yaw }
            if (room(q, 2.06) && outsideStops(q, 1.21)) globe(g, q, light)
          }
          if (((side === 1 && u === 292) || (side === 3 && u === 82)) && s > 0) {
            const k = site(side, u - 37.45, depth + length * 0.98, 1.14)
            if (room(k, 3.42) && outsideStops(k, 3.01)) boxOffice(g, k, side === 3)
          }
        }
      },
      material
    )
  }
}
