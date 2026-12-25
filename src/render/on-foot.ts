import { groundY } from './carpati/grade.ts'
import type * as T from 'three'
import { boardRise } from './footing.ts'
import { headBob } from './comfort.ts'
import { angle, clamp } from '../world.ts'
import type { Simulation } from '../simulation.ts'
import { footPhase, type Footwork } from '../models/footwork.ts'

export function atEyeLevel(g: Simulation) {
  return (
    g.firstPerson &&
    !g.state.driving &&
    !g.transfer &&
    !g.hero.fall &&
    g.hero.down < 0.05 &&
    !g.plan.cinema.watching &&
    !g.plan.reveal &&
    !g.life.busy &&
    !g.life.metro
  )
}

/** A free look anchored inside the same collision capsule as Ilie.
 * Small movements are taken from the animated gait, so they stop with
 * the boots even if a player keeps running against a closed door. */
export class PedestrianCamera {
  private bank = 0
  private pace = 0
  private yaw = 0
  private last = -1
  private world?: Simulation
  private readonly overhangs: readonly T.Box3[]
  constructor(overhangs: readonly T.Box3[] = []) {
    this.overhangs = overhangs
  }
  reset() {
    this.last = -1
    this.world = undefined
  }
  update(cam: T.PerspectiveCamera, g: Simulation, gait: Pick<Footwork, 'move' | 'run' | 'cycle'>) {
    const h = g.hero,
      a = g.action
    const age = g.time - this.last
    const cut = this.world !== g || age < 0 || age > 0.23
    const dt = cut ? 0 : age
    const cos = Math.cos(g.viewYaw),
      sin = Math.sin(g.viewYaw)
    const target = clamp((h.speed - 4.1) / 3.3, 0, 1)
    const turn = dt > 0 ? clamp(angle(g.viewYaw - this.yaw) / dt, -3.3, 3.3) : 0
    const sidestep = h.velocity.x * cos - h.velocity.y * sin
    const strafe = clamp(sidestep / 7.4, -1, 1)
    const bank = strafe * 0.014 - turn * 0.0026
    this.bank = cut ? 0 : this.bank + (bank - this.bank) * (1 - Math.exp(-dt * 9.5))
    this.pace = cut ? target : this.pace + (target - this.pace) * (1 - Math.exp(-dt * 5.1))
    this.yaw = g.viewYaw
    this.last = g.time
    this.world = g
    const stride = footPhase(gait) * 2 * Math.PI
    const planted = a.airborne || a.dodge ? 0 : gait.move * (1 - 0.91 * a.aim) * headBob
    const sway = Math.sin(stride) * (0.011 + gait.run * 0.007) * planted
    const drop = Math.sin(a.dodge * Math.PI)
    const y =
      1.644 +
      boardRise(h) +
      h.lift -
      h.sink -
      0.21 * drop -
      0.13 * a.kick -
      0.048 * a.guard -
      Math.cos(2 * stride) * planted * (0.009 + 0.009 * gait.run) +
      Math.sin(g.time * 1.94) * 0.0021 * (1 - a.aim) * headBob
    const across = sway + 0.025 * strafe
    const x = h.x + 0.052 * -sin + cos * across,
      z = h.z + 0.052 * -cos - sin * across
    // Keep the eye on this side of a shop awning during a jump.
    let height = y
    if (!h.floor && h.lift > 0.12)
      for (const { min, max } of this.overhangs) {
        if (
          min.y < 1.78 ||
          min.y > height + 0.078 ||
          x < min.x - 0.072 ||
          x > max.x + 0.072 ||
          z < min.z - 0.072 ||
          z > max.z + 0.072
        )
          continue
        height = min.y - 0.078
      }
    cam.position.set(x, (h.floor ? 5.1 : groundY(h)) + height, z)
    const kick = a.recoil * 0.015 + g.shake * Math.cos(g.time * 37) * 0.092
    cam.rotation.set(
      -g.pitch + kick,
      g.viewYaw + g.shake * Math.sin(g.time * 51) * 0.066,
      this.bank * (1 - a.aim) + 0.021 * drop * Math.sin(a.dodgeYaw - g.viewYaw),
      'YXZ'
    )
    cam.near = 0.035
    cam.fov = (cam.aspect < 1 ? 79 : 70) + 4 * this.pace - (cam.aspect < 1 ? 18 : 15) * a.aim
    cam.focus = 0
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    a.camera = { x, y: height, z }
  }
}
