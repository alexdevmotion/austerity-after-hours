import { Batch, surface, type Vec } from '../batch.ts'
import { random } from '../atlas.ts'
import { turned, crane } from '../estuary.ts'
import {
  type Architecture,
  site,
  face,
  ivory,
  bone,
  bronzeTrim,
  red,
  white,
  slate,
  vault,
  plinth,
  portal,
  stairs,
  dressed,
  casement,
  lettering,
  drape,
} from './masonry.ts'
import { ashlar, rose, relief, ironwork, hotelGlass } from './skin.ts'

const copper = 0x8c6441,
  zinc = 0x5b797c,
  stone = 0xc6b498,
  clinker = 0xb97954,
  bronzeDark = 0x543a2d
const tau = Math.PI * 2

function athenaeum(g: Batch, near: boolean) {
  const p = site(1, -296, 1098)
  face(g, p)
  g.surface = surface.canvas
  plinth(g, 40.5, 17.4, 39.6, ivory, near)
  // Twenty openings in the drum, four satellite domes and the lead roof.
  turned(
    g,
    0,
    0,
    [
      [16.52, 17.04],
      [17.71, 17.04],
      [18.33, 15.46],
      [19.4, 15.41],
      [19.73, 15],
      [24.19, 15],
      [24.5, 15.62],
      [25.13, 15.3],
    ],
    stone,
    40
  )
  const dome: [number, number, number?][] = []
  for (let i = 0; i < 11; i++) {
    const a = (1.44 * i) / 10
    dome.push([25.16 + 14.87 * Math.sin(a), 15.14 * Math.cos(a), i % 3 ? zinc : 0x516363])
  }
  dome.push([40.05, 1.97], [40.46, 2.38], [40.59, 1.37], [41.18, 0.44], [41.79, 0.16])
  turned(g, 0, 0, dome, copper, 40)
  for (let i = 0; i < 20; i++) {
    face(g, p, 0, 0, (i * tau) / 20)
    g.box(-2.2, 21.94, 14.89, 0.5, 4.69, 0.55, ivory)
    g.panel(0, 21.66, 15.11, 1.99, 3.98, hotelGlass)
    vault(g, 0, 22.69, 15.59, 1.05, 24.32, 0.41, ivory, near)
    if (near) {
      for (let j = 0; j < 10; j++)
        g.strut(
          [0, dome[j][0], dome[j][1] + 0.067],
          [0, dome[j + 1][0], dome[j + 1][1] + 0.074],
          0.082,
          bronzeTrim
        )
      g.panel(0, 18.91, 15.51, 2.31, 0.84, relief)
    }
  }
  face(g, p)
  for (const s of [-1, 1])
    for (const t of [-1, 1]) {
      const x = s * 15.51,
        z = t * 14.23
      turned(
        g,
        x,
        z,
        [
          [17.22, 3.92],
          [18.98, 3.91],
          [19.26, 4.26],
          [19.53, 4.24],
          [21.5, 3.74, zinc],
          [23.25, 2.11, zinc],
          [23.91, 0.54, zinc],
          [24.31, 0.29],
        ],
        ivory,
        12
      )
    }
  for (const a of [-1, 1, 2]) {
    face(g, p, 0, 0, (a * Math.PI) / 2)
    const z = a === 2 ? 19.81 : 20.27
    dressed(g, 39.6, 16.76, z + 0.05, ivory)
    for (let i = -4; i <= 4; i++) {
      const x = i * 4.27
      casement(g, x, 4.22, z + 0.13, 2.26, 4.78, i + 3)
      casement(g, x, 11.44, z + 0.13, 2.48, 5.78, i + 7)
      vault(g, x, 13.1, z + 0.61, 1.26, 14.96, 0.43, ivory, near)
      if (near) g.panel(x, 7.88, z + 0.18, 2.47, 1.09, relief)
    }
    g.box(0, 15.85, z + 0.29, 40, 0.72, 0.68, stone, true)
  }
  face(g, p)
  // Porch: six tall Ionic columns carrying a shallow triangular pediment.
  stairs(g, 32.88, 19.81, 10, 8.17)
  dressed(g, 40.44, 15.82, 19.84, 0xe9d2b1)
  for (let i = -2; i <= 2; i++) {
    const x = i * 5.77
    portal(g, x, 4.21, 19.92, 2.97, 5.57)
    g.box(x, 7.29, 20.07, 3.88, 0.41, 0.62, ivory, true)
    g.panel(x, 10.43, 19.96, 3.82, 3.82, rose)
  }
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * 5.77,
      z = 26.49
    g.solid(x, z, 1.44, 1.51, 14.66)
    g.box(x, 1.87, z, 1.99, 1.01, 1.99, stone)
    turned(
      g,
      x,
      z,
      [
        [2.32, 1.02],
        [2.51, 0.97],
        [2.7, 0.76],
        [13.93, 0.648],
        [14.12, 0.87],
        [14.44, 0.88],
      ],
      ivory,
      near ? 10 : 6
    )
    g.box(x, 14.74, z, 2.09, 0.62, 1.71, ivory)
    if (near) for (const s of [-1, 1]) g.panel(x + s * 0.68, 14.56, z + 0.96, 0.86, 0.86, rose)
  }
  g.box(0, 16.13, 23.69, 33.11, 2.45, 8.17, ivory, true)
  g.box(0, 15.38, 23.79, 33.48, 0.33, 8.58, copper, true)
  g.box(0, 17.43, 24.07, 34.02, 0.52, 8.81, ivory, true)
  lettering(g, 'ATENEUL ROMÂN', 0, 16.37, 27.87, 1.09, bronzeDark)
  for (const z of [20.4, 28.28]) {
    const tip: Vec = [0, 21.84, z]
    g.quad([-16.94, 17.51, z], [16.94, 17.51, z], tip, tip, stone)
  }
  for (const s of [-1, 1]) {
    g.quad([s * 17.31, 17.54, 28.6], [0, 21.97, 28.6], [0, 21.97, 20.13], [s * 17.31, 17.54, 20.13], zinc)
    g.strut([s * 17.31, 17.54, 28.64], [0, 21.97, 28.64], 0.24, ivory)
    if (near) for (let j = 1; j <= 6; j++) g.panel(s * j * 2.15, 18.5, 28.31, 1.83, 1.58 - 0.18 * j, relief)
  }
  g.panel(0, 19.56, 28.41, 2.93, 2.93, rose)
}

function pavilion(g: Batch, near: boolean) {
  const p = site(0, -300, 1098)
  face(g, p)
  g.pool(0, 0, 166, 166)
  g.surface = surface.canvas
  g.solid(0, 0, 76, 76, 22)
  turned(
    g,
    0,
    0,
    [
      [0.01, 55.8],
      [3.25, 55.8],
      [3.26, 57.18],
      [4.43, 57.28],
      [5.41, 56.72],
    ],
    stone,
    48
  )
  turned(
    g,
    0,
    0,
    [
      [16.21, 61.99],
      [16.71, 62.5],
      [17.39, 62.5],
      [17.59, 61.92],
      [18.44, 52.46],
      [18.47, 46.6],
    ],
    ivory,
    72
  )
  const n = 96
  // Each pair of 11 m glass leaves forms a shallow V. The upper ring
  // projects further out than the lower one, creating the outward rake.
  for (let j = 0; j < n; j++) {
    const a = (tau * j) / n,
      b = (tau * (j + 1)) / n
    const base = j % 2 ? 54.93 : 56.15,
      top = j % 2 ? 60.55 : 61.77
    const q = (r: number, h: number, t: number): Vec => [Math.sin(t) * r, h, Math.cos(t) * r]
    const sign = j % 2 ? 1 : -1
    g.quad(
      q(base, 5.34, a),
      q(base + sign * 1.22, 5.34, b),
      q(top + sign * 1.22, 16.37, b),
      q(top, 16.37, a),
      j % 2 ? 0xa9d2df : 0x6da2b7,
      hotelGlass
    )
    g.strut(q(base, 5.3, a), q(top, 16.46, a), 0.127, bronzeTrim)
    if (near) g.strut(q(base + 0.1, 5.28, a), q(top + 0.12, 16.41, a), 0.043, ivory)
  }
  const profile: [number, number, number?][] = []
  for (let i = 0; i <= 12; i++) {
    const t = i / 12
    profile.push([18.48 + 22.5 * (1 - (1 - t) ** 2), 46.5 * (1 - t) + 0.02, i % 2 ? 0x78999f : 0x759199])
  }
  turned(g, 0, 0, profile, slate, 64)
  for (let j = 0; j < 48; j++) {
    face(g, p, 0, 0, (j * tau) / 48)
    if (j % 2 === 0) {
      g.solid(0, 49.92, 14.75, 12.08, 16.43)
      g.solid(0, 37.42, 13.61, 18.47, 14)
    }
    if (near)
      for (let k = 0; k < 12; k++)
        g.strut(
          [0, profile[k][0] + 0.053, profile[k][1]],
          [0, profile[k + 1][0] + 0.059, profile[k + 1][1]],
          0.07,
          bone
        )
    g.box(0, 5.7, 55.91, 0.21, 2.71, 1.23, bone)
    if (Math.min(j, 48 - j) < 3) portal(g, 0, 1.91, 55.96, 5.45, 3.81, true)
    else g.panel(0, 1.78, 55.94, 5.56, 3.39, j % 3 ? ironwork : ashlar)
    if (j % 4 === 0) {
      g.surface = surface.light
      g.box(0, 16.17, 61.25, 4.93, 0.16, 0.41, 0xace1db, true)
      g.surface = surface.canvas
    }
  }
  face(g, p)
  g.box(0, 41.08, 0, 1.47, 1.64, 1.47, ivory)
  g.box(0, 42.01, 0, 0.22, 1.21, 0.23, bronzeTrim)
  g.box(0, 4.18, 57.37, 40.39, 0.51, 7.59, white, true)
  g.overhang(0, 4.18, 57.37, 40.39, 0.51, 7.59)
  g.box(0, 5.58, 61.09, 14.97, 2.31, 0.34, red, true)
  lettering(g, 'E R E N', 0, 5.63, 61.36, 1.76, 0xffdc92, true)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const x = s * (23.11 + 5.28 * i)
      g.box(x, 6.11, 62.35, 0.105, 12.22, 0.11, slate)
      g.solid(x, 62.35, 0.19, 0.19, 12.22, 'metal')
      drape(g, x + 0.81, 12.04, 62.45, 1.69, 5.19, i % 2 === 0)
    }
  }
}

function siteWorks(g: Batch, near: boolean) {
  const p = site(2, 302, 1082)
  face(g, p)
  // A walk-through skeleton: incomplete bowl, open ground-level bays,
  // exposed tie beams and the formwork left on the inner ring.
  const n = 28
  const concrete = 0xafa79a
  const pt = (j: number, y: number, r: number): Vec => [
    Math.sin((j * tau) / n) * r,
    y,
    Math.cos((j * tau) / n) * r,
  ]
  for (let i = 0; i < n; i++) {
    const angle = ((i + 0.5) * tau) / n
    face(g, p, 0, 0, angle)
    const outer = 48.2
    g.box(0, 7.23, outer, 1.31, 14.46, 1.31, concrete)
    g.solid(0, outer, 1.31, 1.31, 14.5)
    g.box(0, 5.21, outer, 11.07, 0.91, 1.73, stone, true)
    g.overhang(0, 5.21, outer, 11.07, 0.91, 1.73)
    if (i > 2 && i < 24) {
      g.box(0, 11.19, outer, 11.07, 0.93, 1.75, stone, true)
      if (i % 3 !== 0) g.box(0, 8.31, outer, 10.84, 5.4, 0.51, clinker, true)
    }
    g.box(0, 12.73, 30.23, 0.82, 25.46, 0.82, bone)
    g.solid(0, 30.23, 0.82, 0.82, 25.46)
    g.box(0, 24.19, 30.23, 6.93, 1.07, 1.02, concrete, true)
    g.box(0, 10.99, 39.11, 0.82, 0.82, 18.84, concrete, true)
    if (near) {
      for (const s of [-1, 1]) g.strut([s * 0.27, 14.24, outer], [s * 0.23, 16.17, outer], 0.041, copper)
      g.box(0, 3.61, 30.23, 0.93, 0.62, 0.94, 0x81624e)
    }
    face(g, p)
    for (let j = 0; j < 7; j++) {
      const high = (j: number) => 25.32 + 9.32 * (1 - (1 - j / 7) ** 2)
      const r = (j: number) => 30.23 - 3.85 * j
      const a = pt(i + 0.5, high(j), r(j)),
        b = pt(i + 0.5, high(j + 1), r(j + 1))
      g.strut(a, b, 0.17, copper)
      const c = pt(i + 1.5, high(j + 1), r(j + 1)),
        d = pt(i + 1.5, high(j), r(j))
      if (i > 4 && i < 21) g.quad(a, b, c, d, slate)
      else if (near) {
        g.strut(b, c, 0.09, bronzeDark)
        g.strut(a, c, 0.052, copper)
      }
    }
  }
  for (const s of [-1, 1]) {
    face(g, p)
    g.box(s * 22, 2.41, 46.46, 8, 0.54, 1.33, slate)
    g.box(s * 22, 1.19, 46.46, 8, 2.38, 0.69, clinker)
    g.solid(s * 22, 46.46, 8, 1.31, 2.72)
    const x = 59.92 * s
    g.box(x, 2.06, 5.41, 8.35, 4.12, 23.42, 0x616d63)
    g.solid(x, 5.41, 8.35, 23.42, 4.12)
    g.box(x, 4.19, 5.36, 8.81, 0.33, 24.16, bronzeDark, true)
    for (const v of [-1, 1]) casement(g, x + v * 1.86, 2.28, 17.21, 2.44, 1.66, Math.sign(v))
    g.box(x, 1.72, 22.41, 8.64, 3.43, 0.2, red, true)
    g.solid(x, 22.41, 8.64, 0.2, 3.43, 'metal')
    lettering(g, 'ȘANTIER', x, 2.19, 22.55, 1.01, ivory)
    lettering(g, 'ACCES OPRIT', x, 1.03, 22.55, 0.61, ivory)
  }
  const rng = random(1989)
  for (const s of [-1, 1]) {
    for (let j = 0; j < 5; j++) {
      const x = s * (14.2 + rng() * 6),
        z = -26 + j * 10
      const n = 2 + Math.floor(rng() * 3)
      g.solid(x, z, 7.18, 2.82, n * 0.41)
      for (let i = 0; i < n; i++)
        g.box(x + 0.13 * rng(), 0.2 + i * 0.41, z, 7.14, 0.36, 2.82, i % 2 ? bone : concrete, true)
    }
  }
  face(g, p)
  g.box(0, 12.94, 48.69, 25.31, 2.76, 0.36, red, true)
  lettering(g, 'TIMPURI NOI', 0, 13.02, 48.97, 1.94, 0xffe6b1)
}

export function pavilions(build: Architecture) {
  build('Ateneul Român / rotondă', athenaeum, 122)
  build('Pavilionul EREN / cupolă', pavilion, 109)
  build('Timpuri Noi / complex agroindustrial', siteWorks, 115)
  build('Timpuri Noi / bloc în lucru', (g) => crane(g, 299, 49, 0.16, 2, 1145), 88)
}
