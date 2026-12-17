import type { Texture } from 'three'

type Original = ImageBitmap | HTMLImageElement
const sizes = new WeakMap<Texture, { full: Original; half: HTMLCanvasElement }>()

/** GLB outfits share their original Texture object. Keep one half-size
 * image per large atlas so changes also reach old clones and spare coats. */
export function setPortraitQuality(texture: Texture | null, quality: number) {
  if (!texture) return
  let pair = sizes.get(texture)
  if (!pair) {
    if (quality !== 0) return
    const full = texture.image as Original
    if (Math.max(full.width, full.height) <= 1500) return
    const half = document.createElement('canvas')
    half.width = Math.max(1, full.width >> 1)
    half.height = Math.max(1, full.height >> 1)
    // Retain CPU pixels for future uploads. A default bilinear sample at
    // exactly half scale averages each 2x2 block in this atlas.
    const ctx = half.getContext('2d', { willReadFrequently: true })
    if (!ctx) return
    ctx.drawImage(full, 0, 0, half.width, half.height)
    pair = { full, half }
    sizes.set(texture, pair)
  }
  const image = quality === 0 ? pair.half : pair.full
  if (texture.image === image) return
  // WebGL storage has fixed dimensions. Release it before the next upload
  // without changing the map's identity, colour space or sampler.
  texture.dispose()
  texture.image = image
  texture.needsUpdate = true
}
