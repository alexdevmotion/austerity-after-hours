import * as T from 'three'
import { afi, clamp, distance, local, type Pose } from '../world.ts'
import type { Actor, Physics } from '../physics.ts'

// The canopy hangs above the public entrance. Only the camera boom needs
// to stop here, since the path through the lobby is open below it.
const soffit = afi(14.07, 20.82)
const canopy = new T.Box3(
  new T.Vector3(soffit.x - 0.16, 3.46, soffit.z - 0.16),
  new T.Vector3(soffit.x + 2.55, 5.4, soffit.z + 10.52)
)
const ray = new T.Ray(),
  edge = new T.Vector3()

type View = Pose & {
  y: number
  floor: number
  back: number
  shoulder: number
  pitch: number
  vehicle: Actor | null
  follow: boolean
}

const padding = 0.17

export class CameraArm {
  private rise = 0
  private clearance = 1

  reset() {
    this.rise = 0
    this.clearance = 1
  }

  resolve(space: Physics, view: View, dt: number) {
    const { back, floor, shoulder, vehicle } = view
    const skip = (a: Actor) => a.person || a === vehicle
    const sweep = (angle: number) => {
      const target = local(view, shoulder, back * Math.cos(angle))
      const y = clamp(view.y + Math.sin(angle) * back, 0.44, floor ? 4.44 : 42)
      const hit = space.trace(view, { ...target, y }, floor, skip, padding)
      return { ...target, y, hit }
    }

    let pitch = view.pitch
    let end = sweep(pitch)
    // Keep a following van from pushing the lens into the roof rack. Measure
    // the angle to its near edge, then sweep the raised path for other traffic,
    // a wall or a hanging sign. Mouse orbit and photo mode own their pitch.
    if (view.follow && vehicle && pitch >= 0) {
      const previous = this.rise
      this.rise *= Math.exp(-dt * 3.6)
      if (this.rise < 0.001) this.rise = 0
      // Start moving before the lens is obstructed. The centre of the car
      // sits below the camera pivot, so its sightline closes first.
      const centre = vehicle.height * 0.56
      const sight = space.trace(
        { x: view.x, y: centre, z: view.z },
        end,
        floor,
        (a) => !a.motor || a === vehicle,
        0.34
      )
      if (sight.actor) {
        const slope = Math.atan2(sight.actor.top + 0.25 - centre, distance(sight, view))
        const offset = Math.asin(clamp(((view.y - centre) / back) * Math.cos(slope), 0, 1))
        const target = Math.min(0.82, slope - offset) - view.pitch
        this.rise = Math.max(this.rise, Math.min(target, previous + dt * 2.45))
      }
      for (let pass = 0; pass < 2; pass++) {
        const { hit } = end
        if (hit.actor?.motor) {
          const above = Math.atan2(hit.actor.top + padding + 0.14 - view.y, distance(hit, view))
          this.rise = Math.max(this.rise, Math.min(0.69, above) - view.pitch)
        } else if (hit.actor && hit.t < 0.7 && vehicle.speed < 12) {
          // Boxed against a wall, gain vertical space along it. Limit how
          // fast the view tilts so passing a single post won't flip it up.
          const angle = Math.acos(clamp(distance(hit, view) / (back * 0.7), 0, 1))
          const lift = Math.min(1.25, angle) - view.pitch
          this.rise = Math.max(this.rise, Math.min(lift, previous + dt * 2.45))
        }
        const raised = view.pitch + this.rise
        if (raised <= pitch) break
        pitch = raised
        end = sweep(pitch)
      }
    } else this.rise = 0

    let limit = end.hit.actor ? Math.max(0.01, end.hit.t - 0.009) : 1
    if (
      !floor &&
      Math.max(view.y, end.y) >= canopy.min.y &&
      Math.abs(view.x - soffit.x) < back + 3 &&
      Math.abs(view.z - soffit.z) < back + 11
    ) {
      ray.origin.set(view.x, view.y, view.z)
      ray.direction.set(end.x - view.x, end.y - view.y, end.z - view.z)
      const length = ray.direction.length()
      ray.direction.normalize()
      if (length > 0 && ray.intersectBox(canopy, edge))
        limit = Math.min(limit, Math.max(0.01, edge.distanceTo(ray.origin) / length - 0.009))
    }
    const t = (this.clearance = Math.min(limit, 1 - (1 - this.clearance) * Math.exp(-dt * 8.6)))
    return {
      x: view.x + (end.x - view.x) * t,
      y: view.y + (end.y - view.y) * t,
      z: view.z + (end.z - view.z) * t,
      pitch,
      clearance: t,
    }
  }
}
