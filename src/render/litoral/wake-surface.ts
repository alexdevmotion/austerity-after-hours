import type * as T from 'three'
import { swell } from '../../litoral/waters.ts'

/** Float decals on the triangles that the camera can see. Offshore the sea
 * grid spaces columns several metres apart. The analytic wave alone can put
 * half a foam patch below a crest, or leave it hanging over the trough. */
export function wakeSurface(grid?: T.PlaneGeometry) {
  const pos = grid?.getAttribute('position')
  const count = grid ? grid.parameters.widthSegments + 1 : 0
  const mid = grid ? count * (grid.parameters.heightSegments >> 1) : 0
  const step = pos ? pos.getZ(mid + count) - pos.getZ(mid) : 0
  const columns = Float32Array.from({ length: count }, (_, i) => pos!.getX(i))
  // The near rows in sea.ts shift by whole cells. Cache each shared wave
  // vertex once for the frame. The wake fits within 32 rows at racing speed.
  const cache = new Float32Array(count * 32),
    keys = new Int32Array(cache.length)
  let time = 0,
    sea = false,
    col = 0
  function vertex(i: number, j: number) {
    const address = (j & 31) * count + i
    if (keys[address] !== j) {
      cache[address] = swell(columns[i], j * step, time) + 0.01
      keys[address] = j
    }
    return cache[address]
  }
  function height(x: number, z: number) {
    if (!sea) return 0.018
    if (!count || x < columns[0] || x > columns[count - 1]) return swell(x, z, time) + 0.022
    while (x < columns[col]) col--
    while (x > columns[col + 1]) col++
    const u = (x - columns[col]) / (columns[col + 1] - columns[col])
    const j = Math.floor(z / step),
      v = z / step - j
    const a = vertex(col + 1, j),
      b = vertex(col, j + 1)
    return u + v <= 1
      ? (1 - u - v) * vertex(col, j) + u * a + v * b
      : (u + v - 1) * vertex(col + 1, j + 1) + (1 - v) * a + (1 - u) * b
  }
  return {
    begin(t: number, open: boolean) {
      time = t
      sea = open
      if (sea) keys.fill(-1)
    },
    height,
  }
}
