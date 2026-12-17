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

// Moving parallel to a shop can leave the pivot just under its valance.
// Aim slightly across the roof, blending in over the last metre at each end.
function clearAwning(view: View, { min, max }: T.Box3) {
  if (!view.follow || !view.vehicle || min.y > view.y + 0.5 || max.y < view.y) return view
  const across = max.x - min.x < max.z - min.z ? 'x' : 'z'
  const along = across === 'x' ? 'z' : 'x'
  const blend = Math.min(1, view[along] - min[along] + 1, max[along] - view[along] + 1)
  if (blend <= 0) return view
  const offset = view[across] - (max[across] + min[across]) * 0.5
  const shift = (max[across] - min[across]) * 0.5 + 0.25 - Math.abs(offset)
  if (shift <= 0 || shift > view.vehicle.w * 0.45) return view
  return { ...view, [across]: view[across] + Math.sign(offset) * shift * blend }
}

export class CameraArm {
  private rise = 0
  private clearance = 1
  private readonly covers: T.Box3[]
  private readonly nearby: T.Box3[] = []

  constructor(overhangs: readonly T.Box3[] = []) {
    this.covers = [canopy, ...overhangs.map((b) => b.clone().expandByScalar(padding))]
  }

  reset() {
    this.rise = 0
    this.clearance = 1
  }

  resolve(space: Physics, view: View, dt: number) {
    const { back, floor, shoulder, vehicle } = view
    const skip = (a: Actor) => a.person || a === vehicle
    // Reuse the same local fittings for all candidate pitches. The collision
    // world intentionally ends at the glass, behind signs and shop awnings.
    const nearby = this.nearby
    nearby.length = 0
    if (!floor) {
      const reach = back + Math.abs(shoulder)
      for (const box of this.covers) {
        if (box.max.x < view.x - reach || box.min.x > view.x + reach) continue
        if (box.max.z < view.z - reach || box.min.z > view.z + reach) continue
        view = clearAwning(view, box)
        nearby.push(box)
      }
    }
    const sweep = (angle: number, offset = shoulder) => {
      const target = local(view, offset, back * Math.cos(angle))
      const y = clamp(view.y + Math.sin(angle) * back, 0.44, floor ? 4.44 : 42)
      const hit = space.trace(view, { ...target, y }, floor, skip, padding)
      let limit = hit.t
      if (nearby.length) {
        ray.origin.set(view.x, view.y, view.z)
        ray.direction.set(target.x - view.x, y - view.y, target.z - view.z)
        const length = ray.direction.length()
        ray.direction.normalize()
        for (const box of nearby) {
          if (length && !box.containsPoint(ray.origin) && ray.intersectBox(box, edge))
            limit = Math.min(limit, edge.distanceTo(ray.origin) / length)
        }
      }
      return { ...target, y, hit, limit }
    }

    let pitch = view.pitch
    let end = sweep(pitch)
    // Near a wall, reducing both the boom and its shoulder offset would
    // put the lens directly behind the backpack. Preserve the lateral
    // clearance if the new ray is also clear of the wall's corner.
    if (!vehicle && shoulder && end.limit < 0.89) {
      const widened = sweep(pitch, shoulder * Math.min(3.12, 1 / Math.max(0.15, end.limit)))
      if (widened.limit >= end.limit * 0.94) end = widened
    }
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
        const { hit, limit } = end
        if (hit.actor?.motor && limit === hit.t) {
          const above = Math.atan2(hit.actor.top + padding + 0.14 - view.y, distance(hit, view))
          this.rise = Math.max(this.rise, Math.min(0.69, above) - view.pitch)
        } else if (limit < 0.7 && vehicle.speed < 12) {
          // Boxed against a wall, gain vertical space along it. Limit how
          // fast the view tilts so passing a single post won't flip it up.
          const angle = Math.acos(clamp((distance(end, view) * limit) / (back * 0.7), 0, 1))
          // A shop balcony can project over half of the vehicle. Only take
          // the steeper angle when the trim cuts the sweep ahead of the wall.
          const lift = Math.min(limit < hit.t ? 1.41 : 1.25, angle) - view.pitch
          this.rise = Math.max(this.rise, Math.min(lift, previous + dt * 2.45))
        }
        const raised = view.pitch + this.rise
        if (raised <= pitch) break
        pitch = raised
        end = sweep(pitch)
      }
    } else this.rise = 0

    const limit = end.limit < 1 ? Math.max(0.01, end.limit - 0.009) : 1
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
