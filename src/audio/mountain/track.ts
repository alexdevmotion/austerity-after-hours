import type { Clip, Field } from '../field.ts'

/** One volume control for a set of short, spatial sounds. In particular,
 * an accelerated trip or a jump to another district cuts pending echoes. */
export class Track {
  readonly bus: GainNode
  private active = new Set<AudioBufferSourceNode>()
  constructor(
    private f: Field,
    output: AudioNode
  ) {
    this.bus = f.bus(output, 1)
  }

  shot(clip: Clip, level: number, pan = 0, rate = 1, delay = 0, offset = 0) {
    const sources: AudioBufferSourceNode[] = []
    const f = this.f,
      now = f.ctx.currentTime
    this.bus.gain.setTargetAtTime(1, now, 0.014)
    const duration = f.shot(clip, now + delay + 0.006, level, pan, rate, this.bus, Infinity, sources, offset)
    for (const source of sources) {
      this.active.add(source)
      source.onended = () => this.active.delete(source)
    }
    return duration
  }

  stop() {
    if (!this.active.size) return
    const now = this.f.ctx.currentTime
    this.bus.gain.setTargetAtTime(0, now, 0.009)
    for (const source of this.active) source.stop(now + 0.054)
    this.active.clear()
  }
}
