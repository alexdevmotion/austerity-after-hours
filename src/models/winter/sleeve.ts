import { MathUtils, Vector3, type BufferGeometry, type Matrix4, type Skeleton } from 'three'

const smooth = MathUtils.smoothstep

/** Bend the flat pattern at the elbow once, using the wearer's own arm
 * length. The same three joints carry all seams from shoulder to cuff. */
export function fitSleeves(skeleton: Skeleton, frames: Matrix4[], geometry: BufferGeometry) {
  const { skinIndex, skinWeight } = geometry.attributes
  const joint = (name: string) => skeleton.bones.findIndex((b) => b.name === name)
  const chest = joint('Spine2')
  const left = joint('LeftArm'),
    right = joint('RightArm')
  const lowerLeft = joint('LeftForeArm'),
    lowerRight = joint('RightForeArm')
  const distal = new Vector3()
  return (i: number, v: Vector3, arm: number) => {
    if (arm !== left && arm !== right) return false
    const cuff = arm === left ? lowerLeft : lowerRight
    const y = v.y
    const elbow = y - skeleton.bones[cuff].position.y
    const hinge = smooth(elbow, -0.066, 0.062)
    distal.set(v.x, elbow, v.z).applyMatrix4(frames[cuff])
    v.applyMatrix4(frames[arm]).lerp(distal, hinge)
    const anchor = (1 - smooth(y, -0.024, 0.112)) * (1 - smooth(Math.abs(v.x), 0.16, 0.286))
    skinIndex.setXYZW(i, chest, arm, cuff, 0)
    skinWeight.setXYZW(i, anchor, 1 - hinge - anchor, hinge, 0)
    return true
  }
}
