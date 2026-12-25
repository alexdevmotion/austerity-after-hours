import * as T from 'three'
import { boom } from '../../../litoral/epava/boom.ts'
import { toShip, toWorld } from '../../../litoral/epava/frame.ts'
import { body } from '../../../litoral/epava/walker.ts'
import type { Simulation } from '../../../simulation.ts'
import { clamp, forward } from '../../../world.ts'
import { headBob } from '../../comfort.ts'

const { cos, sin, exp, hypot, min, max, PI } = Math
const smooth = (t: number) => t * t * (3 - 2 * t)

/** The lens aboard the wreck. It hangs behind a shoulder, never leaves the
 * compartment its owner stands in, and slides into his eyes where there is
 * no room behind him. */
export class ShipLens {
  private reach = 2.6
  private aside = 0.3
  private high = 1.5
  private last = -1
  private since = 1
  private stride = 0
  private readonly from = new T.Vector3()
  private readonly aim = new T.Quaternion()
  private fov = 60
  leave() {
    this.last = -1
  }
  /** True while the picture is Ilie's own view. */
  update(g: Simulation, cam: T.PerspectiveCamera, hero: T.Object3D, photo: boolean, lift = 0) {
    const ship = g.life.aquatics.ship,
      w = ship.walker
    const fresh = this.last < 0 || g.time < this.last || g.time - this.last > 0.4
    const dt = fresh ? 0 : g.time - this.last
    this.last = g.time
    if (fresh) {
      this.since = 0
      this.from.copy(cam.position)
      this.aim.copy(cam.quaternion)
      this.fov = cam.fov
      this.high = w.height
    }
    this.since += dt
    this.stride += dt * w.speed
    this.high += (w.height - this.high) * (1 - exp(-dt * 10))
    const own = photo ? false : ship.portrait > 0 ? false : g.firstPerson
    const inside = own ? this.eyes(g, cam) : this.shoulder(g, cam, dt, photo, lift)
    hero.visible = !inside
    // The water's own lens hands over instead of cutting.
    const t = this.since / 0.6
    if (t < 1 && this.from.distanceTo(cam.position) < 9) {
      const k = smooth(max(0, t))
      cam.position.lerpVectors(this.from, cam.position, k)
      cam.quaternion.slerpQuaternions(this.aim, cam.quaternion, k)
      cam.fov = this.fov + (cam.fov - this.fov) * k
    }
    cam.focus = 0
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    return inside
  }
  private eyes(g: Simulation, cam: T.PerspectiveCamera) {
    const w = g.life.aquatics.ship.walker
    const { x, z } = g.hero
    const look = forward(g.viewYaw, 1)
    const walking = w.grounded ? min(1, w.speed / 2.4) * headBob : 0
    const beat = (this.stride / 1.5) * PI * 2
    const sway = sin(beat) * 0.012 * walking
    const [, y] = toWorld(w.x, w.foot, w.z)
    const lean = w.ladder ? -0.04 : 0.05
    cam.position.set(
      x + look.x * lean + cos(g.viewYaw) * sway,
      y + this.high - 0.125 - cos(beat * 2) * 0.012 * walking + sin(g.time * 1.9) * 0.002 * headBob,
      z + look.z * lean - sin(g.viewYaw) * sway
    )
    cam.rotation.set(-g.pitch, g.viewYaw, 0, 'YXZ')
    cam.near = 0.035
    cam.fov = cam.aspect < 1 ? 80 : 72
    return true
  }
  private shoulder(g: Simulation, cam: T.PerspectiveCamera, dt: number, photo: boolean, lift: number) {
    const ship = g.life.aquatics.ship,
      w = ship.walker
    const posing = ship.portrait > 0 && !photo
    const open = !ship.sheltered
    const facing = posing ? g.hero.yaw + PI : g.viewYaw
    const pitch = posing ? 0.02 : clamp(g.pitch, -0.62, 1.05)
    const low = this.high < 1.5 ? 0.2 : 0
    const rise = (posing ? 1.42 : this.high * 0.84 + low) + lift
    const { x, z } = g.hero
    const [, foot] = toWorld(w.x, w.foot, w.z)
    const right = [cos(facing), -sin(facing)]
    // Step to the shoulder first, so that a wall beside him pushes back.
    const side = posing || photo ? 0 : w.ladder ? 0.45 : 0.34
    const room = side ? this.sweep(x, foot + rise, z, right[0], 0, right[1], side) : 0
    this.aside += (min(room, side) - this.aside) * (dt ? 1 - exp(-dt * 9) : 1)
    this.aside = min(this.aside, room)
    const px = x + right[0] * this.aside,
      py = foot + rise,
      pz = z + right[1] * this.aside
    const narrow = clamp(1.3 / cam.aspect - 1, 0, 1)
    const wish =
      (posing ? 2.5 : photo ? 3 : ship.leap?.bow ? 4.6 : w.ladder ? 2.7 : open ? 3.15 : 2.15) *
        (1 + 0.3 * narrow) +
      0.06 * w.speed
    const c = cos(pitch)
    const dx = sin(facing) * c,
      dy = sin(pitch),
      dz = cos(facing) * c
    const free = this.sweep(px, py, pz, dx, dy, dz, wish)
    this.reach = dt && free > this.reach ? this.reach + (free - this.reach) * (1 - exp(-dt * 5)) : free
    if (this.reach < 0.62 && !posing) return this.eyes(g, cam)
    cam.position.set(px + dx * this.reach, py + dy * this.reach, pz + dz * this.reach)
    if (posing) cam.lookAt(x, foot + 1.36, z)
    else cam.rotation.set(-pitch, facing, 0, 'YXZ')
    cam.near = 0.05
    cam.fov = (posing ? 46 : open ? 60 : 68) + 0.8 * min(5, w.speed) + 8 * narrow
    return false
  }
  private sweep(x: number, y: number, z: number, dx: number, dy: number, dz: number, reach: number) {
    const a = toShip(x, y, z),
      b = toShip(x + dx, y + dy, z + dz)
    const u = b[0] - a[0],
      v = b[1] - a[1],
      s = b[2] - a[2]
    const l = hypot(u, v, s)
    return boom(a[0], a[1], a[2], u / l, v / l, s / l, reach)
  }
}
export const eyeHeight = body.tall - 0.125
