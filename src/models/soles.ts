import { Box3, Vector3, type BufferGeometry, type Quaternion, type Skeleton } from 'three'

// Each pair of shoes is shared by the cast members who wear it. Find
// the silhouette of the sole once in the bind pose, including its heel,
// toe and both edges. No mesh updates or raycasts during animation.
const markers = new WeakMap<BufferGeometry, Float32Array[]>()
type Pad = { heel: Vector3; ball: Vector3; width: number }
const pads = new WeakMap<BufferGeometry, Pad[]>()
const lateral = [-0.33, 0, 0.33]
const longitudinal = [-1.6, -0.52, -0.126, 0, 0.125, 0.49, 1.64]

export function fitSoles(geometry: BufferGeometry, skeleton: Skeleton) {
  const cached = markers.get(geometry)
  if (cached) return cached
  const { skinIndex, skinWeight, position } = geometry.attributes
  const { bones, boneInverses } = skeleton
  const v = new Vector3()
  const support: Pad[] = []
  const pair = ['Left', 'Right'].map((side) => {
    const shin = bones.findIndex((b) => b.name === side + 'Leg')
    const ankle = bones.findIndex((b) => b.name === side + 'Foot')
    const toe = bones.findIndex((b) => b.name === side + 'ToeBase')
    const candidates: number[] = []
    let low = Infinity
    for (let i = 0; i < position.count; i++) {
      const joint = skinIndex.getX(i)
      if (joint === toe || joint === ankle) {
        low = Math.min(low, position.getY(i))
        candidates.push(i)
      }
    }
    // Inside the welt, the heel follows the ankle but the ball follows
    // the toe joint. Each landmark is local to the bone that carries it.
    const box = new Box3()
    for (const i of candidates)
      if (position.getY(i) < low + 0.036) box.expandByPoint(v.fromBufferAttribute(position, i))
    const x = (box.min.x + box.max.x) * 0.5
    const width = (box.max.x - box.min.x) * 0.5
    support.push({
      heel: new Vector3(x, low, box.min.z + width).applyMatrix4(boneInverses[ankle]),
      ball: new Vector3(x, low, box.max.z - width).applyMatrix4(boneInverses[toe]),
      width,
    })
    const chosen = new Set<number>()
    for (const x of lateral)
      for (const z of longitudinal) {
        let minimum = Infinity,
          at = -1
        for (const i of candidates) {
          const depth = position.getY(i) + position.getX(i) * x + position.getZ(i) * z
          if (depth < minimum) {
            minimum = depth
            at = i
          }
        }
        if (at >= 0) chosen.add(at)
      }
    // Factor each skinned vertex about its ankle. Only three joint
    // rotations are needed to measure its current height above the road.
    const data = new Float32Array(chosen.size * 9)
    const leg = new Vector3(),
      foot = new Vector3(),
      tip = new Vector3()
    let at = 0
    for (const i of chosen) {
      leg.set(0, 0, 0)
      foot.set(0, 0, 0)
      tip.set(0, 0, 0)
      for (let k = 0; k < 4; k++) {
        const w = skinWeight.getComponent(i, k)
        if (!w) continue
        const joint = skinIndex.getComponent(i, k)
        v.fromBufferAttribute(position, i).applyMatrix4(boneInverses[joint])
        if (joint === toe) {
          tip.addScaledVector(v, w)
          foot.addScaledVector(bones[toe].position, w)
        } else if (joint === shin) leg.addScaledVector(v.sub(bones[ankle].position), w)
        else foot.addScaledVector(v, w)
      }
      leg.toArray(data, at)
      foot.toArray(data, at + 3)
      tip.toArray(data, at + 6)
      at += 9
    }
    return data
  })
  markers.set(geometry, pair)
  pads.set(geometry, support)
  return pair
}

export function solePads(geometry: BufferGeometry, skeleton: Skeleton) {
  if (!pads.has(geometry)) fitSoles(geometry, skeleton)
  return pads.get(geometry)!
}

function project(v: Vector3, { x, y, z, w }: Quaternion) {
  return v.set(2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x))
}

const shinY = new Vector3(),
  footY = new Vector3(),
  toeY = new Vector3()
export function soleDepth(data: Float32Array, shin: Quaternion, foot: Quaternion, toe: Quaternion) {
  project(shinY, shin)
  project(footY, foot)
  project(toeY, toe)
  let low = Infinity
  for (let i = 0; i < data.length; i += 9) {
    const y =
      data[i] * shinY.x +
      data[i + 1] * shinY.y +
      data[i + 2] * shinY.z +
      data[i + 3] * footY.x +
      data[i + 4] * footY.y +
      data[i + 5] * footY.z +
      data[i + 6] * toeY.x +
      data[i + 7] * toeY.y +
      data[i + 8] * toeY.z
    if (y < low) low = y
  }
  return low
}
