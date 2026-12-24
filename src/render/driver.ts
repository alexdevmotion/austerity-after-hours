import * as T from 'three'
import { angle, clamp } from '../world.ts'
import { bodyOf } from '../fleet.ts'
import type { Simulation } from '../simulation.ts'
import type { makeCar } from '../models/vehicles.ts'
import { seated } from '../models/vehicles/bodies/seat.ts'
import { cabinEye } from '../models/vehicles/cockpit.ts'
import { truckEye } from '../models/vehicles/truck-cockpit.ts'
import { driverHands } from '../models/driver.ts'
import { Rearview } from './rearview.ts'
import { steadyHead } from './comfort.ts'

type Automobile = ReturnType<typeof makeCar>
/** The eyes ride with the sprung cab, not with a separate dashboard overlay. */
export class Driver {
  private gaze = new T.Euler(0, 0, 0, 'YXZ')
  private tilt = new T.Quaternion()
  private level = new T.Quaternion()
  private pair?: ReturnType<typeof driverHands>
  rear?: Rearview
  hide() {
    if (this.pair) this.pair.root.visible = false
    this.rear?.hide()
  }
  aim(cam: T.PerspectiveCamera, g: Simulation, model: Automobile) {
    const type = bodyOf(g.state.style),
      own = seated(g.state.style),
      v = type === 9 || type === 10 ? truckEye(own) : cabinEye(own)
    const { body, helm } = model
    const yaw = clamp(angle(g.viewYaw - g.car.yaw), -1.49, 1.49)
    const pitch = clamp(g.pitch - 0.155 + v.pitch, -0.39, 0.79)
    const speed = Math.min(1, Math.abs(g.speed) / 31)
    const impact = g.shake * Math.cos(37 * g.time)
    const heave = g.shake * Math.sin(29 * g.time)
    const vibrate = (0.00046 + 0.0018 * g.motor.load) * (type > 8 ? 1.7 : 1)
    const lift = vibrate * Math.sin(g.time * 52) + heave * 0.071
    const lean = -g.steer * speed * 0.022
    body.updateWorldMatrix(true, false)
    cam.position
      .set(v.x + lean - 0.029 * Math.sin(yaw), v.y + lift, v.z + 0.032 * (1 - Math.cos(yaw)))
      .applyMatrix4(body.matrixWorld)
    this.gaze.set(-pitch + impact * 0.071, yaw + heave * 0.056, lean * 0.71 + impact * 0.033)
    // A neck takes out part of the dive and the lean, or all of it on request.
    cam.quaternion
      .setFromRotationMatrix(body.matrixWorld)
      .slerp(body.parent!.getWorldQuaternion(this.level), steadyHead)
      .multiply(this.tilt.setFromEuler(this.gaze))
    cam.near = 0.029
    cam.fov = v.fov + 4 * speed
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    this.rear ??= new Rearview()
    this.rear.attach(model, type, own)
    if (helm) {
      this.pair ??= driverHands()
      this.pair.update(helm, g.life.wardrobe)
    }
  }
}
