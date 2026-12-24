import type { Crash, Struck } from '../dynamics/contract.ts'
import type { Condition } from '../models/vehicles/wreckage.ts'
import type { Field, Loop } from './field.ts'

const clamp = (x: number) => Math.max(0, Math.min(1, x))

/** Metal kept against a wall or another car, as opposed to a blow. */
export const rubs = (c: Pick<Crash, 'closing' | 'sliding'>) => c.closing < 1.5 && Math.abs(c.sliding) > 1.5
/** 0 to 1: a nudge in a car park, up to 60 km/h into a wall. */
export const violence = (energy: number) => clamp(Math.sqrt(Math.max(0, energy)) / 380)

const ringing: Partial<Record<Struck, number[]>> = {
  rail: [312, 743, 1290],
  pole: [187, 522, 1015],
  truck: [143, 391],
}
/** One blow, in the order a body gives way: the mass arrives, the sheet metal
 * folds in several steps, the glass lets go, then loose parts settle. The
 * loudest instant stays below 1.75 times `level`, within reach of the limiter. */
export function crashSound(
  f: Field,
  { struck, energy, sliding }: Pick<Crash, 'struck' | 'energy' | 'sliding'>,
  at: number,
  level: number,
  pan: number,
  room: AudioNode = f.space,
  random = Math.random
) {
  const force = violence(energy)
  const vary = (range: number) => 1 + (random() * 2 - 1) * range
  const pitch = vary(0.09) * (struck === 'truck' ? 0.8 : 1)
  const side = (offset: number) => Math.max(-1, Math.min(1, pan * 0.75 + offset * 0.25))
  const noise = (time: number, hz: number, amount: number, decay: number, offset = 0) =>
    f.burst(at + time, hz * pitch, decay, level * amount, side(offset), room, 0.002)

  // Mass. Felt in the seat more than heard.
  f.note(
    'sine',
    at,
    (104 - 42 * force) * pitch,
    0.16 + 0.24 * force,
    level * (0.18 + 0.14 * force),
    pan,
    0.42,
    0.002,
    room
  )
  if (struck === 'kerb') {
    f.shot('bump', at, level * 0.6, pan, 0.74 * pitch, room)
    noise(0.012, 420, 0.4, 0.09)
    return
  }
  noise(0, struck === 'wall' || struck === 'rock' ? 640 : 980, 0.15 + 0.07 * force, 0.07 + 0.1 * force)

  // Steel folds in steps, slower the deeper it goes.
  if (force > 0.1)
    f.shot(
      force > 0.52 ? 'smash' : 'crumple',
      at,
      level * (0.4 + 0.18 * force),
      pan,
      (1.12 - 0.3 * force) * pitch,
      room
    )
  else f.shot(struck === 'tree' ? 'bump' : 'clang', at, level * 0.34, pan, 0.78 * pitch, room)
  const folds = Math.round(1 + 4 * force)
  let t = 0.018
  for (let i = 0; i < folds; i++) {
    noise(t, 1750 - 260 * i, 0.13 - 0.02 * i, 0.05 + 0.02 * i, i % 2 ? 0.7 : -0.7)
    t += 0.022 + 0.017 * i * vary(0.4)
  }

  if (struck === 'tree') {
    f.shot('frame', at + 0.006, level * 0.16, pan, 0.88 * pitch, room)
    noise(0.05, 3900, 0.12, 0.7, -0.5)
  } else if (struck === 'wall' || struck === 'rock') {
    noise(0.01, 330, 0.14, 0.3)
    if (force > 0.2) f.shot('fxGravel', at + 0.13, level * 0.4, side(0.5), 0.8 * pitch, room)
  }
  for (const [i, hz] of (ringing[struck] ?? []).entries())
    f.note('triangle', at + 0.003, hz * pitch, 0.5 - 0.1 * i, level * (0.07 - 0.018 * i), pan, 0.995, 0.002, room)

  if (force > 0.36) {
    f.shot('glass', at + 0.035, level * 0.22 * force, side(-0.6), 1.05 * pitch, room)
    f.shot('shards', at + 0.31, level * 0.4 * force, side(0.8), pitch, room)
  }
  if (Math.abs(sliding) > 4)
    f.shot('scrape', at + 0.05, level * 0.13 * clamp(Math.abs(sliding) / 14), pan, 0.82 * pitch, room)
  // A hub cap, a bumper iron and whatever was in the boot.
  if (force > 0.2) {
    const clatter = ['clang', 'door', 'unlatch', 'clang'] as const
    let wait = 0.24 + 0.1 * random()
    for (let i = 0; i < Math.round(force * 4); i++) {
      f.shot(
        clatter[i],
        at + wait,
        level * (0.2 - 0.035 * i),
        side(i % 2 ? 1 : -1),
        (0.62 + 0.5 * random()) * pitch,
        room
      )
      wait += 0.13 + 0.16 * random()
    }
  }
}

/** What the player's own wreck keeps saying: metal along a wall, a bumper on
 * the road, a rim without its tyre, a radiator boiling over. */
export class WreckSound {
  private wall: Loop
  private drag: Loop
  private flap: Loop
  private rubbed = 0
  private heard = 0
  private side = 0
  private hissAt = 0
  private coughAt = 0
  constructor(
    private f: Field,
    to: AudioNode
  ) {
    this.wall = f.loop('scrape', to)
    this.drag = f.loop('scrape', to)
    this.flap = f.loop('streetTires', to)
  }
  /** One of the ten or so reports a second while a body rubs. */
  rub(strength: number, pan: number) {
    this.rubbed = clamp(strength)
    this.side = pan
    this.heard = this.f.ctx.currentTime
  }
  update(driving: boolean, speed: number, load: number, running: boolean, c?: Condition) {
    const now = this.f.ctx.currentTime,
      v = Math.abs(speed)
    const contact = now - this.heard < 0.17 ? this.rubbed : 0
    this.wall(contact * 0.42, 0.62 + 0.025 * v, this.side, contact ? 0.02 : 0.05)
    const rolling = driving ? clamp(v / 14) : 0
    const hanging = c ? Math.max(...c.bumpers.map((b) => (b.gone ? 0 : clamp((b.loose - 0.7) * 4)))) : 0
    const rims = c ? c.wheels.filter((w) => w.flat).length : 0
    this.drag(rolling * Math.min(0.3, hanging * 0.2 + rims * 0.09), 0.44 + 0.018 * v, -0.12)
    this.flap(rolling * Math.min(0.3, rims * 0.2), 0.42 + 0.012 * v, 0.1)
    if (!driving || !c) return
    if (c.coolant > 0.1 && running && now >= this.hissAt) {
      this.f.shot('fxSteam', now, 0.11 * Math.sqrt(c.coolant), 0, 0.92 + 0.16 * Math.random(), this.f.space)
      this.hissAt = now + 1.25
    }
    // The pipe has come off its silencer.
    if (c.exhaust > 0.2 && running && now >= this.coughAt) {
      this.f.note(
        'sawtooth',
        now,
        47 + 1.6 * v,
        0.085,
        0.045 * c.exhaust * (0.4 + load),
        0.05,
        0.8,
        0.004,
        this.f.street
      )
      this.coughAt = now + 0.09 + 0.05 * Math.random()
    }
  }
}
