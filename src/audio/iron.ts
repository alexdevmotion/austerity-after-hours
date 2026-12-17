import type { CueKind } from '../action.ts'
import type { Field } from './field.ts'
import { EquipmentSounds, equipmentRate, recording } from './equipment.ts'

type Iron = Extract<CueKind, `iron${string}`>
const seconds = { ironDraw: 0.43, ironSwing: 0.28, ironHit: 0.42, ironGuard: 0.55 }
const strength = { ironDraw: 0.34, ironSwing: 0.4, ironHit: 1, ironGuard: 0.62 }
export const ironRate = equipmentRate

/** Render the handle, sliding jaw and air into a short mono take. Keep
 * the same resonances across actions, but let the grip damp each blow. */
export function forge(kind: Iron) {
  const rate = ironRate
  const { out, ring, rasp, finish } = recording(seconds[kind], 19891203)

  function jaw(at: number, gain: number, pitch = 1) {
    rasp(at, 0.021, 0.035, 3810, 2160, gain * 0.62)
    ring(at, 713 * pitch, gain * 0.47, 0.012)
    ring(at, 1844 * pitch, gain * 0.26, 0.018)
    ring(at, 3821 * pitch, gain * 0.13, 0.0058)
  }

  if (kind === 'ironDraw') {
    // Canvas, the thumb rolling the worm gear, then the jaws seating.
    rasp(0, 0.223, 0.46, 580, 1840, 0.41)
    rasp(0.041, 0.154, 0.35, 3560, 960, 0.14)
    for (const [i, t] of [0.097, 0.126, 0.15, 0.171, 0.194].entries()) jaw(t, 0.16 + 0.026 * i, 1 + i * 0.013)
    jaw(0.247, 0.65)
    jaw(0.271, 0.31, 0.89)
    ring(0.247, 386, 0.32, 0.034)
    ring(0.25, 167, 0.28, 0.021)
  } else if (kind === 'ironSwing') {
    // The leading edge peaks just before the first combo makes contact.
    rasp(0, 0.263, 0.426, 264, 788, 0.85)
    rasp(0.055, 0.178, 0.396, 2680, 488, 0.23)
    rasp(0.089, 0.123, 0.39, 4560, 1770, 0.093)
    jaw(0.034, 0.16)
    jaw(0.17, 0.12, 0.965)
  } else {
    const guard = kind === 'ironGuard'
    // Glancing steel excites the upper modes. A committed blow drives
    // the whole handle and rapidly damps the ringing against the target.
    const sustain = guard ? 1 : 0.47
    const body = guard ? 0.47 : 1.16
    rasp(0, 0.108, 0.048, 860, 325, 0.83 * body)
    rasp(0, 0.045, 0.026, 4260, 2180, guard ? 0.57 : 0.38)
    ring(0, 386, 0.32, 0.045)
    ring(0.001, 961, 0.23 * sustain, 0.085 * sustain)
    ring(0.001, 1473, 0.18 * sustain, 0.064 * sustain)
    ring(0.002, 1491, 0.135 * sustain, 0.048 * sustain)
    ring(0.002, 3386, 0.115 * sustain, 0.027 * sustain)
    for (let i = 0; i < rate * 0.31; i++) {
      const t = i / rate
      const phase = 2 * Math.PI * (68 * t + 2.92 * (1 - Math.exp(-38 * t)))
      const release = Math.min(1, (0.31 - t) / 0.05)
      out[i] += body * 0.68 * Math.sin(phase) * Math.exp((guard ? -23 : -17.5) * t) * release
    }
    jaw(guard ? 0.026 : 0.014, 0.47)
    jaw(guard ? 0.078 : 0.048, 0.23, 0.946)
    if (guard) rasp(0.017, 0.156, 0.092, 2190, 680, 0.18)
    else rasp(0.011, 0.185, 0.136, 544, 180, 0.62)
  }
  return finish(1.43)
}

export class SpannerAudio extends EquipmentSounds<Iron> {
  constructor(f: Field) {
    super(f, forge, strength)
  }
}
