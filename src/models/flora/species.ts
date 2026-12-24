import type { Sprite } from './atlas.ts'

export type Species =
  'beech' | 'birch' | 'maple' | 'oak' | 'spruce' | 'fir' | 'hazel' | 'dogwood' | 'bramble' | 'fern'
export const kinds: readonly Species[] = [
  'beech',
  'birch',
  'maple',
  'oak',
  'spruce',
  'fir',
  'hazel',
  'dogwood',
  'bramble',
  'fern',
]
export const variants = 2

export type Habit = 'crown' | 'conifer' | 'shrub' | 'mound' | 'fronds'
export interface Trait {
  habit: Habit
  sprite: Sprite
  /** Height in metres of the modelled plant. Others are scaled from it. */
  tall: number
  /** Widest reach from the stem, metres. */
  reach: number
  /** Where the crown starts, as a share of the height. */
  foot: number
  /** Trunk radius at the ground, metres. */
  girth: number
  /** Leaves from summer green to the deepest autumn colour, linear RGB. */
  season: [number[], number[], number[], number[]]
  bark: number[]
  /** Contrast of the photographed bark. */
  rough: number
  /** Share of sunlight that comes through a leaf. */
  thin: number
}

const evergreen = (a: number[], b: number[]): Trait['season'] => [a, b, b, a]
export const traits: Record<Species, Trait> = {
  beech: {
    habit: 'crown',
    sprite: 'beech',
    tall: 21,
    reach: 4.6,
    foot: 0.3,
    girth: 0.31,
    season: [
      [0.043, 0.083, 0.014],
      [0.15, 0.17, 0.028],
      [0.42, 0.24, 0.04],
      [0.255, 0.082, 0.021],
    ],
    bark: [0.21, 0.212, 0.195],
    rough: 0.42,
    thin: 0.9,
  },
  birch: {
    habit: 'crown',
    sprite: 'birch',
    tall: 16,
    reach: 2.7,
    foot: 0.26,
    girth: 0.14,
    season: [
      [0.062, 0.112, 0.018],
      [0.24, 0.24, 0.026],
      [0.52, 0.35, 0.031],
      [0.44, 0.225, 0.024],
    ],
    bark: [0.62, 0.61, 0.57],
    rough: 1.15,
    thin: 1,
  },
  maple: {
    habit: 'crown',
    sprite: 'maple',
    tall: 16,
    reach: 4.1,
    foot: 0.27,
    girth: 0.23,
    season: [
      [0.047, 0.088, 0.016],
      [0.31, 0.225, 0.024],
      [0.5, 0.165, 0.022],
      [0.4, 0.038, 0.016],
    ],
    bark: [0.145, 0.13, 0.112],
    rough: 0.8,
    thin: 1,
  },
  oak: {
    habit: 'crown',
    sprite: 'oak',
    tall: 18,
    reach: 5,
    foot: 0.28,
    girth: 0.36,
    season: [
      [0.04, 0.072, 0.014],
      [0.115, 0.122, 0.021],
      [0.235, 0.145, 0.026],
      [0.17, 0.078, 0.022],
    ],
    bark: [0.12, 0.11, 0.096],
    rough: 1.05,
    thin: 0.65,
  },
  spruce: {
    habit: 'conifer',
    sprite: 'spruce',
    tall: 22,
    reach: 3.3,
    foot: 0.085,
    girth: 0.27,
    season: evergreen([0.021, 0.041, 0.017], [0.032, 0.054, 0.019]),
    bark: [0.115, 0.088, 0.07],
    rough: 0.9,
    thin: 0.24,
  },
  fir: {
    habit: 'conifer',
    sprite: 'fir',
    tall: 20,
    reach: 3.1,
    foot: 0.1,
    girth: 0.26,
    season: evergreen([0.018, 0.042, 0.022], [0.034, 0.066, 0.028]),
    bark: [0.155, 0.148, 0.137],
    rough: 0.7,
    thin: 0.24,
  },
  hazel: {
    habit: 'shrub',
    sprite: 'hazel',
    tall: 4,
    reach: 1.9,
    foot: 0.1,
    girth: 0.045,
    season: [
      [0.06, 0.108, 0.017],
      [0.2, 0.2, 0.024],
      [0.4, 0.27, 0.03],
      [0.27, 0.135, 0.028],
    ],
    bark: [0.125, 0.1, 0.075],
    rough: 0.6,
    thin: 1,
  },
  dogwood: {
    habit: 'shrub',
    sprite: 'dogwood',
    tall: 2.6,
    reach: 1.35,
    foot: 0.04,
    girth: 0.03,
    season: [
      [0.05, 0.094, 0.018],
      [0.19, 0.105, 0.026],
      [0.33, 0.055, 0.024],
      [0.27, 0.022, 0.022],
    ],
    bark: [0.2, 0.06, 0.04],
    rough: 0.4,
    thin: 0.95,
  },
  bramble: {
    habit: 'mound',
    sprite: 'bramble',
    tall: 1.2,
    reach: 1.45,
    foot: 0,
    girth: 0.014,
    season: [
      [0.035, 0.066, 0.015],
      [0.07, 0.088, 0.018],
      [0.19, 0.075, 0.02],
      [0.23, 0.032, 0.02],
    ],
    bark: [0.16, 0.07, 0.045],
    rough: 0.4,
    thin: 0.7,
  },
  fern: {
    habit: 'fronds',
    sprite: 'fern',
    tall: 0.95,
    reach: 0.85,
    foot: 0,
    girth: 0.01,
    season: [
      [0.052, 0.112, 0.018],
      [0.2, 0.2, 0.026],
      [0.36, 0.175, 0.026],
      [0.25, 0.078, 0.022],
    ],
    bark: [0.13, 0.08, 0.04],
    rough: 0.3,
    thin: 1,
  },
}
/** One number per modelled plant: species times variants plus variant. */
export const kindOf = (species: Species, variant: number) => kinds.indexOf(species) * variants + variant
