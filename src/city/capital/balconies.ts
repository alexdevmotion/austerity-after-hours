import { Batch, surface, type Vec } from '../batch.ts'
import { random } from '../atlas.ts'
import { turned } from '../estuary.ts'
import { type Pose } from '../../world.ts'
import { households, stairDoors } from './loggias.ts'
import { bladeSigns, poster, vitrine, type Front } from './shopfronts.ts'
import { roomFinish } from './rooms.ts'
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
import {
  detail,
  ashlar,
  awning,
  ironwork,
  linen,
  hotelGlass,
  relief,
  runoff,
  spandrel,
  timetable,
} from './skin.ts'

const marble = 0xeee1c9
const finishes = [
  [0xe3c6a9, 0x904837],
  [0xd0cec2, 0x566a70],
  [0xe2d6c3, 0x8d7564],
  [0xa9b8b2, 0x6a6b55],
  [0xd4ba9e, 0x955643],
  [0xcabfaa, 0x5a716d],
  [0xd4b89d, 0x886354],
  [0xdaab81, 0xa65d47],
]
/** Finish of a block by its decade: poured panels, render or washed gravel. */
const skins = { slab: surface.panel, turn: surface.panel, court: surface.aggregate, link: surface.stucco }
const pi = Math.PI
const tileWidth = 4.21
const shops = [
  'PÎINE',
  'APROZAR',
  'FOTO',
  'LIBRĂRIE',
  'FARMACIE',
  'CEC',
  'FRIZERIE',
  'GOSTAT',
  'CONFECȚII',
  'OPTICA',
  'APICOLA',
  'PANTOFI',
  'POȘTA',
  'VINURI',
  'PAPETĂRIE',
  'LOTO',
]
type Shape = 'slab' | 'court' | 'turn' | 'link'
type House = {
  p: Pose
  floors: number
  units: number
  form: Shape
  seed: number
  trade: string
  front?: Front
}

function aerial(g: Batch, x: number, z: number, y: number, near: boolean) {
  g.box(x, y + 1.94, z, 0.084, 3.98, 0.081, slate)
  g.strut([x, y + 3.46, z - 1.42], [x, y + 3.46, z + 1.46], 0.043, slate)
  for (const s of [-1, 1]) {
    g.strut([x + s * 1.17, y + 2.6, z], [x, y + 3.96, z], 0.031, slate)
    if (near)
      for (let i = -2; i <= 2; i++)
        g.strut([x + s * 0.74, y + 3.42, z + i * 0.51], [x, y + 3.42, z + i * 0.51], 0.024, slate)
  }
}

function arcade(
  g: Batch,
  w: number,
  z: number,
  trade: string,
  paint: number,
  seed: number,
  near: boolean,
  front?: Front
) {
  const count = Math.max(1, Math.floor(w / 11.9)),
    unit = w / count
  const sample = front && front !== 'books' ? front : undefined
  const pharmacy = trade === 'FARMACIE'
  const dining = ['RESTAURANT', 'CEAINĂRIE', 'VINURI'].includes(trade)
  const books = ['LIBRĂRIE', 'PAPETĂRIE', 'BIBLIOTECĂ'].includes(trade)
  const fabric = ['CONFECȚII', 'ROMARTA', 'PANTOFI'].includes(trade)
  // The better shops were clad in travertine, the rest in washed gravel.
  const columns = seed % 2 ? surface.marble : surface.terrazzo
  g.surface = surface.canvas
  for (let i = 0; i < count; i++) {
    const x = (i - (count - 1) * 0.5) * unit
    g.panel(x, 1.91, z + 0.09, unit - 0.55, 3.47, hotelGlass, i % 2 ? 0x92a6ab : 0xbab1ab)
    if (!near) continue
    for (const s of [-1, 1]) {
      const px = x + s * unit * 0.274
      const tile = pharmacy
        ? 33
        : dining
          ? 36
          : books
            ? 35
            : fabric
              ? 31 + ((i + Number(s > 0)) % 2)
              : 31 + ((i + (s > 0 ? 1 : 0) + seed) % 6)
      const variant = (i * 2 + seed + Number(s > 0)) % 5
      const display = sample ? detail(variant === 3 ? 5 : 4) : detail(tile)
      g.panel(px, 1.42, z + 0.17, unit * 0.31, 2.38, display)
      if (sample && variant !== 3) {
        // A record sleeve should be about 30 cm across in the display.
        // Leave part of each window empty and vary the stock next door.
        const centre = px - s * unit * 0.071
        const shelves = variant === 1 ? 2 : 1
        for (let j = 0; j < shelves; j++) {
          const a = centre + j * s * unit * 0.142
          g.panel(a, 1.302, z + 0.206, 1.56, 1.264, vitrine(sample))
          g.box(a, 0.674, z + 0.219, 1.65, 0.083, 0.162, bronzeTrim)
        }
      }
      for (const edge of [-1, 1]) g.box(px + edge * unit * 0.155, 1.42, z + 0.26, 0.078, 2.45, 0.16, bronzeTrim)
      g.box(px, 0.21, z + 0.24, unit * 0.31 + 0.14, 0.26, 0.43, bone)
      g.box(px, 2.69, z + 0.26, unit * 0.31 + 0.14, 0.14, 0.45, bronzeTrim, true)
      if (sample ? variant === 0 || variant === 2 : (i + seed + Number(s > 0)) % 3 === 0) {
        const card = front
          ? poster[front]
          : books
            ? 40
            : dining
              ? i % 2
                ? 42
                : 43
              : pharmacy
                ? 39
                : 39 + ((seed + i) % 5)
        g.panel(px + s * unit * 0.091, 1.56, z + 0.28, 0.97, 1.51, detail(card))
      }
    }
    portal(g, x, 1.42, z + 0.21, 2.14, 2.83, true)
    g.panel(x + 0.52, 1.68, z + 0.24, 0.49, 0.539, timetable)
    if ((i + seed) % 3 !== 1) {
      g.box(x, 3.88, z + 1.87, 2.32, 0.108, 0.294, slate, true)
      g.surface = surface.light
      g.box(x, 3.79, z + 1.87, 2.22, 0.07, 0.217, 0xffdb92, true)
      g.pool(x, z + 1.58, 5.36, 5.48, 0xb9773c)
    }
    g.surface = surface.render
    g.panel(x, 4.15, z + 3.516, unit, 0.367, runoff, marble)
    const col = x + unit * 0.5 - 0.24
    g.box(col, 0.43, z + 2.96, 0.49, 0.86, 0.61, bronzeTrim)
    g.box(col, 3.84, z + 2.96, 0.68, 0.26, 0.87, bone, true)
    g.surface = surface.canvas
    // Open colonnade under the slab. The glass line is two metres back
    // from the supports, leaving a continuous sheltered pavement.
    g.surface = columns
    if (i === 0) {
      g.box(-w / 2 + 0.24, 1.98, z + 2.96, 0.47, 3.96, 0.57, ivory)
      g.solid(-w / 2 + 0.24, z + 2.96, 0.47, 0.57, 3.96)
    }
    g.box(x + unit * 0.5 - 0.24, 1.98, z + 2.96, 0.47, 3.96, 0.57, ivory)
    g.solid(x + unit * 0.5 - 0.24, z + 2.96, 0.47, 0.57, 3.96)
    g.surface = surface.canvas
    if (seed % 3 === 0) {
      g.quad(
        [x - 4.1, 2.8, z + 1.57],
        [x + 4.1, 2.8, z + 1.57],
        [x + 4.1, 3.33, z + 0.3],
        [x - 4.1, 3.33, z + 0.3],
        0xe8c196,
        awning
      )
      g.panel(x, 2.69, z + 1.57, 8.2, 0.23, awning, 0xe8c196)
      for (const side of [-1, 1])
        g.strut([x + side * 4.06, 2.8, z + 0.29], [x + side * 4.06, 2.79, z + 1.57], 0.041, slate)
    }
  }
  g.surface = surface.concrete
  g.box(0, 4.14, z + 1.6, w + 0.71, 0.39, 3.82, marble, true)
  g.overhang(0, 4.14, z + 1.6, w + 0.71, 0.39, 3.82)
  const length = Math.min(w * 0.8, trade.length * 1.11 + 1.47)
  g.surface = surface.enamel
  g.box(0, 3.68, z + 3.48, length, 1.19, 0.28, paint, true)
  if (near) lettering(g, trade, 0, 3.71, z + 3.68, 0.78, 0xffd18a, true)
  if (front) bladeSigns(g, front, w, z, near)
}

function ordinaryFace(
  g: Batch,
  w: number,
  z: number,
  count: number,
  n: number,
  h: number,
  ink: number,
  trim: number,
  seed: number,
  near: boolean
) {
  const step = w / count
  g.surface = surface.canvas
  for (let j = 0; j < count; j++) {
    const x = (j - (count - 1) * 0.5) * step
    for (let i = 0; i < n; i++) {
      const y = 5.84 + i * h
      const id = seed + i * 17 + j * 31
      casement(g, x, y, z + 0.082, step * 0.61, 1.78, id, true, roomFinish(id, x, y, step * 0.61))
      if (near && (i < 2 || j % 3 === 1)) {
        const l = x - step * 0.338,
          r = x + step * 0.338
        g.surface = surface.concrete
        g.quad(
          [l, y - 0.92, z + 0.037],
          [r, y - 0.92, z + 0.037],
          [r, y - 0.96, z + 0.31],
          [l, y - 0.96, z + 0.31],
          bone
        )
        g.surface = surface.canvas
        g.panel(x, y - 1.024, z + 0.31, step * 0.676, 0.134, runoff, ivory)
      }
    }
    if (j % 4 === 0) {
      g.surface = surface.concrete
      g.box(x - step * 0.48, 4.17 + (n * h) / 2, z + 0.19, 0.37, n * h, 0.55, trim)
      if (near) g.box(x - step * 0.42, 4.17 + (n * h) / 2, z + 0.29, 0.11, n * h, 0.21, bone)
      g.surface = surface.canvas
    }
    if (!near && j % 2) continue
    g.panel(x, 1.96, z + 0.13, step - 0.22, 2.92, j % 4 ? ashlar : ironwork, ink)
  }
}

function dryingLine(g: Batch, x: number, y: number, z: number, w: number, rng: () => number) {
  const l = x - w * 0.44,
    r = x + w * 0.44
  const height = (t: number) => y + 2.21 - 0.48 * t * (1 - t)
  g.strut([l, height(0), z], [x, height(0.5), z], 0.012, slate)
  g.strut([x, height(0.5), z], [r, height(1), z], 0.012, slate)
  const n = Math.min(5, Math.floor(w * 0.76))
  const cotton = [0xabb9b8, 0xe8d7af, 0xb68279, 0x628697, 0xdac6a0]
  g.surface = surface.fabric
  for (let j = 0; j < n; j++) {
    const t = (j + 0.5) / n,
      u = l + t * (r - l),
      a = 0.29 + rng() * 0.19
    const base = height(t),
      h = 0.58 + rng() * 0.54,
      ink = cotton[Math.floor(rng() * cotton.length)]
    g.quad(
      [u - a + 0.09, base - h, z + 0.13],
      [u + a + 0.045, base - h + 0.014, z + 0.059],
      [u + a, base, z],
      [u - a, base, z],
      ink,
      j % 3 === 2 ? linen : undefined
    )
  }
  g.surface = surface.canvas
}

function balcony(
  g: Batch,
  u: number,
  z: number,
  width: number,
  n: number,
  h: number,
  trim: number,
  seed: number,
  near: boolean,
  occupied = false
) {
  const rng = random(seed)
  for (let i = 0; i < n; i++) {
    const floor = 4.24 + i * h
    g.quad(
      [u - width / 2, floor, z],
      [u + width / 2, floor, z],
      [u + width / 2, floor, z + 1.55],
      [u - width / 2, floor, z + 1.55],
      bone,
      undefined,
      0.54
    )
    const slatePanel = (i + seed) % 7 === 0
    const sections = occupied && near ? Math.ceil(width / (slatePanel ? 2.54 : 4.7)) : 1
    for (let j = 0; j < sections; j++) {
      g.panel(
        u + width * ((j + 0.5) / sections - 0.5),
        floor + 0.51,
        z + 1.51,
        width / sections,
        1.02,
        slatePanel ? ironwork : spandrel,
        slatePanel ? 0xd4c0ac : i % 3 === 0 ? 0xd3c2a8 : trim
      )
    }
    g.panel(u, floor + 0.036, z + 1.56, width, 0.18, undefined, marble)
    if (near) g.panel(u, floor + 1.08, z + 1.57, width, 0.11, undefined, bronzeTrim)
    if (occupied) {
      households(g, u, floor, z + 1.54, width - 0.26, h, rng, i === n - 1, near)
      continue
    }
    if (!near) continue
    if (rng() < 0.16) dryingLine(g, u, floor, z + 1.37, width, rng)
    else if (rng() < 0.24) {
      const x = u + (rng() - 0.5) * (width - 2.14)
      g.panel(
        x,
        floor + 0.74,
        z + 1.61,
        1.06,
        1.02,
        rng() > 0.57 ? linen : awning,
        rng() > 0.4 ? 0xf9dfbb : 0xb6b8bf
      )
    }
    if (rng() < 0.12) {
      g.box(u + 0.36, floor + 1.19, z + 1.26, 1.48, 0.24, 0.31, 0x7d4134, true)
      for (let j = -2; j <= 2; j++) {
        const x = u + 0.36 + j * 0.26
        g.strut([x, floor + 1.21, z + 1.26], [x + 0.084, floor + 1.43 + rng() * 0.21, z + 1.32], 0.048, 0x60643a)
      }
    }
  }
  const was = g.surface
  g.surface = surface.concrete
  for (const s of [-1, 1]) g.box(u + s * width * 0.5, 4.21 + h * n * 0.5, z + 0.75, 0.26, h * n, 1.54, ivory, true)
  g.surface = was
}

export function apartment(g: Batch, b: House, near: boolean) {
  const { p, floors: n, units: cols, form, seed, trade, front } = b
  const w = cols * tileWidth,
    d = form === 'turn' ? 21.96 : form === 'link' ? 12.61 : 16.42
  const step = form === 'court' ? 3.19 : 3.06,
    h = 4.26 + n * step
  const [ink, trim] = finishes[seed % finishes.length]
  face(g, p)
  g.surface = surface.canvas
  g.solid(0, 0, w, d, h)
  g.pool(0, 1.92, w * 1.54, d + 21)
  g.box(0, 2.11, 0, w, 4.22, d, form === 'link' ? trim : glass)
  g.surface = form === 'slab' && seed % 3 === 0 ? surface.stucco : skins[form]
  g.box(0, 4.25 + (h - 4.25) * 0.5, 0, w, h - 4.25, d, ink)
  g.surface = surface.concrete
  g.box(0, h + 0.16, 0, w + 1.21, 0.43, d + 1.43, bone, true)
  g.box(0, h + 0.56, 0, w + 0.78, 0.39, d + 0.99, trim)
  const out = seed % 2 ? -1 : 1
  g.box(w * 0.19 * out, h + 1.71, 0, w * 0.32, 2.08, d * 0.59, 0x797267)
  g.box(w * 0.19 * out, h + 2.94, 0, w * 0.32 + 0.51, 0.29, d * 0.59 + 0.63, marble, true)
  g.surface = surface.canvas
  aerial(g, w * 0.21 * out, 0, h + 2.97, near)
  if (near && w > 30) {
    aerial(g, -w * 0.31 * out, 2.31, h + 0.71, near)
    for (let k = -2; k <= 2; k++) g.box(2.37 * k - w * 0.16 * out, h + 0.94, -d * 0.34, 0.58, 0.94, 0.7, slate)
  }
  arcade(g, w, d / 2, trade, trim, seed, near, front)
  ordinaryFace(g, w, d / 2, cols, n, step, ink, trim, seed, near)
  if (form === 'court') {
    // A continuous pale ribbon crosses the formal frontages by the Sala.
    g.surface = surface.concrete
    for (let i = 1; i <= n; i++) g.box(0, 4.21 + i * step, d / 2 + 0.36, w + 0.42, 0.36, 1.27, marble, true)
    g.surface = surface.canvas
    for (const s of [-1, 1])
      balcony(g, s * w * 0.33, d / 2, w * 0.19, n, step, trim, seed + (s + 1) * 7, near, !!front)
  } else if (form === 'turn') {
    balcony(g, 0, d / 2, w * 0.69, n, step, trim, seed, near)
    g.surface = surface.concrete
    g.box(w * 0.42, h * 0.5, d / 2 + 0.34, 1.61, h, 0.81, ivory)
  } else {
    const length = form === 'link' ? 2 : 3
    for (let i = 0; i < length; i++) {
      const u = w * ((i + 0.5) / length - 0.5)
      balcony(g, u, d / 2, (w / length) * 0.57, n, step, trim, seed + i, near, !!front)
    }
  }
  face(g, p, 0, 0, pi)
  ordinaryFace(g, w, d / 2, cols, n, step, ink, trim, seed + 21, near)
  if (near && front) stairDoors(g, w, d / 2, cols, trim)
  for (const s of [-1, 1]) {
    face(g, p, 0, 0, (s * pi) / 2)
    const edge = w * 0.5
    if (form === 'turn') {
      ordinaryFace(g, d, edge, 5, n, step, ink, trim, seed + 11, near)
      balcony(g, 0, edge, d * 0.57, n, step, trim, seed + 13, near)
    } else {
      const k = seed % 2 ? 1 : -1
      g.panel(k * d * 0.25, h * 0.5, edge + 0.11, d * 0.38, h, ashlar, ink)
      g.surface = surface.stucco
      g.box(-k * d * 0.19, h * 0.5, edge + 0.17, 3.81, h, 0.43, trim)
      g.surface = surface.canvas
      for (let j = 0; j < n; j++) {
        const y = 5.74 + j * step
        const x = -k * d * 0.19
        casement(g, x, y, edge + 0.46, 2.04, 2.04, seed + j, true, roomFinish(seed + j, x, y, 2.04))
        if (near && j % 3 === 1) g.panel(k * d * 0.23, y, edge + 0.17, 2.14, 2.11, relief)
      }
    }
    if (near) {
      g.surface = surface.terrazzo
      g.box(0, 0.52, edge + 0.27, d, 0.97, 0.56, bronzeTrim)
      const pipe = d * 0.42
      g.surface = surface.metal
      g.box(pipe, h * 0.5 + 0.15, edge + 0.28, 0.145, h - 0.3, 0.14, slate)
      g.strut([pipe, 0.41, edge + 0.28], [pipe, 0.194, edge + 0.678], 0.086, slate)
      for (let j = 1; j <= n; j += 2) g.box(pipe, 2.41 + j * step, edge + 0.267, 0.226, 0.139, 0.31, bone)
      g.surface = surface.render
      g.panel(pipe - 0.29, h * 0.5, edge + 0.043, 0.86, h, runoff, ink)
      for (let j = 0; j < 4; j++) {
        const x = -d * 0.24 + j * 0.311
        g.box(x, 1.77, edge + 0.144, 0.091, 0.77, 0.24, slate)
      }
      g.surface = surface.canvas
    }
  }
}

function university(g: Batch, near: boolean) {
  const p = site(3, 104, 896, pi)
  face(g, p)
  g.surface = surface.marble
  plinth(g, 114, 19, 32, ivory, near)
  for (const a of [0, 1, 2, 3]) {
    face(g, p, 0, 0, (a * pi) / 2)
    const n = a % 2 ? 7 : 25,
      z = a % 2 ? 57 : 16
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) * 0.5) * 4.41
      for (let j = 0; j < 3; j++) {
        const y = 3.56 + j * 5.79
        casement(g, x, y, z + 0.13, 2.18, 3.94, i * 7 + j)
        if (near) g.box(x, y - 2.04, z + 0.24, 2.4, 0.21, 0.6, bone, true)
      }
      if (near) vault(g, x, 4.39, z + 0.64, 1.21, 6.42, 0.51, ivory, true)
    }
    g.box(0, 6.57, z + 0.41, n * 4.41 + 1.4, 0.41, 1.13, bone, true)
    g.box(0, 18.19, z + 0.47, n * 4.41 + 1.4, 0.91, 1.21, marble, true)
  }
  face(g, p)
  stairs(g, 39.67, 16, 6, 6.2)
  for (let i = -4; i <= 4; i++) {
    const x = i * 4.23
    g.solid(x, 20.44, 0.95, 0.95, 17.35)
    turned(
      g,
      x,
      20.44,
      [
        [0.83, 0.8],
        [2.15, 0.84],
        [2.26, 0.59],
        [17.04, 0.55],
        [17.36, 0.74],
      ],
      marble,
      near ? 10 : 6
    )
    g.box(x, 17.54, 20.44, 1.63, 0.43, 1.61, ivory)
    if (near && Math.abs(i) < 3) portal(g, x, 3.02, 16.51, 2.41, 4.24)
  }
  g.box(0, 18.81, 18.92, 36.98, 2.48, 6.21, bone, true)
  g.box(0, 20.06, 18.92, 37.89, 0.34, 6.71, ivory, true)
  lettering(g, 'UNIVERSITATEA', 0, 18.89, 22.17, 1.43, bronzeTrim)
  const peak: Vec = [0, 24.78, 22.17]
  g.quad([-18.74, 20.11, 22.17], [18.74, 20.11, 22.17], peak, peak, ivory)
  for (const s of [-1, 1]) {
    g.strut([s * 18.81, 20.1, 22.23], peak, 0.26, bone)
    g.quad([s * 18.81, 20.1, 22.23], peak, [0, 24.78, 7.36], [s * 18.81, 20.1, 7.36], slate)
    const x = 48.22 * s
    g.box(x, 19.94, 0, 14.01, 2.62, 28, ivory)
    g.box(x, 21.23, 0, 14.61, 0.64, 28.33, bone, true)
  }
}

export function residences(build: Architecture, apartments: Architecture = build) {
  build('Universitatea din București / portic', university, 88)
  const blocks = new Map<string, House[]>()
  function house(
    side: number,
    u: number,
    d: number,
    floors: number,
    units: number,
    form: Shape = 'slab',
    angle = 0,
    title?: string,
    front?: Front
  ) {
    const id = side + ' / ' + Math.floor((u + 400) / 200) + ' / ' + (d < 984 ? 1 : 2)
    const seed = Math.abs(Math.floor(u * 17 + d * 29 + side * 11 + floors))
    let list = blocks.get(id)
    if (!list) blocks.set(id, (list = []))
    list.push({
      p: site(side, u, d, angle),
      floors,
      units,
      form,
      seed,
      trade: title ?? shops[seed % shops.length],
      front,
    })
  }
  // The press district: a ribbon of workers’ flats, bookshop and tower.
  house(0, -300, 869, 6, 22, 'slab', 0, 'ROMARTA')
  house(0, -340, 943, 10, 6, 'turn', pi, 'CEC')
  house(0, -277, 944, 5, 14, 'link', pi, 'PÎINE', 'bread')
  house(0, 277, 869, 7, 15, 'slab', 0, 'LIBRĂRIE')
  house(0, 352, 881, 9, 6, 'turn')
  house(0, 300, 942, 4, 22, 'court', pi, 'TELEFOANE')
  house(0, 298, 1028, 7, 21, 'court', 0, 'TIPOGRAFIA')
  house(0, 259, 1141, 9, 8, 'slab', pi)
  house(0, 332, 1143, 5, 12, 'link', pi, 'CEAINĂRIE')
  // Câmpineanu, where a taller point block punctuates the arcaded frontage.
  house(1, 336, 942, 18, 6, 'turn', pi, 'FARMACIE')
  house(1, 263, 942, 10, 14, 'court', pi, 'RESTAURANT')
  house(1, 295, 867, 9, 24, 'court', 0, 'CINEMA')
  for (const s of [-1, 1]) {
    house(1, s * 101, 946, 9, 25, 'court', pi, s < 0 ? 'GALERII' : 'ROMARTA')
    house(1, s * 142, 869, s < 0 ? 6 : 8, 7, 'turn')
    house(1, s * 64, 867, 5, 11, 'link')
  }
  house(1, -301, 943, 5, 25, 'court', pi, 'MUZICA', 'records')
  house(1, -279, 870, 4, 14, 'slab', 0.08, 'FOTO')
  house(1, -349, 871, 6, 6, 'turn')
  house(1, -297, 1155, 5, 21, 'court', pi, 'LUCEAFĂRUL')
  // The south avenue opens out to the market hall, then gives way to fields.
  for (const u of [-100, 100, 300]) {
    house(2, u + 16, 864, u < 0 ? 4 : 8, 17, 'slab')
    house(2, u - 44, 868, u < 0 ? 3 : 6, 6, 'turn')
    house(
      2,
      u,
      943,
      u < 0 ? 5 : 9,
      23,
      u === 100 ? 'court' : 'slab',
      pi,
      u === 100 ? 'COMERȚ' : 'ALIMENTARA',
      u < 0 ? 'grocer' : undefined
    )
  }
  // The east side has a real parade of shops on the block facing the hotel.
  // Leave x=935..969 clear behind that street edge all along the storefront.
  house(3, -101, 865, 7, 18, 'court', 0, 'BUCUREȘTI')
  house(3, 101, 942, 6, 17, 'link', pi, 'BIBLIOTECĂ', 'books')
  for (const u of [-300, 300]) {
    const s = Math.sign(u)
    house(3, u, 868, 7, 20, 'link')
    house(3, u + s * 41, 942, 12, 6, 'turn', pi, 'CEC')
    house(3, u - s * 30, 947, 5, 13, 'slab', pi)
    house(3, u, 1026, 6, 21, 'slab', 0, u < 0 ? 'RESTAURANT' : 'POȘTA')
    // The south block gives its back row to the football ground.
    if (s > 0) continue
    house(3, u + s * 26, 1145, 10, 8, 'slab', pi)
    house(3, u - s * 35, 1143, 6, 10, 'link', pi)
  }
  for (const [id, list] of blocks) {
    apartments(
      'Bulevard / ' + id,
      (g, near) => {
        for (const b of list) apartment(g, b, near)
      },
      53
    )
  }
}
