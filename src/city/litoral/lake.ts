import { coast } from '../../litoral.ts'
import { type Batch, surface, type Vec } from '../batch.ts'
import { art } from './paint.ts'
import { keel, lakeHulls } from './hulls.ts'
import { lakeLaunch } from './launch.ts'
import { chessBoard } from './chess.ts'
import {
  awning,
  azure,
  bed,
  bench,
  blue,
  canopy,
  cocoa,
  coral,
  lantern,
  navy,
  sand,
  table,
  white,
  yellow,
} from './props.ts'
import { slab } from './shape.ts'

export function dinghy(
  g: Batch,
  b: Batch,
  x: number,
  z: number,
  yaw: number,
  color: number,
  sail = false,
  dry = false
) {
  g.frame(x, z, yaw)
  b.frame(x, z, yaw)
  g.surface = b.surface = surface.canvas
  const lift = dry ? 0.223 : 0
  // Cut the planking at the floor and seat levels. The narrow ends of
  // a rectangular floorboard would otherwise pierce the bow and transom.
  const path = (i: number, s: number, row: number): Vec => {
    const [u, w] = keel[i],
      lip = 0.526 + 0.047 * u * u
    const y = [-0.183, 0.109, 0.409, lip][row],
      f = (y + 0.183) / (lip + 0.183)
    return [u * (0.81 + 0.19 * f), y + lift, w * s * (0.64 + 0.36 * f)]
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < keel.length - 1; i++) {
      const a = path(i, s, 3),
        c = path(i + 1, s, 3)
      for (let j = 0; j < 3; j++)
        g.quad(
          path(i, s, j),
          path(i + 1, s, j),
          path(i + 1, s, j + 1),
          path(i, s, j + 1),
          color,
          undefined,
          j === 0 ? 0.73 : 1
        )
      g.strut(a, c, 0.049, sand)
      const stripe = (j: number): Vec => {
        const top = path(j, s, 3),
          rail = path(j, s, 2)
        const f = 0.084 / (top[1] - rail[1])
        return [top[0] + (rail[0] - top[0]) * f, top[1] - 0.084, top[2] + (rail[2] - top[2]) * f + 0.011 * s]
      }
      b.strut(stripe(i), stripe(i + 1), 0.019, color === white ? blue : white)
      if (s > 0)
        for (let j = 0; j < 2; j++)
          g.quad(path(i, s, j), path(i + 1, s, j), path(i + 1, -s, j), path(i, -s, j), j ? 0xad7850 : navy)
    }
    const p = path(2, s, 3)
    b.strut(p, [p[0], p[1] + 0.137, p[2]], 0.025, navy)
    b.strut([-0.052, p[1] + 0.114, p[2]], [0.129, p[1] + 0.114, p[2]], 0.023, navy)
  }
  for (const i of [0, keel.length - 1]) {
    for (let j = 0; j < 3; j++) g.quad(path(i, -1, j), path(i, 1, j), path(i, 1, j + 1), path(i, -1, j + 1), color)
    g.strut(path(i, -1, 3), path(i, 1, 3), 0.038, sand)
  }
  for (let i = -2; i <= 2; i++)
    b.strut([-1.431, lift + 0.113, i * 0.159], [1.35, lift + 0.113, i * 0.159], 0.0035, cocoa)
  g.surface = surface.wood
  for (const [u, i] of [
    [-1.197, 1],
    [-0.124, 1],
    [1.069, 2],
  ]) {
    const a = path(i, 1, 2),
      c = path(i + 1, 1, 2)
    const edge = (x: number, s: number): Vec => [
      x,
      a[1],
      s * (a[2] + ((x - a[0]) * (c[2] - a[2])) / (c[0] - a[0]) - 0.005),
    ]
    const l = u - 0.135,
      r = u + 0.135
    g.quad(edge(l, 1), edge(r, 1), edge(r, -1), edge(l, -1), 0xbc9162)
    for (const x of [l, r]) {
      const [, y, w] = edge(x, 1)
      g.quad([x, y - 0.039, -w + 0.025], [x, y - 0.039, w - 0.025], edge(x, 1), edge(x, -1), cocoa)
    }
  }
  g.surface = surface.canvas
  const tag = (f: number, s: number): Vec => {
    const a = path(0, s, 2),
      c = path(0, s, 3)
    return [a[0] + (c[0] - a[0]) * f - 0.008, a[1] + (c[1] - a[1]) * f, a[2] * 0.698]
  }
  b.quad(tag(0.113, -1), tag(0.113, 1), tag(0.694, 1), tag(0.694, -1), white, art.boatId)
  if (dry) g.solid(0, 0, 3.951, 1.53, 0.799)
  if (!sail) {
    for (const s of [-1, 1]) {
      const y = lift + 0.447
      b.strut([-1.519, y, s * 0.217], [1.157, y, s * 0.236], 0.036, cocoa)
      b.box(1.197, y, s * 0.236, 0.634, 0.073, 0.178, white)
      b.box(1.349, y + 0.041, s * 0.236, 0.053, 0.011, 0.182, coral)
    }
    return
  }
  g.strut([0.504, 0.109, 0], [0.504, 6.796, 0], 0.051, white)
  g.strut([0.512, 1.104, 0.087], [-2.019, 1.152, 0.174], 0.045, cocoa)
  g.strut([0.504, 6.761, 0], [2.398, 0.8, 0.018], 0.022, sand)
  g.strut([0.504, 6.761, 0], [-2.13, 0.738, 0.032], 0.02, cocoa)
  const p = (n: number, s: number): Vec => {
    const t = n / 6
    return [0.491 - (1 - t) * 2.438 * s, 1.19 + t * 5.542, 0.137 + 0.286 * (1 - t) * Math.sin(t * 2.881)]
  }
  for (let i = 0; i < 6; i++) g.quad(p(i, 0), p(i, 1), p(i + 1, 1), p(i + 1, 0), i === 4 ? color : white)
  const tip: Vec = [0.623, 5.854, 0.038]
  g.quad([0.64, 1.2, 0.073], [1.982, 1.195, 0.078], tip, tip, sand)
  g.surface = surface.fabric
  const flag: Vec = [-0.421, 6.674, 0.097]
  g.quad(flag, flag, [0.484, 6.821, 0.042], [0.484, 6.461, 0.048], coral)
  g.surface = surface.canvas
}

export function sailing(g: Batch, b: Batch) {
  // The BTT postcards show small sailing dinghies on the lagoon.
  const paint = [coral, blue, azure, coral, white]
  lakeHulls.forEach(({ x, z, yaw }, i) => dinghy(g, b, x, z, yaw, paint[i], i < 3))
  dinghy(g, b, 860, 884, 1.178, yellow, false, true)
  dinghy(g, b, 866, 876, 1.178, coral, false, true)
  dinghy(g, b, 953.5, 905, 1.549, blue, false, true)
  g.frame(964, 918, -Math.PI / 2)
  b.frame(964, 918, -Math.PI / 2)
  g.box(0, 1.449, 0, 12.436, 2.902, 6.81, azure)
  g.solid(0, 0, 12.436, 6.81, 2.902)
  g.box(0, 3.006, 1.97, 13.83, 0.259, 11.31, white, true)
  g.overhang(0, 3.006, 1.97, 13.83, 0.259, 11.31)
  g.panel(0, 2.967, 7.659, 4.387, 0.773, art.boat)
  for (let i = -2; i <= 2; i++) {
    const u = i * 2.455
    g.panel(u, 1.47, 3.424, 2.226, 2.349, art.glass(i === 0 ? 3 : 2))
    if (i !== 0) {
      g.box(u, 1.459, 6.92, 0.116, 2.962, 0.121, white)
      g.solid(u, 6.92, 0.157, 0.157, 2.948)
    }
    if (i % 2 !== 0) {
      g.box(u, 0.511, 4.579, 2.176, 0.939, 0.759, cocoa)
      g.solid(u, 4.571, 2.176, 0.789, 0.947)
      b.box(u, 0.982, 4.585, 2.212, 0.127, 0.919, white)
    }
  }
  lakeLaunch(g, b)
  for (const s of [-1, 1]) {
    g.frame(963.752, 918 + 6.233 * s, s === 1 ? 0 : Math.PI)
    // Approach from either road. Arrows mark the lake side of the club.
    const u = -4.394 * s
    g.box(u, 2.658, 0.586, 2.874, 0.467, 0.104, navy, true)
    g.overhang(u, 2.658, 0.586, 2.874, 0.467, 0.104)
    g.panel(u + 0.191 * s, 2.658, 0.657, 2.363, 0.359, art.excursions)
    const tip: Vec = [u - s * 1.374, 2.664, 0.658]
    g.quad(tip, tip, [u - s * 1.081, 2.826, 0.658], [u - s * 1.081, 2.502, 0.658], yellow)
    for (let j = 0; j < 5; j++) {
      const u = (j - 2) * 0.841
      g.strut([u, 0.094, 0.091], [u + 0.66, 2.489, 0.098], 0.044, white)
      g.box(u + 0.72, 2.38, 0.096, 0.264, 0.478, 0.081, j % 2 ? coral : sand)
    }
  }
  g.frame(964, 918, Math.PI / 2)
  g.panel(0, 1.832, 3.432, 6.258, 1.234, art.boat)
  for (const s of [-1, 1]) g.panel(s * 4.908, 1.741, 3.438, 1.184, 2.273, art.poster(s > 0 ? 1 : 0))
}

export function chessGarden(g: Batch, b: Batch) {
  chessBoard(g, coast.chess)
  const { x, z } = coast.chess
  g.surface = b.surface = surface.canvas
  for (const s of [-1, 1]) {
    bench(g, x + 10.469 * s, z - 1.189, (-s * Math.PI) / 2, blue)
    bench(g, x + 10.469 * s, z + 2.831, (-s * Math.PI) / 2, blue)
    lantern(g, x + 10.662 * s, z - 5.176)
    g.frame(x + s * 12.337, z)
    bed(g, 0, 0, 1.528, 8.243)
  }
  g.frame(x - 14.03, z - 3.132)
  g.box(0, 2.357, 0, 4.575, 0.722, 0.184, white, true)
  g.panel(0, 2.357, 0.106, 4.356, 0.607, art.chess)
  for (const s of [-1, 1]) {
    g.box(1.92 * s, 1.211, 0, 0.078, 2.423, 0.078, navy)
    g.solid(1.92 * s, 0, 0.109, 0.108, 2.371)
  }
  g.overhang(0, 2.359, 0, 4.565, 0.725, 0.194)
  for (const i of [-2, -1, 0, 1, 2]) slab(g, 0, 0.036, 10 + i * 1.186, 2.626, 1.164, sand)
}

export function cafe(g: Batch, b: Batch) {
  g.frame(842.921, 913, Math.PI / 2)
  b.frame(842.921, 913, Math.PI / 2)
  g.surface = b.surface = surface.canvas
  g.box(0, 1.521, 0, 22.837, 3.039, 8.714, 0xe6bf94)
  g.solid(0, 0, 22.837, 8.714, 3.039)
  g.box(0, 3.265, 1.218, 24.229, 0.446, 12.082, white, true)
  g.overhang(0, 3.265, 1.218, 24.229, 0.446, 12.082)
  g.panel(0, 3.297, 7.274, 4.385, 0.634, art.cafe)
  for (let i = -4; i <= 4; i++) {
    const x = i * 2.461
    g.panel(x, 1.485, 4.378, 2.264, 2.723, art.glass(i === 0 ? 3 : Math.abs(i) % 3))
    if (i % 2 === 0 && i !== 0) {
      table(g, b, x, 8.865, coral)
      canopy(g, x, 8.865, 2.198, 1.738, i === 4 || i === -2 ? azure : coral)
    }
  }
  for (const s of [-1, 1]) {
    g.box(s * 10.625, 1.593, 6.676, 0.19, 3.183, 0.192, white)
    g.solid(s * 10.625, 6.676, 0.224, 0.228, 3.211)
    bed(g, s * 6.352, 6.314, 5.9, 0.699)
  }
  g.frame(842.88, 913, -Math.PI / 2)
  g.panel(0, 2.448, 4.353, 6.62, 0.995, art.cafe)
  awning(g, 0, 2.21, 4.365, 7.387, 1.26, coral)
  for (const u of [-9, -6, -3, 0, 3, 6, 9]) g.panel(u, 1.145, 4.357, 2.483, 1.81, art.glass(u === 0 ? 3 : 2))
}
