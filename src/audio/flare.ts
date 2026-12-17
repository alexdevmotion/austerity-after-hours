import { EquipmentSounds, equipmentRate, recording } from './equipment.ts'
import type { Field } from './field.ts'

const duration = { flareDraw: 0.48, flareFire: 1.32, flareBloom: 1.08, flareLoad: 1.65 }
const strength = { flareDraw: 0.34, flareFire: 0.63, flareBloom: 0.53, flareLoad: 0.32 }
type Signal = keyof typeof duration
const rate = equipmentRate
const turn = Math.PI * 2

/** Original hand foley, launch and airborne light. The pin and chamber
 * share a short brass ring, distinct from the loose jaws of the spanner. */
export function signalTake(kind: Signal) {
  const { out, ring, rasp, noise, finish } = recording(duration[kind], 74041)
  function latch(at: number, gain: number, pitch = 1) {
    rasp(at, 0.019, 0.05, 4330, 1810, gain * 0.53)
    ring(at, 534 * pitch, gain * 0.41, 0.015)
    ring(at, 1282 * pitch, gain * 0.39, 0.021)
    ring(at + 0.001, 3017 * pitch, gain * 0.16, 0.018)
    ring(at, 5219 * pitch, gain * 0.09, 0.007)
  }
  function leather(at: number, gain: number) {
    rasp(at, 0.253, 0.52, 396, 1280, gain)
    rasp(at + 0.018, 0.19, 0.39, 2298, 765, gain * 0.57)
    for (let i = 0; i < 13; i++) {
      const t = i / 13
      ring(at + 0.043 + 0.14 * t, 370 + 187 * t + noise() * 37, 0.21 * gain, 0.007)
    }
  }

  if (kind === 'flareDraw') {
    latch(0.009, 0.44, 1.23)
    leather(0.035, 0.58)
    ring(0.206, 189, 0.29, 0.043)
    latch(0.272, 0.64)
    latch(0.303, 0.28, 1.06)
    ring(0.305, 344, 0.28, 0.025)
  } else if (kind === 'flareLoad') {
    // Load starts one fifth of a second after the shot. Leave a gap
    // around the usual burst, then seat the cartridge and close by 1.65 s.
    latch(0.035, 0.46)
    rasp(0.052, 0.142, 0.12, 1484, 465, 0.42)
    ring(0.153, 241, 0.38, 0.031)
    latch(0.163, 0.62, 0.79)
    leather(0.376, 0.21)
    for (const [t, g] of [
      [0.56, 0.27],
      [0.631, 0.16],
      [0.663, 0.089],
    ]) {
      ring(t, 2321, g, 0.041)
      ring(t, 4168, g * 0.73, 0.026)
    }
    leather(0.736, 0.31)
    latch(0.973, 0.29, 1.31)
    rasp(0.983, 0.203, 0.53, 3020, 1128, 0.22)
    ring(1.165, 316, 0.33, 0.024)
    latch(1.178, 0.58, 0.92)
    rasp(1.283, 0.175, 0.68, 382, 1600, 0.33)
    ring(1.425, 187, 0.47, 0.029)
    latch(1.43, 0.83, 0.87)
    latch(1.475, 0.63)
    latch(1.51, 0.19, 1.05)
  } else if (kind === 'flareFire') {
    latch(0, 0.46)
    rasp(0.003, 0.047, 0.035, 4310, 641, 0.71)
    rasp(0.003, 0.143, 0.048, 1230, 234, 0.98)
    rasp(0.024, 0.291, 0.055, 761, 192, 0.47)
    ring(0.004, 298, 0.31, 0.035)
    ring(0.004, 534, 0.13, 0.029)
    let phase = 0
    for (let i = 0; i < out.length; i++) {
      const t = i / rate
      if (t < 0.39) {
        const kick = turn * (72 * t + 3.6 * (1 - Math.exp(-34 * t)))
        out[i] += 0.9 * Math.sin(kick) * Math.exp(-18 * t)
      }
      // Breath around a wavering pitch, rising briefly then losing height.
      const hz = 678 + 1120 * (1 - Math.exp(-32 * t)) * Math.exp(-1.88 * t)
      phase += (turn / rate) * (hz + 12 * Math.sin(85 * t) + 35 * noise())
      const trail = Math.min(1, Math.max(0, (t - 0.028) / 0.069)) * Math.exp(-3.55 * t)
      out[i] += trail * (0.114 * Math.sin(phase) + 0.025 * Math.sin(2.013 * phase))
    }
    rasp(0.022, 0.63, 0.17, 2531, 727, 0.13)
  } else {
    // One hollow break, then clusters of smaller independent crackles.
    rasp(0, 0.126, 0.06, 1702, 336, 0.83)
    rasp(0.027, 0.229, 0.09, 498, 153, 0.71)
    ring(0, 119, 0.58, 0.078)
    ring(0.015, 87, 0.47, 0.088)
    ring(0.028, 242, 0.22, 0.052)
    for (const [i, t] of [0.047, 0.088, 0.112, 0.178, 0.265].entries()) {
      const g = 1 - i * 0.132
      rasp(t, 0.094, 0.061, 1880 + 331 * noise(), 390, g * 0.68)
      ring(t, 240 + 62 * noise(), g * 0.25, 0.032)
    }
    rasp(0.047, 0.835, 0.17, 3720, 1760, 0.128)
    for (let i = 0; i < 63; i++) {
      const t = 0.082 + (noise() + 1) ** 2 * 0.216
      const glow = (1 - t) * (0.22 + 0.125 * noise())
      rasp(t, 0.011 + 0.006 * noise(), 0.085, 4070 + noise() * 740, 1684, glow)
      ring(t, 1830 + 813 * noise(), glow * 0.51, 0.006)
    }
  }
  return finish(1.39)
}

type Voice = { source: AudioBufferSourceNode; gain: AudioParam; at: number }
export class SignalAudio {
  private takes?: EquipmentSounds<Signal>
  private voices = new Map<Signal, Voice>()

  constructor(private f: Field) {}

  private fade(kind: Signal, at: number) {
    const voice = this.voices.get(kind)
    if (!voice) return
    voice.gain.setTargetAtTime(0, at, 0.009)
    voice.source.stop(at + 0.047)
    this.voices.delete(kind)
  }

  pause() {
    for (const kind of this.voices.keys()) this.fade(kind, this.f.ctx.currentTime)
  }

  play(kind: Signal, at: number, level: number, pan: number, distance: number) {
    if (this.f.ctx.state !== 'running') return
    // Prime the remaining cues when the player first draws the pistol.
    // A session that never finds it pays no rendering or buffer cost.
    this.takes ??= new EquipmentSounds(this.f, signalTake, strength)
    // A close wall can trigger the burst in the very same render frame.
    // Keep the muzzle transient but never let the whistle pass the burst.
    if (kind === 'flareBloom') {
      const launch = this.voices.get('flareFire')
      if (launch) this.fade('flareFire', Math.max(at, launch.at + 0.049))
    }
    // The equipment cue also plays on holstering. Leave any airborne
    // flare alone, but retire the sounds of hands working the chamber.
    if (kind === 'flareDraw') this.fade('flareLoad', at)
    this.fade(kind, at)
    const pitch = kind === 'flareLoad' ? 1 : 0.975 + 0.05 * Math.random()
    const voice = { ...this.takes.play(kind, at, level, pan, distance, pitch), at }
    this.voices.set(kind, voice)
    voice.source.onended = () => {
      if (this.voices.get(kind) === voice) this.voices.delete(kind)
    }
  }
}
