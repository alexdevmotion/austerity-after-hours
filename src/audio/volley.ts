import { EquipmentSounds, equipmentRate, recording } from './equipment.ts'
import type { Field } from './field.ts'

type Kind = 'serveBall' | 'setBall' | 'spikeBall' | 'sandBall' | 'beachPoint'

/** One inflated leather ball. Each contact excites the same hollow shell,
 * with a different attack from fingertips, a palm or loose dry sand. */
export function volleyTake(kind: Kind) {
  const { out, ring, rasp, noise, finish } = recording(kind === 'beachPoint' ? 0.41 : 0.32, 29071988)
  if (kind === 'beachPoint') {
    // The pea momentarily obstructs the whistle. A second, beating edge
    // and a little breath keep this distinct from electronic HUD sounds.
    rasp(0, 0.32, 0.08, 1890, 3620, 0.24)
    let phase = 0
    for (let i = 0; i < out.length; i++) {
      const t = i / equipmentRate
      const flutter = Math.sin(t * 202 + Math.sin(t * 59))
      const air = Math.min(1, t * 43, Math.max(0, (0.32 - t) * 11))
      phase += (2 * Math.PI * (2240 + 410 * air + 37 * flutter + 86 * noise())) / equipmentRate
      out[i] += air * (0.52 + 0.19 * flutter) * (Math.sin(phase) + 0.29 * Math.sin(phase * 1.075))
    }
    return finish(1.11)
  }
  const sand = kind === 'sandBall'
  const set = kind === 'setBall'
  const spike = kind === 'spikeBall'
  const pitch = sand ? 0.78 : set ? 1.05 : spike ? 0.94 : 1
  const sustain = sand ? 0.023 : set ? 0.036 : 0.044
  ring(0.002, 176 * pitch, 0.57, sustain)
  ring(0.004, 269 * pitch, 0.32, sustain * 0.92)
  ring(0, 438 * pitch, 0.26, sustain * 0.49)
  rasp(0, 0.073, 0.052, 1750, 190, sand ? 0.25 : 0.5)
  if (sand) {
    rasp(0.007, 0.218, 0.14, 1580, 4300, 0.23)
    for (let i = 0; i < 29; i++) {
      const t = (1 + noise()) * 0.113
      rasp(0.019 + t, 0.012, 0.12, 3800 + 1500 * noise(), 1420, 0.109 - 0.44 * t)
    }
  } else if (set) {
    rasp(0, 0.022, 0.07, 2700, 940, 0.29)
    rasp(0.017, 0.027, 0.08, 3100, 870, 0.27)
    ring(0.017, 638, 0.21, 0.017)
  } else {
    rasp(0, spike ? 0.032 : 0.042, 0.048, spike ? 4270 : 2860, 1180, spike ? 0.82 : 0.54)
    ring(0.003, 840, spike ? 0.35 : 0.22, 0.018)
    rasp(0.011, spike ? 0.13 : 0.091, 0.19, 650, 310, 0.25)
    ring(0.007, spike ? 96 : 127, 0.36, 0.034)
  }
  return finish(1.49)
}

export class VolleyAudio {
  private bank?: EquipmentSounds<Kind>
  private active = new Set<{ source: AudioBufferSourceNode; gain: AudioParam }>()

  constructor(private f: Field) {}

  pause() {
    const now = this.f.ctx.currentTime
    for (const voice of this.active) {
      voice.gain.setTargetAtTime(0, now, 0.006)
      voice.source.stop(now + 0.04)
    }
    this.active.clear()
  }

  play(kind: Kind, at: number, level: number, pan: number, distance: number) {
    if (this.f.ctx.state !== 'running') return
    this.bank ??= new EquipmentSounds(this.f, volleyTake, {
      serveBall: 0.41,
      spikeBall: 0.49,
      setBall: 0.33,
      sandBall: 0.39,
      beachPoint: 0.105,
    })
    // Both events arrive on the same simulation tick. Let the ball
    // settle before the referee reacts so the sand stays audible.
    const voice = this.bank.play(kind, kind === 'beachPoint' ? at + 0.145 : at, level, pan, distance)
    this.active.add(voice)
    voice.source.onended = () => this.active.delete(voice)
  }
}
