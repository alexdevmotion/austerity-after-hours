import * as T from 'three'
import { eyeAnchor } from './portrait.ts'

/** Seven citizens' bodies carry twenty-eight faces. A seed picks one of four
 * likenesses per body: the shape of the nose, jaw, cheeks and brow, then the
 * hair, the complexion, the stubble and the years. The warp works in the
 * head's rest frame before the lids and lips are located, so every
 * expression keeps working on every face. */
export type Visage = {
  shape: Shape
  hair: number
  /** Share of the baked hair colour the dye replaces. */
  dyed: number
  /** Lighter or darker, ruddier or paler, unshaven, and lined. */
  tone: number
  flush: number
  stubble: number
  years: number
  /** Goes to the barber for more than a haircut. */
  shaven: boolean
}
type Shape = {
  nose: number
  bridge: number
  jaw: number
  chin: number
  cheeks: number
  brow: number
  long: number
  mouth: number
}
const none: Shape = { nose: 0, bridge: 0, jaw: 0, chin: 0, cheeks: 0, brow: 0, long: 0, mouth: 0 }

const shapes: Shape[] = [
  none,
  { nose: 0.9, bridge: 0.8, jaw: -0.5, chin: 0.5, cheeks: -0.7, brow: 0.5, long: 0.8, mouth: -0.4 },
  { nose: 0.5, bridge: -0.5, jaw: 0.9, chin: -0.2, cheeks: 0.95, brow: -0.3, long: -0.7, mouth: 0.6 },
  { nose: -0.6, bridge: 0.35, jaw: 0.35, chin: 0.9, cheeks: -0.25, brow: 0.9, long: 0.25, mouth: 0.25 },
]
const hair = [0x2b1d16, 0x4a3222, 0x6f5137, 0x8d8579, 0x1d1613, 0x5d3a24, 0x9a7a52, 0x565049]

export function visageOf(key: string, seed: number): Visage {
  const turn = Math.floor(seed / 7)
  const k = (turn + key.length) % 4
  const n = Math.imul(seed + 3, 2654435761) >>> 0
  const share = (shift: number) => ((n >>> shift) & 255) / 255
  const old = k === 3 || key === 'anton'
  const colour = old ? [3, 7, 3, 1][turn % 4] : [0, 1, 4, 5, 2, 0, 6][(seed * 3 + turn) % 7]
  return {
    shape: shapes[k],
    hair: hair[colour],
    dyed: turn === 0 && !old ? 0 : 0.86,
    tone: 0.93 + 0.13 * share(3),
    flush: 0.2 + 0.8 * share(11),
    stubble: share(17) > 0.45 ? 0.25 + 0.5 * share(20) : 0.06,
    years: old ? 0.75 : 0.12 + 0.4 * share(9),
    shaven: k !== 0 && share(22) > 0.4,
  }
}

const women = ['ana', 'ema', 'vera', 'mara']
const soft = (n: number, s: number) => Math.exp(-((n / s) ** 2))

/** Move a point of the head, in metres around the head joint. The eyes stay
 * where the gaze and the lids expect them. `up` is how much higher they sit
 * than on the head these numbers were measured on. */
function sculpt(v: T.Vector3, f: Shape, up: number) {
  if (f === none) return
  const x = Math.abs(v.x),
    side = Math.sign(v.x),
    y = v.y - up * T.MathUtils.smoothstep(v.y, -0.006, 0.035),
    front = T.MathUtils.smoothstep(v.z, 0.012, 0.06)
  if (!front || y < -0.11 || y > 0.11) return
  const away = 1 - soft(x - 0.031, 0.013) * soft(y - 0.031, 0.009)
  const nose = soft(x, 0.013) * soft(y + 0.004, 0.017)
  const ridge = soft(x, 0.008) * soft(y - 0.017, 0.014)
  const wings = soft(x - 0.013, 0.008) * soft(y + 0.008, 0.009)
  const jaw = soft(x - 0.055, 0.024) * soft(y + 0.047, 0.026)
  const chin = soft(x, 0.024) * soft(y + 0.066, 0.019)
  const cheek = soft(x - 0.046, 0.021) * soft(y + 0.01, 0.027)
  const brow = soft(y - 0.05, 0.012) * soft(x - 0.022, 0.024)
  const lower = T.MathUtils.smoothstep(-y, -0.004, 0.075)
  const lips = soft(x - 0.021, 0.01) * soft(y + 0.03, 0.01)
  v.z += front * away * (f.nose * 0.0055 * nose + f.bridge * 0.0042 * ridge + f.chin * 0.0055 * chin)
  v.z += front * away * (f.cheeks * 0.0042 * cheek + f.brow * 0.0026 * brow)
  v.y += front * away * (-f.nose * 0.003 * nose - f.long * 0.0062 * lower)
  v.x += side * front * (f.nose * 0.0016 * wings + f.jaw * 0.0062 * jaw + f.cheeks * 0.0044 * cheek)
  v.x += side * front * f.mouth * 0.0026 * lips
}

const axis = new T.Vector3(0, 0, 1)
/** Curl from the little finger to the index and let the spread fingers fall
 * together. The palm faces X and the thumb points to +Z. */
function dangle(v: T.Vector3, n: T.Vector3, sign: number) {
  const { smoothstep: smooth } = T.MathUtils
  const thumb = smooth(v.z, 0.021, 0.044) * (1 - smooth(v.y, 0.086, 0.127))
  const bend = smooth(v.y, 0.087, 0.159)
  if (v.y > 0.08) {
    const radius = 0.075 + 0.085 * smooth(v.z, -0.043, 0.033)
    const a = (v.y - 0.08) / radius
    const arc = radius - v.x * sign
    v.x = sign * (radius - Math.cos(a) * arc)
    v.y = 0.08 + Math.sin(a) * arc
    n.applyAxisAngle(axis, -sign * a)
  }
  v.x -= sign * 0.012 * thumb * smooth(v.x * sign, 0.022, 0.054)
  v.z = v.z * (1 - 0.36 * bend) - 0.012 * thumb
}

const faces = new WeakMap<T.BufferGeometry, Map<string, T.BufferGeometry>>()
/** The same body with another face, perhaps without its moustache and, unless its outfit poses the hands
 * itself, with fingers that hang the way idle fingers do. Everything but the
 * positions and normals is shared, and each pair is made once. */
export function withFace(mesh: T.SkinnedMesh, { shape, shaven }: Visage, idle: boolean) {
  const source = mesh.geometry
  let made = faces.get(source)
  if (!made) faces.set(source, (made = new Map()))
  const key = [shapes.indexOf(shape), shaven, idle].join()
  const old = made.get(key)
  if (old) return old
  const { bones, boneInverses } = mesh.skeleton
  const skull = boneInverses[bones.findIndex((b) => b.name === 'Head')],
    back = skull.clone().invert()
  const g = new T.BufferGeometry()
  for (const [name, attribute] of Object.entries(source.attributes)) g.setAttribute(name, attribute)
  g.setIndex(source.index)
  g.boundingBox = source.boundingBox
  g.boundingSphere = source.boundingSphere
  const up = T.MathUtils.clamp(eyeAnchor(mesh).y - 0.0315, -0.004, 0.014)
  const from = source.attributes.position
  const position = new T.BufferAttribute(new Float32Array(from.count * 3), 3)
  const part = source.attributes.uv1,
    joints = source.attributes.skinIndex,
    v = new T.Vector3(),
    n = new T.Vector3()
  const normal = new T.BufferAttribute(new Float32Array(from.count * 3), 3)
  const palms = ['LeftHand', 'RightHand'].map((name) => bones.findIndex((b) => b.name === name))
  const wrists = palms.map((i) => ({ to: boneInverses[i], from: boneInverses[i].clone().invert() }))
  for (let i = 0; i < from.count; i++) {
    v.fromBufferAttribute(from, i)
    n.fromBufferAttribute(source.attributes.normal, i)
    const hand = idle ? palms.indexOf(joints.getX(i)) : -1
    if (hand >= 0) {
      const { to, from: back } = wrists[hand]
      v.applyMatrix4(to)
      n.transformDirection(to)
      dangle(v, n, hand ? -1 : 1)
      v.applyMatrix4(back)
      n.transformDirection(back)
    }
    normal.setXYZ(i, n.x, n.y, n.z)
    // Skin, brows and moustache move together. Eyes keep their sockets.
    const class1 = part.getX(i)
    if (class1 > 0.075 && class1 < 0.36) {
      v.applyMatrix4(skull)
      const bristle = class1 < 0.149 && v.z > 0.06 && v.y < 0.012 && v.y > -0.07
      // Fold a shaved moustache away behind the teeth.
      if (bristle && shaven) v.set(0, -0.02, 0.03)
      else if (Math.abs(v.x) < 0.1 && v.y > -0.11) sculpt(v, shape, up)
      v.applyMatrix4(back)
    }
    position.setXYZ(i, v.x, v.y, v.z)
  }
  g.setAttribute('position', position)
  g.setAttribute('normal', normal)
  made.set(key, g)
  return g
}
export const beardless = (key: string) => women.includes(key)
