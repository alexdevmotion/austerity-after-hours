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
}
type EngineClip = keyof typeof engineHz
type Engine = {
  idle: number
  shifts: number[]
  gears: number[]
  layers: EngineClip[]
  passing: EngineClip
  gain: number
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
  }, // Tico
  dacia,
  {
    idle: 26.4,
    shifts: [4, 8.5, 12.5, 18.1],
    gears: [8.9, 4.8, 3.3, 2.4, 1.78],
    layers: diesel,
    passing: 'dieselPull',
    gain: 1.32,
  }, // DAC
  {
    idle: 30.1,
    shifts: [4.8, 9.3, 14.9, 20.6],
    gears: [8.3, 4.9, 3.4, 2.5, 1.92],
    layers: diesel,
    passing: 'dieselIdle',
    gain: 1.26,
  }, // Roman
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
 * In the mix, two shaft turns give three pulses for the Tico, four for the
 * other passenger cars, and six for the trucks. */
export function engineReading(style: number, speed: number, load: number, previousGear = 0, running = true) {
  const profile = fleet[style] ?? dacia
  const gear = !running || speed < 0 ? 0 : nextGear(profile, Math.min(previousGear, profile.shifts.length), speed)
  const truck = vehicles[style]?.heavy
  const hz = profile.idle + Math.abs(speed) * profile.gears[gear] + load * (truck ? 5 : style === 7 ? 7 : 11)
  return { gear, hz, rpm: hz * (truck ? 20 : style === 7 ? 40 : 30) }
}
