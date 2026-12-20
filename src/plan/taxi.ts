import type { Simulation } from '../simulation.ts'
import type { Actor } from '../physics.ts'
import { distance, type Point } from '../world.ts'
import { doorClear, doorPoint, Transfer } from '../motor.ts'
import { vehicleFor } from '../fleet.ts'
import { stops } from './districts.ts'

export const bayRadius = 9,
  boardingSpeed = 1.8

/** One shared front passenger seat, three successive fares. Queue the next
 * passenger off the kerb while the previous neighbour steps out. The same
 * path, swept door, crowd bodies and fall rules apply as when Ilie boards. */
export class Cab {
  fares: Actor[] = []
  seated = -1
  transfer: Transfer | null = null
  current = -1
  private leaving = new Map<number, Point>()
  private waiting = -1
  private requested = false
  private queueUntil = 0
  constructor(readonly g: Simulation) {}
  reset() {
    if (this.transfer) this.g.car.protectDoor(0)
    this.transfer = null
    this.requested = false
    this.queueUntil = 0
    this.leaving.clear()
    this.current = this.waiting = this.seated = -1
    for (const a of this.fares) a.active = false
  }
  get busy() {
    return !!this.transfer || this.requested
  }
  horn() {
    if (!this.busy) this.requested = true
  }
  private fail(reason: string) {
    const g = this.g
    const a = this.fares[this.current]
    if (this.transfer) g.car.protectDoor(0)
    if (a && this.current !== this.seated && !a.active) {
      a.place(g.safeFooting(doorPoint(g.car, 1)))
      a.active = true
    }
    this.requested = false
    this.transfer = null
    this.queueUntil = 0
    g.notice(reason, 2.4)
  }
  private arrival(i: number) {
    const { g } = this
    if (i === this.waiting || i >= stops.length - 1) return
    if (!this.fares.length) {
      for (let j = 0; j < stops.length - 1; j++) {
        const a = g.space.actor('friend')
        a.active = false
        this.fares.push(a)
      }
    }
    const s = stops[i],
      p = g.safeFooting(s.stand)
    this.fares[i].reset({ ...p, yaw: Math.atan2(p.x - s.at.x, p.z - s.at.z) })
    this.waiting = i
  }
  walkAway(dt: number) {
    for (const [j, point] of this.leaving) {
      const a = this.fares[j],
        d = distance(a, point)
      if (this.g.state.upstairs || distance(this.g.player, a) > 62) {
        this.leaving.delete(j)
        a.active = false
      } else if (!a.fall)
        a.walk(Math.atan2(a.x - point.x, a.z - point.z), d > 0.22 ? Math.min(1.85, d * 3) : 0, dt)
    }
  }
  update(i: number, dt: number) {
    const { g } = this,
      c = g.car,
      dest = stops[i],
      gap = distance(c, dest.at)
    if (gap < 82) this.arrival(i)
    const next = this.fares[i]
    if (next?.active && this.waiting === i && !next.fall && !this.transfer?.entering) {
      const p = dest.stand
      next.walk(
        Math.atan2(next.x - p.x, next.z - p.z),
        distance(next, p) > 0.72 ? 1.52 : 0,
        dt,
        Math.atan2(next.x - c.x, next.z - c.z)
      )
    }
    if (!this.busy) return false
    if (gap > bayRadius || c.speed > boardingSpeed) {
      this.fail('Stop in the yellow bay and honk again')
      return false
    }
    if (!this.transfer) {
      const entering = this.seated < 0
      this.current = entering ? i : this.seated
      const a = this.fares[this.current]
      if (a.fall || a.down || a.stunned) {
        this.fail('Wait for your passenger to get up')
        return false
      }
      const t = Transfer.plan(g.space, a, c, entering, 'passenger')
      // The previous fare has just stepped onto the sill. Keep the queue
      // moving on a single horn until they have cleared the door and path.
      if (!t && entering && g.time < this.queueUntil) return false
      this.requested = false
      this.queueUntil = 0
      if (!t) {
        this.fail('Clear the right door and honk again')
        return false
      }
      if (!entering) {
        c.protectDoor(1)
        g.sound('doorOpen')
      }
      this.transfer = t
    }
    const a = this.fares[this.current],
      t = this.transfer
    if (t.approaching) {
      if (a.down || a.stunned || a.fall || t.stalled) {
        this.fail('Passenger blocked. Pull closer and honk.')
        return false
      }
      t.approach(a, dt)
      if (!t.approaching) {
        if (!doorClear(g.space, a, c, 1) || distance(a, doorPoint(c, 1)) > 0.38) {
          this.fail('Leave space by the right door')
          return false
        }
        a.active = false
        c.protectDoor(1)
        g.sound('doorOpen')
      }
      return false
    }
    if (!doorClear(g.space, a, c, 1, { occupied: true })) {
      this.fail('Passenger door obstructed')
      return false
    }
    t.elapsed += dt / (vehicleFor(c).heavy ? 1.48 : 1.04)
    if (t.elapsed < 1) return false
    this.transfer = null
    c.protectDoor(0)
    g.sound('doorShut')
    if (t.entering) {
      this.seated = i
      return true
    }
    const out = doorPoint(c, 1)
    if (!g.space.fitsPerson(out, 0, a)) {
      this.fail('Move away from the kerb, then honk again')
      return false
    }
    a.place({ ...out, yaw: c.yaw - Math.PI / 2 })
    a.active = true
    const p = { ...dest.stand }
    if (Math.abs(p.x - dest.at.x) > 1) p.z += 3.1
    else p.x -= 3.1
    this.leaving.set(this.seated, g.safeFooting(p))
    this.seated = -1
    this.requested = i < stops.length - 1
    if (this.requested) this.queueUntil = g.time + 3.5
    return !this.requested
  }
}
