import type { WaterSport } from '../audio.ts'
import { wreckHull } from '../city/litoral/hulls.ts'
import { swell, swimmerAt } from '../litoral/waters.ts'
import { EquipmentSounds } from './equipment.ts'
import type { Field, Loop } from './field.ts'
import { waterTake, type WaterTake } from './water-sounds.ts'

type Spot = { x: number; z: number; yaw?: number }
const unit = (n: number) => Math.max(0, Math.min(1, n))
const scatter = (amount: number) => amount * (Math.random() * 2 - 1)
const cooldown = { pushboat: 0.75, landboat: 0.51, buoy: 0.36, lifeguard: 1.65 }
type Contact = keyof typeof cooldown
const strength: Record<WaterTake, number> = {
  pushboat: 0.49,
  buoy: 0.284,
  lap: 0.26,
  hand: 0.345,
  blade: 0.337,
  sweep: 0.35,
  lift: 0.275,
  air: 0.154,
  timber: 0.27,
  plate: 0.398,
  landboat: 0.414,
  lifeguard: 0.148,
}

export function wreckPan(p: Spot, yaw: number) {
  // Reflect from the stretch of plate alongside us, even at the bow or
  // stern. The ship is much longer than the range of its reflection.
  const { c, s, profile } = wreckHull
  const dx = wreckHull.x - p.x,
    dz = wreckHull.z - p.z
  const u = Math.max(profile[0][0], Math.min(profile[profile.length - 1][0], dz * s - dx * c))
  const x = dx + u * c,
    z = dz - u * s
  return (x * Math.cos(yaw) - z * Math.sin(yaw)) / Math.max(9, Math.hypot(x, z))
}

/** The close sounds have no street reflection. Near the Evanghelia the
 * actual strokes and wake bounce once off the side of the ship. */
export class WaterAudio {
  private bank: EquipmentSounds<WaterTake>
  private wake: Loop
  private water: BiquadFilterNode
  private side: StereoPannerNode
  private echo: DelayNode
  private send: AudioParam
  private active = new Set<{ source: AudioBufferSourceNode; gain: AudioParam }>()
  private last: Record<Contact, number> = { pushboat: -2, landboat: -2, buoy: -2, lifeguard: -2 }
  private kind?: WaterSport['kind']
  private interrupted?: WaterSport['kind']
  private phase = 0
  private pulling = false
  private nextLap = 0
  private nextWood = 0
  private nextPlate = 0
  private nextBreath = 0
  private port = 1

  constructor(private f: Field) {
    const { ctx } = f
    const dry = ctx.createBiquadFilter()
    dry.type = 'highpass'
    dry.frequency.value = 49
    dry.Q.value = -3
    dry.connect(f.street)
    this.bank = new EquipmentSounds(f, waterTake, strength, dry)
    this.water = ctx.createBiquadFilter()
    this.water.Q.value = -2
    this.water.connect(dry)
    this.wake = f.loop('summerSea', this.water)
    this.echo = ctx.createDelay(0.18)
    this.echo.delayTime.value = 0.091
    dry.connect(this.echo)
    const plate = ctx.createBiquadFilter()
    plate.frequency.value = 1750
    plate.Q.value = 2
    this.echo.connect(plate)
    this.side = ctx.createStereoPanner()
    plate.connect(this.side)
    const reflection = f.bus(f.street, 0)
    this.side.connect(reflection)
    this.send = reflection.gain
  }

  private take(kind: WaterTake, at: number, level: number, pan: number, rate: number, distance = 0) {
    const voice = this.bank.play(kind, at, level, pan, distance, rate)
    this.active.add(voice)
    voice.source.onended = () => this.active.delete(voice)
  }

  play(kind: Contact, at: number, level: number, pan: number, distance: number) {
    if (this.f.ctx.state !== 'running' || at - this.last[kind] < cooldown[kind]) return
    this.last[kind] = at
    this.take(kind, at, level, pan, 1 + scatter(kind === 'pushboat' ? 0.07 : 0.023), distance)
  }

  pause() {
    if (!this.kind && !this.active.size) return
    const now = this.f.ctx.currentTime
    this.interrupted = this.pulling ? this.kind : undefined
    this.kind = undefined
    this.wake(0, 1, 0, 0.012)
    this.send.setTargetAtTime(0, now, 0.009)
    for (const voice of this.active) {
      voice.gain.setTargetAtTime(0, now, 0.006)
      voice.source.stop(now + 0.04)
    }
    this.active.clear()
  }

  update(sport: WaterSport | undefined, player: Spot, yaw: number, time: number) {
    const now = this.f.ctx.currentTime
    if (!sport) {
      this.interrupted = undefined
      if (this.kind) {
        this.kind = undefined
        this.wake(0, 1, 0, 0.085)
        this.send.setTargetAtTime(0, now, 0.04)
      }
      return
    }
    const boat = sport.kind === 'boat'
    const flow = unit(Math.abs(sport.speed) / (boat ? 5.2 : 2.66))
    const pull = unit(sport.effort)
    const shadow = unit(sport.wreck)
    const position = sport.phase - Math.floor(sport.phase)
    const changed = this.kind !== sport.kind
    if (changed) {
      this.kind = sport.kind
      this.pulling = this.interrupted === sport.kind
      this.interrupted = undefined
      this.nextLap = now + 0.23
      this.nextWood = now + 2.3
      this.nextBreath = now
    }

    // Sample animation crossings. Discard a backwards scrub or a whole
    // missed stroke to prevent a burst of catch-up sounds.
    const previous = this.phase
    const wrapped = position < previous
    const delta = position - previous + Number(wrapped)
    this.phase = position
    const crossed = (point: number) =>
      !changed &&
      delta <= 0.5 &&
      (wrapped ? previous < point || position >= point : previous < point && position >= point)
    const at = now + 0.004
    const side = shadow ? wreckPan(player, yaw) : 0
    this.send.setTargetAtTime(0.43 * shadow, now, 0.14)
    if (shadow > 0) {
      this.echo.delayTime.setTargetAtTime(0.029 + 0.097 * (1 - shadow), now, 0.18)
      this.side.pan.setTargetAtTime(side * 0.91, now, 0.084)
      if (shadow > 0.29 && now >= this.nextPlate) {
        this.take('plate', at, Math.sqrt(shadow), 0.85 * side, 1 + scatter(0.11))
        this.nextPlate = now + 8.8 + scatter(2.4)
      }
    }
    // A stroke stops with the hands. The wash follows residual momentum
    // and falls into the lee of the ship before the next blade goes in.
    const crest = unit(swell(player.x, player.z, time, swimmerAt(player) !== 'lake') / 0.63)
    this.water.frequency.setTargetAtTime((1150 + 1480 * crest + 4200 * flow) * (1 - 0.73 * shadow), now, 0.113)
    this.wake(
      (0.043 + 0.139 * crest + 0.2 * flow) * (1 - 0.4 * shadow),
      0.617 + 0.54 * flow,
      -0.33 * side * shadow,
      0.12
    )
    if (now >= this.nextLap) {
      this.port *= -1
      this.take(
        'lap',
        at,
        (0.36 + 0.35 * crest + 0.33 * flow) * (1 + scatter(0.25)),
        this.port * 0.66,
        0.86 + scatter(0.26)
      )
      this.nextLap = now + (1.36 + scatter(0.63)) / (1 + flow)
    }
    if (boat && now >= this.nextWood) {
      this.take('timber', at, 0.62 + 0.38 * pull, scatter(0.41), 1 + scatter(0.17))
      this.nextWood = now + 4.65 + scatter(1.65)
    }
    const first = !this.pulling
    this.pulling = pull >= 0.08
    if (!this.pulling) return

    const level = Math.max(first ? 0.57 : 0, Math.sqrt(pull)) * (sport.fast ? 1 : 0.86)
    const tempo = (sport.fast ? 1.15 : 0.92) + scatter(0.06)
    const catchNow = crossed(0) || (first && position < 0.14)
    const spread = Math.cos((player.yaw ?? yaw) - yaw)
    if (boat) {
      const lift = crossed(0.46)
      if (catchNow || lift) {
        const stroke = lift ? 'lift' : 'blade'
        this.take(stroke, at, level, -0.74 * spread, tempo)
        this.take(stroke, at + 0.013 + scatter(0.006), 0.94 * level, 0.74 * spread, tempo * 1.07)
      }
      return
    }

    if (sport.fast) {
      if (catchNow || crossed(0.5)) this.take('hand', at, level, (catchNow ? 0.58 : -0.58) * spread, tempo)
    } else if (catchNow) {
      this.take('sweep', at, level, -0.38 * spread, tempo)
      this.take('sweep', at + 0.037, 0.94 * level, 0.38 * spread, tempo * 1.083)
    }
    if (now >= this.nextBreath && crossed(sport.fast ? 0.72 : 0.39)) {
      this.take('air', at, level, sport.fast ? 0.16 * spread : 0, tempo)
      this.nextBreath = now + 1.23
    }
  }
}
