import * as T from 'three'
import { Batch } from '../../../city/batch.ts'

interface Source {
  x: number
  y: number
  z: number
  falloff: number
  strength: number
  floor: number
}

const sources = new WeakMap<Batch, Source[]>()

/** Place the light with the fixture, using the very same rotated frame. */
export function halo(g: Batch, x: number, y: number, z: number, radius: number, strength: number, floor = 0) {
  const [u, h, v] = g.point(x, y, z)
  let list = sources.get(g)
  if (!list) sources.set(g, (list = []))
  list.push({ x: u, y: h, z: v, falloff: 1 / (radius * radius), strength, floor })
}

export function lanterns(batches: Batch[], glow?: Batch) {
  const lights = batches.flatMap((g) => sources.get(g) ?? [])
  for (const { x, z, floor: r } of lights) {
    if (!r || !glow) continue
    glow.quad(
      [x - r, 0, z + r],
      [x + r, 0, z + r],
      [x + r, 0, z - r],
      [x - r, 0, z - r],
      r > 4 ? 0xf9aa5c : 0xc67836,
      [0, 0, 4096, 4096]
    )
  }
  return lights
}

/** Bake the nearest shades into the unused alpha of each opaque vertex.
 * The warm light then follows dusk with no runtime lights or texture lookups.
 * Never touch opacity in the atlas, where geraniums have cut-out silhouettes. */
export function bake(geo: T.BufferGeometry, lights: Source[]) {
  if (!lights.length) return
  const position = geo.getAttribute('position').array
  const old = geo.getAttribute('color')
  const rgba = new T.Float16BufferAttribute(old.count * 4, 4)
  for (let i = 0; i < old.count; i++) {
    const u = i * 3,
      v = i * 4
    rgba.array[v] = old.array[u]
    rgba.array[v + 1] = old.array[u + 1]
    rgba.array[v + 2] = old.array[u + 2]
    const x = position[u],
      y = position[u + 1],
      z = position[u + 2]
    let light = 0
    for (let k = 0; k < lights.length; k++) {
      const source = lights[k]
      const dx = x - source.x,
        dy = y - source.y,
        dz = z - source.z
      const p = 1 - (dx * dx + dy * dy + dz * dz) * source.falloff
      if (p > 0) light += p * p * source.strength
    }
    rgba.array[v + 3] = T.DataUtils.toHalfFloat(Math.min(1.38, light))
  }
  geo.setAttribute('color', rgba)
}
