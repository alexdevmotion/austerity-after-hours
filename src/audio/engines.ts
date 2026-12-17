import { vanStyle, vehicles } from '../fleet.ts'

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
  sportPull: 91,
  sportRun: 164,
  vftsPull: 76,
  vftsRun: 159,
  turboRun: 154,
  v8Idle: 48,
  v8Pull: 113,
  v8Run: 230,
  m3Pull: 98,
  m3Run: 165,
  flatIdle: 43,
  flatPull: 115,
  flatRun: 194,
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
  rpmPerHz?: number
  clutch?: number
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
  {
    idle: 31,
    shifts: [10, 18.3, 27, 37],
    gears: [15.3, 8.75, 6.1, 4.52, 3.65],
    layers: ['idle', 'low', 'sportPull', 'sportRun'],
    passing: 'sportPull',
    gain: 0.92,
    starter: { clip: 'start', rate: 1.06, delay: 0 },
    horn: 1.09,
    stop: 1.04,
    clutch: 0.141,
  }, // Dacia 1410 Sport
  {
    idle: 33.6,
    shifts: [10.1, 18.5, 27.1, 38.2],
    gears: [17.45, 9.45, 6.47, 4.6, 3.43],
    layers: ['idle', 'vftsPull', 'vftsRun'],
    passing: 'vftsPull',
    gain: 0.97,
    starter: { clip: 'start', rate: 1.19, delay: 0 },
    horn: 0.84,
    stop: 0.92,
    clutch: 0.101,
  }, // Lada VFTS
  {
    idle: 32.6,
    shifts: [12.4, 22, 32, 43],
    gears: [13.05, 7.68, 5.21, 3.95, 3.02],
    layers: ['idle', 'loganIntake', 'sportPull', 'turboRun'],
    passing: 'turboRun',
    gain: 0.85,
    starter: { clip: 'start', rate: 1.23, delay: 0 },
    horn: 1.17,
    stop: 1.13,
    clutch: 0.134,
  }, // Renault 5 Turbo
  {
    idle: 47,
    shifts: [15, 28, 47.5],
    gears: [17.82, 10.48, 6.44, 4.49],
    layers: ['v8Idle', 'v8Pull', 'v8Run'],
    passing: 'v8Pull',
    gain: 0.83,
    starter: { clip: 'start', rate: 0.77, delay: 0.15 },
    horn: 0.79,
    stop: 0.72,
    rpmPerHz: 15,
    clutch: 0.2,
  }, // 500 E
  {
    idle: 31.2,
    shifts: [13.4, 24.5, 35.9, 48.8],
    gears: [12.85, 7.08, 4.92, 3.7, 2.77],
    layers: ['idle', 'loganIntake', 'm3Pull', 'm3Run'],
    passing: 'm3Pull',
    gain: 0.88,
    starter: { clip: 'start', rate: 1.14, delay: 0 },
    horn: 0.92,
    stop: 1.15,
    clutch: 0.113,
  }, // M3 E30
  {
    idle: 44.5,
    shifts: [17.5, 32.2, 49.8],
    gears: [13.55, 7.77, 5.18, 3.62],
    layers: ['flatIdle', 'flatPull', 'flatRun'],
    passing: 'flatPull',
    gain: 0.91,
    starter: { clip: 'start', rate: 0.91, delay: 0.04 },
    horn: 0.98,
    stop: 0.91,
    rpmPerHz: 20,
    clutch: 0.135,
  }, // 911 Turbo
  {
    ...dacia,
    idle: 28.1,
    shifts: [6.5, 13.4, 21.1],
    gears: [11.1, 6.27, 4.18, 2.96],
    layers: ['idle', 'low', 'mid', 'sportPull'],
    gain: 0.91,
    horn: 1.168,
    stop: 1.087,
    starter: { clip: 'start', rate: 1.07, delay: 0.084 },
  }, // Dacia 1100
  {
    ...dacia,
    idle: 24.83,
    shifts: [5.3, 10.7, 17.1],
    gears: [11.66, 6.9, 4.67, 3.54],
    layers: ['idle', 'volgaLow', 'mid', 'high'],
    passing: 'low',
    gain: 1.034,
    horn: 0.847,
    stop: 0.86,
    starter: { clip: 'start', rate: 0.922, delay: 0.178 },
  }, // D6, geared for deliveries
  {
    ...dacia,
    idle: 28.8,
    shifts: [5.2, 11.1, 18.86],
    gears: [13.4, 7.53, 4.73, 3.49],
    layers: ['idle', 'low', 'aroPull', 'sportPull'],
    passing: 'aroPull',
    gain: 1.031,
    horn: 0.891,
    stop: 0.937,
    starter: { clip: 'start', rate: 0.967, delay: 0.119 },
  }, // ARO 10.4
  {
    idle: 14.34,
    shifts: [5.56, 11.8, 18.2],
    gears: [7.55, 4.33, 2.91, 2.246],
    layers: ['lastunIdle', 'lastunPull', 'lastunRun'],
    passing: 'lastunPull',
    gain: 0.876,
    starter: { clip: 'tripleStart', rate: 1.12, delay: 0.31 },
    horn: 1.372,
    stop: 1.246,
    rpmPerHz: 60,
    clutch: 0.171,
  }, // 126p, air-cooled twin
  {
    idle: 39.4,
    shifts: [6.14, 12.9, 21.1],
    gears: [16.4, 9.21, 6.24, 4.32],
    layers: ['trabantIdle', 'trabantPull', 'trabantRun'],
    passing: 'trabantRun',
    gain: 0.869,
    starter: { clip: 'tripleStart', rate: 1.053, delay: 0.284 },
    horn: 1.045,
    stop: 0.978,
    rpmPerHz: 20,
    clutch: 0.212,
  }, // Tourist, three two-stroke cylinders
  {
    ...dacia,
    idle: 24.9,
    shifts: [7.61, 15.77, 25.9],
    gears: [10.8, 5.95, 4.14, 3.15],
    layers: ['idle', 'volgaLow', 'loganIntake', 'vftsPull'],
    passing: 'volgaLow',
    gain: 1.02,
    horn: 0.822,
    stop: 0.887,
    starter: { clip: 'start', rate: 0.829, delay: 0.173 },
  }, // Moskvich
  {
    ...dacia,
    idle: 30.3,
    shifts: [7.92, 16.3, 25.3],
    gears: [10.41, 5.86, 4.053, 2.854],
    layers: ['idle', 'low', 'loganIntake', 'high'],
    passing: 'high',
    gain: 0.938,
    horn: 1.106,
    stop: 1.01,
    starter: { clip: 'start', rate: 1.11, delay: 0.081 },
  }, // Škoda
  {
    ...dacia,
    idle: 26.4,
    shifts: [7.28, 14.96, 24.36],
    gears: [10.33, 5.79, 3.92, 3.02],
    layers: ['idle', 'low', 'loganIntake', 'sportPull'],
    gain: 0.962,
    clutch: 0.178,
    horn: 0.976,
    stop: 0.956,
    starter: { clip: 'start', rate: 0.949, delay: 0.136 },
  }, // 1310 TX, carburetted four, four-speed transaxle
  {
    ...dacia,
    idle: 33.65,
    shifts: [9.18, 16.8, 24.36, 33.28],
    gears: [19.25, 10.72, 7.61, 5.57, 4.23],
    layers: ['idle', 'low', 'loganIntake', 'sportPull', 'sportRun'],
    passing: 'sportPull',
    gain: 0.934,
    clutch: 0.116,
    horn: 1.067,
    stop: 1.037,
    starter: { clip: 'start', rate: 1.081, delay: 0.062 },
  }, // A.C.R. 1310, short ratios for the climb
]

const service: Engine = {
  idle: 28.63,
  shifts: [5.35, 11.47, 18.6, 24.8],
  gears: [9.6, 5.44, 3.78, 2.85, 2.27],
  layers: ['dieselIdle', 'dieselPull', 'aroPull'],
  passing: 'dieselPull',
  gain: 1.097,
  horn: 0.764,
  stop: 0.786,
  starter: { clip: 'dieselStart', rate: 1.12, delay: 0.539 },
  rpmPerHz: 20,
}
export const engineFor = (style: number) => (style === vanStyle ? service : (fleet[style] ?? dacia))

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
  const profile = engineFor(style)
  const gear = !running || speed < 0 ? 0 : nextGear(profile, Math.min(previousGear, profile.shifts.length), speed)
  const truck = vehicles[style]?.heavy
  const loadHz = profile.rpmPerHz
    ? 300 / profile.rpmPerHz
    : truck || style === 11
      ? 5
      : style === 7 || style === 12 || style === 15
        ? 7
        : 11
  const hz = profile.idle + Math.abs(speed) * profile.gears[gear] + load * loadHz
  const rpmPerHz = profile.rpmPerHz ?? (truck ? 20 : style === 7 ? 40 : style === 11 ? 60 : 30)
  return { gear, hz, rpm: hz * rpmPerHz }
}
