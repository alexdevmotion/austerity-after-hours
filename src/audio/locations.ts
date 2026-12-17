import { place } from '../life/places.ts'
import { programmeDuration, programmeMinutes as minutes, programmeStart } from '../life/home.ts'
import type { SoundScene } from '../audio.ts'
import { clamp, local, type Point } from '../world.ts'
import type { Field, Loop } from './field.ts'
import { Take } from './program.ts'

export type Earshot = { d: number; pan: number }
type Listen = (p: Point, height?: number) => Earshot
export const volume = ({ d }: Earshot, range: number) => Math.max(0, 1 - d / range) ** 1.6

const television = { x: 591, z: 5 }
// Separate positions for the bronze bell and the carved doors directly
// below it, in the same frame as bellChurch in render/life/timber.
const nave = place('village', 35, 64, -0.387)
const church = local(nave, 0, 6.21)
const porch = local(nave, 0, 7.6)
const dog = { x: 304, z: 1009 }
const hens = { x: 320, z: 1024 }
const gate = { x: 248, z: 1040 }
const furnace = place('factory', -17.42, 18.59)
const ram = place('factory', 8, 15.01)
const gauge = place('factory', -7.27, 14.78)

const programme = ['tvJournal', 'tvReport', 'tvSavings', 'tvNight', 'tvWeather', 'tvClose'] as const

/** The fridge stops in a power cut. A spring clock keeps time and the
 * metal pipe makes a few short clicks as it cools. */
export class Apartment {
  private hum: Loop
  private set: Loop
  private powered?: boolean
  private tickAt = 0
  private tick = 0
  private pipeAt = 0
  private clock = 0
  private lastRead?: (typeof programme)[number]
  private pos: Earshot = { d: Infinity, pan: 0 }
  private tuned = false
  private next = 0
  private remaining = 0
  airing?: (typeof programme)[number]

  constructor(private f: Field) {
    this.hum = f.loop('kitchen', f.space)
    this.set = f.loop('receiver', f.space)
  }

  update(scene: SoundScene, listen: Listen, time: number, canSpeak: boolean) {
    const f = this.f,
      now = f.ctx.currentTime
    if (!scene.flat) {
      if (this.powered !== undefined) {
        this.hum(0, 1, 0, 0.09)
        this.set(0, 1, 0, 0.06)
        this.powered = undefined
        this.tuned = false
        this.airing = undefined
      }
      return
    }
    const power = !scene.blackout
    const here = (this.pos = listen(television, 0.75))
    if (power !== this.powered) {
      if (this.powered !== undefined) {
        f.shot('unlatch', now, 0.24, 0.35, power ? 1.43 : 0.87, f.space, 0.19)
        f.note('sine', now, power ? 61 : 146, 0.29, 0.105, 0.13, power ? 1.62 : 0.39)
      }
      this.powered = power
      this.pipeAt = now + (power ? 5.29 : 0.71)
    }
    const on = power && !!scene.tv
    if (on && !this.tuned) {
      this.clock = time
      this.next = now + 0.91
    }
    this.tuned = on
    const minute = scene.tvHour === undefined ? time - this.clock : (scene.tvHour - programmeStart) * 60 + 0.00001
    let index = minutes.length - 1
    while (index >= 0 && minute < minutes[index]) index--
    const live = index >= 0 && minute < programmeDuration
    const reception = live ? clamp(scene.tvSignal ?? 1, 0, 1) : 0
    const link = live ? programme[index] : undefined
    if (this.lastRead !== link) this.lastRead = undefined
    this.airing = on && canSpeak && reception > 0.98 ? link : undefined
    this.remaining = (minutes[index + 1] ?? programmeDuration) - minute
    const level = 0.41 + 0.59 * volume(here, 13)
    this.hum(power ? 0.109 + 0.024 * Math.sin(time * 0.72) : 0, 1, -0.37, 0.071)
    const hiss = 1 - reception
    this.set(on ? level * (0.069 + 0.138 * hiss) : 0, 1 + 0.26 * hiss, here.pan * 0.64, 0.022)
    if (now >= this.tickAt) {
      this.tickAt = now + 1
      const pitch = this.tick++ % 2 ? 1814 : 1462
      f.burst(now, pitch, 0.032, 0.035, -0.54, f.space, 0.001)
      f.note('sine', now, pitch / 2.1, 0.053, 0.014, -0.54, 0.91, 0.001)
    }
    if (now < this.pipeAt || scene.dialogue) return
    this.pipeAt = now + (power ? 13 : 4) + Math.random() * 7
    const gain = power ? 0.047 : 0.083
    for (const [i, pitch] of [347, 946, 1285].entries()) {
      f.note('sine', now, pitch, 0.79 / (1 + i), gain / (1 + i), 0.59, 0.993, 0.001)
      f.note('sine', now + 0.21, pitch * 1.013, 0.6 / (1 + i), (0.45 * gain) / (1 + i), 0.27)
    }
    f.shot('clang', now, gain * 0.85, 0.49, 0.73, f.space, 0.45)
  }

  select() {
    const now = this.f.ctx.currentTime
    // At one in-game minute per second, leave room for the entire link.
    // This also keeps the set quiet just after power returns at 20:51.
    if (!this.airing || now < this.next || this.lastRead === this.airing || this.remaining < 5.2) return
    this.lastRead = this.airing
    return {
      clip: this.airing,
      source: 'Televizor' as const,
      pan: this.pos.pan * 0.62,
      level: 0.185 + 0.16 * volume(this.pos, 14),
    }
  }
}

/** Far contacts ring in the open air. Stagger the dog, birds and first
 * bell so arriving at the gate doesn't sound like starting a playlist. */
export class Village {
  private peal = 0
  private ringAt = 0
  private barkAt = 0
  private cluckAt = 0
  private choir: Take
  private room: GainNode
  private door: StereoPannerNode
  private rehearseAt = 0
  active = false

  constructor(private f: Field) {
    this.door = f.ctx.createStereoPanner()
    this.door.connect(f.music)
    this.room = f.bus(this.door, 0)
    this.choir = new Take(f, this.room)
  }

  pause() {
    if (this.choir.ended) {
      this.choir.stop(true)
      this.rehearseAt = this.f.ctx.currentTime + 39 + Math.random() * 22
    } else this.choir.stop()
  }

  update(scene: SoundScene, listen: Listen, driving: boolean, busy: boolean, cityMusic: boolean) {
    const f = this.f,
      now = f.ctx.currentTime
    const tower = listen(church, 14.6)
    if (tower.d >= 173 || scene.flat) {
      if (this.active) this.choir.stop(true)
      this.active = false
      return 0
    }
    if (!this.active) {
      this.active = true
      this.peal = 0
      this.ringAt = Math.max(this.ringAt, now + 3.75)
      this.cluckAt = Math.max(this.cluckAt, now + 1.56)
    }
    // At the porch a rehearsal can be heard through the doors. Leave
    // space for ordinary yard sounds between takes. A radio or a
    // conversation interrupts the singers without restarting the phrase.
    const door = listen(porch)
    const strength = Math.min(1, (39 - door.d) / 34)
    const quiet = busy || scene.intro || scene.dialogue || !f.radioReady
    if (this.choir.ended || quiet || driving || !cityMusic || strength <= 0) this.pause()
    else if (now >= this.rehearseAt) {
      this.choir.play('colind')
      this.door.pan.setTargetAtTime(door.pan * 0.79, now, 0.084)
      this.room.gain.setTargetAtTime(0.42 * strength ** 1.36, now, 0.21)
      this.ringAt = Math.max(this.ringAt, now + 2.44)
      return 0.3 * strength
    }
    if (quiet) {
      if (busy) {
        this.ringAt = Math.max(this.ringAt, now + 2.14)
        this.barkAt = Math.max(this.barkAt, now + 5.3)
      }
      return 0
    }
    const cabin = driving ? (scene.cabin ? 0.19 : 0.46) : 1
    if (now >= this.ringAt) {
      const bell = this.peal
      this.peal = (bell + 1) % 3
      this.ringAt = now + (bell === 2 ? 51 + 14 * Math.random() : bell ? 1.95 : 1.43)
      const level = volume(tower, 218) * (bell === 1 ? 0.23 : 0.37)
      f.shot('belfry', now + tower.d / 343, cabin * level, tower.pan, bell === 1 ? 1.195 : 0.962, f.outside)
    }
    const yard = listen(dog)
    if (yard.d < 19 && now >= this.barkAt) {
      this.barkAt = now + 27 + Math.random() * 10
      f.shot(
        'dogYard',
        now + 0.38,
        0.17 * cabin * volume(yard, 29),
        yard.pan,
        0.84 + Math.random() * 0.14,
        f.outside
      )
      const answer = listen(gate)
      f.shot('dogReply', now + 1.72, 0.19 * cabin * volume(answer, 129), answer.pan, 0.88, f.outside)
    }
    const coop = listen(hens)
    if (coop.d < 18 && now >= this.cluckAt) {
      this.cluckAt = now + 7.8 + Math.random() * 6
      f.shot(
        Math.random() < 0.5 ? 'hens' : 'cluck',
        now + 0.06,
        0.145 * cabin * volume(coop, 22),
        coop.pan,
        0.92 + Math.random() * 0.18,
        f.outside
      )
    }
    return 0
  }
}

/** Match the carrier and ram in render/life/machinery. During a shift
 * the die moves on the player's stamp, never on an idle belt cycle. */
export class Factory {
  private flame: Loop
  private lastPress = 0
  private lastGauge = 0

  constructor(private f: Field) {
    this.flame = f.loop('fire', f.space)
  }

  update(scene: SoundScene, listen: Listen, time: number, driving: boolean) {
    const f = this.f,
      now = f.ctx.currentTime
    const work = scene.shift
    const idle = (time * 0.38) % 1
    const press = work?.line === 'press' ? (work.verdict === 'stamp' ? work.progress : 0) : idle
    const inspection = work?.line === 'inspection' ? work.progress : idle
    const stamp = press >= 0.33 && this.lastPress < 0.33
    const measure = inspection >= 0.64 && this.lastGauge < 0.64
    this.lastPress = press
    this.lastGauge = inspection
    const hot = listen(furnace, 1.2)
    if (hot.d >= 61 || scene.flat) {
      this.flame(0)
      return
    }
    const damp = driving ? 0.24 : scene.dialogue ? 0.38 : 1
    this.flame(0.27 * damp * volume(hot, 16), 0.76, hot.pan * 0.75, 0.27)
    const die = listen(ram)
    if (stamp && die.d < 23) {
      const gain = damp * volume(die, 26)
      f.shot('bang', now, 0.29 * gain, die.pan, 0.69, f.space, 0.46)
      f.note('sine', now, 121, 0.26, 0.165 * gain, die.pan, 0.52, 0.002)
      f.burst(now + (work?.line === 'press' ? 0.082 : 0.257), 2217, 0.47, 0.139 * gain, die.pan, f.space, 0.043)
    }
    const bench = listen(gauge)
    if (measure && bench.d < 12) {
      const gain = damp * volume(bench, 16)
      const reject = work?.line === 'inspection' && (work.verdict === 'return' || work.verdict === 'miss')
      f.shot('unlatch', now, 0.163 * gain, bench.pan, 1.56, f.space, 0.097)
      f.shot('clang', now + 0.074, 0.128 * gain, bench.pan, reject ? 0.77 : 1.38, f.space, 0.33)
      if (reject) f.shot('bump', now + 0.15, 0.23 * gain, bench.pan, 1.13, f.space, 0.26)
    }
  }
}
