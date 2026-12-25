import * as T from 'three'
import { gloss } from '../../gloss.ts'
import { natural, surface, type Natural } from '../../natural.ts'
import {
  carpet,
  damask,
  deskPlate,
  ledgerPage,
  museumCards,
  pictureAtlas,
  spines,
  stencil,
  tiles,
} from './pictures.ts'
import { barSign, concrete, crest, dial, fare, leaded, stained, tariff, threshold } from './paint.ts'

/** A photographed surface, or a plain finish that takes its colour from
 * the vertices. `mirror` is a GLSL expression for wet or waxed ones. */
type Finish = {
  from?: Natural
  /** Metres to one repeat, when it is not the photograph's own size. */
  tile?: number
  color?: number
  rough?: number
  metal?: number
  bump?: number
  mirror?: string
  /** Tone down the few pale stones that give the repeat away. Linear
   * brightness of the photograph where that starts. */
  pale?: number
  map?: () => T.Texture
  glow?: number
  double?: boolean
}
/** The pattern repeat is half as tall again as it is wide. */
const silk = () => {
  const t = damask()
  t.repeat.set(1, 2 / 3)
  return t
}
const chapelGlass = () => {
  const t = stained()
  // Panes are measured from the middle of the sill.
  t.repeat.set(1 / 0.95, 1 / 3.9)
  t.offset.set(0.5, 0)
  return t
}
const finishes: Record<string, Finish> = {
  ashlar: { from: 'ashlar', color: 0xacaeb0 },
  masonry: { from: 'masonry', color: 0xb4b8bc, pale: 0.27 },
  slates: { from: 'slates', color: 0x9aa3b0, mirror: '.1' },
  planks: { from: 'planks', color: 0xb5a898 },
  bark: { from: 'bark', color: 0x8d8880 },
  cobbles: {
    from: 'masonry',
    tile: 1.9,
    pale: 0.27,
    color: 0x8f9088,
    rough: 0.62,
    // Puddles lie in the hollows of the yard.
    mirror: 'smoothstep(.44,.72,vMacro)*.62+.1',
  },
  flags: { from: 'ashlar', color: 0xa8a69f, rough: 0.7, mirror: '.17' },
  parquet: { from: 'parquet', color: 0x93826e, rough: 1.7, mirror: '.09' },
  boards: { from: 'planks', color: 0xb09a80, rough: 0.8, mirror: '.09' },
  /** Oak under two centuries of wax. */
  wood: { from: 'planks', tile: 1.1, color: 0x8c7056, rough: 1.1, bump: 0.7, mirror: '.07' },
  crag: { from: 'crag', color: 0x9a9890 },
  rubble: { from: 'rubble', color: 0x8c8880 },
  /** Trodden grass, for 1462. */
  turf: { from: 'turf', color: 0x8d8c82 },
  damask: { map: silk, tile: 0.86, color: 0xffffff, rough: 0.78 },
  tiles: { map: tiles, tile: 0.6, color: 0xe8e4d8, rough: 0.3, mirror: '.12' },
  rug: { map: carpet, color: 0xffffff, rough: 1 },
  pictures: { map: pictureAtlas, color: 0xffffff, rough: 0.46 },
  books: { map: spines, color: 0xffffff, rough: 0.7 },
  cards: { map: museumCards, color: 0xffffff, rough: 0.5 },
  page: { map: ledgerPage, color: 0xffffff, rough: 0.95 },
  deskplate: { map: deskPlate, color: 0xffffff, rough: 0.5 },
  stencil: { map: stencil, color: 0xffffff, rough: 0.9 },
  gilt: { color: 0x9c6f2c, rough: 0.42, metal: 0.72 },
  steel: { color: 0x8a8f95, rough: 0.36, metal: 0.85 },
  leather: { color: 0x7a5236, rough: 0.6 },
  polish: { color: 0x9a9a9a, rough: 0.24, mirror: '.1' },
  soot: { color: 0x0b0908, rough: 1 },
  ember: { color: 0x240a04, rough: 1, glow: 2.6 },
  wax: { color: 0x0c0a07, rough: 0.8, glow: 0.42 },
  bottle: { color: 0x23402c, rough: 0.12, mirror: '.12' },
  goblet: { color: 0x93a5ab, rough: 0.08, mirror: '.2' },
  screen: { color: 0x0b1012, rough: 0.1, mirror: '.24' },
  mirror: { color: 0x2a2f33, rough: 0.05, metal: 0.9, mirror: '.94' },
  puddle: { color: 0x24221e, rough: 0.12, mirror: '.6' },
  dialback: { map: dial, color: 0x8a8a8a, rough: 0.8, glow: 0.5 },
  moonpane: { map: () => leaded(false), tile: 0.56, color: 0x202833, rough: 0.5, glow: 0.7 },
  concrete: { map: concrete, tile: 3.2, color: 0xffffff, rough: 0.86, mirror: '.05' },
  fare: { map: fare, tile: 1, color: 0xffffff, rough: 0.8 },
  plaster: { color: 0xb8aa92, rough: 0.95 },
  iron: { color: 0x23262a, rough: 0.52, metal: 0.65 },
  brass: { color: 0x80602e, rough: 0.42, metal: 0.8 },
  /** Holds a flame a hand's breadth away, where anything pale burns out. */
  stick: { color: 0x1a130a, rough: 0.5, metal: 0.5 },
  lead: { color: 0x59606a, rough: 0.6, metal: 0.4 },
  clay: { color: 0x84503c, rough: 0.9 },
  rope: { color: 0x8a7650, rough: 1 },
  cloth: { color: 0x8c8c8c, rough: 0.98, double: true },
  enamel: { color: 0x9b9b9b, rough: 0.42 },
  shutter: { color: 0x6d7168, rough: 0.6, metal: 0.4 },
  void: { color: 0x030303, rough: 1 },
  doorway: { map: threshold, tile: 1, color: 0x202020, rough: 1, glow: 1 },
  glass: { map: () => leaded(false), tile: 0.56, color: 0xffffff, rough: 0.16, metal: 0.1 },
  glow: { map: () => leaded(true), tile: 0.56, color: 0x553018, rough: 0.3, glow: 1 },
  stained: { map: chapelGlass, tile: 1, color: 0x7a7a7a, rough: 0.25, glow: 0.5 },
  lampglass: { color: 0xffc171, rough: 0.4, glow: 3 },
  dial: { map: dial, tile: 1, color: 0xffffff, rough: 0.7, glow: 0.32 },
  crest: { map: crest, tile: 1, color: 0xffffff, rough: 0.72 },
  barsign: { map: barSign, tile: 1, color: 0xffffff, rough: 0.6, glow: 0.12 },
  tariff: { map: tariff, tile: 1, color: 0xffffff, rough: 0.55 },
}
export const metres = (name: string) => {
  const f = finishes[name]
  return f?.tile ?? (f?.from ? natural[f.from] : 1)
}
/** A soft world-space noise, for puddles and patches of polish. */
const macro = {
  vertex: `varying float vMacro;
float macroHash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float macroNoise(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);
 return mix(mix(macroHash(i),macroHash(i+vec2(1,0)),f.x),mix(macroHash(i+vec2(0,1)),macroHash(i+vec2(1,1)),f.x),f.y);}
`,
}
export type Palette = ReturnType<typeof palette>
/** Materials shared by the walls outside and the rooms inside. Performance
 * keeps the photograph and drops the relief. */
export function palette(quality: number) {
  const made = new Map<string, T.MeshStandardMaterial>()
  const get = (name: string) => {
    const have = made.get(name)
    if (have) return have
    const f = finishes[name]
    if (!f) throw new Error('No finish called ' + name)
    const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: f.rough ?? 1, metalness: f.metal ?? 0 })
    m.name = 'Castel / ' + name
    // Vertex colours are stored at half strength, to leave room above 1.
    m.color.setHex(f.color ?? 0xffffff).multiplyScalar(2)
    if (f.double) m.side = T.DoubleSide
    if (f.from) {
      const { diff, nor, arh } = surface(f.from)
      m.map = diff
      if (quality) {
        m.normalMap = nor
        m.normalScale.setScalar(f.bump ?? 1.15)
        m.roughnessMap = arh
        m.aoMap = arh
      } else m.roughness *= 0.86
    } else if (f.map) m.map = f.map()
    if (f.glow) {
      if (m.map) {
        m.emissiveMap = m.map
        m.emissive.setHex(0xffffff)
      } else m.emissive.setHex(name === 'lampglass' ? 0xffb35c : name === 'wax' ? 0xffc890 : 0xff5a12)
      m.emissiveIntensity = f.glow
    }
    if (f.mirror || f.pale) {
      // Performance takes whatever shines below the horizon for damp ground and
      // lays the sky on it. A varnished wall must not have a horizon.
      const flat = '*smoothstep(.6,.95,dot(normalize(vNormal),viewMatrix[1].xyz))'
      const wet = f.mirror ? (quality ? f.mirror : `(${f.mirror})` + flat) : '',
        noisy = wet.includes('vMacro')
      m.onBeforeCompile = (s) => {
        if (f.pale)
          s.fragmentShader = s.fragmentShader.replace(
            '#include <map_fragment>',
            `#include <map_fragment>
 {float tone=dot(sampledDiffuseColor.rgb,vec3(.3333));diffuseColor.rgb*=min(1.,${f.pale.toFixed(3)}*(1.+.35*max(0.,tone/${f.pale.toFixed(3)}-1.))/max(tone,1e-3));}`
          )
        if (!wet) return
        if (noisy) {
          s.vertexShader = s.vertexShader
            .replace('#include <common>', '#include <common>\n' + macro.vertex)
            .replace(
              '#include <uv_vertex>',
              '#include <uv_vertex>\n vMacro=macroNoise(position.xz*.21)*.7+macroNoise(position.xz*.63)*.3;'
            )
          s.fragmentShader = s.fragmentShader
            .replace('#include <common>', '#include <common>\nvarying float vMacro;')
            .replace(
              '#include <roughnessmap_fragment>',
              '#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.14,smoothstep(.5,.74,vMacro));'
            )
            .replace(
              '#include <map_fragment>',
              '#include <map_fragment>\n diffuseColor.rgb*=1.-.45*smoothstep(.42,.72,vMacro);'
            )
        }
        // A flame two metres off must not burn a hole in the varnish.
        s.fragmentShader = s.fragmentShader
          .replace(
            '#include <lights_fragment_end>',
            '#include <lights_fragment_end>\n reflectedLight.directSpecular/=1.+3.*reflectedLight.directSpecular;'
          )
          .replace('#include <opaque_fragment>', '#include <opaque_fragment>' + gloss(wet))
      }
      m.customProgramCacheKey = () => 'castle-' + wet + (f.pale ?? '')
    }
    made.set(name, m)
    return m
  }
  return { get, made }
}
