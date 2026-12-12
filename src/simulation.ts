import {
  afi,
  angle,
  blocked,
  carBlocked,
  clamp,
  distance,
  forward,
  garage,
  kiosks,
  offset,
  pos,
  race,
  sites,
  start,
  street,
  type Box,
  type Point,
} from './world.ts'
import { beats, destination, next, reports, stages, type Stage } from './story.ts'
import type { Sound } from './audio.ts'

export const barrier: Box = { ...afi(16, 26), w: 0.55, d: 4.5 }
export const holdDuration = 25
const pose = (p: Point) => ({ ...p, yaw: 0 })
const fresh = () => ({
  hero: pose(start),
  car: pose(garage),
  stage: 'brief' as Stage,
  driving: false,
  upstairs: false,
  stars: 0,
  hacked: [] as number[],
  best: 0,
  integrity: 100,
  signal: 0,
})
type Save = ReturnType<typeof fresh>
type Input = Set<string>
type Cue = Parameters<Sound['cue']>[0]
const damp = (speed: number, amount: number) => Math.sign(speed) * Math.max(0, Math.abs(speed) - amount)
export class Simulation {
  state = fresh()
  time = 0
  speed = 0
  steer = 0
  slip = 0
  skid = false
  braking = false
  viewYaw = 0.135
  pitch = 0.105
  orbit = 0
  pressure = 0
  escape = 0
  shake = 0
  grace = 0
  cooldown = 0
  toast = ''
  toastEnd = 0
  dialogue = ''
  lineEnd = 0
  raceIndex = -1
  raceStart = 0
  waypoint: Point | null = null
  tuning = -1
  dial = 0
  frequency = [0.22, 0.72, 0.44]
  winEnd = 0
  solids: Box[]
  cars: Box[]
  constructor(
    readonly blocks: Box[],
    readonly cue: (c: Cue) => void,
    readonly save: (data: Save) => void,
    readonly resetStreets: () => void
  ) {
    this.solids = [...blocks, barrier]
    this.cars = [...blocks, { ...barrier, w: 1.75 }]
  }
  get player() {
    return this.state.driving ? this.state.car : this.state.hero
  }
  get walls() {
    return this.state.upstairs
      ? this.solids
      : this.state.stage === 'lift' || this.state.stage === 'desk' || this.state.stage === 'free'
        ? this.blocks
        : this.solids
  }
  get target() {
    return destination(this.state.stage, this.state.car)
  }
  get goal() {
    return this.raceIndex >= 0 ? race[this.raceIndex] : (this.waypoint ?? this.target)
  }
  get distance() {
    return this.target ? distance(this.player, this.target) : Infinity
  }
  get onTask() {
    return this.distance < (this.state.stage === 'gate' ? 3.8 : 3.05)
  }
  get kiosk() {
    return kiosks.findIndex((k, i) => !this.state.hacked.includes(i) && distance(k, this.player) < 3.3)
  }
  get nearCar() {
    return !this.state.upstairs && distance(this.state.car, this.player) < 4
  }
  load(raw: string | null) {
    let state = fresh()
    try {
      const s: Save = JSON.parse(raw || 'null')
      if (
        s &&
        stages.includes(s.stage) &&
        typeof s.driving === 'boolean' &&
        typeof s.upstairs === 'boolean' &&
        (!s.upstairs || (!s.driving && (s.stage === 'desk' || s.stage === 'free'))) &&
        (s.stage !== 'desk' || s.upstairs) &&
        Array.isArray(s.hacked) &&
        s.hacked.every((i) => Number.isInteger(i) && i >= 0 && i < kiosks.length) &&
        Number.isInteger(s.stars) &&
        s.stars >= 0 &&
        s.stars <= 5 &&
        Number.isFinite(s.best) &&
        s.signal >= 0 &&
        s.signal <= holdDuration &&
        s.integrity > 0 &&
        s.integrity <= 100 &&
        [s.hero, s.car].every(
          (p) => Number.isFinite(p.x + p.z + p.yaw) && Math.max(Math.abs(p.x), Math.abs(p.z)) <= 411
        )
      )
        state = s
    } catch {
      /* A truncated local save can always start a fresh run. */
    }
    this.state = state
    this.viewYaw = state.driving ? state.car.yaw : state.hero.yaw + 0.09
    this.grace = 6
    this.line(beats[state.stage].line)
    this.cue('start')
    this.resetStreets()
  }
  line(s: string) {
    this.dialogue = s
    this.lineEnd = this.time + 6.6
  }
  notice(s: string, duration = 2.7) {
    this.toast = s
    this.toastEnd = this.time + duration
  }
  heat(amount: number) {
    const count = clamp(amount, 0, 5)
    if (this.state.stars !== count && this.time >= this.lineEnd) this.line(reports[count])
    this.state.stars = count
    this.escape = 0
  }
  advance() {
    const s = this.state
    s.stage = next(s.stage)
    const b = beats[s.stage]
    if (b.heat !== undefined) this.heat(b.heat)
    this.line(b.line)
    this.cue(s.stage === 'free' ? 'win' : 'mission')
    this.pressure = 0
    this.grace = 3.5
    this.waypoint = null
    if (s.stage === 'lift') {
      this.heat(0)
      this.resetStreets()
    }
    if (s.stage === 'desk') {
      s.upstairs = true
      s.hero = { ...sites.down, yaw: -Math.PI / 2 }
      this.viewYaw = s.hero.yaw
      this.notice('01  /  Builders House')
    }
    if (s.stage === 'free') {
      this.winEnd = this.time + 7
      this.resetStreets()
    }
    if (s.stage === 'gate') this.notice('Evidence live  /  Signal hijacked')
    this.save(s)
  }
  get atLift() {
    return (
      this.state.stage === 'free' &&
      !this.state.driving &&
      distance(this.player, this.state.upstairs ? sites.down : sites.lift) < 2.7
    )
  }
  prompt(): string {
    const s = this.state
    if (this.tuning >= 0) return ''
    if (this.atLift) return this.state.upstairs ? 'E|Lift to street' : 'E|Lift to Builders House'
    if (this.onTask && beats[s.stage].verb && !s.driving) return 'E|' + beats[s.stage].verb
    if (this.kiosk >= 0 && !s.driving) return 'E|Pirate state radio'
    if (s.driving && distance(this.player, race[0]) < 10 && this.raceIndex < 0)
      return 'E|Start the midnight circuit'
    if (s.driving && ((this.onTask && beats[s.stage].verb) || Math.abs(this.speed) < 3)) return 'F|Leave the Dacia'
    if (!s.driving && this.nearCar) return 'F|Drive the Dacia'
    return ''
  }
  interact() {
    const s = this.state
    if (this.tuning >= 0) {
      if (Math.abs(this.dial - this.frequency[this.tuning]) <= 0.085) {
        this.cue('ping')
        if (++this.tuning === 3) {
          this.tuning = -1
          this.advance()
        }
      } else {
        this.cue('fail')
        this.notice('Off frequency', 0.7)
      }
      return
    }
    if (this.atLift) {
      this.winEnd = 0
      s.upstairs = !s.upstairs
      this.viewYaw = s.upstairs ? -Math.PI / 2 : Math.PI / 2
      s.hero = { ...(s.upstairs ? sites.down : sites.lift), yaw: this.viewYaw }
      this.cue('door')
      this.save(s)
      return
    }
    if (this.onTask && !s.driving && beats[s.stage].verb) {
      if (s.stage === 'tower') {
        this.speed = 0
        this.tuning = 0
        this.dial = 0
        this.cue('tune')
        return
      }
      if (s.stage === 'load') {
        this.vehicle()
        return
      }
      if (s.stage === 'desk' && !s.upstairs) return
      this.advance()
    } else if (!s.driving && this.kiosk >= 0) {
      s.hacked.push(this.kiosk)
      this.heat(Math.max(s.stage === 'gate' ? 5 : s.stage === 'hold' ? 4 : 0, s.stars - 2))
      this.notice(
        s.hacked.length === 6 ? 'Airwaves liberated  /  6 of 6' : 'Radio pirated  /  ' + s.hacked.length + ' of 6'
      )
      this.cue('ping')
      this.save(s)
    } else if (s.driving && this.raceIndex < 0 && distance(this.player, race[0]) < 10) {
      this.raceIndex = 1
      this.raceStart = this.time
      this.cue('start')
      this.waypoint = null
    } else if (!s.driving && this.nearCar) this.vehicle()
    else if (s.driving && this.onTask) this.notice('Stop and press F to get out')
  }
  vehicle() {
    const s = this.state
    if (s.driving) {
      if (Math.abs(this.speed) > 5) {
        this.notice('Slow down to exit')
        return
      }
      const exit = [Math.PI / 2, -Math.PI / 2, Math.PI, 0]
        .map((a, i) => offset(s.car, forward(s.car.yaw + a, i < 2 ? 1.7 : 2.9)))
        .find((p) => !blocked(p, 0.4, this.walls))
      if (!exit) {
        this.notice('No room to get out')
        return
      }
      s.hero = { ...exit, yaw: this.viewYaw }
      s.driving = false
      this.speed = 0
      this.slip = 0
      this.steer = 0
      this.skid = false
      this.cue('exit')
      this.cancelRace()
    } else if (this.nearCar) {
      s.driving = true
      this.speed = 0
      this.orbit = 0
      this.viewYaw = s.car.yaw
      this.pitch = 0.14
      this.cue('enter')
      if (s.stage === 'load') this.advance()
      else this.notice('Radio  /  R   ·   Handbrake  /  Space')
    } else this.notice('T  /  Call the Dacia')
  }
  cancelRace() {
    if (this.raceIndex >= 0) {
      this.raceIndex = -1
      this.notice('Circuit abandoned')
    }
  }
  recover(busted = false) {
    const s = this.state
    const a = street(this.player)
    const vertical = a.x % 100 === 0
    const side = (vertical ? this.player.x - a.x : this.player.z - a.z) < 0 ? -1 : 1
    const p = pos(
      clamp(a.x + (vertical ? side * 5.7 : 0), -405.7, 405.7),
      clamp(a.z + (vertical ? 0 : side * 5.7), -405.7, 405.7)
    )
    s.car = { ...p, yaw: (vertical ? 0 : -Math.PI / 2) + (side < 0 ? Math.PI : 0) }
    if (!s.driving && distance(s.hero, p) < 2.5) {
      const along = vertical ? 'z' : 'x'
      s.car[along] += s.car[along] > 400 ? -3 : 3
    }
    if (s.driving) this.viewYaw = s.car.yaw
    s.integrity = 100
    this.speed = 0
    this.slip = 0
    this.steer = 0
    this.cancelRace()
    if (busted) {
      if (s.stage === 'hold') s.signal = Math.max(0, s.signal - 10)
      this.resetStreets()
      this.heat(s.stage === 'gate' ? 5 : s.stage === 'hold' ? 4 : s.stage === 'evade' ? 3 : 0)
      this.grace = 9
      this.pressure = 0
      this.cue('fail')
      this.notice('Detained   /   Crew paid your fine', 4)
      this.line('Mara|Am strâns bani de amendă. Hai, Ilie, încă o dată!')
    } else {
      this.cue('horn')
      this.notice('Dacia recovered  /  Repaired')
    }
  }
  crash(loss: number) {
    if (this.cooldown > 0) return
    this.cooldown = 0.7
    this.shake = loss * 0.23
    this.cue('hit')
    const s = this.state
    s.integrity = Math.max(0, s.integrity - loss * 24)
    if (loss > 0.39 && s.stage !== 'evade') this.heat(s.stars + 1)
    if (!s.integrity) this.recover(true)
  }
  walk(keys: Input, dt: number) {
    const x = +keys.has('KeyD') - +keys.has('KeyA'),
      z = +keys.has('KeyW') - +keys.has('KeyS')
    const s = this.state,
      h = s.hero
    this.speed = 0
    if (!x && !z) return
    const yaw = this.viewYaw - Math.atan2(x, z)
    h.yaw += angle(yaw - h.yaw) * Math.min(1, dt * 15)
    const pace = s.stage === 'load' ? 3.3 : keys.has('ShiftLeft') || keys.has('ShiftRight') ? 7.4 : 4.1
    const delta = forward(yaw, pace * dt)
    for (const k of ['x', 'z'] as const) {
      const p = { ...h, [k]: h[k] + delta[k] }
      const car = s.car,
        dx = p.x - car.x,
        dz = p.z - car.z
      const againstCar =
        Math.abs(dx * Math.cos(car.yaw) - dz * Math.sin(car.yaw)) < 1.09 &&
        Math.abs(dx * Math.sin(car.yaw) + dz * Math.cos(car.yaw)) < 2.39
      if (!againstCar && !blocked(p, 0.32, this.walls)) {
        h[k] = p[k]
        if (Math.abs(delta[k]) > 1e-5) this.speed = pace
      }
    }
  }
  drive(keys: Input, dt: number) {
    const s = this.state,
      c = s.car
    const throttle = +keys.has('KeyW') - +keys.has('KeyS')
    const wheel = +keys.has('KeyD') - +keys.has('KeyA')
    const v = Math.abs(this.speed)
    this.braking = keys.has('Space') || throttle * this.speed < 0
    this.skid = keys.has('Space') && v > 6
    this.steer += (wheel - this.steer) * (1 - Math.exp(-dt * 9))
    const turn =
      this.steer * Math.min(v / 5, 1) * (1.85 - 0.026 * v) * (this.skid ? 1.68 : 1) * Math.sign(this.speed)
    const yaw = c.yaw - turn * dt
    if (!carBlocked(c, yaw, this.cars)) c.yaw = yaw
    this.slip = clamp(this.slip * Math.exp(-dt * (this.skid ? 1.9 : 8.6)) + turn * dt, -1.11, 1.11)
    const acceleration = throttle * this.speed < 0 ? 19 : throttle > 0 ? 10.2 : 7
    this.speed = clamp(
      damp(
        this.speed + throttle * dt * acceleration,
        dt * (keys.has('Space') ? 13.5 : throttle ? 0.8 + v * v * 0.006 : 3.6)
      ),
      -11,
      36
    )
    const p = offset(c, forward(c.yaw + this.slip, this.speed * dt))
    if (s.stage === 'gate' && distance(p, sites.gate) < 3.1 && v >= 6.94) {
      this.advance()
      this.shake = 0.15
    }
    if (carBlocked(p, c.yaw, this.cars)) {
      this.speed *= -0.23
      if (v > 3) this.crash(Math.min(v / 31, 1))
    } else Object.assign(c, p)
    if (this.orbit <= 0) {
      this.viewYaw += angle(c.yaw + this.slip * 0.53 - this.viewYaw) * (1 - Math.exp(-dt * 5.5))
      this.pitch += (0.14 - this.pitch) * dt * 3
    }
  }
  step(keys: Input, dt: number) {
    this.time += dt
    if (this.tuning >= 0) {
      this.dial = 0.5 - 0.5 * Math.cos(this.time * (1.85 + 0.22 * this.tuning))
      return
    }
    this.shake = damp(this.shake, dt * 0.57)
    this.cooldown -= dt
    this.orbit -= dt
    this.grace -= dt
    const look = +keys.has('ArrowLeft') - +keys.has('ArrowRight')
    if (look) {
      this.viewYaw += look * dt * 2.35
      this.orbit = 1.5
    }
    if (this.state.driving) this.drive(keys, dt)
    else this.walk(keys, dt)
    const s = this.state
    if (this.waypoint && distance(this.player, this.waypoint) < 12) {
      this.waypoint = null
      this.notice('Waypoint reached')
    }
    if (this.raceIndex >= 0 && distance(this.player, race[this.raceIndex]) < 12) {
      this.cue('ping')
      if (++this.raceIndex === race.length) {
        const seconds = this.time - this.raceStart
        const pb = !s.best || seconds < s.best
        if (pb) s.best = seconds
        this.raceIndex = -1
        this.notice((pb ? 'Personal best  /  ' : 'Finish  /  ') + seconds.toFixed(2) + ' s', 5)
        this.save(s)
      }
    }
    if (s.stage === 'escape' && s.driving && distance(this.player, sites.brief) >= 180) this.advance()
    else if (s.stage === 'hold') {
      s.signal = clamp(s.signal + (this.distance <= 55 ? dt : -dt * 0.7), 0, holdDuration)
      if (s.signal >= holdDuration) this.advance()
    }
  }
  respond(dt: number, impact: number, pressure: number, pursuers: Point[], push?: Point) {
    const s = this.state
    if (this.tuning >= 0) return
    if (s.driving && push && (push.x || push.z)) {
      const car = s.car
      const travel = forward(car.yaw, this.speed)
      const opposing = travel.x * push.x + travel.z * push.z
      const into = opposing / Math.hypot(push.x, push.z)
      const separated = offset(car, push)
      if (!carBlocked(separated, car.yaw, this.cars)) Object.assign(car, separated)
      if (into < -1) {
        if (Math.abs(into) > Math.abs(this.speed) * 0.72) {
          this.speed *= -0.18
          this.slip = 0
        } else this.speed *= 0.8
      }
    }
    if (impact > 0.05) this.crash(impact)
    if (this.grace > 0 || s.upstairs || s.stage === 'lift') return
    this.pressure = clamp(this.pressure + dt * (pressure > 0.01 ? pressure / 7 : -0.27), 0, 1)
    if (this.pressure >= 1) {
      this.recover(true)
      return
    }
    if (s.stage === 'gate' || s.stage === 'hold') return
    if (s.stars > 0) {
      const clear = Math.abs(this.speed) > 14 || !pursuers.some((p) => distance(this.player, p) < 18)
      this.escape = clamp(this.escape + dt * (clear ? 1 : -0.42), 0, 5)
      if (this.escape >= 5) this.heat(s.stars - 1)
    }
    if (!s.stars && s.stage === 'evade') this.advance()
  }
}
