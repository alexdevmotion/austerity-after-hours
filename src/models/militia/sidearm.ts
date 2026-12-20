import * as T from 'three'
import { Forms, glow } from '../forms.ts'
import type { PatrolFire } from '../../combat/patrol-fire.ts'
import type { Actor } from '../../physics.ts'
import { groundY } from '../../render/carpati/grade.ts'
import { distance } from '../../world.ts'

const { smoothstep } = T.MathUtils
const blue = 0x27323d,
  steel = 0x697583,
  rim = 0xb9c2c3,
  black = 0x15191e

// All officers share one indexed surface. Local −Z points down the sights.
function issue() {
  const f = new Forms()
  f.loft(
    0x753e29,
    0,
    [
      [-69, 17, 26, 13],
      [-58, 18, 25, 12],
      [33, 17, 24, -2],
      [51, 18, 26, -4],
    ],
    10,
    0.63
  )
  f.box(black, 0, -70, 13, 37, 9, 53, 0.25)
  f.box(blue, 0, 42, -60, 37, 30, 197, 0.27)
  f.loft(
    steel,
    0,
    [
      [-183, 15, 17, 72],
      [-178, 19, 20, 72],
      [26, 19, 20, 72],
      [32, 16, 17, 72],
    ],
    12,
    0.47,
    0.42,
    true
  )
  f.rod(rim, [0, 73, -182], [0, 73, -189], 12, 12, 0.39)
  f.rod(black, [0, 73, -189], [0, 73, -190], 8.5, 12)
  f.box(black, 0, 94, -164, 6, 8, 14)
  f.box(0xffbe61, 0, 97, -164, 5, 4, 9, 2)
  f.path(
    blue,
    [
      [0, -3, -20],
      [0, -4, -61],
      [0, 3, -71],
      [0, 34, -71],
    ],
    4.7,
    0.32
  )
  f.rod(black, [0, 31, -42], [0, 11, -34], 4)
  for (const s of [-1, 1]) {
    f.box(black, s * 12, 94, 15, 10, 9, 14)
    f.box(rim, s * 19, 55, -65, 2, 4, 177, 0.44)
    for (let i = 0; i < 6; i++) f.box(blue, s * 19, 72, 17 - i * 6, 2.4, 27, 3)
    f.rod(0xbe9859, [s * 16, -43, 9], [s * 19, -43, 9], 4, 8, 0.47)
  }
  const mesh = f.mesh()
  mesh.geometry.scale(0.001, 0.001, 0.001)
  mesh.name = 'Miliția / service pistol'
  mesh.castShadow = mesh.receiveShadow = true
  mesh.rotation.x = Math.PI / 2 - 0.12
  mesh.position.set(-0.027, 0.087, -0.003)
  return mesh
}
let model: ReturnType<typeof issue> | undefined

export function servicePistol(hand: T.Object3D) {
  const mesh = (model ??= issue()).clone()
  const flash = glow(mesh, 0xffc96a, 0, 0.073, -0.221, 0.62, 0.52, 1)
  flash.name = 'Miliția / muzzle'
  hand.add(mesh)
  return { mesh, flash, inverse: mesh.quaternion.clone().invert() }
}

export function dutyPose(unit: Actor, arms: PatrolFire, time: number) {
  if (unit.stunned || unit.down || unit.fallen || unit.fall || unit.punch || !unit.hp || unit.immersion > 0.4)
    return
  const aim = arms.aim?.officer === unit ? arms.aim : undefined
  const shot = arms.shot?.officer === unit ? arms.shot : undefined
  const end = aim?.mark ?? shot?.end
  const age = shot ? time - shot.time : Infinity
  return {
    raise: aim ? smoothstep(arms.progress, 0, 0.47) : 1 - smoothstep(age, 0.13, 0.39),
    pitch: end
      ? Math.atan2(groundY(unit) + 1.43 + unit.lift - unit.sink - groundY(end) - end.y, distance(unit, end))
      : 0,
    kick: smoothstep(age, 0, 0.053) * (1 - smoothstep(age, 0.053, 0.23)),
    flash: 1 - smoothstep(age, 0.019, 0.096),
  }
}

export type DutyPose = NonNullable<ReturnType<typeof dutyPose>>

/** The crowd mesh has no finger bones. Bend the two gloves around the
 * grip in each wrist's bind frame without changing the open hand used
 * for driving. Keep the index finger a little further forward. */
export function gripShape(mesh: T.SkinnedMesh) {
  const { position, skinIndex } = mesh.geometry.attributes
  const delta = new T.Float32BufferAttribute(new Float32Array(position.count * 3), 3)
  delta.name = 'Service grip'
  const v = new T.Vector3(),
    p = new T.Vector3()
  for (const sign of [-1, 1]) {
    const id = mesh.skeleton.bones.findIndex((b) => b.name === (sign > 0 ? 'RightHand' : 'LeftHand'))
    const frame = mesh.skeleton.boneInverses[id]
    const back = frame.clone().invert()
    for (let i = 0; i < position.count; i++) {
      if (skinIndex.getX(i) !== id) continue
      p.fromBufferAttribute(position, i)
      v.copy(p).applyMatrix4(frame)
      if (v.y <= 0.048) continue
      const joint = 0.086 + 0.026 * smoothstep(v.z, 0.013, 0.034)
      const turn = Math.max(0, (v.y - joint) / 0.038)
      const radius = 0.034 + sign * v.x + 0.012 * smoothstep(v.y, 0.105, 0.19)
      const thumb = smoothstep(-sign * v.x, 0.031, 0.049) * smoothstep(v.z, 0.035, 0.06)
      v.x = sign * (radius * Math.cos(turn) - 0.034)
      v.y = Math.min(v.y, joint) + radius * Math.sin(turn)
      v.z *= 1 - 0.21 * smoothstep(v.y, 0.048, 0.1)
      v.z -= 0.034 * thumb
      v.applyMatrix4(back).sub(p)
      delta.setXYZ(i, v.x, v.y, v.z)
    }
  }
  return delta
}
