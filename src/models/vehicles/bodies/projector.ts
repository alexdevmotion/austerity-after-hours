import * as T from 'three'
import { coats } from '../coats.ts'
import type { Layer } from './skin.ts'

/** Turn a point of the skin into the picture: 0 to 1 across and up. */
export type Map2 = (x: number, y: number, z: number) => [number, number]
export type Facing = 'left' | 'right' | 'front' | 'rear' | 'top'
const axes: Record<Facing, [number, number, number]> = {
  left: [-1, 0, 0],
  right: [1, 0, 0],
  front: [0, 0, -1],
  rear: [0, 0, 1],
  top: [0, 1, 0],
}
/** Cut out of the skin itself, so it follows every crease and shut line. */
export type Patch = {
  position: number[]
  normal: number[]
  /** Across, up, and the light that reaches the skin there. */
  at: number[]
  index: number[]
}
type Corner = [number, number, number, number, number, number, number, number, number]
const square: [number, number, number][] = [
  [1, 0, 0],
  [-1, 0, 1],
  [0, 1, 0],
  [0, -1, 1],
]
const disc: [number, number, number][] = Array.from({ length: 28 }, (_, i) => {
  const a = (i / 28) * Math.PI * 2
  return [-Math.cos(a), -Math.sin(a), 0.5 + 0.5 * (Math.cos(a) + Math.sin(a))]
})
const painted = (finish: number) => finish >= coats.paint.finish - 0.07 && finish <= coats.paint2.finish + 0.07

export type Cut = {
  map: Map2
  round?: boolean
  /** Distance in front of the skin, in metres. */
  lift?: number
  /** Longest edge that may span a curved map. */
  grain?: number
}
export type Surface = 'paint' | 'glass' | 'canvas'
const made: Record<Surface, (finish: number) => boolean> = {
  paint: painted,
  glass: (finish) => Math.abs(finish - coats.glass.finish) < 0.01,
  canvas: (finish) => Math.abs(finish - coats.canvas.finish) < 0.01,
}

/** The triangles that can take a picture from one direction. Keep the result:
 * a livery cuts many pieces out of the same few hundred triangles. */
export function skinOf({ index, ...layer }: Layer, facing: Facing, on: Surface = 'paint'): Layer {
  const { position, normal, finish } = layer,
    [ax, ay, az] = axes[facing],
    is = made[on]
  const kept: number[] = []
  for (let t = 0; t < index.length; t += 3) {
    let slope = 0,
      out = 0,
      ok = true
    for (let k = 0; k < 3; k++) {
      const i = index[t + k]
      ok &&= is(finish[i])
      slope += normal[i * 3] * ax + normal[i * 3 + 1] * ay + normal[i * 3 + 2] * az
      out += position[i * 3] * ax
    }
    // The lining of the far door faces the same way as the near door.
    if (ok && slope > 1.05 && (!ax || out > 0.9)) kept.push(index[t], index[t + 1], index[t + 2])
  }
  return { ...layer, index: kept }
}

export function project(skin: Layer, cut: Cut): Patch {
  const { map, round = false, lift = 0.003, grain = Infinity } = cut
  const planes = round ? disc : square
  const out: Patch = { position: [], normal: [], at: [], index: [] }
  const emit = (corners: Corner[]) => {
    let polygon = corners
    for (const [a, b, c] of planes) {
      const next: Corner[] = []
      for (let i = 0; i < polygon.length; i++) {
        const p = polygon[i],
          q = polygon[(i + 1) % polygon.length]
        const dp = a * p[6] + b * p[7] + c,
          dq = a * q[6] + b * q[7] + c
        if (dp >= 0) next.push(p)
        if (dp >= 0 !== dq >= 0) {
          const t = dp / (dp - dq)
          next.push(p.map((v, k) => v + (q[k] - v) * t) as Corner)
        }
      }
      polygon = next
      if (polygon.length < 3) return
    }
    const first = out.position.length / 3
    for (const [x, y, z, nx, ny, nz, u, v, open] of polygon) {
      const l = lift / Math.max(1e-6, Math.hypot(nx, ny, nz))
      out.position.push(x + nx * l, y + ny * l, z + nz * l)
      out.normal.push(nx, ny, nz)
      out.at.push(u, v, open)
    }
    for (let i = 2; i < polygon.length; i++) out.index.push(first, first + i - 1, first + i)
  }
  const split = (p: Corner, q: Corner, r: Corner, depth: number) => {
    const long = Math.max(
      Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]),
      Math.hypot(q[0] - r[0], q[1] - r[1], q[2] - r[2]),
      Math.hypot(r[0] - p[0], r[1] - p[1], r[2] - p[2])
    )
    if (long <= grain || !depth) return emit([p, q, r])
    const half = (a: Corner, b: Corner) => {
      const m = a.map((v, k) => (v + b[k]) / 2) as Corner
      ;[m[6], m[7]] = map(m[0], m[1], m[2])
      return m
    }
    const a = half(p, q),
      b = half(q, r),
      c = half(r, p)
    split(p, a, c, depth - 1)
    split(a, q, b, depth - 1)
    split(c, b, r, depth - 1)
    split(a, b, c, depth - 1)
  }
  const { position, normal, color, index } = skin
  const corner = (i: number): Corner => {
    const x = position[i * 3],
      y = position[i * 3 + 1],
      z = position[i * 3 + 2]
    return [x, y, z, normal[i * 3], normal[i * 3 + 1], normal[i * 3 + 2], ...map(x, y, z), color[i * 3 + 1]]
  }
  for (let t = 0; t < index.length; t += 3) {
    const p = corner(index[t]),
      q = corner(index[t + 1]),
      r = corner(index[t + 2])
    if (Math.max(p[6], q[6], r[6]) < -0.5 || Math.min(p[6], q[6], r[6]) > 1.5) continue
    if (Math.max(p[7], q[7], r[7]) < -1 || Math.min(p[7], q[7], r[7]) > 2) continue
    split(p, q, r, 4)
  }
  return out
}

/** A coat of enamel in the shape of the patch, for the opaque draw. */
export function tinted({ position, normal, at, index }: Patch, color: number, finish = 0.27): Layer | undefined {
  if (!index.length) return
  const c = new T.Color(color),
    count = position.length / 3
  const tint = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) tint.set([c.r * at[i * 3 + 2], c.g * at[i * 3 + 2], c.b * at[i * 3 + 2]], i * 3)
  return { position, normal, color: tint, finish: new Float32Array(count).fill(finish), part: 0, index }
}

/** Highest painted point over a spot, for things that stand on the car. */
export function heightAt(layers: readonly Layer[], x: number, z: number) {
  let best = -Infinity
  for (const { position: p, finish, index } of layers)
    for (let t = 0; t < index.length; t += 3) {
      const a = index[t] * 3,
        b = index[t + 1] * 3,
        c = index[t + 2] * 3
      if (!painted(finish[index[t]])) continue
      const det = (p[b + 2] - p[c + 2]) * (p[a] - p[c]) + (p[c] - p[b]) * (p[a + 2] - p[c + 2])
      if (Math.abs(det) < 1e-9) continue
      const u = ((p[b + 2] - p[c + 2]) * (x - p[c]) + (p[c] - p[b]) * (z - p[c + 2])) / det,
        v = ((p[c + 2] - p[a + 2]) * (x - p[c]) + (p[a] - p[c]) * (z - p[c + 2])) / det
      if (u < 0 || v < 0 || u + v > 1) continue
      best = Math.max(best, u * p[a + 1] + v * p[b + 1] + (1 - u - v) * p[c + 1])
    }
  return best
}

const middle = (coats.paint.finish + coats.paint2.finish) / 2,
  reach = (coats.paint2.finish - coats.paint.finish) / 2
/** Give part of the car its second colour. `inside` is a distance in metres,
 * positive where paint2 goes. The shader finds the edge within a triangle. */
export function repaint(
  layer: Layer | undefined,
  inside: (x: number, y: number, z: number, part: number) => number
) {
  if (!layer) return
  const { position: p, finish, part } = layer
  const next = Float32Array.from(finish)
  for (let i = 0; i < next.length; i++)
    if (painted(next[i])) {
      const d = inside(p[i * 3], p[i * 3 + 1], p[i * 3 + 2], typeof part === 'number' ? part : part[i])
      next[i] = middle + Math.max(-reach, Math.min(reach, d * 0.12))
    }
  return { ...layer, finish: next }
}
