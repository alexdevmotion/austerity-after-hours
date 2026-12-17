import { direction } from './controller/input.ts'
import type { Action } from './action.ts'
import type { Actor } from './physics.ts'
import { angle, clamp, forward } from './world.ts'

/** Drive the Planck body, including lunges and evasions. A wall, car or
 * another person can interrupt a step without a correction on the next tick. */
export function moveOnFoot(
  hero: Actor,
  keys: ReadonlySet<string>,
  a: Action,
  viewYaw: number,
  carrying: boolean,
  dt: number,
  energized = false,
  strolling = false,
  firstPerson = false
) {
  if (hero.stunned || hero.down || hero.fall) {
    hero.walk(hero.yaw, 0, dt)
    return
  }
  const { x: across, z: ahead } = direction(keys)
  const moving = !!(across || ahead)
  const yaw = viewYaw - Math.atan2(across, ahead)
  const sprint = keys.has('ShiftLeft') || keys.has('ShiftRight')
  const fighting = !!(a.punch || a.guard > 0.1 || a.dodge || (a.fighting && a.focusYaw !== null && !sprint))
  const contact = a.heavy ? 0.52 : 0.43
  const face = firstPerson
    ? viewYaw
    : fighting
      ? (a.focusYaw ?? (a.punch >= contact ? hero.yaw : viewYaw))
      : a.aiming
        ? viewYaw
        : moving
          ? yaw
          : hero.yaw
  const speed = hero.speed
  const pace = fighting
    ? 2.65 - a.guard * 0.78
    : a.aiming
      ? 2.36
      : strolling && !sprint
        ? 1.53
        : carrying
          ? 3.3
          : sprint
            ? energized
              ? 8.67
              : 7.4
            : 4.1
  const v = forward(yaw, pace * Math.min(1, Math.hypot(across, ahead)))
  const retreat = moving && Math.cos(face - yaw) < -0.5
  // Close the last short gap before contact. Backing off always wins.
  if (
    a.punch &&
    a.punch < contact &&
    a.focusYaw !== null &&
    !retreat &&
    (!firstPerson || Math.abs(angle(a.focusYaw - viewYaw)) < 0.76)
  ) {
    const gap = Math.max(0, a.focusDistance - (a.wrench ? 1.28 : 1.01))
    const step = forward(a.focusYaw, Math.min(gap * 17, a.heavy ? 7.3 : 8.2))
    v.x = step.x + v.x * 0.42
    v.z = step.z + v.z * 0.42
  }

  // A tap gives one short footstep. Accelerate through a jog into a sprint,
  // brake harder for a change of direction and carry momentum over a jump.
  const braking = !moving || v.x * hero.velocity.x + v.z * hero.velocity.y < 0
  let accel = braking ? 32 + speed * 3.4 : sprint && !carrying ? 40 : 17 + Math.min(13, speed * 6)
  if (fighting || a.aiming) accel = a.punch ? 100 : 40
  if (a.airborne) accel = moving ? 12 : 3.6
  else if (a.dodge) {
    const dash = forward(a.dodgeYaw, 9.8 * Math.sin(Math.PI * a.dodge) ** 0.62)
    v.x = dash.x
    v.z = dash.z
    accel = 132
  }
  const grip = 1 - hero.immersion * 0.48
  hero.seek(v.x * grip, v.z * grip, accel, dt)
  const limit = (fighting || a.aiming ? 24 : a.airborne ? 9 : 15) * dt
  const correction = angle(face - hero.yaw) * (1 - Math.exp(-dt * (fighting || a.aiming ? 24 : 16)))
  hero.yaw = angle(hero.yaw + clamp(correction, -limit, limit))
}
