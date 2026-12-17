import type { Field, Loop } from './field.ts'
import type { Surroundings } from './foley.ts'

type Patrol = NonNullable<Surroundings['patrols']>[number]
type Pan = (source: Patrol, distance: number) => number
const range = 96
const fade = (x: number) => Math.min(1, Math.max(0, x))

/** Render the calls only once. The Dacia has two short alternating pitches.
 * The Ministry van winds up and down slowly, with a second, slightly flat bell. */
export function siren(ctx: AudioContext, van: boolean) {
  const rate = 16000
  const seconds = van ? 3.78 : 2.92
  const buffer = ctx.createBuffer(1, Math.round(seconds * rate), rate)
  const out = buffer.getChannelData(0)
  const tau = 2 * Math.PI
  let phase = 0
  for (let i = 0; i < out.length; i++) {
    const time = i / rate
    const step = time / 0.53
    const beat = step % 1
    const frequency = van
      ? 348 + 225 * (0.5 - 0.5 * Math.cos((tau * time) / 2.93))
      : (Math.floor(step) % 2 ? 648 : 485) * (1 - 0.045 * Math.exp(-beat * 18))
    phase += (tau * frequency) / rate
    const envelope = van
      ? fade(time / 0.18) * fade((3.2 - time) / 0.53)
      : fade(beat / 0.09) * fade((1 - beat) / 0.23) * fade((4 - step) * 4)
    const core = Math.sin(phase) + 0.27 * Math.sin(phase * 2) + 0.085 * Math.sin(phase * 3)
    const bell = van ? 0.21 * Math.sin(phase * 0.996) : 0.09 * Math.sin(phase * 2.007)
    out[i] = envelope * (core + bell) * 0.76
  }
  return buffer
}

class Channel {
  private voice?: Loop
  private local?: Loop
  private localLevel = 0
  private call?: AudioBuffer
  private source?: Patrol
  private previous = 0

  constructor(
    private f: Field,
    private van: boolean
  ) {}

  // The roof speaker stays centred, independent of pursuing units.
  onboard(volume: number) {
    if (this.localLevel === volume) return
    this.localLevel = volume
    this.local ??= this.f.loop((this.call ??= siren(this.f.ctx, this.van)), this.f.outside)
    this.local(volume * (this.van ? 0.077 : 0.065), 0.96, 0, 0.055)
  }

  update(dt: number, unit: Patrol | undefined, distance: number, volume: number, pan: Pan) {
    if (!unit) {
      if (this.source) this.voice?.(0, 1, 0, 0.065)
      this.source = undefined
      return
    }
    this.voice ??= this.f.loop((this.call ??= siren(this.f.ctx, this.van)), this.f.outside)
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
