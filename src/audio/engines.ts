import { vehicles } from '../fleet.ts'

// Pulse rates measured in the sound bank. Overlapping recordings track the same
// target frequency through a shift, even if their source engines differ.
export const engineHz = {
  idle: 27.91,
  low: 49.28,
  mid: 67.04,
  high: 84.96,
  tripleIdle: 25.55,
  triplePull: 56.84,
  dieselIdle: 29.6,
  dieselPull: 49.92,
  lastunIdle: 17,
  lastunPull: 36,
  lastunRun: 64,
  trabantIdle: 30,
  trabantPull: 59,
  trabantRun: 96,
  loganIntake: 67.04,
  volgaLow: 49.28,
  aroPull: 74.88,
}
type EngineClip = keyof typeof engineHz
type Engine = {
  idle: number
  shifts: number[]
  gears: number[]
  layers: EngineClip[]
  passing: EngineClip
  gain: number
  starter?: { clip: 'tripleStart' | 'dieselStart' | 'start'; rate: number; delay: number }
  horn?: number
  stop?: number
}
export const dacia: Engine = {
  idle: 27.9,
  shifts: [7.6, 15.2, 24.7],
  gears: [9.7, 5.4, 3.8, 2.9],
  layers: ['idle', 'low', 'mid', 'high'],
  passing: 'mid',
  gain: 1,
}
const diesel: EngineClip[] = ['dieselIdle', 'dieselPull']
// Indexed by vehicle style. Shifts use road speed in m/s, gears give the
// increase in firing frequency (Hz) per m/s above the idle speed.
export const fleet: Engine[] & { length: typeof vehicles.length } = [
  dacia,
  { ...dacia, idle: 25.3, shifts: [6.9, 14.2, 23.1], gears: [9.4, 5.1, 3.5, 2.6], passing: 'low' }, // Break
  {
    ...dacia,
    idle: 31,
    shifts: [6.3, 13.3, 22],
    gears: [11, 6, 4.2, 3.1],
    layers: ['idle', 'triplePull', 'high'],
  }, // Oltcit
  { ...dacia, idle: 29, shifts: [7.8, 14.5, 22.8, 29], gears: [10.6, 5.9, 4.1, 3.3, 2.7], passing: 'high' }, // Nova
  { ...dacia, idle: 24.6, shifts: [8.6, 17.1, 25.5, 33], gears: [9.2, 5, 3.6, 2.8, 2.3], gain: 0.86 }, // Cielo
  { ...dacia, idle: 28.5, shifts: [7.2, 14, 21.3, 28.5], gears: [10.4, 5.5, 3.9, 3, 2.4] }, // Liberta
  {
    ...dacia,
    idle: 26.1,
    shifts: [5.7, 11.8, 19.3, 26],
    gears: [11.1, 6.1, 4, 3, 2.4],
    layers: ['dieselIdle', 'low', 'mid'],
    passing: 'low',
  }, // Papuc
  {
    idle: 26,
    shifts: [5.5, 10.7, 16.4, 22.8],
    gears: [11.6, 6, 4, 2.9, 2.3],
    layers: ['tripleIdle', 'triplePull'],
    passing: 'triplePull',
    gain: 0.91,
    starter: { clip: 'tripleStart', rate: 1.12, delay: 0.35 },
    horn: 1.24,
    stop: 1.18,
  }, // Tico
  dacia,
  {
    idle: 26.4,
    shifts: [4, 8.5, 12.5, 18.1],
    gears: [8.9, 4.8, 3.3, 2.4, 1.78],
    layers: diesel,
    passing: 'dieselPull',
    gain: 1.32,
    starter: { clip: 'dieselStart', rate: 0.94, delay: 0.59 },
    horn: 0.87,
    stop: 0.72,
  }, // DAC
  {
    idle: 30.1,
    shifts: [4.8, 9.3, 14.9, 20.6],
    gears: [8.3, 4.9, 3.4, 2.5, 1.92],
    layers: diesel,
    passing: 'dieselIdle',
    gain: 1.26,
    starter: { clip: 'dieselStart', rate: 1.04, delay: 0.59 },
    horn: 1.03,
    stop: 0.72,
  }, // Roman
  {
    idle: 16.3,
    shifts: [5.3, 10.1, 17.4],
    gears: [7.6, 4.4, 3.1, 2.15],
    layers: ['lastunIdle', 'lastunPull', 'lastunRun'],
    passing: 'lastunPull',
    gain: 0.89,
    starter: { clip: 'tripleStart', rate: 1.26, delay: 0.35 },
    horn: 1.35,
    stop: 1.32,
  }, // Lăstun
  {
    idle: 27.1,
    shifts: [5.2, 11.3, 18.6],
    gears: [12.7, 6.6, 4.5, 3.2],
    layers: ['trabantIdle', 'trabantPull', 'trabantRun'],
    passing: 'trabantPull',
    gain: 0.94,
    starter: { clip: 'tripleStart', rate: 0.95, delay: 0.35 },
    horn: 1.16,
    stop: 1.12,
  }, // Trabant
  {
    idle: 26.3,
    shifts: [8.6, 15.8, 24.7, 32.2],
    gears: [9.6, 5.4, 3.9, 3, 2.48],
    layers: ['idle', 'low', 'loganIntake', 'high'],
    passing: 'loganIntake',
    gain: 0.83,
    starter: { clip: 'start', rate: 1.15, delay: 0 },
    horn: 1.04,
    stop: 1.08,
  }, // Logan
  {
    idle: 23.2,
    shifts: [7.8, 15.7, 25.9],
    gears: [8.5, 4.4, 3.25, 2.38],
    layers: ['idle', 'volgaLow', 'mid', 'high'],
    passing: 'volgaLow',
    gain: 1.08,
    starter: { clip: 'start', rate: 0.79, delay: 0.23 },
    horn: 0.735,
    stop: 0.82,
  }, // Volga
  {
    idle: 25.4,
    shifts: [5.4, 11.9, 19.5],
    gears: [8.9, 5.1, 3.4, 2.38],
    layers: ['dieselIdle', 'dieselPull', 'aroPull'],
    passing: 'aroPull',
    gain: 1.15,
    starter: { clip: 'dieselStart', rate: 1.17, delay: 0.59 },
    horn: 0.79,
    stop: 0.77,
  }, // ARO
]

export function nextGear(engine: Engine, gear: number, speed: number) {
  // Hysteresis prevents double shifts when balancing just on a gear boundary.
  if (gear < engine.shifts.length && speed > engine.shifts[gear]) return gear + 1
  if (!gear) return 0
  const down = engine === dacia ? [0, 6.1, 13, 21][gear] : engine.shifts[gear - 1] * 0.83
  return speed < down ? gear - 1 : gear
}

/** Shared by Web Audio and the tachometers. Speed is signed m/s, load is 0–1
 * and callers retain the zero-based gear between frames for shift hysteresis.
 * The Lăstun twin fires once per revolution, the two-stroke Trabant twice.
 * The Tico and the trucks fire three and six times per two revolutions. */
export function engineReading(style: number, speed: number, load: number, previousGear = 0, running = true) {
  const profile = fleet[style] ?? dacia
  const gear = !running || speed < 0 ? 0 : nextGear(profile, Math.min(previousGear, profile.shifts.length), speed)
  const truck = vehicles[style]?.heavy
  const loadHz = truck || style === 11 ? 5 : style === 7 || style === 12 || style === 15 ? 7 : 11
  const hz = profile.idle + Math.abs(speed) * profile.gears[gear] + load * loadHz
  return { gear, hz, rpm: hz * (truck ? 20 : style === 7 ? 40 : style === 11 ? 60 : 30) }
}
