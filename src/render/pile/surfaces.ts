import * as T from 'three'
import { surface as photographed } from '../natural.ts'
import { gloss } from '../gloss.ts'
import deer from '../../materials/capital/carpeta.webp?url'

const drawn = typeof document !== 'undefined'
const sheets = drawn
  ? import.meta.glob<string>('../../materials/pile/*.webp', { eager: true, query: '?url', import: 'default' })
  : {}

/** Everything that can light No. 16: the bulbs, the windows, the television,
 * the candles, the gas ring and the string of lights in the fir. Each was
 * baked alone and in white, so any mixture of them is right. */
export const sources = ['bec', 'geam', 'tv', 'lumanari', 'gaz', 'brad'] as const
export type Source = (typeof sources)[number]

/** Colour times strength of each source, shared by every surface. */
export const glow: { value: T.Vector3[] } = { value: sources.map(() => new T.Vector3()) }
/** How much a moving shadow from the key lamp takes from its two sources. */
export const cast = { value: 0 }

let loader: T.TextureLoader | undefined
const kept = new Map<string, T.Texture>()
const arriving: Promise<void>[] = []
/** Resolves when every picture asked for so far is here, or will not come.
 * One that hangs may not keep the family waiting. */
export const settled = () => Promise.race([Promise.all(arriving), new Promise((late) => setTimeout(late, 12000))])
export function sheet(name: string, kind: 'colour' | 'data' = 'colour', tile = true) {
  let t = kept.get(name)
  if (t) return t
  loader ??= new T.TextureLoader()
  const url = name === 'carpeta' ? deer : sheets[`../../materials/pile/${name}.webp`]
  if (drawn) {
    let done = () => {}
    arriving.push(new Promise((resolve) => (done = resolve)))
    t = loader.load(url, done, undefined, done)
  } else t = new T.Texture()
  if (tile) t.wrapS = t.wrapT = T.RepeatWrapping
  if (kind === 'colour') t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 8
  kept.set(name, t)
  return t
}
function chart() {
  const t = sheet('lumina', 'data', false)
  // The bake is grey: one byte a texel is the whole of it.
  t.format = T.RedFormat
  t.generateMipmaps = false
  t.minFilter = T.LinearFilter
  return t
}

const vertexHead = /* glsl */ `
attribute vec3 tint; varying vec3 vTint;
#ifdef CHARTED
attribute vec2 chart; varying vec2 vChart;
#else
attribute vec3 lightA; attribute vec3 lightB; varying vec3 vLightA; varying vec3 vLightB;
#endif
`
const vertexBody = /* glsl */ `
vTint = tint;
#ifdef CHARTED
vChart = chart;
#else
vLightA = lightA; vLightB = lightB;
#endif
`
const fragmentHead = /* glsl */ `
uniform vec3 uGlow[6]; uniform float uCast; uniform float uOpen;
varying vec3 vTint;
#ifdef CHARTED
uniform sampler2D uChart; varying vec2 vChart;
float stored(float column, float row) { return texture2D(uChart, vec2((vChart.x + column) / 3., (vChart.y + 1. - row) * .5)).r; }
#else
varying vec3 vLightA; varying vec3 vLightB;
#endif
/* A bounce off wallpaper and parquet comes back warmer than it went in. */
vec3 bounced(vec3 colour, float l) { l *= l; return colour * l * mix(vec3(1.16, .98, .78), vec3(1.), smoothstep(0., .3, l)); }
vec3 baked(float open) {
#ifdef CHARTED
  vec3 a = vec3(stored(0., 0.), stored(1., 0.), stored(2., 0.)), b = vec3(stored(0., 1.), stored(1., 1.), stored(2., 1.));
#else
  vec3 a = vLightA, b = vLightB;
#endif
  return bounced(uGlow[0], a.x) * open + uGlow[1] * a.y * a.y + uGlow[2] * a.z * a.z + bounced(uGlow[3], b.x) * open + bounced(uGlow[4], b.y) + uGlow[5] * b.z * b.z;
}
`
const lit = /* glsl */ `
float keyOpen = 1.;
#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0 && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
if (receiveShadow && uCast > 0.) {
  float s = getPointShadow(pointShadowMap[0], pointLightShadows[0].shadowMapSize, 1., pointLightShadows[0].shadowBias, pointLightShadows[0].shadowRadius, vPointShadowCoord[0], pointLightShadows[0].shadowCameraNear, pointLightShadows[0].shadowCameraFar);
  keyOpen = mix(1., s, uCast);
}
#endif
vec3 lamplight = baked(keyOpen);
reflectedLight.directDiffuse = vec3(0.);
reflectedLight.indirectDiffuse = lamplight * material.diffuseContribution;
/* Polish cannot shine brighter than the light that falls on it. */
float reached = min(1., dot(lamplight, vec3(.4, .45, .15)) * uOpen);
reflectedLight.directSpecular *= reached;
reflectedLight.indirectSpecular *= reached;
#include <aomap_fragment>
`

/** The brightest a highlight may be. Goes right before `opaque_fragment`. */
export const dim = 'outgoingLight = min(outgoingLight, vec3(3.5));\n'

type Look = T.MeshStandardMaterialParameters & {
  /** 0 to 1: how much of the room a floor or a table top mirrors. */
  mirror?: number
  /** Occlusion, roughness and metal in one picture. */
  arm?: T.Texture
}
/** A surface lit by the bake alone. The lamps of the scene add only their
 * highlights, and the people's shadows. */
function lamplit(look: Look, charted: boolean) {
  const { mirror = 0, arm, ...rest } = look
  if (arm) Object.assign(rest, { roughnessMap: arm, metalnessMap: arm })
  const m = new T.MeshStandardMaterial({ fog: false, envMapIntensity: 1, ...rest })
  m.defines = { ...m.defines, ...(charted ? { CHARTED: '' } : {}) }
  // Asked for now, so that nobody walks into a black room.
  const light = charted ? chart() : undefined
  m.onBeforeCompile = (s) => {
    s.uniforms.uGlow = glow
    s.uniforms.uCast = cast
    s.uniforms.uOpen = { value: 2.6 }
    if (light) s.uniforms.uChart = { value: light }
    s.vertexShader = (vertexHead + s.vertexShader).replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>' + vertexBody
    )
    s.fragmentShader = s.fragmentShader
      .replace('#include <shadowmap_pars_fragment>', '#include <shadowmap_pars_fragment>' + fragmentHead)
      .replace(
        '#include <color_fragment>',
        '#include <color_fragment>\ndiffuseColor.rgb *= pow(vTint, vec3(2.2));'
      )
      .replace('#include <aomap_fragment>', lit)
    // A pinpoint brighter than the flame it reflects turns into confetti when the lens blurs it.
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `${dim}#include <opaque_fragment>` + (mirror ? gloss(mirror.toFixed(2)) : '')
    )
  }
  m.customProgramCacheKey = () => 'lamplit' + (charted ? 'c' : 'v') + mirror
  return m
}

const looks: Record<string, () => Look> = {
  tapet: () => ({ map: sheet('tapet'), roughness: 0.86 }),
  var: () => ({ roughness: 0.82 }),
  parchet: () => {
    const { diff, nor, arh } = photographed('parquet')
    return { map: diff, normalMap: nor, roughnessMap: arh, roughness: 0.62, mirror: 0.12 }
  },
  mozaic: () => ({ map: sheet('mozaic'), roughness: 0.42 }),
  lemn: () => ({ map: sheet('furnir'), roughness: 0.3 }),
  covor: () => ({ map: sheet('covor'), roughness: 0.96, envMapIntensity: 0.2 }),
  carpeta: () => ({ map: sheet('carpeta'), roughness: 0.95, envMapIntensity: 0.2 }),
  fatza: () => ({ map: sheet('fatza'), roughness: 0.74, envMapIntensity: 0.4 }),
  stofa: () => ({ map: sheet('stofa'), roughness: 0.95, side: T.DoubleSide, envMapIntensity: 0.25 }),
  email: () => ({ roughness: 0.2, side: T.DoubleSide }),
  metal: () => ({ roughness: 0.28, metalness: 0.86, side: T.DoubleSide }),
  sticla: () => ({
    roughness: 0.04,
    metalness: 0.1,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    side: T.DoubleSide,
    envMapIntensity: 2,
  }),
  perdea: () => ({
    alphaMap: sheet('perdea', 'data'),
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    roughness: 1,
    envMapIntensity: 0,
  }),
  mileu: () => ({
    alphaMap: sheet('mileu', 'data'),
    alphaTest: 0.35,
    side: T.DoubleSide,
    roughness: 1,
    envMapIntensity: 0.2,
  }),
  props: () => ({
    map: sheet('lucruri'),
    normalMap: sheet('lucruri_nor', 'data'),
    arm: sheet('lucruri_arm', 'data'),
    roughness: 1,
    metalness: 1,
    side: T.DoubleSide,
  }),
}
const made = new Map<string, T.MeshStandardMaterial>()
export function material(name: string, charted: boolean) {
  const key = name + (charted ? '+' : '')
  let m = made.get(key)
  if (!m) {
    m = lamplit((looks[name] ?? looks.var)(), charted)
    m.name = 'Ap. 16 / ' + name
    made.set(key, m)
  }
  return m
}
export const materials = () => made.values()
