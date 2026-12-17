import * as T from 'three'
import { shoePitch } from './canvas.ts'
import type { Limb, Solver } from './play.ts'

const lateral = new T.Vector3(1, 0, 0)

/** Lift the hand resting on the knee to shield the eyes under the peak. */
export function shadeEyes(time: number, seed: number) {
  const type = seed % 8
  if (type !== 1 && type !== 4) return 0
  return T.MathUtils.smoothstep(Math.sin(time * (0.411 + (seed % 3) * 0.037) + seed * 1.711), 0.39, 0.943)
}

/** Centre the pelvis on the cloth and fit the hands behind the body or at
 * the raised knee. Local head and feet run along −Z to +Z respectively. */
export function sunbather(actor: T.Object3D, hips: T.Object3D, limbs: Limb[], solver: Solver) {
  const { foot, point, pole, solve } = solver
  const head = actor.getObjectByName('Head')!,
    neck = actor.getObjectByName('Neck')!
  const chest = actor.getObjectByName('Spine2')!,
    spine = actor.getObjectByName('Spine')!
  const turn = new T.Quaternion(),
    euler = new T.Euler()
  const hip = new T.Vector3(),
    brim = new T.Vector3(),
    edge = new T.Vector3()
  const across = new T.Vector3(),
    fingers = new T.Vector3(),
    thumb = new T.Vector3(),
    basis = new T.Matrix4()

  return function rest(t: number, seed: number) {
    const type = seed % 8,
      dress = type === 0 || type === 6
    const recline = type === 2 || type === 3 || type === 6 || type === 7
    const side = type % 2 === 0 ? 1 : -1
    const { position, scale } = actor,
      base = hips.position
    const rise = Math.sin(t * 2.186 + seed * 0.718)
    const look = Math.sin(t * 0.762 - 0.119 * seed)
    const lifted = shadeEyes(t, seed)
    const shift = recline ? -0.11 : -0.127
    const woman = type % 2 === 0
    const seat = woman ? 0.134 : type === 3 ? 0.162 : type === 1 ? 0.146 : 0.157
    const lean = recline ? 1.471 : 0.908
    actor.rotation.y = 0
    position.set(-base.x * scale.x, (seat - base.y) * scale.y, shift - base.z * scale.z)
    hips.quaternion.premultiply(turn.setFromAxisAngle(lateral, -lean))
    spine.rotateX((recline ? -0.103 : 0.153) + 0.011 * rise)
    chest.rotateX(recline ? (woman ? 0.067 : type === 3 ? -0.236 : -0.112) : 0.057)
    chest.rotateY(0.043 * look)
    neck.rotateX(recline ? (woman ? 0.184 : 0.095) : 0.216)
    head.rotateX((recline ? 0.114 : 0.39) + 0.038 * rise - lifted * 0.057)
    head.rotateY(
      (side * (recline ? 0.27 : 0.157) + (0.109 + 0.089 * Number(!recline)) * look) * (1 - 0.52 * lifted)
    )
    head.rotateZ(0.047 * rise)
    for (let i = 0; i < 2; i++) {
      const sign = i === 0 ? 1 : -1
      const { arm, leg } = limbs[i]
      const bent = !dress && sign === side && (type === 1 || type === 3 || type === 4 || type === 7)
      const flex = bent ? 0.41 : recline ? 0.991 : 0.869
      const length = leg[1].position.y + leg[2].position.y
      const heel = 0.104 * Math.cos(flex) + (woman ? 0.061 : 0.069) * Math.sin(flex)
      hip.copy(leg[0].position).applyQuaternion(hips.quaternion)
      const x = sign * (dress ? 0.098 : bent ? 0.18 : 0.148)
      const depth = bent
        ? length * 0.678
        : hip.z + Math.sqrt((length - 0.005) ** 2 - (x - hip.x) ** 2 - (heel - seat - hip.y) ** 2)
      point.set(base.x + x, base.y - seat + heel, base.z + depth)
      pole.set(sign * (dress ? 0.065 : bent ? 0.269 : 0.112), 1, 0.191)
      foot.setFromEuler(euler.set(shoePitch - flex, sign * (dress ? 0.054 : 0.123), Math.PI, 'YXZ'))
      solve(leg, 1, true)
      const pillow = (type === 2 || type === 7) && sign === side
      const lap = bent || (recline && sign === side)
      const y = pillow ? 0.079 : lap ? (bent ? 0.481 : 0.314) : woman ? 0.052 : 0.054
      const reach = pillow ? -0.616 : lap ? (bent ? depth * 0.39 : 0.05) : recline ? -0.127 : -0.302
      const width = pillow ? 0.157 : lap ? (bent ? 0.211 : 0.099) : recline ? 0.281 : 0.287
      point.set(base.x + sign * width, base.y - seat + y + 0.006 * rise * Number(lap), base.z + reach)
      const shade = bent ? lifted : 0
      if (shade) {
        // The peak follows the head, so track both its edge and its
        // tangent. A fixed hand direction cuts through a turned cap.
        brim.set(sign * 0.145, 0.085, woman ? 0.218 : 0.229)
        edge.set(-sign, 0.017, -0.024)
        for (let b = head; b !== actor; b = b.parent!) {
          brim.applyQuaternion(b.quaternion).add(b.position)
          edge.applyQuaternion(b.quaternion)
        }
        point.lerp(brim, shade)
      }
      fingers
        .set(
          sign * (lap ? -0.872 : 0.753),
          pillow ? -0.181 : lap ? (bent ? -0.397 : -0.066) : 0.082,
          pillow ? 0.09 : lap ? 0.348 : recline ? 0.83 : -0.745
        )
        .normalize()
      if (shade) fingers.lerp(edge, shade).normalize()
      across.set(0, pillow ? sign : -sign, 0)
      across.addScaledVector(fingers, -across.dot(fingers)).normalize()
      foot.setFromRotationMatrix(basis.makeBasis(across, fingers, thumb.crossVectors(across, fingers)))
      pole.set(sign * (recline ? 0.82 : 0.61), pillow ? -0.087 : lap ? -0.294 : 0.215, recline ? -0.197 : -0.691)
      if (shade) pole.lerp(brim.set(sign * 0.888, -0.66, 0.111), shade)
      solve(arm, 1, true)
    }
  }
}
