import { Batch, surface, type Vec } from '../batch.ts'
import { type Pose } from '../../world.ts'
import { cartouche, crown, hotelDepth, hotelHalfWidth, portico } from './hotel.ts'
import {
  type Architecture,
  site,
  face,
  ivory,
  bone,
  bronzeTrim,
  glass,
  slate,
  vault,
  plinth,
  portal,
  stairs,
  casement,
  lettering,
} from './masonry.ts'
import { detail, ashlar, entrance, ironwork, season, hotelGlass, tickets, typeCase } from './skin.ts'

const copper = 0xad7650,
  bronzeGlass = 0x5d7073,
  whiteStone = 0xe6dbbf,
  cream = 0xf6e6c6
const vertical = 3.41

// The three concave faces are swept between the corners of a triangle.
// The continuous stepped balcony is part of the shell, including soffits
// and edge highlights, so its horizontal rhythm survives a distant view.
function rooms(g: Batch, near: boolean) {
  const count = 10,
    half = hotelHalfWidth
  function at(i: number, y: number, offset = 0): Vec {
    const t = (i / count) * 2 - 1
    return [half * t, y, hotelDepth(half * t) + offset]
  }
  function strip(i: number, y: number, h: number, inset: number, end: number, tint: number, shade = 1) {
    g.quad(at(i, y, inset), at(i + 1, y, inset), at(i + 1, y + h, end), at(i, y + h, end), tint, undefined, shade)
  }
  g.surface = surface.canvas
  for (let i = 0; i < count; i++) {
    for (let j = 0; j < 17; j++) {
      const y = 12.21 + j * vertical
      const end = i === 0 || i === count - 1
      const light = (i * 17 + j * 23) % 37 < 4
      const tile = detail(light ? 6 : (i + j * 3) % 10 < 4 ? 5 : 4)
      g.quad(at(i, y), at(i + 1, y), at(i + 1, y + vertical), at(i, y + vertical), 0xf5ebd6, tile, 0.76)
      strip(i, y, 0.19, 1.97, 1.97, bone)
      strip(i, y + 0.2, 0.93, 1.87, 1.87, end ? whiteStone : bronzeGlass)
      strip(i, y + 1.12, 0.071, 1.91, 1.91, cream)
      strip(i, y, 0, 0, 1.98, slate, 0.44)
      if (!near) continue
      strip(i, y + 0.19, 0, 0, 1.98, bone)
      const [x, , z] = at(i, y, 1.93)
      g.box(x, y + 0.67, z, 0.09, 1.04, 0.1, bone)
      if (!end) g.strut(at(i + 0.5, y + 0.2, 1.93), at(i + 0.5, y + 1.09, 1.93), 0.024, whiteStone)
    }
    const crown = 12.21 + 17 * vertical
    strip(i, crown, 0, 0, 2.38, slate)
    strip(i, crown, 0.77, 2.38, 2.38, whiteStone)
    g.quad(
      at(i, crown + 0.77, 0.91),
      at(i + 1, crown + 0.77, 0.91),
      at(i + 1, 79.48, 0.91),
      at(i, 79.48, 0.91),
      0xc8d7dc,
      hotelGlass
    )
    strip(i, 79.21, 8.87, 1.36, 1.36, 0x6a6661)
    strip(i, 87.79, 0.31, 1.52, 1.52, whiteStone)
    if (near) {
      for (const f of [0, 0.16, 0.32, 0.48, 0.64, 0.8]) {
        const [x, , z] = at(i + f, 0, 1.57)
        g.box(x, 83.62, z, 0.136, 8.44, 0.27, bone)
      }
    }
  }
}

function suite(g: Batch, p: Pose, near: boolean) {
  for (let i = 0; i < 3; i++) {
    const turn = (i * Math.PI * 2) / 3
    face(g, p, 0, 0, turn)
    rooms(g, near)
    crown(g, { ...p, yaw: p.yaw + turn }, near)
    const angle = p.yaw + Math.PI / 3 + turn
    g.frame(p.x, p.z, angle)
    g.surface = surface.canvas
    g.box(0, 49.19, 20.72, 7.88, 77.59, 6.42, whiteStone)
    cartouche(g, near)
    g.surface = surface.canvas
    for (const s of [-1, 1]) g.box(4.024 * s, 41.64, 20.58, 0.29, 57.94, 3.87, bronzeGlass)
    for (let j = 0; j < 17; j++) {
      const y = 12.76 + j * vertical
      g.box(0, y, 20.79, 11.04, 1.14, 4.11, whiteStone, true)
    }
  }
  face(g, p)
  g.solid(0, 0, 31.54, 34.06, 78.31, 'concrete', 9.77)
  g.box(0, 85.65, 0, 13.43, 4.26, 13.94, bronzeTrim)
  g.box(0, 88.62, -3.18, 7.83, 1.21, 6.25, slate)
  if (near) {
    for (const x of [-2.26, 2.26]) {
      g.box(x, 90.34, -3.31, 0.11, 3.1, 0.12, slate)
      g.box(x, 91.74, -3.31, 1.77, 0.091, 0.11, bone)
    }
  }
}

function hotel(g: Batch, near: boolean) {
  const p = site(3, -104, 1112)
  face(g, p)
  g.surface = surface.canvas
  g.solid(0, 0, 54.24, 48.02, 6.42)
  g.pool(0, 4.71, 80, 74)
  g.box(0, 3.21, 0, 54.24, 6.42, 48.02, glass)
  for (const i of [0, 1, 2, 3]) {
    face(g, p, 0, 0, (i * Math.PI) / 2)
    const z = i % 2 ? 27.12 : 24.01
    const width = i % 2 ? 48.02 : 54.24
    for (let j = -6; j <= 6; j++) {
      const x = (j * width) / 13
      if (!i && Math.abs(j) < 2) {
        portal(g, x, 2.04, z + 0.24, 3.46, 4.05, true)
      } else {
        casement(g, x, 2.68, z + 0.15, width / 13 - 0.31, 5.17, j * 7 + i, true)
      }
      if (near) g.box(x - width / 26, 3.01, z + 0.15, 0.23, 5.98, 0.44, copper)
    }
    g.box(0, 5.76, z + 0.43, width, 0.21, 0.92, ivory, true)
  }
  face(g, p)
  g.box(0, 8.64, 0, 59.71, 6.23, 54.63, ivory, true)
  for (const s of [-1, 1]) {
    g.box(s * 23.42, 6.19, 21.72, 7.12, 12.38, 7.04, whiteStone)
    g.solid(s * 23.42, 21.72, 7.12, 7.04, 12.38)
    g.panel(s * 23.42, 6.29, 25.31, 6.97, 11.64, ashlar)
    g.box(s * 16.31, 2.57, 32.83, 0.73, 5.14, 0.91, bronzeTrim)
    g.solid(s * 16.31, 32.83, 0.73, 0.91, 5.14)
  }
  g.box(0, 5.19, 28.22, 38.17, 0.73, 14.61, bone, true)
  g.overhang(0, 5.19, 28.22, 38.17, 0.73, 14.61)
  g.box(0, 5.08, 35.63, 38.22, 0.81, 0.39, copper, true)
  g.box(0, 6.33, 35.43, 25.49, 2.04, 0.57, slate, true)
  lettering(g, 'INTERCONTINENTAL', 0, 6.39, 35.81, 1.39, 0xffd681, true)
  g.panel(-7.16, 1.92, 24.37, 0.94, 1.22, typeCase)
  for (let j = -7; j <= 7; j++) {
    const x = j * 2.52
    g.panel(x, 8.43, 27.46, 2.36, 5.62, hotelGlass)
    if (near) g.box(x + 1.21, 8.46, 27.53, 0.14, 5.81, 0.38, copper)
  }
  g.box(0, 11.9, 27.44, 40.31, 0.47, 0.74, bone, true)
  if (near) {
    for (let i = -3; i <= 3; i++) {
      g.surface = surface.light
      g.box(i * 4.86, 4.76, 31.92, 1.92, 0.17, 0.4, 0xffbe67, true)
      g.pool(i * 4.86, 29.03, 8.33, 8.64, 0xbc8546)
    }
  }
  if (near) portico(g, p)
  suite(g, p, near)
}

const width = 8.15
function windowBay(g: Batch, x: number, z: number, near: boolean, main = false) {
  const radius = width * 0.43
  if (!main) {
    g.panel(x, 2.32, z + 0.19, width - 0.82, 4.56, entrance)
    g.panel(x, 10.51, z + 0.19, width - 0.82, 11.11, hotelGlass)
    vault(g, x, 12.46, z + 1.74, radius, 16.76, 1.46, whiteStone, near)
    g.box(x, 4.83, z + 0.46, width, 0.31, 0.89, bone, true)
    if (near)
      for (let k = -2; k <= 2; k++)
        g.box(x + k * 1.41, 10.23, z + 0.37, 0.11, k === 2 ? 10.3 : 10.17, 0.33, bronzeTrim)
  }
  g.panel(x, 21.58, z + 0.16, width - 0.82, 9.25, hotelGlass)
  vault(g, x, 22.87, z + 1.74, radius, 26.83, 1.45, whiteStone, near)
  g.panel(x, 28.47, z + 0.16, width - 0.82, 3.71, ironwork)
  vault(g, x, 26.88, z + 1.74, radius, 30.96, 1.45, whiteStone, near)
  if (near) {
    for (let j = -2; j <= 2; j++) {
      const u = x + 1.33 * j
      g.box(u, 20.61, z + 0.25, 0.13, 7.94, 0.39, bronzeTrim)
      g.box(u, 21.49, z + 0.69, 0.21, 1.48, 0.43, bronzeTrim)
    }
    for (const y of [6.82, 8.98, 11.14, 13.3, 18.75, 20.95, 23.02]) {
      if (main && y < 17) continue
      g.box(x, y, z + 0.38, width - 0.62, 0.081, 0.21, slate)
    }
  }
}

function proscenium(g: Batch, near: boolean) {
  const p = site(3, 81.97, 1103)
  face(g, p)
  g.surface = surface.canvas
  plinth(g, 12 * width, 32.21, 84, whiteStone, near)
  for (const turn of [0, 1, 2, 3]) {
    face(g, p, 0, 0, (turn * Math.PI) / 2)
    const n = turn % 2 ? 10 : 12,
      z = turn % 2 ? width * 6 : 42
    g.box(0, 30.91, z + 0.81, n * width + 0.77, 0.68, 2.32, ivory, true)
    g.box(0, 26.73, z + 0.75, n * width + 0.67, 0.21, 2.24, bone, true)
    g.box(0, 16.91, z + 0.75, n * width + 0.69, 0.26, 2.23, bone, true)
    for (let j = 0; j < n; j++) {
      const x = (j - (n - 1) * 0.5) * width
      windowBay(g, x, z, near, turn === 0 && Math.abs(x) < width)
    }
    for (let j = 0; j <= n; j++) {
      const x = (j - n / 2) * width,
        h = !turn && j === n / 2 ? 16.42 : 32.07
      g.box(x, 32.04 - h / 2, z + 0.84, 0.99, h, 1.86, whiteStone)
      if (near) {
        if (turn || j !== n / 2) g.box(x, 1.11, z + 1.03, 1.16, 2.21, 1.77, bone)
        g.box(x, 30.9, z + 1.19, 1.61, 0.91, 2.14, ivory, true)
      }
    }
    g.box(0, 32.02, z + 0.84, n * width + 1.59, 0.49, 2.83, ivory, true)
    if (turn) {
      // Narrow pilasters project less than a metre past the exterior wall.
      g.solid(0, z + 0.75, n * width, 1.5, 31)
    }
  }
  face(g, p)
  for (const s of [-1, 1]) {
    g.solid(s * 29.12, 42.84, 41.72, 1.65, 31)
    g.box(s * 8.46, 8.8, 43.82, 2.14, 17.6, 4.51, ivory)
    g.solid(s * 8.46, 43.82, 2.14, 4.51, 17.6)
    g.box(s * 7.31, 7.48, 44, 0.39, 14.96, 3.73, bone)
    g.box(s * 6.86, 7.3, 44, 0.34, 14.6, 3.27, whiteStone)
  }
  stairs(g, 14.39, 42, 5, 4.17)
  g.box(0, 16.06, 43.86, 18.81, 3.08, 4.73, whiteStone, true)
  g.box(0, 14.41, 44.01, 15.22, 0.46, 4.15, bone, true)
  g.box(0, 7.35, 42.15, 13.82, 14.13, 0.53, glass)
  g.panel(0, 9.76, 42.49, 7.46, 8.26, season(0))
  for (let i = -1; i <= 1; i++) portal(g, i * 3.48, 2.37, 42.55, 3.26, 3.58, true)
  g.box(0, 4.51, 43.21, 14.04, 0.43, 2.32, bronzeTrim, true)
  if (near) {
    for (const s of [-1, 1])
      for (let i = 0; i < 2; i++) {
        g.panel(
          s * (12.23 + i * 8.14),
          2.72,
          42.23,
          2.38,
          3.29,
          i === 1 && s > 0 ? tickets : season(i + (s > 0 ? 1 : 2))
        )
      }
  }
  lettering(g, 'TEATRUL NAȚIONAL', 0, 16.3, 46.36, 1.09, bronzeTrim)
  g.box(0, 33.18, -4.47, 69, 2.21, 42, slate)
  g.box(0, 36.69, -13.8, 36, 6.74, 25, bone)
  for (let i = -3; i <= 3; i++) g.box(i * 4.1, 40.34, -12.19, 2.33, 1.12, 3, bronzeTrim)
}

export function universityDistrict(build: Architecture) {
  build('Hotel Intercontinental / camere și recepție', hotel, 114)
  build('Teatrul Național I. L. Caragiale', proscenium, 126)
}
