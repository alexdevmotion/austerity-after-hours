import * as T from 'three'
import { flank, kop, tribune } from './layout.ts'
import { dimmed, flatDepth, flats } from './stands.ts'

export interface Mood {
  clock: { value: number }
  /** 0–1 each: a goal, a miss, the slow clapping before a kick. */
  mood: { value: T.Vector3 }
  lit: { value: number }
}
const rand = (n: number) => {
  let h = Math.imul(n + 0x7f4a7c15, 0x85ebca6b)
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

type Ring = [y: number, w: number, d: number, z?: number, x?: number]
/** A winter coat with somebody in it: 140 triangles, or 250 on Cinema. */
function supporter(fine: boolean) {
  const position: number[] = [],
    zone: number[] = [],
    index: number[] = []
  const loft = (rings: Ring[], n: number, kind: number, arm = 0, lid = false) => {
    const first = position.length / 3
    for (const [y, w, d, z = 0, x = 0] of rings)
      for (let i = 0; i < n; i++) {
        const a = ((i + 0.5) / n) * Math.PI * 2
        position.push(x + Math.sin(a) * w, y, z + Math.cos(a) * d)
        zone.push(kind, arm)
      }
    for (let r = 0; r + 1 < rings.length; r++)
      for (let i = 0; i < n; i++) {
        const a = first + r * n + i,
          b = first + r * n + ((i + 1) % n)
        index.push(a, b, b + n, a, b + n, a + n)
      }
    const top = first + (rings.length - 1) * n
    if (lid) for (let i = 2; i < n; i++) index.push(top, top + i - 1, top + i)
  }
  const pick = (rings: Ring[], ...drop: number[]) => (fine ? rings : rings.filter((_, i) => !drop.includes(i)))
  for (const s of [-1, 1]) {
    const leg: Ring[] = [
      [0, 0.075, 0.12, 0.03, s * 0.1],
      [0.5, 0.085, 0.09, 0, s * 0.1],
      [0.84, 0.1, 0.11, 0, s * 0.09],
    ]
    loft(pick(leg, 1), 4, 0)
  }
  const coat: Ring[] = [
    [0.62, 0.22, 0.17],
    [0.95, 0.205, 0.15],
    [1.3, 0.235, 0.15],
    [1.44, 0.2, 0.12],
    [1.5, 0.08, 0.08],
  ]
  loft(pick(coat, 1), fine ? 8 : 6, 1)
  // Scarf, face, hat.
  loft(
    [
      [1.45, 0.1, 0.105, 0.01],
      [1.53, 0.095, 0.1, 0.01],
    ],
    fine ? 6 : 5,
    4
  )
  const face: Ring[] = [
    [1.5, 0.05, 0.06, 0.01],
    [1.58, 0.078, 0.092, 0.012],
    [1.66, 0.08, 0.095, 0.006],
    [1.72, 0.07, 0.085, 0],
  ]
  loft(pick(face, 3), fine ? 7 : 6, 2)
  const hat: Ring[] = [
    [1.665, 0.088, 0.106, 0.004],
    [1.73, 0.086, 0.1, 0],
    [1.785, 0.05, 0.06, -0.006],
  ]
  loft(pick(hat, 1), fine ? 7 : 6, 3, 0, true)
  const round = fine ? 4 : 3
  for (const s of [-1, 1]) {
    loft(
      [
        [1.42, 0.062, 0.065, 0, s * 0.235],
        [1.14, 0.05, 0.055, 0.005, s * 0.265],
        [0.88, 0.04, 0.045, 0.04, s * 0.265],
      ],
      round,
      1,
      s
    )
    loft(
      [
        [0.88, 0.03, 0.036, 0.04, s * 0.265],
        [0.78, 0.024, 0.034, 0.05, s * 0.262],
      ],
      round,
      2,
      s
    )
  }
  const geo = new T.InstancedBufferGeometry()
  geo.setIndex(index)
  geo.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geo.setAttribute('zone', new T.Float32BufferAttribute(zone, 2))
  geo.computeVertexNormals()
  return geo
}
const coats = [0x3b3a3f, 0x4c4238, 0x2c3a4e, 0x5a4a3a, 0x39483c, 0x5c3230, 0x6b6456, 0x28333b, 0x7a6248, 0x41424e]
const scarves = [0xd8ae1e, 0x2b4fa8, 0xb5282c, 0xd9d2c0, 0x3d4a45, 0x3a3a40]

function cloth(m: Mood) {
  const mat = new T.MeshLambertMaterial({ color: 0xffffff })
  mat.name = 'Galerie'
  mat.onBeforeCompile = (s) => {
    s.uniforms.clock = m.clock
    s.uniforms.mood = m.mood
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
attribute vec2 zone;attribute vec3 place;attribute vec4 self;attribute vec3 coat,scarf;
uniform float clock;uniform vec3 mood;varying vec3 dye;
vec3 dressed(vec3 p){
  float s=self.w;
  // Not everybody sees it at once, and somebody always starts too early.
  float up=smoothstep(s*.35,s*.35+.35,mood.x),down=smoothstep(s*.4,s*.4+.3,mood.y)*(1.-up);
  float clap=smoothstep(.15+s*.6,.4+s*.6,mood.z)*(1.-up)*(1.-down);
  float hop=up*abs(sin(clock*(5.6+s*1.8)+s*31.));
  if(zone.y!=0.){
    vec2 q=vec2(p.y-1.4,p.z);
    float beat=sin(clock*(7.+s)+s*25.);
    float fold=step(.8,fract(s*7.3))*(1.-up-down-clap);
    // Shoulder, then elbow: hands meet in front of the coat, never stiff arms.
    float a=.12+.07*sin(clock*.7+s*50.)+up*(2.5+.3*beat)+down*1.6+clap*.36+fold*.28;
    float b=.24+down*1.72+clap*(1.42+.1*beat)+fold*1.42;
    vec2 e=vec2(q.x+.26,q.y);
    if(q.x<-.3)e=vec2(e.x*cos(b)+e.y*sin(b),e.y*cos(b)-e.x*sin(b));
    e.x-=.26;
    p.y=1.4+e.x*cos(a)+e.y*sin(a);
    p.z=e.y*cos(a)-e.x*sin(a);
    float pinch=clap*(.72+.28*beat)+down*.62+fold*.8;
    p.x*=1.-pinch*smoothstep(.1,.45,abs(q.x));
    p.x+=zone.y*up*.12*(-q.x);
  }
  p.x+=sin(clock*(.6+s*.5)+s*40.)*.035*p.y;
  p.z+=(.05*up-.06*down+.02*sin(clock*.9+s*17.))*p.y;
  p.y+=hop*.2;
  p*=vec3(1.,self.z,1.);
  return vec3(p.x*self.y+p.z*self.x,p.y,p.z*self.y-p.x*self.x)+place;
}`
      )
      .replace(
        '#include <beginnormal_vertex>',
        `vec3 objectNormal=vec3(normal.x*self.y+normal.z*self.x,normal.y,normal.z*self.y-normal.x*self.x);
  float k=zone.x;
  dye=k<.5?coat*.55+.012:k<1.5?coat:k<2.5?vec3(.42,.25,.165):k<3.5?mix(coat*.7,vec3(.035,.026,.02),step(.45,fract(self.w*13.7))):scarf;`
      )
      .replace('#include <begin_vertex>', 'vec3 transformed=dressed(position);')
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 dye;')
      .replace('#include <color_fragment>', 'diffuseColor.rgb=dye;')
    s.uniforms.lit = m.lit
    s.fragmentShader = dimmed(s.fragmentShader)
  }
  return mat
}

type Seat = { x: number; y: number; z: number; turn: number }
function* seats(fill: number): Generator<[stand: number, Seat]> {
  let n = 0
  const rows = function* (
    s: { w: number; steps: number; rise: number; tread: number; base: number },
    gangways: readonly number[],
    crowd: (u: number, i: number) => number
  ) {
    for (let i = 0; i < s.steps; i++)
      for (let u = -s.w / 2 + 0.7; u < s.w / 2 - 0.5; u += 0.72) {
        const a = rand(++n * 3),
          b = rand(n * 3 + 1)
        if (a > crowd(u, i) * fill || gangways.some((g) => Math.abs(u - g) < 0.95)) continue
        yield { u: u + (b - 0.5) * 0.3, y: s.base + i * s.rise, d: (i + 0.3 + 0.25 * b) * s.tread }
      }
  }
  // Thick in the middle, thinning out to the corners, with gaps that follow
  // groups of friends.
  const bunch = (u: number, i: number) => 0.55 + 0.45 * Math.sin(u * 0.62 + i * 0.9) * Math.sin(u * 0.23 + 1.3)
  for (const p of rows(kop, [-15.5, 0, 15.5], (u, i) => bunch(u, i) * (1.02 - Math.abs(u) / 44)))
    yield [0, { x: kop.x + p.u, y: p.y, z: kop.z + p.d, turn: Math.PI }]
  for (const p of rows(flank, [-21, 0, 21], (u, i) => bunch(u + 9, i) * (0.5 + u / 110)))
    yield [1, { x: flank.x + p.d, y: p.y, z: flank.z + p.u, turn: -Math.PI / 2 }]
  for (const p of rows(tribune, [-13, 13], (u, i) => bunch(u + 4, i) * (0.78 + u / 90)))
    yield [2, { x: tribune.x - p.d, y: p.y, z: tribune.z + p.u, turn: Math.PI / 2 }]
  // The best seats are free and have a railing.
  for (const f of flats) {
    const w = f.units * 4.21
    for (let i = 0; i < f.floors; i++)
      for (const side of [-1, 1])
        for (let k = 0; k < 4; k++) {
          if (rand(++n * 3) > 0.6 * (0.6 + fill)) continue
          const u = side * w * 0.25 + (k - 1.5) * (w * 0.06) + (rand(n * 3 + 2) - 0.5)
          yield [0, { x: f.p.x - u, y: 4.26 + i * 3.06, z: f.p.z - flatDepth / 2 - 1.12, turn: Math.PI }]
        }
  }
}

export function crowd(root: T.Object3D, mood: Mood, quality: number) {
  const base = supporter(quality === 2)
  const material = cloth(mood)
  const stands: Seat[][] = [[], [], []]
  for (const [i, s] of seats([0.4, 0.92, 1.1][quality])) stands[i].push(s)
  const tint = new T.Color()
  let count = 0
  stands.forEach((list, k) => {
    const place = new Float32Array(list.length * 3),
      self = new Float32Array(list.length * 4),
      coat = new Float32Array(list.length * 3),
      scarf = new Float32Array(list.length * 3)
    const box = new T.Box3()
    const v = new T.Vector3()
    list.forEach((s, i) => {
      const id = k * 5000 + i
      place.set([s.x, s.y, s.z], i * 3)
      const turn = s.turn + (rand(id + 77) - 0.5) * 0.5
      self.set([Math.sin(turn), Math.cos(turn), 0.92 + rand(id + 191) * 0.13, rand(id + 401)], i * 4)
      tint.setHex(coats[Math.floor(rand(id + 911) * coats.length)]).multiplyScalar(0.75 + 0.5 * rand(id + 37))
      tint.toArray(coat, i * 3)
      const r = rand(id + 1213)
      tint.setHex(r < 0.45 ? scarves[Math.floor(rand(id + 17) * scarves.length)] : 0x35343a).toArray(scarf, i * 3)
      box.expandByPoint(v.set(s.x, s.y + 1, s.z))
    })
    const geo = new T.InstancedBufferGeometry()
    geo.index = base.index
    for (const name of ['position', 'normal', 'zone']) geo.setAttribute(name, base.getAttribute(name))
    geo.setAttribute('place', new T.InstancedBufferAttribute(place, 3))
    geo.setAttribute('self', new T.InstancedBufferAttribute(self, 4))
    geo.setAttribute('coat', new T.InstancedBufferAttribute(coat, 3))
    geo.setAttribute('scarf', new T.InstancedBufferAttribute(scarf, 3))
    geo.instanceCount = list.length
    geo.boundingSphere = box.getBoundingSphere(new T.Sphere())
    geo.boundingSphere.radius += 2
    const mesh = new T.Mesh(geo, material)
    mesh.name = ['Galeria', 'Peluza', 'Tribuna'][k]
    root.add(mesh)
    count += list.length
  })
  return count
}

/** Rooms with the lamp on behind the balconies, some with the match on the
 * radio and one with the television going. */
export function rooms(root: T.Object3D, lit: { value: number }, clock: { value: number }) {
  const list: T.Matrix4[] = [],
    tint: T.Color[] = []
  let n = 9000
  const at = new T.Matrix4()
  for (const f of flats) {
    for (let j = 0; j < f.units; j++)
      for (let i = 0; i < f.floors; i++) {
        const r = rand(++n)
        if (r > 0.5) continue
        const u = (j - (f.units - 1) / 2) * 4.21
        at.makeRotationY(Math.PI).setPosition(f.p.x - u, 5.84 + i * 3.06, f.p.z - flatDepth / 2 - 0.115)
        list.push(at.clone())
        const c = new T.Color([0xffb45a, 0xffc27a, 0xffa347, 0xffd9a0][Math.floor(rand(n + 50) * 4)])
        tint.push(r < 0.04 ? new T.Color(0x7fa4ff) : c.multiplyScalar(0.55 + 0.6 * rand(n + 99)))
      }
  }
  const mat = new T.MeshBasicMaterial({ transparent: true, blending: T.AdditiveBlending, depthWrite: false })
  mat.name = 'Ferestre aprinse'
  mat.onBeforeCompile = (s) => {
    s.uniforms.lit = lit
    s.uniforms.clock = clock
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 pane;varying float id;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\npane=uv;id=fract(instanceMatrix[3].x*.137+instanceMatrix[3].y*.071);'
      )
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec2 pane;varying float id;uniform float lit,clock;'
      )
      .replace(
        '#include <opaque_fragment>',
        `
  // Net curtains drawn to a different width in every room.
  float gap=.18+.6*fract(id*17.);
  float fold=.72+.28*sin(pane.x*(70.+30.*id)+3.*sin(pane.x*9.));
  float curtain=smoothstep(gap*.5,gap*.5+.05,abs(pane.x-.5-.2*(id-.5)));
  float lamp=.55+.75*exp(-dot(pane-vec2(.3+.4*id,.8),pane-vec2(.3+.4*id,.8))*5.);
  float frame=smoothstep(.0,.03,abs(fract(pane.x*3.)-.5)-.0)*step(.03,pane.x)*step(pane.x,.97)*step(.04,pane.y)*step(pane.y,.96);
  frame*=1.-smoothstep(.47,.485,abs(fract(pane.x*3.)-.5));
  float tv=diffuse.b>diffuse.r?.6+.4*step(.4,fract(sin(floor(clock*7.)*12.9)*43758.)):1.;
  outgoingLight*=mix(.62,fold,curtain)*lamp*frame*tv*lit*1.15;
  #include <opaque_fragment>`
      )
  }
  const mesh = new T.InstancedMesh(new T.PlaneGeometry(2.46, 1.66), mat, list.length)
  mesh.name = 'Ferestre aprinse'
  list.forEach((m, i) => {
    mesh.setMatrixAt(i, m)
    mesh.setColorAt(i, tint[i])
  })
  mesh.computeBoundingSphere()
  root.add(mesh)
}
