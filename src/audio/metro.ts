import { clamp, type Point } from '../world.ts'
import { stairBank, waitingCommuters } from '../metro-stops.ts'
import type { Field, Loop } from './field.ts'
import { AradTrain } from './metro-train.ts'
import { Footfalls } from './footfalls.ts'
import { MetroPA } from './metro-pa.ts'

/** One local train per track. Offset is signed in metres towards Pipera,
 * speed is in m/s, doors are 0..1, untilClose counts down to the slide. */
export type MetroTrainSound = {
  direction: 1 | -1
  offset: number
  speed: number
  doors: number
  untilClose?: number
  aboard?: boolean
  next?: number
  pan?: number
}

export type MetroSound = {
  station: number
  gait?: number
  trains: readonly MetroTrainSound[]
  /** Bits already set at the entrance belong to previous visits. */
  returned?: number
}

/** The coin drops past two metal guides before releasing the gate. The
 * gate spans the transition between the street and the station mix. */
export function turnstile(f: Field, at: number) {
  const to = f.game
  for (const [t, ring, level] of [
    [0, 3180, 0.073],
    [0.062, 4573, 0.051],
    [0.113, 2562, 0.064],
  ]) {
    f.burst(at + t, 2530, 0.043, 0.19, 0.22, to, 0.001)
    f.note('sine', at + t, ring, 0.142, level, 0.22, 0.988, 0.001, to)
    f.note('sine', at + t, ring * 1.49, 0.079, level * 0.47, 0.21, 1, 0.001, to)
  }
  f.shot('unlatch', at + 0.17, 0.57, 0.27, 1.33, to, 0.24)
  f.burst(at + 0.29, 701, 0.29, 0.18, 0.15, to, 0.085)
  f.shot('frame', at + 0.46, 0.42, -0.07, 0.93, to, 0.24)
  f.note('sine', at + 0.46, 186, 0.23, 0.13, -0.07, 0.57, 0.002, to)
}

const steps = ['step0', 'step3', 'step5', 'step2', 'step4', 'step1'] as const
const ceiling = [-32, 0, 24]
// Open arcade, blue concourse, deep wall apertures, ribbed marble.
const halls = [
  { wet: 0.317, air: 0.106, pitch: 0.997 },
  { wet: 0.268, air: 0.081, pitch: 1.014 },
  { wet: 0.166, air: 0.13, pitch: 0.98 },
  { wet: 0.241, air: 0.096, pitch: 1.004 },
]

/** Three unequal reflection paths diffuse footsteps and the PA. Each
 * return loses its high frequencies at the tiles and the next column. */
function reflections(f: Field, sources: GainNode[], output: GainNode) {
  const returns = f.bus(output, 0)
  for (const [seconds, pan, feedback] of [
    [0.033, 0.73, 0.39],
    [0.067, -0.75, 0.49],
    [0.113, -0.13, 0.54],
  ]) {
    const wall = f.ctx.createBiquadFilter()
    wall.frequency.value = 3950 - seconds * 9000
    wall.Q.value = -3
    const delay = f.ctx.createDelay(0.13)
    delay.delayTime.value = seconds
    const side = f.ctx.createStereoPanner()
    side.pan.value = pan
    for (const source of sources) source.connect(wall)
    wall.connect(delay)
    delay.connect(f.bus(wall, feedback))
    delay.connect(side)
    side.connect(returns)
  }
  return returns
}

export class Underground {
  private out: GainNode
  private motion: GainNode
  private echoes: GainNode
  private north: AradTrain
  private south: AradTrain
  private pa: MetroPA
  private lights: Loop
  private escalator: Loop
  private people: Loop
  private window: Loop
  private footfalls = new Footfalls()
  private step = 0
  private aboard = false
  private open = false
  readonly room: GainNode
  active = false

  constructor(
    private f: Field,
    caption: (line: string, seconds: number) => void
  ) {
    void f.prepareMetro()
    this.out = f.bus(f.game, 0)
    this.room = f.fader('effects', this.out)
    const speakers = f.fader('voices', this.out)
    this.echoes = reflections(f, [this.room, speakers], this.out)
    this.motion = f.bus(this.room, 1)
    this.north = new AradTrain(f, this.motion)
    this.south = new AradTrain(f, this.motion)
    this.pa = new MetroPA(caption, { f, room: speakers })
    this.lights = f.loop('m2Vent', this.motion)
    this.escalator = f.loop('m2Escalator', this.motion)
    this.people = f.loop('chatter', this.motion)
    this.window = f.loop('m2Rail', this.motion)
  }

  get talking() {
    return this.pa.talking
  }

  /** The booth slides a folded receipt and change under the glass.
   * Settle the coins before the owner starts to speak. */
  receipt(at: number) {
    const { f, room } = this
    f.shot('paperFold', at, 0.38, -0.12, 1.24, room, 0.32)
    for (const [delay, hz, pan] of [
      [0.08, 2432, -0.13],
      [0.147, 3114, 0.1],
      [0.183, 1979, 0.22],
    ]) {
      f.burst(at + delay, 1473, 0.048, 0.14, pan, room, 0.001)
      f.note('sine', at + delay, hz, 0.13, 0.055, pan, 0.98, 0.001, room)
    }
  }

  pause() {
    if (!this.open) return
    this.open = false
    this.out.gain.setTargetAtTime(0, this.f.ctx.currentTime, 0.016)
    this.pa.pause()
    this.north.stop()
    this.south.stop()
    this.lights(0)
    this.escalator(0)
    this.people(0)
    this.window(0)
  }

  leave() {
    if (!this.active) return
    this.pause()
    this.pa.stop()
    this.active = false
    this.f.surface.gain.setTargetAtTime(1, this.f.ctx.currentTime, 0.042)
  }

  update(dt: number, speed: number, scene: MetroSound, p: Point, yaw: number) {
    const f = this.f
    const now = f.ctx.currentTime
    const rider = scene.trains.find((train) => train.aboard)
    if (!this.open) {
      this.active = this.open = true
      this.aboard = !!rider
      f.surface.gain.setTargetAtTime(0, now, 0.018)
      this.out.gain.setTargetAtTime(1, now, 0.045)
    }
    const hall = halls[scene.station] ?? halls[0]
    const exposure = rider ? 0.163 + 0.59 * rider.doors : 1
    const x = Math.cos(yaw),
      z = -Math.sin(yaw)
    const pan = (dx: number, dz: number) => (dx * x + dz * z) / Math.max(2, Math.hypot(dx, dz))
    const nearest = ceiling.reduce((a, b) => (Math.abs(a - p.z) < Math.abs(b - p.z) ? a : b))
    this.pa.update(scene, rider, 0.29 * pan(-0.66 - p.x, nearest - p.z), p)
    // At arm’s length the direct voice dominates. Keep more of the hall
    // around the ceiling speakers, with a gentle release after each call.
    const wet = this.pa.atCounter ? 0.28 : this.pa.talking ? 0.62 : 1
    const bed = this.pa.atCounter ? 0.39 : this.pa.talking ? 0.49 : 1
    const fade = this.pa.talking ? 0.046 : 0.22
    this.echoes.gain.setTargetAtTime(hall.wet * exposure * wet, now, fade)
    this.motion.gain.setTargetAtTime(bed, now, fade)

    const stairs = stairBank.z - stairBank.d / 2 - p.z
    const crowd = waitingCommuters.reduce((a, b) => (Math.abs(a.z - p.z) < Math.abs(b.z - p.z) ? a : b))
    const proximity = 1 / (1 + (Math.hypot(crowd.x - p.x, crowd.z - p.z) / 5.5) ** 2)
    this.lights(hall.air * (0.32 + exposure * 0.68), hall.pitch, -0.08)
    this.escalator(rider ? 0 : 0.25 / (1 + (stairs / 6) ** 2), 1, pan(-p.x, stairs) * 0.74)
    this.people(
      rider ? 0.123 : 0.075 + proximity * 0.084,
      rider ? 0.944 : 1.045,
      rider ? -0.13 : 0.51 * pan(crowd.x - p.x, crowd.z - p.z),
      0.17
    )

    const north = scene.trains.find((t) => t.direction === 1)
    const south = scene.trains.find((t) => t.direction === -1)
    const place = (t?: MetroTrainSound) => (t?.aboard ? 0 : 0.79 * clamp(t?.pan ?? t?.direction ?? 0, -1, 1))
    const moving = Math.abs(rider?.speed ?? 0)
    this.north.update(dt, north, p.z, place(north), exposure, moving)
    this.south.update(dt, south, p.z, place(south), exposure, moving)
    // Air rushing past the outside windows builds as the carriage leaves
    // the hall. It moves to the other ear when the passenger turns around.
    const tube = clamp((moving - 16) / 8, 0, 1)
    this.window(0.13 * tube, 0.68 + 0.016 * moving, 0.81 * x * (rider?.direction ?? 1), 0.23)

    // The soft step across the threshold is independent of the direction
    // of travel and of the perceptible acceleration under a seated rider.
    if (!!rider !== this.aboard) {
      this.aboard = !!rider
      f.shot('m2Seal', now, 0.153, -0.13, 1.31, this.motion)
      f.burst(now + 0.03, 1330, 0.15, 0.087, 0.16, this.motion)
    }
    const pace = Math.min(4.21, speed * (speed < 2.45 ? 1.07 : 0.78))
    const side = this.footfalls.sample(speed >= 0.21, scene.gait, dt * pace) * 0.16
    if (!side) return
    const boot = steps[this.step++ % steps.length]
    f.shot(boot, now, rider ? 0.39 : 0.5, side, (rider ? 0.88 : 1.06) + 0.28 * side, this.motion)
    if (rider) f.note('sine', now, 118, 0.106, 0.058, side, 0.72, 0.002, this.motion)
    else f.burst(now + 0.035, 1981, 0.082, 0.113, side, this.motion, 0.001)
  }
}
