import { district } from '../world.ts'
import type { Field } from './field.ts'
import type { Surroundings } from './foley.ts'
import type notices from './bulletins.json'

type Bulletin = keyof typeof notices
const neighbourhoods: Record<string, Bulletin | undefined> = {
  Cotroceni: 'water',
  'Gara de Nord': 'train',
  Obor: 'market',
  'Piața Victoriei': 'protest',
}
const rotation = ['queue', 'pa1', 'pa2', 'pa3'] as const
const cars: Record<number, Bulletin | undefined> = {
  16: 'sport',
  17: 'russian',
  18: 'french',
  19: 'delegation',
  20: 'indicator',
  21: 'tractor',
}

/** Audio clock in seconds. A reaction can replace a scheduled bulletin, but
 * never queues behind a conversation to play after the moment has passed. */
export class Announcer {
  private scheduled = 0
  private eligible = 0
  private cursor = 0
  private lastHorn = -10
  private lastDamage = -10
  private vehicle = -1
  private boarded = 0
  private condition = 100
  private recent = new Map<Bulletin, number>()

  horn(now: number) {
    this.lastHorn = now
  }

  defer(now: number) {
    this.eligible = now + 14
    this.scheduled = now + 29 + Math.random() * 12
    this.discardReactions()
  }

  discardReactions() {
    this.lastHorn = this.lastDamage = -10
    this.vehicle = -1
  }

  select(now: number, scene: Surroundings, driving: boolean, speed: number, stars: number) {
    if (!this.scheduled) this.defer(now - 9)
    const vehicle = driving ? (scene.vehicle ?? 0) : -1
    const condition = scene.integrity ?? 100
    if (this.vehicle !== vehicle) this.boarded = now
    if (driving && vehicle === this.vehicle && this.condition - condition > 8) this.lastDamage = now
    this.condition = condition
    this.vehicle = vehicle
    if (now < this.eligible) return
    const fresh = (id: Bulletin) => now >= (this.recent.get(id) ?? 0)
    let id: Bulletin | undefined
    const car = cars[vehicle]
    if (stars < 3) {
      if (driving && now - this.lastDamage > 1.4 && now - this.lastDamage < 5 && fresh('collision'))
        id = 'collision'
      else if (driving && now - this.lastHorn > 0.95 && now - this.lastHorn < 4 && fresh('petition'))
        id = 'petition'
      else if (car && fresh(car) && (this.scheduled <= now || now - this.boarded > 4)) id = car
      else if (driving && speed > 22 && fresh('speeding')) id = 'speeding'
    }
    if (!id && now < this.scheduled) return
    this.eligible = now + 18 + Math.random() * 6
    this.scheduled = now + 36 + Math.random() * 14
    if (driving && stars >= 3) return 'pa4'
    if (!id) {
      const local = neighbourhoods[district(scene.player)]
      if (vehicle === 13 && fresh('municipal')) id = 'municipal'
      else if (vehicle === 11 && fresh('lost')) id = 'lost'
      else if (!driving && speed > 5.2 && fresh('runner')) id = 'runner'
      else if (driving && Math.abs(speed) < 1.2 && fresh('parking')) id = 'parking'
      else if (local && fresh(local)) id = local
    }
    if (!id) return rotation[this.cursor++ % rotation.length]
    this.recent.set(id, now + 155)
    return id
  }
}

/** An oscillator-only, four-note news call. The rising fifth overshoots
 * the octave by a semitone. A low octave lands with the picture cut. */
export function ident(f: Field, at: number) {
  const out = f.voice
  f.burst(at, 2900, 0.12, 0.19, -0.22, out)
  f.note('sine', at, 1560, 0.14, 0.088, 0.25, 0.42, 0.006, out)
  for (const [offset, hz, duration, pan] of [
    [0.038, 293.66, 0.16, -0.24],
    [0.204, 440, 0.16, 0.24],
    [0.37, 622.25, 0.238, -0.12],
    [0.623, 587.33, 0.72, 0.07],
  ]) {
    const t = at + offset
    f.note('triangle', t, hz, duration, 0.126, pan, 1, 0.013, out, true)
    f.note('sine', t, hz * 2.003, duration * 0.83, 0.058, -pan, 1, 0.007, out, true)
    f.note('sine', t + 0.088, hz, duration * 0.74, 0.046, -pan, 0.998, 0.026, out)
  }
  f.burst(at + 0.36, 840, 0.46, 0.16, 0, out, 0.25)
  f.note('sine', at + 0.622, 151, 0.85, 0.19, 0, 0.485, 0.005, out)
  f.note('triangle', at + 0.622, 146.83, 0.78, 0.082, 0, 1, 0.016, out, true)
}
