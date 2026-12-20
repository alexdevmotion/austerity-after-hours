import type { Field } from './field.ts'
import type { Mix } from './score.ts'
import type scripts from './airwaves.json'
import type { Job } from '../plan/districts.ts'
import { recorderStation } from './recorder.ts'

const stations = {
  plan: 'Radio Plan',
  avenue: recorderStation,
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
  f.shot('fxKey', now, 0.32, pan, pitch, f.space, 0.076)
  if (newline) f.shot('fxLever', now + 0.052, 0.41, -0.12, 1, f.space, 0.91)
}

const effects = {
  press: 'fxPress',
  power: 'fxPower',
  taxi: 'fxMeter',
  rally: 'fxFinish',
  video: 'fxVhs',
  tape: 'fxCassette',
} as const

/** The DJ waits until dialogue finishes. The mechanism responds immediately. */
export function activitySound(f: Field, kind: Activity, now: number) {
  f.shot(effects[kind], now, 0.44, -0.08)
}
