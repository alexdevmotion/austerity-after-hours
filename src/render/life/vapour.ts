import * as T from 'three'
import { random } from '../../city/atlas.ts'
import type { Vec } from '../../city/batch.ts'
import { grainPixels, grainSize } from '../pavement.ts'

type Vent = {
  source: Vec
  wind: Vec
  colour: number
  size: number
  alpha: number
  seconds: number
  count?: number
}

let noise: T.DataTexture | undefined
function grain() {
  if (!noise) {
    noise = new T.DataTexture(grainPixels, grainSize, grainSize)
    noise.minFilter = noise.magFilter = T.LinearFilter
    noise.wrapS = noise.wrapT = T.RepeatWrapping
    noise.needsUpdate = true
  }
  return noise
}

/** One draw per group of vents. Each puff is carried in local space and
 * expanded in eye space so it also billows in the pavement reflections. */
export function vapour(parent: T.Object3D, vents: Vent[]) {
  const geo = new T.BufferGeometry()
  const origin: number[] = [],
    velocity: number[] = [],
    shade: number[] = [],
    cycle: number[] = [],
    uv: number[] = [],
    index: number[] = []
  const rng = random(781)
  for (const vent of vents) {
    const n = vent.count ?? 10
    const rgb = new T.Color(vent.colour)
    for (let i = 0; i < n; i++) {
      const o = origin.length / 3,
        h = vent.size
      const x = vent.wind[0] + (rng() - 0.5) * h * 0.64
      const y = vent.wind[1] * (0.81 + rng() * 0.27)
      const z = vent.wind[2] + (rng() - 0.5) * h * 0.67
      const phase = i / n,
        rate = 1 / vent.seconds,
        seed = rng() * 90
      for (const [u, v] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        origin.push(...vent.source)
        velocity.push(x, y, z)
        shade.push(rgb.r, rgb.g, rgb.b, vent.alpha)
        cycle.push(h, phase, rate, seed)
        uv.push(u, v)
      }
      index.push(o, o + 1, o + 2, o + 2, o + 3, o)
    }
  }
  geo.setIndex(index)
  for (const [name, data, size] of [
    ['position', origin, 3],
    ['drift', velocity, 3],
    ['pigment', shade, 4],
    ['cycle', cycle, 4],
    ['uv', uv, 2],
  ] as const)
    geo.setAttribute(name, new T.Float32BufferAttribute(data, size))
  geo.computeBoundingSphere()
  geo.boundingSphere!.radius += Math.max(...vents.map((v) => v.size + Math.hypot(...v.wind)))
  const uniforms = { time: { value: 0 }, field: { value: grain() } }
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms,
    vertexShader: `
      attribute vec3 drift;
      attribute vec4 pigment,cycle;
      uniform float time;
      varying vec4 smoke;
      varying vec2 offset;
      varying vec2 wind;
      void main(){
        float phase = fract(cycle.y+time*cycle.z);
        vec3 p = position + drift * vec3(phase,.74+.26*phase,phase)*phase;
        float t=time*cycle.z;
        float w=cycle.x*(.18+.86*phase);
        p.x+=sin(7.*phase+cycle.w)*.14*w;
        p.z+=cos(6.*phase+cycle.w)*.11*w;
        vec4 v=modelViewMatrix*vec4(p,1.);
        smoke=pigment;
        smoke.a*=smoothstep(.0,.11,phase)*(1.-smoothstep(.19,1.,phase))*(1.-smoothstep(80.,203.,-v.z));
        smoke.a*=smoothstep(.0,w*.51,-v.z);
        offset=uv;
        wind=vec2(2.1*cycle.w+cos(phase),-.44*t-11.743*cycle.w);
        v.xy+=w*uv;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader: `
      uniform sampler2D field;
      varying vec4 smoke;
      varying vec2 offset;
      varying vec2 wind;
      void main(){
        vec2 st=(offset*2.7+wind)/512.;
        float n=.52*texture2D(field,st).r+.36*texture2D(field,st*3.1).g+.12*texture2D(field,st*11.).b;
        float a=smoothstep(.15,.82,n)*(1.-smoothstep(.04,1.,dot(offset,offset)+.19*(.51-n)));
        gl_FragColor=vec4(smoke.rgb,smoke.a*a);
      }`,
  })
  const mesh = new T.Mesh(geo, mat)
  mesh.name = 'Abur'
  parent.add(mesh)
  return (time: number, visible = true) => {
    mesh.visible = visible
    uniforms.time.value = time
  }
}

/** Short incandescent trails bend under gravity and cool to red. */
export function sparks(parent: T.Object3D, source: Vec, count: number, power = 1) {
  const geometry = new T.BufferGeometry()
  const position = new Float32Array(count * 6)
  const colour = new Float32Array(count * 6)
  geometry.setAttribute('position', new T.BufferAttribute(position, 3).setUsage(T.DynamicDrawUsage))
  geometry.setAttribute('color', new T.BufferAttribute(colour, 3).setUsage(T.DynamicDrawUsage))
  geometry.boundingSphere = new T.Sphere(new T.Vector3(), 7 * power)
  const mesh = new T.LineSegments(
    geometry,
    new T.LineBasicMaterial({
      blending: T.AdditiveBlending,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
    })
  )
  mesh.name = 'Scîntei'
  mesh.position.set(...source)
  parent.add(mesh)
  const rnd = random(5380)
  const paths = Array.from({ length: count }, () => ({
    phase: rnd(),
    speed: 0.86 + 0.42 * rnd(),
    dx: (rnd() - 0.5) * 6.7 * power,
    dy: (0.63 + rnd() * 3.04) * power,
    dz: rnd() * 2.58 * power,
  }))
  return (t: number, strength: number) => {
    mesh.visible = strength > 0.03
    if (!mesh.visible) return
    for (let i = 0; i < count; i++) {
      const path = paths[i]
      const age = ((t * path.speed + path.phase) % 1) * 0.92
      for (let j = 0; j < 2; j++) {
        const f = age - j * 0.026,
          o = i * 6 + j * 3
        position[o] = path.dx * f
        position[o + 1] = path.dy * f - 4.9 * f * f
        position[o + 2] = path.dz * f
        const glow = position[o + 1] + source[1] > 0.048 ? strength * (0.94 - j * 0.49) * (1 - age) : 0
        colour[o] = 4.6 * glow
        colour[o + 1] = glow * (2.78 - 2.61 * age)
        colour[o + 2] = glow * (0.71 - 0.68 * age)
      }
    }
    geometry.attributes.position.needsUpdate = geometry.attributes.color.needsUpdate = true
  }
}
