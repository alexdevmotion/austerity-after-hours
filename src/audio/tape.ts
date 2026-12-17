import type { Field } from './field.ts'
import type { Mix } from './score.ts'
import type scripts from './airwaves.json'
import type { Job } from '../plan/districts.ts'

const stations = {
  plan: 'Radio Plan',
  avenue: 'Ce Ne Enervează',
  nocturne: 'Nocturna 94.7',
  silent: 'Radio oprit',
  pirate: 'Radio 89,9',
}
type Preset = keyof typeof stations
const dial = Object.keys(stations) as Preset[]
export const dubbed = ['vhs1', 'vhs2', 'vhs3', 'vhs4', 'vhs5', 'vhs6', 'vhs7', 'vhs8', 'vhs9'] as const
const program = ['balcony', 'digits', 'orbit', 'future', 'jammer', 'moon', 'lift', 'wedding'] as const
export type Activity = Job | 'tape'

/** The last tape unlocks a portable receiver. It shares the car's tuning
 * but can be switched off on foot without losing the previous preset. */
export class Receiver {
  private channel: Preset = 'plan'
  private previous: Preset = 'plan'
  private unlocked = false
  private cursor = 0
  private next = 0
  private pending?: { job: Job; at: number }

  get listening() {
    return this.channel === 'pirate'
  }

  get station() {
    return stations[this.channel]
  }

  mix(driving: boolean, party: boolean, portable = false): Mix | 'plan' {
    if (party) return 'hora'
    if (this.listening) return 'pirate'
    if (!driving) return portable ? 'plan' : 'city'
    return this.channel
  }

  unlock(now: number, earned: boolean, tune: boolean) {
    this.unlocked = earned
    if (!earned) {
      if (this.listening) this.channel = this.previous
      this.cursor = 0
    } else if (tune) {
      if (!this.listening) this.previous = this.channel
      this.channel = 'pirate'
      this.cursor = 0
      this.next = now + 0.94
    }
  }

  cycle(now: number, onFoot: boolean, plan = false) {
    if (onFoot) {
      if (!this.unlocked) return stations.silent
      if (this.listening) {
        this.channel = this.previous
        return stations.silent
      }
      this.previous = this.channel
      this.channel = 'pirate'
    } else if (plan) {
      this.channel = 'plan'
    } else {
      if (!this.listening) this.previous = this.channel
      const count = this.unlocked ? dial.length : dial.length - 1
      this.channel = dial[(dial.indexOf(this.channel) + 1) % count]
    }
    if (this.listening) this.next = now + 0.63
    return this.station
  }

  report(job: Job, now: number) {
    this.pending = { job, at: now + 0.72 }
  }

  reset() {
    this.pending = undefined
  }

  /** Called only when the speech channel is clear. Late results expire so
   * the DJ never congratulates the player after an unrelated cutscene. */
  select(now: number): keyof typeof scripts | undefined {
    if (this.pending) {
      const { at, job } = this.pending
      if (now < at) return
      this.pending = undefined
      if (now < at + 12) {
        this.next = Math.max(this.next, now + 14)
        return job
      }
    }
    if (!this.listening || now < this.next) return
    // Twelve bars at 120 BPM. Keep the eight transmissions in narrative order.
    this.next = now + 24
    return program[this.cursor++ % program.length]
  }
}

/** One typebar hits the platen and springs back within 80 ms. The carriage
 * return rings a metal bell while the ratchet travels back across the page. */
export function typewriter(f: Field, now: number, newline: boolean) {
  const pan = Math.random() * 0.26 - 0.13
  const pitch = 0.91 + Math.random() * 0.18
  f.burst(now, 3190 * pitch, 0.028, 0.24, pan, f.space, 0.001)
  f.note('sine', now + 0.003, 324 * pitch, 0.049, 0.115, pan, 0.65, 0.001)
  f.shot('unlatch', now + 0.017, 0.14, pan, 1.76 * pitch, f.space, 0.062)
  f.burst(now + 0.043, 1530 * pitch, 0.037, 0.17, -pan, f.space, 0.001)
  if (!newline) return
  for (const [frequency, level] of [
    [1525, 0.097],
    [1532, 0.042],
    [3857, 0.024],
  ]) {
    f.note('sine', now + 0.049, frequency, 0.93, level, 0.21, 1, 0.002)
  }
  for (let i = 0; i < 7; i++) {
    const t = now + 0.128 + i * 0.021
    f.burst(t, 1820 + 130 * i, 0.035, 0.123, 0.27 - i * 0.09, f.space, 0.001)
  }
  f.shot('frame', now + 0.278, 0.25, -0.27, 1.63, f.space, 0.125)
}

/** Small mechanical signatures for the press, switchgear, tape deck and meter.
 * The vocal tag can wait for dialogue to finish. These hit on the action. */
export function activitySound(f: Field, kind: Activity, now: number) {
  if (kind === 'press') {
    for (let i = 0; i < 3; i++) {
      const at = now + i * 0.144
      f.burst(at, 2360, 0.14, 0.24, -0.22, f.space, 0.061)
      f.shot('frame', at + 0.06, 0.41, 0.17, 1.7 - i * 0.22, f.space, 0.12)
      f.shot('unlatch', at + 0.09, 0.19, 0.12, 1.66, f.space, 0.082)
    }
  } else if (kind === 'power') {
    f.shot('slam', now, 0.45, -0.11, 0.76)
    f.burst(now + 0.063, 3130, 0.21, 0.46, 0.24)
    for (let i = 0; i < 3; i++) {
      f.note('triangle', now + 0.11 * i, 50 * (i + 1), 1.1, 0.13, 0.33 - i * 0.33, 2, 0.18)
    }
  } else if (kind === 'taxi') {
    for (let i = 0; i < 4; i++) f.shot('unlatch', now + i * 0.058, 0.23, -0.18, 1.7, f.space, 0.048)
    f.shot('bell', now + 0.23, 0.25, 0.23, 1.47, f.space, 0.75)
  } else if (kind === 'rally') {
    for (const [i, pitch] of [1, 1.25, 1.5, 2].entries()) {
      f.shot('darbuka', now + i * 0.097, 0.25, -0.26, 1.44 / pitch)
      f.note('triangle', now + i * 0.097, 293.66 * pitch, 0.4, 0.1, 0.24, 1, 0.016)
    }
  } else {
    f.shot('unlatch', now, 0.41, -0.28, 1.4, f.space, 0.16)
    f.burst(now + 0.083, 2880, 0.56, 0.15, 0.13, f.space, 0.07)
    f.note('sine', now + 0.09, 471, 0.38, 0.05, 0.21, kind === 'video' ? 0.36 : 3.2, 0.042)
    f.shot('door', now + 0.36, 0.21, 0.21, 1.8, f.space, 0.16)
    if (kind === 'video') f.note('sine', now + 0.4, 983, 0.32, 0.065, 0, 1, 0.017)
  }
}
