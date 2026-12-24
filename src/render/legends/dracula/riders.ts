import * as T from 'three'
import { Forms } from '../../../models/forms.ts'
import { terrain } from './camp.ts'

const { sin, cos, floor, PI } = Math
const tau = PI * 2
/** Down from the castle, through the camp by the road, and round the back of
 * it to begin again. */
const road = new T.CatmullRomCurve3(
  [
    [-44, -27],
    [-35, -14],
    [-26, -5],
    [-17.6, 0.8],
    [-9, 0.4],
    [0, 1.3],
    [9.5, 1.2],
    [19, -4.4],
    [27, -3],
    [36, 6],
    [30, 24],
    [12, 33],
    [-12, 33],
    [-33, 24],
    [-46, 2],
  ].map(([x, z]) => new T.Vector3(x, 0, z)),
  true
)
const steps = 400
const way = road.getSpacedPoints(steps)
for (const p of way) p.y = terrain(p.x, p.z)
export const roadLength = road.getLength()
/** A place on the road, in metres from its start. */
export function along(d: number, out: T.Vector3) {
  const u = ((((d / roadLength) % 1) + 1) % 1) * steps
  const i = floor(u)
  return out.lerpVectors(way[i % steps], way[(i + 1) % steps], u - i)
}

/** Horse and rider for the middle distance and a dark night. The joint tells
 * the four legs from the rest. */
function rider() {
  const f = new Forms()
  const hide = 0x1c110b,
    mane = 0x070504
  // `horizontal` lays a loft along z, tail to chest.
  f.loft(
    hide,
    0,
    [
      [-0.8, 0.05, 0.08, 1.2],
      [-0.72, 0.2, 0.22, 1.2],
      [-0.52, 0.29, 0.3, 1.17],
      [-0.2, 0.27, 0.28, 1.12],
      [0.15, 0.26, 0.31, 1.1],
      [0.48, 0.27, 0.33, 1.14],
      [0.68, 0.2, 0.29, 1.22],
      [0.8, 0.09, 0.15, 1.28],
    ],
    14,
    1,
    0,
    true
  )
  const neck: [number, number, number, number][] = [
    [1.12, 0.52, 0.17, 0.3],
    [1.4, 0.74, 0.13, 0.23],
    [1.7, 0.96, 0.095, 0.165],
    [1.92, 1.06, 0.085, 0.12],
    [1.97, 1.12, 0.05, 0.07],
  ]
  f.loft(
    hide,
    0,
    neck.map(([y, z, w, d]) => [y, w, d, z]),
    12
  )
  f.loft(
    hide,
    0,
    [
      [1.02, 0.06, 0.09, 1.9],
      [1.12, 0.085, 0.125, 1.86],
      [1.28, 0.07, 0.095, 1.77],
      [1.46, 0.05, 0.065, 1.67],
      [1.53, 0.035, 0.045, 1.63],
    ],
    10,
    1,
    0,
    true
  )
  for (const s of [-1, 1]) f.rod(hide, [s * 0.05, 1.95, 1.06], [s * 0.065, 2.09, 1.04], 0.03, 5, 0, 0.004)
  // Mane and tail stream back.
  for (let i = 0; i < 7; i++) {
    const t = i / 6
    const y = 1.98 - 0.62 * t,
      z = 0.98 - 0.52 * t
    f.panel(mane, [
      [0, y, z],
      [0.015, y - 0.1, z - 0.09],
      [0.03 * (i % 2 ? 1 : -1), y - 0.03, z - 0.34],
    ])
  }
  f.rod(mane, [0, 1.36, -0.74], [0.02, 1.32, -1.08], 0.055, 6, 0, 0.075)
  f.rod(mane, [0.02, 1.32, -1.08], [0, 1.0, -1.46], 0.075, 6, 0, 0.012)
  // Saddle cloth, and a breast strap.
  f.loft(
    0x3a0f0e,
    0,
    [
      [-0.42, 0.285, 0.3, 1.17],
      [-0.4, 0.31, 0.325, 1.16],
      [0.22, 0.3, 0.335, 1.12],
      [0.24, 0.27, 0.32, 1.11],
    ],
    14,
    1,
    0,
    true
  )
  const legs: [number, number][] = [
    [0.15, 0.56],
    [-0.15, 0.56],
    [0.16, -0.54],
    [-0.16, -0.54],
  ]
  legs.forEach(([x, z], i) => {
    f.joint = i + 1
    const back = i > 1 ? -0.1 : 0.03
    f.rod(hide, [x, 1.16, z], [x, 0.6, z + back], i > 1 ? 0.135 : 0.105, 8, 0, 0.05)
    f.rod(hide, [x, 0.63, z + back], [x, 0.14, z + back * 0.3], 0.05, 7, 0, 0.032)
    f.rod(mane, [x, 0.15, z + back * 0.3], [x, 0.0, z + 0.05], 0.04, 7, 0, 0.06)
  })
  f.joint = 0
  // Rider: a dark cloak over everything, a fur hat, a torch held up.
  const cloak = 0x120e0c
  const n = 14,
    m = 7
  f.patch(cloak, n, m, (i, j) => {
    const t = j / m,
      a = (i / n) * tau
    // Closed at the neck, spread over the horse behind him and blown back.
    const r = 0.1 + 0.2 * Math.min(1, t * 2.4) + 0.14 * t
    const back = Math.max(0, -cos(a)) * t * t
    return [
      sin(a) * r * (1.05 + 0.03 * sin(i * 2.1)),
      2.12 - 0.16 * Math.min(1, t * 3) - 0.72 * t + 0.34 * back,
      -0.02 + cos(a) * r * 0.86 - 0.62 * back,
    ]
  })
  f.ball(0x6a4a34, 0, 2.23, 0.03, 0.082, 0.115, 0.095, 10)
  f.ball(0x100b08, 0, 2.17, 0.075, 0.062, 0.075, 0.05, 8)
  f.loft(
    0x15100d,
    0,
    [
      [2.27, 0.11, 0.12, 0.01],
      [2.38, 0.115, 0.125, 0],
      [2.46, 0.07, 0.08, -0.01],
      [2.48, 0.01, 0.01, -0.01],
    ],
    12
  )
  for (const s of [-1, 1]) {
    f.rod(0x211711, [s * 0.18, 1.48, 0.02], [s * 0.36, 1.12, 0.28], 0.1, 8, 0, 0.07)
    f.rod(0x0d0a08, [s * 0.36, 1.14, 0.28], [s * 0.35, 0.68, 0.12], 0.065, 8, 0, 0.05)
    f.rod(0x0d0a08, [s * 0.35, 0.69, 0.08], [s * 0.36, 0.66, 0.31], 0.045, 7, 0, 0.03)
  }
  f.rod(cloak, [0.2, 1.98, 0.02], [0.41, 2.1, 0.26], 0.075, 8, 0, 0.048)
  f.rod(0x3a2616, [0.42, 1.98, 0.27], [0.4, 2.6, 0.26], 0.02, 6)
  f.rod(cloak, [-0.2, 1.9, 0.04], [-0.07, 1.52, 0.38], 0.065, 8, 0, 0.045)
  const g = f.geometry(true)
  g.setAttribute('leg', g.getAttribute('skinIndex'))
  g.deleteAttribute('skinIndex')
  g.deleteAttribute('skinWeight')
  return g
}

/** The voivode's horsemen: near ones with a body, and the rest of the column
 * as nothing but its torches. */
export function riders(quality: number) {
  const n = [14, 24, 30][quality],
    many = [70, 130, 170][quality]
  const clock = { value: 0 }
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, side: T.DoubleSide })
  material.onBeforeCompile = (s) => {
    s.uniforms.clock = clock
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 leg;uniform float clock;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
 float beat=clock*11.+float(gl_InstanceID)*2.1;
 if(leg.x>.5){
  float hind=step(2.5,leg.x),side=mod(leg.x,2.);
  float a=(.62*sin(beat+hind*2.6+side*.5)+.1);
  vec3 hip=vec3(0.,1.1,mix(.56,-.54,hind));
  vec3 q=transformed-hip;
  // The knee gives on the way forward.
  float fold=smoothstep(-.4,-.8,q.y)*max(0.,cos(beat+hind*2.6+side*.5));
  q.z-=fold*.34;q.y+=fold*.2;
  float c=cos(a),n=sin(a);
  transformed=hip+vec3(q.x,q.y*c-q.z*n,q.y*n+q.z*c);
 }
 transformed.y+=.09*sin(beat+.8);`
      )
  }
  material.customProgramCacheKey = () => 'riders-1462'
  const herd = new T.InstancedMesh(rider(), material, n)
  herd.name = 'Călăreții'
  herd.castShadow = true
  herd.frustumCulled = false
  const spots = new Float32Array(many * 4)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(many * 3), 3))
  g.setAttribute('spot', new T.BufferAttribute(spots, 4))
  const scale = { value: 600 }
  const lights = new T.Points(
    g,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.CustomBlending,
      blendSrc: T.OneFactor,
      blendDst: T.OneFactor,
      blendSrcAlpha: T.ZeroFactor,
      blendDstAlpha: T.OneFactor,
      uniforms: { clock, scale },
      vertexShader: /*glsl*/ `
attribute vec4 spot;uniform float clock,scale;varying float vBeat;
void main(){
 vec4 eye=viewMatrix*vec4(spot.xyz,1.);
 gl_Position=projectionMatrix*eye;
 vBeat=spot.w*(.78+.22*sin(clock*13.+spot.x*7.+spot.z*3.));
 gl_PointSize=clamp(scale*1.5/max(1.,-eye.z),9.,130.);
 if(spot.w<.01||eye.z>-.5)gl_Position=vec4(2.,2.,2.,1.);
}`,
      fragmentShader: /*glsl*/ `
varying float vBeat;
void main(){
 float r=length(gl_PointCoord-.5)*2.;
 vec3 c=vec3(3.,1.7,.6)*smoothstep(.2,.02,r)+vec3(1.,.4,.1)*(exp(-r*r*9.)*.5+.09*(1.-r)*(1.-r));
 gl_FragColor=vec4(c*vBeat*step(r,1.),1.);
}`,
    })
  )
  lights.name = 'Făcliile călăreților'
  lights.frustumCulled = false
  lights.renderOrder = 4
  const m = new T.Matrix4(),
    here = new T.Vector3(),
    ahead = new T.Vector3(),
    size = new T.Vector3()
  const root = new T.Group()
  root.add(herd, lights)
  return {
    root,
    scale,
    /** `since` seconds after the horn. */
    update(time: number, since: number) {
      root.visible = since > 0
      if (!root.visible) return
      clock.value = time
      const front = since * 11
      for (let i = 0; i < many; i++) {
        const near = i < n
        // Four abreast at the head, then a long tail of stragglers.
        const back = near
          ? i * 1.7 + 1.6 * sin(i * 3.7)
          : n * 1.7 + (i - n) * ((roadLength - n * 1.7 - 14) / (many - n))
        const d = front - back
        const lane = 1.25 * sin(i * 2.4) + (near ? 0 : 0.8 * sin(i * 5.1))
        const on = d > 0 ? 1 : 0
        along(d, here)
        along(d + 0.8, ahead)
        const yaw = Math.atan2(ahead.x - here.x, ahead.z - here.z)
        here.x += cos(yaw) * lane
        here.z -= sin(yaw) * lane
        if (near) {
          m.makeRotationY(yaw)
          m.scale(size.setScalar(on ? 1 : 0.0001))
          m.setPosition(here)
          herd.setMatrixAt(i, m)
        }
        spots[i * 4] = here.x + 0.4 * cos(yaw) + 0.26 * sin(yaw)
        spots[i * 4 + 1] = here.y + 2.72 + 0.09 * sin(time * 11 + i * 2.1 + 0.8)
        spots[i * 4 + 2] = here.z - 0.4 * sin(yaw) + 0.26 * cos(yaw)
        spots[i * 4 + 3] = on
      }
      herd.instanceMatrix.needsUpdate = true
      g.getAttribute('spot').needsUpdate = true
    },
  }
}
