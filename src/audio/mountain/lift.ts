import { smooth } from '../../render/carpati/cabins/line.ts'
import type { Field, Loop } from '../field.ts'
import { Take } from '../program.ts'
import { crossedSaddle, crossingAt, rideDuration, stationCall, type Ride } from './calls.ts'
import cuts from './pass.json' with { type: 'json' }
import { Track } from './track.ts'

/** The carriage shares its clock with the doors and rope. Towers are
 * triggered by distance travelled, never by fixed-time loops. */
export class Cable {
  private movement: Loop
  private rails: Track
  private speaker: Track
  private music: Take
  private last?: { seconds: number; position: number; ascending: boolean }
  private announcement?: string
  constructor(private f: Field) {
    this.movement = f.loop('passCable', f.street)
    this.rails = new Track(f, f.street)
    this.speaker = new Track(f, f.voice)
    this.music = new Take(f, f.bus(f.music, 0.322))
  }

  pause() {
    if (!this.last) return
    this.rails.stop()
    this.speaker.stop()
    this.music.stop(true)
    this.movement(0, 1, 0, 0.022)
    this.announcement = this.last = undefined
  }

  update(ride: Ride, music: boolean) {
    const { t, ascending } = ride
    const outside = !!ride.view
    const position = crossingAt(ride)
    const seconds = t * rideDuration
    if (
      this.last &&
      (this.last.ascending !== ascending || this.last.seconds > seconds || seconds - this.last.seconds > 0.9)
    )
      this.pause()
    const previous = this.last
    this.last = { seconds, position, ascending }
    const speed = smooth(0.023, 0.102, Math.min(t, 1 - t))
    const cable = outside ? 0.137 : 0.213
    this.movement(
      cable * speed,
      0.35 + speed * (0.64 + 0.012 * Math.sin(seconds * 4.52)),
      outside ? 0.24 : 0.05,
      0.038
    )
    const earlier = previous?.seconds ?? (seconds < 0.42 ? -0.1 : seconds)
    const hit = (at: number) => earlier < at && seconds >= at
    const side = ascending ? 0.42 : -0.42
    if (hit(0) || hit(44.99)) {
      const closed = seconds < 1
      this.rails.shot('passDoors', 0.26, side, closed ? 1 : 0.95)
      this.rails.shot('passLatch', 0.255, side, closed ? 0.94 : 1.04, 0.835)
    }
    if (hit(0.91) || hit(44.31)) this.rails.shot('passCarriage', 0.14, -side * 0.37, 0.74)
    if (previous && crossedSaddle(previous.position, position) !== undefined) {
      this.rails.shot('passCarriage', outside ? 0.21 : 0.334, -side * 0.34, 1 + 0.06 * Math.sin(position * 28))
      this.rails.shot('passLatch', outside ? 0.047 : 0.079, side * 0.44, 1.35, 0.17)
    }
    if (hit(22.54)) {
      // The cabin on the other line approaches, then drops in pitch.
      this.rails.shot('passDoors', 0.125, side * 1.7, 1.16)
      this.rails.shot('passCarriage', 0.078, side * 1.81, 0.81, 0.39)
    }
    const call = stationCall(ride)
    if (call && this.f.mountainReady && this.announcement !== call.clip) {
      this.speaker.shot(call.clip, 0.665, -0.08, 1, 0, call.offset)
      this.announcement = call.clip
    }
    const song = seconds - 7.15
    if (!music || song < 0 || song >= cuts.passSong[1]) this.music.stop(true)
    else {
      if (Math.abs(this.music.elapsed - song) > 0.32) this.music.stop(true)
      this.music.play('passSong', song)
    }
  }
}
