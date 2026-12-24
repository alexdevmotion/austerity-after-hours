import * as T from 'three'
import { Forms } from '../forms.ts'
import { coatPanels, details, hem } from './cut.ts'
import { flatCap } from './cap.ts'
import { winterCuff } from './cuff.ts'
import { looseEnd, scarf } from './scarf.ts'
import { graphite, tweed } from './wool.ts'
import { fitSleeves } from './sleeve.ts'

const smooth = T.MathUtils.smoothstep

/** Cut along the length of the arm. Turn the lower part of the same sleeve
 * into the forearm frame at bind time to leave no open seam at the elbow. */
function sleeve(f: Forms) {
  const start = f.length
  const bands = Array.from({ length: 33 }, (_, j) => {
    const t = (j / 32) * (cut.length - 1)
    const k = Math.min(cut.length - 2, Math.floor(t))
    return cut[k].map((v, n) => T.MathUtils.lerp(v, cut[k + 1][n], t - k)) as (typeof cut)[number]
  })
  f.loft(graphite, 0, bands, 22, 0.947, tweed)
  return [start, f.length] as [number, number]
}
/** Distance down the arm, half width, half depth, offset and shade. */
const cut: [number, number, number, number, number][] = [
  [-0.092, 0.022, 0.035, 0, 0.8],
  [-0.078, 0.043, 0.056, 0, 0.92],
  [-0.048, 0.065, 0.079, -0.003, 1],
  [-0.009, 0.077, 0.094, -0.006, 1],
  [0.04, 0.078, 0.095, -0.009, 1],
  [0.1, 0.073, 0.087, -0.006, 1],
  [0.17, 0.069, 0.079, -0.002, 1],
  [0.24, 0.066, 0.072, 0.002, 1],
  [0.31, 0.064, 0.068, 0.003, 1],
  [0.38, 0.062, 0.064, 0.001, 1],
  [0.437, 0.059, 0.06, 0, 0.95],
  [0.462, 0.051, 0.053, 0, 0.71],
]

/** Folds from a cloth simulation of this exact pattern, as offsets in
 * hundredths of a millimetre with the light that reaches each fold. See
 * scripts/people/coat.mjs. A changed pattern falls back to the plain cut
 * until the simulation has run again. */
let folds: Int16Array | undefined
export async function loadFolds() {
  const url = new URL('../people/surface/palton.bin', import.meta.url).href
  folds = new Int16Array(await (await fetch(url)).arrayBuffer())
}

/** The scarf has a short free end, distinct from the loose panels of the
 * coat. Its pinning point is above the shoulder. Hips carry the weight at
 * the waist, then each half of the open vent follows its corresponding leg. */
export function palton(skeleton: T.Skeleton) {
  const f = new Forms()
  const joint = (name: string) => skeleton.bones.findIndex((b) => b.name === name)
  const hip = joint('Hips'),
    spine = joint('Spine'),
    middle = joint('Spine1'),
    chest = joint('Spine2')
  const neck = joint('Neck'),
    head = joint('Head')
  const arms = ['Left', 'Right'].map((s) => ({
    arm: joint(s + 'Arm'),
    cuff: joint(s + 'ForeArm'),
    thigh: joint(s + 'UpLeg'),
  }))
  f.joint = chest
  const loose = coatPanels(f)
  details(f)
  f.joint = spine
  scarf(f)
  f.joint = neck
  looseEnd(f)
  for (const s of [-1, 1]) {
    const { arm, cuff } = arms[s > 0 ? 0 : 1]
    f.joint = arm
    loose.push(sleeve(f))
    f.joint = cuff
    winterCuff(f, skeleton.bones[cuff].children[0].position.y + 0.023, s)
  }
  f.joint = head
  flatCap(f)
  const shell = f.geometry(true)
  const frames = skeleton.boneInverses.map((m) => m.clone().invert())
  const { position, skinWeight, skinIndex } = shell.attributes
  const weave = new T.BufferAttribute(new Float32Array(2 * position.count), 2)
  shell.setAttribute('uv', weave)
  const settle = new Float32Array(3 * position.count)
  const flutter = new Float32Array(settle.length),
    sway = new Float32Array(settle.length)
  const v = new T.Vector3()
  const bend = fitSleeves(skeleton, frames, shell)
  for (let i = 0; i < position.count; i++) {
    const bone = skinIndex.getX(i)
    v.fromBufferAttribute(position, i)
    // Let the twill turn the corners of the garment. On the cap it runs
    // over the crown, on the sleeves along the forearm, then folds back
    // on itself at the side seams. Project before bending any of the wool.
    if (bone === head) {
      const taper = 1 / (0.37 + 3.89 * v.y)
      weave.setXY(i, v.x * taper, v.z * taper)
    } else if (bone === chest) {
      weave.setXY(i, 0.194 * Math.atan2(v.x, Math.abs(v.z + 0.041)), v.y)
    } else {
      weave.setXY(i, 0.076 * Math.atan2(v.x, Math.abs(v.z)), v.y)
    }
    if (bone === head || bone === arms[0].cuff || bone === arms[1].cuff) {
      v.applyMatrix4(frames[bone])
    } else if (!bend(i, v, bone)) {
      const { x, y, z } = v
      const a = Math.abs(x)
      const { arm, thigh } = arms[x >= 0 ? 0 : 1]
      if (bone === neck || bone === spine) {
        const lift = 0.48 * smooth(y, 0.634, 0.792)
        skinIndex.setXYZW(i, chest, neck, 0, 0)
        skinWeight.setXYZW(i, 1 - lift, lift, 0, 0)
        if (bone === neck) {
          const free = (1 - smooth(y, 0.347, 0.67)) ** 2
          flutter[i * 3 + 1] = 0.046 * free
          flutter[i * 3 + 2] = -0.134 * free
          sway[i * 3] = 0.092 * free
        }
      } else {
        const lower = 1 - smooth(y, hem, 0.307)
        if (y > 0.43) {
          const raise = 0.54 * smooth(y, 0.439, 0.652) * smooth(a, 0.14, 0.258)
          skinIndex.setXYZW(i, chest, arm, 0, 0)
          skinWeight.setXYZW(i, 1 - raise, raise, 0, 0)
        } else {
          const c = smooth(y, 0.251, 0.43)
          const m = smooth(y, 0.184, 0.333) * (1 - c)
          const s = smooth(y, 0.094, 0.242) * (1 - c - m)
          const h = 1 - c - m - s
          // The two edges of the back vent hang from the belt, so it stays
          // closed at rest and only a stride can part it.
          const vent = (1 - smooth(z, -0.19, -0.09)) * (1 - smooth(a, 0.015, 0.16))
          const leg = (1 - smooth(y, -0.123, 0.143)) * (0.71 + 0.25 * smooth(a, 0.022, 0.2) - 0.46 * vent)
          if (leg > 0) {
            skinIndex.setXYZW(i, thigh, hip, spine, 0)
            skinWeight.setXYZW(i, leg, h * (1 - leg), s * (1 - leg), 0)
          } else {
            skinIndex.setXYZW(i, hip, spine, middle, chest)
            skinWeight.setXYZW(i, h, s, m, c)
          }
          const rise = Math.max(0, 0.224 - y) / (0.224 - hem)
          const face = smooth(z, -0.141, 0.053)
          const lap = smooth(y, -0.138, 0.054) * (1 - smooth(y, 0.065, 0.212))
          settle[i * 3] = Math.sign(x) * 0.013 * face * (1 - smooth(y, -0.115, 0.11))
          settle[i * 3 + 1] = 0.112 * lap * face + rise * (0.149 - 0.081 * face)
          settle[i * 3 + 2] = 0.067 * rise + 0.018 * lap * face
          flutter[i * 3 + 1] = 0.017 * lower
          flutter[i * 3 + 2] = -0.041 * lower * (1 - face)
          sway[i * 3] = 0.031 * lower
        }
      }
    }
    position.setXYZ(i, v.x, v.y, v.z)
  }
  shell.userData.loose = loose
  if (folds?.length === position.count * 4) {
    const { color } = shell.attributes
    for (let i = 0; i < position.count; i++) {
      const at = (k: number) => folds![i * 4 + k] / 1e5
      position.setXYZ(i, position.getX(i) + at(0), position.getY(i) + at(1), position.getZ(i) + at(2))
      const light = folds[i * 4 + 3] / 1e4
      color.setXYZ(i, color.getX(i) * light, color.getY(i) * light, color.getZ(i) * light)
    }
  }
  shell.morphAttributes.position = [settle, flutter, sway].map((a) => new T.BufferAttribute(a, 3))
  shell.morphTargetsRelative = true
  shell.computeVertexNormals()
  return shell
}

/** The cap is the final panel. A second draw range allows two instances
 * of Ilie to dress independently, sharing every buffer at the factory. */
export function withoutCap(shell: T.BufferGeometry, skeleton: T.Skeleton) {
  const bare = new T.BufferGeometry()
  const index = shell.index!
  const joint = skeleton.bones.findIndex((b) => b.name === 'Head')
  const end = index.array.findIndex((i) => shell.attributes.skinIndex.getX(i) === joint)
  for (const [name, attribute] of Object.entries(shell.attributes)) bare.setAttribute(name, attribute)
  bare.setIndex(index)
  bare.morphAttributes = shell.morphAttributes
  bare.morphTargetsRelative = true
  bare.setDrawRange(0, end)
  return bare
}
