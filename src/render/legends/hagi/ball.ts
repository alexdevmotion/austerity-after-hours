import * as T from 'three'
import { radius, type Ball } from '../../../legends/hagi/ball.ts'
import { pathMax } from '../../../legends/hagi/round.ts'
import { gloss } from '../../gloss.ts'
import { goal } from './layout.ts'

const golden = (1 + Math.sqrt(5)) / 2
const unit = (p: number[]) => {
  const d = Math.hypot(...p)
  return `vec3(${p.map((v) => (v / d).toFixed(5)).join(',')})`
}
/** One of each opposite pair: six black pentagons and ten white hexagons. */
const five = [
  [0, 1, golden],
  [0, 1, -golden],
  [1, golden, 0],
  [1, -golden, 0],
  [golden, 0, 1],
  [golden, 0, -1],
]
const six = [
  [1, 1, 1],
  [1, 1, -1],
  [1, -1, 1],
  [1, -1, -1],
  [0, 1 / golden, golden],
  [0, 1 / golden, -golden],
  [1 / golden, golden, 0],
  [1 / golden, -golden, 0],
  [golden, 0, 1 / golden],
  [golden, 0, -1 / golden],
]
/** Thirty-two stitched panels, cut in the shader from a plain sphere. */
function leather() {
  const mat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.42 })
  mat.name = 'Minge'
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 hide;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nhide=position;')
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 hide;
void panel(vec3 n,vec3 axis,float plane,float dark,inout vec3 best){
  float d=abs(dot(n,axis))/plane;
  if(d>best.x){best.y=best.x;best.x=d;best.z=dark;}else best.y=max(best.y,d);
}
float smudge(vec3 p){return sin(p.x*61.+sin(p.y*47.)*2.)*sin(p.y*53.+sin(p.z*39.)*2.)*sin(p.z*57.+1.7);}`
      )
      .replace(
        '#include <map_fragment>',
        `
  vec3 n0=normalize(hide),best=vec3(0.);
  ${five.map((p) => `panel(n0,${unit(p)},.93917,1.,best);`).join('\n  ')}
  ${six.map((p) => `panel(n0,${unit(p)},.9149,0.,best);`).join('\n  ')}
  float gap=best.x-best.y;
  float aa=fwidth(gap)+.0015;
  float seam=1.-smoothstep(.004,.012+aa,gap);
  float dirt=smoothstep(.12,.7,smudge(n0*.9));
  vec3 paint=mix(vec3(.82,.81,.77),vec3(.018,.019,.024),best.z);
  paint=mix(paint,vec3(.19,.15,.09),dirt*.5);
  diffuseColor.rgb=paint*(1.-.62*seam);`
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
  {
    // Each panel is blown up a little and falls away at its stitching.
    float puff=smoothstep(0.,.05,gap)*.0022;
    vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);
    vec3 rx=cross(sy,normal),ry=cross(normal,sx);
    float det=dot(sx,rx);
    normal=normalize(abs(det)*normal-sign(det)*(dFdx(puff)*rx+dFdy(puff)*ry));
  }`
      )
      .replace(
        '#include <lights_fragment_end>',
        // Four racks, one real light: the far side never goes black.
        '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse+=diffuseColor.rgb*.17;'
      )
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>' + gloss('.12'))
  }
  return mat
}

let skin: T.Material | undefined
/** The one leather every ball is cut from. */
export const hide = () => (skin ??= leather())

const axis = new T.Vector3(),
  turn = new T.Quaternion()
/** A ball with its own weight of shadow under it. */
export class Leather {
  readonly mesh: T.Mesh
  readonly spot: T.Mesh
  constructor(root: T.Object3D, shade: T.Texture) {
    this.mesh = new T.Mesh(new T.SphereGeometry(radius, 30, 22), hide())
    this.mesh.castShadow = this.mesh.receiveShadow = true
    this.mesh.name = 'Minge'
    this.spot = new T.Mesh(
      new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({ map: shade, color: 0x05070a, transparent: true, depthWrite: false })
    )
    this.spot.renderOrder = 2
    this.spot.name = 'Umbra mingii'
    root.add(this.mesh, this.spot)
  }
  set visible(on: boolean) {
    this.mesh.visible = this.spot.visible = on
  }
  place(x: number, y: number, z: number) {
    this.mesh.position.set(x, y + 0.025, z)
    const h = Math.max(0, y - radius)
    const s = 0.27 + h * 0.5
    this.spot.position.set(x, 0.045, z)
    this.spot.scale.set(s, 1, s)
    ;(this.spot.material as T.MeshBasicMaterial).opacity = 0.8 / (1 + h * 5)
  }
  /** Turn it by its spin for dt seconds of its own time. `flip` is the frame
   * of the north goal, which looks the other way. */
  spin(b: Ball, dt: number, flip = false) {
    const s = flip ? -1 : 1
    axis.set(b.wx * s, b.wy, b.wz * s)
    const w = axis.length()
    if (w < 0.01 || dt <= 0) return
    // Past eight turns a second a camera sees a blur. Slow the print down so
    // that the direction of the spin can still be read.
    const seen = w < 24 ? w : 24 + (w - 24) * 0.3
    turn.setFromAxisAngle(axis.divideScalar(w), seen * dt)
    this.mesh.quaternion.premultiply(turn).normalize()
  }
}

/** The promised flight, drawn as short strokes that swell towards the eye,
 * and the mark on the goal it is meant for. */
export function promise(root: T.Object3D) {
  const n = pathMax
  const geo = new T.BufferGeometry()
  const at = new T.BufferAttribute(new Float32Array(n * 2 * 3), 3).setUsage(T.DynamicDrawUsage)
  const next = new T.BufferAttribute(new Float32Array(n * 2 * 3), 3).setUsage(T.DynamicDrawUsage)
  const run = new T.BufferAttribute(new Float32Array(n * 2 * 2), 2).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position', at)
  geo.setAttribute('next', next)
  geo.setAttribute('run', run)
  const index: number[] = []
  for (let i = 0; i < n - 1; i++) index.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2)
  geo.setIndex(index)
  const uniforms = {
    ink: { value: new T.Color(0xffffff) },
    clock: { value: 0 },
    show: { value: 0 },
    end: { value: 1 },
  }
  const line = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      vertexShader: `attribute vec3 next;attribute vec2 run;varying vec2 s;
void main(){
  s=run;
  vec4 a=modelViewMatrix*vec4(position,1.),b=modelViewMatrix*vec4(next,1.);
  vec2 d=normalize(b.xy/-b.z-a.xy/-a.z+vec2(1e-6,0.));
  a.xy+=vec2(-d.y,d.x)*run.y*(.021+.0021*-a.z);
  gl_Position=projectionMatrix*a;
}`,
      fragmentShader: `varying vec2 s;uniform vec3 ink;uniform float clock,show,end;
void main(){
  float dash=fract(s.x*1.15-clock*1.6);
  float a=smoothstep(0.,.1,dash)*(1.-smoothstep(.55,.68,dash));
  a*=smoothstep(.35,1.1,s.x)*(1.-smoothstep(end*.55,end,s.x))*(1.-smoothstep(.55,1.,abs(s.y)));
  gl_FragColor=vec4(ink*1.35,a*show*.9);
}`,
    })
  )
  line.frustumCulled = false
  line.name = 'Traiectorie'
  line.renderOrder = 9
  const mark = new T.Mesh(
    new T.PlaneGeometry(0.9, 0.9),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      side: T.DoubleSide,
      vertexShader:
        'varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 p;uniform vec3 ink;uniform float clock,show;
void main(){
  float r=length(p),a=atan(p.y,p.x);
  float w=fwidth(r)+.015;
  float ring=1.-smoothstep(.03,.03+w,abs(r-.62-.05*sin(clock*4.)));
  ring*=smoothstep(.0,.12,abs(fract(a/1.5708+.5)-.5)-.09);
  float dot0=1.-smoothstep(.05,.05+w,r);
  float dark=(1.-smoothstep(.0,.22,abs(r-.62)))*.3;
  float ink0=max(ring,dot0);
  gl_FragColor=vec4(ink*ink0*1.3,max(ink0,dark)*show);
}`,
    })
  )
  mark.name = 'Ochire'
  mark.renderOrder = 10
  line.position.set(goal.x, 0.03, goal.z)
  root.add(line, mark)
  const calm = new T.Color(0xfff3cf),
    risky = new T.Color(0xffb02e),
    stop = new T.Color(0xff4a30)
  return {
    line,
    mark,
    update(
      path: Float32Array,
      count: number,
      aim: { x: number; y: number },
      risk: number,
      show: number,
      t: number
    ) {
      line.visible = mark.visible = show > 0.01
      if (!line.visible) return
      uniforms.clock.value = t
      uniforms.show.value = show
      uniforms.ink.value.lerp(risk === 2 ? stop : risk ? risky : calm, 0.2)
      const a = at.array as Float32Array,
        b = next.array as Float32Array,
        r = run.array as Float32Array
      let far = 0
      for (let i = 0; i < n; i++) {
        const k = Math.min(i, count - 1) * 3,
          j = Math.min(i + 1, count - 1) * 3
        if (i && i < count)
          far += Math.hypot(path[k] - path[k - 3], path[k + 1] - path[k - 2], path[k + 2] - path[k - 1])
        for (let s = 0; s < 2; s++) {
          const o = (i * 2 + s) * 3
          for (let c = 0; c < 3; c++) {
            a[o + c] = path[k + c]
            b[o + c] = j === k ? 2 * path[k + c] - path[Math.max(0, k - 3) + c] : path[j + c]
          }
          r[(i * 2 + s) * 2] = far
          r[(i * 2 + s) * 2 + 1] = s * 2 - 1
        }
      }
      uniforms.end.value = Math.max(4, far)
      at.needsUpdate = next.needsUpdate = run.needsUpdate = true
      mark.position.set(goal.x + aim.x, aim.y, goal.z - 0.04)
    },
  }
}

/** Water off the grass, off the ball and off a diving keeper. */
const drops = 220
export function spray(root: T.Object3D) {
  const geo = new T.BufferGeometry()
  const from = new T.BufferAttribute(new Float32Array(drops * 3), 3),
    push = new T.BufferAttribute(new Float32Array(drops * 4), 4)
  geo.setAttribute('position', from)
  geo.setAttribute('push', push)
  ;(push.array as Float32Array).fill(-99)
  const uniforms = { clock: { value: 0 }, tall: { value: 540 } }
  const points = new T.Points(
    geo,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `attribute vec4 push;uniform float clock,tall;varying float a;
void main(){
  float t=clock-push.w;
  vec3 p=position+push.xyz*t*(1.-.35*t)-vec3(0.,4.9*t*t,0.);
  a=(t<0.||t>1.1||p.y<.02)?0.:1.-smoothstep(.35,1.,t);
  vec4 q=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*q;
  gl_PointSize=a>0.?clamp(tall*.022*(.5+fract(push.x*17.))/-q.z,1.,9.):0.;
}`,
      fragmentShader: `varying float a;void main(){
  float r=length(gl_PointCoord-.5)*2.;
  gl_FragColor=vec4(vec3(.86,.93,1.)*1.2,a*.62*(1.-smoothstep(.3,1.,r)));}`,
    })
  )
  points.name = 'Stropi'
  points.frustumCulled = false
  points.renderOrder = 8
  root.add(points)
  let head = 0,
    seed = 1
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  return {
    points,
    /** The clock may run slowly, or go back for a replay. */
    update(t: number, height: number) {
      if (t < uniforms.clock.value - 0.05) (push.array as Float32Array).fill(-99)
      if (t < uniforms.clock.value - 0.05) push.needsUpdate = true
      uniforms.clock.value = t
      uniforms.tall.value = height
    },
    burst(x: number, y: number, z: number, vx: number, vz: number, power: number, count: number) {
      const a = from.array as Float32Array,
        b = push.array as Float32Array
      for (let i = 0; i < count; i++) {
        const k = head++ % drops
        const turn = rand() * Math.PI * 2,
          out = Math.sqrt(rand()) * 1.3 * power
        a.set([x + Math.cos(turn) * 0.08, y + 0.03, z + Math.sin(turn) * 0.08], k * 3)
        b.set(
          [
            Math.cos(turn) * out + vx * rand() * 0.3,
            (0.8 + 2.4 * rand()) * power,
            Math.sin(turn) * out + vz * rand() * 0.3,
            uniforms.clock.value - rand() * 0.02,
          ],
          k * 4
        )
      }
      from.needsUpdate = push.needsUpdate = true
    },
  }
}

const trail = 26
/** A pale streak behind a struck ball, so that its bend can be read against
 * a dark terrace forty metres away. */
export function wake(root: T.Object3D) {
  const geo = new T.BufferGeometry()
  const at = new T.BufferAttribute(new Float32Array(trail * 6), 3).setUsage(T.DynamicDrawUsage)
  const next = new T.BufferAttribute(new Float32Array(trail * 6), 3).setUsage(T.DynamicDrawUsage)
  const side = new Float32Array(trail * 4)
  const index: number[] = []
  for (let i = 0; i < trail; i++) {
    side.set([i / (trail - 1), -1, i / (trail - 1), 1], i * 4)
    if (i) index.push(i * 2 - 2, i * 2 - 1, i * 2 + 1, i * 2 - 2, i * 2 + 1, i * 2)
  }
  geo.setAttribute('position', at)
  geo.setAttribute('next', next)
  geo.setAttribute('side', new T.BufferAttribute(side, 2))
  geo.setIndex(index)
  const show = { value: 0 }
  const mesh = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      uniforms: { show },
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      vertexShader: `attribute vec3 next;attribute vec2 side;varying vec2 s;
void main(){
  s=side;
  vec4 a=modelViewMatrix*vec4(position,1.),b=modelViewMatrix*vec4(next,1.);
  vec2 d=normalize(b.xy/-b.z-a.xy/-a.z+vec2(1e-6,0.));
  a.xy+=vec2(-d.y,d.x)*side.y*(.1-.075*side.x);
  gl_Position=projectionMatrix*a;
}`,
      fragmentShader: `varying vec2 s;uniform float show;
void main(){
  float a=pow(1.-s.x,1.6)*(1.-smoothstep(.2,1.,abs(s.y)));
  gl_FragColor=vec4(vec3(.95,.97,1.),a*show*.42);
}`,
    })
  )
  mesh.name = 'Dâră'
  mesh.frustumCulled = false
  mesh.renderOrder = 8
  root.add(mesh)
  const p = at.array as Float32Array,
    q = next.array as Float32Array
  let last = NaN
  return {
    mesh,
    /** `t` is the clock of the kick, which also runs in slow motion. */
    update(x: number, y: number, z: number, t: number, strength: number) {
      mesh.visible = t > 0 && strength > 0
      if (!mesh.visible) {
        last = NaN
        return
      }
      show.value = strength
      const fresh = !(t >= last)
      // One point every hundredth of a second of flight.
      const steps = fresh ? trail : Math.min(trail, Math.floor(t * 90) - Math.floor(last * 90))
      last = t
      if (steps > 0) p.copyWithin(steps * 6, 0, (trail - steps) * 6)
      const px = p[steps * 6] || x,
        py = p[steps * 6 + 1] || y,
        pz = p[steps * 6 + 2] || z
      for (let i = 0; i < Math.max(1, steps); i++) {
        const u = fresh || !steps ? 0 : i / steps
        for (let k = 0; k < 2; k++) {
          const o = (i * 2 + k) * 3
          p[o] = x + (px - x) * u
          p[o + 1] = y + (py - y) * u
          p[o + 2] = z + (pz - z) * u
        }
      }
      for (let i = 0; i < trail; i++) {
        const a = Math.max(0, i - 1) * 6,
          b = Math.min(trail - 1, i + 1) * 6
        for (let k = 0; k < 6; k++) {
          const axis = k % 3
          // The direction only: along the ribbon at this very point.
          q[i * 6 + k] = p[i * 6 + axis] + p[b + axis] - p[a + axis]
        }
      }
      at.needsUpdate = next.needsUpdate = true
    },
  }
}
