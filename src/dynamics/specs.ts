import { engineFor } from '../audio/engines.ts'
import { vanStyle, vehicleFor, vehicles } from '../fleet.ts'

/** F engine and drive in the nose, R engine in the nose driving the tail,
 * B engine at the back over the driven axle, 4 all wheels. */
type Layout = 'F' | 'R' | 'B' | '4'

/** What the tread is made for. Friction on dry asphalt, how much of it is left
 * once the tyre slides, and the slip where it peaks along and across. */
const treads = {
  narrow: { grip: 0.8, slide: 0.8, along: 0.13, across: 0.15, wet: 0.74, loose: 1 },
  radial: { grip: 0.87, slide: 0.79, along: 0.12, across: 0.135, wet: 0.79, loose: 1 },
  modern: { grip: 0.95, slide: 0.78, along: 0.11, across: 0.12, wet: 0.82, loose: 0.97 },
  rally: { grip: 1.04, slide: 0.84, along: 0.12, across: 0.125, wet: 0.86, loose: 1.2 },
  wide: { grip: 1.04, slide: 0.76, along: 0.1, across: 0.11, wet: 0.79, loose: 0.92 },
  mud: { grip: 0.79, slide: 0.86, along: 0.15, across: 0.17, wet: 0.8, loose: 1.24 },
  lorry: { grip: 0.69, slide: 0.79, along: 0.15, across: 0.17, wet: 0.76, loose: 1 },
}
export type Tread = (typeof treads)[keyof typeof treads]

type Row = {
  name: string
  layout: Layout
  /** Rated engine power, kW DIN. */
  power: number
  /** Share of the weight on the front axle, driver aboard. */
  nose: number
  /** Height of the centre of gravity, metres. */
  cg: number
  tread: keyof typeof treads
  /** Bounce frequency front and rear, Hz. Soft French cars sit near one. */
  ride: [number, number]
  /** Anti-roll bars, as a share of the springs' own roll stiffness. Below zero
   * for springs that stand closer together than the wheels. */
  bars?: [number, number]
  /** Height of the roll centres. A beam axle carries a high one. */
  pivots?: [number, number]
  /** Rear tyre grip against the front: wider rubber or higher pressure. */
  heel?: number
  /** Radians the rear wheels steer out of a bend when the push behind them
   * stops. Swing axles and semi-trailing arms are what makes a car snap. */
  toe?: number
  damping?: number
  /** Metres of bump before the rubber stop. */
  travel?: number
  /** Differential lock, 0 open to 1 solid. */
  lock?: number
  /** Full pedal, as a multiple of the car's weight, and its front share. */
  brakes?: [number, number]
  /** Mid-range torque above the rated figure. */
  flex?: number
  /** Metres from the middle of the footprint to the middle of the wheelbase. */
  shift?: number
  /** Half the distance between the axles of a tandem. */
  tandem?: number
  /** Body of a car the fleet list does not carry yet. */
  size?: { w: number; d: number; height: number; wheelbase: number; mass: number; top: number }
  /** Real test figures: seconds to 50 and to 100 km/h (80 for the slow ones). */
  real: { to50: number; to100?: number; to80?: number }
}
const beam: [number, number] = [0.06, 0.27]
const swing: [number, number] = [0.09, 0.13]
/** Leaf springs sit well inboard of the wheels: a tall car leans on them. */
const leaves = -0.4
const size = (w: number, d: number, height: number, wheelbase: number, mass: number, top: number) => ({
  w,
  d,
  height,
  wheelbase,
  mass,
  top,
})
const renault12: Omit<Row, 'name' | 'power' | 'real'> = {
  layout: 'F',
  nose: 0.585,
  cg: 0.53,
  tread: 'narrow',
  ride: [1.2, 1.36],
  bars: [0.42, 0.2],
  pivots: beam,
  damping: 0.27,
}

/** One row per style id. The body dimensions and the top speed come from the
 * fleet list; everything a driver feels in the seat is here. Power, weight and
 * test figures are the makers' own or from period road tests. */
const rows: Record<number, Row> = {
  0: { ...renault12, name: 'Dacia 1300', power: 42, real: { to50: 5.2, to100: 17.5 } },
  1: {
    ...renault12,
    name: 'Dacia Break',
    power: 40,
    nose: 0.55,
    ride: [1.2, 1.5],
    real: { to50: 5.4, to100: 18.8 },
  },
  2: {
    name: 'Oltcit Club',
    layout: 'F',
    power: 42,
    nose: 0.61,
    cg: 0.51,
    tread: 'narrow',
    ride: [1.12, 1.25],
    bars: [0.3, 0.3],
    pivots: swing,
    real: { to50: 4.7, to100: 15.2 },
  },
  3: {
    ...renault12,
    name: 'Dacia Nova',
    power: 53,
    nose: 0.61,
    tread: 'radial',
    real: { to50: 4.2, to100: 13.6 },
  },
  4: {
    name: 'Daewoo Cielo',
    layout: 'F',
    power: 59,
    nose: 0.61,
    cg: 0.52,
    tread: 'modern',
    ride: [1.35, 1.45],
    bars: [0.5, 0.15],
    pivots: swing,
    real: { to50: 4, to100: 12.6 },
  },
  5: { ...renault12, name: 'Dacia Liberta', power: 46, tread: 'radial', real: { to50: 4.7, to100: 15.4 } },
  6: {
    ...renault12,
    name: 'Dacia Papuc',
    power: 48,
    nose: 0.57,
    cg: 0.57,
    ride: [1.35, 2],
    shift: -0.15,
    real: { to50: 5.3, to100: 18.2 },
  },
  7: {
    name: 'Daewoo Tico',
    layout: 'F',
    power: 30,
    nose: 0.62,
    cg: 0.53,
    tread: 'narrow',
    ride: [1.35, 1.5],
    bars: [0.2, 0],
    pivots: beam,
    real: { to50: 4.8, to100: 17 },
  },
  8: { ...renault12, name: 'Dacia 1300', power: 41, real: { to50: 5.2, to100: 17.5 } },
  9: {
    name: 'DAC 26.280',
    layout: 'R',
    power: 188,
    nose: 0.36,
    cg: 1.22,
    tread: 'lorry',
    ride: [1.6, 2.2],
    bars: [0.3, 0.5],
    pivots: [0.45, 0.75],
    damping: 0.4,
    travel: 0.11,
    brakes: [0.52, 0.42],
    flex: 0.2,
    shift: -0.095,
    tandem: 0.68,
    real: { to50: 13.5, to80: 38 },
  },
  10: {
    name: 'ROMAN 8.135 F',
    layout: 'R',
    power: 104,
    nose: 0.4,
    cg: 1.12,
    tread: 'lorry',
    ride: [1.55, 2.1],
    bars: [0.25, 0.4],
    pivots: [0.42, 0.68],
    damping: 0.38,
    travel: 0.11,
    brakes: [0.55, 0.45],
    flex: 0.2,
    shift: -0.21,
    real: { to50: 13, to80: 39 },
  },
  11: {
    name: 'Dacia 500 Lăstun',
    layout: 'F',
    power: 15.2,
    nose: 0.61,
    cg: 0.51,
    tread: 'narrow',
    ride: [1.45, 1.6],
    pivots: swing,
    real: { to50: 7.6, to80: 24 },
  },
  12: {
    name: 'Trabant 601',
    layout: 'F',
    power: 19,
    nose: 0.58,
    cg: 0.53,
    tread: 'narrow',
    ride: [1.5, 1.7],
    pivots: swing,
    flex: 0.18,
    real: { to50: 7.6, to80: 21 },
  },
  13: {
    name: 'Dacia Logan',
    layout: 'F',
    power: 55,
    nose: 0.61,
    cg: 0.55,
    tread: 'modern',
    ride: [1.3, 1.45],
    bars: [0.5, 0.1],
    pivots: swing,
    real: { to50: 4.2, to100: 13 },
  },
  14: {
    name: 'GAZ-24 Volga',
    layout: 'R',
    power: 70,
    nose: 0.53,
    cg: 0.57,
    tread: 'narrow',
    ride: [1.12, 1.3],
    bars: [0.75, 0],
    pivots: beam,
    heel: 0.99,
    damping: 0.24,
    real: { to50: 5.6, to100: 19 },
  },
  15: {
    name: 'ARO 244',
    layout: '4',
    power: 61,
    nose: 0.54,
    cg: 0.7,
    tread: 'mud',
    ride: [1.6, 1.95],
    bars: [0, leaves],
    pivots: [0.12, 0.38],
    travel: 0.12,
    real: { to50: 6.9, to100: 26 },
  },
  16: {
    ...renault12,
    name: 'Dacia 1410 Sport',
    power: 74,
    cg: 0.48,
    tread: 'rally',
    ride: [1.75, 1.9],
    bars: [0.3, 0.6],
    damping: 0.4,
    lock: 0.3,
    real: { to50: 3.5, to100: 9.8 },
  },
  17: {
    name: 'Lada 2105 VFTS',
    layout: 'R',
    power: 118,
    nose: 0.52,
    cg: 0.49,
    tread: 'rally',
    ride: [1.9, 1.9],
    bars: [0.6, 0.1],
    pivots: beam,
    damping: 0.42,
    lock: 0.6,
    flex: 0.12,
    real: { to50: 3, to100: 7.7 },
  },
  18: {
    name: 'Renault 5 Turbo',
    layout: 'B',
    power: 118,
    nose: 0.41,
    cg: 0.46,
    tread: 'wide',
    ride: [1.85, 2.1],
    bars: [0.9, 0.3],
    pivots: swing,
    heel: 1.12,
    damping: 0.42,
    lock: 0.25,
    real: { to50: 2.7, to100: 7 },
  },
  19: {
    name: 'Mercedes-Benz 500 E',
    layout: 'R',
    power: 240,
    nose: 0.55,
    cg: 0.52,
    tread: 'wide',
    ride: [1.35, 1.5],
    bars: [0.8, 0.35],
    pivots: swing,
    heel: 1.03,
    damping: 0.38,
    lock: 0.2,
    real: { to50: 2.7, to100: 6.1 },
  },
  20: {
    name: 'BMW M3 E30',
    layout: 'R',
    power: 147,
    nose: 0.52,
    cg: 0.47,
    tread: 'wide',
    ride: [1.8, 2],
    bars: [0.7, 0.45],
    pivots: swing,
    heel: 1.01,
    damping: 0.44,
    lock: 0.35,
    flex: 0.1,
    real: { to50: 2.7, to100: 6.7 },
  },
  21: {
    name: 'Porsche 911 Turbo (930)',
    layout: 'B',
    power: 221,
    nose: 0.4,
    cg: 0.48,
    tread: 'wide',
    ride: [1.7, 1.95],
    bars: [0.9, 0.4],
    pivots: swing,
    heel: 1.08,
    toe: 1.8,
    damping: 0.4,
    lock: 0.3,
    shift: -0.13,
    real: { to50: 2.2, to100: 5.4 },
  },
  22: {
    name: 'Dacia 1100',
    layout: 'B',
    power: 34,
    nose: 0.4,
    cg: 0.53,
    tread: 'narrow',
    ride: [1.2, 1.35],
    bars: [0.6, 0],
    pivots: [0.06, 0.3],
    heel: 1.06,
    damping: 0.26,
    real: { to50: 5.2, to100: 18.5 },
  },
  23: {
    name: 'Dacia D6 Estafette',
    layout: 'F',
    power: 32,
    nose: 0.56,
    cg: 0.74,
    tread: 'narrow',
    ride: [1.4, 1.65],
    bars: [0.4, 0.2],
    pivots: swing,
    real: { to50: 7.6, to80: 21 },
  },
  24: {
    name: 'ARO 10.4',
    layout: '4',
    power: 46,
    nose: 0.56,
    cg: 0.62,
    tread: 'mud',
    ride: [1.6, 1.8],
    bars: [0.1, leaves],
    pivots: [0.12, 0.3],
    travel: 0.11,
    real: { to50: 6, to100: 22 },
  },
  25: {
    name: 'Polski Fiat 126p',
    layout: 'B',
    power: 16.4,
    nose: 0.4,
    cg: 0.51,
    tread: 'narrow',
    ride: [1.45, 1.6],
    bars: [0.2, 0],
    pivots: [0.06, 0.2],
    heel: 1.06,
    real: { to50: 7.4, to80: 22 },
  },
  26: {
    name: 'Wartburg 353 Tourist',
    layout: 'F',
    power: 37,
    nose: 0.56,
    cg: 0.56,
    tread: 'narrow',
    ride: [1.12, 1.3],
    bars: [0.2, 0.2],
    pivots: swing,
    flex: 0.18,
    real: { to50: 6, to100: 21 },
  },
  27: {
    name: 'Moskvich 412',
    layout: 'R',
    power: 55,
    nose: 0.54,
    cg: 0.55,
    tread: 'narrow',
    ride: [1.25, 1.45],
    bars: [0.8, 0],
    pivots: beam,
    heel: 1,
    real: { to50: 5, to100: 16.5 },
  },
  28: {
    name: 'Škoda 120 L',
    layout: 'B',
    power: 40,
    nose: 0.39,
    cg: 0.5,
    tread: 'narrow',
    ride: [1.25, 1.4],
    bars: [0.7, 0],
    pivots: [0.06, 0.28],
    heel: 1.07,
    real: { to50: 5.1, to100: 17 },
  },
  29: { ...renault12, name: 'Dacia 1310 TX', power: 48, tread: 'radial', real: { to50: 4.7, to100: 15 } },
  30: {
    ...renault12,
    name: 'Dacia 1310 A.C.R.',
    power: 79,
    cg: 0.48,
    tread: 'rally',
    ride: [1.8, 1.95],
    bars: [0.3, 0.6],
    damping: 0.42,
    lock: 0.35,
    real: { to50: 3.4, to100: 9.4 },
  },
  31: {
    name: 'Ministry van',
    layout: 'R',
    power: 70,
    nose: 0.5,
    cg: 0.82,
    tread: 'narrow',
    ride: [1.45, 1.8],
    bars: [0.9, 0],
    pivots: beam,
    travel: 0.1,
    real: { to50: 7, to100: 26 },
  },
  32: {
    name: 'Lada 1200',
    layout: 'R',
    power: 47,
    nose: 0.53,
    cg: 0.55,
    tread: 'narrow',
    ride: [1.3, 1.45],
    bars: [0.8, 0],
    pivots: beam,
    heel: 1,
    size: size(1.611, 4.073, 1.44, 2.424, 955, 35.6),
    real: { to50: 5.1, to100: 17 },
  },
  33: {
    name: 'Lada 2107',
    layout: 'R',
    power: 57,
    nose: 0.54,
    cg: 0.55,
    tread: 'narrow',
    ride: [1.3, 1.45],
    bars: [0.8, 0],
    pivots: beam,
    heel: 1,
    size: size(1.62, 4.145, 1.446, 2.424, 1030, 38.3),
    real: { to50: 4.7, to100: 15.4 },
  },
  34: {
    name: 'Lada Niva',
    layout: '4',
    power: 55,
    nose: 0.58,
    cg: 0.62,
    tread: 'mud',
    ride: [1.45, 1.6],
    bars: [0.35, 0],
    pivots: [0.1, 0.34],
    travel: 0.12,
    size: size(1.68, 3.74, 1.64, 2.2, 1150, 33.6),
    real: { to50: 5.4, to100: 19 },
  },
  35: {
    name: 'Polski Fiat 125p',
    layout: 'R',
    power: 55,
    nose: 0.53,
    cg: 0.55,
    tread: 'narrow',
    ride: [1.25, 1.55],
    bars: [0.8, 0],
    pivots: beam,
    heel: 1,
    size: size(1.625, 4.226, 1.44, 2.505, 990, 38),
    real: { to50: 4.8, to100: 16 },
  },
  36: {
    name: 'GAZ-21 Volga',
    layout: 'R',
    power: 49,
    nose: 0.53,
    cg: 0.61,
    tread: 'narrow',
    ride: [1.05, 1.25],
    bars: [0.75, 0],
    pivots: beam,
    heel: 0.99,
    damping: 0.23,
    size: size(1.8, 4.81, 1.62, 2.7, 1460, 34),
    real: { to50: 7, to100: 27 },
  },
  37: {
    name: 'GAZ-24 Cabriolet',
    layout: 'R',
    power: 63,
    nose: 0.52,
    cg: 0.54,
    tread: 'narrow',
    ride: [1.1, 1.25],
    bars: [0.75, 0],
    pivots: beam,
    heel: 0.99,
    damping: 0.24,
    size: size(1.82, 4.735, 1.44, 2.8, 1550, 37.5),
    real: { to50: 5.8, to100: 20.5 },
  },
  38: {
    name: 'Renault 4',
    layout: 'F',
    power: 23,
    nose: 0.57,
    cg: 0.55,
    tread: 'narrow',
    ride: [1, 1.1],
    bars: [0.32, 0.12],
    pivots: swing,
    damping: 0.24,
    travel: 0.14,
    size: size(1.485, 3.669, 1.55, 2.42, 695, 30.5),
    real: { to50: 6.5, to80: 17 },
  },
  39: {
    name: 'Citroën 2CV',
    layout: 'F',
    power: 19.5,
    nose: 0.59,
    cg: 0.52,
    tread: 'narrow',
    ride: [0.94, 0.98],
    bars: [0.5, 0.35],
    pivots: [0.05, 0.05],
    damping: 0.2,
    travel: 0.17,
    size: size(1.48, 3.83, 1.6, 2.4, 585, 28.8),
    real: { to50: 6.6, to80: 17.5 },
  },
  40: {
    name: 'Alfa Romeo Spider',
    layout: 'R',
    power: 94,
    nose: 0.53,
    cg: 0.48,
    tread: 'radial',
    ride: [1.4, 1.5],
    bars: [0.9, 0.2],
    pivots: beam,
    lock: 0.2,
    size: size(1.63, 4.12, 1.29, 2.25, 1040, 48),
    real: { to50: 3.2, to100: 9.6 },
  },
  41: {
    name: 'Mercedes-Benz 280 SL',
    layout: 'R',
    power: 136,
    nose: 0.54,
    cg: 0.5,
    tread: 'radial',
    ride: [1.25, 1.4],
    bars: [0.9, 0.2],
    pivots: swing,
    size: size(1.79, 4.39, 1.3, 2.46, 1500, 52),
    real: { to50: 3.4, to100: 9.8 },
  },
  42: {
    name: 'Opel Kadett',
    layout: 'F',
    power: 44,
    nose: 0.61,
    cg: 0.52,
    tread: 'radial',
    ride: [1.35, 1.5],
    bars: [0.4, 0.2],
    pivots: swing,
    size: size(1.666, 3.998, 1.4, 2.52, 880, 39),
    real: { to50: 4.5, to100: 14.5 },
  },
  43: {
    name: 'Ford Capri',
    layout: 'R',
    power: 74,
    nose: 0.55,
    cg: 0.5,
    tread: 'radial',
    ride: [1.4, 1.6],
    bars: [0.9, 0.1],
    pivots: beam,
    heel: 1,
    size: size(1.7, 4.34, 1.35, 2.56, 1050, 46),
    real: { to50: 3.8, to100: 11.4 },
  },
  44: {
    name: 'UAZ-469',
    layout: '4',
    power: 50,
    nose: 0.55,
    cg: 0.75,
    tread: 'mud',
    ride: [1.6, 1.9],
    bars: [leaves, leaves],
    pivots: [0.36, 0.38],
    travel: 0.12,
    size: size(1.785, 4.025, 1.95, 2.38, 1650, 29),
    real: { to50: 7.2, to80: 20 },
  },
  45: {
    name: 'MAN 19.280',
    layout: 'R',
    power: 185,
    nose: 0.63,
    cg: 1.05,
    tread: 'lorry',
    ride: [1.55, 2.2],
    bars: [0.4, 0.5],
    pivots: [0.45, 0.75],
    damping: 0.4,
    travel: 0.11,
    brakes: [0.62, 0.58],
    flex: 0.22,
    shift: 0.12,
    size: size(2.49, 6.05, 2.9, 3.5, 6900, 26),
    real: { to50: 7.6, to80: 19 },
  },
  46: {
    name: 'ARO 240',
    layout: '4',
    power: 61,
    nose: 0.55,
    cg: 0.68,
    tread: 'mud',
    ride: [1.6, 1.9],
    bars: [0, leaves],
    pivots: [0.12, 0.38],
    travel: 0.12,
    size: size(1.775, 4.033, 1.9, 2.35, 1580, 31.6),
    real: { to50: 6.3, to100: 24 },
  },
  47: {
    ...renault12,
    name: 'Dacia 1410 Cabrio',
    power: 48,
    cg: 0.5,
    tread: 'radial',
    size: size(1.64, 4.16, 1.34, 2.44, 960, 37.5),
    real: { to50: 4.6, to100: 14.6 },
  },
  48: {
    name: 'Trabant Tramp',
    layout: 'F',
    power: 17.6,
    nose: 0.58,
    cg: 0.53,
    tread: 'narrow',
    ride: [1.5, 1.7],
    pivots: swing,
    flex: 0.18,
    size: size(1.51, 3.48, 1.49, 2.02, 645, 27.5),
    real: { to50: 7.8, to80: 22.5 },
  },
}
export const specified = Object.keys(rows).map(Number)

const gravity = 9.81
/** Drivers hold a gear well past the easy shift the gauges are drawn for. */
export const fullShift = 1.3
/** Ground speed of the reverse gear at full power. */
const backwards = 10.6

export type WheelSpec = {
  /** Metres ahead of and to the right of the centre of gravity. */
  x: number
  y: number
  front: boolean
  right: boolean
  driven: boolean
  /** Newtons at rest, all told and on the spring alone. */
  load: number
  spring: number
  bump: number
  rebound: number
  tyre: number
  unsprung: number
  inertia: number
  grip: number
  /** Newton metres at the full pedal. */
  brake: number
  hand: number
}

export type Spec = ReturnType<typeof derive>
function derive(style: number) {
  const row = rows[style] ?? rows[0]
  const known = style === vanStyle ? vehicleFor({ style }) : vehicles[style]
  const body = known ?? row.size ?? vehicles[0]
  const { mass, wheelbase, w, d, height, top } = body
  const truck = mass > 3500
  const tread = treads[row.tread]
  const radius = truck ? (row.tandem ? 0.531 : 0.457) : wheelbase * 0.07 + 0.12 + (row.layout === '4' ? 0.035 : 0)
  const middle = row.shift ?? -0.015
  // Axle positions from the middle of the footprint, forward positive.
  const front = wheelbase / 2 - middle,
    rear = -wheelbase / 2 - middle
  const centre = rear + wheelbase * row.nose
  const track = w * 0.422
  const tails = row.tandem ? [rear + row.tandem, rear - row.tandem] : [rear]
  const axles = [front, ...tails]
  const unsprung = truck ? 330 : 17 + mass * 0.018
  const [frontDrive, rearDrive] = [row.layout === 'F' || row.layout === '4', row.layout !== 'F']
  // Set so the front wheels always give way first, see the valve in vehicle.ts.
  const [pedal, bias] = row.brakes ?? [1.08, 1 - 0.92 * (1 - row.nose)]
  const heel = row.heel ?? 1
  const zeta = row.damping ?? 0.3
  const wheels: WheelSpec[] = axles.flatMap((at, axle) => {
    const tail = axle > 0
    const share = (tail ? (1 - row.nose) / tails.length : row.nose) / 2
    const sprung = Math.max(mass * share - unsprung, mass * share * 0.6)
    const hz = row.ride[tail ? 1 : 0]
    const spring = sprung * (2 * Math.PI * hz) ** 2
    const damper = 2 * zeta * Math.sqrt(spring * sprung)
    const brake = (pedal * mass * gravity * radius * (tail ? (1 - bias) / tails.length : bias)) / 2
    return [-1, 1].map((side) => ({
      x: at - centre,
      y: side * track,
      front: !tail,
      right: side > 0,
      driven: tail ? rearDrive : frontDrive,
      load: mass * share * gravity,
      spring,
      bump: damper * 0.75,
      rebound: damper * 1.25,
      // Firm enough to sink about two centimetres under the car.
      tyre: (mass * share * gravity) / (truck ? 0.028 : 0.0185),
      unsprung,
      inertia: truck ? 13 * (tail ? 1.8 : 1) : 0.45 + radius * radius * unsprung * 0.27,
      grip: tail ? heel : 1,
      brake,
      hand: tail ? (truck ? 0.95 : 1.3) * mass * gravity * share * radius : 0,
    }))
  })
  const engine = engineFor(style)
  // Speed at rated power in each gear. The last one is a shade long.
  const gates = engine.shifts.map((v) => Math.min(v * fullShift, top * 0.97))
  gates.push(Math.max(top * 1.03, (gates.at(-1) ?? 0) * 1.12))
  const roll = (axle: number) => {
    const spring = wheels.find((p) => p.front === !axle)!.spring
    return 2 * spring * track * track * (row.bars?.[axle] ?? 0)
  }
  const pivots = row.pivots ?? beam
  const drivetrain = row.layout === '4' ? 0.8 : row.layout === 'R' ? 0.86 : 0.89
  const watts = row.power * 1000 * drivetrain
  // The shape of the body, unless the makers' top speed needs a cleaner one.
  const drag = Math.min(0.5 * 1.22 * w * height * (truck ? 0.6 : 0.29), (0.86 * watts) / top ** 3)
  return {
    style,
    name: row.name,
    layout: row.layout,
    real: row.real,
    truck,
    mass,
    w,
    d,
    top,
    wheelbase,
    track,
    radius,
    tread,
    /** Centre of gravity ahead of the middle of the footprint, and above the road. */
    centre,
    cg: row.cg,
    nose: row.nose,
    wheels,
    yaw:
      mass * wheelbase * wheelbase * row.nose * (1 - row.nose) * (truck ? 1.12 : row.layout === 'B' ? 0.92 : 0.98),
    pitch: 0.92 * mass * wheelbase * wheelbase * row.nose * (1 - row.nose),
    roll: (mass * (w * w + height * height)) / 13,
    bars: [roll(0), roll(1)] as const,
    pivots,
    toe: row.toe ?? (row.layout === 'B' ? 0.3 : 0),
    travel: row.travel ?? 0.085,
    watts,
    flex: row.flex ?? 0.25,
    boost: known && 'tune' in known ? (known.tune?.boost ?? 0) : 0,
    /** Joules in the turning engine at rated speed. */
    flywheel: row.power * (truck ? 330 : row.tread === 'rally' ? 280 : 400),
    gates,
    engine,
    reverse: backwards,
    lock: row.lock ?? (row.layout === '4' ? 0.12 : 0),
    transfer: row.layout === '4',
    drag,
    roller: truck ? 0.0085 : 0.0135,
    /** Largest angle of the road wheels. */
    steer: truck ? 0.66 : 0.6,
    pedal,
    clutch: engine.clutch ?? (truck ? 0.5 : 0.3),
  }
}

const cache = new Map<number, Spec>()
export function specFor(style: number) {
  let spec = cache.get(style)
  if (!spec) cache.set(style, (spec = derive(style)))
  return spec
}
