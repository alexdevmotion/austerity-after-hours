import type { Field, Loop } from './field.ts'

const themes = {
  city: 'streets',
  avenue: 'bulevard',
  nocturne: 'nocturne',
  tower: 'nocturne',
  hora: 'hora',
  pirate: 'pirate',
} as const
const levels = { streets: 0.19, bulevard: 0.41, nocturne: 0.41, hora: 0.49, pirate: 0.4, pursuit: 0.39 }

export type Mix = keyof typeof themes | 'silent'

/** One crossfading music channel. Tuning back in rejoins the current bar. */
export class Score {
  private readonly play: Loop
  private track?: keyof typeof levels
  private level = 0

  constructor(private f: Field) {
    this.play = f.loop('streets', f.music, true)
  }

  update(mix: Mix, heat: number, nearbyMusic = 0) {
    if (!this.f.scoreReady) return
    const onFoot = mix === 'city' || mix === 'tower'
    const chase = (onFoot && heat >= 3) || ((mix === 'avenue' || mix === 'nocturne') && heat >= 4)
    const track = mix === 'silent' ? undefined : chase ? 'pursuit' : themes[mix]
    // Give way to the carousel or a shop speaker as the player approaches.
    const level =
      onFoot && !chase ? levels.streets * Math.max(0, 1 - 4.5 * nearbyMusic) : track ? levels[track] : 0
    if (track === this.track && level === this.level) return
    this.play(level, 1, 0, 0.12, track)
    this.track = track
    this.level = level
  }
}
