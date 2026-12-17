import * as T from 'three'

// One channel of stationary ambient shade at the bases of trees and rocks.
// The alpine path has its own smaller, finer patch so stones a few cm
// across can still settle into the ground in a low camera view.
export function contact(n: number, x0: number, z0: number, width: number) {
  const scale = n / width
  const bytes = new Uint8Array(n * n)
  function mark(x: number, z: number, r: number, amount: number) {
    const u = (x - x0) * scale - 0.5,
      v = (z - z0) * scale - 0.5,
      d = Math.abs(r * scale)
    for (let j = Math.max(0, Math.floor(v - d)); j <= Math.min(v + d, n - 1); j++)
      for (let i = Math.max(0, Math.floor(u - d)); i <= Math.min(u + d, n - 1); i++) {
        const w = Math.max(0, 1 - ((u - i) ** 2 + (v - j) ** 2) / (d * d))
        const k = i + j * n
        bytes[k] = Math.max(bytes[k], Math.round(w * w * amount))
      }
  }
  const tex = new T.DataTexture(bytes, n, n, T.RedFormat)
  tex.magFilter = tex.minFilter = T.LinearFilter
  return { mark, tex }
}
