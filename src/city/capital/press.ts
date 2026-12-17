import { Batch, surface } from '../batch.ts'
import { turned } from '../estuary.ts'
import { printer } from './printer.ts'
import { type Pose } from '../../world.ts'
import {
  type Architecture,
  site,
  face,
  ivory,
  bone,
  bronzeTrim,
  glass,
  red,
  gold,
  vault,
  plinth,
  portal,
  stairs,
  dressed,
  casement,
  lettering,
} from './masonry.ts'
import { ashlar, relief, emblem, rose, marble, victorie } from './skin.ts'

const limestone = 0xe1caaa
const cocoa = 0x9a7961
const dark = 0x443832

/** Recessed windows on each visible flank, including the inner courts. */
function flanks(g: Batch, origin: Pose, w: number, d: number, floors: number, step: number, near: boolean) {
  for (const a of [-1, 1, 2]) {
    const front = a === 2 ? d : w
    const width = a === 2 ? w : d
    const n = Math.floor(width / 4.5)
    face(g, origin, 0, 0, (a * Math.PI) / 2)
    if (near) dressed(g, width, 6.6, front / 2 + 0.03, bone)
    for (let i = 0; i < n; i++) {
      const x = width * ((i + 0.5) / n - 0.5)
      for (let j = 0; j < floors; j++) {
        const y = 2.6 + step * j
        casement(g, x, y, front / 2 + 0.091, 2.1, j ? 2.54 : 3.26, i * 31 + j)
      }
      if (near && i % 3 === 0) g.box(x, 1.76, front * 0.5 + 0.15, 2.16, 0.81, 0.24, cocoa)
    }
    g.box(0, 6.8, front * 0.5 + 0.16, width, 0.24, 0.46, limestone, true)
  }
}

function lantern(g: Batch, h: number, near: boolean) {
  g.box(0, h + 3.46, 0, 10.36, 6.92, 10.36, limestone)
  g.box(0, h + 6.84, 0, 11.37, 0.54, 11.37, bone, true)
  g.box(0, h + 7.26, 0, 9.12, 0.41, 9.12, cocoa)
  g.box(0, h + 7.62, 0, 7.36, 0.42, 7.36, bone)
  for (const s of [-1, 1]) {
    g.box(0, h + 2.42, s * 5.24, 2.96, 4.84, 0.14, glass)
    g.box(s * 5.24, h + 2.42, 0, 0.14, 4.84, 2.96, glass)
    for (const t of [-1, 1]) {
      g.box(s * 4.77, h + 3.24, t * 4.77, 1.53, 6.48, 1.53, ivory)
      g.box(s * 4.77, h + 7.2, t * 4.77, 1.21, 0.89, 1.21, ivory)
      if (!near) continue
      g.panel(s * 3.1, h + 3.04, t * 5.21, 1.4, 4.8, relief)
      g.box(s * 4.77, h + 7.88, t * 4.77, 0.57, 1.06, 0.57, bronzeTrim)
    }
  }
  vault(g, 0, h + 3.87, 5.63, 1.47, h + 6.33, 0.33, ivory, near)
}

// The parapet alternates tall projecting piers and a carved fretwork
// screen. Leave the openings clear, so light comes through from either side.
function crown(g: Batch, main: Pose, near: boolean) {
  g.surface = surface.canvas
  for (let turn = 0; turn < 4; turn++) {
    face(g, main, 0, 0, (turn * Math.PI) / 2)
    const n = turn % 2 ? 5 : 6
    const width = turn % 2 ? 28.62 : 34.38,
      z = turn % 2 ? 17.19 : 14.31
    for (let i = 0; i < n; i++) {
      const x = (i / n - 0.5) * width
      g.box(x, 68.12, z, 1.31, 4.55, 1.53, ivory)
      g.box(x, 70.54, z, 1.49, 0.34, 1.71, bone, true)
      const u = x + (width / n) * 0.5
      g.box(u, 69.52, z, 4.69, 0.19, 0.59, limestone)
      if (!near) continue
      g.panel(x, 68.36, z + 0.786, 1.12, 2.77, relief)
      for (let j = -2; j <= 2; j++) {
        const a = u + 0.821 * j
        g.box(a, 68.94, z, 0.179, 0.86, 0.27, cocoa)
        g.strut([a - 0.37, 68.37, z + 0.21], [a, 69.23, z + 0.21], 0.081, limestone)
        g.strut([a + 0.37, 68.37, z + 0.21], [a, 69.23, z + 0.21], 0.081, limestone)
      }
    }
    const a = width * 0.5
    g.box(a, 70.69, z, 0.74, 0.58, 0.76, gold)
    g.box(a, 72.05, z, 0.163, 2.8, 0.162, bronzeTrim)
    g.box(a, 73.45, z, 0.34, 0.45, 0.34, gold)
    g.panel(0, 74.59, 3.825, 5.46, 5.59, emblem, ivory)
    g.box(0, 77.63, 3.921, 7.36, 0.27, 0.54, bronzeTrim, true)
    for (const s of [-1, 1]) {
      g.box(1.47 * s, 84.59, 2.39, 0.362, 12.88, 0.41, ivory)
      if (!near) continue
      for (let i = 0; i < 5; i++) {
        const y = 79.97 + 2.01 * i
        g.strut([s * 0.12, y, 2.37], [s * 1.41, y + 1.79, 2.37], 0.071, bone)
      }
    }
  }
  face(g, main)
  for (const s of [-1, 1])
    for (const x of [-43.24, -35.82, 35.82, 43.24]) {
      g.box(x, 48.76, 19.93 * s, 1.3, 1.43, 1.41, bone)
      g.box(x, 49.57, 19.93 * s, 1.63, 0.244, 1.68, ivory, true)
    }
}

function steeple(g: Batch, main: Pose, near: boolean) {
  face(g, main)
  g.box(0, 56.94, 0, 35.6, 18.16, 28.6, bone)
  g.box(0, 60.09, 0, 35.88, 11.92, 28.78, glass)
  for (const turn of [0, 1, 2, 3]) {
    const odd = turn % 2
    const n = odd ? 5 : 6,
      step = odd ? 5.15 : 5.54,
      z = odd ? 18.16 : 14.71
    face(g, main, 0, 0, (turn * Math.PI) / 2)
    for (let i = 0; i <= n; i++) {
      const x = (i - n / 2) * step
      g.box(x, 56.81, z, 2.02, 17.45, 1.27, ivory)
      if (near) {
        for (const t of [-1, 1]) g.box(x + 0.64 * t, 60, z + 0.68, 0.21, 11.7, 0.28, limestone)
        g.panel(x, 53.42, z + 0.66, 1.49, 0.97, relief)
      }
      if (i === n) continue
      const u = x + step / 2
      g.panel(u, 50.69, z - 0.36, step - 1.42, 5.43, undefined, dark)
      vault(g, u, 50.21, z + 0.4, (step - 1.86) / 2, 53.73, 0.65, ivory, near)
      for (let j = 0; j < 3; j++) {
        casement(g, u, 55.94 + j * 3.75, z + 0.12, step - 2.37, 3.54, i * 4 + j)
      }
      if (near) g.panel(u, 67.1, z + 0.41, step - 1.02, 2, relief)
    }
  }
  face(g, main)
  for (const h of [53.74, 65.72, 68.14]) g.box(0, h, 0, 37.88, 0.59, 30.85, limestone, true)
  g.box(0, 67, 0, 35.81, 2.03, 29.03, bronzeTrim)
  g.box(0, 69, 0, 13, 3.5, 12, limestone)
  g.box(0, 70.9, 0, 13.94, 0.52, 12.95, bone, true)
  g.box(0, 74.54, 0, 7.57, 6.92, 7.57, cocoa)
  g.box(0, 77.99, 0, 8.33, 0.51, 8.33, ivory)
  g.box(0, 84.59, 0, 4.27, 13.1, 4.27, dark)
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      g.box(a * 3.5, 74.55, b * 3.5, 1.47, 6.72, 1.47, ivory)
      g.box(a * 2.03, 84.75, b * 2.03, 0.82, 13.36, 0.82, ivory)
    }
  for (let i = 0; i < 6; i++) g.box(0, 79.8 + i * 2.01, 0, 5.28, 0.25, 5.28, bronzeTrim, true)
  turned(
    g,
    0,
    0,
    [
      [91.16, 3.23],
      [91.95, 2.88],
      [92.4, 1.17],
      [93.32, 0.81],
      [94.23, 0.41],
      [103.73, 0.17],
    ],
    bronzeTrim
  )
  crown(g, main, near)
  g.surface = surface.beacon
  g.box(0, 103.82, 0, 0.61, 0.58, 0.61, 0xff5033)
}

function facade(g: Batch, near: boolean) {
  const p = site(0, 0, 1128)
  face(g, p)
  plinth(g, 105.6, 48, 42, limestone, near)
  flanks(g, p, 105.6, 42, 11, 4.22, near)
  face(g, p)
  g.surface = surface.render
  stairs(g, 63, 21, 5, 4.2)
  g.box(0, 27.75, 21.21, 60, 37.02, 0.58, 0x806950)
  g.box(0, 5.1, 21.2, 60, 8.65, 0.41, 0x48392f)
  for (let i = -5; i <= 5; i++) {
    const x = i * 5.33
    if (near) {
      portal(g, x, 2.97, 21.53, 3.76, 4.47)
      g.surface = surface.canvas
      g.box(x, 6.79, 23.01, 0.087, 2.28, 0.085, dark)
      g.box(x, 5.73, 23.01, 0.68, 0.118, 0.63, cocoa, true)
      g.surface = surface.light
      g.box(x, 5.42, 23.01, 0.482, 0.51, 0.47, 0xffd387, true)
      g.surface = surface.canvas
      g.box(x, 5.135, 23.01, 0.59, 0.131, 0.58, dark, true)
      g.pool(x, 27.28, 5.68, 7.28, 0x9c663e)
    } else g.panel(x, 3.12, 21.49, 3.91, 4.57, undefined, glass)
    vault(g, x, 6.61, 24.38, 2.06, 9.46, 2.71, ivory, near)
    for (let j = 0; j < 8; j++) {
      const y = 11.42 + j * 4.49
      casement(g, x, y, 21.62, 3.04, 3.57, i + 13 * j)
      if (near) g.box(x, y + 1.86, 21.76, 3.19, 0.25, 0.49, cocoa, true)
    }
    vault(g, x, 44.22, 23.13, 1.67, 47.55, 1.33, ivory, near)
  }
  for (let i = -6; i <= 5; i++) {
    const x = (i + 0.5) * 5.33
    g.solid(x, 23.12, 1.34, 2.53, 9.34)
    g.box(x, 4.89, 23.05, 1.25, 8.98, 2.63, limestone)
    g.box(x, 28.45, 22.17, 2.05, 37.84, 2.12, ivory)
    if (!near) continue
    for (const t of [-1, 1]) g.box(x + t * 0.83, 28.57, 23.33, 0.19, 37.53, 0.32, limestone)
    for (const y of [10.26, 14.28, 37.87, 45.76]) g.box(x, y, 23.22, 2.31, 0.33, 0.51, ivory, true)
    g.box(x, 1.07, 23.05, 1.66, 1.1, 2.87, cocoa)
    g.box(x, 6.58, 23.05, 1.57, 0.29, 2.91, ivory)
    g.panel(x, 7.54, 24.44, 0.81, 1.01, rose)
  }
  g.box(0, 9.53, 22.47, 105.54, 0.71, 4.51, limestone, true)
  g.box(0, 47.8, 22.5, 61.1, 0.71, 4.36, limestone, true)
  if (near)
    for (let j = -11; j <= 11; j++) {
      g.box(2.58 * j, 48.419, 21.64, 0.558, 1.087, 0.673, bone)
      g.box(2.58 * j, 49.021, 21.64, 0.757, 0.192, 0.914, ivory, true)
      if (j < 11) g.box(2.58 * j + 1.29, 48.783, 21.64, 2.24, 0.146, 0.271, bronzeTrim)
    }
  for (const s of [-1, 1]) {
    const x = s * 43.61
    g.solid(x, 22.76, 18.02, 3.51, 48)
    g.box(x, 23.72, 22.77, 18.1, 47.44, 3.56, ivory)
    g.box(x, 47.56, 22.81, 19.46, 0.86, 5.63, limestone, true)
    g.box(x, 47.08, 22.06, 18.82, 0.33, 5.7, cocoa, true)
    g.box(x, 5.01, 24.68, 16.9, 8.62, 0.31, cocoa)
    portal(g, x, 3, 24.94, 4.03, 5.39)
    if (near) {
      const plaque = s < 0 ? 'TIPOGRAFIE' : 'REDACȚII'
      g.box(x, 6.593, 24.977, 6.038, 0.979, 0.15, bronzeTrim)
      g.box(x, 6.593, 25.067, 5.933, 0.884, 0.091, dark)
      lettering(g, plaque, x, 6.596, 25.181, 0.419, gold)
      for (const wing of [-1, 1]) {
        const u = x + 3.69 * wing
        g.box(u, 3.23, 24.959, 0.799, 1.295, 0.237, bronzeTrim)
        g.panel(u, 3.23, 25.097, 0.693, 1.139, relief)
        for (const y of [2.41, 4.05]) g.box(u, y, 25.02, 0.92, 0.106, 0.459, bronzeTrim, true)
      }
    }
    vault(g, x, 5.78, 25.61, 2.1, 8.75, 0.56, ivory, near)
    for (let j = 0; j < 9; j++) {
      casement(g, s * 32.34, 3.09 + 5.25 * j, 21.09, 2.2, 4.03, j)
      for (const q of [-1, 1]) {
        casement(g, x + 3.18 * q, 11.79 + 4.09 * j, 24.66, 2.68, 3.38, j)
      }
    }
    for (const v of [-1, 0, 1]) {
      const u = x + v * 6.37
      if (near) for (let k = 0; k < 8; k++) g.panel(u, 11.74 + k * 4.47, 24.64, 1.91, 4.43, relief)
      g.box(u, 44.77, 24.82, 2.36, 1.78, 0.59, bone)
      if (near) g.panel(u, 44.91, 25.17, 1.85, 1.85, rose)
    }
    face(g, p, x, 14.3)
    lantern(g, 48, near)
    face(g, p)
  }
  steeple(g, p, near)
}

function printWing(g: Batch, s: number, near: boolean) {
  const p = site(0, s * 140, 1084)
  face(g, p)
  plinth(g, 76, 25, 44, ivory, near)
  flanks(g, p, 76, 44, 5, 4.76, near)
  face(g, p)
  g.box(0, 3.24, 22.19, 76, 6.42, 0.51, cocoa)
  for (let i = -7; i <= 7; i++) {
    const x = i * 4.9
    g.panel(x, 2.69, 22.51, 3.65, 5.37, undefined, glass)
    vault(g, x, 3.78, 23.09, 1.81, 6.44, 0.56, limestone, near)
    for (let j = 0; j < 4; j++) casement(g, x, 8.71 + 4.4 * j, 22.09, 2.19, 3.28, j + i * 11)
    if (near) {
      g.box(x + 2.43, 12.52, 22.14, 0.36, 24.29, 0.49, limestone)
      g.panel(x + 2.45, 21.69, 22.43, 1.44, 2.74, relief)
    }
  }
  for (const y of [6.63, 19.48, 24.79]) g.box(0, y, 22.49, 76.52, 0.49, 1.69, limestone, true)
  face(g, p, s * 25, 10)
  lantern(g, 25, near)
  const rear = site(0, s * 114, 1155)
  face(g, rear)
  plinth(g, 127, 23.3, 36, bone, near)
  flanks(g, rear, 127, 36, 5, 4.28, near)
  face(g, rear)
  for (let i = -12; i <= 12; i++)
    for (let j = 0; j < 5; j++) casement(g, i * 4.97, 2.5 + j * 4.41, 18.16, 2.84, 3.19, j * i)
  const stem = site(0, s * 153, 1121)
  face(g, stem)
  plinth(g, 33, 23, 33, bone, near)
  flanks(g, stem, 33, 33, 5, 4.12, near)
}

function podium(g: Batch, near: boolean) {
  face(g, site(0, -11, 1026))
  g.solid(0, 0, 10, 7, 1.15)
  for (let i = 0; i < 3; i++) g.box(0, 0.15 + i * 0.29, 0, 10 - i * 0.49, 0.3, 7 - i * 0.49, cocoa)
  g.solid(0, 0, 6.1, 4.6, 7.35)
  g.overhang(-0.68, 13.04, 0.41, 6.47, 11.31, 2.91)
  g.box(0, 3.69, 0, 6.12, 6.21, 4.62, red)
  g.box(0, 6.89, 0, 6.64, 0.35, 5.1, bronzeTrim)
  g.box(0, 7.09, 0, 5.84, 0.18, 4.67, gold)
  for (const t of [-1, 1]) {
    g.panel(0, 3.71, t * 2.35, 6.08, 5.86, marble, 0xae5141)
    g.panel(0, 4.13, t * 2.39, 3.66, 3.66, emblem)
  }
  if (near) {
    lettering(g, '1957', 0, 1.69, 2.43, 0.57, ivory)
    for (const s of [-1, 1]) {
      g.box(3.038 * s, 3.78, 2.39, 0.093, 5.97, 0.094, bronzeTrim)
      g.box(3.078 * s, 3.74, 0, 0.177, 5.99, 4.61, cocoa)
      for (let j = -3; j <= 3; j++) g.box(3.18 * s, 3.74, j * 0.606, 0.047, 5.74, 0.06, bronzeTrim)
      for (const q of [-1, 1]) {
        g.box(3.69 * s, 1.004, 2.04 * q, 0.539, 0.283, 0.571, dark)
        g.surface = surface.light
        g.box(3.69 * s, 1.161, 2.04 * q, 0.429, 0.053, 0.409, 0xffba57)
        g.surface = surface.canvas
      }
    }
  }
  printer(g, near)
}

function arc(g: Batch, near: boolean) {
  const p = site(0, 0, 903)
  g.surface = surface.canvas
  const tint = 0xd6c6b0
  face(g, p)
  // Widen the original throat so that the two pavement paths and
  // both directions of traffic can pass continuously under the arch.
  for (const s of [-1, 1]) {
    const x = 13.75 * s
    g.solid(x, 0, 8.52, 12.37, 22.11)
    g.box(x, 11.02, 0, 8.52, 22.04, 12.37, tint)
    for (let j = 0; j < 3; j++) g.box(x, 0.26 + j * 0.47, 0, 9.02 - j * 0.18, 0.49, 12.98 - j * 0.21, bone)
    g.box(x, 12.57, 0, 8.83, 0.56, 12.72, ivory, true)
  }
  g.overhang(0, 24.53, 0, 36, 5.21, 12.37)
  g.box(0, 24.51, 0, 36, 5.13, 12.37, ivory)
  g.box(0, 22.31, 0, 36.73, 0.57, 13.09, bone, true)
  g.box(0, 26.61, 0, 37.35, 0.49, 13.32, tint, true)
  g.box(0, 27.26, 0, 35.9, 0.79, 12.06, bone)
  g.box(0, 27.76, 0, 36.56, 0.36, 12.77, ivory, true)
  for (const t of [0, 1]) {
    face(g, p, 0, 0, t * Math.PI)
    vault(g, 0, 11.67, 6.26, 9.5, 22.03, 6.29, ivory, near)
    for (const s of [-1, 1]) {
      const x = 13.75 * s
      if (near) {
        g.panel(x, 6.84, 6.22, 8.39, 10.32, ashlar, 0xefe7d5)
        g.box(x, 6.46, 6.28, 5.63, 7.92, 0.17, bone)
        g.box(x, 6.51, 6.39, 5.23, 7.52, 0.11, ivory)
        g.panel(x, 8.52, 6.48, 2.42, 2.42, rose)
        const date = t ? (s > 0 ? '10 NOV' : '24 OCT') : s > 0 ? '15 OCT' : '15 AUG'
        const year = t ? '1918' : s > 0 ? '1922' : '1916'
        lettering(g, date, x, 6.11, 6.55, 0.62, bronzeTrim)
        lettering(g, year, x, 4.89, 6.55, 0.93, bronzeTrim)
        g.surface = surface.canvas
        g.panel(x, 14.19, 6.31, 7.32, 1.93, relief)
      }
      g.box(x, 18.73, 6.25, 7.91, 6.08, 0.41, limestone)
      g.panel(x, 18.73, 6.52, 7.44, 5.52, victorie)
      g.box(x, 24.44, 6.21, 4.07, 3.9, 0.36, limestone)
      g.panel(x, 24.49, 6.45, 3.68, 3.63, rose)
    }
    g.box(0, 24.41, 6.24, 20.31, 2.69, 0.36, bone)
    lettering(g, t ? '1918' : 'TRIUMF', 0, 24.41, 6.59, 1.66, ivory)
    if (near) for (let i = -10; i <= 10; i++) g.box(1.7 * i, 26.13, 6.46, 0.81, 0.31, 0.52, cocoa, true)
  }
}

export function pressDistrict(build: Architecture) {
  build('Casa Scînteii / redacții', facade, 149)
  for (const s of [-1, 1]) build('Casa Scînteii / tipografie ' + s, (g, near) => printWing(g, s, near))
  build('Piața Scînteii / soclu', podium)
  build('Arcul de Triumf', arc, 128)
}
