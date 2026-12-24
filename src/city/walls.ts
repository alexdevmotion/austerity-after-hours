import * as T from 'three'
import { layers, wallFile, type Layer } from './wall-files.ts'

const drawn = typeof document !== 'undefined'
export const layer = (name: Layer) => layers.indexOf(name) + '.'

/** One array texture for every wall in the city, so a façade of concrete,
 * enamel and rust stays a single draw. A texel is the normal's x and y, the
 * luminance over the mean of its photograph (square-root coded, 1 is .707)
 * and a second axis: warmth of the pigment, or roughness where it is polished.
 * `weather` holds a slow stain, chips, hanging streaks and rising damp. */
export const walls = { value: null as T.DataArrayTexture | null }
let side = 0

/** Unpack a grey sheet: luminance on the left, three half-size quarters on the right. */
function unpack(image: HTMLImageElement, size: number, out: Uint8Array, at: number) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const c = canvas.getContext('2d', { willReadFrequently: true })!
  const half = image.height / 2
  const parts = [
    [image.height, 0, half],
    [image.height, half, half],
    [0, 0, image.height],
    [image.height + half, 0, half],
  ]
  for (let k = 0; k < 4; k++) {
    const [x, y, span] = parts[k]
    c.drawImage(image, x, y, span, span, 0, 0, size, size)
    const { data } = c.getImageData(0, 0, size, size)
    // Rows run upwards, like the walls.
    for (let row = 0; row < size; row++) {
      let from = row * size * 4,
        to = at + (size - 1 - row) * size * 4 + k
      for (let i = 0; i < size; i++, from += 4, to += 4) out[to] = data[from]
    }
  }
}

/** Performance keeps a quarter of the texels. Call before the first frame
 * and on every change of preset. Layers replace a plain wall as they arrive. */
export function wallDetail(quality: number) {
  const size = !drawn ? 1 : quality ? 1024 : 512
  if (size === side) return
  side = size
  const data = new Uint8Array(size * size * 4 * layers.length)
  for (let i = 0; i < data.length; i += 4) {
    data[i] = data[i + 1] = data[i + 3] = 128
    data[i + 2] = 181
  }
  const map = new T.DataArrayTexture(data, size, size, layers.length)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.anisotropy = quality ? 8 : 2
  map.needsUpdate = true
  let sent = false
  map.onUpdate = () => (sent = true)
  walls.value?.dispose()
  walls.value = map
  if (!drawn) return
  layers.forEach((name, i) => {
    const image = new Image()
    image.src = wallFile(name)
    image
      .decode()
      .then(() => {
        if (walls.value !== map) return
        unpack(image, size, data, i * size * size * 4)
        if (sent) map.addLayerUpdate(i)
        map.needsUpdate = true
      })
      // A missing one leaves plain paint.
      .catch(() => {})
  })
}
