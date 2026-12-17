import { Aro10, Estafette, Maluch, Tourist, vanStyle, vehicles } from '../fleet.ts'
import { Footfalls } from './footfalls.ts'
import { Cabin } from './cabin.ts'
import { Dispatch } from './dispatch.ts'
import { EngineMix } from './engine-mix.ts'
import { dacia, engineFor, engineHz, engineReading, nextGear } from './engines.ts'
import { Field, clamp, variation, type Loop } from './field.ts'
import { Turbo } from './turbo.ts'
import type { MountainSound } from './mountain/calls.ts'
import { Bore, hillMix, underRock } from './mountain/portal.ts'

type Place = { x: number; z: number }
type Actor = Place & {
  speed: number
  hp?: number
  style?: number
  reserved?: boolean
  kind?: string
  active?: boolean
  down?: number
}

export type Surroundings = {
  player: Place
  mountain?: MountainSound
  yaw: number
  fires?: readonly (Place & { size: number })[]
  traffic?: readonly Actor[]
  patrols?: readonly Actor[]
  siren?: 'cruiser' | 'van' | false
  searching?: boolean
  pedestrians?: readonly Actor[]
  aircraft?: Place & { y: number; occluded: boolean }
  vehicle?: number
  load?: number
  surface?: { water: number; pan: number; loose?: number }
  cabin?: boolean
  integrity?: number
  indoors?: boolean
  snow?: boolean
  rain?: number
  liberated?: boolean
  airborne?: boolean
  gait?: number
  intro?: boolean
  dialogue?: boolean
  stage?: string
}

const step = ['step0', 'step1', 'step2', 'step3', 'step4', 'step5'] as const
const splash = ['wet0', 'wet1', 'wet2', 'wet3', 'wet4', 'wet5'] as const
const snow = ['snow0', 'snow1', 'snow2', 'snow3', 'snow4', 'snow5'] as const
const winter = (scene: Surroundings) => !scene.indoors && scene.snow
const cadence = (speed: number) =>
  speed > 2.4 ? Math.min(4.25, Math.max(2.55, speed * 0.747)) : Math.min(2.55, Math.max(1.15, speed * 1.247))

/** Match the four blades at 27.3 rad/s on the patrol model. A pressure pulse
 * falls in pitch as each blade passes, with a stronger beat on alternating tips. */
function rotorWash(ctx: AudioContext) {
  const tau = 2 * Math.PI
  const rate = 10000
  const turns = 10
  const length = Math.round((turns * tau * rate) / 27.3)
  const buffer = ctx.createBuffer(1, length, rate)
  const data = buffer.getChannelData(0)
  const accents = [1, 0.53, 0.93, 0.61]
  const overlap = Math.round(length / turns)
  const tailBeats = Math.round((3 * 104 * turns) / 27.3)
  let air = 0,
    body = 0,
    low = 0,
    dc = 0
  for (let i = 0; i < length + overlap; i++) {
    const turn = (tau * i) / length
    const blade = (4 * turns * i) / length + 0.069 * Math.sin(turn) + 0.023 * Math.sin(3 * turn)
    const p = blade % 1
    const slap = Math.min(1, p * 27) * Math.exp(-5 * p) * (1 - p) * accents[Math.floor(blade) % 4]
    const pulse = Math.sin(tau * (3.4 * p + 1.1 * (1 - Math.exp(-9 * p))))
    const noise = Math.random() * 2 - 1
    air += (noise - air) * 0.7
    body += (noise - body) * 0.2
    low += (noise - low) * 0.095
    dc += (noise - dc) * 0.024
    const wash = (air - body) * (0.1 + 0.68 * slap) + (low - dc) * (0.87 + 1.86 * slap)
    const tail = tailBeats * turn + 1.1 * Math.sin(2 * turn)
    const sample = 0.85 * pulse * slap + wash + 0.036 * Math.sin(3 * tail) + 0.012 * Math.sin(16 * tail)
    // Continue the turbulence for one more rotation and fold it over the start.
    if (i < length) data[i] = sample
    else data[i - length] += (sample - data[i - length]) * (1 - (i - length) / overlap)
  }
  return buffer
}

class PassingCar {
  private engine: Loop
  private tires: Loop
  car?: Actor
  private previous = 0
  private gear = 0
  private brakeCharged = false

  constructor(private f: Field) {
    this.engine = f.loop('mid', f.outside)
    this.tires = f.loop('rain', f.outside)
  }

  update(dt: number, car: Actor | undefined, distance: number, pan: number) {
    if (!car) {
      this.engine(0)
      this.tires(0)
      this.car = undefined
      return
    }
    const same = this.car === car
    const radial = same && dt > 0 ? (distance - this.previous) / dt : 0
    this.previous = distance
    this.car = car
    const v = Math.abs(car.speed)
    const doppler = Math.min(1.13, Math.max(0.87, 343 / (343 + radial)))
    const power = clamp(1 - distance / 40) ** 2 * clamp(0.15 + v * 0.1)
    const profile = engineFor(car.style ?? 0)
    const truck = vehicles[car.style ?? 0]?.heavy
    if (!same) {
      this.gear = 0
      while (this.gear < profile.shifts.length && v > profile.shifts[this.gear]) this.gear++
      this.brakeCharged = false
    } else this.gear = nextGear(profile, this.gear, v)
    if (truck && v > 5) this.brakeCharged = true
    if (truck && this.brakeCharged && v < 1.8) {
      this.brakeCharged = false
      this.f.shot(
        'airBrake',
        this.f.ctx.currentTime,
        0.26 * clamp(1 - distance / 24) ** 2,
        pan,
        0.91,
        this.f.outside
      )
    }
    const rpm = profile.idle + v * profile.gears[this.gear]
    const pitch =
      profile === dacia
        ? (car.kind === 'van' ? 0.61 : 0.76) * (1 + v * 0.032)
        : Math.min(
            1.75,
            Math.max(0.65, ((profile.passing === 'dieselIdle' ? 0.67 : 1) * rpm) / engineHz[profile.passing])
          )
    this.engine(power * 0.25 * profile.gain, pitch * doppler, pan, 0.075, profile.passing)
    this.tires(power * (truck ? 0.29 : 0.24), doppler * (0.53 + v * 0.04) * (truck ? 0.76 : 1), pan)
  }
}

/** Fixed voice budget. Passing traffic, trams and fire follow the camera, including free look. */
export class Foley {
  private cabin: Cabin
  private bore?: Bore
  private mouth = 0
  private wind: Loop
  private gust: Loop
  private rain: Loop
  private fire: Loop
  private rail: Loop
  private railJoint = 0
  private motor: EngineMix
  private turbo: Turbo
  private tires: Loop
  private skid: Loop
  private scrape: Loop
  private passing: [PassingCar, PassingCar]
  private rotor?: Loop
  private rotorFilter?: BiquadFilterNode
  private rotorDistance = 0
  private dispatch: Dispatch
  private bellAt = 0
  private strides = new WeakMap<Actor, number>()
  private gustAt = -60
  private steps = new Footfalls()
  private foot = 0
  private speed = 0
  private load = 0
  private gear = 0
  private profile = dacia
  private shiftedAt = -1
  private brakeCharged = false
  private knockAt = 0
  private gritAt = 0
  private sputterAt = 0
  private driven = false
  private stalled = false
  private ignition = -1

  constructor(private f: Field) {
    this.cabin = new Cabin(f)
    this.motor = new EngineMix((clip) => f.loop(clip, this.cabin.engine))
    this.turbo = new Turbo(f, this.cabin.engine)
    this.dispatch = new Dispatch(f)
    this.wind = f.loop('wind', f.outside)
    this.gust = f.loop('wind', f.outside)
    this.rain = f.loop('rain', f.outside)
    this.fire = f.loop('fire', f.outside)
    this.rail = f.loop('rail', f.outside)
    this.passing = [new PassingCar(f), new PassingCar(f)]
    this.tires = f.loop('rain', this.cabin.engine)
    this.skid = f.loop('skid', this.cabin.engine)
    this.scrape = f.loop('scrape', this.cabin.engine)
  }

  get room() {
    return this.mouth && this.bore ? this.bore.direct : this.f.space
  }

  private walk(dt: number, speed: number, scene?: Surroundings) {
    const pace = scene?.stage === 'load' ? 2.55 : cadence(speed)
    const side = this.steps.sample(speed >= 0.38 && !scene?.airborne, scene?.gait, dt * pace)
    if (!side) return
    const run = speed > 2.4
    const f = this.f,
      now = f.ctx.currentTime + 0.003
    const i = (this.foot = (this.foot + (Math.random() < 0.7 ? 1 : 3)) % step.length)
    const pan = side * 0.16
    const level = 0.48 + 0.28 * clamp(speed / 5)
    const soil = scene?.surface?.loose ?? 0
    if (scene && winter(scene) && f.radioReady) {
      // The boot stops first. The crust breaks a fraction later.
      f.shot(step[i], now, level * 0.18, pan, 0.84 * variation(0.06), this.room)
      f.shot(snow[i], now + 0.012, level * 0.69, pan, variation(0.062) * (run ? 1.16 : 0.96))
      f.note('sine', now, 97 * variation(), 0.157, level * 0.11, pan, 0.51)
      return
    }
    f.shot(step[i], now, level * (1 - 0.24 * soil), pan, variation(0.055) * (run ? 1.13 : 1), this.room)
    f.note('sine', now, 116 * variation(), 0.124, level * 0.21, pan, 0.39)
    if (!f.ready) f.burst(now, 560, 0.15, 0.16)
    if (!scene || scene.indoors) return
    const wet = scene.surface?.water ?? 0.5
    const dirt = clamp(soil / 0.34)
    if (dirt) f.burst(now + 0.013, (3200 - 1650 * soil) * variation(0.28), 0.22, level * 0.21 * dirt, pan)
    const n = (run ? 3 : 0) + (i % 3)
    f.shot(splash[n], now + 0.017, (n < 2 ? 0.11 : 0.24) * (0.24 * (1 - dirt) + wet), pan, variation(0.17))
  }

  private drive(dt: number, speed: number, driving: boolean, sliding: boolean, scene?: Surroundings) {
    const style = scene?.vehicle ?? 0,
      integrity = scene?.integrity ?? 100
    const f = this.f,
      now = f.ctx.currentTime,
      v = Math.abs(speed)
    const running = driving && integrity > 0
    const profile = engineFor(style)
    const truck = vehicles[style]?.heavy
    const small = style === 7 || style === 11 || style === 12 || style === Maluch
    if (this.profile !== profile) {
      this.profile = profile
      this.gear = this.load = 0
      this.shiftedAt = -1
      this.brakeCharged = false
    }
    const accel = running && this.driven ? (v - this.speed) / Math.max(dt, 0.005) : 0
    const grade = scene?.mountain?.grade ?? 0
    const hill = Math.abs(grade) > 0.008
    if (profile.clutch && scene?.load !== undefined) this.load = running ? clamp(scene.load) : 0
    else {
      const pull = running && hill ? hillMix(grade, scene?.load ?? 0, accel) : clamp(accel / 5.2)
      this.load += (pull - this.load) * (1 - Math.exp(-dt * 8))
    }
    // The two-stroke sputters as the driver lifts off. A hard brake should
    // give one short pair of pops, not a continuous sequence of backfires.
    if ((style === 12 || style === Tourist) && accel < -1.5 && this.load > 0.3 && v > 8 && now > this.sputterAt) {
      f.shot('bang', now + 0.025, 0.094, -0.17, 1.54, this.cabin.engine, 0.092)
      f.shot('bang', now + 0.143, 0.067, -0.14, 1.8, this.cabin.engine, 0.072)
      this.sputterAt = now + 1.4
    }
    this.speed = v
    const damage = clamp((73 - integrity) / 57)
    const last = this.gear
    const selected = scene?.mountain?.gear
    const reading = engineReading(style, speed, this.load, selected && selected > 0 ? selected - 1 : last, running)
    this.gear = reading.gear
    const boost = vehicles[style]?.tune?.boost ?? 0
    this.turbo.update(dt, running ? boost : 0, speed, reading.rpm, accel < -6 ? 0 : this.load, this.gear > last)
    if (this.gear > last) {
      this.shiftedAt = now
      if (profile.clutch) {
        f.shot('unlatch', now, style === 19 ? 0.072 : 0.18, -0.27, 0.15 / profile.clutch, this.cabin.engine, 0.14)
        f.note('sine', now + profile.clutch * 0.8, 131, 0.14, 0.15, 0.14, 0.38, 0.005, this.cabin.engine)
        if (style === 17) f.shot('bang', now + 0.051, 0.16, 0.18, 1.64, this.cabin.engine, 0.084)
      } else f.shot('unlatch', now, 0.24, -0.1, truck ? 0.59 : small ? 1.08 : 0.77)
      if (truck || style === 6 || style === 15 || style === Aro10 || style === Estafette || style === vanStyle)
        f.shot('bang', now + 0.12, truck ? 0.19 : 0.09, 0.14, 0.65, f.street, 0.27)
    }
    if (running && hill && this.gear < last && v > 4.5) {
      // The box takes up the load on a downshift. The crankshaft and
      // physical gear use the same hysteresis, even across a slow frame.
      f.shot('unlatch', now, 0.145, 0.12, truck ? 0.62 : 0.87, this.cabin.engine, 0.115)
      f.note('triangle', now + 0.038, reading.hz * 0.84, 0.244, 0.046, 0.09, 1.14, 0.033, this.cabin.engine)
    }
    if (!running) this.brakeCharged = false
    else if (truck && v > 5) this.brakeCharged = true
    else if (this.brakeCharged && v < 1.4) {
      this.brakeCharged = false
      f.shot('airBrake', now, 0.29, -0.21, style === 9 ? 0.81 : 0.94)
    }
    if (this.driven && driving && !running) this.shutdown(style, now, true)
    if (this.stalled && running) this.ignite(style, now, true)
    this.stalled = driving && !running
    this.driven = running
    const miss = Math.sin(now * 16) ** 8 * damage
    const hunt =
      style === Maluch
        ? 0.78 * clamp(1 - v / 5) * Math.sin(now * 6.84)
        : style === 11
          ? 0.86 * clamp(1 - v / 4) * Math.sin(now * 5.8)
          : 0
    const rpm = reading.hz + Math.sin(now * 10) * 0.32 + hunt - miss * 4
    const interval = profile.clutch ?? (truck ? 0.38 : small ? 0.16 : 0.24)
    const clutch = profile === dacia && !hill ? 1 : 0.25 + 0.75 * clamp((now - this.shiftedAt) / interval)
    // Meet the extra torque demand on a climb without pulling the engine
    // out of tune with the dashboard. Lifting the pedal removes the boost.
    const strain = hill ? 1 + 0.132 * clamp(grade * 9) * this.load : 1
    const throttle = running
      ? (0.21 + this.load * 0.135 + v * 0.0019) *
        (1 - 0.53 * miss) *
        clamp((now - this.ignition - 0.25) * 2.3) *
        profile.gain *
        strain *
        clutch
      : 0
    this.motor.update(profile, rpm, throttle)
    if (running && damage > 0 && this.knockAt < now) {
      f.shot('bang', now, 0.16 * damage, -0.23, variation(0.18) * 0.39)
      this.knockAt = now + variation(0.48) * (0.44 - v * 0.004)
    }
    this.scrape(driving ? damage * 0.058 * clamp(v / 16) : 0, 0.39 + 0.01 * v, -0.2)
    const water = scene?.surface?.water ?? 0.3
    const soil = scene?.surface?.loose ?? 0
    const dirt = clamp(soil / 0.34)
    const pan = scene?.surface?.pan ?? 0
    this.tires(
      driving ? (truck ? 0.33 : small ? 0.2 : 0.25) * clamp(v / 28) * (0.69 + 1.12 * water + 0.28 * dirt) : 0,
      (0.51 + v * 0.021) * (truck ? 0.78 : small ? 1.13 : 1) * (1 - 0.14 * dirt - 0.35 * soil),
      pan,
      0.048
    )
    this.skid(driving && sliding ? 0.35 * clamp(v / 9) * (1 - 0.88 * dirt) : 0, 0.9 + v * 0.009, 0.09, 0.029)
    // Stones tick against the wheel well. On rough grass the suspension's
    // lower knock comes forward. Route both through the existing cabin filter.
    if (driving && dirt && v > 1.2 && now >= this.gritAt) {
      const speed = clamp(v / 19)
      const amount = dirt * speed * (sliding ? 1.2 : 1) * variation(0.39)
      const side = pan * 0.72 + (Math.random() - 0.5) * 0.96
      const at = now + 0.002
      f.shot('bump', at, (0.024 + 0.044 * soil) * amount, side, variation(0.33) * 0.87, this.cabin.engine, 0.11)
      f.burst(
        at + 0.014,
        (3750 - 2650 * soil) * variation(0.41),
        0.094,
        0.102 * amount,
        side,
        this.cabin.engine,
        0.001
      )
      this.gritAt = now + (0.27 - 0.176 * speed) * variation(0.47)
    }
  }

  storm() {
    this.gustAt = this.f.ctx.currentTime
  }

  horn(style: number, at: number) {
    const pitch = engineFor(style).horn ?? [0.93, 0.87, 1.07, 0.97, 1, 0.96, 0.83][style] ?? 0.93
    if (vehicles[style]?.heavy) return this.f.shot('airHorn', at, 0.34, -0.08, pitch, this.room)
    if (style === 14 || style === 19 || style === 21) {
      this.f.shot('horn', at + 0.024, 0.22, 0.17, style === 14 ? 0.92 : pitch * 1.21, this.room)
      return this.f.shot('horn', at, 0.29, -0.12, pitch, this.room)
    }
    return this.f.shot('horn', at, 0.34, -0.08, pitch, this.room)
  }

  ignite(style: number, at: number, repaired = false) {
    this.ignition = this.f.ctx.currentTime
    const starter = engineFor(style).starter
    if (starter) {
      this.ignition += starter.delay
      const gain = { dieselStart: 0.62, tripleStart: 0.81, start: repaired ? 0.47 : 0.57 }
      this.f.shot(starter.clip, at, gain[starter.clip], 0.14, starter.rate)
    } else if (repaired) this.f.shot('start', at, 0.49, 0.15, 0.95)
    else this.f.shot('start', at, 0.58, 0.14, 0.94)
  }

  shutdown(style: number, at: number, stalled = false) {
    const truck = vehicles[style]?.heavy
    const pitch = engineFor(style).stop ?? 1
    this.f.shot('stop', at, stalled ? 0.52 : 0.39, stalled ? 0.12 : 0.08, pitch * (stalled ? 0.76 : 0.95))
    if (truck || style === 15) this.f.shot('bang', at + 0.42, 0.16, -0.14, 0.6)
  }

  update(
    dt: number,
    time: number,
    speed: number,
    driving: boolean,
    sliding: boolean,
    stars: number,
    scene?: Surroundings
  ) {
    const f = this.f,
      now = f.ctx.currentTime
    const damp = scene?.indoors ? 0.24 : driving ? 0.72 : 1
    const cabin = driving && !!scene?.cabin
    const mouth = underRock(scene?.player)
    if (mouth || this.mouth) {
      this.bore ??= new Bore(f, this.cabin.engine)
      this.bore.update(mouth, cabin)
    }
    this.mouth = mouth
    this.drive(dt, speed, driving, sliding, scene)
    this.walk(dt, driving ? 0 : Math.abs(speed), scene)
    const outdoors = damp * (1 - 0.91 * mouth)
    f.outside.frequency.setTargetAtTime(scene?.indoors ? 960 : cabin ? 1240 : driving ? 4950 : 15500, now, 0.18)
    const elapsed = now - this.gustAt
    const storm = clamp(elapsed / 1.25) * Math.exp(-elapsed / 5)
    const frozen = scene && winter(scene)
    const rain = clamp(scene?.rain ?? 1) * (1 - mouth)
    this.cabin.update(
      cabin,
      time,
      speed,
      !!vehicles[scene?.vehicle ?? 0]?.heavy,
      scene?.integrity ?? 100,
      storm,
      rain
    )
    const wind = 0.5 + 0.27 * Math.sin(time * 0.31) + 0.23 * Math.cos(time * 0.095)
    const directionOfWind = Math.cos((scene?.yaw ?? 0) + 0.4 * Math.sin(time * 0.16))
    this.wind((0.055 + 0.057 * wind + 0.068 * storm) * outdoors, 0.76 + 0.08 * wind, -0.48 * directionOfWind, 0.45)
    this.gust((0.025 + 0.04 * wind + 0.09 * storm) * outdoors, 1.04 + 0.13 * storm, 0.73 * directionOfWind, 0.3)
    this.rain(
      (frozen ? 0.018 : (0.048 + 0.028 * wind + 0.102 * storm) * rain) * damp,
      frozen ? 0.46 : 0.94 + 0.1 * storm,
      0,
      0.45
    )

    const x = scene?.player.x ?? 0,
      z = scene?.player.z ?? 0
    const dx = Math.cos(scene?.yaw ?? 0),
      dz = -Math.sin(scene?.yaw ?? 0)
    const pan = (p: Place, d: number) => (0.93 * ((p.x - x) * dx + (p.z - z) * dz)) / Math.max(1, d)
    const aircraft = scene?.aircraft
    if (aircraft && stars >= 4 && !scene.indoors) {
      if (!this.rotor || !this.rotorFilter) {
        this.rotorFilter = f.ctx.createBiquadFilter()
        this.rotorFilter.Q.value = -4
        this.rotorFilter.connect(f.outside)
        this.rotor = f.loop(rotorWash(f.ctx), this.rotorFilter)
      }
      const d = Math.hypot(aircraft.x - x, aircraft.z - z, aircraft.y - 1.6)
      const radial = this.rotorDistance && dt > 0 ? (d - this.rotorDistance) / dt : 0
      this.rotorDistance = d
      const rate = 343 / (343 + Math.max(-48, Math.min(48, radial)))
      const level = (aircraft.occluded ? 0.08 : 0.45) / (1 + (d / 49) ** 2)
      this.rotorFilter.frequency.setTargetAtTime(aircraft.occluded ? 370 : 4000 / (1 + d / 57), now, 0.13)
      this.rotor(level, rate, pan(aircraft, d), 0.19)
    } else if (this.rotorDistance) {
      this.rotorDistance = 0
      this.rotor?.(0, 1, 0, 0.28)
    }
    if (!scene?.indoors) {
      for (const actor of scene?.pedestrians ?? []) {
        if ((actor.kind !== 'walker' && actor.kind !== 'inspector') || actor.active === false || actor.down)
          continue
        const d = Math.hypot(actor.x - x, actor.z - z)
        if (d >= 10 || actor.speed < 0.57) continue
        const progress = (this.strides.get(actor) ?? Math.random()) + dt * cadence(actor.speed)
        this.strides.set(actor, progress % 1)
        if (progress < 1) continue
        const volume = (1 - d / 10) ** 2 * (driving ? 0.12 : 0.46)
        const clip = (frozen && f.radioReady ? snow : step)[Math.floor(Math.random() * step.length)]
        f.shot(
          clip,
          now,
          volume,
          pan(actor, d),
          variation(0.12) * (actor.kind === 'inspector' ? 0.86 : 1.12),
          f.outside
        )
      }
    }
    let fire = 0,
      direction = 0
    for (const p of scene?.fires ?? []) {
      const d = Math.hypot(p.x - x, p.z - z)
      const gain = clamp(1 - d / (21 + p.size * 5)) ** 2 * clamp(0.5 + p.size / 3)
      if (gain <= fire) continue
      direction = pan(p, d)
      fire = gain
    }
    this.fire(fire * damp * 0.64, 0.89, direction, 0.15)

    let nearest: Actor | undefined, second: Actor | undefined
    let d1 = 40,
      d2 = 40
    let tram: Actor | undefined,
      tramDist = 48
    for (const v of scene?.traffic ?? []) {
      if (v.active === false || v.reserved) continue
      const d = Math.hypot(v.x - x, v.z - z)
      if (v.kind === 'tram') {
        if (d < tramDist) {
          tram = v
          tramDist = d
        }
        continue
      }
      if (d >= d2 || Math.abs(v.speed) < 0.35) continue
      if (d < d1) {
        second = nearest
        nearest = v
        d2 = d1
        d1 = d
      } else {
        second = v
        d2 = d
      }
    }
    if (tram && Math.abs(tram.speed) > 0.3) {
      const p = pan(tram, tramDist),
        volume = (1 - tramDist / 48) ** 2 * damp
      const speed = Math.abs(tram.speed)
      this.rail(0.042 * volume, 0.31 + speed * 0.012, p)
      this.railJoint += speed * dt
      if (this.railJoint >= 7.5) {
        this.railJoint %= 7.5
        f.shot('clang', now, 0.34 * volume, p, 0.55, f.outside)
        f.shot('bump', now + 0.13, 0.22 * volume, p, 0.68, f.outside)
      }
      if (this.bellAt <= now && tramDist < 26) {
        f.shot('bell', now, 0.18 * (1 - tramDist / 48), p, 0.87, f.outside)
        this.bellAt = now + 13
      }
    } else this.rail(0)
    // Keep a pass-by on its channel through overtakes so it can't jump across the listener.
    const swap = (nearest && nearest === this.passing[1].car) || (second && second === this.passing[0].car)
    this.passing[swap ? 1 : 0].update(dt, nearest, d1, nearest ? pan(nearest, d1) : 0)
    this.passing[swap ? 0 : 1].update(dt, second, d2, second ? pan(second, d2) : 0)
    this.dispatch.update(dt, scene, stars, damp, pan)
  }
}
