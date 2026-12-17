import * as T from 'three'

/** In a knockdown the boots plant, then the back of the vest and the
 * gloves take over. Pick those support points from this kit just once.
 * The authored standing rig has no knowledge of the thicker ring boots. */
export function canvas(actor: T.Object3D, kit: T.SkinnedMesh, ponytail: boolean) {
  const ankles: number[] = [],
    back: number[] = []
  const { skeleton, geometry } = kit
  const { position, skinIndex } = geometry.attributes
  const point = new T.Vector3(),
    world = new T.Matrix4(),
    local = new T.Matrix4()
  for (let i = 0; i < position.count; i++) {
    const bone = skinIndex.getX(i)
    const name = skeleton.bones[bone].name
    if (name !== 'Spine2' && !name.endsWith('Foot')) continue
    point.fromBufferAttribute(position, i).applyMatrix4(skeleton.boneInverses[bone])
    if (name === 'Spine2') {
      if (point.z < -0.069 && Math.abs(point.x) < 0.068) back.push(i)
    } else if (point.z < -0.102 || point.y > 0.175) ankles.push(i)
  }
  const head = skeleton.getBoneByName('Head')!
  const hands = [skeleton.getBoneByName('LeftHand')!, skeleton.getBoneByName('RightHand')!]
  const root = actor.parent!
  return (down: number) => {
    root.updateWorldMatrix(true, false)
    actor.updateMatrixWorld(true)
    world.copy(root.matrixWorld).invert()
    local.copy(world).multiply(kit.matrixWorld)
    let low = Infinity
    for (const i of down < 0.385 ? ankles : back) {
      low = Math.min(low, kit.getVertexPosition(i, point).applyMatrix4(local).y)
    }
    if (down > 0.39) {
      for (const [i, hand] of hands.entries()) {
        local.copy(world).multiply(hand.matrixWorld)
        for (const y of [0.083, 0.151]) {
          low = Math.min(
            low,
            point.set(i ? -0.01 : 0.01, y, -0.101).applyMatrix4(local).y,
            point.set(i ? -0.01 : 0.01, y, 0.101).applyMatrix4(local).y
          )
        }
      }
      local.copy(world).multiply(head.matrixWorld)
      low = Math.min(low, point.set(0, 0.067, -0.098).applyMatrix4(local).y)
      if (ponytail) {
        low = Math.min(
          low,
          point.set(-0.031, 0.068, -0.113).applyMatrix4(local).y,
          point.set(-0.031, -0.018, -0.141).applyMatrix4(local).y
        )
      }
    }
    actor.position.y += Math.max(0, 0.001 - low)
  }
}
