import * as T from 'three'
import { contact } from '../forms.ts'
import { FarmRig, random, sections, smooth, tau, type Joint, type P, type Section } from './rig.ts'

const { lerp, clamp } = T.MathUtils
const coat = 0x4d3a2b,
  back = 0x5f4936,
  silver = 0x7d674f,
  belly = 0x33271f,
  sock = 0x271d18,
  snout = 0x8a6f54,
  skin = 0x17110f,
  claw = 0xb8a68a,
  tooth = 0xf1e6cb,
  gum = 0x8d3a38

type Limb = { hip: P; bend: P; foot: P; name: string; front: boolean; side: number }
const limbs: Limb[] = [-1, 1].flatMap((side) => [
  {
    name: 'Fore' + side,
    side,
    front: true,
    hip: [side * 0.215, 0.9, -0.43] as P,
    bend: [side * 0.235, 0.52, -0.34] as P,
    foot: [side * 0.225, 0.1, -0.44] as P,
  },
  {
    name: 'Hind' + side,
    side,
    front: false,
    hip: [side * 0.19, 0.82, 0.54] as P,
    bend: [side * 0.225, 0.46, 0.41] as P,
    foot: [side * 0.215, 0.1, 0.6] as P,
  },
])
const pelvisAt: P = [0, 0.84, 0.5],
  chestAt: P = [0, 0.88, -0.24],
  neckAt: P = [0, 0.95, -0.66],
  headAt: P = [0, 1.0, -0.97]

const trunk: Section[] = [
  [-0.8, 0.93, 0.15, 0.17],
  [-0.67, 0.93, 0.25, 0.29],
  [-0.47, 0.925, 0.325, 0.37],
  [-0.24, 0.835, 0.365, 0.385],
  [0.06, 0.77, 0.385, 0.375],
  [0.34, 0.77, 0.4, 0.385],
  [0.6, 0.79, 0.365, 0.36],
  [0.8, 0.79, 0.25, 0.26],
  [0.92, 0.77, 0.12, 0.14],
  [0.95, 0.77, 0.001, 0.001],
]
const fur = ([, y, z]: P) => {
  const edge = y + 0.03 * Math.cos(z * 17) + 0.02 * Math.sin(z * 41)
  if (edge > 1.17 && z < -0.12) return silver
  return edge > 0.98 ? back : edge < 0.58 ? belly : coat
}

/** One vertex-painted skin at two levels of detail. The bones are always
 * created in the same order, so both can share a skeleton. */
function hide(near: boolean) {
  const f = new FarmRig(),
    rand = random(4021)
  const pelvis = f.joint('Pelvis', pelvisAt)
  const chest = f.joint('Chest', chestAt, pelvis)
  const neck = f.joint('Neck', neckAt, chest)
  const head = f.joint('Head', headAt, neck)
  const jaw = f.joint('Jaw', [0, 0.945, -1.08], head)
  const ears = [-1, 1].map((s) => f.joint('Ear' + s, [s * 0.13, 1.14, -0.98], head))
  const eyes = [-1, 1].map((s) => f.joint('Eye' + s, [s * 0.093, 1.09, -1.208], head))
  const legs = limbs.map((l) => {
    const upper = f.joint(l.name, l.hip, l.front ? chest : pelvis)
    const lower = f.joint(l.name + 'Knee', l.bend, upper)
    return [upper, lower, f.joint(l.name + 'Foot', l.foot, lower)] as [Joint, Joint, Joint]
  })

  function shag(at: (u: number, v: number) => P, count: number, length: number, vertical: boolean) {
    if (!near) return
    for (let i = 0; i < count; i++) {
      const u = rand(),
        [x, y, z] = at(u, 0.05 + 0.9 * rand())
      const c = Math.cos(tau * u),
        s = Math.sin(tau * u)
      const w = 0.006 + 0.008 * rand(),
        l = length * (0.45 + 0.55 * rand())
      const dye = fur([x, y + 0.05 * (rand() - 0.5), z])
      if (vertical)
        f.tuft(
          [x + w * s, y, z + w * c],
          [x - w * s, y, z - w * c],
          [x + l * c * 0.45, y - l, z - l * s * 0.4 + l * 0.2],
          dye,
          [c, 0.1, -s]
        )
      else
        f.tuft(
          [x + w * s, y - w * c, z],
          [x - w * s, y + w * c, z],
          [x + l * c * 0.42, y + l * (s * 0.4 - 0.45), z + l * 0.8],
          dye,
          [c, s, 0]
        )
    }
  }

  f.skin = ([, , z]) => [pelvis, chest, smooth(-z, -0.36, 0.26)]
  f.volume(trunk, fur, near ? 24 : 9, near ? 3 : 1)
  shag(sections(trunk), 1500, 0.085, false)
  f.skin = pelvis
  f.oval([0, 0.88, 0.95], [0.05, 0.075, 0.05], coat, near ? 8 : 4)

  // A heavy ruff joins the hump to the back of the skull.
  const ruff: Section[] = [
    [-1.05, 1.025, 0.165, 0.15],
    [-0.95, 1.01, 0.212, 0.205],
    [-0.82, 0.985, 0.252, 0.262],
    [-0.68, 0.955, 0.29, 0.318],
    [-0.54, 0.94, 0.316, 0.352],
    [-0.4, 0.92, 0.33, 0.35],
    [-0.3, 0.88, 0.27, 0.3],
  ]
  f.skin = ([, , z]) => (z < -0.84 ? [neck, head, smooth(-z, 0.84, 0.99)] : [chest, neck, smooth(-z, 0.54, 0.8)])
  f.volume(ruff, fur, near ? 20 : 8, near ? 3 : 1)
  shag(sections(ruff), 720, 0.095, false)

  f.skin = head
  const face = ([x, y, z]: P) => (z < -1.204 ? snout : y > 1.12 ? back : Math.abs(x) > 0.13 ? coat : 0x5c4531)
  const skull: Section[] = [
    [-1.371, 1.0, 0.066, 0.056],
    [-1.337, 1.0, 0.086, 0.074],
    [-1.269, 1.008, 0.096, 0.083],
    [-1.208, 1.025, 0.118, 0.1],
    [-1.16, 1.045, 0.145, 0.125],
    [-1.06, 1.05, 0.183, 0.147],
    [-0.96, 1.04, 0.175, 0.145],
    [-0.88, 1.02, 0.1, 0.1],
  ]
  f.volume(skull, face, near ? 20 : 8, near ? 3 : 1)
  f.oval([0, 1.025, -1.371], [0.043, 0.034, 0.03], skin, near ? 12 : 5, 0.62)
  if (near) {
    for (const s of [-1, 1]) {
      f.oval([s * 0.019, 1.022, -1.388], [0.011, 0.01, 0.008], 0x050404, 6, 0.1)
      // Upper canines, only seen with the mouth open.
      f.tube(
        [
          [s * 0.046, 0.975, -1.333],
          [s * 0.048, 0.95, -1.337],
          [s * 0.045, 0.925, -1.33],
        ],
        0.012,
        tooth,
        0.002,
        6,
        0.5
      )
      for (let i = 0; i < 4; i++)
        f.oval([s * 0.05, 0.956, -1.303 + i * 0.026], [0.008, 0.011, 0.012], tooth, 5, 0.4)
    }
    f.oval([0, 0.958, -1.276], [0.052, 0.012, 0.11], gum, 8, 0.4)
  }
  f.skin = jaw
  f.volume(
    [
      [-1.344, 0.928, 0.05, 0.024],
      [-1.31, 0.925, 0.068, 0.034],
      [-1.235, 0.927, 0.08, 0.042],
      [-1.14, 0.94, 0.104, 0.06],
      [-1.04, 0.95, 0.1, 0.06],
    ],
    ([, y]) => (y > 0.947 ? gum : 0x6d4c33),
    near ? 14 : 6,
    near ? 2 : 1
  )
  if (near) {
    f.oval([0, 0.955, -1.248], [0.036, 0.012, 0.1], 0xb85a59, 8, 0.45)
    for (const s of [-1, 1])
      f.tube(
        [
          [s * 0.032, 0.93, -1.327],
          [s * 0.033, 0.955, -1.33],
          [s * 0.031, 0.972, -1.325],
        ],
        0.01,
        tooth,
        0.002,
        6,
        0.5
      )
  }
  for (const [i, s] of [-1, 1].entries()) {
    f.skin = ears[i]
    f.oval([s * 0.142, 1.185, -0.975], [0.064, 0.072, 0.028], back, near ? 12 : 5, 0.05, [
      0.1,
      -0.35 * s,
      -0.3 * s,
    ])
    if (near) f.oval([s * 0.142, 1.18, -0.993], [0.038, 0.044, 0.016], belly, 9, 0.04, [0.1, -0.35 * s, -0.3 * s])
    f.skin = eyes[i]
    f.oval([s * 0.093, 1.09, -1.208], [0.018, 0.018, 0.014], 0x0d0807, near ? 9 : 4, 0.85)
    if (near) {
      f.oval([s * 0.099, 1.097, -1.22], [0.0045, 0.0045, 0.004], 0xffe2b8, 5, 0.9)
      f.skin = head
      f.oval([s * 0.092, 1.114, -1.195], [0.034, 0.013, 0.022], coat, 8, 0.05, [0.2, 0, -0.35 * s])
    }
  }

  legs.forEach(([upper, lower, foot], i) => {
    const { front, hip, bend, foot: base, side } = limbs[i]
    const body = front ? chest : pelvis
    const x = base[0]
    f.skin = ([, y]) =>
      y > 0.62
        ? [upper, body, smooth(y, 0.66, 0.98)]
        : y > 0.26
          ? [lower, upper, smooth(y, 0.38, 0.6)]
          : [foot, lower, smooth(y, 0.09, 0.2)]
    const dye = (p: P) => (p[1] < 0.3 ? sock : p[1] < 0.55 ? belly : fur(p))
    const rows: Section[] = front
      ? [
          [0.05, base[2], 0.085, 0.09, x],
          [0.13, base[2], 0.088, 0.095, x],
          [0.28, -0.4, 0.095, 0.1, x],
          [0.42, -0.36, 0.108, 0.12, x],
          [0.56, -0.36, 0.128, 0.155, x * 1.02],
          [0.75, -0.41, 0.145, 0.2, x],
          [0.92, hip[2], 0.13, 0.2, x * 0.94],
          [1.04, -0.44, 0.06, 0.1, x * 0.82],
        ]
      : [
          [0.05, base[2], 0.085, 0.09, x],
          [0.13, base[2], 0.085, 0.092, x],
          [0.26, 0.54, 0.09, 0.1, x],
          [0.38, 0.47, 0.112, 0.135, x],
          [0.5, bend[2] + 0.03, 0.138, 0.19, x],
          [0.66, 0.49, 0.158, 0.25, x * 0.95],
          [0.84, hip[2], 0.145, 0.24, x * 0.88],
          [0.98, 0.54, 0.06, 0.12, x * 0.76],
        ]
    f.volume(rows, dye, near ? 14 : 6, near ? 3 : 1, true)
    shag(sections(rows, true), 210, 0.07, true)
    f.skin = foot
    const reach = front ? 0.135 : 0.175
    f.oval([x, 0.058, base[2] - 0.05], [0.1, 0.06, reach], sock, near ? 12 : 6)
    if (near)
      for (let n = -2; n <= 2; n++) {
        const tx = x + n * 0.036,
          tz = base[2] - 0.05 - reach + Math.abs(n) * 0.012
        f.oval([tx, 0.042, tz + 0.02], [0.023, 0.032, 0.036], sock, 7)
        const l = front ? 0.075 : 0.042
        f.tube(
          [
            [tx, 0.05, tz],
            [tx, 0.046, tz - l * 0.6],
            [tx + side * 0.002, 0.016, tz - l],
          ],
          0.0095,
          claw,
          0.002,
          5,
          0.42
        )
      }
  })
  f.finish('Urs', 1.05, 2.2)
  const mesh = f.root.children[0] as T.SkinnedMesh
  mesh.boundingSphere = new T.Sphere(new T.Vector3(0, 0.95, -0.1), 2.1)
  return mesh
}

let templates: T.SkinnedMesh[] | undefined
let coats: T.Material[] | undefined
/** Brown, honey and almost black, as in the real valley. */
function pelts(source: T.MeshStandardMaterial) {
  return (coats ??= [0xffffff, 0xf6e2c2, 0x8e8580].map((tint, i) => {
    const m = source.clone()
    m.onBeforeCompile = source.onBeforeCompile
    m.color.setHex(tint).multiplyScalar(i === 1 ? 1.32 : 1)
    return m
  }))
}

export type BearPose = {
  /** Metres covered per second, along the ground. */
  speed: number
  /** Standing upright as a warning, 0 to 1. */
  rear: number
  /** Swipe clock from the simulation. It lands at 0.46. */
  punch: number
  paw: number
  roar: number
  /** Blinded or dazed. */
  daze: number
  hurt: number
  /** 0 on its feet, 1 on its side. */
  fall: number
  browse: number
}

/** A brown bear with its own skeleton and shared skin. */
export function bear() {
  templates ??= [hide(true), hide(false)]
  const root = new T.Group()
  const source = templates[0]
  const materials = pelts(source.material as T.MeshStandardMaterial)
  // Copy only the bones. Both skins and all three coats are shared.
  const bones = source.skeleton.bones.map((b) => {
    const copy = new T.Bone()
    copy.name = b.name
    copy.position.copy(b.position)
    return copy
  })
  source.skeleton.bones.forEach((b, i) => {
    const parent = source.skeleton.bones.indexOf(b.parent as T.Bone)
    if (parent >= 0) bones[parent].add(bones[i])
  })
  root.add(bones[0])
  const skeleton = new T.Skeleton(
    bones,
    source.skeleton.boneInverses.map((m) => m.clone())
  )
  const skins = templates.map((t, i) => {
    const mesh = new T.SkinnedMesh(t.geometry, materials[0])
    mesh.name = i ? 'Urs / departe' : 'Urs'
    mesh.bind(skeleton, new T.Matrix4())
    mesh.boundingSphere = t.boundingSphere
    mesh.castShadow = !i
    mesh.receiveShadow = true
    root.add(mesh)
    return mesh
  })
  const shade = contact(root, 1.25, 2.5)
  const at = (name: string) => bones.find((b) => b.name === name)!
  const pelvis = at('Pelvis'),
    chest = at('Chest'),
    neck = at('Neck'),
    head = at('Head'),
    jaw = at('Jaw')
  const ears = [at('Ear-1'), at('Ear1')],
    eyes = [at('Eye-1'), at('Eye1')]
  const legs = limbs.map((l) => {
    const a0 = Math.atan2(l.bend[2] - l.hip[2], l.hip[1] - l.bend[1])
    const b0 = Math.atan2(l.foot[2] - l.bend[2], l.bend[1] - l.foot[1])
    return {
      ...l,
      upper: at(l.name),
      lower: at(l.name + 'Knee'),
      paw: at(l.name + 'Foot'),
      a0,
      b0,
      l1: Math.hypot(l.hip[1] - l.bend[1], l.bend[2] - l.hip[2]),
      l2: Math.hypot(l.bend[1] - l.foot[1], l.foot[2] - l.bend[2]),
    }
  })
  // A broad skull is what reads as a bear from across a valley.
  head.scale.setScalar(1.13)
  let cycle = 0

  /** Two links in the plane of the body, from a hip that may be pitched. */
  function plant(leg: (typeof legs)[number], y: number, z: number, toe: number) {
    const { front, upper, lower, paw, a0, b0, l1, l2 } = leg
    let py = pelvis.position.y,
      pz = pelvis.position.z,
      pitch = pelvis.rotation.x
    if (front) {
      const c = Math.cos(pitch),
        s = Math.sin(pitch)
      py += chest.position.y * c - chest.position.z * s
      pz += chest.position.y * s + chest.position.z * c
      pitch += chest.rotation.x
    }
    const c = Math.cos(pitch),
      s = Math.sin(pitch)
    const dy = (y - py) * c + (z - pz) * s - upper.position.y
    const dz = -(y - py) * s + (z - pz) * c - upper.position.z
    const d = clamp(Math.hypot(dy, dz), Math.abs(l1 - l2) + 0.02, l1 + l2 - 0.002)
    const side = Math.sign(a0 - b0) || 1
    const thigh = Math.atan2(dz, -dy) + side * Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1))
    const k = d / Math.hypot(dy, dz)
    const calf = Math.atan2(dz * k - l1 * Math.sin(thigh), -dy * k - l1 * Math.cos(thigh))
    upper.rotation.x = a0 - thigh
    lower.rotation.x = b0 - calf - upper.rotation.x
    paw.rotation.x = calf - b0 - pitch + toe
  }

  function animate(time: number, dt: number, pose: BearPose, seed = 0) {
    const { punch, paw, daze, hurt } = pose
    const fall = smooth(pose.fall, 0, 1),
      up = 1 - fall
    const speed = Math.abs(pose.speed)
    const move = smooth(speed, 0.12, 0.7) * up,
      run = smooth(speed, 2.2, 6) * up
    cycle = (cycle + (dt * speed) / (1.12 + 0.3 * speed)) % 1
    const wind = punch ? smooth(punch, 0, 0.27) * (1 - smooth(punch, 0.3, 0.47)) : 0
    const hit = punch ? smooth(punch, 0.3, 0.47) * (1 - smooth(punch, 0.56, 1)) : 0
    const strike = punch ? smooth(punch, 0, 0.2) * (1 - smooth(punch, 0.66, 1)) : 0
    const rear = Math.max(pose.rear, 0.46 * strike) * up
    const breath = Math.sin(time * 2.1 + seed),
      sway = Math.sin(time * 1.3 + seed * 2)
    const stride = cycle * tau
    const bound = Math.sin(stride + 0.9) * run
    const shake = daze * Math.sin(time * 17) * up
    const roar = Math.max(pose.roar, strike * 0.8, hurt * 0.6) * up
    const nose = pose.browse * (1 - move * 0.55) * (1 - rear) * up

    pelvis.position.set(
      0,
      lerp(0.84 + 0.008 * breath * (1 - run) - 0.05 * run + 0.055 * bound + 0.05 * rear, 0.36, fall),
      0.5 + 0.09 * rear - 0.05 * wind - 0.13 * hit
    )
    pelvis.rotation.set(
      1.02 * rear + 0.17 * bound * (1 - rear) - 0.1 * hit,
      0.045 * Math.sin(stride) * move * (1 - run) + shake * 0.04,
      1.46 * fall + 0.045 * Math.cos(stride) * move * (1 - run) + 0.03 * sway * rear
    )
    chest.rotation.set(
      0.24 * rear - 0.24 * bound - 0.03 * nose + 0.012 * breath,
      -0.06 * Math.sin(stride) * move * (1 - run) + paw * (0.32 * wind - 0.38 * hit),
      shake * 0.05
    )
    neck.rotation.set(
      -0.52 * rear - 0.66 * nose + 0.1 * bound + 0.2 * roar * (1 - rear) - 0.42 * daze * up + 0.3 * fall,
      0.16 * sway * (1 - run) * up + 0.34 * shake,
      0.1 * shake
    )
    head.rotation.set(
      -0.42 * rear + 0.05 * nose * Math.sin(time * 5) + 0.18 * roar - 0.09 * bound - 0.2 * daze * up,
      0.1 * sway * up + 0.3 * shake - paw * 0.2 * hit,
      0.14 * sway * nose + 0.22 * shake
    )
    jaw.rotation.x =
      -0.62 * roar * (0.88 + 0.12 * Math.sin(time * 31)) -
      0.05 * run -
      0.07 * nose * (1 + Math.sin(time * 8)) -
      0.18 * fall
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1
      const flick = smooth(Math.sin(time * 1.7 + i * 2.1 + seed), 0.94, 1) * Math.sin(time * 34)
      ears[i].rotation.set(0.5 * Math.max(roar, run * 0.7) + 0.2 * flick, 0, s * 0.16 * flick)
      eyes[i].scale.y = Math.max(
        0.08,
        1 - 0.92 * Math.max(daze, fall, smooth(Math.sin(time * 1.1 + seed), 0.99, 1))
      )
    }
    const duty = lerp(0.64, 0.33, run),
      span = ((1.12 + 0.3 * speed) * duty * lerp(1, 0.86, run)) / 2
    for (const leg of legs) {
      const { side, front } = leg
      const walk = (front ? 0.25 : 0) + (side > 0 ? 0.5 : 0)
      const gallop = (front ? 0.46 : 0) + (side > 0 ? 0.13 : 0)
      const p = (cycle + lerp(walk, gallop, run)) % 1
      const swing = p < duty ? 0 : (p - duty) / (1 - duty)
      const arch = Math.sin(Math.PI * swing)
      const place = p < duty ? (2 * p) / duty - 1 : 1 - 2 * smooth(swing, 0, 1)
      const shift = front ? 0 : 0.07 * rear
      plant(
        leg,
        leg.foot[1] + lerp(0.1, 0.25, run) * arch * move,
        leg.foot[2] + clamp(span, 0, 0.46) * place * move + shift,
        -0.75 * arch * move * run - 0.3 * arch * move
      )
      const { upper, lower, paw: toes } = leg
      upper.rotation.z = lower.rotation.z = 0
      if (front && rear) {
        // Off the ground the forelegs hang from the chest, claws forward.
        const active = side === paw ? strike : 0
        const k = smooth(rear, 0.05, 0.42)
        const reach = 0.42 + 0.06 * Math.sin(time * 3.1 + side) + active * (0.95 * wind + 0.75 * hit)
        upper.rotation.x = lerp(upper.rotation.x, reach, k)
        lower.rotation.x = lerp(lower.rotation.x, 0.62 - active * 0.45 * hit, k)
        toes.rotation.x = lerp(toes.rotation.x, -0.5 + active * (1.1 * wind - 0.5 * hit), k)
        upper.rotation.z = side * k * (0.1 + active * (0.95 * wind - 0.62 * hit))
      }
      if (fall) {
        upper.rotation.x = lerp(upper.rotation.x, (front ? 0.36 : -0.3) + side * 0.14, fall)
        lower.rotation.x = lerp(lower.rotation.x, front ? -0.3 : 0.34, fall)
        toes.rotation.x = lerp(toes.rotation.x, -0.3, fall)
      }
    }
    shade.scale.set(1.25 + 0.5 * fall, 1, 2.5 - 0.9 * rear)
    shade.position.z = 0.45 * rear
  }
  return {
    root,
    animate,
    coat(tone: number) {
      for (const mesh of skins) mesh.material = materials[tone]
    },
    /** Metres to the camera decide between the full coat and the outline. */
    detail(close: boolean) {
      skins[0].visible = close
      skins[1].visible = !close
    },
  }
}
