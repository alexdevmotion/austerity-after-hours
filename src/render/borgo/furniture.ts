import type * as T from 'three'
import {
  borgoDepth,
  borgoElevation,
  borgoLine,
  bridge,
  castleLine,
  castleLength,
  crest,
  strait,
} from '../../borgo/terrain.ts'
import type { Chain } from '../../carpati/terrain/chain.ts'
import { Batch, surface, type Vec } from '../../city/batch.ts'
import type { Box } from '../../world.ts'

/** A batch and the distance beyond its own edge at which it disappears. */
export type Piece = { batch: Batch; name: string; reach: number; shadow?: boolean }
/** Where every fixture of the corner is drawn and made solid. */
export type Yard = {
  solids: Box[]
  overhangs: T.Box3[]
  pieces: Piece[]
  batch(name: string, reach: number, shadow?: boolean): Batch
}
export function yard(solids: Box[], overhangs: T.Box3[]): Yard {
  const pieces: Piece[] = []
  return {
    solids,
    overhangs,
    pieces,
    batch(name, reach, shadow = true) {
      const batch = new Batch(undefined, solids, overhangs)
      pieces.push({ batch, name, reach, shadow })
      return batch
    },
  }
}

export const paint = {
  white: 0xe9e4d6,
  black: 0x1b1d1c,
  red: 0xb3261c,
  steel: 0x6d7674,
  oak: 0x6b5038,
  grey: 0x7d7467,
  dark: 0x3d2f24,
  tar: 0x2a241f,
  lime: 0xd8d0bd,
  concrete: 0x8f8d84,
}

/** Metres along the centreline, across it, and above the road. */
export function onLine(line: Chain, s: number, r: number, h: number): Vec {
  const p = line.at(s, r)
  return [p.x, p.y + h, p.z]
}
/** A square bar between two stations of a line. */
export function bar(
  g: Batch,
  line: Chain,
  a: number,
  b: number,
  r: number,
  h: number,
  w: number,
  d: number,
  tint: number
) {
  const l = r - w / 2,
    t = r + w / 2,
    low = h - d / 2,
    high = h + d / 2
  const A = [l, l, t, t].map((x, i) => onLine(line, a, x, i === 1 || i === 2 ? high : low)),
    B = [l, l, t, t].map((x, i) => onLine(line, b, x, i === 1 || i === 2 ? high : low))
  g.quad(A[0], B[0], B[1], A[1], tint, undefined, 0.74)
  g.quad(A[1], B[1], B[2], A[2], tint)
  g.quad(A[2], B[2], B[3], A[3], tint, undefined, 0.6)
  g.quad(A[0], A[1], A[2], A[3], tint, undefined, 0.6)
  g.quad(B[3], B[2], B[1], B[0], tint, undefined, 0.6)
}
function fence(
  solids: Box[],
  line: Chain,
  a: number,
  b: number,
  r: number,
  height: number,
  kind: string,
  w = 0.3
) {
  const p = line.at(a, r),
    q = line.at(b, r)
  solids.push({
    x: (p.x + q.x) / 2,
    z: (p.z + q.z) / 2,
    w,
    d: Math.hypot(p.x - q.x, p.z - q.z) + 0.2,
    yaw: Math.atan2(p.x - q.x, p.z - q.z),
    height,
    kind,
  })
}

/** Water beside the road, or a real drop on the outside of a bend. */
function drop(line: Chain, s: number, side: number, half: number) {
  const p = line.at(s, side * (half + 5.4))
  if (borgoDepth(p.x, p.z) > -1) return true
  const q = line.at(s, side * (half + 8.5))
  const fall = Math.max(p.y - borgoElevation(p.x, p.z) + 1, p.y - borgoElevation(q.x, q.z))
  if (fall < 2.9) return false
  // Yaw grows to the left, so the outside of a left bend is on the right.
  return bend(line, s) * side > 1 / 190 || fall > 7
}
function bend(line: Chain, s: number) {
  const a = line.at(s - 8).yaw,
    b = line.at(s + 8).yaw
  return Math.atan2(Math.sin(b - a), Math.cos(b - a)) / 16
}

const nearBridge = (s: number, margin: number) => Math.abs(s - bridge.s) < bridge.half + margin
const deckEnd = strait.end - 400

/** Red and white boards round the outside of bends above a drop, black and
 * white posts along the rest. Drivers in fog steer by nothing else. */
export function lineside(site: Yard) {
  // `chord` counts the steps one wall may span before it would cut the bend.
  const spans: { line: Chain; from: number; to: number; r: number; half: number; chord: number }[] = [
    { line: borgoLine, from: deckEnd + 4, to: borgoLine.length - 26, r: 6.35, half: 5.6, chord: 2 },
    { line: castleLine, from: 12, to: castleLength - 34, r: 4.15, half: 3.4, chord: 1 },
  ]
  const step = 4
  for (const { line, from, to, r, half, chord } of spans) {
    for (let start = from; start < to; start += 460) {
      const g = site.batch('Parapeți și borne', 260),
        fine = site.batch('Catadioptri', 90, false)
      const end = Math.min(start + 460, to)
      for (const side of [-1, 1]) {
        let run = 0
        for (let s = start; s < end - step; s += step) {
          const mid = s + step / 2
          const crossing = line === borgoLine && (nearBridge(mid, 1) || Math.abs(mid - crest.s) < 9)
          const wanted = !crossing && (drop(line, mid, side, half) || drop(line, mid - step, side, half))
          const at = side * r
          if (!wanted) {
            run = 0
            const every = line === borgoLine ? 24 : 32
            if (!crossing && Math.floor(s / step) % (every / step) === (side > 0 ? 0 : 1))
              post(g, fine, line, s, at, side)
            continue
          }
          const i = Math.floor(s / step)
          for (const h of [0.42, 0.79])
            for (let k = 0; k < 2; k++)
              bar(
                g,
                line,
                s + k * 2,
                s + k * 2 + 2,
                at,
                h,
                0.07,
                0.19,
                (i * 2 + k + (h > 0.6 ? 1 : 0)) % 2 ? paint.red : paint.white
              )
          const [x, y, z] = onLine(line, s, at + 0.09 * side, 0)
          g.frame(x, z, line.at(s).yaw)
          g.box(0, y + 0.42, 0, 0.17, 1.24, 0.17, paint.white)
          g.box(0, y + 0.86, 0, 0.18, 0.2, 0.18, paint.black)
          g.box(0, y + 0.2, 0, 0.18, 0.2, 0.18, paint.black)
          g.frame()
          if (!run) for (const h of [0.42, 0.79]) bar(g, line, s - 0.8, s, at, h - 0.1, 0.07, 0.17, paint.white)
          if (run % chord === 0) {
            const last = Math.min(end - 0.2, s + chord * step)
            let stop = s
            while (stop < last && (drop(line, stop + 2, side, half) || drop(line, stop - 2, side, half)))
              stop += step
            fence(site.solids, line, s, Math.max(s + step, Math.min(stop, last)), at, 0.95, 'wood', 0.24)
          }
          run++
        }
      }
    }
  }
}
function post(g: Batch, fine: Batch, line: Chain, s: number, r: number, side: number) {
  const p = line.at(s, r)
  const y = borgoElevation(p.x, p.z)
  g.frame(p.x, p.z, p.yaw)
  g.box(0, y + 0.42, 0, 0.13, 1.02, 0.13, paint.white)
  g.box(0, y + 0.72, 0, 0.14, 0.2, 0.14, paint.black)
  g.box(0, y + 0.3, 0, 0.14, 0.16, 0.14, paint.black)
  for (const f of [-1, 1]) {
    fine.frame(p.x, p.z, p.yaw + (f > 0 ? 0 : Math.PI))
    fine.panel(0, y + 0.72, 0.073, 0.07, 0.12, undefined, side * f > 0 ? 0xd6401f : 0xf3e3a4)
  }
  fine.frame()
  g.frame()
}

/** Red chevrons on the outside of every tight bend, one set per approach. */
export function chevrons(site: Yard) {
  const g = site.batch('Panouri de curbă', 210)
  let last = -99
  for (let s = 230; s < borgoLine.length - 60; s += 3) {
    const turn = bend(borgoLine, s)
    if (Math.abs(turn) < 1 / 44 || s - last < 13 || nearBridge(s, 4)) continue
    last = s
    const side = Math.sign(turn)
    const p = borgoLine.at(s, side * 7.6)
    const y = borgoElevation(p.x, p.z)
    for (const way of [0, Math.PI]) {
      const yaw = p.yaw + way + (way ? -1 : 1) * side * 0.42
      g.frame(p.x, p.z, yaw)
      if (!way) g.box(0, y + 0.8, 0, 0.07, 1.7, 0.07, paint.steel)
      g.surface = surface.render
      g.panel(0, y + 1.42, 0.05, 0.62, 0.62, undefined, paint.white)
      // Seen from ahead the bend turns away from this verge.
      const to = way ? side : -side
      for (const v of [-1, 1])
        g.quad(
          [to * 0.2, y + 1.42, 0.056],
          [to * -0.02, y + 1.42, 0.056],
          [to * -0.24, y + 1.42 + v * 0.27, 0.056],
          [to * -0.02, y + 1.42 + v * 0.27, 0.056],
          paint.red
        )
    }
  }
}

/** The telephone line to Vatra Dornei, on whichever side has more room. */
export function telephone(site: Yard) {
  let side = -1
  const poles: { x: number; y: number; z: number; yaw: number }[] = []
  let g = site.batch('Linie telefonică', 330)
  for (let s = 196, i = 0; s < borgoLine.length - 210; s += 41, i++) {
    if (i && i % 11 === 0) g = site.batch('Linie telefonică', 330)
    if (nearBridge(s, 6) || Math.abs(s - crest.s) < 20) s += 22
    const higher = [-1, 1].map((q) => {
      const p = borgoLine.at(s, q * 10.2)
      return Math.abs(borgoElevation(p.x, p.z) - p.y)
    })
    if (higher[(side + 1) / 2] > higher[(1 - side) / 2] + 2.6) side = -side
    const p = borgoLine.at(s, side * 10.2)
    const y = borgoElevation(p.x, p.z)
    const lean = 0.05 * Math.sin(i * 2.7)
    g.frame(p.x, p.z, p.yaw)
    g.solid(0, 0, 0.3, 0.3, 6.4, 'wood')
    g.surface = surface.vertical
    const top = y + 7.5
    g.strut([0, y - 0.6, 0], [lean * 4, top, 0], 0.13, paint.oak)
    g.box(0, y + 0.55, 0, 0.27, 1.5, 0.27, paint.dark)
    g.surface = surface.wood
    for (const h of [0.35, 0.85]) {
      g.box(lean * 4, top - h, 0, 1.9, 0.1, 0.12, paint.oak, true)
      g.surface = surface.render
      for (const u of [-0.82, -0.45, 0.45, 0.82])
        g.box(lean * 4 + u, top - h + 0.13, 0, 0.07, 0.16, 0.07, 0xdfe6df)
      g.surface = surface.wood
    }
    const now = { x: p.x, y: top, z: p.z, yaw: p.yaw }
    const last = poles[poles.length - 1]
    if (last) {
      g.surface = surface.render
      for (const h of [0.2, 0.7])
        for (const u of [-0.82, 0.82]) {
          const from: Vec = [last.x + u * Math.cos(last.yaw), last.y - h, last.z - u * Math.sin(last.yaw)],
            to: Vec = [now.x + u * Math.cos(now.yaw), now.y - h, now.z - u * Math.sin(now.yaw)]
          g.frame()
          const at = (t: number): Vec => [
            from[0] + (to[0] - from[0]) * t,
            from[1] + (to[1] - from[1]) * t - 3.2 * t * (1 - t),
            from[2] + (to[2] - from[2]) * t,
          ]
          for (let k = 0; k < 5; k++) g.strut(at(k / 5), at((k + 1) / 5), 0.012, 0x2e3130)
        }
    }
    poles.push(now)
  }
}
