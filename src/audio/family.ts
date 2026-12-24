import { familyDuration, familySpeechEnd, type FamilySound } from './family-lines.ts'
import type { Field } from './field.ts'
import { Take } from './program.ts'

/** Music and Dad's lines share one continuous stereo recording. Always
 * enter at the picture's current time, even if decoding finishes late. */
export class FamilyPortrait {
  private player: Take
  private take?: number
  private near = false
  private ducked = false

  constructor(private f: Field) {
    this.player = new Take(f, f.bus(f.fader('voices', f.game), 0.84), 0.008)
  }

  private lowerStreet(active: boolean) {
    if (active === this.ducked) return
    this.ducked = active
    this.f.surface.gain.setTargetAtTime(active ? 0.28 : 1, this.f.ctx.currentTime, active ? 0.05 : 0.36)
  }

  pause() {
    if (this.take === undefined) return
    this.player.stop(true)
    this.take = undefined
    this.lowerStreet(false)
  }

  update(scene: FamilySound | undefined, village: boolean) {
    const f = this.f
    // Prime on approach. One failed request can be retried at the gate
    // or on the next visit, without issuing a new request every frame.
    const start = scene && scene.take !== this.take
    if (!f.familyReady && ((village && !this.near) || start)) void f.prepareFamily()
    this.near = village
    if (!scene) return this.pause()
    if (start) {
      this.player.stop(true)
      this.take = scene.take
    }
    const time = Math.max(0, scene.time)
    this.lowerStreet(time < familySpeechEnd && f.familyReady)
    if (!f.familyReady) return
    if (time >= familyDuration) {
      this.player.stop(true)
      return
    }
    // Ordinary frame jitter must not cut a sustained note or a consonant.
    if (Math.abs(this.player.elapsed - time) > 0.18) this.player.stop(true)
    this.player.play('winterPortrait', time)
  }
}
