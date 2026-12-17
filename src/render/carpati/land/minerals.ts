import * as T from 'three'
import { hash } from '../../../carpati/terrain/field.ts'
import { mix, smooth } from '../../../carpati/terrain/shore.ts'

// A toroidal section of folded, split rock. R carries albedo, G carries
// fine joints. The other channels store a signed gradient for raking light.
export function minerals() {
  const n = 256,
    count = n * n
  const height = new Float32Array(count),
    bytes = new Uint8Array(count * 4)
  function band(u: number, v: number, scale: number, index: number) {
    const a = u * scale,
      b = v * scale,
      i = Math.floor(a),
      j = Math.floor(b)
    const x = smooth(0, 1, a - i),
      y = smooth(0, 1, b - j),
      mask = scale - 1
    const near = hash((i & mask) + index, j & mask)
    const right = hash(((i + 1) & mask) + index, j & mask)
    const far = hash((i & mask) + index, (j + 1) & mask)
    const side = hash(((i + 1) & mask) + index, (j + 1) & mask)
    return mix(mix(near, right, x), mix(far, side, x), y)
  }
  const pack = (t: number) => Math.round(Math.max(0, Math.min(1, t)) * 255)
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const k = i + n * j,
        u = i / n,
        v = j / n
      const broad = band(u, v, 4, 71),
        w = band(u, v, 8, 157),
        a = u + 0.069 * broad - 0.018 * w,
        b = v + 0.028 * w + 0.045 * broad
      const tine = band(a, b, 32, 701)
      const vein = band(a + v, b + 2 * u, 8, 89) + 0.23 * tine
      const foliation = band(a, b, 16, 15) + 0.09 * tine + 0.032 * w
      const fracture = 1 - smooth(0.002, 0.059, Math.abs(vein))
      const blade = 1 - smooth(0.0, 0.13, Math.abs(foliation))
      const speck = band(a, b, 64, 794),
        crumb = hash(i + 44, j + 193)
      const body = 0.47 + 0.14 * broad + 0.13 * w + 0.17 * foliation + 0.12 * tine + 0.056 * speck + 0.04 * crumb
      height[k] = body - 0.14 * blade - 0.176 * fracture
      bytes[k * 4] = pack(body + 0.08 * crumb + 0.083 * blade - 0.23 * fracture)
      bytes[k * 4 + 1] = pack(
        0.48 + (blade - 0.5) * 0.49 + 0.18 * w - 0.47 * fracture + 0.19 * speck + 0.072 * crumb
      )
    }
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const k = i + n * j
      bytes[4 * k + 2] = pack(0.5 + 2.13 * (height[((i + 1) & 255) + n * j] - height[((i - 1) & 255) + n * j]))
      bytes[4 * k + 3] = pack(0.5 + 2.13 * (height[i + n * ((j + 1) & 255)] - height[i + n * ((j - 1) & 255)]))
    }
  const texture = new T.DataTexture(bytes, n, n)
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.magFilter = T.LinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
}
