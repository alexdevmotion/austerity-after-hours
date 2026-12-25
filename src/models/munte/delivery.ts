import * as T from 'three'
import { Forms, type P } from '../forms.ts'
import type { Gesture } from '../gestures.ts'
import { fabric } from '../wardrobe.ts'

export type Cargo = 'rescue' | 'cheese'

const chalk = 0xfff0cc,
  brass = 0xcca260,
  rubber = 0x333e41
const red = 0xa92e1b
const cord = 0x68472d

/** Enamel letters laid flat against the broad side of the rescue tin. */
function lettering(f: Forms) {
  const marks = {
    S: [[3, 5, 0, 5, 0, 2.6, 3, 2.6, 3, 0, 0, 0]],
    A: [
      [0, 0, 0, 3.8, 1, 5, 2, 5, 3, 3.8, 3, 0],
      [0, 2, 3, 2],
    ],
    L: [[0, 5, 0, 0, 3, 0]],
    V: [[0, 5, 0, 2.3, 1.5, 0, 3, 2.3, 3, 5]],
    M: [[0, 0, 0, 5, 1.5, 2.1, 3, 5, 3, 0]],
    O: [[0, 0, 0, 5, 3, 5, 3, 0, 0, 0]],
    N: [[0, 0, 0, 5, 3, 0, 3, 5]],
    T: [
      [0, 5, 3, 5],
      [1.5, 5, 1.5, 0],
    ],
  }
  f.box(red, 0.123, -0.236, -0.047, 0.005, 0.084, 0.307)
  const word = 'SALVAMONT'
  for (let i = 0; i < word.length; i++) {
    const parts = marks[word[i] as keyof typeof marks]
    for (const strip of parts) {
      for (let j = 2; j < strip.length; j += 2) {
        const x = strip[j - 2],
          y = strip[j - 1]
        const a = strip[j] - x,
          b = strip[j + 1] - y
        const norm = 0.394 / Math.hypot(a, b)
        const corner = (u: number, v: number): P => [
          0.1264,
          -0.258 + 0.0086 * (y + b * u + a * v),
          0.092 - 0.032 * i - 0.00765 * (x + a * u - b * v),
        ]
        f.panel(
          chalk,
          [corner(-norm, -norm), corner(1 + norm, -norm), corner(1 + norm, norm), corner(-norm, norm)],
          0.18
        )
      }
    }
  }
}

/** X faces out from Ilie's left hip. The brass catches, dark lid edge
 * and raised cross repeat the equipment at the Salvamont counter. */
function firstAid(f: Forms) {
  f.loft(
    0xdd5e20,
    0,
    [
      [-0.332, 0.094, 0.224, 0, 0.49],
      [-0.325, 0.109, 0.239, 0, 0.87],
      [-0.312, 0.113, 0.243],
      [-0.137, 0.113, 0.243],
      [-0.124, 0.113, 0.243, 0, 0.78],
    ],
    24,
    0.18,
    0.24
  )
  f.loft(
    0xd95117,
    0,
    [
      [-0.129, 0.116, 0.248, 0, 0.65],
      [-0.126, 0.119, 0.251],
      [-0.079, 0.119, 0.251],
      [-0.068, 0.109, 0.244],
      [-0.066, 0.095, 0.231],
    ],
    24,
    0.18,
    0.21
  )
  f.loft(
    0xd8995d,
    0,
    [
      [-0.141, 0.117, 0.248],
      [-0.129, 0.118, 0.251],
    ],
    24,
    0.18,
    0.26
  )
  for (const s of [-1, 1]) {
    const z = s * 0.249
    // Recessed end plate, visible looking forwards and back along the trail.
    f.box(0xbd481a, 0, -0.234, z, 0.145, 0.143, 0.011, 0.13)
    f.box(chalk, 0, -0.234, z * 1.024, 0.033, 0.104, 0.006, 0.2)
    f.box(chalk, 0, -0.234, z * 1.024, 0.105, 0.032, 0.006, 0.2)
    f.box(0xe6782e, s * 0.115, -0.236, 0, 0.012, 0.137, 0.439, 0.18)
    f.box(0x9b4726, s * 0.118, -0.315, 0, 0.003, 0.008, 0.422)
    f.box(0x854124, 0.118, -0.145, s * 0.134, 0.014, 0.066, 0.037, 0.27)
    f.box(brass, 0.127, -0.144, s * 0.134, 0.013, 0.055, 0.028, 0.54)
    f.box(0x825934, 0.135, -0.143, s * 0.134, 0.003, 0.024, 0.016, 0.41)
    f.rod(brass, [0.135, -0.133, s * 0.134 - 0.016], [0.135, -0.133, s * 0.134 + 0.016], 0.005, 7, 0.54)
    f.box(rubber, 0, -0.059, s * 0.075, 0.041, 0.013, 0.036, 0.13)
    f.rod(0x866f4d, [0, -0.055, s * 0.075], [0, -0.006, s * 0.065], 0.01, 8, 0.49)
    f.box(0x7d6151, -0.114, -0.143, s * 0.164, 0.014, 0.046, 0.039, 0.41)
    f.rod(brass, [-0.12, -0.136, s * 0.164 - 0.022], [-0.12, -0.136, s * 0.164 + 0.022], 0.008, 7, 0.43)
  }
  f.box(chalk, 0.123, -0.236, 0.161, 0.005, 0.099, 0.032)
  f.box(chalk, 0.123, -0.236, 0.161, 0.005, 0.032, 0.093)
  lettering(f)
  f.rod(rubber, [0, 0, -0.074], [0, 0, 0.074], 0.0145, 10, 0.18)
}

function burduf(f: Forms) {
  // Two hand-stitched sheepskins sit in a shallow beech crate.
  const floor = -0.431
  for (const s of [-1, 1]) {
    f.box(0x986237, s * 0.057, floor, 0, 0.112, 0.019, 0.465)
    f.box(0xbb864a, 0, floor + 0.054, s * 0.22, 0.233, 0.103, 0.015)
    for (const n of [0, 1])
      f.box(n ? 0xc48e53 : 0xb17946, s * 0.119, floor + 0.024 + n * 0.053, 0, 0.018, 0.048, 0.464)
    for (const sign of [-1, 1]) {
      f.box(0x94613a, s * 0.105, floor + 0.058, sign * 0.204, 0.019, 0.11, 0.027)
      for (const row of [0, 1])
        f.rod(
          rubber,
          [s * 0.126, floor + 0.026 + row * 0.05, sign * 0.204],
          [s * 0.13, floor + 0.026 + row * 0.05, sign * 0.204],
          0.004,
          6,
          0.45
        )
    }
    const z = s * 0.105
    const top = s < 0 ? -0.148 : -0.167
    f.loft(
      s < 0 ? 0xc6a06b : 0xc9a877,
      0,
      [
        [floor + 0.009, 0.071, 0.068, z, 0.55],
        [floor + 0.051, 0.099, 0.097, z, 0.77],
        [-0.323, 0.104, 0.105, z, 0.9],
        [-0.273, 0.094, 0.096, z],
        [-0.235, 0.081, 0.083, z + 0.005, 0.88],
        [top - 0.033, 0.062, 0.065, z + 0.008, 0.96],
        [top, 0.026, 0.032, z + 0.01, 0.78],
        [top + 0.017, 0.044, 0.048, z + 0.015, 0.95],
        [top + 0.029, 0.04, 0.034, z + 0.017, 1.13],
        [top + 0.032, 0.006, 0.005, z + 0.018, 0.53],
      ],
      13,
      0.87
    )
    f.loft(
      cord,
      0,
      [
        [top - 0.014, 0.045, 0.052, z + 0.01],
        [top + 0.003, 0.033, 0.039, z + 0.01],
      ],
      12
    )
    f.path(
      0x795335,
      [
        [0.036, top - 0.006, z + 0.016],
        [0.069, top - 0.036, z + 0.022],
        [0.093, -0.24, z + 0.02],
        [0.097, -0.277, z + 0.034],
        [0.104, -0.331, z + 0.049],
      ],
      0.0033
    )
    for (let i = 0; i < 6; i++) {
      const y = -0.312 + i * 0.017,
        x = 0.106 - 0.023 * (i / 5) ** 1.39,
        d = z + 0.043 - i * 0.005
      f.rod(chalk, [x, y, d + 0.013], [x + 0.002, y + 0.007, d - 0.009], 0.0025, 4)
    }
  }
  f.box(chalk, 0.13, floor + 0.067, 0, 0.004, 0.064, 0.142)
  for (let j = 0; j < 3; j++)
    f.box(cord, 0.133, floor + 0.053 + j * 0.014, 0.012, 0.002, 0.003, 0.083 + 0.013 * Math.sin(j * 4))
  // Continuous string under the box, with a folded cloth grip at the knot.
  for (const s of [-1, 1]) {
    const end = s * 0.156
    for (const side of [-1, 1]) {
      f.path(
        cord,
        [
          [0, -0.443, end],
          [side * 0.132, -0.44, end],
          [side * 0.136, -0.321, end],
          [side * 0.094, -0.252, end * 0.92],
          [side * 0.034, -0.062, s * 0.046],
          [0, 0, s * 0.035],
        ],
        0.0048
      )
    }
  }
  f.rod(0x954c39, [0, 0, -0.055], [0, 0, 0.055], 0.011, 9, -1)
  for (const s of [-1, 1]) f.rod(chalk, [0, 0, s * 0.036], [0, 0, s * 0.045], 0.012, 8)
}

const goods: Partial<Record<Cargo, T.BufferGeometry>> = {}
export function parcelGeometry(kind: Cargo) {
  if (goods[kind]) return goods[kind]
  const f = new Forms()
  if (kind === 'rescue') firstAid(f)
  else burduf(f)
  return (goods[kind] = f.geometry())
}

/** A heavier grip stays farther outside the knee and swings through a
 * shorter arc than the string bag. Keep a little elbow bend on the climb. */
export function liftParcel(g: Gesture, cargo: Cargo, air: number, knee: number) {
  const hand = g.hands[0]
  const out = T.MathUtils.smoothstep(knee, 0.108, 0.264)
  hand.x += 0.066 + out * (cargo === 'cheese' ? 0.128 : 0.09)
  hand.y += 0.063 + air * 0.117
  hand.z = 0.039 + hand.z * 0.57
  hand.grip = 1
  g.roll -= 0.021
}

export function luggage(actor: T.Object3D, left: T.Object3D, weave: T.Texture) {
  let parcel: T.Mesh | undefined
  return (cargo: Cargo | undefined, time: number, cycle: number, move: number) => {
    if (!cargo) {
      if (parcel) parcel.visible = false
      return
    }
    const geo = parcelGeometry(cargo)
    if (!parcel) {
      parcel = new T.Mesh(geo, fabric(weave))
      parcel.castShadow = parcel.receiveShadow = true
      actor.add(parcel)
    }
    parcel.geometry = geo
    parcel.name = cargo === 'rescue' ? 'Trusă Salvamont' : 'Brânză de burduf'
    parcel.visible = true
    left.localToWorld(parcel.position.set(0.041, 0.098, -0.006))
    actor.worldToLocal(parcel.position)
    const swing = move * Math.sin(cycle * Math.PI * 2 - 0.66)
    parcel.rotation.set(
      0.019 * Math.sin(time * 2.7) + 0.106 * swing,
      0.032 + 0.052 * swing,
      0.09 + 0.013 * Math.sin(time * 2.13)
    )
  }
}
