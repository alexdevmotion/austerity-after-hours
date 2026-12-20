import type { Field, Loop } from './field.ts'
import type { Surroundings } from './foley.ts'

type Patrol = NonNullable<Surroundings['patrols']>[number]
type Pan = (source: Patrol, distance: number) => number
const range = 96

class Channel {
  private voice?: Loop
  private local?: Loop
  private localLevel = 0
  private source?: Patrol
  private previous = 0

  constructor(
    private f: Field,
    private van: boolean
  ) {}

  // The roof speaker stays centred, independent of pursuing units.
  onboard(volume: number) {
    if (this.localLevel === volume || !this.f.ready) return
    this.localLevel = volume
    this.local ??= this.f.loop(this.van ? 'sirenVan' : 'sirenCar', this.f.outside)
    this.local(volume * (this.van ? 0.077 : 0.065), 0.96, 0, 0.055)
  }

  update(dt: number, unit: Patrol | undefined, distance: number, volume: number, pan: Pan) {
    if (!unit) {
      if (this.source) this.voice?.(0, 1, 0, 0.065)
      this.source = undefined
      return
    }
    this.voice ??= this.f.loop(this.van ? 'sirenVan' : 'sirenCar', this.f.outside)
    const radial = unit === this.source && dt > 0 ? (distance - this.previous) / dt : 0
    const doppler = Math.min(1.13, Math.max(0.885, 343 / (343 + Math.max(-55, radial))))
    const falloff = (1 - distance / range) ** 2 / (1 + (distance / 38) ** 2)
    this.voice((this.van ? 0.103 : 0.094) * volume * falloff, doppler, pan(unit, distance), 0.085)
    this.previous = distance
    this.source = unit
  }
}

/** Two spatial channels keep the pursuit legible even when several cars
 * surround the player. Civilian 1300s never inherit a police siren. */
export class Dispatch {
  private car: Channel
  private van: Channel
  constructor(f: Field) {
    this.car = new Channel(f, false)
    this.van = new Channel(f, true)
  }

  update(dt: number, scene: Surroundings | undefined, stars: number, damp: number, pan: Pan) {
    let car: Patrol | undefined, van: Patrol | undefined
    let carDistance = range,
      vanDistance = range
    if (scene && !scene.indoors && stars > 0) {
      for (const unit of scene.patrols ?? scene.traffic ?? []) {
        if (unit.active === false || (unit.hp ?? 100) <= 0) continue
        const distance = Math.hypot(unit.x - scene.player.x, unit.z - scene.player.z)
        if (scene.patrols && unit.kind === 'car' && unit.style === 8 && distance < carDistance) {
          car = unit
          carDistance = distance
        } else if (unit.kind === 'van' && stars >= 3 && distance < vanDistance) {
          van = unit
          vanDistance = distance
        }
      }
    }
    this.car.onboard(scene?.siren === 'cruiser' ? damp : 0)
    this.van.onboard(scene?.siren === 'van' ? damp : 0)
    const level = damp * (scene?.searching ? 0.28 : 1) * (car && van ? 0.81 : 1) * (scene?.siren ? 0.7 : 1)
    this.car.update(dt, car, carDistance, level, pan)
    this.van.update(dt, van, vanDistance, level, pan)
  }
}
