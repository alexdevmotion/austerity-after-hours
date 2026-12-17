import * as T from 'three'

type Bend = [number, number, number]
/** Orient each phalanx around the flat-sided handle. This uses the
 * original articulated fingers and preserves the glove's skin weights. */
export function closedHand(hand: T.Object3D, signal = false) {
  const left = hand.name === 'LeftHand'
  const joints: { bone: T.Object3D; pose: T.Quaternion }[] = []
  const x = new T.Vector3(),
    y = new T.Vector3(),
    z = new T.Vector3()
  const basis = new T.Matrix4()
  function bend(digit: string, directions: Bend[]) {
    const parent = new T.Quaternion()
    directions.forEach((v, i) => {
      const bone = hand.getObjectByName(hand.name + digit + (i + 1))!
      y.fromArray(v).normalize()
      if (digit === 'Thumb') z.set(0.26, 0.78, 0.63)
      else z.set(-0.094, 0.14, 1)
      if (left) {
        y.x = -y.x
        z.x = -z.x
      }
      x.crossVectors(y, z).normalize()
      z.crossVectors(x, y)
      const q = new T.Quaternion().setFromRotationMatrix(basis.makeBasis(x, y, z))
      joints.push({ bone, pose: parent.invert().multiply(q).clone() })
      parent.copy(q)
    })
  }
  bend(
    'Index',
    left
      ? [
          [-14, 22, 6],
          [-16, 18, 4],
          [-22, 6, -14],
        ]
      : signal
        ? [
            [-17, 20, 3],
            [-24, -1, 0],
            [-13, -19, -1],
          ]
        : [
            [-27, 10, 3],
            [-15, -21, 0],
            [4, -27, -1],
          ]
  )
  bend(
    'Middle',
    signal
      ? [
          [-34, 11, 2],
          [-24, -16, -1],
          [2, -30, -1],
        ]
      : [
          [-36, 6, 2],
          [-13, -26, -1],
          [14, -25, 0],
        ]
  )
  bend(
    'Ring',
    signal
      ? [
          [-31, 10, -3],
          [-24, -11, -1],
          [0, -25, 0],
        ]
      : [
          [-32, 6, -3],
          [-15, -23, 0],
          [10, -28, 1],
        ]
  )
  bend(
    'Pinky',
    signal
      ? [
          [-22, 8, -2],
          [-15, -4, 0],
          [-13, -18, 0],
        ]
      : [
          [-22, 8, -2],
          [-13, -11, 0],
          [-1, -21, 1],
        ]
  )
  bend(
    'Thumb',
    left
      ? [
          [-21, 21, 10],
          [-21, 31, 5],
          [-11, 24, -3],
        ]
      : [
          [-22, 17, 17],
          [-31, 22, -9],
          [-8, 21, -19],
        ]
  )
  return (weight = 1) => {
    for (const { bone, pose } of joints) bone.quaternion.slerp(pose, weight)
  }
}
