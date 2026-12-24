import { valley } from '../borgo.ts'
import { axeStroke, landing } from '../borgo/folk.ts'
import { horseStride, type Cart } from '../borgo/carter.ts'
import { chopping, ewes, sheepfold } from '../borgo/sites.ts'
import { borgoElevation, stream } from '../borgo/terrain.ts'
import { canopy } from '../borgo/wood.ts'
import { distance, type Point } from '../world.ts'
import type { Field, Loop } from './field.ts'
import { Track } from './mountain/track.ts'

const unit = (t: number) => Math.max(0, Math.min(1, t))
/** The loudest reach of the brook: the drop under the castle rock. */
const fall = stream.at(26)

/** Wind in the beeches, the brook, sheep bells, an axe far off and very few
 * birds. Created the first time the listener enters the Bârgău corner. */
export class BorgoAudio {
  private wind: Loop
  private brook: Loop
  private spray: Loop
  private calls: Track
  private here = false
  private birds = 0
  private bells = 0
  private bark = 0
  private stroke = 0
  private hooves = 0
  private howl = 0

  constructor(private f: Field) {
    this.wind = f.loop('passWind', f.outside)
    this.brook = f.loop('water', f.outside)
    this.spray = f.loop('passFalls', f.outside)
    this.calls = new Track(f, f.outside)
  }

  pause() {
    if (!this.here) return
    this.here = false
    this.calls.stop()
    for (const sound of [this.wind, this.brook, this.spray]) sound(0, 1, 0, 0.05)
  }

  /** `time` is street time: the axe is heard as the blade lands. `cart` is
   * the nearest horse on the move, if any. */
  update(p: Point, yaw: number, hour: number, time: number, cart?: Cart) {
    const f = this.f,
      now = f.ctx.currentTime
    if (!this.here) {
      this.here = true
      void f.prepareMountain()
      this.birds = now + 3
      this.howl = now + 25
    }
    const deep = valley(p),
      y = borgoElevation(p.x, p.z)
    const dark = hour >= 17.6 || hour < 6.2
    const right = Math.cos(yaw),
      front = -Math.sin(yaw)
    const listen = (at: Point, reach: number, rise = 0) => {
      const dx = at.x - p.x,
        dz = at.z - p.z
      const d = Math.hypot(dx, dz, rise)
      return { gain: unit(1 - d / reach) ** 1.4 * deep, pan: (0.86 * (dx * right + dz * front)) / Math.max(2, d) }
    }
    // The wood hushes the wind down on the road and roars at the crest.
    const gust = Math.sin(0.53 * now) + 0.5 * Math.sin(now * 1.37 + 1)
    const open = 1 - 0.45 * canopy(p.x, p.z)
    const wind = (0.034 + 0.1 * unit(y / 70)) * open * (dark ? 1.3 : 1)
    this.wind(wind * deep * (1 + 0.2 * gust), 0.68 + 0.16 * unit(y / 70) + 0.012 * gust, 0.4 * Math.sin(yaw), 0.3)

    const near = stream.nearest(p.x, p.z)
    const brook = listen(near, 46, near.y - y)
    this.brook(0.24 * brook.gain, 0.92, brook.pan, 0.22)
    const drop = listen(fall, 120, fall.y - y)
    this.spray(0.2 * drop.gain, 1.12, drop.pan, 0.22)

    if (deep < 0.6) return
    if (now > this.birds) {
      const pan = (Math.random() > 0.5 ? 1 : -1) * (0.3 + 0.5 * Math.random())
      if (!dark) this.calls.shot(y > 48 ? 'passHawk' : 'passThrush', 0.07, pan, 0.86 + 0.16 * Math.random())
      this.birds = now + 11 + Math.random() * 16
    }
    const flock = listen(ewes, 74)
    if (flock.gain && now > this.bells) {
      this.calls.shot('passBell', 0.2 * flock.gain, flock.pan, 0.8 + 0.4 * Math.random())
      if (Math.random() < 0.5) this.calls.shot('passBell', 0.1 * flock.gain, flock.pan * 0.7, 1.24, 0.37)
      this.bells = now + (dark ? 5 : 1.8) + Math.random() * 4
    }
    const dog = listen(sheepfold, 52)
    if (dog.gain && now > this.bark) {
      this.calls.shot('dogYard', 0.34 * dog.gain, dog.pan, 0.86)
      this.bark = now + 9 + Math.random() * 14
    }
    const wood = listen(chopping, 170)
    const stroke = axeStroke(time)
    if (wood.gain && this.stroke < landing && stroke >= landing && distance(p, chopping) > 4.8) {
      this.calls.shot('gear_timber', 0.42 * wood.gain, wood.pan, 0.82 + 0.05 * Math.random())
      // The far wall of the valley answers half a second later.
      this.calls.shot('gear_timber', 0.13 * wood.gain, -wood.pan * 0.6, 0.76, 0.52)
    }
    this.stroke = stroke
    if (cart) {
      const horse = listen(cart, 42)
      // Four hooves to a stride, and only every other one lands on asphalt.
      const beat = Math.floor((cart.travelled / horseStride) * 4)
      if (horse.gain && beat !== this.hooves)
        this.calls.shot('fxKnock', (beat % 2 ? 0.1 : 0.17) * horse.gain, horse.pan, 1.5 + 0.13 * (beat % 3))
      this.hooves = beat
    }
    if (dark && now > this.howl) {
      const pan = Math.random() * 1.4 - 0.7
      const pitch = 372 + 50 * Math.random()
      f.note('sine', now + 0.02, pitch, 3.4, 0.017, pan, 1.28, 0.9, f.outside, true)
      f.note('triangle', now + 0.9, pitch * 1.19, 3.1, 0.006, -pan, 1.12, 1.1, f.outside, true)
      this.howl = now + 48 + Math.random() * 60
    }
  }
}
