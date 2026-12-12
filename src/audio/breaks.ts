import type { Field } from './field.ts'
import type { PropKind } from '../world.ts'

/** Layer the initial contact, the material giving way and the delayed landing.
 * Noise bands and resonances also work while the recording bank is decoding. */
export function breakSound(
  f: Field,
  material: PropKind | 'water',
  at: number,
  level: number,
  pan: number,
  speed: number
) {
  const pitch = 0.92 + Math.random() * 0.16
  const spread = (offset: number) => pan * 0.72 + offset * 0.28
  const hit = (time: number, hz: number, amount: number, decay: number, end: number) =>
    f.note('sine', at + time, hz * pitch, decay, level * amount, pan, end, 0.002)
  const noise = (time: number, hz: number, amount: number, decay: number, side = 0, attack = 0.002) =>
    f.burst(at + time, hz * pitch, decay, level * amount, spread(side), f.space, attack)

  if (material === 'water') {
    // The bow wave rolls out to both sides, then high droplets land on top.
    hit(0, 144, 0.38, 0.61, 0.25)
    noise(0, 322, 1.02, 0.84, 0, 0.024)
    noise(0.06, 1100, 0.88, 1.1, -1, 0.11)
    noise(0.1, 1620, 0.64, 1.36, 1, 0.17)
    f.shot('wet5', at + 0.03, level * 0.69, spread(1), 0.6 * pitch)
    f.shot('wet2', at + 0.43, level * 0.44, spread(-1), 0.78 * pitch)
    noise(0.49, 3070, 0.31, 0.84, -0.5, 0.14)
    return
  }

  if (material === 'tree' || material === 'bench' || material === 'stall' || material === 'crate') {
    // Fibres tear in several bursts. The crown follows the trunk down.
    hit(0, 157, 0.58, 0.32, 0.37)
    f.shot('frame', at, level * 0.77, pan, pitch * 1.09)
    noise(0, 1120, 1.09, 0.15)
    noise(0.024, 2850, 0.73, 0.08, -0.6)
    noise(0.056, 1860, 0.95, 0.17, 0.2)
    noise(0.113, 1210, 0.77, 0.32, 0.75)
    if (material === 'tree') {
      const fall = Math.max(0.43, 0.96 - speed * 0.013)
      noise(0.13, 4100, 0.24, fall + 0.4, -0.5, fall * 0.4)
      noise(fall * 0.5, 1920, 0.48, 1.24, 0.6, fall * 0.41)
      hit(fall, 102, 0.37, 0.46, 0.46)
      noise(fall, 610, 0.75, 0.62)
      noise(fall + 0.034, 3700, 0.37, 0.72, -0.36, 0.063)
      f.shot('bump', at + fall, level * 0.4, pan, 0.8 * pitch)
    }
    return
  }

  if (['barrier', 'rubble', 'planter', 'monument', 'bollard'].includes(material)) {
    hit(0, 115, 0.67, 0.62, 0.31)
    f.shot('crumple', at, level * 0.63, pan, 0.68 * pitch)
    noise(0, 360, 1.13, 0.76)
    noise(0.016, 1420, 0.87, 0.66)
    for (let i = 0; i < 5; i++) {
      const tick = 0.13 + i * (0.054 + 0.013 * i)
      noise(tick, 710 + i * 365, 0.58 - i * 0.073, 0.13, i % 2 ? 1 : -1)
      hit(tick, 203 + i * 65, 0.21 - i * 0.035, 0.1, 0.63)
    }
    return
  }

  if (material === 'glass' || material === 'shelter' || material === 'signal') {
    const volume = material === 'signal' ? 0.44 : 0.8
    noise(0, 3960, volume, 0.24)
    f.shot('glass', at, level * volume, pan, pitch)
    f.shot('shards', at + 0.29, level * volume * 0.67, spread(-1), 0.88 * pitch)
    for (const [j, hz] of [2475, 4087, 3166].entries()) hit(j * 0.071, hz, 0.13 * volume, 0.242, 0.99)
    if (material === 'glass') return
  }

  const electric = material === 'signal' || material === 'pole' || material === 'cabinet'
  const hollow = material === 'bin' || material === 'barrel'
  hit(0, hollow ? 244 : 128, 0.49, 0.39, hollow ? 0.76 : 0.27)
  noise(0, 1290, 0.75, 0.27)
  f.shot(material === 'wreck' ? 'smash' : 'clang', at, level * 0.68, pan, pitch * (hollow ? 1.25 : 0.81))
  f.shot('scrape', at + 0.09, level * 0.4, spread(0.4), pitch * 0.76)
  if (electric) {
    for (const t of [0.024, 0.074, 0.19]) {
      noise(t, 4690, 0.52, 0.064, 0.8)
      f.note('sawtooth', at + t, 106, 0.068, level * 0.17, pan, 0.63, 0.001)
    }
  }
  hit(0.37, hollow ? 356 : 492, 0.19, 0.25, 0.97)
  f.shot('clang', at + 0.38, level * 0.33, spread(-0.45), 0.63 * pitch)
}
