import * as T from 'three'
import { footContact, type Footwork } from './footwork.ts'
import { soleDepth } from './soles.ts'

type Leg = { leg: T.Object3D[]; toe: T.Object3D }
type Solver = {
  point: T.Vector3
  pole: T.Vector3
  foot: T.Quaternion
  solve(joints: T.Object3D[], weight: number, orient: boolean): void
  capture(): void
}

const { clamp, smoothstep: smooth, lerp } = T.MathUtils
const up = new T.Vector3(0, 1, 0),
  offset = new T.Vector3(),
  delta = new T.Vector3()
const rotation = new T.Quaternion(),
  frame = new T.Quaternion(),
  world = new T.Quaternion()
const ankle = new T.Euler()

/** Project a foot from the current clip, then give the two-link solver
 * an ankle position, boot orientation and bend direction in actor space.
 * Body offsets use metres in the parent frame, where forward is −Z. */
export function footing(actor: T.Object3D, limbs: Leg[], solver: Solver) {
  const { point, pole, foot, capture, solve } = solver
  function anklePose(index: number) {
    const limb = limbs[index].leg
    point.copy(limb[2].position)
    foot.copy(limb[2].quaternion)
    for (let joint = limb[2].parent!; joint !== actor; joint = joint.parent!) {
      point.applyQuaternion(joint.quaternion).add(joint.position)
      foot.premultiply(joint.quaternion)
    }
    return point.y + offset.copy(limbs[index].toe.position).applyQuaternion(foot).y
  }
  const firstStep = limbs.map(() => ({ position: new T.Vector3(), rotation: new T.Quaternion() }))
  const lastStand = new T.Vector3()
  const pivotPoint = new T.Vector3()
  let turning = false
  let standYaw: number | undefined
  let stoppingSince = -Infinity,
    stopAge = Infinity,
    supportFoot = 0
  function rememberFeet() {
    let lowest = Infinity
    for (let i = 0; i < 2; i++) {
      const height = anklePose(i)
      if (height < lowest) {
        lowest = height
        supportFoot = i
      }
      firstStep[i].position.copy(point)
      firstStep[i].rotation.copy(foot)
    }
  }
  /** Take one short recovery step after braking. Capture the old pose
   * before the move/idle blend can pull both shoes back at once. */
  function brake(time: number, stopped: boolean) {
    if (!stopped || time < stoppingSince) stoppingSince = -Infinity
    else if (stoppingSince === -Infinity) {
      rememberFeet()
      for (const { position } of firstStep) position.y += actor.position.y / actor.scale.y
      stoppingSince = time
    }
    stopAge = time - stoppingSince
  }
  /** The idle clip shifts weight to the left, taking the other sole off
   * the pavement. Flex the supporting knee and settle the pelvis until
   * both shoes are planted. The toe anchors track different boot sizes. */
  function plantIdle(gait: Footwork, grounded: number, seed: number) {
    const weight = grounded * (1 - smooth(gait.move, 0.015, 0.33)) * (1 - smooth(gait.landing, 0.01, 0.3))
    if (weight < 0.001) return
    const right = anklePose(1)
    const left = anklePose(0)
    const lower = clamp(right - left - 0.001, 0, 0.026)
    capture()
    actor.position.y -= lower * actor.scale.y * weight
    const still = gait.move < 0.001 && weight > 0.999
    if (still) {
      const root = actor.parent!
      standYaw = root.rotation.y
      lastStand.copy(root.position)
    }
    // Let the pelvis travel from one leg to the other without taking
    // the shoes with it. Neighbours don't all lead with the same foot.
    const width = 0.132 + 0.011 * (seed % 4)
    const lead = (seed % 2 ? 1 : -1) * (0.024 + 0.013 * (seed % 3))
    for (let i = 0; i < 2; i++) {
      const sign = i === 0 ? 1 : -1
      if (i) anklePose(i)
      else point.y += lower + 0.002
      point.x = sign * width - 0.012
      point.z += sign * lead
      foot.premultiply(rotation.setFromAxisAngle(up, sign * (0.09 + 0.034 * (seed % 3))))
      pole.set(sign * 0.19, 0.31, 1)
      if (still) {
        firstStep[i].position.copy(point)
        firstStep[i].rotation.copy(foot)
      }
      solve(limbs[i].leg, weight, true)
    }
  }
  // Sample the pad below the ball. The heel is free to rise as the
  // weight rolls onto the toe.
  function pad(toe: T.Object3D, sign: number) {
    offset.copy(toe.position).applyQuaternion(foot)
    frame.multiplyQuaternions(foot, toe.quaternion)
    offset.add(delta.set(sign * 0.024, 0.061, -0.049).applyQuaternion(frame))
  }

  /** The ball of each boot is the pivot. While it bears the actor's
   * weight its travel in the clip cancels the travel of the root. */
  function steps(gait: Footwork, soles: Float32Array[], weight: number, settle: number) {
    if (gait.pivot < 0.04) turning = false
    if (gait.move < 0.001 && settle < 0.001) return
    const { cycle, move, run, stride, starting, pivot } = gait
    const strength = smooth(move, 0.18, 0.99)
    for (let i = 0; i < 2; i++) {
      const { leg, toe } = limbs[i],
        sign = i === 0 ? 1 : -1
      anklePose(i)
      world.copy(foot).multiply(rotation.copy(leg[2].quaternion).invert())
      // The sampled knee direction preserves the actor's original turn-out.
      pole.copy(leg[2].position).applyQuaternion(world).negate()
      const phase = (cycle + (i === 0 ? 0.5 : 0)) % 1
      const start = footContact(run),
        end = 0.621 - 0.153 * run
      const contact =
        smooth(phase, Math.max(0, start - 0.108), start + 0.019) * (1 - smooth(phase, end - 0.019, end + 0.109))
      let plant = strength * contact
      let clearance = (1 - contact) * 0.046 * smooth(move, 0, 0.26)
      if (plant > 0.0001) {
        pad(toe, sign)
        const centre = lerp(i === 0 ? 0.364 : 0.336, 0.311, run)
        const travel = ((centre - phase) * stride) / actor.scale.z
        const across = sign * lerp(0.105, i === 0 ? 0.114 : 0.082, run)
        point.x += clamp(across - point.x - offset.x, -0.093, 0.093) * plant
        point.z += clamp(travel - point.z - offset.z, -0.173, 0.173) * plant
      }
      if (starting < 0.174 && standYaw !== undefined) {
        // The root starts moving on the first input tick. Leave the
        // pushing boot where it stood, then roll off it into the clip.
        const push = i === gait.firstFoot
        const anchor = firstStep[i]
        const root = actor.parent!,
          yaw = root.rotation.y
        const turn = yaw - standYaw
        const blend = 1 - (push ? smooth(starting, 0.074, 0.16) : smooth(starting, 0, 0.093))
        const { x, z } = anchor.position
        delta.subVectors(root.position, lastStand)
        const ax =
          x * Math.cos(turn) -
          z * Math.sin(turn) +
          (delta.x * Math.cos(yaw) - delta.z * Math.sin(yaw)) / actor.scale.x
        const az =
          z * Math.cos(turn) +
          x * Math.sin(turn) +
          (delta.z * Math.cos(yaw) + delta.x * Math.sin(yaw)) / actor.scale.z
        point.x = lerp(point.x, sign * clamp(sign * ax, 0.057, 0.287), blend)
        point.y = lerp(point.y, anchor.position.y, blend)
        point.z = lerp(point.z, clamp(az, -0.43, 0.34), blend)
        foot.slerp(anchor.rotation, blend)
        pole.lerp(delta.set(sign * 0.114, 0.27, 1), blend)
        if (push) {
          clearance = clearance * (1 - blend) + 0.051 * Math.sin(Math.PI * blend)
          plant = Math.max(plant, blend)
        } else
          clearance = Math.max(
            clearance * smooth(starting, 0, 0.043),
            0.069 * Math.sin(Math.PI * clamp(starting / 0.136, 0, 1))
          )
      }
      if (pivot > 0.002) {
        // On a reversal keep one boot close to the body's centre and let
        // the other sweep round. A long running stride here skates sideways.
        const brace = smooth(pivot, 0, 0.84)
        const push = i === gait.pivotFoot
        pole.lerp(delta.set(sign * 0.16, 0.31, 1), brace)
        foot.slerp(rotation.setFromEuler(ankle.set(-1.147, sign * 0.138, Math.PI, 'YXZ')), brace)
        if (push) {
          const root = actor.parent!,
            yaw = root.rotation.y
          const c = Math.cos(yaw),
            s = Math.sin(yaw)
          if (!turning) {
            pivotPoint.set(-0.047 * sign * c - 0.143 * s, 0, 0.047 * sign * s - 0.143 * c).add(root.position)
            turning = pivot > 0.21
          }
          delta.subVectors(root.position, pivotPoint)
          const x = (delta.x * c - delta.z * s) / actor.scale.x
          const z = (delta.x * s + delta.z * c) / actor.scale.z
          pad(toe, sign)
          point.x = lerp(point.x, sign * clamp(sign * x, 0.026, 0.228) - offset.x, brace)
          point.z = lerp(point.z, clamp(z, -0.39, 0.31) - offset.z, brace)
          point.y = lerp(point.y, 0.092 - actor.position.y / actor.scale.y, brace)
          clearance *= 1 - brace
          plant = Math.max(plant, brace)
        } else {
          point.x = lerp(point.x, sign * 0.211, brace)
          point.z = lerp(point.z, -0.131, brace)
          clearance = Math.max(clearance, 0.073 * brace)
        }
      }
      if (stopAge < 0.241) {
        const push = supportFoot === i
        const { position, rotation } = firstStep[i]
        const release = push ? smooth(stopAge, 0.085, 0.241) : smooth(stopAge, 0, 0.107)
        const span = Math.hypot(position.x - point.x, position.z - point.z)
        point.x = lerp(position.x, point.x, release)
        point.z = lerp(position.z, point.z, release)
        point.y = lerp(position.y - actor.position.y / actor.scale.y, point.y, release)
        pole.lerp(delta.set(sign * 0.16, 0.31, 1), 1 - release)
        foot.slerp(rotation, 1 - release)
        clearance = Math.min(0.073, 0.34 * span) * Math.sin(Math.PI * release)
        plant = Math.max(plant, 1 - release)
      }
      const ball = frame.multiplyQuaternions(foot, toe.quaternion)
      const height = point.y + soleDepth(soles[i], world, foot, ball) + actor.position.y / actor.scale.y
      const floor = height + 0.002
      const adjust = Math.max(clearance - floor, -floor * (1 - smooth(height, 0.017, 0.056)) * plant)
      if (Math.abs(adjust) + plant < 0.0005 && starting >= 0.174 && pivot < 0.002) continue
      point.y += adjust
      solve(leg, weight, true)
      if (pivot > 0.19 && i === gait.pivotFoot) {
        // The shin turns around the ball of the foot. The medial edge
        // of a weighted boot can settle several millimetres as it turns.
        anklePose(i)
        world.copy(foot).multiply(rotation.copy(leg[2].quaternion).invert())
        frame.multiplyQuaternions(foot, toe.quaternion)
        const y = point.y + soleDepth(soles[i], world, foot, frame) + actor.position.y / actor.scale.y
        if (y < -0.003) {
          point.y -= y + 0.002
          solve(leg, weight, true)
        }
      }
    }
  }
  function travel(gait: Footwork, speed: number, weight: number, soles: Float32Array[]) {
    const sprint = smooth(speed, 5.79, 7.4) * weight
    const settle = gait.landing * weight
    // The retargeted right stride leaves a 21 mm gap at mid-stance.
    // Carry the weight through the ball of the foot before toe-off.
    const support = smooth(gait.cycle, 0.116, 0.248) * (1 - smooth(gait.cycle, 0.448, 0.55))
    actor.position.y -= 0.021 * support * gait.run * gait.move * weight
    const absorb = 0.034 * smooth(stopAge, 0, 0.043) * (1 - smooth(stopAge, 0.043, 0.191))
    const drop = 0.108 * settle + 0.018 * sprint + (0.09 * gait.pivot + absorb) * weight
    actor.position.y -= drop
    steps(gait, soles, weight, settle)
  }
  return { anklePose, brake, plantIdle, travel }
}
