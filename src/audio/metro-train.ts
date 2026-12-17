import { clamp } from '../world.ts'
import { trainBogie, trainCars, trainPitch, trainWheelbase } from '../city/metro/train-layout.ts'
import type { Field, Loop } from './field.ts'
import type { MetroTrainSound } from './metro.ts'

const unit = (value: number) => clamp(value, 0, 1)
const contacts = [0.6, 4.5, 9.2, 15.1]
const bogies = [-trainBogie, trainBogie]
const axles = [-trainWheelbase / 2, trainWheelbase / 2]
const front = trainCars[0].z - trainPitch / 2
const rear = trainCars[trainCars.length - 1].z + trainPitch / 2

/** A channel follows one track. On the platform the four coaches pass
 * the listener. In the coach the closest wheelsets pass joints in the rail.
 * Keep numeric history because the simulation may reuse a train object. */
export class AradTrain {
  private converter: Loop
  private motor: Loop
  private rail: Loop
  private shoe: Loop
  private speed = 0
  private doors = 0
  private metres?: number
  private offset = 0
  private aboard = false
  private braking = false
  private slide = 0

  constructor(
    private f: Field,
    private room: AudioNode
  ) {
    this.converter = f.loop('m2Converter', room)
    this.motor = f.loop('m2Drive', room)
    this.rail = f.loop('m2Rail', room)
    this.shoe = f.loop('m2Brake', room)
  }

  stop() {
    if (this.metres === undefined) return
    this.converter(0)
    this.motor(0)
    this.rail(0)
    this.shoe(0)
    this.metres = undefined
  }

  update(
    dt: number,
    train: MetroTrainSound | undefined,
    z: number,
    pan: number,
    exposure: number,
    listenerSpeed: number
  ) {
    if (!train) return this.stop()
    const { direction, offset, doors } = train
    const v = Math.abs(train.speed)
    const aboard = !!train.aboard
    const same = this.metres !== undefined && (aboard || Math.abs(offset - this.offset) < 70)
    const delta = same ? v - this.speed : 0
    const now = this.f.ctx.currentTime + 0.004
    // The nearest point on the consist remains audible until the last car clears.
    const along = (offset + z) * direction
    const range = aboard ? 0 : Math.max(0, front - along, along - rear)
    const gain = (aboard ? 1 : exposure * 0.79) / (1 + (range / 30) ** 2)
    const radial = aboard ? 0 : (v + listenerSpeed) * Math.sign(along) * unit(range / 15)
    const doppler = 343 / (343 + clamp(radial, -38, 38))
    const speed = unit(v / 24)
    const running = Math.sqrt(unit(v / 2.8))
    if (Math.abs(delta) > 0.15 * dt || !same || v < 0.2) this.braking = delta < 0 && v >= 0.2
    const pulling = delta > 0.15 * dt
    const load = this.braking ? 0.39 : pulling ? 1 : 0.52
    const brake = this.braking ? unit((14 - v) / 8) * unit(v / 1.7) : 0
    this.converter(gain * (aboard ? 0.122 : 0.097) * (1 - 0.75 * speed), doppler * (1 + direction * 0.014), pan)
    this.motor(gain * 0.218 * running * load, doppler * (0.23 + 1.21 * speed), pan, 0.07)
    this.rail(gain * running * (0.081 + 0.245 * speed), doppler * (0.64 + 0.59 * speed), pan, 0.113)
    this.shoe(gain * brake * (aboard ? 0.069 : 0.125), doppler * (0.879 + 0.15 * speed), pan, 0.053)

    const strike = (clip: 'm2Valve' | 'm2Relay' | 'm2Slide' | 'm2Seal', amount: number, pitch = 1) => {
      const level = gain * amount
      if (this.f.metroReady) this.f.shot(clip, now, level, pan, pitch * (1 + 0.015 * direction), this.room)
      else if (clip === 'm2Seal') {
        this.f.note('sine', now, 154, 0.28, 0.36 * level, pan, 0.52, 0.002, this.room)
        this.f.burst(now, 750, 0.14, 0.44 * level, pan, this.room)
      } else if (clip === 'm2Slide' || clip === 'm2Valve')
        this.f.burst(now, 1390, 0.72, 0.31 * level, pan, this.room, 0.061)
    }

    if (!same) this.slide = 0
    else {
      if (pulling && contacts.some((notch) => this.speed < notch && v >= notch))
        strike('m2Relay', v < 2 ? 0.32 : 0.18, 0.94 + speed * 0.18)
      if (this.speed > 0.18 && v <= 0.18) {
        strike('m2Valve', 0.28)
        strike('m2Relay', 0.23, 0.78)
      }
      const slide = Math.sign(doors - this.doors)
      if (slide && slide !== this.slide) {
        strike('m2Slide', slide > 0 ? 0.37 : 0.46, slide > 0 ? 1.043 : 0.998)
        this.slide = slide
      }
      if (slide && (doors >= 1 || doors <= 0)) {
        strike('m2Seal', doors >= 1 ? 0.34 : 0.58, doors >= 1 ? 1.13 : 0.91)
        this.slide = 0
      }
    }

    const interval = Math.min(0.18, dt)
    const movement = interval * (this.speed + v) * 0.5
    const metres = aboard ? (this.metres ?? 0) + movement : along
    if (same && this.aboard === aboard && v > 0.75 && gain > 0.06) {
      const start = this.metres!
      // Actual axle spacing is 2.2 m. Interpolate within the frame to
      // retain the double hit even when more than an axle has passed.
      for (const bogie of bogies) {
        for (const axle of axles) {
          const base = bogie + axle
          const car = Math.floor((start - base) / trainPitch) + 1
          const hit = car * trainPitch + base
          if ((!aboard && (hit < front || hit > rear)) || hit <= start || hit > metres) continue
          const delay = interval * ((hit - start) / (metres - start))
          const level = gain * (0.109 + speed * 0.176) * (axle < 0 ? 1 : 0.71)
          const side = aboard ? 0.036 * bogie : pan
          this.f.shot('m2Joint', now + delay, level, side, doppler * (1.01 + 0.013 * bogie), this.room)
        }
      }
    }
    this.speed = v
    this.aboard = aboard
    this.offset = offset
    this.doors = doors
    this.metres = metres
  }
}
