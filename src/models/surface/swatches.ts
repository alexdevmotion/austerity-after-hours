import * as T from 'three'

/** Rows of `swatches.webp`, packed by `scripts/people/swatches.py`. */
export const layer = {
  tweed: 0,
  felt: 1,
  cotton: 2,
  denim: 3,
  knit: 4,
  jersey: 5,
  leather: 6,
  fleece: 7,
  pores: 8,
  creases: 9,
  strands: 10,
} as const
export type Layer = keyof typeof layer

/** Metres covered by one repeat, at the true size of the threads. */
export const repeat: Record<Layer, number> = {
  tweed: 0.17,
  felt: 0.3,
  cotton: 0.09,
  denim: 0.13,
  knit: 0.15,
  jersey: 0.1,
  leather: 0.24,
  fleece: 0.12,
  pores: 0.052,
  creases: 0.42,
  strands: 0.06,
}

const size = 512
const rows = Object.keys(layer).length

/** R and G hold the slope of the relief along U and V, B the brightness
 * around a mean of one half. A single neutral texel until the sheet loads. */
export const swatches = new T.DataArrayTexture(new Uint8Array([128, 128, 128, 255]), 1, 1, 1)
swatches.wrapS = swatches.wrapT = T.RepeatWrapping
swatches.magFilter = T.LinearFilter
swatches.minFilter = T.LinearMipmapLinearFilter
swatches.generateMipmaps = true
swatches.anisotropy = 4
swatches.needsUpdate = true

let loading: Promise<void> | undefined
/** Unpack the sheet once. `preloadPeople` waits for it. */
export function loadSwatches() {
  return (loading ??= unpack().catch((error) => {
    loading = undefined
    throw error
  }))
}

async function unpack() {
  const url = new URL('../people/surface/swatches.webp', import.meta.url).href
  const sheet = await new T.ImageLoader().loadAsync(url)
  const canvas = document.createElement('canvas')
  canvas.width = size * 3
  canvas.height = size
  const context = canvas.getContext('2d', { willReadFrequently: true })!
  const data = new Uint8Array(size * size * 4 * rows).fill(255)
  for (let row = 0; row < rows; row++) {
    context.drawImage(sheet, 0, -row * size)
    const pixels = context.getImageData(0, 0, size * 3, size).data
    let to = row * size * size * 4
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++, to += 4) {
        const from = (y * size * 3 + x) * 4
        data[to] = pixels[from]
        data[to + 1] = pixels[from + size * 4]
        data[to + 2] = pixels[from + size * 8]
      }
  }
  swatches.dispose()
  swatches.image = { data, width: size, height: size, depth: rows }
  swatches.needsUpdate = true
}
