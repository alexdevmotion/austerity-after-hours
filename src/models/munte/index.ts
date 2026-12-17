import * as T from 'three'
import { Forms } from '../forms.ts'
import { fitSleeves } from '../winter/sleeve.ts'
import { anorak, knit, sleeve } from './nylon.ts'
import { calf } from './boots.ts'
import { rucksack, harness } from './rucksack.ts'

const smooth = T.MathUtils.smoothstep
const frameTag = 0xffff
const unpacked = new WeakMap<T.BufferGeometry, T.BufferGeometry>()
export function withoutRucksack(kit: T.BufferGeometry) {
  return unpacked.get(kit)!
}

/** The coat and the upper half of the boots use the original skeleton.
 * The bind frame is centred just below Ilie's hips. The sleeve pattern
 * starts in shoulder space, then switches to the wrist at the elbow. */
export function mountainKit(skeleton: T.Skeleton) {
  const f = new Forms()
  const joint = (name: string) => skeleton.bones.findIndex((b) => b.name === name)
  const hip = joint('Hips'),
    spine = joint('Spine'),
    middle = joint('Spine1'),
    chest = joint('Spine2')
  const limbs = ['Left', 'Right'].map((side, i) => ({
    arm: joint(side + 'Arm'),
    cuff: joint(side + 'ForeArm'),
    calf: joint(side + 'Leg'),
    foot: joint(side + 'Foot'),
    s: i === 0 ? 1 : -1,
  }))
  f.joint = chest
  anorak(f)
  for (const side of limbs) {
    f.joint = side.arm
    sleeve(f, side.s)
    f.joint = side.cuff
    knit(f, skeleton.bones[side.cuff].children[0].position.y)
    f.joint = side.calf
    calf(f, side.s)
  }
  f.joint = frameTag
  rucksack(f)
  f.joint = chest
  harness(f)
  const geo = f.geometry(true)
  const { position, skinWeight, skinIndex } = geo.attributes
  const frames = skeleton.boneInverses.map((m) => m.clone().invert())
  const bend = fitSleeves(skeleton, frames, geo)
  const lap = new Float32Array(position.count * 3),
    bounce = new Float32Array(lap.length),
    sway = new Float32Array(lap.length)
  const index = geo.index!
  const start = index.array.findIndex((i) => skinIndex.getX(i) === frameTag)
  const firstPackVertex = index.getX(start)
  const v = new T.Vector3()
  for (let i = 0; i < position.count; i++) {
    const bone = skinIndex.getX(i)
    v.fromBufferAttribute(position, i)
    const { x, y, z } = v
    const { arm, calf, foot } = limbs[x >= 0 ? 0 : 1]
    // At the rear, the webbing moves with its rivet. At the front it
    // follows the shoulder, buckle and waist panels beneath it.
    const anchor = bone === frameTag ? 1 : i >= firstPackVertex ? smooth(-z, 0.046, 0.202) : 0
    if (anchor) {
      bounce[i * 3 + 1] = anchor * (0.004 + 0.028 * (-z - 0.2))
      bounce[i * 3 + 2] = anchor * 0.028 * (y - 0.619)
      sway[i * 3] = anchor * 0.021 * (y - 0.65)
      sway[i * 3 + 1] = -anchor * 0.021 * x
    }
    if (bone === frameTag) {
      // A fixed blend keeps the aluminium frame rigid, unlike the straps.
      // Let the bottom edge move slightly off the back with each stride.
      skinIndex.setXYZW(i, chest, middle, 0, 0)
      skinWeight.setXYZW(i, 0.86, 0.14, 0, 0)
    } else if (bone === limbs[0].cuff || bone === limbs[1].cuff) v.applyMatrix4(frames[bone])
    else if (bone === calf) {
      const hinge = 0.04 + 0.86 * smooth(-y, 0.688, 0.857)
      skinIndex.setXYZW(i, calf, foot, 0, 0)
      skinWeight.setXYZW(i, 1 - hinge, hinge, 0, 0)
    } else if (!bend(i, v, bone)) {
      const a = Math.abs(x)
      const ripple = 0.0023 * Math.sin(52 * y + 11 * x) + 0.0017 * Math.cos(y * 73 - x * 37)
      v.z += Math.sign(z + 0.036) * ripple * (1 - anchor)
      if (y > 0.427) {
        const lift = 0.48 * smooth(a, 0.128, 0.241) * smooth(y, 0.428, 0.645)
        skinIndex.setXYZW(i, chest, arm, middle, 0)
        skinWeight.setXYZW(i, 1 - lift - 0.14 * anchor, lift, 0.14 * anchor, 0)
      } else {
        const upper = smooth(y, 0.256, 0.417)
        const lower = (1 - upper) * smooth(y, 0.194, 0.332)
        const waist = (1 - upper - lower) * smooth(y, 0.101, 0.239)
        skinIndex.setXYZW(i, hip, spine, middle, chest)
        const loose = 1 - anchor
        skinWeight.setXYZW(
          i,
          loose * Math.max(0, 1 - upper - lower - waist),
          loose * waist,
          loose * lower + 0.14 * anchor,
          loose * upper + 0.86 * anchor
        )
        const rise = loose * (1 - smooth(y, 0.082, 0.362)),
          front = smooth(z, -0.13, 0.052)
        const knee = smooth(a, 0, 0.137) * (1 - smooth(a, 0.146, 0.239))
        lap[i * 3 + 1] = rise * (0.032 + (0.092 + 0.028 * knee) * front)
        lap[i * 3 + 2] = rise * (0.027 + 0.015 * knee) * front
      }
    }
    position.setXYZ(i, v.x, v.y, v.z)
  }
  geo.morphAttributes.position = [lap, bounce, sway].map((a) => new T.BufferAttribute(a, 3))
  geo.morphTargetsRelative = true
  geo.computeVertexNormals()
  // A passenger stows the pack. Share all vertex and morph data with
  // the walking layer and draw just the garments, even on a second Ilie.
  const seated = new T.BufferGeometry()
  for (const [name, attribute] of Object.entries(geo.attributes)) seated.setAttribute(name, attribute)
  seated.setIndex(index)
  seated.morphAttributes = geo.morphAttributes
  seated.morphTargetsRelative = true
  seated.setDrawRange(0, start)
  unpacked.set(geo, seated)
  return geo
}
