import * as T from 'three'

/** One periodic tile of signed wave slopes. The two derivatives and the
 * compression under each crest come from the same wave train, so glints,
 * the distorted reflection and the thin white rim travel together. */
export function windRipples() {
  const size = 256,
    area = size * size,
    mask = size - 1
  const sine = Float32Array.from({ length: size }, (_, i) => Math.sin((i * 2 * Math.PI) / size))
  const x = new Float32Array(area),
    z = new Float32Array(area),
    summit = new Float32Array(area),
    curl = new Float32Array(area)
  let seed = 585041
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let n = 0; n < 72; n++) {
    // Integral frequencies wrap smoothly. Give most of the longer waves
    // the prevailing wind direction, and spread the capillary ripples.
    const band = (n + random()) / 72
    const k = 3.12 * 16.4 ** band
    const angle = (random() + random() + random() - 1.5) * (1.12 + 0.85 * band)
    const dx = Math.round(k * Math.cos(angle)),
      dz = Math.round(k * Math.sin(angle))
    const length = Math.hypot(dx, dz)
    const phase = (random() * size) | 0
    const strength = (0.668 + random() * 0.56) * (1.26 - 0.6 * band)
    const a = (dx / length) * strength,
      b = (dz / length) * strength
    for (let j = 0; j < size; j++) {
      let u = phase + j * dz
      for (let i = 0, at = j * size; i < size; i++, at++, u += dx) {
        const slope = sine[u & mask] - 0.315 * sine[(u * 2) & mask]
        const h = sine[(u - 64) & mask]
        x[at] += slope * a
        z[at] += slope * b
        summit[at] += h * strength * (1.17 - band)
        curl[at] += h * strength * (0.21 + band)
      }
    }
  }
  const data = new Uint8ClampedArray(4 * area)
  for (let j = 0; j < area; j++) {
    data[4 * j] = 127.5 + x[j] * 7.6
    data[4 * j + 1] = 127.5 + z[j] * 10.2
    data[4 * j + 2] = 127.5 + summit[j] * 9.97
    data[4 * j + 3] = 127.5 + curl[j] * 10.2
  }
  const ripples = new T.DataTexture(new Uint8Array(data.buffer), size, size)
  ripples.name = 'Wind ripples · slope and crest'
  ripples.wrapT = ripples.wrapS = T.RepeatWrapping
  ripples.magFilter = T.LinearFilter
  ripples.minFilter = T.LinearMipmapLinearFilter
  ripples.anisotropy = 4
  ripples.generateMipmaps = true
  ripples.needsUpdate = true
  return ripples
}
