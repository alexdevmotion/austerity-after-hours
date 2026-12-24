import sky from './materials/cloudfront.webp?url'
import asphalt from './materials/asphalt_04_diff.webp?url'
import asphaltBump from './materials/asphalt_04_nor_gl.webp?url'
import paving from './materials/concrete_pavement_02_diff.webp?url'
import pavingBump from './materials/concrete_pavement_02_nor_gl.webp?url'
import concrete from './city/textures/cracked_concrete_wall.webp?url'
import brick from './city/textures/broken_brick_wall.webp?url'
import rust from './city/textures/rusty_metal_sheet.webp?url'
import oak from './city/textures/fine_grained_wood.webp?url'
import planks from './city/textures/wooden_planks.webp?url'
import snow from './city/textures/snow_01.webp?url'
import snowBump from './city/textures/snow_floor.webp?url'
import sand from './city/textures/sand_02.webp?url'
import sandBump from './city/textures/sand_02_nor_gl.webp?url'

const photographs = [
  ...[sky, asphalt, asphaltBump, paving, pavingBump, concrete, brick],
  ...[rust, oak, planks, snow, snowBump, sand, sandBump],
]
let asked = 0
let arrived = 0
let report = () => {}

/** Count a file the city can't be built without. */
export function counted<T>(file: Promise<T>) {
  asked++
  return file.then((value) => {
    arrived++
    report()
    return value
  })
}

/** Follow the share of those files that has arrived, from 0 to 1. */
export function watchDownloads(show: (share: number) => void) {
  report = () => show(asked ? arrived / asked : 0)
  report()
}

/** Roads and walls have no surface without their photographs. Fetch them
 * before the city is built, and each material finds its own in the cache. */
export function preloadStreets() {
  return Promise.all(
    photographs.map((url) => {
      const image = new Image()
      image.crossOrigin = 'anonymous'
      image.src = url
      // A missing one leaves a plain surface, which is no reason to stay shut.
      return counted(image.decode().catch(() => {}))
    })
  )
}
