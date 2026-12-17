import { Batch, surface, type Vec } from '../batch.ts'
import { turned } from '../estuary.ts'
import type { Pose } from '../../world.ts'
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
import { ashlar, relief, rose, ironwork } from './skin.ts'

const travertine = 0xd6c6ab,
  cap = 0xf6e4c2,
  lintel = 0x8e7967
const pitch = 3.92

function column(g: Batch, x: number, z: number, near: boolean) {
  g.box(x, 7.77, z, 1.48, 1.64, 1.44, travertine)
  if (near) {
    turned(
      g,
      x,
      z,
      [
        [8.44, 0.81],
        [8.65, 0.84],
        [8.75, 0.65],
        [9, 0.71],
        [9.13, 0.63],
        [17.71, 0.56],
        [17.97, 0.79],
        [18.28, 0.84],
        [18.64, 0.94],
      ],
      cap,
      10
    )
    for (const s of [-1, 1]) {
      g.box(x + s * 0.49, 18.19, z + 0.59, 0.48, 0.62, 0.49, bone)
      g.panel(x + s * 0.49, 18.24, z + 0.86, 0.57, 0.53, rose)
    }
  } else g.box(x, 13.66, z, 1.21, 10.46, 1.21, cap)
  g.box(x, 18.74, z, 1.94, 0.39, 1.71, ivory)
}

function band(g: Batch, w: number, z: number, near: boolean) {
  g.box(0, 6.97, z + 0.61, w, 0.29, 1.61, cap, true)
  g.box(0, 19.01, z + 0.61, w, 0.53, 1.67, bone, true)
  g.box(0, 19.41, z + 0.58, w, 0.31, 1.56, cap, true)
  g.box(0, 22.26, z + 0.36, w, 0.83, 1.62, travertine, true)
  g.box(0, 22.94, z + 0.41, w, 0.29, 1.98, lintel, true)
  g.box(0, 23.21, z + 0.38, w, 0.34, 2.1, ivory, true)
  if (near)
    for (let i = 0; i < Math.floor(w * 1.62); i++)
      g.box(-w / 2 + i * 0.614 + 0.41, 22.52, z + 1.24, 0.29, 0.26, 0.36, cap, true)
}

function colonnade(g: Batch, n: number, z: number, near: boolean, main = false) {
  const w = n * pitch
  g.surface = surface.canvas
  dressed(g, w, 20, z + 0.036, ivory)
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) * 0.5) * pitch
    const front = z + 0.125
    for (const [j, y] of [3.97, 8.52, 12.41, 15.92, 20.74, 24.76, 28.96].entries()) {
      if (!j && main && Math.abs(x) < 9.14) continue
      if (!main && y > 25) break
      const w = j === 4 ? 1.39 : 1.75,
        h = j === 0 ? 3.77 : j === 4 ? 1.77 : j > 4 ? 2.45 : 3.47
      casement(g, x, y, front, w, h, i * 31 + j * 6)
      if (!near) continue
      if (j === 0) {
        g.panel(x, 4.11, front + 0.03, 1.79, 4.17, ironwork)
        vault(g, x, 5.08, z + 0.29, 0.89, 6.77, 0.16, travertine, true)
      }
      if (j === 3 || j === 6) g.box(x, y + h / 2 + 0.24, z + 0.16, w + 0.68, 0.21, 0.46, cap, true)
      if (j === 1 || j === 4 || j === 6) g.box(x, y - h / 2 - 0.07, z + 0.21, w + 0.44, 0.16, 0.51, bone, true)
    }
    if (near) {
      g.panel(x, 10.53, z + 0.17, 1.83, 0.8, relief)
      g.box(x, 7.96, z + 0.52, 2.62, 0.08, 0.23, slate)
      for (let k = -4; k <= 4; k++) g.box(x + k * 0.26, 7.52, z + 0.52, 0.045, 0.93, 0.056, slate)
    }
  }
  for (let j = 0; j <= n; j++) column(g, (j - n * 0.5) * pitch, z + 0.71, near)
  band(g, w + 1.83, z, near)
}

// Three arched bronze doors in a projecting vestibule. The stone rail
// wraps around the edges of the balcony, with a folded cloth over it.
function vestibule(g: Batch, z: number, near: boolean) {
  g.surface = surface.canvas
  g.solid(0, z + 2.01, 18.64, 4, 7)
  g.box(0, 3.54, z + 2.01, 18.66, 7, 4.03, ivory)
  dressed(g, 18.63, 6.96, z + 4.08, cap)
  stairs(g, 21.5, z + 4.02, 6, 2.13)
  for (let i = -1; i <= 1; i++) {
    const x = i * 5.31
    g.panel(x, 3.24, z + 4.16, 2.91, 4.8, undefined, glass)
    portal(g, x, 2.46, z + 4.2, 2.77, 3.29)
    vault(g, x, 4.61, z + 4.44, 1.46, 6.83, 0.29, travertine, near)
    if (near) {
      for (const s of [-1, 1])
        for (let j = 0; j < 3; j++) g.panel(x + s * 0.67, 1.55 + j * 0.86, z + 4.26, 0.39, 0.39, rose)
      g.panel(x, 6.54, z + 4.5, 0.51, 0.51, rose)
    }
  }
  g.box(0, 7.1, z + 2.55, 19.21, 0.39, 5.17, travertine, true)
  g.box(0, 8.49, z + 4.83, 18.86, 0.19, 0.57, ivory, true)
  for (let i = -20; i <= 20; i++) {
    const x = i * 0.45
    if (i % 10 === 0) g.box(x, 7.82, z + 4.83, 0.69, 1.29, 0.71, travertine)
    else if (near) {
      g.box(x, 7.83, z + 4.83, 0.13, 1.12, 0.14, bone)
      g.box(x, 7.75, z + 4.83, 0.24, 0.42, 0.24, ivory)
    }
  }
  for (const s of [-1, 1]) {
    g.box(s * 9.01, 7.88, z + 2.54, 0.59, 1.17, 4.78, travertine)
    for (const k of [2.67, 8.01]) {
      const x = s * k
      g.box(x, 4.2, z + 4.29, 0.31, 1.52, 0.47, slate)
      g.surface = surface.light
      g.box(x, 4.37, z + 4.58, 0.27, 0.87, 0.36, 0xedc587, true)
      g.surface = surface.canvas
      g.box(x, 4.89, z + 4.61, 0.54, 0.19, 0.58, slate)
    }
    g.strut([s * 6.38, 7.46, z + 4.8], [s * 7.26, 12.56, z + 5.23], 0.047, gold)
    drape(g, s * 7.47, 12.31, z + 5.28, 1.71, 4.69, s < 0)
    // A row of microphones and horn speakers sits on the loggia.
    g.strut([s * 0.61, 8.2, z + 4.52], [s * 0.38, 8.94, z + 4.78], 0.037, slate)
    g.box(s * 0.36, 8.95, z + 4.82, 0.12, 0.12, 0.29, slate, true)
    g.box(s * 2.35, 8.65, z + 4.69, 0.2, 0.39, 0.63, slate)
    g.box(s * 2.35, 8.72, z + 5.07, 0.75, 0.49, 0.21, bone, true)
    g.panel(s * 2.35, 8.73, z + 5.2, 0.65, 0.38, undefined, 0x211c18)
  }
  g.box(0, 7.36, z + 5.2, 5.98, 2.61, 0.21, red, true)
  g.box(0, 6.12, z + 5.32, 5.99, 0.1, 0.041, gold)
  lettering(g, 'PCR', 0, 7.41, z + 5.36, 1.21, gold)
}

function simpleOffices(g: Batch, p: Pose, w: number, d: number, h: number, near: boolean) {
  for (const a of [-1, 1, 2]) {
    const width = a === 2 ? w : d,
      z = (a === 2 ? d : w) * 0.5
    face(g, p, 0, 0, (a * Math.PI) / 2)
    if (near) dressed(g, width, 7, z + 0.04, travertine)
    const n = Math.floor(width / 3.98)
    for (let i = 0; i < n; i++) {
      const x = width * ((i + 0.5) / n - 0.5)
      for (let j = 0; j < Math.floor(h / 4.04); j++)
        casement(g, x, 2.87 + j * 4.08, z + 0.13, 1.92, j ? 2.67 : 3.37, i * 7 + j)
    }
    g.box(0, 6.72, z + 0.22, width, 0.39, 0.65, ivory, true)
    g.box(0, h - 2.51, z + 0.22, width, 0.28, 0.67, bone, true)
  }
}

function committee(g: Batch, near: boolean) {
  const p = site(1, 0, 1111)
  face(g, p)
  plinth(g, 95, 33.44, 36, ivory, near)
  simpleOffices(g, p, 95, 36, 33.44, near)
  face(g, p)
  colonnade(g, 13, 18, near, true)
  vestibule(g, 18, near)
  for (const s of [-1, 1]) {
    const q = site(1, s * 37.18, 1076.96)
    face(g, q)
    plinth(g, 21.24, 27.38, 32.13, ivory, near)
    colonnade(g, 5, 16.065, near)
    face(g, q, 0, 0, (-s * Math.PI) / 2)
    colonnade(g, 8, 10.62, near)
    face(g, q, 0, 0, (s * Math.PI) / 2)
    for (let j = 0; j < 8; j++)
      for (let k = 0; k < 6; k++)
        casement(g, (j - 3.5) * 3.94, 3.15 + k * 4.15, 10.67, 1.79, k ? 2.67 : 3.88, j + k)
    const wing = site(1, s * 65.52, 1108)
    face(g, wing)
    plinth(g, 36.03, 25.79, 29.52, travertine, near)
    simpleOffices(g, wing, 36.03, 29.52, 25.79, near)
    face(g, wing)
    colonnade(g, 9, 14.76, near)
    face(g, p)
    for (const u of [16.87, 20.97]) drape(g, s * u, 21.93, 19.91, 2.14, 13.6, u > 19)
  }
  g.box(0, 34.01, 0, 28.22, 0.91, 18.52, bone)
  g.box(0, 34.65, 0, 27.36, 0.41, 17.74, ivory)
  g.box(0, 37.31, 17.67, 0.106, 7.34, 0.106, bronzeTrim)
  drape(g, 1.52, 40.86, 17.69, 3.07, 1.99)
  // Faces on the roof are visible across the square from the tower.
  for (const x of [-32.91, 31.72]) {
    g.box(x, 35.04, -6.91, 12.73, 3.23, 9.43, travertine)
    g.box(x, 36.83, -6.91, 13.62, 0.33, 10.49, slate)
    if (near) for (let i = -2; i <= 2; i++) g.panel(x + i * 1.98, 35.17, -2.14, 1.32, 1.81, ironwork)
  }
}

function vaultRoof(g: Batch, near: boolean) {
  const n = near ? 42 : 16
  const p = (j: number, z: number): Vec => {
    const t = (j / n) * 2 - 1
    return [t * 43, 22.41 + 8.08 * (1 - t * t), z]
  }
  const floor = (j: number, z: number): Vec => [p(j, z)[0], 22.32, z]
  for (let i = 0; i < n; i++) {
    g.quad(p(i, 33), p(i + 1, 33), p(i + 1, -41), p(i, -41), i % 2 ? 0x729592 : 0x789592)
    for (const z of [-40.94, 32.94]) {
      g.quad(floor(i, z), floor(i + 1, z), p(i + 1, z), p(i, z), bone)
      if (near) {
        g.strut(p(i, z), p(i + 1, z), 0.16, ivory)
        const h = p(i, z)[1] - 22.41
        if (h > 1.3) g.panel(p(i, z)[0], 22.37 + h * 0.42, z * 1.001, 1.61, h * 0.75, relief)
      }
    }
    if (near && i % 2 === 0) g.strut(p(i, 33), p(i, -41), 0.083, slate)
  }
}

function concert(g: Batch, near: boolean) {
  const p = site(1, 292, 1095)
  face(g, p)
  plinth(g, 86, 22.41, 82, travertine, near)
  vaultRoof(g, near)
  face(g, p)
  stairs(g, 82.48, 41, 4, 5.12)
  g.surface = surface.canvas
  g.box(0, 10.89, 41.19, 86, 21.78, 0.44, 0x876b52)
  for (let i = -6; i <= 6; i++) {
    const x = 6.48 * i
    g.panel(x, 3.07, 41.52, 6.07, 4.97, undefined, glass)
    if (near) {
      portal(g, x, 2.1, 41.59, 2.74, 3.08, true)
      for (const s of [-1, 1]) casement(g, x + 2.24 * s, 2.23, 41.66, 1.5, 3.4, i, true)
    }
    const ink = Math.abs(i) < 4 ? 0xf9deb2 : 0xe9c69e
    g.panel(x, 13.49, 41.62, 5.81, 16.04, ashlar, ink)
    g.panel(x, 19.17, 41.67, 5.87, 4.37, undefined, 0xbb8863)
    vault(g, x, 17.25, 43.72, 2.81, 21.51, 1.92, ivory, near)
    if (near)
      for (let j = -1; j <= 1; j++) {
        casement(g, x + j * 1.79, 4.46, 41.7, 1.7, 0.97, i + j, true)
        g.panel(x + j * 1.81, 11.38, 41.73, 1.68, 10.64, ashlar, ink)
      }
  }
  for (let i = -7; i < 7; i++) {
    const x = (i + 0.5) * 6.48
    g.solid(x, 42.92, 0.8, 1.85, 21.8)
    g.box(x, 10.97, 42.83, 0.81, 21.86, 1.91, ivory)
    if (near) g.box(x, 0.97, 43.11, 1.04, 1.03, 1.86, bone)
  }
  g.box(0, 5.46, 43.22, 86.84, 0.49, 4.19, ivory, true)
  g.box(0, 21.9, 42.82, 86.68, 1.13, 4.1, ivory, true)
  g.box(0, 4.74, 45.34, 32.47, 1.56, 0.36, 0x6a4435, true)
  lettering(g, 'SALA PALATULUI', 0, 4.83, 45.62, 1.11, 0xfada8e, true)
  for (const t of [-1, 1, 2]) {
    face(g, p, 0, 0, (t * Math.PI) / 2)
    const z = t === 2 ? 41 : 43
    for (let i = -6; i <= 6; i++) {
      const x = i * 6.12
      g.box(x + 2.91, 11.06, z + 0.29, 0.63, 22.09, 0.93, ivory)
      g.panel(x, 12.1, z + 0.13, 5.56, 13.41, ashlar, 0xddb794)
      g.panel(x, 2.57, z + 0.17, 5.41, 4.82, undefined, glass)
      if (near) {
        for (const s of [-1, 1]) casement(g, x + s * 1.29, 2.5, z + 0.19, 2.46, 4.12, i, true)
        g.panel(x, 19.7, z + 0.22, 4.95, 1.59, relief)
      }
    }
    g.box(0, 5.37, z + 0.43, t === 2 ? 86.51 : 82.48, 0.43, 1.62, cap, true)
  }
}

export function palaceDistrict(build: Architecture) {
  build('Piața Palatului / Comitetul Central', committee, 98)
  build('Sala Palatului / sala de congrese', concert, 107)
}
