import * as T from 'three'
import { inBorgo } from '../borgo.ts'
import { passSummer, seaAir } from '../life/weather.ts'
import { clamp, type Point } from '../world.ts'

/** Two exponential layers. `density` is extinction per metre at `base` and
 * falls by e every `height` metres. The pool is a second, shallow layer that
 * lies in valley bottoms and drowns the road before it touches the trees.
 * The rest is the light such a sky lets through: `fill` from the dome, `beam`
 * from the sun, `glow` in the haze itself, `cloud` for drifting cover. */
export interface Haze {
  density: number
  base: number
  height: number
  pool: number
  floor: number
  depth: number
  fill: number
  beam: number
  glow: number
  cloud: number
}
const haze = (layers: number[], light: number[]): Haze => ({
  density: layers[0],
  base: layers[1],
  height: layers[2],
  pool: layers[3],
  floor: layers[4],
  depth: layers[5],
  fill: light[0],
  beam: light[1],
  glow: light[2],
  cloud: light[3],
})
const capital = haze([0.0032, 0, 52, 0.0012, 0, 7], [1, 1, 1, 0])
const shore = haze([0.0011, 0, 46, 0, 0, 7], [0.62, 0.7, 0.86, 0])
/** Thick among the spruces, thin at the lake 200 metres further up. */
const alpine = haze([0.0026, 0, 150, 0.0018, 30, 26], [0.58, 0.86, 0.8, 1])
const borgoPass = haze([0.0054, 0, 70, 0.013, 3, 10], [0.55, 0.85, 0.62, 0.8])
const traits = Object.keys(capital) as (keyof Haze)[]

const smooth = (t: number) => t * t * (3 - 2 * t)
/** Share of the Borgo climate, full a street's length inside the region. */
export function borgoAir(p: Point) {
  if (!inBorgo(p)) return 0
  return smooth(clamp(Math.min(p.x - 520, -520 - p.z, (p.x - p.z - 1338) * Math.SQRT1_2) / 120, 0, 1))
}
/** Haze at a place in dry weather. Continuous over the whole map, so the
 * drive between two regions never shows a step. */
export function mist(p: Point, out: Haze = { ...capital }): Haze {
  const sea = smooth(seaAir(p.x, p.z)),
    high = smooth(passSummer(p.x, p.z)),
    east = borgoAir(p)
  const town = 1 - sea - high - east
  for (const k of traits) out[k] = capital[k] * town + shore[k] * sea + alpine[k] * high + borgoPass[k] * east
  return out
}
/** Optical depth from an eye at height `y` along `length` metres that climb
 * by `rise`. The shader integrates the same expression. */
export function opticalDepth(h: Haze, y: number, rise: number, length: number) {
  const layer = (density: number, base: number, height: number) => {
    const k = rise / height
    const spread = Math.abs(k) < 0.001 ? 1 : (1 - Math.exp(-clamp(k, -18, 60))) / k
    return density * Math.exp(-Math.max(0, y - base) / height) * spread * length
  }
  return layer(h.density, h.base, h.height) + layer(h.pool, h.floor, h.depth)
}

/** The block every fogged program shares through uniform buffer 0. Three
 * itself never binds that slot here, because no material has uniform groups. */
export const airShader = /* glsl */ `
#ifndef AIR
#define AIR
layout(std140) uniform Air {
  vec4 airSun;     // direction to the sun, metres of clear air at the lens
  vec4 airGlow;    // light scattered on from the sun, share of the sky it veils
  vec4 airTint;    // thick haze on the sunny side, 0 for a scene with plain fog
  vec4 airCool;    // thick haze on the far side, dusk
  vec4 airZenith;  // sky overhead, how far clouds have closed it
  vec4 airLayers;  // extinction at the lens and inverse height of both layers
  vec4 airStreet;  // how wet the streets are, seconds, light from the dome
  vec4 airCloud;   // corner and side of the near shadow box across the sun, cover
};
// Share of the sun's glow that reaches the lens from this side.
float airPhase(float mu){
  float side=.5+.5*mu;
  float beam=max(0.,mu);
  float lobe=beam*beam;lobe*=lobe;
  float core=lobe*lobe;core*=core;
  return .07*side*side+.33*lobe+.6*core;
}
vec3 airlight(vec3 ray){
  float mu=dot(ray,airSun.xyz);
  return mix(airCool.rgb,airTint.rgb,.5+.5*mu)+airGlow.rgb*airPhase(mu);
}
// Optical depth over len metres that climb by rise.
float airMass(float rise,float len){
  vec2 k=airLayers.yw*rise;
  k+=step(abs(k),vec2(.001))*.002;
  vec2 spread=(1.-exp(-clamp(k,-18.,60.)))/k;
  return dot(airLayers.xz,spread)*max(0.,len-airSun.w);
}
// Haze between the lens and empty sky.
float airBand(float up){
  float y=max(.004,up);
  return 1.-exp(-airGlow.w*dot(airLayers.xz,1./max(vec2(.0001),airLayers.yw))/y);
}
/** Diffuse picture of the sky for rough and distant reflections. */
vec3 airSky(vec3 ray){
  return mix(airZenith.rgb,airlight(ray),max(airBand(ray.y),exp(-4.2*max(0.,ray.y))));
}
/** reach is the distance where the picture has to be nothing but haze. */
vec3 inAir(vec3 color,vec3 ray,float thickness,float reach){
  float len=length(ray);
  float clear=exp(-airMass(ray.y,len)*thickness);
  clear*=1.-smoothstep(.56*reach,reach,len*thickness);
  return mix(airlight(ray/max(.001,len)),color,clear);
}
float airHash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float airNoise(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(airHash(i),airHash(i+vec2(1.,0.)),f.x),mix(airHash(i+vec2(0.,1.)),airHash(i+1.),f.x),f.y);
}
// Sunlight left under drifting clouds. Takes a coordinate of the near shadow
// map, which is a plane across the light, so the shadow falls along the rays.
float cloudGap(vec2 at){
  if(airCloud.w<.01)return 1.;
  vec2 p=(airCloud.xy+at*airCloud.z)*.0062+airStreet.y*vec2(.012,.004);
  float n=airNoise(p)*.68+airNoise(p*2.7+7.)*.32;
  return 1.-airCloud.w*.8*(1.-smoothstep(.4,.6,n));
}
#endif
`

const chunks = T.ShaderChunk as Record<string, string>
/** Replace Three's fog in every material. Call before the first compile.
 * `FogExp2` keeps the stock formula for the garage, which has no sky. */
export function installAir() {
  chunks.fog_pars_vertex = /* glsl */ `
#ifdef USE_FOG
  varying float vFogDepth;
  varying vec3 vFogRay;
#endif`
  chunks.fog_vertex = /* glsl */ `
#ifdef USE_FOG
  vFogDepth=-mvPosition.z;
  vFogRay=mvPosition.xyz*mat3(viewMatrix);
#endif`
  chunks.fog_pars_fragment = /* glsl */ `
#ifdef USE_FOG
  uniform vec3 fogColor;
  varying float vFogDepth;
  varying vec3 vFogRay;
  #ifdef FOG_EXP2
    uniform float fogDensity;
  #else
    uniform float fogNear;
    uniform float fogFar;
    ${airShader}
    // A material may scale vFogDepth to sit in thinner or thicker air.
    float fogThickness(){
      float z=-dot(vFogRay,vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z));
      return clamp(vFogDepth/max(.01,z),0.,8.);
    }
  #endif
#endif`
  chunks.fog_fragment = /* glsl */ `
#ifdef USE_FOG
  #ifdef FOG_EXP2
    gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth));
  #else
    if(airTint.w>.5)gl_FragColor.rgb=inAir(gl_FragColor.rgb,vFogRay,fogThickness(),fogFar);
    else gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,smoothstep(fogNear,fogFar,vFogDepth));
  #endif
#endif`
}

/** Evening rain falls from a broken sky and keeps the light under it. */
export const deck = (rain: number, midday: number) => rain * (0.3 + 0.7 * midday)

export interface AirState {
  solarDir: T.Vector3
  sun: T.DirectionalLight
  tint: T.Color
  zenith: T.Color
  dusk: number
  midday: number
  winter: number
  rain: number
  damp: number
  haze: Haze
  /** See `airCloud`. */
  corner: T.Vector4
  /** 0 in the street, 1 behind a door. */
  shelter: number
  time: number
}

/** Owns the shared block. `outdoors` and `indoors` fill it, `bind` sends it
 * to the graphics card. Bind again whenever the scene changes. */
export function atmosphericBlock() {
  const data = new Float32Array(32)
  let buffer: WebGLBuffer | null = null,
    context: WebGL2RenderingContext | undefined
  const put = (row: number, x: number, y: number, z: number, w: number) => {
    data[row * 4] = x
    data[row * 4 + 1] = y
    data[row * 4 + 2] = z
    data[row * 4 + 3] = w
  }
  function outdoors(eye: T.Vector3, s: AirState) {
    const { dusk, midday, rain, winter, haze } = s,
      overcast = deck(rain, midday)
    const weather = (1 + 0.8 * rain) * (1 + 0.3 * winter) * (1 + 0.25 * (1 - midday) * (1 - dusk))
    const open = 1 - 0.8 * s.shelter
    const layer = (density: number, base: number, height: number) =>
      density * weather * open * Math.exp(-Math.max(0, eye.y - base) / height)
    put(0, s.solarDir.x, s.solarDir.y, s.solarDir.z, 6 + 4 * s.shelter)
    const day = (1 - dusk) * (1 - 0.72 * overcast) * (1 - 0.6 * winter)
    const beam = s.sun.intensity * day * (0.34 - 0.14 * midday) * haze.glow
    put(1, s.sun.color.r * beam, s.sun.color.g * beam * 0.88, s.sun.color.b * beam * 0.7, 0.38 + 0.26 * overcast)
    const { tint, zenith } = s,
      k = haze.glow
    put(2, tint.r * k, tint.g * k, tint.b * k, 1)
    put(3, tint.r * 0.68 * k, tint.g * 0.77 * k, tint.b * 0.86 * k, dusk)
    put(4, zenith.r, zenith.g, zenith.b, overcast)
    put(
      5,
      layer(haze.density, haze.base, haze.height),
      1 / haze.height,
      layer(haze.pool, haze.floor, haze.depth),
      1 / haze.depth
    )
    put(6, s.damp, s.time, haze.fill, 0)
    put(7, s.corner.x, s.corner.y, s.corner.z, s.corner.w)
  }
  function indoors() {
    data[2 * 4 + 3] = 0
  }
  function bind(renderer: T.WebGLRenderer) {
    const gl = renderer.getContext() as WebGL2RenderingContext
    if (gl !== context || !buffer || !gl.isBuffer(buffer)) {
      context = gl
      buffer = gl.createBuffer()
      gl.bindBuffer(gl.UNIFORM_BUFFER, buffer)
      gl.bufferData(gl.UNIFORM_BUFFER, data.byteLength, gl.DYNAMIC_DRAW)
    } else gl.bindBuffer(gl.UNIFORM_BUFFER, buffer)
    gl.bufferSubData(gl.UNIFORM_BUFFER, 0, data)
    gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, buffer)
  }
  return { outdoors, indoors, bind, data }
}
