import type { Object3D } from 'three'
import { Batch, surface, type Vec } from './batch.ts'
import type { Tile } from './atlas.ts'

export const black = 0x202129,
  cream = 0xf1dfb8,
  grey = 0x858d87,
  crimson = 0xaf1f19,
  timber = 0x76452b,
  gold = 0xffb827
export const tau = Math.PI * 2

/** Static structure, near detail, moving mechanism and alternate state use
 * the same atlas. Only the mechanism's coordinates are relative to its pivot. */
export type Stand = (
  body: Batch,
  detail: Batch,
  motion: Batch,
  lit: Batch
) => {
  glow: Vec[]
  color: number
  pose: (machine: Object3D, time: number, running: boolean, on: boolean, close: boolean) => void
}

export function print(
  g: Batch,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  tile: Tile,
  backlit: boolean | 'soft' = false
) {
  const prior = g.surface
  g.surface = backlit ? surface.light : surface.canvas
  g.panel(x, y, z, w, h, tile, backlit === 'soft' ? 0x99978c : backlit ? 0xd7d7d7 : 0xffffff)
  g.surface = prior
}

export function plaque(
  g: Batch,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  tile: Tile,
  backlit: boolean | 'soft' = false
) {
  g.box(x, y, z, w + 0.035, h + 0.035, 0.054, black, true)
  print(g, x, y, z + 0.03, w, h, tile, backlit)
}

export function fascia(g: Batch, tile: Tile, y: number, z: number, tint: number) {
  g.surface = surface.metal
  g.box(0, y, z - 0.076, 2.51, 0.558, 0.14, tint, true)
  g.box(0, y + 0.282, z - 0.08, 2.56, 0.028, 0.208, grey, true)
  print(g, 0, y, z, 2.45, 0.508, tile, true)
  for (const s of [-1, 1]) {
    g.frame(s * 1.217, 0, (s * Math.PI) / 2)
    plaque(g, 0, y, 0, 1.115, 0.245, tile, true)
  }
  g.frame()
}

/** Revolve a radius and offset profile. The profile runs along the chosen
 * axis. Adjacent equal offsets make flanges, washers and end caps. */
export function turn(
  g: Batch,
  x: number,
  y: number,
  z: number,
  axis: 'x' | 'y' | 'z',
  color: number,
  profile: number[][],
  n = 10
) {
  const at = (i: number, j: number): Vec => {
    const [r, t] = profile[j]
    const u = Math.sin((i * tau) / n) * r,
      v = Math.cos((i * tau) / n) * r
    if (axis === 'x') return [x + t, y - u, z + v]
    if (axis === 'y') return [x + u, y + t, z + v]
    return [x + u, y - v, z + t]
  }
  for (let i = 0; i < n; i++)
    for (let j = 1; j < profile.length; j++) {
      g.quad(
        at(i, j - 1),
        at(i + 1, j - 1),
        at(i + 1, j),
        at(i, j),
        color,
        undefined,
        0.8 + 0.17 * Math.sin((i * tau) / n + 1.3)
      )
    }
}

export function cord(g: Batch, a: Vec, b: Vec, drop: number, r = 0.012, col = black) {
  let p = a
  for (let i = 1; i <= 8; i++) {
    const t = i / 8
    const q: Vec = [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t - 4 * t * (1 - t) * drop,
      a[2] + (b[2] - a[2]) * t,
    ]
    g.strut(p, q, r, col)
    p = q
  }
}

export function equipmentFoot(g: Batch) {
  g.surface = surface.metal
  g.box(0, 0.088, 0, 2.44, 0.176, 1.22, 0x444444)
  g.box(0, 0.183, 0, 2.48, 0.028, 1.25, grey)
}

export function shade(g: Batch, x: number, y: number, z: number, color: number) {
  g.surface = surface.metal
  turn(
    g,
    x,
    y,
    z,
    'y',
    black,
    [
      [0.146, 0],
      [0.15, 0.034],
      [0.053, 0.145],
      [0.05, 0.184],
      [0, 0.184],
    ],
    12
  )
  g.surface = surface.light
  turn(
    g,
    x,
    y,
    z,
    'y',
    color,
    [
      [0, -0.041],
      [0.064, -0.037],
      [0.084, -0.009],
      [0.136, 0],
    ],
    12
  )
  g.surface = surface.metal
}
