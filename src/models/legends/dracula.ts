import * as T from 'three'
import { makePerson, type PersonAction } from '../people.ts'
import { eyeAnchor } from '../portrait.ts'
import { Locks, scalp } from '../locks.ts'
import { Forms, type P } from '../forms.ts'
import { fabric } from '../wardrobe.ts'
import { cape, capeColumns, type Cape, type Hold } from './cape.ts'
import { arm, hand, mix, sole, type Reach } from './dracula-pose.ts'
import type { Choreography, Kit } from './kit.ts'

const { smoothstep: smooth, clamp, degToRad: rad } = T.MathUtils
const { sin, cos, abs, exp, hypot, max, min, PI } = Math
const v = new T.Vector3()
const skullOf = (m: T.SkinnedMesh) =>
  m.skeleton.boneInverses[m.skeleton.bones.findIndex((b) => b.name === 'Head')].clone()

/** Take the commuter's bag off and give him six centuries of cheekbone. */
function cut(mesh: T.SkinnedMesh) {
  const g = mesh.geometry.clone()
  const { position, uv1, skinIndex } = g.attributes as Record<string, T.BufferAttribute>
  const { bones } = mesh.skeleton
  const skull = skullOf(mesh),
    back = skull.clone().invert()
  const trunk = new Set(['Spine', 'Spine1', 'Spine2', 'LeftShoulder', 'RightShoulder', 'Neck'])
  const bag = (i: number) =>
    uv1.getX(i) > 0.4 && uv1.getY(i) < 0.5 && (uv1.getX(i) < 0.5 || trunk.has(bones[skinIndex.getX(i)].name))
  const kept: number[] = []
  const index = g.index!
  for (let i = 0; i < index.count; i += 3) {
    const [a, b, c] = [index.getX(i), index.getX(i + 1), index.getX(i + 2)]
    if (!bag(a) && !bag(b) && !bag(c)) kept.push(a, b, c)
  }
  g.setIndex(kept)
  const soft = (n: number, s: number) => exp(-((n / s) ** 2))
  // The shipped positions are quantised: write the new ones as floats.
  const out = new Float32Array(position.count * 3)
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i)
    if (uv1.getX(i) < 0.4) {
      v.applyMatrix4(skull)
      if (abs(v.x) < 0.2 && v.y > -0.13) {
        const x = abs(v.x),
          s = Math.sign(v.x),
          y = v.y,
          face = smooth(v.z, 0.0, 0.05)
        // Hollow under a high cheekbone, long nose, long narrow chin.
        const hollow = soft(x - 0.046, 0.017) * soft(y + 0.028, 0.024) * face
        const bone = soft(x - 0.052, 0.016) * soft(y - 0.008, 0.014) * face
        const nose = soft(x, 0.014) * soft(y - 0.004, 0.02) * smooth(v.z, 0.075, 0.1)
        const chin = soft(x, 0.026) * soft(y + 0.082, 0.024) * face
        const brow = soft(x - 0.03, 0.026) * soft(y - 0.058, 0.012) * face
        v.x += s * (0.0045 * bone - 0.0095 * hollow) - v.x * 0.16 * smooth(-y, 0.03, 0.1) * face
        v.y -= 0.013 * chin + 0.0035 * nose + 0.006 * smooth(-y, 0.02, 0.09) * face
        v.z += 0.007 * nose + 0.005 * chin + 0.0035 * brow - 0.006 * hollow
        // Ears to a point, slightly.
        if (x > 0.068 && y > 0.018 && y < 0.07 && abs(v.z) < 0.04) v.y += 0.012 * smooth(y, 0.03, 0.055)
      }
      v.applyMatrix4(back)
    }
    v.toArray(out, i * 3)
  }
  const legs = trousers(mesh, out)
  g.setAttribute('position', new T.BufferAttribute(out, 3))
  relight(g, (i) => uv1.getX(i) < 0.4 || legs.has(i))
  return g
}
/** Dress trousers with a pressed crease, cut in the bones' own frames. */
function trousers(mesh: T.SkinnedMesh, out: Float32Array) {
  const { uv1, skinIndex, skinWeight } = mesh.geometry.attributes
  const { bones, boneInverses } = mesh.skeleton
  const place = (n: number) => new T.Vector3().setFromMatrixPosition(boneInverses[n].clone().invert())
  const legs = new Map<number, { into: T.Matrix4; back: T.Matrix4; long: number; shin: boolean }>()
  for (const side of ['Left', 'Right'])
    for (const [name, next] of [
      ['UpLeg', 'Leg'],
      ['Leg', 'Foot'],
    ]) {
      const n = bones.findIndex((b) => b.name === side + name),
        end = bones.findIndex((b) => b.name === side + next)
      const into = boneInverses[n].clone()
      legs.set(n, {
        into,
        back: into.clone().invert(),
        long: place(n).distanceTo(place(end)),
        shin: name === 'Leg',
      })
    }
  const moved = new Set<number>()
  for (let i = 0; i < uv1.count; i++) {
    if (uv1.getX(i) < 0.9 || uv1.getY(i) > 0.5) continue
    let best = 0
    for (let k = 1; k < 4; k++) if (skinWeight.getComponent(i, k) > skinWeight.getComponent(i, best)) best = k
    const leg = legs.get(skinIndex.getComponent(i, best))
    if (!leg) continue
    v.fromArray(out, i * 3).applyMatrix4(leg.into)
    const t = abs(v.y) / leg.long
    if (leg.shin ? t > 0.9 : t < 0.12) continue
    const r = hypot(v.x, v.z) || 1e-4
    const loose = leg.shin ? 0.079 + 0.008 * t : 0.094 - 0.015 * smooth(t, 0.2, 1)
    const crease = 1 + 0.07 * abs(v.z / r) ** 10
    const ease = leg.shin ? 1 : smooth(t, 0.12, 0.4)
    const k = 1 + (max(1, (loose * crease) / r) - 1) * 0.9 * ease
    v.x *= k
    v.z *= k
    v.applyMatrix4(leg.back).toArray(out, i * 3)
    moved.add(i)
  }
  return moved
}
/** New normals for the parts that moved. The shipped ones are bytes, too
 * coarse to add up in, and points along texture seams must agree. */
function relight(g: T.BufferGeometry, moved: (i: number) => boolean) {
  const { position, normal } = g.attributes
  const index = g.index!
  const sums = new Map<string, T.Vector3>()
  const key = (i: number) =>
    [position.getX(i), position.getY(i), position.getZ(i)].map((n) => Math.round(n * 2e4)).join()
  const [a, b, c] = [new T.Vector3(), new T.Vector3(), new T.Vector3()]
  for (let i = 0; i < index.count; i += 3) {
    const corners = [index.getX(i), index.getX(i + 1), index.getX(i + 2)]
    if (!moved(corners[0])) continue
    a.fromBufferAttribute(position, corners[0])
    b.fromBufferAttribute(position, corners[1]).sub(a)
    c.fromBufferAttribute(position, corners[2]).sub(a)
    b.cross(c)
    for (const n of corners) {
      const k = key(n)
      const sum = sums.get(k)
      if (sum) sum.add(b)
      else sums.set(k, b.clone())
    }
  }
  const out = new Float32Array(position.count * 3)
  for (let i = 0; i < position.count; i++) {
    const sum = moved(i) ? sums.get(key(i)) : undefined
    a.fromBufferAttribute(normal, i)
    if (sum && sum.lengthSq() > 0) a.copy(sum)
    a.normalize().toArray(out, i * 3)
  }
  g.setAttribute('normal', new T.BufferAttribute(out, 3))
}

/** Evening dress under the livery, white gloves, no sun since 1431. */
function complexion(mesh: T.SkinnedMesh, weave: T.Texture) {
  const source = mesh.material as T.MeshStandardMaterial
  const m = new T.MeshStandardMaterial({
    map: source.map,
    vertexColors: source.vertexColors,
    normalMap: source.normalMap,
    roughness: 0.8,
  })
  m.name = 'Contele'
  const eye = eyeAnchor(mesh)
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      uWeave: { value: weave },
      uSkull: { value: skullOf(mesh) },
      uEye: { value: eye },
      uHunger: hunger,
    })
    const shared = 'varying vec2 vPart;varying vec3 vHead;\n'
    s.vertexShader =
      shared +
      'uniform mat4 uSkull;\n#ifndef USE_UV1\nattribute vec2 uv1;\n#endif\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n vPart=uv1;vHead=(uSkull*vec4(position,1.)).xyz;'
      )
    s.fragmentShader =
      shared +
      'uniform sampler2D uWeave;uniform vec3 uEye;uniform float uHunger;float wet=0.;float polish=.86;vec3 burn=vec3(0.);\nfloat lump(float n){return exp(-n*n);}\n' +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
 float ao=clamp(sqrt(max(0.,dot(diffuseColor.rgb,vec3(.23,.66,.11))))*1.5,.12,1.15);
 vec3 h=vHead;float x=abs(h.x);
 vec3 thread=texture2D(uWeave,(h.xy+h.z*vec2(.63,-.43))*1.5).rgb;
 bool eyes=vPart.x<.06,hair=vPart.x>.075&&vPart.x<.149,skin=vPart.x>.27&&vPart.x<.36;
 if(eyes){
  vec2 p=vec2(x-uEye.x,h.y-uEye.y+.001);float d=length(p);
  float edge=clamp(fwidth(d),.0002,.0014);
  vec3 iris=mix(vec3(.13,.045,.02),vec3(.62,.05,.012),uHunger)*(1.25-.75*smoothstep(.002,.0052,d));
  vec3 white=vec3(.66,.6,.55)*(1.-.35*smoothstep(.004,.013,x-uEye.x));
  diffuseColor.rgb=mix(vec3(.004),mix(iris,white,smoothstep(.0056-edge,.0056+edge,d)),smoothstep(.0021-edge,.0021+edge,d));
  float spark=1.-smoothstep(.0005,.0013+edge,length(p-vec2(.0014*sign(h.x),.0018)));
  burn=vec3(1.)*spark*.5+iris*uHunger*.34*(1.-smoothstep(.0044,.0056,d))*smoothstep(.0018,.0026,d);
  polish=.12;
 }else if(skin&&x>.3){
  // Cotton gloves, laundered weekly.
  diffuseColor.rgb=vec3(.73,.71,.67)*(.45+.62*ao)*(.93+.14*thread.r);
 }else if(hair||(skin&&h.z>.03&&h.y>.082+.55*x+.0*h.z&&x<.05)){
  // The baked cap of hair, and the peak painted down from it.
  float comb=texture2D(uWeave,vec2(h.x*7.,h.z*.4+h.y*.2)).g;
  diffuseColor.rgb=vec3(.011,.010,.012)*(.6+1.1*comb);polish=.34;
 }else if(skin){
  vec3 pale=vec3(.6,.62,.62)*(.36+.78*ao);
  float socket=lump(length(vec2((x-uEye.x)*.8,(h.y-uEye.y-.002)*1.25))/.0165)*step(.02,h.z);
  float lips=lump(x/.0178)*lump((h.y+.0455)/.0058)*step(.05,h.z);
  float hollow=lump((x-.047)/.017)*lump((h.y+.026)/.022)*step(.0,h.z);
  pale=mix(pale,vec3(.2,.13,.16),.72*socket);
  pale=mix(pale,vec3(.27,.05,.06),.7*lips);
  pale*=1.-.42*hollow;
  // A vein at the temple, and shaved very closely by memory.
  pale=mix(pale,vec3(.34,.36,.44),.2*smoothstep(.35,.75,thread.b)*smoothstep(.05,.075,x));
  pale=mix(pale,pale*vec3(.84,.88,.95),.5*smoothstep(-.03,-.07,h.y)*step(.0,h.z));
  diffuseColor.rgb=pale;polish=.5;
 }else{
  bool coat=vPart.y>.5;
  vec3 cloth=coat?vec3(.017,.016,.019):vec3(.014,.014,.017);
  if(coat&&h.z>-.01&&x<.12){
   // Starched front with studs, white waistcoat, silk lapels.
   float y=h.y+.1;
   float open=.033+.036*smoothstep(-.27,-.02,y)+.075*smoothstep(-.27,-.43,y);
   float vest=step(y,.75*x-.235),hemline=-.385-.7*abs(x-.018);
   if(y<.0&&y>hemline&&x<open){
    float button=length(vec2(x-.014,fract((y+.008)*18.)/18.-.028));
    float stud=vest>.5?button:length(vec2(x,fract((y+.02)*13.)/13.-.038));
    cloth=vest>.5?vec3(.55,.54,.51)*(.9+.1*step(.5,fract((h.x+h.y)*170.)))*smoothstep(.0,.006,.75*x-.235-y)
     :vec3(.68,.68,.66)*(.95+.05*step(.5,fract(x*260.)));
    cloth=mix(vec3(.23,.17,.07),cloth,smoothstep(.0028,.0042,stud));
   }else if(y<.0&&y>-.36&&x<open+.034*smoothstep(-.36,-.12,y)){cloth=vec3(.024,.022,.028);polish=.5;}
  }
  if(h.y<-1.44){cloth=vec3(.008);polish=.16;}
  diffuseColor.rgb=cloth*(.35+.75*ao)*(cloth.r>.2?.9+.18*thread.g:.72+.56*thread.g);
 }`
        )
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=polish;')
        .replace(
          '#include <opaque_fragment>',
          `float rim=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);
 outgoingLight+=diffuseColor.rgb*(.05+.2*rim)+vec3(.012,.014,.02)*rim+burn;
 #include <opaque_fragment>`
        )
  }
  return m
}
const hunger = { value: 0 }

/** Slicked back from the peak with something from a blue tin. */
function slick(body: T.SkinnedMesh, weave: T.Texture) {
  const centre = new T.Vector3(0, 0.056, -0.002)
  const radius = scalp(body, centre)
  const locks = new Locks(centre)
  let seed = 1431
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const dir = (round: number, above: number) =>
    new T.Vector3(sin(rad(round)) * cos(rad(above)), sin(rad(above)), cos(rad(round)) * cos(rad(above)))
  const black = new T.Color(0x0c0a0c),
    blue = new T.Color(0x1b1c24)
  const tint = new T.Color()
  for (let i = 0; i < 150; i++) {
    const side = i & 1 ? 1 : -1,
      k = rand()
    // The line dips to a point over the nose and climbs at the temples.
    const round = 62 * k
    const above = 17 + 30 * smooth(round, 0, 15) - 26 * smooth(round, 26, 62) + 40 * rand() * rand()
    const from = dir(side * round, above),
      to = dir(side * (150 + 20 * rand()), 12 - 20 * rand())
    const angle = from.angleTo(to)
    const reach = 0.5 + 0.35 * rand()
    let ground = 0
    const path = Array.from({ length: 9 }, (_, j) => {
      const s = j / 8,
        t = s * reach
      const p = from
        .clone()
        .multiplyScalar(sin((1 - t) * angle) / sin(angle))
        .addScaledVector(to, sin(t * angle) / sin(angle))
        .normalize()
      ground = radius(p) || ground || 0.1035
      return p.multiplyScalar(ground + 0.0012 + 0.003 * sin(PI * min(1, 0.1 + s)))
    })
    tint.copy(black).lerp(blue, rand())
    locks.add({
      path,
      half: 0.0034 + 0.003 * rand(),
      taper: (s) => min(1, 0.1 + s / 0.3) * Math.sqrt(max(0.01, 1 - s ** 3)),
      tint,
      shade: 0.9 + 0.3 * rand(),
      root: 0.9,
      phase: rand() * 1.6,
    })
  }
  return locks.build('Contele · păr', weave).mesh
}

/** The porter's cap: garnet cloth, a gold band and a peak. */
function porterCap(weave: T.Texture) {
  const f = new Forms()
  const cloth = 0x4d1015,
    gold = 0x8f6d31
  const ring = (r: number, y: number, squash = 1.14) =>
    Array.from({ length: 29 }, (_, i): P => {
      const a = (i / 28) * PI * 2
      return [r * sin(a), y - 0.012 * cos(a), r * squash * cos(a)]
    })
  const hoop = (c: number, a: P[], b: P[], shine: number) =>
    f.patch(
      c,
      28,
      1,
      (i, j) => (j ? b[i] : a[i]),
      shine,
      (_, j) => 0.86 + 0.14 * j
    )
  hoop(cloth, ring(0.0915, 0), ring(0.093, 0.014), -2.7)
  hoop(gold, ring(0.0945, 0.013), ring(0.095, 0.034), 0.42)
  hoop(cloth, ring(0.0932, 0.033), ring(0.099, 0.062), -2.7)
  hoop(cloth, ring(0.099, 0.062), ring(0.094, 0.071), -2.7)
  hoop(cloth, ring(0.094, 0.071), ring(0.002, 0.073), -2.7)
  hoop(gold, ring(0.1002, 0.059), ring(0.1002, 0.064), 0.42)
  // Patent leather peak, chin strap and two buttons.
  f.patch(
    0x0a0a0c,
    14,
    4,
    (i, j) => {
      const a = (i / 14 - 0.5) * 2 * 1.05,
        out = j / 4
      const r = 0.094 + 0.042 * out * cos(a * 1.25) ** 0.7
      return [r * sin(a), 0.001 - 0.018 * out - 0.012 * cos(a), r * 1.14 * cos(a)]
    },
    0.3
  )
  f.path(
    gold,
    Array.from({ length: 13 }, (_, i): P => {
      const a = (i / 12 - 0.5) * 2 * 1.2
      return [0.0975 * sin(a), 0.004 - 0.012 * cos(a), 0.0975 * 1.14 * cos(a)]
    }),
    0.0024,
    0.42
  )
  for (const s of [-1, 1]) f.ball(gold, s * 0.0925, 0.0, 0.041, 0.006, 0.006, 0.006, 8, 0.5)
  // Crossed keys: the hotel guild's badge.
  f.rod(gold, [-0.011, 0.031, 0.1085], [0.011, 0.055, 0.112], 0.0022, 6, 0.5)
  f.rod(gold, [0.011, 0.031, 0.1085], [-0.011, 0.055, 0.112], 0.0022, 6, 0.5)
  for (const s of [-1, 1]) f.ball(gold, s * 0.0105, 0.056, 0.112, 0.0046, 0.0046, 0.002, 8, 0.5)
  const mesh = new T.Mesh(f.geometry(), fabric(weave))
  mesh.name = 'Șapcă de portar'
  mesh.castShadow = true
  return mesh
}
/** The standing collar and the white tie, in metres in the actor's frame
 * at rest: ahead is +Z. */
function collar(weave: T.Texture) {
  const group = new T.Group()
  const n = 24,
    rise = 5
  const shape = (i: number, j: number, off: number): P => {
    const a = (i / n - 0.5) * 2 * 2.32,
      t = j / rise
    const lift = 0.205 - 0.055 * abs(sin(a * 0.68)) ** 2 * 1.2
    const flare = 0.092 + 0.074 * t ** 1.35 * (0.75 + 0.35 * abs(sin(a))) + off
    return [
      flare * 1.12 * sin(a),
      1.487 + lift * t - 0.05 * smooth(abs(a), 1.1, 2.32),
      -0.02 - flare * cos(a) * 0.96,
    ]
  }
  for (const [colour, off, shine] of [
    [0x0c0b0d, 0.004, -2.7],
    [0x54070b, 0, 0.12],
  ] as const) {
    const f = new Forms()
    f.patch(
      colour,
      n,
      rise,
      (i, j) => shape(i, j, off),
      shine,
      (_, j) => 0.7 + (0.4 * j) / rise
    )
    const mesh = new T.Mesh(f.geometry(), fabric(weave))
    mesh.castShadow = mesh.receiveShadow = true
    group.add(mesh)
  }
  // White tie, and the clasp and chain that hold the cape.
  const tie = new Forms()
  const front = 0.098
  for (const s of [-1, 1]) {
    tie.panel(
      0xe4ddcc,
      [
        [s * 0.005, 1.457, front + 0.006],
        [s * 0.048, 1.476, front - 0.004],
        [s * 0.051, 1.438, front - 0.004],
        [s * 0.005, 1.447, front + 0.006],
      ],
      0.04
    )
    tie.panel(
      0xb9b2a2,
      [
        [s * 0.012, 1.452, front + 0.001],
        [s * 0.044, 1.462, front - 0.007],
        [s * 0.042, 1.43, front - 0.007],
      ],
      0.04
    )
  }
  tie.ball(0xd8d0be, 0, 1.452, front + 0.006, 0.009, 0.011, 0.006, 8, 0.04)
  for (const s of [-1, 1]) tie.ball(0x8f6d31, s * 0.098, 1.452, front - 0.028, 0.013, 0.013, 0.006, 10, 0.5)
  tie.path(
    0x8f6d31,
    [
      [-0.095, 1.45, front - 0.022],
      [-0.05, 1.428, front + 0.0],
      [0, 1.42, front + 0.008],
      [0.05, 1.428, front + 0.0],
      [0.095, 1.45, front - 0.022],
    ],
    0.0026,
    0.5
  )
  const trim = new T.Mesh(tie.geometry(), fabric(weave))
  trim.castShadow = true
  group.add(trim)
  return group
}

export type CountPose = {
  speed: number
  /** Hungry, and how close to the chase. */
  hungry: boolean
  chasing: boolean
  /** 1 as he starts to bow, 0 when he has straightened up. */
  bow: number
  shield: number
  scatter: number
  /** Seconds since the cap came off. Negative while it is on. */
  bare: number
  writing: boolean
  recoil: boolean
  /** Arms out for the last lunge. */
  lunge: number
  gaze?: PersonAction['gaze']
}
const rest: [Reach, Reach] = [hand(-0.075, 1.03, -0.21, -0.8, -0.3, 0.4), hand(0.06, 1.05, -0.225, 0.8, -0.3, 0.4)]
const prowl: [Reach, Reach] = [hand(-0.33, 1.02, -0.2, -0.6, -0.4, 0.6), hand(0.045, 1.29, -0.225, 0.9, -0.2, 0.1)]
const wings: [Reach, Reach] = [hand(-0.52, 1.5, -0.42, -0.6, -0.6, 0.3), hand(0.52, 1.56, -0.4, 0.6, -0.6, 0.3)]
const wrapped: [Reach, Reach] = [hand(0.02, 1.2, -0.25, -0.8, -0.4, 0.2), hand(-0.13, 1.67, -0.3, 1, 0.25, -0.35)]
const desk: [Reach, Reach] = [hand(-0.24, 1.17, -0.4, -0.7, -0.4, 0.4), hand(0.07, 1.2, -0.45, 0.8, -0.3, 0.4)]
const courtly: [Reach, Reach] = [hand(-0.1, 1.08, 0.19, -0.8, -0.1, 0.4), hand(-0.07, 1.16, -0.2, 0.8, -0.3, 0.2)]

/** The night porter of the Hotel Castel Dracula. */
export function makeCount() {
  let robe: Cape | undefined
  let lid: T.Mesh | undefined, held: T.Mesh | undefined
  let hair: T.Object3D | undefined
  let headBone: T.Object3D | undefined
  const holds: Hold[] = [
    { column: 0, row: 6, point: new T.Vector3(), weight: 0 },
    { column: capeColumns, row: 6, point: new T.Vector3(), weight: 0 },
    { column: capeColumns, row: 2, point: new T.Vector3(), weight: 0 },
  ]
  const kit: Kit = {
    body: 'commuter',
    height: 1.075,
    width: 0.965,
    dress({ root, actor, near, far, weave }) {
      near.geometry = cut(near)
      near.material = complexion(near, weave)
      if (far) {
        far.geometry = near.geometry
        far.material = near.material
      }
      const head = actor.getObjectByName('Head')!,
        chest = actor.getObjectByName('Spine2')!
      headBone = head
      hair = slick(near, weave)
      head.add(hair)
      lid = porterCap(weave)
      lid.position.set(0, 0.094, -0.002)
      lid.rotation.set(-0.06, 0, 0.05)
      lid.scale.setScalar(1.05)
      head.add(lid)
      held = porterCap(weave)
      held.position.set(-0.02, 0.17, 0.06)
      held.rotation.set(1.4, 0, 0.3)
      held.visible = false
      actor.getObjectByName('RightHand')!.add(held)
      // Everything on the shoulders is cut against the standing figure.
      const yoke = collar(weave)
      root.updateWorldMatrix(true, true)
      const place = new T.Matrix4().copy(chest.matrixWorld).invert().multiply(actor.matrixWorld)
      yoke.applyMatrix4(place)
      chest.add(yoke)
      const joint = (name: string) => actor.getObjectByName(name)!
      robe = cape(root, chest, [
        { from: joint('LeftArm'), to: joint('RightArm'), radius: 0.104, sink: 0.004 },
        ...['Left', 'Right'].flatMap((s) => [
          { from: joint(s + 'Arm'), to: joint(s + 'ForeArm'), radius: 0.096 },
          { from: joint(s + 'ForeArm'), to: joint(s + 'Hand'), radius: 0.074 },
          { from: joint(s + 'UpLeg'), to: joint(s + 'Leg'), radius: 0.105 },
          { from: joint(s + 'Leg'), to: joint(s + 'Foot'), radius: 0.085 },
        ]),
        ...[-0.07, 0.07].map((shift) => ({ from: chest, to: joint('Hips'), radius: 0.138, shift })),
      ])
      robe.measure(1.5, 0.018)
    },
  }
  let wind = 0
  const person = makePerson('citizen', 1431, undefined, kit)
  const state: CountPose = {
    speed: 0,
    hungry: false,
    chasing: false,
    bow: 0,
    shield: 0,
    scatter: 0,
    bare: -1,
    writing: false,
    recoil: false,
    lunge: 0,
  }
  const now: [Reach, Reach] = [{ ...rest[0] }, { ...rest[1] }]
  const to: [Reach, Reach] = [{ ...rest[0] }, { ...rest[1] }]
  let last = 0,
    lean = 0,
    dip = 0,
    drift = 0
  const run: Choreography = ({ actor, limbs, solver, bone, time, gait }) => {
    const dt = clamp(time - last, 0, 0.1)
    last = time
    const { speed, hungry, chasing, shield, scatter, bare, writing, recoil, lunge } = state
    const k = (rate: number) => (dt ? 1 - exp(-dt * rate) : 1)
    const breath = sin(time * 1.5)
    // One bow, down and up again, from the waist.
    const bow = sin(PI * clamp(state.bow, 0, 1))
    dip += (bow - dip) * k(14)
    lean += ((recoil ? -0.2 : chasing ? 0.2 : 0.035 * min(speed, 2.5)) - lean) * k(6)
    drift += (min(1, speed / 1.2) - drift) * k(7)
    for (const i of [0, 1] as const) {
      const base = writing ? desk[i] : hungry ? prowl[i] : rest[i]
      Object.assign(to[i], base)
      mix(to[i], wings[i], clamp((chasing ? 0.82 : 0) + lunge, 0, 1))
      mix(to[i], courtly[i], clamp(dip * 1.4, 0, 1))
      mix(to[i], wrapped[i], shield)
    }
    // Pen across the register, line by line.
    if (writing && shield < 0.1) {
      const line = (time * 0.31) % 1
      to[1].x += 0.09 * line - 0.03 + 0.006 * sin(time * 19)
      to[1].y += 0.012 * max(0, sin(time * 11)) + 0.05 * smooth(line, 0.93, 1)
      to[1].z += 0.005 * cos(time * 23)
    }
    // The cap comes off with one hand and goes to the heart.
    let doff = 0
    if (bare >= 0 && bare < 2.4 && !chasing) {
      doff = smooth(bare, 0, 0.35) * (1 - smooth(bare, 1.9, 2.4))
      const crown = hand(0.12, 1.86, -0.12, 0.9, 0.1, 0.1),
        heart = hand(-0.05, 1.32, -0.25, 0.9, -0.3, 0.2)
      mix(crown, heart, smooth(bare, 0.5, 1.15))
      mix(to[1], crown, doff)
    }
    if (lid && held) {
      lid.visible = bare < 0.42
      held.visible = bare >= 0.42 && bare < 2.2 && !chasing
    }
    for (const i of [0, 1] as const) mix(now[i], to[i], k(chasing ? 11 : 8))

    // He does not walk so much as arrive.
    const slide = 0.02 * drift * sin(time * 2.2)
    actor.position.y = -0.012 - 0.04 * dip + 0.004 * breath - 0.05 * lean * drift
    actor.position.x = slide
    actor.position.z = 0.1 * dip - 0.05 * lean
    const spine = bone('Spine'),
      chest = bone('Spine2'),
      neck = bone('Neck'),
      head = bone('Head')
    for (const b of [spine, chest, neck, head]) b.quaternion.identity()
    bone('Hips').rotation.set(0, 0, 0)
    spine.rotateX(0.5 * dip + lean * 0.7 + 0.01 * breath)
    chest.rotateX(0.34 * dip + lean * 0.3 - 0.05 + (writing ? 0.14 : 0))
    chest.rotateY(-0.24 * shield)
    const nod = (writing ? 0.36 : 0) + 0.12 * dip - lean * (chasing ? 0.3 : 0.75) + (hungry ? 0.09 : 0.03)
    neck.rotateX(nod * 0.35 + 0.05)
    head.rotateX(nod * 0.65 - 0.03)
    const search = hungry && !chasing ? 0.42 * sin(time * 0.83) * smooth(abs(sin(time * 0.31)), 0.2, 0.6) : 0
    head.rotateY((search + 0.03 * sin(time * 0.7) + 0.16 * shield) * 0.75)
    neck.rotateY(search * 0.25)
    head.rotateZ(0.05 * sin(time * 0.43) - 0.04 * dip)

    for (const i of [0, 1] as const) {
      const s = i ? 1 : -1
      const phase = (gait.cycle + (i ? 0.5 : 0)) % 1
      // The merest shuffle under the hem.
      const step = (phase < 0.5 ? 0.5 - phase * 2 : smooth(phase, 0.5, 1) - 0.5) * 0.2 * drift
      const up = phase < 0.5 ? 0 : sin((phase - 0.5) * PI * 2) * 0.02 * drift
      sole(actor, limbs[i], solver, i, s * 0.075 + slide, up, -step + (i ? 0.04 : -0.03) - 0.05 * lean, 0.16)
      arm(actor, limbs[i], solver, now[i])
    }
    // Crowd hands are one piece: lay the palm along the forearm's reach.
    const flat = bone('RightHand')
    if (writing) flat.rotateX(0.35)

    holds[0].point.set(now[0].x - 0.02, now[0].y - 0.03, now[0].z - 0.02)
    holds[1].point.set(now[1].x + 0.02, now[1].y - 0.03, now[1].z - 0.02)
    holds[2].point.set(now[1].x + 0.14, now[1].y + 0.06, now[1].z - 0.02)
    const spread = clamp((chasing ? 1 : 0) * (1 - dip) + lunge, 0, 1)
    holds[0].weight = clamp(spread + 0.7 * shield, 0, 1)
    holds[1].weight = clamp(spread + shield + (hungry && !doff ? 0.8 : 0), 0, 1)
    holds[2].weight = shield
    wind = 1.2 + 2.4 * speed
    hunger.value += ((hungry && bare >= 0 ? 1 : 0) - hunger.value) * k(3)
    // Coming apart into bats: the coat empties upwards.
    const gone = smooth(scatter, 0.12, 0.55)
    person.root.scale.setScalar(max(0.001, 1 - gone))
  }
  return {
    ...person,
    state,
    /** World position of the eyes, for shots and glances. */
    eyes(out: T.Vector3) {
      return headBone!.localToWorld(out.set(0, 0.04, 0.09))
    },
    settle: () => robe?.settle(),
    animate(time: number) {
      person.root.visible = state.scatter < 0.56
      if (!person.root.visible) {
        robe?.settle()
        return
      }
      person.animate(time, state.speed, false, false, 0, { choreography: run, indoors: true, gaze: state.gaze })
      robe!.update(time, holds, wind)
    },
  }
}
export type CountActor = ReturnType<typeof makeCount>
