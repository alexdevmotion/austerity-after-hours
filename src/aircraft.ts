import { angle, clamp, distance, pos, type Point } from './world.ts'
import type { Simulation } from './simulation.ts'

const crossStreet = (n: number) => clamp(Math.round(n / 100) * 100, -400, 400)
const approach = (x: number, target: number, step: number) => x + clamp(target - x, -step, step)

/** The Ministry helicopter patrols a boulevard. When it changes streets it
 * banks through an intersection instead of cutting through a block of flats. */
export class AirPatrol {
  active = false
  x = 0
  z = 0
  y = 18
  yaw = 0
  tilt = 0
  bank = 0
  occluded = false
  focus = { x: 0, y: 0, z: 0 }
  private vertical = true
  private lane = 0
  private along = 0
  private lead = 1
  private speed = 0
  private switchAt: number | null = null
  private hover = pos(0, 0)

  private changeStreet(p: Point) {
    const target = this.vertical ? p.z : p.x
    const cross = this.vertical ? p.x : p.z
    const next = crossStreet(target)
    // Keep the current patrol leg through the crossroads unless the subject
    // has already committed to the perpendicular street.
    if (
      this.switchAt === null &&
      Math.abs(cross - this.lane) > 18 &&
      Math.abs(cross - this.lane) > Math.abs(target - next) + 12
    )
      this.switchAt = next
    if (this.switchAt !== null && Math.abs(this.along - this.switchAt) < 0.55) {
      this.along = this.lane
      this.lane = this.switchAt
      this.vertical = !this.vertical
      this.lead = cross > this.along ? 1 : -1
      this.speed = this.speed * 0.4 * this.lead * Math.sign(this.speed)
      this.switchAt = null
    }
  }

  update(g: Simulation, dt: number) {
    const p = g.searching && g.traffic ? g.traffic.dispatch.last : g.player,
      t = g.time
    if (g.state.stars < 4 || g.state.upstairs) {
      this.active = false
      return
    }
    const first = !this.active
    if (first) {
      const vx = crossStreet(p.x),
        vz = crossStreet(p.z)
      this.vertical = Math.abs(p.x - vx) < Math.abs(p.z - vz)
      this.lane = this.vertical ? vx : vz
      const ahead = this.vertical ? -Math.cos(p.yaw) : -Math.sin(p.yaw)
      this.lead = ahead < -0.45 ? -1 : 1
      const along = this.vertical ? p.z : p.x
      if (Math.abs(along + this.lead * 50) > 401) this.lead = -this.lead
      this.along = along + this.lead * 50
      this.speed = 0
      this.switchAt = null
      this.active = true
      this.hover.x = p.x
      this.hover.z = p.z
      this.y = 21
    }
    this.changeStreet(p)
    const target = this.vertical ? p.z : p.x
    if (Math.abs(target + this.lead * 40) > 405) this.lead = -this.lead
    const desired = this.switchAt ?? clamp(target + this.lead * (43 + 6 * Math.sin(t * 0.43)), -407, 407)
    const gap = desired - this.along
    const targetSpeed =
      this.switchAt === null
        ? gap * 2.35
        : Math.sign(gap) * Math.min(2 + Math.sqrt(33 * Math.abs(gap)), Math.abs(gap) / dt)
    this.speed = approach(this.speed, clamp(targetSpeed, -39, 39), dt * 17)
    this.along = clamp(this.along + this.speed * dt, -408, 408)
    const across = this.lane + 1.32 * Math.sin(t * 0.56) + 0.65 * Math.cos(t * 0.31)
    this.x = this.vertical ? across : this.along
    this.z = this.vertical ? this.along : across
    this.y +=
      (16.1 + Math.sin(0.9 * t) * 0.81 + Math.cos(0.34 * t) * 1.6 + Math.abs(this.speed) * 0.054 - this.y) *
      (1 - Math.exp(-dt * 1.1))
    const look = Math.atan2(this.x - p.x, this.z - p.z)
    const turn = angle(look - this.yaw)
    this.yaw = first ? look : this.yaw + turn * (1 - Math.exp(-dt * 1.83))
    this.tilt = -0.075 + 0.03 * Math.cos(t * 1.5) - (0.08 * this.speed * this.lead) / 33
    this.bank = (first ? 0 : clamp(turn, -0.3, 0.3) * 0.65) + 0.055 * Math.sin(t * 1.33)
    const follow = 1 - Math.exp(-dt * 4.9)
    this.hover.x += (p.x + Math.sin(t * 1.75) * 2.5 - this.hover.x) * follow
    this.hover.z += (p.z + Math.cos(t * 1.46) * 3.1 - this.hover.z) * follow
    const hit = g.space.trace(this, { ...this.hover, y: 0.044 }, 0, (a) => a.kind !== 'wall' || a.height < 2.8)
    this.occluded = !!hit.actor && distance(hit, this.hover) > 1.45
    this.focus.x = hit.x
    this.focus.y = hit.y
    this.focus.z = hit.z
  }
}
