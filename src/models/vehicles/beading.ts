import * as T from 'three'

let tile: T.DataTexture | undefined
/** Shared, wrapping normal tile. Red/green bend the reflection, blue picks
 * out the rim of each bead. Alpha carries a separate field of sparse runs
 * that can flow on upright surfaces while the smaller beads cling. */
export function waterBeads() {
  if (tile) return tile
  let seed = 1646
  const rand = () => (seed = Math.imul(48271, seed) >>> 0) / 4294967296
  const size = 256,
    pixels = new Uint8Array(size * size * 4)
  for (let i = 0; i < pixels.length; i += 4) pixels[i] = pixels[i + 1] = 128
  const pixel = (x: number, y: number) => ((y & 255) * size + (x & 255)) * 4
  for (let i = 0; i < 1047; i++) {
    const x = rand() * size,
      y = rand() * size,
      r = 0.68 + 2.14 * rand() ** 3,
      stretch = r * (0.84 + rand() * 0.56)
    for (let cy = Math.floor(y - stretch); cy <= y + stretch; cy++) {
      for (let cx = Math.floor(x - r); cx <= x + r; cx++) {
        const u = (cx - x) / r,
          v = (cy - y) / stretch,
          d = u * u + v * v
        if (d >= 1) continue
        const base = pixel(cx, cy)
        const edge = Math.min(1, (1 - d) * 5)
        pixels[base] = 128 + u * edge * 127
        pixels[base + 1] = 128 + v * edge * 127
        pixels[base + 2] = 255 * edge * Math.max(0, -0.3 * u + v)
      }
    }
  }
  for (let i = 0; i < 54; i++) {
    const x = rand() * size,
      y = rand() * size,
      length = 11 + Math.floor(52 * rand()),
      r = 0.53 + rand()
    let drift = 0
    for (let j = 0; j < length; j++) {
      const t = j / length
      drift += (rand() - 0.5) * 0.32
      for (let cx = Math.floor(x + drift - r); cx <= x + drift + r; cx++) {
        const index = pixel(cx, Math.floor(y) + j) + 3
        const value = (1 - Math.abs((cx - x - drift) / r)) * (1 - t)
        pixels[index] = Math.max(pixels[index], 255 * value * (j < 4 ? 1 : 0.47))
      }
    }
  }
  tile = new T.DataTexture(pixels, size, size)
  tile.magFilter = T.LinearFilter
  tile.minFilter = T.LinearMipmapLinearFilter
  tile.wrapS = tile.wrapT = T.RepeatWrapping
  tile.generateMipmaps = true
  tile.needsUpdate = true
  return tile
}
