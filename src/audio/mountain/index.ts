import { Relay } from './panou.ts'
import type { SoundScene } from '../../audio.ts'
import type { Field } from '../field.ts'
import { CoDriver } from './calls.ts'
import { Landscape } from './landscape.ts'
import { Cable } from './lift.ts'
import { Track } from './track.ts'

/** Allocated only after the listener crosses one of the two approaches.
 * Voice, exterior sounds and music stay on the normal game mix buses. */
export class MountainAudio {
  private panel = new Relay()
  private cabin: Cable
  private driver = new CoDriver()
  private speech: Track
  private world: Landscape
  private visiting = false
  private speaking = false
  private until = 0

  constructor(
    private f: Field,
    private duck: (seconds: number) => void
  ) {
    this.cabin = new Cable(f)
    this.world = new Landscape(f)
    this.speech = new Track(f, f.voice)
  }

  private quiet() {
    if (!this.speaking) return
    this.speech.stop()
    if (this.until > this.f.ctx.currentTime) this.duck(0)
    this.speaking = false
    this.until = 0
  }

  pause(leave = false) {
    if (leave) this.driver.update(null, 0)
    if (!this.visiting) return
    this.cabin.pause()
    this.world.pause()
    this.quiet()
    this.visiting = false
  }

  update(scene: SoundScene, speed: number, localMusic: boolean) {
    const f = this.f,
      now = f.ctx.currentTime
    if (!this.visiting) {
      this.visiting = true
      void f.prepareMountain()
    }
    const { ride, rally, game } = scene.mountain ?? {}
    this.panel.update(game, f)
    this.world.update(scene.player, scene.yaw, ride, localMusic && !ride && !rally)
    if (ride) this.cabin.update(ride, localMusic)
    else this.cabin.pause()
    if (!rally) {
      this.driver.update(null, 0)
      this.quiet()
      return
    }
    if (rally.wrong) {
      this.quiet()
      return
    }
    const cue = this.driver.update(rally, speed)
    if (!cue) return
    if (cue === 'go') {
      f.note('sine', now + 0.005, 1278, 0.22, 0.141, 0.02, 1, 0.004, f.voice, true)
      return
    }
    if (!f.mountainReady) {
      if (rally.countdown > 0) f.note('sine', now + 0.005, 845, 0.14, 0.12, 0.02, 1, 0.004, f.voice, true)
      return
    }
    if (this.until > now + 0.085) this.quiet()
    const time = this.speech.shot(cue, 0.88, 0.184, 1, 0.028)
    if (time) {
      this.speaking = true
      this.until = now + time
      this.duck(time)
    }
  }
}
