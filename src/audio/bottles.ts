import { EquipmentSounds, recording } from './equipment.ts'
import type { Field } from './field.ts'

type Kind = 'bottles' | 'returns'

/** One dry take per action, with the same three empty bottles at both ends.
 * The short, low cavity note and two close rim modes belong to the glass.
 * The coin has a much brighter, shorter ring each time it hits the tray. */
export function bottleTake(kind: Kind) {
  const pickup = kind === 'bottles'
  const { ring, rasp, finish } = recording(pickup ? 0.69 : 1.01, 231189)
  function rim(t: number, scale: number, level: number) {
    rasp(t, 0.009, 0.072, 4370, 1640, 0.41 * level)
    ring(t, 241 * scale, 0.24 * level, 0.029)
    ring(t, 1196 * scale, 0.41 * level, 0.067)
    ring(t + 0.001, 1214 * scale, 0.22 * level, 0.055)
    ring(t, 2562 * scale, 0.27 * level, 0.051)
    ring(t, 4221 * scale, 0.15 * level, 0.034)
  }
  if (pickup) {
    rasp(0, 0.14, 0.31, 356, 1382, 0.25)
    ring(0.026, 174, 0.28, 0.043)
    rim(0.041, 1, 0.81)
    rim(0.084, 1.126, 0.47)
    rim(0.145, 0.86, 0.68)
    rasp(0.133, 0.234, 0.22, 1851, 490, 0.12)
    rim(0.253, 1.126, 0.58)
    rim(0.287, 1, 0.26)
  } else {
    // Two bases knock against the sill. The receipt tears before the
    // change lands and bounces more and more quickly in the metal dish.
    for (const [at, pitch, amount] of [
      [0, 1, 1],
      [0.119, 0.86, 0.78],
    ]) {
      rasp(at, 0.058, 0.051, 963, 267, amount * 0.49)
      ring(at + 0.002, 152, amount * 0.49, 0.043)
      ring(at, 356, amount * 0.34, 0.027)
      rim(at + 0.009, pitch, amount * 0.55)
    }
    rim(0.187, 1.126, 0.57)
    rasp(0.288, 0.162, 0.63, 1170, 4210, 0.125)
    for (let j = 0; j < 9; j++) rasp(0.387 + 0.009 * j, 0.017, 0.095, 3270 + j * 87, 1361, 0.146)
    ring(0.523, 574, 0.21, 0.057)
    for (const [t, g] of [
      [0.523, 1],
      [0.601, 0.61],
      [0.646, 0.35],
      [0.669, 0.18],
    ]) {
      rasp(t, 0.022, 0.043, 3960, 1150, 0.33 * g)
      ring(t, 2361, 0.302 * g, 0.042)
      ring(t, 3853, 0.24 * g, 0.029)
      ring(t, 6322, 0.12 * g, 0.019)
    }
  }
  return finish(1.59)
}

export class BottleAudio {
  private bank?: EquipmentSounds<Kind>
  private voice?: { source: AudioBufferSourceNode; gain: AudioParam }

  constructor(private f: Field) {}

  pause() {
    if (!this.voice) return
    const now = this.f.ctx.currentTime
    this.voice.gain.setTargetAtTime(0, now, 0.008)
    this.voice.source.stop(now + 0.044)
    this.voice = undefined
  }

  play(kind: Kind, at: number, level: number, pan: number, distance: number) {
    if (this.f.ctx.state !== 'running') return
    this.bank ??= new EquipmentSounds(this.f, bottleTake, { bottles: 0.32, returns: 0.36 })
    this.pause()
    const voice = this.bank.play(kind, at, level, pan, distance)
    this.voice = voice
    voice.source.onended = () => {
      if (this.voice === voice) this.voice = undefined
    }
  }
}
