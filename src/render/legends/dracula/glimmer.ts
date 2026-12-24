import * as T from 'three'
import { added } from './air.ts'

/** Lit glass carries through mist that hides the wall around it. One soft
 * card for each window, lantern and letter, drawn over the haze. */
const kinds: Record<string, { hue: number; size: number; power: number }> = {
  glow: { hue: 0xff9a44, size: 2.1, power: 0.5 },
  stained: { hue: 0xff7a4a, size: 2, power: 0.34 },
  lampglass: { hue: 0xffb45e, size: 1.7, power: 1 },
  doorway: { hue: 0xffa048, size: 3, power: 0.6 },
  dial: { hue: 0xffd9a0, size: 2.6, power: 0.22 },
}
/** Middle and outward normal of every separate pane in a merged mesh. */
function panes(g: T.BufferGeometry) {
  const p = g.getAttribute('position'),
    n = g.getAttribute('normal'),
    index = g.getIndex()!
  const owner = Array.from({ length: p.count }, (_, i) => i)
  const root = (i: number) => {
    while (owner[i] !== i) i = owner[i] = owner[owner[i]]
    return i
  }
  const first = new Map<string, number>()
  for (let i = 0; i < p.count; i++) {
    const key = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 20)).join()
    const have = first.get(key)
    if (have === undefined) first.set(key, i)
    else owner[root(i)] = root(have)
  }
  for (let i = 0; i < index.count; i += 3)
    for (const k of [1, 2]) owner[root(index.getX(i + k))] = root(index.getX(i))
  const out = new Map<number, { box: T.Box3; nx: number; nz: number }>()
  const v = new T.Vector3()
  for (let i = 0; i < p.count; i++) {
    const r = root(i)
    let c = out.get(r)
    if (!c) out.set(r, (c = { box: new T.Box3(), nx: 0, nz: 0 }))
    c.box.expandByPoint(v.fromBufferAttribute(p, i))
    c.nx += n.getX(i)
    c.nz += n.getZ(i)
  }
  return out.values()
}
export type Glimmer = ReturnType<typeof glimmer>
export function glimmer(sources: Iterable<[string, T.BufferGeometry]>, neon: readonly T.Vector4[]) {
  const at: number[] = [],
    tone: number[] = []
  const hue = new T.Color(),
    mid = new T.Vector3()
  for (const [name, g] of sources) {
    const kind = kinds[name]
    if (!kind) continue
    hue.setHex(kind.hue).multiplyScalar(kind.power)
    for (const { box, nx, nz } of panes(g)) {
      box.getCenter(mid)
      // Clear of the reveal it sits in. A lantern shines all round.
      const l = Math.hypot(nx, nz)
      const out = l > 0.5 ? 0.7 / l : 0
      at.push(mid.x + nx * out, mid.y, mid.z + nz * out, kind.size)
      tone.push(hue.r, hue.g, hue.b)
    }
  }
  hue.setHex(0xff2414).multiplyScalar(0.55)
  for (const l of neon) {
    at.push(l.x, l.y, l.z, l.w)
    tone.push(hue.r, hue.g, hue.b)
  }
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  g.setIndex([0, 1, 2, 0, 2, 3])
  g.setAttribute('at', new T.InstancedBufferAttribute(new Float32Array(at), 4))
  g.setAttribute('tone', new T.InstancedBufferAttribute(new Float32Array(tone), 3))
  g.instanceCount = at.length / 4
  const uniforms = { night: { value: 0 }, time: { value: 0 } }
  const m = new T.ShaderMaterial({
    ...added,
    uniforms,
    vertexShader: /*glsl*/ `
attribute vec4 at;attribute vec3 tone;uniform float night,time;
varying vec2 vUv;varying vec3 vTone;varying float vFar;
void main(){
 vec4 eye=modelViewMatrix*vec4(at.xyz,1.);
 float far=length(eye.xyz);
 // Never thinner than a grain of light, however far down the valley.
 float size=max(at.w,far*.0042);
 vUv=position.xy;vFar=smoothstep(40.,260.,far);
 float s=at.x*3.1+at.z*1.7;
 float breath=.9+.07*sin(time*7.9+s)+.03*sin(time*19.+s*2.);
 vTone=tone*night*breath*exp(-far/950.)*mix(at.w<1.9?.4:.13,1.,vFar)*smoothstep(1.5,11.,far)*min(1.,at.w*1.6/size);
 eye.xy+=position.xy*size;
 gl_Position=projectionMatrix*eye;
 if(night<.02||eye.z>-1.)gl_Position=vec4(2.,2.,2.,1.);
}`,
    fragmentShader: /*glsl*/ `
varying vec2 vUv;varying vec3 vTone;varying float vFar;
void main(){
 float r=dot(vUv,vUv);if(r>1.)discard;
 float rim=1.-r;
 gl_FragColor=vec4(vTone*rim*rim*(exp(-r*4.)*.42+exp(-r*42.)*1.6*vFar),1.);
}`,
  })
  const mesh = new T.Mesh(g, m)
  mesh.name = 'Lumini în ceață'
  mesh.frustumCulled = false
  mesh.renderOrder = 7
  return { mesh, uniforms }
}
