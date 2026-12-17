import { direction } from '../controller/input.ts'
import { angle, clamp, distance, forward, type Point } from '../world.ts'
import type { Simulation } from '../simulation.ts'
import { metroStops, platform, platformSolids } from '../metro-stops.ts'
import type { TrainCar, TrainSeat } from '../city/metro/train-layout.ts'
import type { MetroSound } from '../audio.ts'
import { carried, leftBehind, missing, objectStation, parcels } from './lost.ts'
import {
  Service,
  coachSlide,
  cycle,
  doorPassage,
  end,
  nearestSeat,
  relative,
  sideName,
  slide,
  span,
  track,
} from './line.ts'

const walkway = {
  w: platform.halfWidth,
  min: -platform.halfLength,
  max: platform.halfLength,
  obstacles: platformSolids,
}
const smooth = (x: number) => x * x * (3 - 2 * x)
const approach = (a: number, b: number, q: number) => a + (b - a) * q
const doorReach = 1.79
type Seat = { place: TrainSeat; amount: number }
type Transfer = { train: Service; car: TrainCar; from: Point; to: Point; step: number; enter: boolean }

/** A second walkable space uses the same fixed tick and the street's
 * look controls. The campaign stays parked at a known-safe exterior pose. */
export class Metro {
  time = 0
  stride = 0
  walk = 0
  private vx = 0
  private vz = 0
  private dash = 0
  readonly person: Point = { x: platform.spawn.x, z: platform.spawn.z }
  readonly trains: readonly [Service, Service]
  aboard?: Service
  coach?: TrainCar
  crossing?: Transfer
  seat?: Seat
  peek = false
  private exitNext = false
  private atDoor?: Service
  message = ''
  announcement = ''
  quietAt = 0
  private hintAt = 0
  private passage = 0
  constructor(
    readonly g: Simulation,
    public station: number,
    private emerge: (i: number) => void
  ) {
    this.trains = [new Service(1, station !== 3), new Service(-1, station === 3)]
    g.viewYaw = station === 3 ? 0.34 : -0.34
    g.pitch = 0.048
    this.say('Magistrala II   /   ' + metroStops[station].name + '   ·   −1 leu', 3.3)
  }
  get stop() {
    return metroStops[this.station]
  }
  get visual() {
    const t = this.aboard
    return t && Math.abs(t.metres) >= span * 0.5 ? this.station + t.direction : this.station
  }
  get travel() {
    const t = this.aboard
    return t ? (this.visual - this.station) * span - t.metres : 0
  }
  get tunnel() {
    return smooth(clamp((Math.abs(this.travel) - 41) / 43, 0, 1))
  }
  get next() {
    return this.aboard ? this.station + this.aboard.direction : undefined
  }
  get preview() {
    if (this.aboard) return this.aboard
    const to = carried(this.g.pocket)?.to
    const right =
      this.person.x > 0.38
        ? true
        : this.person.x < -0.38
          ? false
          : to !== undefined && to !== this.station
            ? to > this.station
            : this.station !== metroStops.length - 1
    return this.trains[right ? 0 : 1]
  }
  get head() {
    const bob = Math.min(1, this.walk / 2)
    const t = this.aboard
    const rattle = t ? Math.min(t.speed / 20, 1) : 0
    const s = this.seat
    const y = 1.64 + 0.024 * Math.sin(this.stride * 2) * bob - 0.415 * (s ? smooth(s.amount) : 0)
    const x =
      s && t
        ? approach(this.person.x, (track + s.place.x - s.place.side * 0.06) * t.direction, smooth(s.amount))
        : this.person.x
    const z = s && t ? approach(this.person.z, s.place.z * t.direction, smooth(s.amount)) : this.person.z
    const roll =
      0.007 * bob * Math.sin(this.stride) +
      rattle * (0.005 * Math.sin(this.time * 2.7) + 0.0023 * Math.sin(this.time * 11.7))
    return { x: x + roll * 1.16, y: y + 0.004 * rattle * Math.sin(this.time * 24), z, roll }
  }
  private pace(dt: number) {
    const stepsPerSecond = Math.min(
      4.35,
      this.walk * (1.245 - 0.47 * smooth(clamp((this.walk - 1.9) / 2.5, 0, 1)))
    )
    this.stride += stepsPerSecond * dt * Math.PI
  }
  get audio(): MetroSound {
    const right = forward(this.g.viewYaw - Math.PI / 2, 1)
    return {
      station: this.station,
      gait: this.stride / (Math.PI * 2) + 0.125,
      returned: this.g.pocket.book.returned,
      trains: this.trains.map((t) => {
        const offset = relative(t.offset + this.travel)
        const dx = track * t.direction - this.person.x,
          dz = -offset - this.person.z
        const aboard = t === this.aboard
        return {
          direction: t.direction,
          offset,
          speed: t.speed,
          doors: t.doors,
          untilClose: t.untilClose,
          aboard,
          next: aboard && !end(this.station, t.direction) ? this.station + t.direction : undefined,
          pan: aboard ? 0 : (dx * right.x + dz * right.z) / Math.max(1, Math.hypot(dx, dz)),
        }
      }),
    }
  }
  say(text: string, seconds = 4) {
    this.message = text
    this.quietAt = this.time + seconds
  }
  get found() {
    return (
      !this.aboard &&
      missing(this.g.pocket, this.station) &&
      this.person.x > 0 &&
      distance(this.person, leftBehind) < 2.45
    )
  }
  get desk() {
    return !this.aboard && this.person.z >= 28.8 && distance(this.person, platform.booth) < 2.35
  }
  get stairs() {
    return !this.aboard && distance(this.person, platform.stairs) < 2.99
  }
  get nearbySeat() {
    return this.aboard && this.coach && !this.crossing
      ? nearestSeat(this.coach, this.aboard.direction, this.person, this.g.viewYaw)
      : undefined
  }
  get waitingForExit() {
    return this.exitNext
  }
  get requestedStop() {
    const train = this.aboard
    return this.station + (train && train.phase >= 15.15 ? train.direction : 0)
  }
  get prompt() {
    if (this.crossing) return ''
    if (this.exitNext) return 'X|Cancel stop · ' + metroStops[this.requestedStop].name
    if (this.stairs) return 'E|Exit to ' + this.stop.name
    if (this.found) return 'E|Take ' + parcels[this.station].short.toLowerCase()
    const item = carried(this.g.pocket)
    if (this.desk)
      return 'E|' + (item?.to === this.station ? 'Return ' + item.short.toLowerCase() : 'Obiecte pierdute')
    if (this.seat) return 'C|Stand'
    const t = this.preview,
      { gap } = t.at(this.person)
    if (gap < doorReach) {
      if (this.atDoor)
        return (
          'E|Cancel · ' +
          (this.aboard ? 'Leaving at ' + metroStops[this.requestedStop].name : 'Waiting by the door')
        )
      if (this.aboard)
        return t.canBoard
          ? 'E|Step out at ' + this.stop.name
          : 'E|Get off at ' + metroStops[this.requestedStop].name
      if (Math.abs(this.person.x) > 1.21 && !end(this.station, t.direction))
        return 'E|' + (t.canBoard ? 'Board' : 'Wait & board') + ' · ' + sideName(t.direction)
    }
    if (this.nearbySeat) return 'C|Sit down'
    return ''
  }
  get guidance() {
    if (this.exitNext) return 'Getting off at ' + metroStops[this.requestedStop].name
    if (this.crossing) return this.crossing.enter ? 'Boarding' : 'Stepping onto the platform'
    if (this.seat) return 'C   Stand up'
    const t = this.preview,
      { door, gap } = t.at(this.person)
    if (this.aboard) {
      if (t.rolling) return 'Next   ·   ' + metroStops[this.station + t.direction]?.name
      if (t.phase < 1.96) return 'Arriving at ' + this.stop.name
      if (t.phase >= 15.15) return 'Atenție, se închid ușile!'
      return gap < doorReach ? 'E   Leave the train' : 'Walk to an open door'
    }
    const target = carried(this.g.pocket)?.to
    if (target === this.station)
      return 'Lost property   /   ' + Math.ceil(distance(this.person, platform.booth)) + ' m to the booth'
    if (target !== undefined && (target - this.station) * t.direction < 0)
      return 'Cross the platform for ' + sideName(t.direction === 1 ? -1 : 1)
    if (end(this.station, t.direction)) return 'Cross the platform for ' + sideName(t.direction === 1 ? -1 : 1)
    if (Math.abs(this.person.x) < 1.22) {
      if (target !== undefined) return 'Take the train towards ' + sideName(t.direction)
      if (this.person.z > 30 && missing(this.g.pocket, this.station))
        return 'Lost property   /   Look on the bench just past the booth'
      return 'Choose a side of the platform'
    }
    if (gap > doorReach) {
      const inFront = (this.person.z - door) * Math.cos(this.g.viewYaw) >= 0
      return (inFront ? 'Ahead' : 'Behind') + '   ·   ' + Math.ceil(gap) + ' m to the door'
    }
    if (t.canBoard) return 'E   Board the train'
    if (t.phase >= 15.15 && t.phase < 18) return 'Atenție, se închid ușile!'
    return 'Train in ' + Math.ceil(t.wait) + ' s   /   Space to wait'
  }
  private booth() {
    const g = this.g,
      p = g.pocket,
      item = carried(p)
    if (!item) {
      const station = missing(p, this.station) ? this.station : parcels.findIndex((_, i) => missing(p, i))
      this.say(
        station < 0
          ? 'All four items returned. Mulțumim, Ilie!'
          : station === this.station
            ? 'Walk past the booth on the right. Check the first bench for a ' +
              parcels[station].short.toLowerCase() +
              '.'
            : 'Something was left on a bench at ' + metroStops[station].name + '.',
        6
      )
      g.cue('paper')
    } else if (item.to !== this.station)
      this.say('Please take it to ' + objectStation(p) + '   /   ' + sideName(item.to > this.station ? 1 : -1))
    else {
      const prize = p.returnParcel(this.station)
      if (!prize) return
      this.say(item.line + '    +' + prize + ' lei', 9.75)
      g.cue('till')
    }
  }
  private changeTrain(t: Service, easy: boolean, force = false) {
    if (this.crossing || this.seat || (!t.canBoard && !force)) return false
    const enter = !this.aboard
    const { gap, door, car } = t.at(this.person)
    if (enter && end(this.station, t.direction)) return false
    if (!force && (gap > (easy ? doorReach : doorPassage) || (enter && Math.abs(this.person.x) < 1.21)))
      return false
    const to = { x: t.direction * (enter ? track - 0.22 : 3.03), z: door }
    this.crossing = { train: t, car, from: { ...this.person }, to, step: 0, enter }
    this.atDoor = undefined
    this.vx = this.vz = 0
    return true
  }
  private rise() {
    if (!this.seat) return false
    this.seat = undefined
    return true
  }
  private sit() {
    if (this.rise()) return
    const place = this.nearbySeat
    if (!place || !this.aboard) return
    this.atDoor = undefined
    this.seat = { place, amount: 0 }
    this.g.viewYaw = (place.side * this.aboard.direction * Math.PI) / 2
    this.g.pitch = 0.07
    this.vx = this.vz = this.walk = 0
  }
  private exit() {
    this.atDoor = undefined
    if (!this.aboard) {
      this.emerge(this.station)
      return
    }
    this.rise()
    if (this.aboard.canBoard) this.changeTrain(this.aboard, true, true)
    else this.exitNext = !this.exitNext
  }
  private fastForward() {
    const t = this.preview
    if (end(this.station, t.direction)) return
    if (this.aboard && (this.exitNext || this.atDoor) && this.requestedStop === this.station) return
    // Stop just before the doors open. Movement, boarding and the fare
    // are always under the player's control, even on a short ride.
    const delta = this.aboard ? cycle - t.phase : t.wait - 1.6
    if (delta <= 0.1) return
    this.passage += delta
    this.animate(delta)
    this.vx = this.vz = 0
    this.dash = 0.32
  }
  get dissolve() {
    return clamp(Math.max(1 - this.time * 2.2, this.dash * 3), 0, 1)
  }
  get elapsed() {
    return this.time + this.passage
  }
  key(code: string) {
    if (this.peek) {
      if (code === 'KeyM' || code === 'KeyX' || code === 'Escape') this.peek = false
      return
    }
    if (this.crossing) return
    if (code === 'KeyX') return this.exit()
    if (code === 'KeyM') {
      this.peek = true
      return
    }
    if (code === 'Space') return this.fastForward()
    if (code === 'KeyC') return this.sit()
    if (code !== 'KeyE' && code !== 'Enter') return
    if (this.stairs) return this.exit()
    if (this.desk) return this.booth()
    if (this.found) {
      if (this.g.pocket.recoverParcel(this.station)) {
        this.g.cue('paper')
        this.say(parcels[this.station].en, 5.6)
      }
      return
    }
    this.rise()
    this.exitNext = false
    if (this.atDoor) {
      this.atDoor = undefined
      return
    }
    const t = this.preview
    if (this.changeTrain(t, true)) return
    // Keep an early press through the closing/opening animation. Players
    // can still walk away, sit or change their mind without a transfer.
    if (
      t.at(this.person).gap < doorReach &&
      (this.aboard || (Math.abs(this.person.x) > 1.21 && !end(this.station, t.direction)))
    ) {
      this.atDoor = t
      return
    }
    this.say(this.guidance, 1.8)
  }
  private animate(dt: number) {
    for (const t of this.trains) {
      if (t.advance(dt) && this.aboard === t) {
        this.station += t.direction
        this.g.pocket.reachMetro(this.station)
        if (this.g.life.quick) this.g.save(this.g.state)
        this.hintAt = this.time + 2.7
      }
    }
  }
  step(keys: ReadonlySet<string>, dt: number) {
    if (this.peek) return
    const g = this.g
    this.time += dt
    this.dash = Math.max(0, this.dash - dt)
    this.animate(dt)
    if (this.aboard) {
      const t = this.aboard
      // Leaving a train still leaves the passenger inside the paid area.
      // Give them access to the opposite platform and lost-property desk.
      if (this.exitNext && t.canBoard && !this.crossing) {
        this.rise()
        this.exitNext = false
        this.changeTrain(t, true, true)
      }
      if (end(this.station, t.direction) && !this.crossing) {
        if (t.phase > 1.92) {
          this.rise()
          this.changeTrain(t, true, true)
          this.say('Last playable stop   /   ' + this.stop.name)
        }
      } else if (
        this.hintAt > this.time &&
        this.hintAt - this.time < 0.9 &&
        carried(g.pocket)?.to === this.station
      ) {
        this.hintAt = 0
        this.say('This is your stop. Take the ' + carried(g.pocket)!.short.toLowerCase() + ' to the booth.')
      }
    }
    if (this.time > this.quietAt) this.message = ''
    const key = (a: string, b: string) => +keys.has(a) - +keys.has(b)
    if (this.atDoor) {
      if (['KeyW', 'KeyS', 'KeyA', 'KeyD'].some((k) => keys.has(k))) this.atDoor = undefined
      else if (this.atDoor.canBoard) this.changeTrain(this.atDoor, true)
    }
    g.viewYaw = angle(g.viewYaw + key('ArrowLeft', 'ArrowRight') * dt * 2.33)
    g.pitch = clamp(g.pitch + key('ArrowDown', 'ArrowUp') * dt * 1.53, -1.15, 1.25)
    if (this.crossing) {
      const c = this.crossing
      c.step = Math.min(1, c.step + dt / 0.61)
      const p = smooth(c.step)
      this.person.x = approach(c.from.x, c.to.x, p)
      this.person.z = approach(c.from.z, c.to.z, p)
      this.walk = Math.sin(Math.PI * c.step) * 3.1
      this.pace(dt)
      if (c.step === 1) {
        this.aboard = c.enter ? c.train : undefined
        this.coach = c.enter ? c.car : undefined
        this.crossing = undefined
      }
      return
    }
    const { x, z } = direction(keys),
      moving = !!(x || z)
    if (this.seat) {
      if (!moving) {
        this.seat.amount = Math.min(1, this.seat.amount + dt * 2.72)
        return
      }
      this.rise()
    }
    const fast = keys.has('ShiftLeft') || keys.has('ShiftRight')
    const speed = g.strolling && !fast ? 1.53 : this.aboard ? (fast ? 3.5 : 2.31) : fast ? 6.29 : 3.77
    const v = forward(g.viewYaw - Math.atan2(x, z), speed * Math.min(1, Math.hypot(x, z)))
    const blend = 1 - Math.exp(-dt * (moving ? 12 : 19))
    this.vx = approach(this.vx, v.x, blend)
    this.vz = approach(this.vz, v.z, blend)
    const dx = this.vx * dt,
      dz = this.vz * dt
    const t = this.preview,
      dir = t.direction
    const edge = (this.person.x + dx) * dir
    if (moving && (this.aboard ? edge < track - 1.19 && dx * dir < -0.008 : edge > 3.74 && dx * dir > 0.008)) {
      if (this.changeTrain(t, false)) return
    }
    const dist =
      this.aboard && this.coach
        ? coachSlide(this.person, dir, this.coach, dx, dz)
        : slide(this.person, dx, dz, walkway)
    this.walk = dist / dt
    this.pace(dt)
  }
}
