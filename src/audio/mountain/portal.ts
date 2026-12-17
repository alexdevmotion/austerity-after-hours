import { nearestPass, passAt, tunnel } from '../../carpati/terrain.ts'
import type { Point } from '../../world.ts'
import type { Field } from '../field.ts'

const entrance = passAt(tunnel.start)
const exit = passAt(tunnel.end)
const clamp = (v: number) => Math.max(0, Math.min(1, v))

/** Fade over the last few metres at either portal. Buildings directly
 * above or alongside the bore should never sound like the tunnel. */
export function underRock(p?: Point) {
  if (!p || Math.abs(p.x - entrance.x) > 20 || p.z > entrance.z + 16 || p.z < exit.z - 16) return 0
  const a = nearestPass(p.x, p.z)
  const room = Math.min(a.s - tunnel.start, tunnel.end - a.s)
  return clamp((room + 6) / 17) * clamp((11 - a.distance) / 4)
}

export function hillMix(grade: number, load: number, acceleration: number) {
  // A held throttle still loads the crankshaft on a climb, even when
  // road speed has stopped rising. The downhill overrun is quieter.
  return Math.max(clamp(acceleration / 5.2), clamp((grade + 0.012) * 9.4) * clamp(load) * 0.91)
}

/** Damped stereo returns of the actual motor, tyres and nearby impacts.
 * Speaker and intercom signals never enter the tunnel return. */
export class Bore {
  readonly direct: GainNode
  private send: GainNode
  private wet: GainNode
  constructor(
    private f: Field,
    engine: AudioNode
  ) {
    const { ctx } = f
    const send = (this.send = ctx.createGain())
    send.gain.value = 0
    engine.connect(send)
    // Keep the dry horn and footsteps at street level. A separate send
    // picks them up in the bore without reflecting the music or radio.
    this.direct = f.bus(f.street, 1)
    this.direct.connect(send)
    const damp = ctx.createBiquadFilter()
    damp.frequency.value = 2370
    damp.Q.value = -0.8
    send.connect(damp)
    const wet = (this.wet = f.bus(f.street, 0))
    for (const [ms, pan, level] of [
      [34, -0.67, 0.59],
      [61, 0.65, 0.44],
      [116, -0.42, 0.39],
      [184, 0.31, 0.26],
      [273, -0.24, 0.15],
    ]) {
      const tap = ctx.createDelay(0.29)
      tap.delayTime.value = ms / 1000
      const side = ctx.createStereoPanner()
      side.pan.value = pan
      damp.connect(tap)
      tap.connect(side)
      side.connect(f.bus(wet, level))
    }
  }
  update(depth: number, cabin: boolean) {
    const now = this.f.ctx.currentTime
    this.send.gain.setTargetAtTime(depth > 0 ? 1 : 0, now, 0.019)
    this.wet.gain.setTargetAtTime(depth * (cabin ? 0.65 : 1), now, 0.057)
  }
}
