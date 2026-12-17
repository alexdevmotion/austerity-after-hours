import { engineHz, type engineFor } from './engines.ts'
import type { Loop } from './field.ts'

/** Reuse channels across vehicles. Only adjacent takes share the power at
 * any given firing rate. Outside their range keep the lowest or highest take. */
export class EngineMix {
  private channels: Loop[] = []

  constructor(private open: (clip: keyof typeof engineHz) => Loop) {}

  update(profile: ReturnType<typeof engineFor>, hz: number, throttle: number) {
    const layers = profile.layers
    for (let i = 0; i < layers.length; i++) {
      const clip = layers[i]
      const play = (this.channels[i] ??= this.open(clip))
      const rate = engineHz[clip]
      const neighbor = engineHz[layers[hz < rate ? i - 1 : i + 1]]
      const power = neighbor ? Math.max(0, (hz - neighbor) / (rate - neighbor)) : 1
      const pan = (i % 2 ? -1 : 1) * (profile.clutch ? 0.19 : 0.1)
      play(throttle * Math.sqrt(power), Math.max(0.73, Math.min(1.7, hz / rate)), pan, 0.055, clip)
    }
    for (let i = layers.length; i < this.channels.length; i++) this.channels[i](0)
  }
}
