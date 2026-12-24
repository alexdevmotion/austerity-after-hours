import * as T from 'three'
import { violence } from '../audio/crash.ts'
import type { Simulation } from '../simulation.ts'
import { clamp } from '../world.ts'

const farthest = 0.17
/** A crash stops the car while the camera is still travelling. It lurches
 * towards the obstacle and swings back on a soft spring. */
export class Jolt {
  private offset = new T.Vector3()
  private speed = new T.Vector3()
  private pull = new T.Vector3()

  update(g: Simulation, dt: number) {
    for (const ev of g.events) {
      if (ev.type !== 'crash' || !ev.own || !g.state.driving) continue
      const force = violence(ev.energy)
      if (force < 0.08) continue
      const x = ev.x - g.car.x,
        z = ev.z - g.car.z,
        reach = Math.hypot(x, z) || 1
      const kick = 0.5 + 3.6 * force
      this.speed.set((x / reach) * kick, 0.8 * force, (z / reach) * kick)
    }
    // Two steps keep the spring stable at the slowest frame the game accepts.
    for (let i = 0; i < 4; i++) {
      const h = Math.min(dt, 0.1) / 4
      this.speed.addScaledVector(this.offset, -210 * h).multiplyScalar(Math.exp(-13 * h))
      this.offset.addScaledVector(this.speed, h)
    }
    this.offset.clampLength(0, farthest)
  }
  rest() {
    this.offset.set(0, 0, 0)
    this.speed.set(0, 0, 0)
  }
  apply(camera: T.PerspectiveCamera) {
    if (this.offset.lengthSq() < 1e-7) return
    // Leaning forward also drops the view, leaning sideways rolls it.
    this.pull.copy(this.offset).applyQuaternion(camera.quaternion.clone().invert())
    camera.position.add(this.offset)
    camera.rotateX(clamp(this.pull.z * 0.42, -0.07, 0.07))
    camera.rotateZ(clamp(this.pull.x * -0.3, -0.05, 0.05))
    camera.updateMatrixWorld()
  }
}
