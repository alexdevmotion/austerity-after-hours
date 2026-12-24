import * as T from 'three'

/** Tests build the regions in Node, where the surfaces stay blank. */
const drawn = typeof document !== 'undefined'
const sheets = drawn
  ? import.meta.glob<string>('../materials/natural/*.webp', { eager: true, query: '?url', import: 'default' })
  : {}

/** Metres covered by one tile of each photographed surface. */
export const natural = {
  /** Dry fractured cliff, and wet grey stone under moss. */
  crag: 3.2,
  moss: 2.4,
  /** Fallen beech and maple leaves, short grass, broken stone and earth. */
  litter: 1.6,
  turf: 2,
  rubble: 2,
  bark: 1.4,
  pine: 1.3,
  /** Dressed blocks, rough coursed wall, roof slates, dark boards, oak herringbone. */
  ashlar: 2.4,
  masonry: 2.6,
  slates: 2,
  planks: 1.8,
  parquet: 1.5,
  /** Bare rusted plate, and paint flaking off it. The height of the second
   * is a field instead: raise a threshold through it and the paint goes. */
  rust: 2.2,
  flakes: 2,
} as const
export type Natural = keyof typeof natural
export interface Surface {
  diff: T.Texture
  /** Tangent-space normal, green up. */
  nor: T.Texture
  /** Red is occlusion, green is roughness, blue is height. */
  arh: T.Texture
}
const loaded = new Map<Natural, Surface>()
let loader: T.TextureLoader | undefined

/** Shared between regions and never disposed. The download starts on the
 * first call, so ask from a region's own construction, not at boot. */
export function surface(name: Natural): Surface {
  const have = loaded.get(name)
  if (have) return have
  loader ??= new T.TextureLoader()
  const load = (kind: string, color = false) => {
    const t = drawn ? loader!.load(sheets[`../materials/natural/${name}_${kind}.webp`]) : new T.Texture()
    t.wrapS = t.wrapT = T.RepeatWrapping
    t.anisotropy = 8
    if (color) t.colorSpace = T.SRGBColorSpace
    return t
  }
  const set = { diff: load('diff', true), nor: load('nor'), arh: load('arh') }
  loaded.set(name, set)
  return set
}
