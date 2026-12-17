import { terraceParking } from '../carpati/motoring.ts'
import { passLane, passSpeed, onApproach } from '../carpati/motoring/course.ts'
import { arch, nearestPass, passAt, passLength, terraces, tunnel, type PassPlace } from '../carpati/terrain.ts'
import { Dacia1310, vehicleFor } from '../fleet.ts'
import type { Actor, Physics } from '../physics.ts'
import { angle, distance, forward, type Pose } from '../world.ts'
import { avenuePace } from './capital.ts'
import type { OrbitalTraffic } from './orbital.ts'
import { civilianSpeed, type PassDrive } from './pass-drive.ts'
import type { StreetCar, Traffic } from './traffic.ts'
import { offCamera } from './visibility.ts'

type Walker = Traffic['walkers'][number]
type Stroll = { dir: number; lane: number; from: number; to: number; pace: number; group: number }
type Drive = PassDrive & { bay?: Pose }

const turnouts = (Object.keys(terraces) as PassPlace[]).map((id) => {
  const b = terraceParking(id)
  return { s: terraces[id].s, bays: [b[4], b[9]] }
})

// Keep pairs on separate tracks, never in the tunnel or on the dam crest.
// Use stable destinations, so walkers seen while climbing can be met again.
const walks = turnouts.flatMap(({ s }, i) => [
  { s: s - 11, side: i % 2 ? 1 : -1, pair: true },
  // The north end of the gate turnout is a motor coach lay-by.
  { s: s + (i ? 24 : -37), side: i % 2 ? -1 : 1, pair: i % 2 === 0 },
])
for (let i = 1; i < 23; i++) {
  const s = i * 462 + 175
  if (
    turnouts.some((t) => Math.abs(t.s - s) < 189) ||
    [arch, tunnel].some((t) => s > t.start - 74 && s < t.end + 74)
  )
    continue
  walks.push({ s, side: i % 2 ? 1 : -1, pair: i % 3 === 0 })
}

/** Share the actual registrations and people with the city. Nothing
 * spawns in the road ahead during a visible approach to the pass. */
export class PassTraffic {
  private vehicles = new Map<Actor, Drive>()
  private hikers = new Map<Actor, Stroll>()
  private on = false
  private last = { x: 0, z: 0 }
  private initial = false
  private cursor = 0
  private timer = 0
  constructor(
    private readonly space: Physics,
    private readonly orbital: OrbitalTraffic
  ) {}

  reset() {
    this.on = false
    this.vehicles.clear()
    this.hikers.clear()
    this.timer = this.cursor = 0
    this.last.x = this.last.z = 0
  }

  begin(
    player: Actor,
    viewYaw: number,
    dt: number,
    rally: boolean,
    cars: StreetCar[],
    walkers: Walker[],
    eligible?: (style: number) => boolean
  ) {
    this.on = onApproach(player)
    this.initial = distance(player, this.last) > 160
    this.last.x = player.x
    this.last.z = player.z
    if (!this.on) return
    this.timer -= dt
    if (!this.initial && this.timer > 0) return
    this.timer = 0.24
    const here = nearestPass(player.x, player.z)
    const camera = { x: player.x, z: player.z, yaw: viewYaw }
    if (this.initial) this.cursor = Math.floor(here.s / 106)
    const car = () => {
      // The A.C.R. entrant is a bookable car, never a second competitor.
      for (let j = 0; j < Dacia1310; j++) {
        this.cursor = (this.cursor + 7) % Dacia1310
        const c = cars[this.cursor],
          a = c.actor
        if (a.reserved || a.style === Dacia1310 || (eligible && !eligible(a.style)) || vehicleFor(a).heavy)
          continue
        if (!a.active || distance(a, player) > 184) return c
      }
    }
    const place = (c: StreetCar, b: Pose, dir: number, parked = false) => {
      const a = c.actor
      if (!this.space.fits(b, a.w + 0.4, a.d + (parked ? 1 : 11), b.yaw, false, 0, a)) return false
      c.cruise = 13.7 + ((a.style * 11) % 8) * 0.72
      c.delay = c.steer = c.blocked = 0
      c.braking = false
      a.reset(b)
      this.vehicles.set(a, { dir, until: -Infinity, yielding: 0, bay: parked ? b : undefined })
      if (!parked) {
        const v = forward(b.yaw, passSpeed(nearestPass(b.x, b.z).s, dir, c.cruise) * 0.96)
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
          const c = car()
          if (c) place(c, b, 0, true)
        }
      }

    // Stream from both ends of a moving window. On timed climbs leave
    // the entrant's lane open and keep only sparse oncoming traffic.
    for (const dir of [1, -1]) {
      const live: number[] = []
      for (const [a, v] of this.vehicles)
        if (v.dir === dir && a.active && !a.reserved && distance(a, player) < 184)
          live.push(nearestPass(a.x, a.z).s)
      // The A.C.R. stages all head towards Cârțișoara. Keep that lane
      // empty even if a driver spins round or looks over their shoulder.
      const quota = rally ? (dir > 0 ? 0 : 1) : 2
      if (live.length >= quota || here.distance > 90) continue
      const offsets =
        this.initial && !rally ? [dir > 0 ? 48 : 31, -(dir > 0 ? 82 : 104), 145] : [169, 181, 202, 223, 246, 128]
      for (const offset of offsets) {
        const s = here.s - dir * offset
        if (s < 46 || s > passLength - 46 || live.some((t) => Math.abs(t - s) < 91)) continue
        const b = passLane(s, dir),
          gap = distance(player, b)
        if (gap > 183 || gap < (this.initial && !rally ? 20 : rally ? 157 : 116)) continue
        if (!this.initial && !offCamera(camera, b, true)) continue
        const c = car()
        if (!c) break
        if (place(c, b, dir)) live.push(s)
        if (live.length >= quota) break
      }
    }
    this.populate(camera, walkers, here.s)
  }

  private populate(camera: Pose, walkers: Walker[], station: number) {
    for (let i = 0; i < walks.length; i++) {
      const group = walks[i]
      if (Math.abs(station - group.s) > 165) continue
      if (Array.from(this.hikers).some(([a, h]) => h.group === i && a.active)) continue
      const dir = i % 3 === 1 ? 1 : -1
      for (let j = 0; j < (group.pair ? 2 : 1); j++) {
        const lane = group.side * (j ? 7.27 : 6.35)
        const b = passAt(group.s - j * 0.36, lane)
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

  drive(c: StreetCar, player: Actor, dt: number, door?: Actor, siren?: Actor, units?: readonly Actor[]) {
    const a = c.actor,
      v = this.vehicles.get(a)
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
    const p = nearestPass(a.x, a.z)
    if ((v.dir < 0 ? p.s : passLength - p.s) < 34) {
      this.vehicles.delete(a)
      c.cruise = avenuePace(a)
      this.orbital.leavePass(a, v.dir < 0)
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
    civilianSpeed(this.space, c, v, p, player, passSpeed(p.s, v.dir, c.cruise), dt, door, siren)
    return true
  }

  dismount(a: Actor) {
    if (!onApproach(a)) return false
    const p = nearestPass(a.x, a.z),
      side = p.right < 0 ? -1 : 1
    this.hikers.set(a, {
      dir: side,
      lane: side * 6.54,
      from: Math.max(14, p.s - 48),
      to: Math.min(passLength - 14, p.s + 48),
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
    const here = nearestPass(a.x, a.z)
    if (here.s < path.from) path.dir = 1
    else if (here.s > path.to) path.dir = -1
    const b = passAt(here.s + 1.15 * path.dir, path.lane)
    const heading = Math.atan2(a.x - b.x, a.z - b.z)
    if (!this.space.fitsPerson(b, 0, a)) {
      path.dir *= -1
      a.walk(a.yaw, 0, dt)
    } else a.walk(heading, a.panic ? 3.9 : path.pace, dt)
    return true
  }
}
