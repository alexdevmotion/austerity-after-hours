import * as T from 'three'
import { boneFrame, morphs } from './vlad-body.ts'
import { relief } from './vlad-form.ts'
import { turnNoise, type Looks } from './vlad-skin.ts'

const { smoothstep: smooth, degToRad: rad, lerp } = T.MathUtils
const { sin, cos, abs, min, max, sqrt, PI, hypot } = Math
const centre = new T.Vector3(0, 0.056, -0.002)
const axis = new T.Vector3(),
  wide = new T.Vector3(),
  up = new T.Vector3()
const dir = (round: number, above: number) =>
  new T.Vector3(sin(rad(round)) * cos(rad(above)), sin(rad(above)), cos(rad(round)) * cos(rad(above)))

/** The sculpted head to lay hair on: radius of the cropped scalp around a
 * direction, and the depth of either man's face at a point. */
function terrain(body: T.SkinnedMesh) {
  const { geometry } = body
  const { position, uv1 } = geometry.attributes
  const skull = boneFrame(body, 'Head')
  const v = new T.Vector3()
  const scalp: { d: T.Vector3; r: number }[] = []
  for (let i = 0; i < position.count; i++) {
    const part = uv1.getX(i)
    if (part >= 0.36 || part < 0.075) continue
    v.fromBufferAttribute(position, i).applyMatrix4(skull)
    if (abs(v.x) > 0.2 || v.y < -0.07) continue
    v.sub(centre)
    const r = v.length()
    scalp.push({ d: v.clone().divideScalar(r), r })
  }
  const older = Float32Array.from(position.array)
  const change = geometry.morphAttributes.position![morphs.count].array
  for (let i = 0; i < older.length; i++) older[i] += change[i]
  const box = { x: 0.085, y0: -0.11, y1: 0.12, cell: 0.0012, z: 0 }
  const skin = (i: number) => uv1.getX(i) > 0.27 && uv1.getX(i) < 0.36
  const faces = [position.array, older].map((p) => relief(geometry, p, skull, box, skin))
  return {
    radius(d: T.Vector3) {
      let sum = 0,
        n = 1e-9
      for (const s of scalp) {
        const k = d.dot(s.d)
        if (k < 0.975) continue
        const q = (k - 0.975) ** 2
        sum += s.r * q
        n += q
      }
      return sum / n || 0.1
    },
    depth: (x: number, y: number, count = 0) => faces[count](x, y),
  }
}

type Strand = {
  /** The voivode's and the Count's way of wearing it, root to tip. */
  from: T.Vector3[]
  to: T.Vector3[]
  half: number
  halfTo: number
  taper: (s: number) => number
  shade: number
  phase: number
  /** 0 hair of the head, 1 moustache, 2 brows. */
  kind: 0 | 1 | 2
  /** When in the change it moves, 0..1. */
  delay: number
  /** Which way the ribbon faces. Out of the skull unless given. */
  out?: T.Vector3
}
/** Quads across a ribbon: locks are arched, the hairs of moustache and brows flat. */
const breadth = (s: Strand) => (s.kind ? 1 : 2)

function weaveStrands(strands: Strand[]) {
  const shapes = [0, 1].map(() => [] as number[])
  const lock: number[] = [],
    kind: number[] = [],
    index: number[] = []
  for (const s of strands) {
    const along = s.from.length - 1,
      across = breadth(s)
    const start = kind.length / 3
    ;[s.from, s.to].forEach((path, n) => {
      const w = n ? s.halfTo : s.half
      for (let j = 0; j <= along; j++) {
        const t = j / along
        axis.subVectors(path[min(along, j + 1)], path[max(0, j - 1)]).normalize()
        if (s.out) up.copy(s.out)
        else
          up.copy(path[j])
            .setY(path[j].y > 0.02 ? path[j].y - 0.05 : 0)
            .normalize()
        wide.crossVectors(axis, up).normalize()
        up.crossVectors(wide, axis)
        const half = w * s.taper(t)
        for (let i = 0; i <= across; i++) {
          const u = (i / across) * 2 - 1
          const p = path[j],
            arch = 0.55 * half * (1 - u * u)
          shapes[n].push(
            p.x + wide.x * u * half + up.x * arch,
            p.y + wide.y * u * half + up.y * arch,
            p.z + wide.z * u * half + up.z * arch
          )
        }
      }
    })
    for (let j = 0; j <= along; j++)
      for (let i = 0; i <= across; i++) {
        lock.push(((i / across) * 2 - 1) * s.half, j / along, s.phase, s.shade)
        kind.push(s.kind, s.delay, (i / across) * 2 - 1)
        if (i && j) {
          const n = start + j * (across + 1) + i
          index.push(n - across - 2, n - across - 1, n, n - across - 2, n, n - 1)
        }
      }
  }
  const g = new T.BufferGeometry()
  g.setIndex(index)
  // Normals of both shapes by the same routine.
  g.setAttribute('position', new T.Float32BufferAttribute(shapes[1], 3))
  g.computeVertexNormals()
  g.setAttribute('slick', g.getAttribute('position'))
  g.setAttribute('slickNormal', g.getAttribute('normal').clone())
  g.deleteAttribute('normal')
  g.setAttribute('position', new T.Float32BufferAttribute(shapes[0], 3))
  g.computeVertexNormals()
  g.setAttribute('lock', new T.Float32BufferAttribute(lock, 4))
  g.setAttribute('kind', new T.Float32BufferAttribute(kind, 3))
  g.boundingSphere = new T.Sphere(new T.Vector3(0, 0, 0), 0.4)
  return g
}

/** Curls to the shoulder and a moustache as wide as the face, all of it able
 * to draw back into a widow's peak. */
function strands(body: T.SkinnedMesh) {
  const { radius, depth } = terrain(body)
  const list: Strand[] = []
  let seed = 1431
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const steps = 20
  /** Over the scalp between two directions, a little proud of it. */
  const comb = (from: T.Vector3, to: T.Vector3, reach: number, lift: number) => {
    const angle = max(0.01, from.angleTo(to))
    return Array.from({ length: steps }, (_, j) => {
      const s = j / (steps - 1),
        t = s * reach
      const p = from
        .clone()
        .multiplyScalar(sin((1 - t) * angle) / sin(angle))
        .addScaledVector(to, sin(t * angle) / sin(angle))
        .normalize()
      return p.multiplyScalar(radius(p) + 0.002 + lift * sin(PI * min(1, 0.12 + s))).add(centre)
    })
  }
  /** Hair falls in ringlets: a few locks that wind together. */
  const each = 4,
    clumps = 42
  for (let n = 0; n < clumps * each; n++) {
    const clump = (n / each) | 0
    const side = clump & 1 ? 1 : -1
    // The Count: back from a point over the nose, climbing at the temples.
    const round = 64 * rand()
    const above = 19 + 28 * smooth(round, 0, 15) - 27 * smooth(round, 26, 64) + 42 * rand() * rand()
    const slick = comb(
      dir(side * round, above),
      dir(side * (150 + 22 * rand()), 6 - 24 * rand()),
      0.62 + 0.38 * rand(),
      0.0035
    )
    // Vlad: from the parting over the ear, then free, winding tighter as it falls.
    const own = (k: number) => {
      const h = sin(clump * 12.9898 + k * 78.233) * 43758.5453
      return h - Math.floor(h)
    }
    const row = (clump >> 1) % 3,
      share = ((clump >> 1) + 0.5) / (clumps / 2)
    const way = 60 + 117 * share + 5 * (own(1) - 0.5) + 5 * (rand() - 0.5)
    const layer = row / 2
    const front = 1 - smooth(way, 60, 95)
    const top = dir(side * (4 + 0.5 * way + 16 * rand()), 80 - 34 * layer - 12 * front * layer)
    const down = dir(side * way, -6 - 10 * layer)
    const lay = comb(top, down, 1, 0.005 + 0.009 * layer)
    const fall = 0.175 + 0.055 * own(2) - 0.015 * front,
      turns = 1.3 + 1.1 * own(3),
      phase = own(4) * PI * 2 + (rand() - 0.5) * 1.5,
      twist = own(5) > 0.5 ? 1 : -1,
      wind = (0.0085 + 0.0065 * own(6)) * (0.8 + 0.4 * rand())
    const leave = lay[steps - 1]
    const a = rad(side * way)
    const from = Array.from({ length: steps }, (_, j) => {
      const s = j / (steps - 1)
      if (s < 0.36) {
        const q = (s / 0.36) * (steps - 1),
          k = Math.floor(q)
        return lay[k].clone().lerp(lay[min(steps - 1, k + 1)], q - k)
      }
      const t = (s - 0.36) / 0.64
      // In at the jaw, out again over the shoulder.
      const r = lerp(
        hypot(leave.x, leave.z / 1.06),
        0.094 + 0.018 * layer + 0.05 * smooth(t, 0.35, 0.9),
        smooth(t, 0, 0.45)
      )
      const c = wind * smooth(t, 0.02, 0.4) * (1 - 0.35 * t)
      const turn = phase + twist * turns * PI * 2 * t * (0.6 + 0.6 * t)
      const rr = r + c * cos(turn),
        aa = a - side * 0.34 * front * smooth(t, 0.2, 1) + (c * sin(turn)) / 0.1
      return new T.Vector3(sin(aa) * rr, leave.y - t * fall, cos(aa) * rr * 1.06 - 0.01 * smooth(t, 0.2, 1))
    })
    list.push({
      from,
      to: slick,
      half: 0.0056 + 0.0032 * rand(),
      halfTo: 0.0036 + 0.0028 * rand(),
      taper: (s) => min(1, 0.3 + s / 0.2) * sqrt(max(0.012, 1 - s ** 5)),
      shade: (0.6 + 0.5 * layer) * (0.8 + 0.4 * rand()),
      phase: rand() * 1.6,
      kind: 0,
      delay: rand() * 0.4 + 0.6 * smooth(way, 60, 170),
    })
  }
  // The moustache: combed out from under the nose, past the corners of the
  // mouth, and level again at the very end.
  const sweep = (x: number) => -0.0295 - 0.0092 * smooth(x, 0.004, 0.034) + 0.0048 * smooth(x, 0.04, 0.066)
  for (const side of [-1, 1])
    for (let i = 0; i < 76; i++) {
      const k = i / 75,
        q = rand() * 2 - 1
      const x0 = 0.0002 + 0.0284 * k ** 1.25,
        long = lerp(0.03, 0.038, k) * (0.85 + 0.2 * rand())
      const path = Array.from({ length: 8 }, (_, j) => {
        const s = j / 7,
          x = x0 + long * s
        // Broad under the nose and a point at the tip.
        const band = 0.0056 * (1 - smooth(x, 0.02, 0.064) * 0.84)
        // Growing straight down at the middle before it turns away.
        const y = sweep(x) + q * band + 0.0065 * (1 - smooth(k, 0, 0.3)) * (1 - s) ** 2
        const z = depth(side * x, y)
        return new T.Vector3(
          side * x,
          y,
          z +
            0.0016 +
            (0.0054 - 0.0028 * abs(q)) * sin(PI * min(1, 0.18 + 0.82 * s)) +
            0.0035 * smooth(x, 0.036, 0.06)
        )
      })
      list.push({
        from: path,
        to: path.map((p) => new T.Vector3(p.x * 0.9, p.y + 0.001, p.z - 0.004)),
        half: 0.0013 + 0.0007 * rand(),
        halfTo: 0,
        taper: (s) => min(1, 0.35 + s / 0.3) * (1 - 0.94 * s ** 2.2),
        shade: 0.75 + 0.7 * rand(),
        phase: rand() * 1.6,
        kind: 1,
        delay: 1 - k,
        out: new T.Vector3(side * 0.35, 0.15, 1).normalize(),
      })
    }
  // What falls over the lip at the middle.
  for (const side of [-1, 1])
    for (let i = 0; i < 26; i++) {
      const k = i / 25,
        x0 = 0.0005 + 0.0125 * k,
        drift = 0.0045 + 0.007 * k + 0.002 * rand(),
        top = -0.0255 - 0.003 * k - 0.0015 * rand(),
        foot = -0.0402 - 0.0012 * rand()
      const path = Array.from({ length: 8 }, (_, j) => {
        const s = j / 7,
          x = x0 + drift * s * s,
          y = lerp(top, foot, s)
        return new T.Vector3(side * x, y, depth(side * x, y) + 0.001 + 0.0036 * sin(PI * min(1, 0.15 + 0.8 * s)))
      })
      list.push({
        from: path,
        to: path.map((p) => new T.Vector3(p.x * 0.9, p.y + 0.001, p.z - 0.005)),
        half: 0.0011 + 0.0005 * rand(),
        halfTo: 0,
        taper: (s) => min(1, 0.4 + s / 0.3) * (1 - 0.9 * s ** 3),
        shade: 0.65 + 0.6 * rand(),
        phase: rand() * 1.6,
        kind: 1,
        delay: 0.6 + 0.4 * rand(),
        out: new T.Vector3(side * 0.1, 0.1, 1).normalize(),
      })
    }
  // Brows, hair by hair: low over the nose and rising, thinner and sharper on
  // the Count.
  for (const side of [-1, 1])
    for (let i = 0; i < 84; i++) {
      const k = i / 83,
        q = rand()
      const paths = [0, 1].map((n) => {
        const x = (n ? 0.0092 : 0.0078) + 0.0375 * k
        const y =
          (n ? 0.0478 : 0.0474) +
          (n ? 0.0125 : 0.0086) * smooth(k, -0.05, 0.72) -
          0.0056 * smooth(k, 0.7, 1.05) * (n ? 0.7 : 1)
        const band = (n ? 0.0018 : 0.0031) * smooth(k, -0.12, 0.2) * (1 - 0.72 * k)
        const py0 = y + band * (q * 2 - 1)
        const lean = lerp(0.62, 0.1, smooth(k, 0, 0.35)) - 0.3 * (q - 0.45) - 0.35 * smooth(k, 0.7, 1)
        const long = 0.0066 + 0.0022 * rand()
        return Array.from({ length: 4 }, (_, j) => {
          const s = j / 3
          const px = x + cos(lean) * long * s,
            py = py0 + sin(lean) * long * s
          return new T.Vector3(
            side * px,
            py,
            depth(side * px, py, n) + 0.0005 + 0.0008 * sin(PI * min(1, 0.2 + s))
          )
        })
      })
      list.push({
        from: paths[0],
        to: paths[1],
        half: 0.00058,
        halfTo: 0.00052,
        taper: (s) => 1 - 0.85 * s ** 2,
        shade: 0.6 + 0.6 * rand(),
        phase: rand(),
        kind: 2,
        delay: 0.5,
        out: new T.Vector3(side * 0.3, 0.15, 1).normalize(),
      })
    }
  // The moustache last, so that the Count can leave it out.
  list.sort((a, b) => Number(a.kind === 1) - Number(b.kind === 1))
  const g = weaveStrands(list)
  const shaved = list.reduce((n, s) => n + (s.kind === 1 ? 0 : (s.from.length - 1) * breadth(s) * 6), 0)
  return { g, shaved }
}

const move = /*glsl*/ `
attribute vec3 slick;attribute vec3 slickNormal;attribute vec4 lock;attribute vec3 kind;
uniform float uHair,uLip;uniform mat4 uHang;
float combed(){return kind.x>.5&&kind.x<1.5?smoothstep(kind.y*.45,kind.y*.45+.55,uLip):smoothstep(kind.y*.4,kind.y*.4+.6,uHair);}
vec3 dressed(vec3 p){
 float k=combed();
 vec3 o=mix(p,slick,k);
 if(kind.x<.5){
  // Never through the skull on the way, and never off the shoulders.
  vec3 c=vec3(0.,.056,-.002),q=o-c;float r=length(q/vec3(.081,.088,.101));
  if(r<1.&&k>0.&&k<1.)o=c+q/max(r,.2);
  o=mix(o,(uHang*vec4(o,1.)).xyz,(1.-k)*smoothstep(.42,.8,lock.y));
 }
 return o;
}
`
function material(weave: T.Texture, looks: Looks) {
  const m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, side: T.DoubleSide })
  m.name = 'Păr'
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, looks, { uWeave: { value: weave } })
    s.vertexShader =
      'varying vec4 vLock;varying vec3 vKind;varying float vCombed;\n' +
      move +
      s.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          'vec3 objectNormal=normalize(mix(normal,slickNormal,combed())+vec3(0.,1e-5,0.));'
        )
        .replace(
          '#include <begin_vertex>',
          'vec3 transformed=dressed(position);vLock=lock;vKind=kind;vCombed=combed();'
        )
    s.fragmentShader =
      'varying vec4 vLock;varying vec3 vKind;varying float vCombed;uniform sampler2D uWeave;uniform float uDrain,uHair,uLip;float strand=0.;\n' +
      turnNoise +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
 if(vKind.x>.5&&vKind.x<1.5&&vCombed>.97)discard;
 // Single hairs a third of a millimetre wide, gone to an average far away.
 float near=1.-smoothstep(.25,1.1,fwidth(vLock.x)*2600.);
 vec2 along=vec2(vLock.y*3.+vLock.z*31.,vLock.z*17.);
 strand=mix(.5,.55*turnGrain(vec3(vLock.x*1300.,along))+.45*turnGrain(vec3(vLock.x*3000.,along*1.7)),near);
 // Locks come apart at the edges and at the tips.
 if(vKind.x<.5){
  float stray=turnGrain(vec3(vLock.x*900.,along.x*.6,along.y+5.));
  if(abs(vKind.z)>.5+.75*stray-.5*vLock.y*vLock.y)discard;
 }
 float hue=texture2D(uWeave,vec2(vLock.z*3.1,vLock.x*1.1)).r;
 vec3 brown=mix(vec3(.026,.0135,.0085),vec3(.062,.031,.017),hue*hue);
 brown=mix(brown,vec3(.02,.011,.008),step(.5,vKind.x));
 vec3 black=mix(vec3(.0085,.0075,.0095),vec3(.02,.021,.028),hue*hue);
 vec3 c=mix(brown,black,max(uDrain,vCombed));
 float root=vKind.x<.5?mix(smoothstep(0.,.3,vLock.y)*.6+.5,1.,vCombed):1.;
 diffuseColor.rgb=c*vLock.w*root*(.3+1.4*strand);`
        )
        .replace(
          '#include <roughnessmap_fragment>',
          '#include <roughnessmap_fragment>\n roughnessFactor=mix(.52,.3,vCombed*step(vKind.x,.5))+.2*(strand-.5);'
        )
        .replace(
          '#include <opaque_fragment>',
          `float rim=pow(1.-clamp(abs(dot(normalize(vViewPosition),normal)),0.,1.),3.);
 vec3 around=reflectedLight.directDiffuse+reflectedLight.indirectDiffuse;
 outgoingLight+=diffuseColor.rgb*.1+around*(.35+1.2*rim)*(.4+1.2*strand);
 #include <opaque_fragment>`
        )
  }
  return m
}
/** Hair, brows and moustache in the head's frame, in one mesh. `shave` leaves
 * out what has faded anyway. */
export function crown(body: T.SkinnedMesh, weave: T.Texture, looks: Looks) {
  const { g, shaved } = strands(body)
  const mesh = new T.Mesh(g, material(weave, looks))
  mesh.name = 'Păr și mustață'
  mesh.castShadow = mesh.receiveShadow = true
  const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide })
  // The shadow is combed before the man is.
  depth.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uHair: looks.uShade, uLip: looks.uShade, uHang: looks.uHang })
    s.vertexShader =
      move + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=dressed(position);')
  }
  mesh.customDepthMaterial = depth
  return { mesh, shave: (on: boolean) => g.setDrawRange(0, on ? shaved : Infinity) }
}
