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
const rotation = ['queue', 'pa1', 'pa2', 'pa3', 'pa0'] as const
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

  opening(now: number) {
    this.recent.set('water', now + 155)
    return 'water' as const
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

export function ident(f: Field, at: number) {
  f.shot('news', at, 0.49, 0, 1, f.voice)
}
