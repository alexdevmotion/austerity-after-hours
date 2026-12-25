import type { Course } from '../carpati/motoring/course.ts'
import { Aro10, Dacia1310, vehicleFor } from '../fleet.ts'
import type { Actor, Physics } from '../physics.ts'
import { angle, distance, forward, type Pose } from '../world.ts'
import { avenuePace, type AvenueSpan } from './capital.ts'
import type { OrbitalTraffic } from './orbital.ts'
import { civilianSpeed, type PassDrive } from './pass-drive.ts'
import type { StreetCar, Traffic } from './traffic.ts'
import { offCamera } from './visibility.ts'

type Walker = Traffic['walkers'][number]
type Stroll = { dir: number; lane: number; from: number; to: number; pace: number; group: number }
type Drive = PassDrive & { bay?: Pose }
// The small and the large ARO, or the 4x4 that stands in for them.
const locals = [Aro10, 15]

/** Share the actual registrations and people with the city. Nothing
 * spawns in the road ahead during a visible approach to the pass. */
export class PassTraffic {
  private vehicles = new Map<Actor, Drive>()
  private hikers = new Map<Actor, Stroll>()
  private on = false
  private last = { x: 0, z: 0 }
  private initial = false
  private cursor = 0
  private visits = 0
  private picks = 0
  private timer = 0
  constructor(
    private readonly road: Course,
    private readonly space: Physics,
    private readonly orbital: OrbitalTraffic,
    /** Hand a car over to the avenue at either end of the road. */
    private readonly exits: readonly [AvenueSpan, AvenueSpan]
  ) {}

  reset() {
    this.on = false
    this.vehicles.clear()
    this.hikers.clear()
    this.timer = this.cursor = this.visits = this.picks = 0
    this.last.x = this.last.z = 0
  }

  begin(
    player: Actor,
    viewYaw: number,
    dt: number,
    rally: boolean,
    cars: readonly StreetCar[],
    walkers: Walker[],
    eligible?: (berth: number) => boolean
  ) {
    this.on = this.road.approach(player)
    this.initial = distance(player, this.last) > 160
    this.last.x = player.x
    this.last.z = player.z
    if (!this.on) return
    const { chain, turnouts } = this.road
    this.timer -= dt
    if (!this.initial && this.timer > 0) return
    this.timer = 0.24
    const here = chain.nearest(player.x, player.z)
    const camera = { x: player.x, z: player.z, yaw: viewYaw }
    if (this.initial) this.cursor = Math.floor(here.s / 106) + 3 * this.visits++
    const free = (berth: number, lorries: boolean) => {
      const c = cars[berth],
        a = c.actor
      // The A.C.R. entrant is a bookable car, never a second competitor.
      if (a.reserved || a.style === Dacia1310 || (eligible && !eligible(berth))) return
      if (!lorries && vehicleFor(a).heavy) return
      if (!a.active || distance(a, player) > 184) return c
    }
    const car = (lorries: boolean) => {
      // Every third driver works up here, in a forestry or farm 4x4.
      if (++this.picks % 3 === 0)
        for (const style of locals) {
          const c = free(style - 1, lorries)
          if (c) return c
        }
      for (let j = 0; j < Dacia1310; j++) {
        this.cursor = (this.cursor + 7) % Dacia1310
        const c = free(this.cursor, lorries)
        if (c) return c
      }
    }
    const place = (c: StreetCar, b: Pose, dir: number, parked = false) => {
      const a = c.actor
      if (!this.space.fits(b, a.w + 0.4, a.d + (parked ? 1 : 11), b.yaw, false, 0, a)) return false
      c.cruise = (13.7 + ((a.style * 11) % 8) * 0.72) * (vehicleFor(a).heavy ? 0.74 : 1)
      c.delay = c.steer = c.blocked = 0
      c.braking = false
      a.reset(b)
      this.vehicles.set(a, { dir, until: -Infinity, yielding: 0, bay: parked ? b : undefined })
      if (!parked) {
        const v = forward(b.yaw, this.road.speed(chain.nearest(b.x, b.z).s, dir, c.cruise) * 0.96)
        a.body.setLinearVelocity({ x: v.x, y: v.z })
      }
      return true
    }
    if (here.distance < 158)
      for (const t of turnouts) {
        if (Math.abs(here.s - t.s) > 224) continue
        for (const b of t.bays) {
          if (!b || distance(player, b) > 179 || (!this.initial && !offCamera(camera, b, true))) continue
          if (Array.from(this.vehicles).some(([a, v]) => v.bay === b && a.active)) continue
          const c = car(false)
          if (c) place(c, b, 0, true)
        }
      }

    // Stream from both ends of a moving window. On timed climbs leave
    // the entrant's lane open and keep only sparse oncoming traffic.
    for (const dir of [1, -1]) {
      const live: number[] = []
      for (const [a, v] of this.vehicles)
        if (v.dir === dir && a.active && !a.reserved && distance(a, player) < 184)
          live.push(chain.nearest(a.x, a.z).s)
      // The A.C.R. stages all head towards Cârțișoara. Keep that lane
      // empty even if a driver spins round or looks over their shoulder.
      const quota = rally ? (dir > 0 ? 0 : 1) : 2
      if (live.length >= quota || here.distance > 90) continue
      const offsets =
        this.initial && !rally ? [dir > 0 ? 48 : 31, -(dir > 0 ? 82 : 104), 145] : [169, 181, 202, 223, 246, 128]
      for (const offset of offsets) {
        const s = here.s - dir * offset
        if (s < 46 || s > chain.length - 46 || live.some((t) => Math.abs(t - s) < 91)) continue
        const b = this.road.lane(s, dir),
          gap = distance(player, b)
        if (gap > 183 || gap < (this.initial && !rally ? 20 : rally ? 157 : 116)) continue
        if (!this.initial && !offCamera(camera, b, true)) continue
        const c = car(this.road.lorries && !rally)
        if (!c) break
        if (place(c, b, dir)) live.push(s)
        if (live.length >= quota) break
      }
    }
    this.populate(camera, walkers, here.s)
  }

  private populate(camera: Pose, walkers: Walker[], station: number) {
    const { walks, lanes, chain } = this.road
    for (let i = 0; i < walks.length; i++) {
      const group = walks[i]
      if (Math.abs(station - group.s) > 165) continue
      if (Array.from(this.hikers).some(([a, h]) => h.group === i && a.active)) continue
      const dir = i % 3 === 1 ? 1 : -1
      for (let j = 0; j < (group.pair ? 2 : 1); j++) {
        const lane = group.side * (lanes.walking + (j ? 0.92 : 0))
        const b = chain.at(group.s - j * 0.36, lane)
        if (distance(camera, b) > 122 || (!this.initial && !offCamera(camera, b, false))) continue
        if (dir < 0) b.yaw = angle(b.yaw + Math.PI)
        const p = walkers[(i * 3 + j) % walkers.length]
        if (p.actor.active && distance(p.actor, camera) < 124) continue
        if (!this.space.fitsPerson(b, 0, p.actor)) continue
        p.actor.reset(b)
        this.hikers.set(p.actor, {
          dir,
          lane,
          from: group.s - 32,
          to: group.s + 32,
          pace: 1.04 + (i % 4) * 0.105,
          group: i,
        })
      }
    }
  }

  carries(a: Actor) {
    return this.vehicles.has(a)
  }
  parked(a: Actor) {
    return !!this.vehicles.get(a)?.bay
  }
  drive(c: StreetCar, player: Actor, dt: number, door?: Actor, siren?: Actor, units?: readonly Actor[]) {
    const a = c.actor,
      v = this.vehicles.get(a),
      { chain } = this.road
    if (!v && !this.on) return false
    if (!a.active || distance(a, player) > (v ? 184 : 158)) {
      this.vehicles.delete(a)
      if (this.on || v) a.active = false
      return this.on
    }
    // A car already crossing the city-side junction finishes its block.
    if (!v) return false
    if (v.bay) {
      a.seek(0, 0, 15, dt)
      a.body.setAngularVelocity(a.body.getAngularVelocity() * Math.exp(-14 * dt))
      return true
    }
    const p = chain.nearest(a.x, a.z)
    if ((v.dir < 0 ? p.s : chain.length - p.s) < 34) {
      this.vehicles.delete(a)
      c.cruise = avenuePace(a)
      this.orbital.enter(a, this.exits[v.dir < 0 ? 0 : 1])
      return false
    }
    if (!siren && units) {
      let near = 56
      for (const b of units) {
        if (!b.active || !b.motor || !b.hp || b.stunned) continue
        const range = distance(a, b)
        if (range >= near || (b.x - a.x) * Math.sin(a.yaw) + (b.z - a.z) * Math.cos(a.yaw) < 0) continue
        near = range
        siren = b
      }
    }
    civilianSpeed(this.space, c, v, p, player, this.road.speed(p.s, v.dir, c.cruise), dt, door, siren, this.road)
    return true
  }

  dismount(a: Actor) {
    const { chain, lanes } = this.road
    if (!this.road.approach(a)) return false
    const p = chain.nearest(a.x, a.z),
      side = p.right < 0 ? -1 : 1
    this.hikers.set(a, {
      dir: side,
      lane: side * (lanes.walking + 0.18),
      from: Math.max(14, p.s - 48),
      to: Math.min(chain.length - 14, p.s + 48),
      pace: 1.48,
      group: -1,
    })
    return true
  }

  walk(p: Walker, player: Actor, dt: number) {
    const a = p.actor,
      path = this.hikers.get(a)
    if (!path && !this.on) return false
    if (!a.active || distance(a, player) > (path ? 124 : 116)) {
      this.hikers.delete(a)
      a.active = false
      return this.on
    }
    if (!path) return false
    p.period = true
    p.dancing = p.crossing = false
    const { chain } = this.road
    const here = chain.nearest(a.x, a.z)
    if (here.s < path.from) path.dir = 1
    else if (here.s > path.to) path.dir = -1
    const b = chain.at(here.s + 1.15 * path.dir, path.lane)
    const heading = Math.atan2(a.x - b.x, a.z - b.z)
    if (!this.space.fitsPerson(b, 0, a)) {
      path.dir *= -1
      a.walk(a.yaw, 0, dt)
    } else a.walk(heading, a.panic ? 3.9 : path.pace, dt)
    return true
  }
}
