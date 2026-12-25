import * as T from 'three'
import {
  captain as post,
  hearth,
  pavilion,
  rampart,
  stores,
  tents,
  type Memory,
} from '../../../legends/dracula/memory.ts'
import type { Flame } from '../../../legends/dracula/plan.ts'
import { captain, sentry, type Sentry } from '../../../models/legends/folk-1462.ts'
import { cup, dragonBanner } from '../../../models/legends/vlad-things.ts'
import { added, fires } from './air.ts'
import {
  cressets,
  drawCamp,
  drawCastle,
  drawGround,
  drawNow,
  drawThen,
  drawYard,
  rimCup,
  terrain,
} from './camp.ts'
import { cookie } from './lights.ts'
import type { Mason } from './mason.ts'
import { metres, type Palette } from './materials.ts'
import { canvas } from './paint.ts'
import { riders } from './riders.ts'

const { sin, cos, max, min, hypot, PI } = Math
const { smoothstep: smooth, lerp } = T.MathUtils

/** `camp` and `wall` look at the same field from below and from above. The
 * well is one place at three times: 1462, this year, and this morning. */
export type Era = 'camp' | 'wall' | 'then' | 'now' | 'dawn'

const noise = /*glsl*/ `
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float soft(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float cloud(vec2 p){return soft(p)*.5+soft(p*2.1+4.)*.27+soft(p*4.3+9.)*.15+soft(p*8.7+2.)*.08;}
`
/** Where the moon stands: behind the castle, seen from the camp. */
const moon = new T.Vector3(-0.56, 0.36, -0.7).normalize()

function sky() {
  const uniforms = {
    time: { value: 0 },
    fire: { value: 0 },
    day: { value: 0 },
    ridge: { value: 0 },
    moon: { value: moon },
  }
  const mesh = new T.Mesh(
    new T.SphereGeometry(190, 32, 20),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      fog: false,
      uniforms,
      vertexShader: /*glsl*/ `
varying vec3 vWay;
void main(){vWay=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_Position.z=gl_Position.w*.99999;}`,
      fragmentShader: /*glsl*/ `
varying vec3 vWay;uniform float time,fire,day,ridge;uniform vec3 moon;
${noise}
void main(){
 vec3 d=normalize(vWay);
 float up=max(0.,d.y);
 vec3 c=mix(vec3(.021,.032,.062),vec3(.0035,.0065,.018),smoothstep(0.,.55,up));
 float near=dot(d,moon);
 c+=vec3(.05,.065,.1)*pow(max(0.,near),9.)*.55;
 // Stars, fewer towards the horizon and none in front of the moon.
 vec2 s=vec2(atan(d.x,d.z)*46.,d.y*62.);
 vec2 cell=floor(s),in1=fract(s)-.5;
 float h=hash(cell+3.);
 vec2 off=(vec2(hash(cell+11.),hash(cell+17.))-.5)*.6;
 float twinkle=.7+.3*sin(time*(2.+4.*h)+h*40.);
 c+=vec3(.75,.85,1.)*step(.9,h)*smoothstep(.085,.0,length(in1-off))*(.25+.75*hash(cell+7.))*twinkle*smoothstep(.03,.3,d.y)*1.1;
 // The disc, with its seas.
 vec3 side=normalize(cross(moon,vec3(0.,1.,0.))),top=cross(side,moon);
 vec2 m=vec2(dot(d,side),dot(d,top))/.034;
 float r=length(m);
 float disc=smoothstep(1.,.94,r)*step(0.,near);
 c=mix(c,vec3(1.45,1.5,1.5)*(.72+.42*cloud(m*1.3+5.))*(1.-.18*r*r),disc);
 // Thin cloud drifting across, silver by the moon and copper over the fires.
 vec2 p=d.xz/(d.y+.16);
 float veil=smoothstep(.46,.86,cloud(p*1.25+vec2(time*.012,0.)))*smoothstep(-.02,.2,d.y);
 c=mix(c,vec3(.02,.026,.042)+vec3(.24,.28,.36)*pow(max(0.,near),14.)+vec3(.21,.065,.018)*fire*smoothstep(.75,0.,up),veil*.72);
 c+=vec3(.33,.095,.02)*fire*exp(-up*7.5)*.42;
 // Morning, for the last visit to the well.
 vec3 morning=mix(vec3(1.05,.62,.36),vec3(.3,.42,.62),smoothstep(0.,.5,up));
 c=mix(c,morning,day);
 // Two ridges of the mountains, over the wall of the yard.
 float way=atan(d.x,-d.z);
 float far=.13+.16*cloud(vec2(way*2.6+7.,2.)),close=.07+.13*cloud(vec2(way*4.1+3.,9.))+.006*hash(vec2(floor(way*260.),1.));
 c=mix(c,mix(vec3(.012,.018,.034),vec3(.5,.4,.42),day),ridge*smoothstep(.004,-.004,d.y-far));
 c=mix(c,mix(vec3(.006,.01,.018),vec3(.2,.19,.21),day),ridge*smoothstep(.003,-.003,d.y-close));
 gl_FragColor=vec4(c,1.);
}`,
    })
  )
  mesh.name = 'Cer 1462'
  mesh.frustumCulled = false
  mesh.renderOrder = -10
  return { mesh, uniforms }
}

/** The tent he set alight, and two more that caught while he climbed. */
const blazing = [pavilion, tents[8], tents[3]]
/** Striped cotton, a lamp behind it, and what a torch does to that. */
function canvasOf(uniforms: Record<string, T.IUniform>) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: T.DoubleSide })
  m.name = 'Pânză de cort'
  m.color.setScalar(2 * 0.62)
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms)
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSpot;varying float vLamp;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vSpot=position;vLamp=uv.y;')
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec3 vSpot;varying float vLamp;uniform float time,lamp;uniform vec4 blazes[${blazing.length}];\n${noise}`
      )
      .replace(
        '#include <map_fragment>',
        `
 vec2 weave=vec2(vSpot.x+vSpot.z,vSpot.y);
 diffuseColor.rgb*=.74+.42*cloud(weave*1.7)+.1*soft(weave*vec2(34.,9.));
 float gone=0.,rim=0.;
 float mine=0.;vec2 heart=vec2(0.);
 for(int i=0;i<${blazing.length};i++){
  vec4 b=blazes[i];
  float k=smoothstep(b.z+.5,b.z+.3,distance(vSpot.xz,b.xy))*b.w;
  if(k>mine){mine=k;heart=b.xy;}
 }
 if(mine>0.){
  float eaten=cloud(vec2(atan(vSpot.x-heart.x,vSpot.z-heart.y)*3.4,vSpot.y*.8))*.75+.3-vSpot.y*.045;
  gone=mine*.92-eaten;
  if(gone>0.)discard;
  rim=smoothstep(-.09,0.,gone);
  diffuseColor.rgb*=1.-.85*smoothstep(-.3,-.04,gone);
 }`
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
 float beat=.9+.1*sin(time*3.1+floor(vSpot.x*.2)*4.)+.04*sin(time*11.+vSpot.z);
 totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.55,.22)*vLamp*lamp*beat*(1.+3.*mine);
 totalEmissiveRadiance+=vec3(3.2,.8,.12)*rim;`
      )
  }
  m.customProgramCacheKey = () => 'canvas-1462'
  return m
}

/** Spruce as they stood: tall, narrow and too many to count. */
const spruce = () =>
  canvas(256, 512, (c, w, h) => {
    c.clearRect(0, 0, w, h)
    let seed = 3
    const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    c.fillStyle = '#1d1712'
    c.fillRect(w / 2 - 5, h * 0.8, 10, h * 0.2)
    for (let i = 0; i < 54; i++) {
      const t = i / 53
      const y = h * (0.015 + 0.89 * t)
      const wide = w * (0.02 + 0.44 * t ** 0.82) * (0.8 + 0.3 * r())
      for (const s of [-1, 1]) {
        const v = 26 + 26 * r() + 14 * (1 - t)
        c.fillStyle = `rgb(${v * 0.72},${v * 1.02},${v * 0.8})`
        c.beginPath()
        c.moveTo(w / 2, y - 10)
        const n = 7
        for (let k = 1; k <= n; k++) {
          const u = k / n
          c.lineTo(w / 2 + s * wide * u, y + 26 * u * (0.6 + t) + 7 * r())
          c.lineTo(w / 2 + s * wide * (u - 0.07), y + 26 * u * (0.6 + t) + 15 + 9 * r())
        }
        c.lineTo(w / 2, y + 24)
        c.fill()
      }
    }
  })
function woods() {
  const g = new T.BufferGeometry()
  const p: number[] = [],
    n: number[] = [],
    t: number[] = [],
    index: number[] = []
  for (const a of [0, PI / 2]) {
    const x = cos(a) * 0.24,
      z = sin(a) * 0.24
    const first = p.length / 3
    p.push(-x, 0, -z, x, 0, z, x, 1, z, -x, 1, -z)
    // Lit as a cone would be, not as two boards.
    for (let i = 0; i < 4; i++) n.push(0, 0.8, 0.6)
    t.push(0, 0, 1, 0, 1, 1, 0, 1)
    index.push(first, first + 1, first + 2, first, first + 2, first + 3)
  }
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(n, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(t, 2))
  g.setIndex(index)
  const map = spruce()
  const m = new T.MeshStandardMaterial({ map, alphaTest: 0.42, side: T.DoubleSide, roughness: 1, color: 0xb0b8b0 })
  m.name = 'Molizi'
  const spots: [number, number, number][] = []
  for (let i = 0; i < 520 && spots.length < 250; i++) {
    const a = i * 2.39996,
      r = 30 + 34 * ((i * 0.618) % 1)
    const x = cos(a) * r * 1.12,
      z = sin(a) * r + 2
    // Clear of the walls, of the road and of the way in.
    if (z < -25 && x > -42 && x < 38 && z > -72) continue
    if (Math.abs(x) < 3 && z > 0) continue
    if (Math.abs(x) < 29.5 && z < 28) continue
    if (x < -28 && z > -30 && z < 2 && Math.abs(z + 5 + (x + 26) * 1.1) < 4) continue
    spots.push([x, z, 9 + 7 * ((i * 0.414) % 1)])
  }
  const mesh = new T.InstancedMesh(g, m, spots.length)
  const at = new T.Matrix4(),
    size = new T.Vector3(),
    hue = new T.Color()
  spots.forEach(([x, z, h], i) => {
    at.makeRotationY(i * 1.9)
      .scale(size.set(h * 0.95, h, h * 0.95))
      .setPosition(x, terrain(x, z) - 0.25, z)
    mesh.setMatrixAt(i, at)
    mesh.setColorAt(i, hue.setScalar(0.7 + 0.5 * ((i * 0.732) % 1)))
  })
  mesh.name = 'Pădurea'
  mesh.receiveShadow = true
  mesh.frustumCulled = false
  return mesh
}

/** Smoke that takes its light from the fire under it, and sparks in it. */
function smoke(columns: readonly { x: number; z: number; y: number; wide: number }[], quality: number) {
  const each = [7, 12, 16][quality]
  const count = columns.length * each
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  g.setIndex([0, 1, 2, 0, 2, 3])
  const at = new Float32Array(count * 4),
    age = new Float32Array(count * 2)
  columns.forEach((c, k) => {
    for (let i = 0; i < each; i++) {
      at.set([c.x, c.y, c.z, c.wide], (k * each + i) * 4)
      age.set([(i + 0.37 * k) / each, k], (k * each + i) * 2)
    }
  })
  g.setAttribute('at', new T.InstancedBufferAttribute(at, 4))
  g.setAttribute('age', new T.InstancedBufferAttribute(age, 2))
  g.instanceCount = count
  const uniforms = {
    time: { value: 0 },
    heat: { value: columns.map(() => 0) },
  }
  const mesh = new T.Mesh(
    g,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms,
      vertexShader: /*glsl*/ `
attribute vec4 at;attribute vec2 age;uniform float time,heat[${columns.length}];
varying vec2 vUv;varying vec3 vAge;
void main(){
 float h=heat[int(age.y)],t=fract(age.x+time*.055),s=age.x*37.+age.y*5.;
 float size=at.w*(.55+2.3*t);
 vec3 right=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0])+vec3(1e-5,0.,0.));
 float a=s+time*.16*(mod(s,2.)-1.);
 vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy;
 vec3 p=at.xyz+vec3(sin(s)*.5*at.w*t+5.5*t*t*at.w*.5,at.w*8.*t*(1.-.25*t),cos(s*1.7)*.5*at.w*t-2.*t*t*at.w*.5);
 p+=(right*q.x+vec3(0.,q.y,0.))*size;
 vUv=position.xy;vAge=vec3(t,h,s);
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 if(h<.02)gl_Position=vec4(2.,2.,2.,1.);
}`,
      fragmentShader: /*glsl*/ `
varying vec2 vUv;varying vec3 vAge;
${noise}
void main(){
 float r=length(vUv),t=vAge.x;
 float body=smoothstep(1.,.1,r)*(.25+1.1*cloud(vUv*1.4+vAge.z));
 float a=body*smoothstep(0.,.1,t)*smoothstep(1.,.35,t)*.52*smoothstep(0.,.35,vAge.y);
 vec3 c=mix(vec3(.62,.2,.05)*vAge.y,vec3(.018,.02,.028),smoothstep(0.,.42,t+.12*vUv.y));
 gl_FragColor=vec4(c,a);
}`,
    })
  )
  mesh.name = 'Fum'
  mesh.frustumCulled = false
  mesh.renderOrder = 3
  const many = [40, 110, 160][quality]
  const s = new T.BufferGeometry()
  s.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      Array.from({ length: many * columns.length }, (_, i) => {
        const c = columns[floorDiv(i, many)]
        return [c.x, c.y, c.z]
      }).flat(),
      3
    )
  )
  s.setAttribute(
    'spark',
    new T.Float32BufferAttribute(
      Array.from({ length: many * columns.length }, (_, i) => [
        (i * 0.618034) % 1,
        (i * 0.754877) % 1,
        (i * 0.56984) % 1,
        floorDiv(i, many),
      ]).flat(),
      4
    )
  )
  const scale = { value: 600 }
  const sparks = new T.Points(
    s,
    new T.ShaderMaterial({
      ...added,
      uniforms: { ...uniforms, scale },
      vertexShader: /*glsl*/ `
attribute vec4 spark;uniform float time,scale,heat[${columns.length}];varying float vHot;
void main(){
 float h=heat[int(spark.w)],t=fract(spark.x+time*(.12+.14*spark.y));
 float a=spark.z*6.283+time*.6*(spark.y-.5);
 vec3 p=position+vec3(cos(a)*(.4+2.2*t)*1.2+3.4*t*t,t*(6.+7.*spark.y),sin(a)*(.4+2.2*t)*1.2);
 p.x+=.35*sin(time*2.3+spark.x*40.);
 vec4 eye=viewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*eye;
 gl_PointSize=clamp(scale*.055/max(.5,-eye.z),1.2,7.);
 vHot=(1.-t)*h*(.55+.45*sin(time*19.+spark.y*60.));
 if(h<.05||eye.z>-.4)gl_Position=vec4(2.,2.,2.,1.);
}`,
      fragmentShader: /*glsl*/ `
varying float vHot;
void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(3.2,1.15,.24)*max(0.,vHot)*smoothstep(.5,.12,r),1.);}`,
    })
  )
  sparks.name = 'Scântei'
  sparks.frustumCulled = false
  sparks.renderOrder = 5
  return { mesh, sparks, uniforms, scale }
}
const floorDiv = (i: number, n: number) => Math.floor(i / n)

/** A soft pool of lantern light on the grass under each sentry. */
function pools(n: number) {
  const g = new T.PlaneGeometry(2, 2).rotateX(-PI / 2)
  const mesh = new T.InstancedMesh(
    g,
    new T.ShaderMaterial({
      ...added,
      vertexShader: /*glsl*/ `varying vec2 vUv;void main(){vUv=uv*2.-1.;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader: /*glsl*/ `varying vec2 vUv;void main(){float r=length(vUv);gl_FragColor=vec4(vec3(.16,.082,.026)*pow(max(0.,1.-r),1.7),1.);}`,
    }),
    n
  )
  mesh.name = 'Lumina felinarelor'
  mesh.frustumCulled = false
  mesh.renderOrder = 2
  return mesh
}

type Card = Flame & { size: number; store?: number }
const flame = (
  x: number,
  y: number,
  z: number,
  size: number,
  store?: number,
  kind: Flame['kind'] = 'fire'
): Card => ({
  room: 'hall',
  x,
  y: y + size * 0.5,
  z,
  power: 1,
  reach: 8,
  kind,
  size,
  store,
})
const [hay, powder] = stores
const cards: Card[] = [
  flame(hearth.x, 0.1, hearth.z, 0.72),
  flame(hay.x, 0.6, hay.z + 0.5, 2.4, 0),
  flame(hay.x - 1.3, 0.3, hay.z - 0.6, 1.8, 0),
  flame(hay.x + 0.9, 0.8, hay.z + 0.2, 1.7, 0),
  flame(powder.x, 0.7, powder.z, 2.6, 1),
  flame(powder.x + 1.4, 0.5, powder.z + 0.4, 1.9, 1),
  flame(powder.x - 1.3, 0.5, powder.z + 0.3, 1.7, 1),
  flame(pavilion.x, 3.4, pavilion.z, 4.2, 2),
  flame(pavilion.x - 2.6, 1.6, pavilion.z + 2.2, 2.6, 2),
  flame(pavilion.x + 2.7, 1.4, pavilion.z + 2.1, 2.9, 2),
  flame(pavilion.x + 0.4, 2.2, pavilion.z + 3.6, 2.2, 2),
  ...blazing
    .slice(1)
    .flatMap((t) => [
      flame(t.x, 1.9, t.z, 3.1, 3),
      flame(t.x + 1.5, 0.8, t.z - 1.3, 2.1, 3),
      flame(t.x - 1.6, 0.9, t.z - 0.9, 1.9, 3),
    ]),
  ...cressets.map(([x, y, z]) => flame(rampart.x + x, rampart.y + y - 0.02, rampart.z + z - 0.18, 0.4)),
]
const cressetAt = cards.length - cressets.length
/** The torch in his hand, the bracket by the porch, then the lanterns. */
const torchAt = cards.length
cards.push(flame(0, 0, 0, 0.36))
const bracketAt = cards.length
cards.push(flame(1.9, 2.24, -4.42, 0.42))
const lanternAt = cards.length
for (let i = 0; i < 5; i++) cards.push(flame(0, 0, 0, 0.3, undefined, 'lantern'))

type Light = {
  sky: number
  ground: number
  ambient: number
  ray: number
  power: number
  haze: number
  near: number
  far: number
}
const lights: Record<Era, Light> = {
  camp: {
    sky: 0x4a608e,
    ground: 0x1c1a1a,
    ambient: 0.95,
    ray: 0x9db8ec,
    power: 2.1,
    haze: 0x0a111e,
    near: 6,
    far: 92,
  },
  wall: {
    sky: 0x4a608e,
    ground: 0x3a2214,
    ambient: 0.9,
    ray: 0x9db8ec,
    power: 2.3,
    haze: 0x0d1320,
    near: 14,
    far: 150,
  },
  then: {
    sky: 0x566c9a,
    ground: 0x1c1a1a,
    ambient: 0.8,
    ray: 0xa8c0f0,
    power: 3.2,
    haze: 0x0a111e,
    near: 6,
    far: 40,
  },
  now: {
    sky: 0x6a6f80,
    ground: 0x2a2623,
    ambient: 1.1,
    ray: 0x7f9ccc,
    power: 0.9,
    haze: 0x12151c,
    near: 6,
    far: 40,
  },
  dawn: {
    sky: 0x9fb0cc,
    ground: 0x6a4c38,
    ambient: 1.5,
    ray: 0xffd3a6,
    power: 7.4,
    haze: 0x6a5a50,
    near: 10,
    far: 70,
  },
}

export function past(quality: number, look: Palette) {
  const scene = new T.Scene()
  scene.name = 'Castel / 1462'
  const fog = new T.Fog(0, 6, 90)
  scene.fog = fog
  scene.background = new T.Color()
  const field = new T.Group(),
    yard = new T.Group(),
    then = new T.Group(),
    now = new T.Group()
  field.name = 'Câmpul'
  yard.name = 'Fântâna'
  yard.add(then, now)
  const heaven = sky()
  scene.add(field, yard, heaven.mesh)

  const cloth = {
    time: { value: 0 },
    lamp: { value: 0.95 },
    blazes: { value: blazing.map((t) => new T.Vector4(t.x, t.z, t.r, 0)) },
  }
  const tenting = canvasOf(cloth)
  /** On loan from the castle, which goes on using them. */
  const lent = new Set<T.Material>()
  const lay = (m: Mason, into: T.Object3D, shadow = true) => {
    for (const [name, geometry] of m.build((n) => (n === 'canvas' ? 1 : metres(n)))) {
      const mesh = new T.Mesh(geometry, name === 'canvas' ? tenting : look.get(name))
      if (mesh.material !== tenting) lent.add(mesh.material)
      mesh.name = '1462 / ' + name
      mesh.castShadow = shadow && !['ember', 'glow', 'void'].includes(name)
      mesh.receiveShadow = true
      mesh.matrixAutoUpdate = false
      into.add(mesh)
    }
  }
  // Laid out over a few frames, while the portrait is still being touched.
  const work: (() => void)[] = [
    () => {
      lay(drawYard(), yard)
      lay(drawThen(), then)
      lay(drawNow(), now)
      const [x, y, z] = rimCup
      for (const [into, metal] of [
        [then, 'gold'],
        [now, 'aluminium'],
      ] as const) {
        const c = cup(metal)
        c.position.set(x, y, z)
        into.add(c)
      }
      banner = dragonBanner(1.7, 2.55)
      banner.position.set(-3, 2.2, -4.66)
      then.add(banner)
    },
    () => lay(drawGround(), field, false),
    () => lay(drawCamp(), field),
    () => lay(drawCastle(), field),
    () => field.add(woods()),
    () => {
      for (let i = 0; i < 5; i++) {
        const s = sentry(i)
        guards.push(s)
        field.add(s.root)
      }
      officer = captain()
      field.add(officer.root)
    },
  ]
  const pieces = work.length
  let banner: T.Object3D | undefined
  const guards: Sentry[] = []
  let officer: ReturnType<typeof captain> | undefined

  const fire = fires(cards)
  const lit = fire.uniforms.lit.value
  const plume = smoke(
    [
      { x: hay.x, y: 1.4, z: hay.z, wide: 1.8 },
      { x: powder.x, y: 1.4, z: powder.z, wide: 2 },
      { x: pavilion.x, y: 4.2, z: pavilion.z, wide: 2.9 },
      { x: hearth.x, y: 0.9, z: hearth.z, wide: 0.42 },
      ...blazing.slice(1).map((t) => ({ x: t.x, y: 2.8, z: t.z, wide: 2 })),
    ],
    quality
  )
  const pool = pools(5)
  const horde = riders(quality)
  field.add(plume.mesh, plume.sparks, pool, horde.root)
  scene.add(fire.mesh)

  // The same set of lamps as in the castle, so nothing is compiled twice.
  const soft = new T.HemisphereLight(0xffffff, 0, 1)
  const ray = new T.DirectionalLight(0xffffff, 1)
  const size = [768, 1536, 2048][quality]
  ray.castShadow = true
  ray.shadow.mapSize.set(size, size)
  ray.shadow.bias = -0.0005
  ray.shadow.normalBias = 0.04
  ray.shadow.radius = 2.4
  const spot = new T.SpotLight(0xff9a50, 0, 60, 0.62, 0.9, 1.6)
  spot.castShadow = true
  spot.shadow.mapSize.setScalar(quality ? 1024 : 512)
  spot.shadow.bias = -0.0014
  spot.shadow.normalBias = 0.03
  spot.shadow.camera.near = 0.4
  spot.map = cookie(true)
  const lamps = Array.from({ length: quality ? 5 : 3 }, () => ({
    light: new T.PointLight(0xffa355, 0, 9, 1.9),
    from: -1,
    weight: 0,
  }))
  scene.add(soft, ray, ray.target, spot, spot.target, ...lamps.map((l) => l.light))
  scene.onBeforeRender = (renderer) => {
    renderer.shadowMap.needsUpdate = true
  }

  /** Everything that gives light: place, strength, reach and colour. */
  type Source = { x: number; y: number; z: number; power: number; reach: number; colour: number }
  const source = (x: number, y: number, z: number, reach: number, colour: number): Source => ({
    x,
    y,
    z,
    power: 0,
    reach,
    colour,
  })
  const sources = [
    source(hearth.x, 0.9, hearth.z, 15, 0xff8a40),
    source(hay.x + 0.4, 2.4, hay.z + 1.4, 34, 0xff7a30),
    source(powder.x, 2.6, powder.z + 1.2, 36, 0xff7a30),
    source(pavilion.x, 4.6, pavilion.z + 3.2, 52, 0xff7428),
    source(0, 0, 0, 13, 0xff9a4c),
    ...cressets.map(([x, y, z]) => source(rampart.x + x, rampart.y + y + 0.4, rampart.z + z - 0.35, 9, 0xff9a4c)),
    ...Array.from({ length: 5 }, () => source(0, 0, 0, 8, 0xffb060)),
  ]
  const porch = source(1.9, 2.7, -4.1, 13, 0xff9444)
  const bulb = source(1.9, 2.86, -4.2, 13, 0xffd29a)
  const hearthSource = sources[0],
    torchSource = sources[4]
  const well = [porch, bulb]
  const worth = new Float32Array(sources.length)
  const taken = new Set<number>()
  const spin = new T.Matrix4()
  const focus = new T.Vector3()
  /** Seconds since the riders were let go. */
  let riding = 0
  let last: Era | undefined
  const step = () => work.shift()?.()

  function burn(time: number, heat: readonly number[], era: Era) {
    cards.forEach((c, i) => {
      if (c.store === undefined) return
      const h = heat[c.store] ?? 0
      lit[i] = h ? 0.7 + 0.5 * h : 0
      const w = c.size * (0.28 + 0.72 * smooth(h, 0, 0.7)) * (1 + 0.05 * sin(time * 2.3 + i))
      fire.move(i, c.x, c.y - (c.size - w) * 0.5, c.z, w)
    })
    const outside = era === 'camp' || era === 'wall'
    lit[0] = Number(outside)
    for (let i = 0; i < cressets.length; i++) lit[cressetAt + i] = Number(outside)
    lit[bracketAt] = Number(era === 'then')
    for (let i = 0; i < 5; i++) lit[lanternAt + i] = 0
    lit[torchAt] = 0
  }
  function shine(all: readonly Source[], time: number, dt: number, cut: boolean) {
    all.forEach((s, i) => {
      const d = hypot(s.x - focus.x, s.y - focus.y, s.z - focus.z)
      worth[i] = s.power < 0.01 ? 0 : s.power / (4 + d * d * (9 / s.reach))
    })
    taken.clear()
    for (const l of lamps) if (l.from >= 0 && l.from < all.length) taken.add(l.from)
    for (const l of lamps) {
      let better = -1
      const mine = l.from >= 0 && l.from < all.length ? worth[l.from] : 0
      for (let i = 0; i < all.length; i++)
        if (!taken.has(i) && worth[i] > max(mine * 1.3, better < 0 ? 0 : worth[better])) better = i
      if (better >= 0 || !mine) {
        l.weight = cut ? 0 : max(0, l.weight - dt * 4)
        if (!l.weight) {
          l.from = better
          if (better >= 0) taken.add(better)
        }
      } else l.weight = min(1, l.weight + dt * 3.5)
      if (cut && l.from >= 0) l.weight = 1
      const s = all[l.from]
      if (!s) {
        l.light.intensity = 0
        continue
      }
      const k = l.from * 7.3
      const flicker =
        s === bulb
          ? 1
          : 0.86 + 0.07 * sin(time * 9.1 + k) + 0.05 * sin(time * 15.7 + k * 2) + 0.04 * sin(time * 23.9 + k * 3)
      l.light.position.set(
        s.x + 0.05 * sin(time * 7.7 + k),
        s.y + 0.04 * sin(time * 9.3 + k),
        s.z + 0.05 * sin(time * 6.1 + k)
      )
      l.light.color.setHex(s.colour)
      l.light.distance = s.reach
      l.light.intensity = s.power * flicker * l.weight
    }
  }

  return {
    scene,
    /** One piece of the set per frame, the well first. True once it all
     * stands, or the well does and nothing more is wanted. */
    build(all = true) {
      if (all || work.length === pieces) step()
      return !work.length
    },
    /** Leaves alone whoever the caller has standing in it. */
    dispose() {
      for (const root of [field, yard, heaven.mesh, fire.mesh])
        root.traverse((o) => {
          if (o instanceof T.InstancedMesh) o.dispose()
          if (o instanceof T.SkinnedMesh) o.skeleton.dispose()
          const { geometry, material } = o as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>
          geometry?.dispose()
          if (!material || lent.has(material)) return
          material.map?.dispose()
          material.dispose()
        })
      spot.map?.dispose()
      for (const l of [ray, spot]) l.dispose()
    },
    /** Vlad, Ilie or the light in a hand, as placed by the caller. */
    update(
      era: Era,
      camera: T.PerspectiveCamera,
      time: number,
      dt: number,
      cut: boolean,
      memory?: Memory,
      torch?: T.Vector3
    ) {
      const outside = era === 'camp' || era === 'wall'
      while (outside ? work.length : work.length === pieces) step()
      if (era !== last) cut = true
      last = era
      field.visible = outside
      yard.visible = !outside
      then.visible = era !== 'now'
      now.visible = era === 'now'
      if (banner) banner.visible = era === 'then'
      const heat = memory?.fires ?? [0, 0, 0]
      const blaze = era === 'wall' ? 1 : outside ? max(heat[0] * 0.4, heat[1] * 0.6, heat[2]) : 0
      const strong = era === 'wall' ? ablaze : heat

      const l = lights[era]
      soft.color.setHex(l.sky)
      soft.groundColor.setHex(l.ground)
      soft.intensity = l.ambient
      fog.color.setHex(l.haze)
      fog.color.r += 0.03 * blaze
      fog.color.g += 0.009 * blaze
      fog.near = l.near
      fog.far = l.far
      ;(scene.background as T.Color).copy(fog.color)
      heaven.uniforms.time.value = time
      heaven.uniforms.fire.value = blaze
      heaven.uniforms.day.value = Number(era === 'dawn')
      heaven.uniforms.ridge.value = Number(!outside)
      cloth.time.value = time
      // From the wall it burns for as long as he looks at it.
      cloth.blazes.value.forEach((b, i) => (b.w = era === 'wall' ? 0.62 - 0.14 * i : i ? 0 : strong[2]))
      look.get('glow').emissiveIntensity = era === 'now' ? 0.9 : era === 'dawn' ? 0.2 : 1.4
      look.get('ember').emissiveIntensity = 2.6

      // -- Shadows of the moon, or of the first sun over the wall -------------
      if (memory && era === 'camp') focus.set(memory.hero.x, 1, memory.hero.z)
      else if (era === 'wall') focus.set((memory?.hero.x ?? 0) + rampart.x, rampart.y + 1, rampart.z)
      else focus.set(0.4, 1, 0.6)
      if (memory?.scene && outside) {
        camera.getWorldDirection(ray.target.position).multiplyScalar(era === 'wall' ? 4 : 9)
        focus.copy(camera.position).add(ray.target.position)
      }
      const reach = era === 'camp' ? 19 : era === 'wall' ? 12 : 8
      ray.color.setHex(l.ray)
      ray.intensity = l.power
      const c = ray.shadow.camera
      if (c.right !== reach) {
        Object.assign(c, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 110 })
        c.updateProjectionMatrix()
      }
      // Whole steps of the shadow map, or its edges swim as he walks.
      const grid = ((reach * 2) / size) * 8
      ray.target.position.set(Math.round(focus.x / grid) * grid, 0, Math.round(focus.z / grid) * grid)
      if (era === 'wall') ray.target.position.y = rampart.y
      ray.position.copy(ray.target.position)
      if (era === 'dawn') ray.position.add(offset.set(9.4, 5.2, 6.4).multiplyScalar(4))
      else if (era === 'then') ray.position.add(offset.set(-7, 9, 6).multiplyScalar(4))
      else if (era === 'now') ray.position.add(offset.set(-7, 9, 6).multiplyScalar(4))
      else ray.position.addScaledVector(moon, 60)

      // -- Fires --------------------------------------------------------------
      burn(time, strong, era)
      plume.uniforms.time.value = time
      const rising = plume.uniforms.heat.value
      for (let i = 0; i < rising.length; i++)
        rising[i] = i < 3 ? strong[i] : i > 3 ? Number(era === 'wall') : era === 'camp' ? 0.5 : 0
      plume.scale.value = horde.scale.value = quality ? 620 : 420
      hearthSource.power = outside ? 26 : 0
      for (let i = 0; i < 3; i++) sources[1 + i].power = strong[i] * [170, 190, 420][i]
      torchSource.power = 0
      if (torch && outside) {
        lit[torchAt] = 1
        fire.move(torchAt, torch.x, torch.y + 0.13, torch.z)
        Object.assign(torchSource, { x: torch.x, y: torch.y + 0.3, z: torch.z, power: 15 })
      }
      for (let i = 0; i < cressets.length; i++) sources[5 + i].power = era === 'wall' ? 7 : 3
      // The biggest fire throws everybody's shadow across the grass.
      const big = strong[2] > 0.05 ? 3 : strong[1] > 0.05 ? 2 : strong[0] > 0.05 ? 1 : 0
      const s = sources[big]
      spot.intensity = 0
      if (outside && big) {
        spot.intensity = s.power * 1.5 * (0.9 + 0.06 * sin(time * 9.1) + 0.05 * sin(time * 17.3))
        spot.position.set(s.x, s.y + 0.4, s.z)
        spot.target.position.set(focus.x, era === 'wall' ? rampart.y + 1.2 : 0.6, focus.z)
        spot.distance = 90
        spot.angle = 0.62
      } else if (!outside && era !== 'dawn') {
        // The lamp over the porch picks out whatever stands on the rim.
        const p = era === 'then' ? porch : bulb
        spot.color.setHex(p.colour)
        spot.intensity = era === 'then' ? 95 : 70
        spot.position.set(p.x, p.y + 0.3, p.z + 0.2)
        spot.target.position.set(rimCup[0], rimCup[1], rimCup[2])
        spot.distance = 14
        spot.angle = 0.5
      }
      if (outside) spot.color.setHex(0xff8038)

      // -- People -------------------------------------------------------------
      const raid =
        era === 'wall'
          ? 60 + time * 0.4
          : memory?.scene?.name === 'raid'
            ? memory.scene.time
            : memory?.raid
              ? 7.2
              : 0
      if (memory?.raid && era === 'camp' && !memory.scene) riding += dt
      else if (memory?.scene?.name === 'raid') riding = 0
      horde.update(time, raid + (era === 'camp' && memory?.raid ? riding : 0))
      guards.forEach((g, i) => {
        const at = memory?.guards[i]
        const here = !!at && era === 'camp' && Math.abs(at.x) < 23.6
        g.root.visible = here
        pool.setMatrixAt(i, spin.makeScale(here ? 3.4 : 0, 1, here ? 3.4 : 0))
        const lantern = sources[9 + i]
        lantern.power = 0
        if (!here) return
        g.root.position.set(at.x, 0, at.z)
        g.root.rotation.y = at.yaw
        g.animate(time, dt, at.mood, at.speed, cut)
        const { x, y, z } = g.flame
        lit[lanternAt + i] = 1
        fire.move(lanternAt + i, x, y + 0.06, z)
        Object.assign(lantern, { x, y: y + 0.1, z, power: 6.5 })
        spin.setPosition(x, 0.05, z)
        pool.setMatrixAt(i, spin)
      })
      pool.instanceMatrix.needsUpdate = true
      if (officer) {
        officer.root.visible = era === 'wall'
        if (era === 'wall') {
          officer.root.position.set(rampart.x + post.x, rampart.y, rampart.z + post.z)
          const talk = memory?.scene?.name === 'talk' ? memory.scene.time : -1
          // He turns from the fires to his voivode, and back to point at them.
          const aside = smooth(talk, 0.4, 1.3)
          const { x, z } = memory!.hero
          officer.root.rotation.y = lerp(
            PI - 0.25,
            Math.atan2(-(x - post.x), -(z - post.z)) + 0.35,
            aside * (1 - 0.75 * smooth(talk, 4.4, 5.4) * (1 - smooth(talk, 9, 10)))
          )
          officer.state.point = smooth(talk, 4.7, 5.5) * (1 - smooth(talk, 8.6, 9.6))
          officer.state.nod = smooth(talk, 12.4, 12.9) * (1 - smooth(talk, 13.4, 14.2))
          officer.animate(time)
        }
      }
      if (outside) shine(sources, time, dt, cut)
      else {
        porch.power = era === 'then' ? 26 : 0
        bulb.power = era === 'now' ? 13 : 0
        shine(well, time, dt, cut)
      }
      fire.uniforms.time.value = time
    },
  }
}
const offset = new T.Vector3()
/** How far each fire has got by the time he is on the wall. */
const ablaze = [1, 1, 1, 1]
export type Past = ReturnType<typeof past>
