import * as T from 'three'
import { board as hoarding, half, height, net, slope, tube } from '../../../legends/hagi/ball.ts'
import { gloss } from '../../gloss.ts'
import { goal, northGoal } from './layout.ts'

const wide = half + tube,
  tall = height + tube
/** One grid of cords per panel, fine enough to swell where the ball hits. */
function panels() {
  const position: number[] = [],
    cord: number[] = [],
    slack: number[] = [],
    index: number[] = []
  const sheet = (
    n: number,
    m: number,
    at: (u: number, v: number) => readonly [number, number, number],
    size: readonly [number, number]
  ) => {
    const first = position.length / 3
    for (let j = 0; j <= m; j++)
      for (let i = 0; i <= n; i++) {
        const u = i / n,
          v = j / m
        position.push(...at(u, v))
        cord.push(u * size[0], v * size[1])
        // Tied along the frame and the pegs, loose in the middle.
        slack.push(Math.min(1, 4 * Math.min(u, 1 - u) + 0.05) * Math.min(1, 4.5 * Math.min(v, 1 - v) + 0.04))
      }
    for (let j = 0; j < m; j++)
      for (let i = 0; i < n; i++) {
        const a = first + j * (n + 1) + i
        index.push(a, a + 1, a + n + 2, a, a + n + 2, a + n + 1)
      }
  }
  const long = Math.hypot(net.foot - net.top, tall)
  sheet(30, 12, (u, v) => [(u * 2 - 1) * wide, v * tall, slope(v * tall)], [wide * 2, long])
  sheet(30, 5, (u, v) => [(u * 2 - 1) * wide, tall, v * net.top], [wide * 2, net.top])
  for (const s of [-1, 1])
    sheet(9, 12, (u, v) => [s * wide, v * tall, u * slope(v * tall)], [(net.foot + net.top) / 2, tall])
  const geo = new T.BufferGeometry()
  geo.setIndex(index)
  geo.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geo.setAttribute('cord', new T.Float32BufferAttribute(cord, 2))
  geo.setAttribute('slack', new T.Float32BufferAttribute(slack, 1))
  geo.computeVertexNormals()
  return geo
}

function pipe(a: readonly number[], b: readonly number[], r: number, sides: number) {
  const from = new T.Vector3(...a),
    to = new T.Vector3(...b)
  const geo = new T.CylinderGeometry(r, r, from.distanceTo(to), sides, 1)
  const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), to.clone().sub(from).normalize())
  return geo.applyQuaternion(q).translate(...from.add(to).multiplyScalar(0.5).toArray())
}
function merge(parts: T.BufferGeometry[]) {
  const position: number[] = [],
    normal: number[] = [],
    index: number[] = []
  for (const p of parts) {
    const n = position.length / 3
    position.push(...(p.getAttribute('position').array as Float32Array))
    normal.push(...(p.getAttribute('normal').array as Float32Array))
    for (const i of p.index!.array) index.push(n + i)
    p.dispose()
  }
  const geo = new T.BufferGeometry()
  geo.setIndex(index)
  geo.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geo.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
  return geo
}
/** Round posts in thick white gloss paint, chipped at the bottom. */
function frame() {
  const p: T.BufferGeometry[] = []
  for (const s of [-1, 1]) {
    p.push(pipe([s * wide, 0, 0], [s * wide, tall + tube, 0], tube, 16))
    p.push(pipe([s * wide, tall, 0.05], [s * wide, tall, net.top], 0.02, 6))
    p.push(pipe([s * wide, tall, net.top], [s * wide, 0, net.foot], 0.02, 6))
    p.push(pipe([s * wide, 0.02, 0.05], [s * wide, 0.02, net.foot], 0.018, 6))
  }
  p.push(pipe([-wide - tube, tall, 0], [wide + tube, tall, 0], tube, 16))
  p.push(pipe([-wide, 0.02, net.foot], [wide, 0.02, net.foot], 0.018, 6))
  return merge(p)
}

export interface Swell {
  /** Ball in the net, in goal coordinates, and how deep the cords give. */
  at: T.Vector3
  depth: number
  /** Seconds since it struck, for the ripple. */
  age: number
}
export function goals(root: T.Object3D) {
  const post = new T.MeshStandardMaterial({ color: 0xe9e9e2, roughness: 0.34 })
  post.name = 'Bare'
  post.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 rod;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nrod=position;')
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 rod;')
      .replace(
        '#include <color_fragment>',
        `
  float chip=fract(sin(dot(floor(vec2(atan(rod.z,rod.x-sign(rod.x)*${wide.toFixed(2)})*4.,rod.y*58.)),vec2(12.9,78.2)))*43758.5);
  float low=smoothstep(.62,.0,rod.y);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.1,.075),max(low*.5,step(.988-low*.3,chip)*.7*step(rod.y,1.9)));`
      )
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>' + gloss('.12'))
  }
  const steel = frame()
  const cords = panels()
  const swells: Swell[] = [goal, northGoal].map(() => ({ at: new T.Vector3(), depth: 0, age: 9 }))
  const nets = [goal, northGoal].map((g, i) => {
    const group = new T.Group()
    group.position.set(g.x, 0, g.z)
    // Local +Z is behind the line at both ends.
    group.rotation.y = i ? Math.PI : 0
    const bars = new T.Mesh(steel, post)
    bars.name = 'Poarta'
    bars.castShadow = bars.receiveShadow = true
    const uniforms = {
      hit: { value: new T.Vector4(0, 1, 1, 0) },
      ripple: { value: new T.Vector2(9, 0) },
    }
    const material = new T.MeshStandardMaterial({
      color: 0xd9d9cf,
      roughness: 0.9,
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
    })
    material.name = 'Plasa'
    material.customProgramCacheKey = () => 'hagi-net'
    material.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uniforms)
      s.vertexShader = s.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
attribute vec2 cord;attribute float slack;varying vec2 weave;uniform vec4 hit;uniform vec2 ripple;`
        )
        .replace(
          '#include <begin_vertex>',
          `
  vec3 transformed=position;
  weave=cord;
  // Its own weight, then the ball, then the shiver that runs out from it.
  vec3 away=normal*(dot(normal,position-vec3(0.,1.2,.6))<0.?-1.:1.);
  transformed.y-=slack*.05;
  float d=distance(position,hit.xyz);
  transformed+=away*slack*hit.w*exp(-d*d*.85);
  float wave=ripple.y*exp(-ripple.x*2.3)*exp(-d*.42)*sin(d*5.2-ripple.x*21.);
  transformed+=away*slack*wave;`
        )
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec2 weave;')
        .replace(
          '#include <alphatest_fragment>',
          `
  // Twelve-centimetre squares hung on the diagonal. Past a few metres the
  // cords are finer than a pixel and only their average is left.
  vec2 w=mat2(.7071,-.7071,.7071,.7071)*weave/.12;
  vec2 f=abs(fract(w)-.5);
  vec2 px=fwidth(w);
  float width=.034;
  vec2 line=smoothstep(.5-width-px,.5-width+px*.35,f);
  float fine=max(line.x,line.y);
  float veil=1.-(1.-2.*width)*(1.-2.*width);
  float blur=smoothstep(.22,.75,max(px.x,px.y));
  diffuseColor.a=mix(fine,veil*1.25,blur)*.86;
  if(diffuseColor.a<.01) discard;`
        )
    }
    const mesh = new T.Mesh(cords, material)
    mesh.name = 'Plasa'
    mesh.renderOrder = 3
    mesh.receiveShadow = true
    group.add(bars, mesh)
    root.add(group)
    return uniforms
  })
  flags(root)
  return {
    swells,
    update() {
      for (let i = 0; i < 2; i++) {
        const s = swells[i],
          u = nets[i]
        u.hit.value.set(s.at.x, s.at.y, s.at.z, s.depth)
        u.ripple.value.set(s.age, s.age < 3 ? 0.17 : 0)
      }
    },
  }
}

/** Four corner flags on bent canes. */
function flags(root: T.Object3D) {
  const cane = pipe([0, 0, 0], [0, 1.55, 0], 0.017, 6)
  const cloth = new T.PlaneGeometry(0.42, 0.3, 6, 3).translate(0.23, 1.38, 0)
  const geo = merge([cane, cloth])
  const n = geo.getAttribute('position').count
  const tint = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) tint.set(i < n - 28 ? [0.82, 0.8, 0.7] : [0.72, 0.09, 0.05], i * 3)
  geo.setAttribute('color', new T.BufferAttribute(tint, 3))
  const mesh = new T.InstancedMesh(
    geo,
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: T.DoubleSide }),
    4
  )
  const m = new T.Matrix4()
  let i = 0
  for (const g of [goal, northGoal])
    for (const s of [-1, 1])
      mesh.setMatrixAt(i, m.makeRotationY(0.4 + i++ * 0.35).setPosition(g.x + s * 34, 0, g.z))
  mesh.castShadow = true
  mesh.name = 'Stegulețe de colț'
  root.add(mesh)
}
export { hoarding }
