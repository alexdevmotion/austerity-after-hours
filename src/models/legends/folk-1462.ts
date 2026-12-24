import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Forms, type P } from '../forms.ts'
import { makePerson } from '../people.ts'
import { fabric } from '../wardrobe.ts'
import { arm, hand, sole } from './dracula-pose.ts'
import { solve } from './dracula-porter.ts'
import type { Choreography, Kit } from './kit.ts'
import { follow } from './vlad-form.ts'

const { sin, cos, max, min, PI, floor } = Math
const { smoothstep: smooth, lerp } = T.MathUtils
const noise = (a: number, b: number) => {
  const n = sin(a * 12.9898 + b * 78.233) * 43758.5453
  return n - floor(n)
}

/** Height, breadth, depth, middle and light of a garment at one level, in
 * the bind pose of the shared bodies: soles near −1, crown near +1. */
type Level = readonly [y: number, x: number, z: number, light?: number]
/** Depth of the middle of the trunk, and of the arm, in the bind pose at hand. */
let middle = -0.108
let limb: P[] = []
type Weigh = (p: T.Vector3) => readonly (readonly [string, number])[]

/** Cloth round the trunk, open at both ends. Fur is cloth with a rough edge. */
function round(
  f: Forms,
  colour: number,
  levels: readonly Level[],
  n: number,
  shine: number,
  rough = 0,
  fold = 0,
  /** Metres the front hangs open, for a collar. */
  open = 0
) {
  const way = levels[0][0] < levels[levels.length - 1][0] ? 1 : -1
  f.patch(
    colour,
    n,
    levels.length - 1,
    (i, j) => {
      const [y, x, z] = levels[j]
      // Wound to face outwards, whether it is drawn upwards or down.
      const a = ((PI * 2 * (i % n)) / n) * way
      const k = 1 + rough * (noise(i % n, j) - 0.4) + fold * sin((i % n) * 2.4) * smooth(-y, -0.1, 0.8)
      const rim = j === 0 || j === levels.length - 1
      const edge = rough && rim ? 0.03 * (i % 2) : 0
      const part = open * max(0, cos(a)) ** 5 * (1 - j / (levels.length - 1))
      return [
        sin(a) * x * k,
        y + part + (j ? edge : -edge) + rough * 0.12 * (noise(j, i % n) - 0.5),
        middle + cos(a) * z * k,
      ]
    },
    shine,
    (i, j) =>
      (levels[j][3] ?? 1) * (1 - rough * 0.9 * noise(i % n, j + 9)) * (1 + 0.16 * fold * 10 * sin((i % n) * 2.4))
  )
}
/** A sleeve down the arm of the bind pose, wide or close. */
function sleeve(f: Forms, colour: number, side: number, radii: readonly number[], n: number, shine: number) {
  const joints = limb
  const at = new T.Vector3(),
    along = new T.Vector3(),
    u = new T.Vector3(),
    v = new T.Vector3()
  f.patch(
    colour,
    n,
    joints.length - 1,
    (i, j) => {
      along
        .fromArray(joints[min(j + 1, joints.length - 1)])
        .sub(at.fromArray(joints[max(0, j - 1)]))
        .normalize()
      u.set(0, 0, 1).cross(along).normalize()
      v.crossVectors(along, u)
      const a = (PI * 2 * i * side) / n
      at.fromArray(joints[j])
        .addScaledVector(u, cos(a) * radii[j])
        .addScaledVector(v, sin(a) * radii[j])
      // The mouth of a wide sleeve hangs.
      if (j > 2) at.y -= max(0, -cos(a)) * max(0, radii[j] - 0.07) * 0.9
      return [at.x * side, at.y, at.z]
    },
    shine,
    (i, j) => 0.9 + 0.12 * sin(i * 1.9 + j)
  )
}
/** Trouser leg gathered into a boot. */
function leg(f: Forms, side: number, trousers: number, boots: number) {
  const n = 9
  const levels: [number, number, number, number, number][] = [
    [0.02, 0.105, 0.115, 0.115, -0.115],
    [-0.25, 0.155, 0.115, 0.12, -0.11],
    [-0.44, 0.172, 0.12, 0.125, -0.1],
    [-0.56, 0.18, 0.085, 0.09, -0.11],
  ]
  const ring = (c: number, rows: typeof levels) =>
    f.patch(
      c,
      n,
      rows.length - 1,
      (i, j) => {
        const [y, x, rx, rz, z] = rows[j]
        const a = (PI * 2 * i) / n
        return [side * x + cos(a) * rx, y, middle + 0.108 + z + sin(a) * rz]
      },
      c === boots ? 0.12 : -2.7,
      (i, j) => 0.88 + 0.1 * noise(i % n, j)
    )
  ring(trousers, levels)
  ring(boots, [
    [-0.52, 0.18, 0.09, 0.095, -0.11],
    [-0.72, 0.195, 0.078, 0.082, -0.125],
    [-0.88, 0.208, 0.075, 0.085, -0.12],
  ])
}
/** Moustache and beard in the frame of the head, metres. `long` in metres
 * below the chin. */
function whiskers(f: Forms, colour: number, long: number) {
  for (const s of [-1, 1])
    f.path(
      colour,
      [
        [0, -0.036, 0.112],
        [s * 0.024, -0.042, 0.106],
        [s * 0.048, -0.058, 0.088],
        [s * 0.056, -0.076, 0.076],
      ],
      0.0085
    )
  if (long < 0) return
  const n = 12,
    m = 4
  f.patch(
    colour,
    n,
    m,
    (i, j) => {
      const a = (i / n - 0.5) * 3.5,
        t = j / m
      const front = cos(a / 2) ** 2
      const top = -0.012 - 0.052 * front,
        low = -0.092 - (0.03 + long) * front ** 2
      const swell = 1 + 0.16 * sin(PI * min(1, t * 1.2)) - 0.3 * t * t * front
      return [
        sin(a) * 0.083 * swell * (1 - 0.4 * t * front),
        lerp(top, low, t) + 0.008 * noise(i, j + 5),
        0.006 + cos(a) * 0.1 * swell + (0.03 + 0.1 * long) * t * front + 0.006 * noise(i, j),
      ]
    },
    -2.7,
    (i, j) => 0.7 + 0.5 * noise(i * 3, j)
  )
}
/** Yards of white cotton wound round a red felt cap. */
function turban(f: Forms, cap: number) {
  const n = 18,
    m = 7
  f.loft(
    cap,
    0,
    [
      [0.16, 0.092, 0.1, -0.012],
      [0.235, 0.07, 0.075, -0.016],
      [0.262, 0.03, 0.032, -0.02],
    ],
    12,
    1,
    -2.7
  )
  f.patch(
    0xb9b1a0,
    n,
    m,
    (i, j) => {
      const a = (PI * 2 * (i % n)) / n,
        t = j / m
      const wind = 0.007 * sin(a * 2 + t * 19)
      const r = 0.104 + 0.05 * sin(PI * min(1, t * 1.06)) ** 0.7 + wind
      return [sin(a) * r, 0.052 + 0.163 * t + 0.012 * cos(a), -0.012 + cos(a) * r * 1.08]
    },
    -2.7,
    (i, j) => 0.78 + 0.26 * sin(((i % n) / n) * PI * 4 + (j / m) * 19 + 1)
  )
}
/** Fur hats: `high` in metres, the crown of cloth if it has a colour. */
function furHat(f: Forms, fur: number, high: number, flare: number, crown?: number) {
  const n = 16,
    m = 5
  f.patch(
    fur,
    n,
    m,
    (i, j) => {
      const a = (PI * 2 * (i % n)) / n,
        t = j / m
      const r = (0.114 + flare * t) * (1 + 0.07 * (noise(i % n, j) - 0.5)) * (j === m && !crown ? 0.8 : 1)
      return [sin(a) * r, 0.062 + high * t + 0.014 * cos(a), -0.012 + cos(a) * r * 1.1]
    },
    0,
    (i, j) => 0.62 + 0.6 * noise(i % n, j + 3)
  )
  const y = 0.06 + high,
    r = 0.112 + flare
  f.loft(
    crown ?? fur,
    0,
    [
      [y - 0.012, r * 0.95, r * 1.04, -0.012],
      [y + (crown ? 0.012 : 0.03), r * 0.6, r * 0.66, -0.014],
      [y + (crown ? 0.02 : 0.045), r * 0.15, r * 0.16, -0.014],
    ],
    n,
    1,
    crown ? -2.7 : 0
  )
}

type Look = {
  body: Kit['body']
  height: number
  width: number
  robe: number
  sash: number
  /** Bottom of the kaftan. */
  hem: number
  wide: boolean
  fur?: number
  beard: number
  long: number
  hat: (f: Forms) => void
  trousers?: number
}
type Cut = Omit<Look, 'hem' | 'wide' | 'hat' | 'sash'>
const sentries: (Cut & { sash: number })[] = [
  { body: 'commuter', height: 1, width: 1, robe: 0x4a1c17, sash: 0x7d6533, beard: 0x17100c, long: -1 },
  { body: 'anton', height: 0.98, width: 1.02, robe: 0x21332f, sash: 0x8a2c1c, beard: 0x1c130e, long: 0 },
  { body: 'commuter', height: 1.03, width: 0.98, robe: 0x40331b, sash: 0x5d1a16, beard: 0x120d0a, long: 0.01 },
  { body: 'doru', height: 0.99, width: 1.03, robe: 0x272a38, sash: 0x7d6533, beard: 0x1b1310, long: -1 },
  { body: 'anton', height: 1.01, width: 0.99, robe: 0x4a1c17, sash: 0x24423c, beard: 0x3a332c, long: 0.02 },
]
const council: (Cut & { fur: number; crown: number })[] = [
  {
    body: 'anton',
    height: 1.02,
    width: 1.05,
    robe: 0x22332a,
    fur: 0x3a2417,
    beard: 0x8d877c,
    long: 0.13,
    crown: 0x541318,
  },
  {
    body: 'commuter',
    height: 1,
    width: 1.04,
    robe: 0x461318,
    fur: 0x1d1512,
    beard: 0x24170f,
    long: 0.05,
    crown: 0x1c2234,
  },
  {
    body: 'doru',
    height: 0.98,
    width: 1.08,
    robe: 0x1c2234,
    fur: 0x50321c,
    beard: 0x55483a,
    long: 0.08,
    crown: 0x461318,
  },
  {
    body: 'commuter',
    height: 1.04,
    width: 1,
    robe: 0x433216,
    fur: 0x2a1b12,
    beard: 0x17100c,
    long: 0.02,
    crown: 0x22332a,
  },
  {
    body: 'anton',
    height: 0.99,
    width: 1.06,
    robe: 0x2f1a2a,
    fur: 0x1d1512,
    beard: 0x9c968b,
    long: 0.17,
    crown: 0x433216,
  },
  {
    body: 'doru',
    height: 1.01,
    width: 1.02,
    robe: 0x47271a,
    fur: 0x3a2417,
    beard: 0x2b1d14,
    long: 0.06,
    crown: 0x1c2234,
  },
]
const looks = {
  sentry: sentries.map((l) => ({
    ...l,
    hem: -0.47,
    wide: false,
    trousers: 0x3c3527,
    hat: (f: Forms) => turban(f, 0x6b1512),
  })),
  captain: [
    {
      body: 'commuter',
      height: 1.03,
      width: 1.06,
      robe: 0x2d2a26,
      sash: 0x5b3a1c,
      hem: -0.5,
      wide: false,
      fur: 0x2e2118,
      beard: 0x2a1c12,
      long: 0.02,
      trousers: 0x2a241c,
      hat: (f: Forms) => furHat(f, 0x2a1d14, 0.15, 0.006),
    },
  ],
  boyar: council.map(({ crown, ...l }) => ({
    ...l,
    sash: 0x80622c,
    hem: -0.94,
    wide: true,
    hat: (f: Forms) => furHat(f, l.fur, 0.17, 0.03, crown),
  })),
} satisfies Record<string, Look[]>
export type Rank = keyof typeof looks

/** Name of the bone that moves a vertex most. */
function mainBone(mesh: T.SkinnedMesh) {
  const { skinIndex, skinWeight } = mesh.geometry.attributes
  return (i: number) => {
    let best = 0
    for (let k = 1; k < 4; k++) if (skinWeight.getComponent(i, k) > skinWeight.getComponent(i, best)) best = k
    return mesh.skeleton.bones[skinIndex.getComponent(i, best)].name
  }
}
/** The body without what the clothes cover: its own clothes are of 1989. */
function bared(mesh: T.SkinnedMesh) {
  const { geometry, skeleton } = mesh
  const main = mainBone(mesh)
  const { position, skinIndex, skinWeight } = geometry.attributes
  const skull = skeleton.boneInverses[skeleton.bones.findIndex((b) => b.name === 'Head')]
  const p = new T.Vector3()
  const keep = new Uint8Array(position.count)
  for (let i = 0; i < keep.length; i++) {
    const name = main(i)
    p.fromBufferAttribute(position, i)
    // Pockets are painted on by the same brush as the hands.
    const hand = Math.abs(p.x) > 0.36
    if (/Head/.test(name)) keep[i] = Number(p.applyMatrix4(skull).y < 0.085)
    else if (/ForeArm/.test(name)) {
      for (let k = 0; k < 4; k++)
        if (/Hand/.test(skeleton.bones[skinIndex.getComponent(i, k)].name) && skinWeight.getComponent(i, k) > 0.04)
          keep[i] = Number(hand)
    } else keep[i] = Number(/Neck|Foot|Toe/.test(name) || (hand && /Hand|Glove/.test(name)))
  }
  const index: number[] = []
  const from = geometry.index!
  for (let i = 0; i < from.count; i += 3) {
    const [a, b, c] = [from.getX(i), from.getX(i + 1), from.getX(i + 2)]
    if (keep[a] || keep[b] || keep[c]) index.push(a, b, c)
  }
  const g = new T.BufferGeometry()
  for (const [name, attribute] of Object.entries(geometry.attributes)) g.setAttribute(name, attribute)
  g.morphAttributes = geometry.morphAttributes
  g.morphTargetsRelative = geometry.morphTargetsRelative
  g.setIndex(index)
  return g
}

/** Kaftan, fur, boots, hat and beard in one skinned layer over a body. */
function garment(near: T.SkinnedMesh, look: Look) {
  const { skeleton } = near
  const joint = (name: string) => skeleton.bones.findIndex((b) => b.name === name)
  const main = mainBone(near)
  const at = (name: string) =>
    new T.Vector3().setFromMatrixPosition(skeleton.boneInverses[joint(name)].clone().invert())
  middle = at('Spine2').z + 0.069
  const [shoulder, elbow, wrist] = ['LeftArm', 'LeftForeArm', 'LeftHand'].map(at)
  const down = (from: T.Vector3, to: T.Vector3, t: number) => new T.Vector3().lerpVectors(from, to, t).toArray()
  limb = [
    [shoulder.x - 0.053, shoulder.y + 0.016, shoulder.z + 0.005],
    down(shoulder, elbow, 0.25),
    elbow.toArray(),
    down(elbow, wrist, 0.5),
    down(elbow, wrist, 0.92),
  ]
  const { robe, sash, hem, wide, fur } = look
  const cloth = -2.7
  const lined = wide ? 1 : 0

  // The trunk down to the seat follows the body it lies on.
  const coat = new Forms()
  round(
    coat,
    robe,
    [
      [0.02, 0.236, 0.19],
      [0.12, 0.228 + 0.012 * lined, 0.186],
      [0.24, 0.222 + 0.016 * lined, 0.182 + 0.01 * lined],
      [0.36, 0.232 + 0.012 * lined, 0.184],
      [0.48, 0.25, 0.186],
      [0.585, 0.236, 0.168],
      [0.66, 0.168, 0.132],
      [0.725, 0.098, 0.096, 0.8],
    ],
    20,
    cloth
  )
  round(
    coat,
    sash,
    [
      [0.17, 0.238 + 0.016 * lined, 0.198 + 0.008 * lined, 0.75],
      [0.2, 0.246 + 0.016 * lined, 0.206 + 0.008 * lined],
      [0.235, 0.241 + 0.016 * lined, 0.202 + 0.008 * lined, 1.1],
      [0.262, 0.233 + 0.016 * lined, 0.194 + 0.008 * lined, 0.75],
    ],
    20,
    -2.7
  )
  // Frogging down the front.
  for (let i = 0; i < 5; i++) coat.box(sash, 0, 0.3 + i * 0.055, middle + 0.194, 0.085, 0.009, 0.01, 0.2)
  if (fur)
    round(
      coat,
      fur,
      wide
        ? [
            [0.42, 0.288, 0.226, 0.6],
            [0.47, 0.3, 0.234],
            [0.53, 0.284, 0.218, 0.85],
            [0.59, 0.246, 0.19, 1.1],
            [0.635, 0.19, 0.15, 0.9],
            [0.662, 0.142, 0.12, 1.1],
          ]
        : [
            [0.53, 0.268, 0.2, 0.7],
            [0.58, 0.25, 0.188],
            [0.64, 0.196, 0.156, 1.1],
            [0.685, 0.138, 0.124, 0.8],
          ],
      34,
      0,
      0.1,
      0,
      wide ? 0.17 : 0.06
    )
  const trunk = coat.geometry()
  follow(trunk, near.geometry, (i) => /Hips|Spine/.test(main(i)))

  const parts = [trunk]
  for (const side of [1, -1]) {
    const f = new Forms()
    sleeve(f, robe, side, wide ? [0.115, 0.108, 0.1, 0.1, 0.112] : [0.112, 0.098, 0.082, 0.07, 0.062], 11, cloth)
    if (wide && fur) {
      // Fur at the cuff.
      f.ball(fur, side * 0.527, 0.25, 0.062, 0.062, 0.05, 0.062, 9)
    }
    const g = f.geometry()
    const own = side > 0 ? 'Left' : 'Right'
    follow(g, near.geometry, (i) => {
      const n = main(i)
      return n.startsWith(own) && /Shoulder|Arm/.test(n)
    })
    parts.push(g)
  }

  // Skirts hang from the hips and are pushed about by the legs.
  const drawn = (g: T.BufferGeometry, weigh: Weigh) => {
    const p = new T.Vector3(),
      { position } = g.attributes
    const joints = new Uint16Array(position.count * 4),
      weights = new Float32Array(position.count * 4)
    for (let i = 0; i < position.count; i++)
      weigh(p.fromBufferAttribute(position, i)).forEach(([name, w], k) => {
        joints[i * 4 + k] = joint(name)
        weights[i * 4 + k] = w
      })
    g.setAttribute('skinIndex', new T.BufferAttribute(joints, 4))
    g.setAttribute('skinWeight', new T.BufferAttribute(weights, 4))
    return g
  }
  const skirt = new Forms()
  const deep = hem < -0.8
  round(
    skirt,
    robe,
    [
      [0.03, 0.238, 0.192, 0.95],
      [-0.12, 0.262, 0.214],
      [lerp(-0.12, hem, 0.35), 0.284, 0.24],
      [lerp(-0.12, hem, 0.7), deep ? 0.31 : 0.312, deep ? 0.262 : 0.268],
      [hem, deep ? 0.342 : 0.336, deep ? 0.292 : 0.29, 0.85],
      [hem + 0.012, deep ? 0.32 : 0.318, deep ? 0.272 : 0.272, 0.4],
    ],
    22,
    cloth,
    0,
    0.045
  )
  if (wide)
    // A band of braid down the edge of the coat.
    skirt.patch(
      sash,
      2,
      5,
      (i, j) => {
        const t = j / 5
        return [
          (i - 1) * 0.022 + 0.012,
          lerp(0.16, hem + 0.02, t),
          middle + lerp(0.2, 0.302, t ** 0.8) + (i === 1 ? 0.004 : -0.004),
        ]
      },
      -2.7
    )
  if (fur && wide)
    round(
      skirt,
      fur,
      [
        [hem + 0.075, 0.342, 0.29, 0.8],
        [hem + 0.035, 0.358, 0.306],
        [hem - 0.008, 0.35, 0.3, 0.6],
      ],
      24,
      0,
      0.07
    )
  parts.push(
    drawn(skirt.geometry(), ({ x, y }) => {
      const left = smooth(x, -0.17, 0.17),
        thigh = smooth(-y, 0, 0.32) * 0.92,
        shin = smooth(-y, 0.42, 0.8) * 0.75
      if (!shin)
        return [
          ['Hips', 1 - thigh],
          ['LeftUpLeg', thigh * left],
          ['RightUpLeg', thigh * (1 - left)],
        ]
      return [
        ['LeftUpLeg', (1 - shin) * left],
        ['RightUpLeg', (1 - shin) * (1 - left)],
        ['LeftLeg', shin * left],
        ['RightLeg', shin * (1 - left)],
      ]
    })
  )
  if (look.trousers) {
    const legs = new Forms()
    for (const s of [1, -1]) leg(legs, s, look.trousers, 0x2a1c12)
    parts.push(
      drawn(legs.geometry(), ({ x, y }) => {
        const s = x > 0 ? 'Left' : 'Right',
          k = smooth(-y, 0.33, 0.47)
        return [
          [s + 'UpLeg', 1 - k],
          [s + 'Leg', k],
        ]
      })
    )
  }

  const head = new Forms()
  look.hat(head)
  whiskers(head, look.beard, look.long)
  const crown = head.geometry()
  crown.applyMatrix4(skeleton.boneInverses[joint('Head')].clone().invert())
  parts.push(drawn(crown, () => [['Head', 1]]))

  const g = mergeGeometries(parts)!
  g.computeVertexNormals()
  return g
}

const sewn = new Map<string, T.BufferGeometry>(),
  cut = new Map<string, T.BufferGeometry>()
/** How near somebody has to be for the full body to be worth drawing. */
const closeUp = 4.6
function dressed(rank: Rank, seed: number) {
  const list: Look[] = looks[rank]
  const look = list[seed % list.length]
  const person = makePerson('citizen', 1400 + seed, undefined, {
    body: look.body,
    height: look.height,
    width: look.width,
    dress({ actor, near, far, weave }) {
      const name = rank + (seed % list.length)
      let g = sewn.get(name)
      if (!g) sewn.set(name, (g = garment(near, look)))
      const layer = new T.SkinnedMesh(g, fabric(weave))
      layer.name = 'Strai / ' + name
      layer.bind(near.skeleton, near.bindMatrix)
      layer.boundingSphere = near.boundingSphere
      layer.castShadow = layer.receiveShadow = true
      actor.add(layer)
      for (const mesh of [near, far]) {
        if (!mesh) continue
        const key = look.body + mesh.name
        let own = cut.get(key)
        if (!own) cut.set(key, (own = bared(mesh)))
        mesh.geometry = own
      }
      actor.traverse((o) => {
        if (o instanceof T.LOD && o.levels[1]) o.levels[1].distance = closeUp
      })
    },
  })
  return person
}
const things = (f: Forms, name: string, weave = blank()) => {
  const mesh = new T.Mesh(f.geometry(), fabric(weave))
  mesh.name = name
  mesh.castShadow = true
  return mesh
}
let plain: T.Texture | undefined
const blank = () => {
  if (plain) return plain
  plain = new T.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1)
  plain.needsUpdate = true
  return plain
}

export type SentryMood = 'walk' | 'look' | 'ask' | 'calm' | 'chase' | 'fire' | 'flee'
/** A sentry of the camp: spear, lantern and a bad feeling about tonight. */
export function sentry(seed: number) {
  const person = dressed('sentry', seed)
  const { root } = person
  const spear = new Forms()
  spear.rod(0x4a3420, [0, -1.12, 0], [0, 1.02, 0], 0.014, 7)
  spear.loft(
    0x9aa0a4,
    0,
    [
      [1.0, 0.016, 0.016],
      [1.06, 0.034, 0.008],
      [1.13, 0.028, 0.007],
      [1.27, 0.002, 0.002],
    ],
    8,
    1,
    0.6
  )
  spear.ball(0x6b1512, 0, 0.98, 0, 0.036, 0.06, 0.036, 8, -2.7)
  const lantern = new Forms()
  lantern.loft(
    0x3a2a18,
    0,
    [
      [-0.32, 0.055, 0.055],
      [-0.3, 0.068, 0.068],
      [-0.285, 0.068, 0.068],
    ],
    10,
    1,
    0.3
  )
  lantern.loft(
    0x3a2a18,
    0,
    [
      [-0.13, 0.07, 0.07],
      [-0.1, 0.05, 0.05],
      [-0.06, 0.012, 0.012],
    ],
    10,
    1,
    0.3
  )
  for (let i = 0; i < 6; i++) {
    const a = (PI * i) / 3
    lantern.rod(
      0x3a2a18,
      [cos(a) * 0.062, -0.3, sin(a) * 0.062],
      [cos(a) * 0.062, -0.12, sin(a) * 0.062],
      0.005,
      4,
      0.3
    )
  }
  lantern.rod(0x3a2a18, [0, -0.07, 0], [0, 0.01, 0], 0.005, 4, 0.3)
  const lance = things(spear, 'Suliță'),
    lamp = things(lantern, 'Felinar')
  root.add(lance, lamp)
  const bone = (n: string) => root.getObjectByName(n)!
  const right = ['RightArm', 'RightForeArm', 'RightHand'].map(bone),
    left = ['LeftArm', 'LeftForeArm', 'LeftHand'].map(bone)
  const goal = new T.Vector3(),
    pole = new T.Vector3(),
    palm = new T.Vector3()
  const now = { ask: 0, chase: 0, flee: 0 }
  const flame = new T.Vector3()
  return {
    ...person,
    /** Where his lantern burns, in the world. */
    flame,
    animate(time: number, dt: number, mood: SentryMood, speed: number, cut: boolean) {
      person.animate(time, speed, false, false, 0, { indoors: true })
      const k = cut ? 1 : 1 - Math.exp(-dt * 7)
      now.ask += (Number(mood === 'ask' || mood === 'look') * (mood === 'ask' ? 1 : 0.6) - now.ask) * k
      now.chase += (Number(mood === 'chase') - now.chase) * k
      now.flee += (Number(mood === 'flee' || mood === 'fire') - now.flee) * k
      root.updateWorldMatrix(true, true)
      const swing = 0.03 * sin(time * 4.4 + seed) * min(1, speed)
      // Lantern: at his side on the round, high when he wants to see a face.
      goal.set(
        -0.29 + 0.05 * now.ask,
        0.93 + 0.62 * now.ask + 0.3 * now.chase,
        -0.2 - 0.3 * now.ask - 0.25 * now.chase + swing
      )
      pole.set(-0.7, -0.6, 0.4).transformDirection(root.matrixWorld)
      solve(left[0], left[1], left[2], root.localToWorld(goal), pole, 1 - now.flee * 0.55)
      goal.set(0.31, 1.08 - 0.05 * now.chase, -0.2 - 0.12 * now.chase)
      pole.set(0.7, -0.6, 0.5).transformDirection(root.matrixWorld)
      solve(right[0], right[1], right[2], root.localToWorld(goal), pole, 1 - now.flee * 0.8)
      root.worldToLocal(palm.set(0, 0.075, 0.02).applyMatrix4(left[2].matrixWorld))
      lamp.position.copy(palm)
      lamp.rotation.set(swing * 3, 0, swing * 2)
      root.localToWorld(flame.copy(palm).setY(palm.y - 0.21))
      root.worldToLocal(palm.set(0, 0.075, 0.02).applyMatrix4(right[2].matrixWorld))
      lance.position.copy(palm)
      // Upright on his round, levelled at whoever runs.
      lance.rotation.set(-0.06 - 1.32 * now.chase - 0.7 * now.flee, 0, -0.05)
      lance.visible = now.flee < 0.6
      lance.position.y += 0.08
    },
  }
}
export type Sentry = ReturnType<typeof sentry>

/** The captain on the wall. `point` lifts his arm towards the camp. */
export function captain() {
  const person = dressed('captain', 0)
  const { root } = person
  const sword = new Forms()
  sword.rod(0x1d1510, [0, 0.02, 0], [0, -0.82, 0], 0.018, 7, 0.2, 0.012)
  sword.rod(0x2a1c12, [0, 0.03, 0], [0, 0.17, 0], 0.013, 7)
  sword.rod(0x8a6022, [-0.08, 0.03, 0], [0.08, 0.03, 0], 0.009, 6, 0.6)
  sword.ball(0x8a6022, 0, 0.185, 0, 0.02, 0.02, 0.02, 8, 0.6)
  const blade = things(sword, 'Sabia căpitanului')
  blade.position.set(-0.24, 0.98, -0.03)
  blade.rotation.set(0.42, 0, -0.12)
  root.add(blade)
  const state = { point: 0, nod: 0 }
  const pose: Choreography = ({ actor, limbs, solver, bone, time }) => {
    for (const n of ['Hips', 'Spine', 'Spine2', 'Neck', 'Head']) bone(n).quaternion.identity()
    actor.position.set(0, -0.012, 0)
    const { point: p, nod } = state
    bone('Spine').rotateY(0.04 * sin(time * 0.6) - 0.22 * p)
    bone('Spine2').rotateX(0.03 + 0.012 * sin(time * 1.4))
    bone('Head').rotateX(0.05 + 0.16 * nod)
    bone('Head').rotateY(0.1 * sin(time * 0.43) + 0.3 * p)
    for (const i of [0, 1] as const) sole(actor, limbs[i], solver, i, i ? 0.12 : -0.12, 0, i ? 0.03 : -0.05, 0.22)
    arm(actor, limbs[0], solver, hand(-0.27, 1.1, -0.13, -0.8, -0.2, 0.6))
    arm(actor, limbs[1], solver, hand(0.29 + 0.1 * p, 0.92 + 0.5 * p, -0.08 - 0.5 * p, 0.7, -0.5, 0.4 - 0.2 * p))
  }
  return {
    ...person,
    state,
    animate(time: number) {
      person.animate(time, 0, false, false, 0, { choreography: pose, indoors: true })
    },
  }
}

/** A boyar of the council, with a cup. `lift` raises it to the oath, `bow`
 * lowers his head when the bell tolls. */
export function boyar(seed: number) {
  const person = dressed('boyar', seed)
  const { root } = person
  const f = new Forms()
  f.loft(
    0x8b8f92,
    0,
    [
      [0, 0.034, 0.034],
      [0.012, 0.03, 0.03],
      [0.03, 0.012, 0.012],
      [0.055, 0.012, 0.012],
      [0.075, 0.036, 0.036],
      [0.13, 0.044, 0.044],
    ],
    12,
    1,
    0.55
  )
  const goblet = things(f, 'Pocal')
  root.add(goblet)
  const state = { lift: 0, bow: 0, turn: 0 }
  const beat = seed * 1.7
  const pose: Choreography = ({ actor, limbs, solver, bone, time }) => {
    for (const n of ['Hips', 'Spine', 'Spine2', 'Neck', 'Head']) bone(n).quaternion.identity()
    actor.position.set(0, -0.012, 0)
    const { lift, bow, turn } = state
    const t = time + beat
    bone('Spine').rotateY(0.03 * sin(t * 0.5) + 0.25 * turn)
    bone('Spine2').rotateX(0.02 + 0.012 * sin(t * 1.3) + 0.1 * bow)
    bone('Neck').rotateX(0.12 * bow)
    bone('Head').rotateX(0.02 + 0.22 * bow - 0.1 * lift)
    bone('Head').rotateY(0.5 * turn + 0.07 * sin(t * 0.37))
    for (const i of [0, 1] as const) sole(actor, limbs[i], solver, i, i ? 0.1 : -0.1, 0, 0, 0.2)
    const high = smooth(lift, 0, 1)
    const cup = hand(0.17 + 0.03 * high, 1.12 + 0.47 * high, -0.27 - 0.12 * high, 0.8, -0.5, 0.3)
    arm(actor, limbs[1], solver, cup)
    arm(actor, limbs[0], solver, hand(-0.1, 1.06, -0.25, -0.8, -0.4, 0.4))
    goblet.position.set(cup.x - 0.045, cup.y - 0.015, cup.z - 0.075)
    goblet.rotation.set(0.05 * sin(t), 0, 0.06 * high)
  }
  return {
    ...person,
    state,
    animate(time: number) {
      person.animate(time, 0, false, false, 0, { choreography: pose, indoors: true })
    },
  }
}
