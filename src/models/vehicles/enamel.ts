import * as T from 'three'
import { clamp, mix, smooth, tau } from './fabrication.ts'
import { waterBeads } from './beading.ts'
import { bladePose, bladeFilm } from './blades.ts'
import { reflections } from './reflections.ts'
import { scars } from './scars.ts'
import { vehicleLight } from './surroundings.ts'
import { inside, looks, lustre, outside, surfacing } from './lacquer.ts'
import { optics } from './optics.ts'
import { panes } from './panes.ts'

/** One shared tile. Red is oxidation, green is grime and rain streaks, blue is
 * chipped paint, alpha is a branching star fracture for window panes. */
function patina() {
  let seed = 197312
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const size = 512,
    pixels = new Uint8Array(size * size * 4)
  const field = new Float32Array(size * size)
  for (const period of [128, 64, 32, 16, 8, 4, 2, 1]) {
    const count = size / period
    const noise = Float32Array.from({ length: count * count }, () => rand() - 0.5)
    const power = 0.235 * (period / 32) ** 0.15
    for (let y = 0; y < size; y++) {
      const row = Math.floor(y / period),
        next = (row + 1) % count,
        v = smooth((y % period) / period)
      for (let x = 0; x < size; x++) {
        const a = Math.floor(x / period),
          b = (a + 1) % count,
          u = smooth((x % period) / period)
        field[y * size + x] +=
          power *
          mix(
            mix(noise[row * count + a], noise[row * count + b], u),
            mix(noise[next * count + a], noise[next * count + b], u),
            v
          )
      }
    }
  }
  for (let i = 0; i < field.length; i++) {
    pixels[i * 4] = Math.floor(255 * clamp(0.5 + field[i] + (rand() - 0.5) * 0.24))
    pixels[i * 4 + 1] = Math.floor(255 * clamp(0.46 - field[i] + (rand() - 0.5) * 0.72))
  }
  const dot = (x: number, y: number, r: number, ch: number, value: number) => {
    for (let j = Math.floor(y - r); j <= y + r + 1; j++)
      for (let i = Math.floor(x - r); i <= x + r + 1; i++) {
        const d = (i - x) ** 2 + (j - y) ** 2
        if (d > r * r + 1) continue
        const k = 4 * ((i & 511) + (j & 511) * size) + ch
        pixels[k] = Math.max(pixels[k], value * clamp(r * r + 1 - d))
      }
  }
  const stroke = (x: number, y: number, x2: number, y2: number, r: number, ch: number, value: number) => {
    const steps = Math.ceil(Math.hypot(x2 - x, y2 - y) * 1.5)
    for (let i = 0; i <= steps; i++) dot(mix(x, x2, i / steps), mix(y, y2, i / steps), r, ch, value)
  }
  for (let i = 0; i < 3300; i++) {
    const x = rand() * size,
      y = rand() * size,
      r = 0.35 + rand() ** 5 * 3.1
    dot(x, y, r, 2, 130 + rand() * 125)
    if (i % 5 === 0) stroke(x, y, x + rand() * 1.7, y - rand() ** 2 * 56, 0.4, 1, 206)
    if (i % 11 === 0) stroke(x, y, x + rand() ** 3 * 37, y + rand() * 3, 0.45, 2, 180)
  }
  const x = 316,
    y = 241
  const arms = 19,
    reach: number[][] = []
  for (let i = 0; i < arms; i++) {
    let a = (tau * (i + rand() * 0.63)) / arms,
      px = x,
      py = y
    const span = 90 + 240 * rand()
    for (let j = 0; j < 13; j++) {
      const r = (span * (j + 1)) / 13
      a += (rand() - 0.5) * 0.16
      const nx = x + Math.sin(a) * r,
        ny = y + Math.cos(a) * r
      if (Math.min(nx, ny) < 2 || Math.max(nx, ny) > size - 2) break
      stroke(px, py, nx, ny, j < 3 ? 1.12 : 0.64, 3, 200 + 55 * rand())
      if (j > 2 && rand() > 0.62)
        stroke(nx, ny, nx + 27 * Math.sin(a + 0.57), ny + 27 * Math.cos(a + 0.57), 0.48, 3, 146)
      if (j === 1 && i !== 0) stroke(nx, ny, reach[i - 1][0], reach[i - 1][1], 0.68, 3, 214)
      if (j === 1) reach.push([nx, ny])
      px = nx
      py = ny
    }
  }
  for (let i = 0; i < 140; i++) dot(x + (rand() - 0.5) * 47, y + (rand() - 0.5) * 47, rand() * 3, 3, 238)
  const texture = new T.DataTexture(pixels, size, size)
  texture.magFilter = T.LinearFilter
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
}

const varyings = /* glsl */ `
varying vec3 panel;
varying vec3 worldPanel;
varying vec2 surface;
varying vec3 paneNormal;
varying float rubbed;
varying vec4 running; // on a wheel: depth into it, height over the hub, radius, 1
varying vec4 coating; // see looks in lacquer.ts
`
// Traffic steering and spin happen in the vertex stage to keep all four wheels
// in the same draw as the car. Parked accessories use smaller negative values.
const axlePose = /* glsl */ `
uniform vec3 axle;
uniform mat4 unsprung;
uniform float cabin;
uniform vec4 hub;
uniform float bogie;
uniform vec4 terrain;
vec3 wheelPose(vec3 v, float steer){
  float sn=sin(axle.x),cs=cos(axle.x);
  v.yz=mat2(cs,sn,-sn,cs)*v.yz;
  sn=sin(steer);cs=cos(steer);
  v.xz=mat2(cs,-sn,sn,cs)*v.xz;
  return v;
}
`
const mount = /* glsl */ `
panel=position;
surface=vec2(finish,strike.x);
rubbed=strike.y;
paneNormal=normal;
running=vec4(0.);
if(finish< -1.5){
  vec3 center = vec3(sign(position.x)*hub.x,hub.y,position.z<0.?hub.z:hub.w);
  if(abs(position.z-bogie)<abs(position.z-center.z))center.z=bogie;
  vec3 spun = wheelPose(position-center,position.z<0.?axle.y:0.);
  transformed=(unsprung*vec4(center+spun,1.)).xyz;
  running=vec4(sign(position.x)*(position.x-center.x),spun.y/hub.y,length(position.yz-center.yz)/hub.y,1.);
  surface.x=-finish-2.;
} else if(finish<-.95){
  transformed=cabin>.5 ? vec3(0.) : swingBlade(position);
  surface.x=.074;
} else if(finish<0.){
  // The cheap dashboard and mirrors are baked into the body batch.
  // Collapse their triangles only while the instrumented parts are visible.
  surface.x=-(finish+.5)*4.;
  if(cabin>.5)transformed=vec3(0.);
}
worldPanel=(modelMatrix*vec4(transformed,1.)).xyz;
if(finish>=0. && abs(position.x)<.2 && length(position.yz)<hub.y*1.08 && modelMatrix[3].y-terrain.x<hub.y+.42){
  // A wheel with a mesh of its own is modelled around its hub.
  running=vec4(abs(position.x),(mat3(modelMatrix)*position).y/hub.y,length(position.yz)/hub.y,1.);
}
coating=lookOf(surface.x>7.5?surface.x-8.:surface.x);
`
const gloss = { outside: { value: Object.values(outside) }, inside: { value: Object.values(inside) } }
const plain = () => vehicleLight.terrain.value.w < 0.5
let tile: T.DataTexture | undefined
export const weathering = () => (tile ??= patina())
export type Axles = { x: number; y: number; front: number; rear: number; rear2?: number }
export function makeEnamel(density = 0, van = false, wheels?: Axles, interior = false, age = 1) {
  const clear = density > 0
  const mat = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    transparent: clear,
    depthWrite: !clear,
    forceSinglePass: true,
  })
  const cabin = { value: interior ? 1 : 0 },
    unsprung = { value: new T.Matrix4() },
    shafts = { value: new T.Vector4() },
    bladeRotation = { value: new T.Vector4(1, 0, 1, 0) },
    curve = { value: new T.Vector3() },
    signal = { value: new T.Vector3() },
    lens = { value: new T.Vector4(0.55, 0.603, 0.536, 0.616) },
    rotor = { value: new T.Vector4() },
    brake = { value: 0 },
    headlights = { value: 1 },
    axle = { value: new T.Vector3(0, 0, van ? 1 : 0) },
    paint = { value: new T.Color(0xffffff) },
    paint2 = { value: new T.Color(0xffffff) },
    flake = { value: 0 },
    years = { value: age },
    turn = { value: new T.Vector3() },
    hub = {
      value: wheels
        ? new T.Vector4(wheels.x, wheels.y, wheels.front, wheels.rear)
        : van
          ? new T.Vector4(0.982, 0.356, -1.591, 1.591)
          : new T.Vector4(0.733, 0.31, -1.273, 1.245),
    }
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, vehicleLight)
    shader.uniforms.beads = { value: waterBeads() }
    shader.uniforms.oxide = { value: weathering() }
    shader.uniforms.outside = gloss.outside
    shader.uniforms.inside = gloss.inside
    shader.uniforms.age = years
    shader.uniforms.paint = paint
    shader.uniforms.paint2 = paint2
    shader.uniforms.flake = flake
    shader.uniforms.turn = turn
    shader.uniforms.cabin = cabin
    shader.uniforms.warning = signal
    shader.uniforms.optics = lens
    shader.uniforms.rotor = rotor
    shader.uniforms.stopLight = brake
    shader.uniforms.density = { value: density }
    shader.uniforms.ignition = headlights
    shader.uniforms.axle = axle
    shader.uniforms.unsprung = unsprung
    shader.uniforms.shafts = shafts
    shader.uniforms.bladeRotation = bladeRotation
    shader.uniforms.curve = curve
    shader.uniforms.bogie = { value: wheels?.rear2 ?? 100.0 }
    shader.uniforms.hub = hub
    shader.vertexShader =
      'attribute float finish; attribute vec2 strike;\n' +
      varyings +
      axlePose +
      bladePose +
      looks +
      shader.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          '#include <beginnormal_vertex>\n if(finish< -1.5)objectNormal=mat3(unsprung)*wheelPose(objectNormal,position.z<0.?axle.y:0.);'
        )
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + mount)
    shader.fragmentShader =
      (plain() ? '#define PLAIN\n' : '') +
      'uniform sampler2D oxide,beads; uniform vec3 axle,warning,turn,paint,paint2; uniform float flake; uniform vec4 optics,rotor,hub; uniform float stopLight,density,ignition,cabin,age,rainfall;\n' +
      varyings +
      reflections +
      (clear ? bladeFilm : '') +
      (clear
        ? shader.fragmentShader.replace('#include <opaque_fragment>', panes + '\n#include <opaque_fragment>')
        : shader.fragmentShader
            .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + surfacing + scars)
            .replace('#include <opaque_fragment>', lustre + optics + '\n#include <opaque_fragment>'))
  }
  // Two programs, one for metal and one for glass, lighter on Performance.
  mat.customProgramCacheKey = () => (clear ? 'vehicle glass' : 'vehicle metal') + (plain() ? ' plain' : '')
  let drawn = plain()
  mat.onBeforeRender = () => {
    if (drawn === plain()) return
    drawn = !drawn
    mat.needsUpdate = true
  }
  return {
    mat,
    brake,
    headlights,
    cabin,
    /** Colours of the finishes `paint` and `paint2`, see coats.ts. */
    paint: paint.value,
    paint2: paint2.value,
    /** 0 solid enamel, 1 metallic. */
    flake,
    /** 0 fresh from the works, 1 fifteen winters on the street. */
    age: years,
    /** Left and right indicator and reversing lamp, 0 to 1. */
    turn: turn.value,
    axle: axle.value,
    hub: hub.value,
    lamps: lens.value,
    unsprung: unsprung.value,
    signal: signal.value,
    rotor: rotor.value,
    shafts: shafts.value,
    rotation: bladeRotation.value,
    curve: curve.value,
  }
}

export { roadLight } from './stance.ts'
export { turnSignals } from './optics.ts'
