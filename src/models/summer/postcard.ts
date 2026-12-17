import * as T from 'three'
import { contact, Forms, type P } from '../forms.ts'
import { resident } from '../residents.ts'
import { resort, type Style } from './style.ts'
import { shadeEyes } from './towel.ts'
import type { Pose } from '../../world.ts'

const linen = 0xffe8be,
  ink = 0x182b48
const paper = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })

/** At promenade distance a whole person may cover only 30 pixels. Keep the
 * same garment colours, hat, posture and leading hand as the close rig. */
function portrait(f: Forms, s: Style, woman: boolean, type: number) {
  const hair = [0x633622, 0x523224, 0x472015, 0x311e14, 0x35201b, 0x39211b, 0x472015, 0x523224][type]
  const hat = s.hat
  f.loft(
    s.complexion,
    0,
    [
      [-0.074, 0.042, 0.063, 0.042, 0.73],
      [-0.033, 0.073, 0.092, 0.03, 0.87],
      [0.013, 0.089, 0.111, 0.018],
      [0.071, 0.093, 0.109, 0.01],
      [0.136, 0.069, 0.077],
    ],
    8
  )
  f.panel(s.complexion, [
    [-0.024, 0.04, 0.119],
    [0, -0.013, 0.152],
    [0.021, 0.04, 0.119],
  ])
  f.panel(0x783c28, [
    [-0.031, -0.032, 0.121],
    [0, -0.039, 0.124],
    [0.029, -0.032, 0.122],
  ])
  for (const side of [-1, 1]) {
    f.rod(s.complexion, [0.078 * side, -0.012, 0], [0.096 * side, 0.039, 0], 0.02, 4)
    if (!s.shades)
      f.panel(hair, [
        [0.016 * side, 0.038, 0.128],
        [0.068 * side, 0.044, 0.099],
        [0.049 * side, 0.03, 0.118],
      ])
  }
  f.ball(hair, 0, 0.074, -0.028, 0.105, 0.104, 0.101, 6)
  if (hat !== 'straw' && hat !== 'cap') f.rod(hair, [-0.068, 0.104, 0.089], [0.059, 0.121, 0.061], 0.044, 5)
  if (woman) {
    f.ball(hair, 0, 0.009, -0.071, 0.109, type === 2 || type === 6 ? 0.108 : 0.079, 0.072, 6)
    if (hat === 'ribbon') {
      f.ball(hair, 0, 0.127, -0.099, 0.062, 0.059, 0.067, 6)
      f.box(s.brim, 0, 0.103, -0.126, 0.133, 0.037, 0.039)
    } else if (hat === 'visor') {
      f.rod(hair, [0, 0.019, -0.098], [0, -0.232, -0.163], 0.05, 6, 0, 0.031)
    }
  }
  if (hat === 'straw' || hat === 'cap') {
    const wide = hat === 'straw'
    f.loft(
      s.brim,
      0,
      [
        [0.089, 0.116, 0.129],
        [0.158, 0.098, 0.11],
        [0.187, 0.067, 0.078],
      ],
      8
    )
    if (wide) {
      f.loft(
        s.brim,
        0,
        [
          [0.064, 0.213, 0.222],
          [0.093, 0.118, 0.123],
        ],
        10
      )
      f.loft(
        s.accent,
        0,
        [
          [0.091, 0.118, 0.131],
          [0.118, 0.113, 0.126],
        ],
        8
      )
    }
  }
  if (hat === 'cap' || hat === 'visor') {
    f.loft(
      s.brim,
      0,
      [
        [0.078, 0.112, 0.104, 0.081, 0.71],
        [0.094, 0.109, 0.101, 0.078],
      ],
      8
    )
  }
  if (s.shades) f.box(ink, 0, 0.041, 0.112, 0.178, 0.043, 0.018)
}

function summerTop(f: Forms, s: Style, width: number) {
  const { top, edge, accent, cut } = s
  const shoulder = width * 0.198
  f.loft(
    top,
    0,
    [
      [0.044, 0.18 * width, 0.14, 0, 0.77],
      [0.137, 0.165 * width, 0.129, 0, 0.94],
      [0.34, shoulder, 0.144, 0.012, 1.02],
      [0.439, shoulder, 0.126],
      [0.516, 0.074, 0.074],
    ],
    8,
    0.81
  )
  if (cut === 'polo') {
    f.loft(
      edge,
      0,
      [
        [0.104, 0.176 * width, 0.137, 0.003],
        [0.17, 0.179 * width, 0.139, 0.007],
      ],
      8,
      0.8
    )
    f.loft(
      accent,
      0,
      [
        [0.169, 0.179 * width, 0.139, 0.007],
        [0.196, 0.185 * width, 0.142, 0.008],
      ],
      8,
      0.8
    )
    f.loft(
      edge,
      0,
      [
        [0.196, 0.185 * width, 0.142, 0.008],
        [0.265, 0.193 * width, 0.147, 0.011],
      ],
      8,
      0.8
    )
  }
  if (cut !== 'dress')
    for (const side of [-1, 1]) {
      f.panel(cut === 'polo' ? edge : top, [
        [side * 0.018, 0.492, 0.102],
        [side * 0.107, 0.454, 0.132],
        [side * 0.073, 0.348, 0.169],
      ])
    }
  f.rod(s.complexion, [0, 0.433, 0], [0, 0.615, 0.024], 0.068, 6, 0, 0.053)
}

function legs(f: Forms, s: Style, type: number, sit: boolean, seat: number, z: number) {
  const dress = s.cut === 'dress',
    woman = type % 2 === 0
  const shorts = dress ? s.top : s.pants
  f.ball(shorts, 0, seat, z, 0.177, 0.104, 0.127, 7)
  for (const side of [-1, 1]) {
    const bent = sit && (side === 1 ? type === 4 : type === 1 || type === 3 || type === 7)
    const hip: P = [side * 0.093, seat, z]
    const knee: P = sit
      ? [side * (bent ? 0.209 : dress ? 0.097 : 0.137), bent ? 0.424 : 0.153, bent ? 0.139 : 0.28]
      : [side * 0.117, 0.487, 0.034]
    const ankle: P = sit
      ? [side * (bent ? 0.18 : dress ? 0.095 : 0.15), 0.103, bent ? 0.448 : 0.722]
      : [side * 0.14, 0.109, side * 0.046]
    const skin = s.complexion
    if (!dress) {
      const edge = hip.map((x, i) => x * 0.344 + knee[i] * 0.656) as P
      f.rod(shorts, hip, edge, 0.101, 6, 0, 0.087)
      f.rod(skin, edge, knee, 0.078, 6, 0, 0.057)
    }
    f.rod(skin, knee, ankle, woman ? 0.059 : 0.063, 6, 0, 0.033)
    if (!sit) {
      f.rod(linen, [ankle[0], 0.049, ankle[2]], [ankle[0], 0.142, ankle[2]], 0.047, 6, 0, 0.041)
      f.box(0x937461, ankle[0], 0.015, ankle[2] + 0.045, 0.108, 0.023, 0.228)
    }
    f.ball(
      linen,
      ankle[0],
      sit ? 0.1 : 0.056,
      ankle[2] + 0.041,
      0.063,
      sit && !bent ? 0.096 : 0.057,
      sit && !bent ? 0.096 : 0.135,
      6
    )
  }
  if (dress) {
    if (sit)
      f.loft(
        shorts,
        0,
        [
          [z - 0.017, 0.167, 0.119, 0.162],
          [0.154, 0.193, 0.157, 0.168],
          [0.354, 0.213, 0.137, 0.157, 0.9],
        ],
        8,
        0.88,
        0,
        true
      )
    else
      f.loft(
        shorts,
        0,
        [
          [0.49, 0.258, 0.213, 0, 0.86],
          [0.79, 0.203, 0.16],
          [seat + 0.094, 0.168, 0.132],
        ],
        8,
        0.89
      )
    f.loft(
      s.accent,
      0,
      [
        [seat + 0.061, 0.179, 0.137, z],
        [seat + 0.107, 0.175, 0.136, z],
      ],
      8
    )
  }
}

function restingArm(
  f: Forms,
  s: Style,
  type: number,
  side: number,
  recline: boolean,
  seat: number,
  z: number,
  shoulder: number
) {
  const lead = side === (type % 2 === 0 ? 1 : -1)
  const bent = lead && (type === 1 || type === 3 || type === 4 || type === 7)
  const pillow = lead && (type === 2 || type === 7)
  const lap = bent || (recline && lead)
  const a: P = [side * shoulder, seat + (recline ? 0.015 : 0.32), z - (recline ? 0.406 : 0.27)]
  const b: P = pillow
    ? [side * 0.322, 0.08, -0.541]
    : lap
      ? [side * 0.252, recline ? 0.099 : 0.346, recline ? -0.21 : -0.178]
      : [side * 0.278, recline ? 0.064 : 0.258, recline ? -0.387 : -0.47]
  const c: P = pillow
    ? [side * 0.153, 0.082, -0.732]
    : lap
      ? [side * 0.159, recline ? 0.318 : 0.464, recline ? -0.106 : 0.071]
      : [side * 0.286, 0.053, recline ? -0.204 : -0.38]
  f.rod(s.complexion, a, b, 0.059, 5, 0, 0.045)
  if (s.cut !== 'dress') {
    f.ball(s.top, ...a, 0.074, 0.076, 0.073, 5)
    f.rod(s.top, a, a.map((x, i) => (x + b[i]) * 0.5) as P, 0.071, 6, 0, 0.078)
  }
  f.rod(s.complexion, b, c, 0.049, 5, 0, 0.035)
  f.ball(s.complexion, ...c, 0.045, 0.039, 0.065, 4)
}

const local = new T.Matrix4(),
  rotation = new T.Euler()
const down = new T.Vector3(0, -1, 0),
  link = new T.Vector3(),
  stretch = new T.Vector3(),
  turn = new T.Quaternion()
const shoulder = new T.Vector3(),
  elbow = new T.Vector3(),
  wrist = new T.Vector3()
function segment(out: T.Matrix4, base: T.Matrix4, a: T.Vector3, b: T.Vector3, length: number) {
  link.subVectors(b, a)
  stretch.set(1, link.length() / length, 1)
  turn.setFromUnitVectors(down, link.normalize())
  out.multiplyMatrices(base, local.compose(a, turn, stretch))
}
/** A small bone palette per group of beachgoers. Each joint transforms
 * vertices in its own local frame directly into the scene. Bind in the
 * identity pose so these bones need no second Object3D tree in the scene. */
function character(f: Forms, bones: T.Bone[], p: Pose, seed: number, sit: boolean) {
  function joint() {
    f.joint = bones.length
    const bone = new T.Bone()
    bones.push(bone)
    return bone.matrixWorld
  }
  const s = resort(resident('turist', seed), seed)
  const type = seed % 8,
    woman = type % 2 === 0
  const recline = sit && (type === 2 || type === 3 || type === 6 || type === 7)
  const width = woman ? 0.92 : type === 5 ? 1.13 : 1
  const seat = sit ? (woman ? 0.137 : 0.151) : 0.924
  const z = sit ? (recline ? -0.11 : -0.127) : 0
  const base = joint()
  const support = f.joint
  legs(f, s, type, sit, seat, z)
  const arms: { side: number; arm: T.Matrix4; forearm: T.Matrix4 }[] = []
  for (const side of [-1, 1]) {
    if (sit && !((type === 1 && side === -1) || (type === 4 && side === 1))) {
      f.joint = support
      restingArm(f, s, type, side, recline, seat, z, width * 0.197)
    } else {
      const arm = joint()
      f.rod(s.complexion, [0, 0.018, 0], [0, -0.294, 0], 0.061, 6, 0, 0.045)
      if (s.cut !== 'dress') {
        f.ball(s.top, 0, 0.003, 0, 0.078, 0.073, 0.074, 5)
        f.rod(s.top, [0, 0.017, 0], [0, -0.146, 0], 0.073, 6, 0, 0.08)
        f.rod(s.edge, [0, -0.142, 0], [0, -0.16, 0], 0.081, 6)
      }
      const forearm = joint()
      f.rod(s.complexion, [0, 0.018, 0], [0, -0.253, 0], 0.048, 6, 0, 0.032)
      f.ball(s.complexion, 0, -0.287, 0.014, 0.042, 0.076, 0.034, 5)
      arms.push({ side, arm, forearm })
    }
  }
  const torso = joint()
  summerTop(f, s, width)
  const head = joint()
  portrait(f, s, woman, type)
  const frame = new T.Matrix4().makeRotationY(p.yaw + (sit ? 0 : Math.PI))
  const size = (1.661 + ((seed * 13) % 9) * 0.014) / 1.726
  frame.scale(new T.Vector3(size, size, size))
  frame.setPosition(p.x, sit ? 0.047 : 0.012, p.z)

  function update(time: number, phase: number, greeting: boolean) {
    const shift = Math.sin(1.397 * time),
      breath = Math.sin(2.167 * time)
    const accent = phase > 0 && phase < 1 ? Math.sin(phase * Math.PI) ** 2 : 0
    const beat = Math.sin(phase * 6 * Math.PI) * accent
    const lean = recline ? -1.529 : sit ? -0.71 : 0.052
    base.copy(frame)
    local.makeRotationFromEuler(
      rotation.set(
        lean + 0.016 * breath,
        0.043 * shift + 0.107 * accent,
        sit ? 0.016 * breath : 0.032 * shift,
        'YXZ'
      )
    )
    torso.multiplyMatrices(base, local.setPosition(0.018 * shift, seat, z))
    const turn = Math.sin(0.781 * time - 0.039 * seed)
    local.makeRotationFromEuler(
      rotation.set(
        sit ? (recline ? 0.278 : 0.66) : -0.023 + 0.083 * beat,
        0.195 * turn - 0.12 * accent,
        sit ? 0.062 * shift : 0,
        'YXZ'
      )
    )
    head.multiplyMatrices(torso, local.setPosition(0, 0.614, recline ? 0.065 : 0.037))
    for (const { side, arm, forearm } of arms) {
      if (sit) {
        const lift = shadeEyes(time + ((seed * 0.721) % 4.68), seed)
        shoulder.set(side * 0.195 * width, seat + 0.326, z - 0.258)
        elbow.set(side * (0.252 + 0.109 * lift), 0.346 + 0.181 * lift, -0.178 + 0.035 * lift)
        wrist.set(side * (0.211 - 0.056 * lift), 0.464 + 0.264 * lift, 0.071 - 0.335 * lift)
        segment(arm, base, shoulder, elbow, 0.277)
        segment(forearm, base, elbow, wrist, 0.283)
        continue
      }
      const leading = side === -1
      const lift = accent * (leading ? (greeting ? 1.196 : 0.471) : 0.285)
      const swing = side * (0.139 + (leading ? 0.24 : 0.144) * accent + 0.04 * breath)
      local.makeRotationFromEuler(rotation.set(0.05 - lift + 0.075 * shift, 0.004 * breath, swing, 'ZYX'))
      arm.multiplyMatrices(torso, local.setPosition(side * 0.195 * width, 0.431, 0))
      local.makeRotationFromEuler(
        rotation.set(
          -0.37 - lift * (greeting ? 0.884 : 1.524) - 0.125 * beat,
          0,
          -side * (0.263 + 0.172 * shift) - 0.216 * beat,
          'ZYX'
        )
      )
      forearm.multiplyMatrices(arm, local.setPosition(0, -0.277, 0))
    }
  }
  return update
}

const shadow = new T.Group()
contact(shadow, 1, 1)
const pad = shadow.children[0] as T.Mesh

export type HolidayPose = {
  p: Pose
  seed: number
  towel: boolean
  at: number
  phase: number
  greet: boolean
  far: boolean
}

/** One skin and one contact pass per visible strip. Only refresh the index
 * buffer when a guest enters or leaves the view or changes detail level. */
export function postcard(guests: HolidayPose[]) {
  const f = new Forms(),
    bones: T.Bone[] = []
  const cast = guests.map((g) => {
    const first = bones.length
    const animate = character(f, bones, g.p, g.seed, g.towel)
    const patch = new T.Matrix4().makeRotationY(g.p.yaw)
    patch.scale(g.towel ? new T.Vector3(0.935, 1, 1.685) : new T.Vector3(1.14, 1, 0.86))
    patch.setPosition(g.p.x, g.towel ? 0.058 : 0.042, g.p.z)
    return { g, animate, first, patch, start: 0, end: 0, shown: false }
  })
  const geometry = f.geometry(true)
  geometry.deleteAttribute('finish')
  const index = geometry.index!
  const original = index.array.slice()
  const joint = geometry.getAttribute('skinIndex')
  for (let i = 0, k = 0; i < cast.length; i++) {
    const actor = cast[i]
    actor.start = k
    const next = cast[i + 1]?.first ?? bones.length
    while (k < original.length && joint.getX(original[k]) < next) k += 3
    actor.end = k
  }
  index.setUsage(T.DynamicDrawUsage)
  const figures = new T.SkinnedMesh(geometry, paper)
  figures.bind(new T.Skeleton(bones))
  figures.frustumCulled = false
  figures.castShadow = true
  figures.receiveShadow = true
  figures.name = 'Vara • la mal'
  const patches = new T.InstancedMesh(pad.geometry, pad.material, cast.length)
  patches.frustumCulled = false
  patches.name = 'Urme pe nisip'
  const root = new T.Group()
  root.name = 'Pe nisip • vedere'
  root.add(figures, patches)
  function update() {
    let changed = false
    for (const actor of cast) {
      const { g } = actor
      if (actor.shown !== g.far) changed = true
      actor.shown = g.far
      if (g.far) actor.animate(g.at, g.phase, g.greet)
    }
    if (!changed) return
    let at = 0,
      n = 0
    for (const { start, end, shown, patch } of cast)
      if (shown) {
        index.array.set(original.subarray(start, end), at)
        at += end - start
        patches.setMatrixAt(n++, patch)
      }
    index.needsUpdate = true
    geometry.setDrawRange(0, at)
    patches.count = n
    patches.instanceMatrix.needsUpdate = true
    root.visible = at > 0
  }
  return { root, update }
}
