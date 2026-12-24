import { beam } from './places.ts'

export type Key = 'Space' | 'KeyE' | 'KeyW'
/** One drawn movement. The figures read these names, so both sides stay in step. */
export type Move =
  | 'wait'
  | 'stand'
  | 'urcare'
  | 'mers'
  | 'cumpana'
  | 'saritura'
  | 'intoarcere'
  | 'roata'
  | 'val'
  | 'pirueta'
  | 'flic'
  | 'salto'
  | 'rondat'
  | 'drept'
  | 'land'
  | 'salute'
  | 'fall'
  | 'climb'
export type ElementId = Exclude<Move, 'wait' | 'stand' | 'land' | 'salute' | 'fall' | 'climb'>
export type LevelId = 'antrenament' | 'concurs' | 'finala'

interface Element {
  /** As it is called out in the hall. */
  name: string
  en: string
  key: Key
  /** Seconds of movement before the first cue and after the last. */
  before: number
  after: number
  /** Beats from the first cue to each further one. */
  taps?: readonly number[]
  /** Beats the key stays down. The release is judged like a tap. */
  hold?: number
  /** Metres travelled along the beam. Negative goes backwards. */
  travel: number
  /** Half turns on the spot. */
  turns?: number
  /** Sideways push left behind by an average performance, in rad/s. */
  shove: number
  /** Feet leave the beam for these seconds after the first cue. */
  air?: readonly [number, number]
  /** Runs straight into the next element. */
  linked?: boolean
}

export const elements: Record<ElementId, Element> = {
  urcare: {
    name: 'URCARE',
    en: 'Mount',
    key: 'Space',
    before: 1.15,
    after: 1.75,
    travel: 1.35,
    shove: 0.16,
    air: [-1.15, 1.1],
  },
  mers: {
    name: 'MERS PE VÂRFURI',
    en: 'Walk on toes',
    key: 'KeyW',
    before: 0.45,
    after: 0.55,
    taps: [1, 2],
    travel: 1.25,
    shove: 0.12,
  },
  cumpana: {
    name: 'CUMPĂNĂ',
    en: 'Arabesque',
    key: 'KeyW',
    before: 0.35,
    after: 1.05,
    hold: 3,
    travel: 0,
    shove: 0.2,
  },
  saritura: {
    name: 'SĂRITURĂ',
    en: 'Split leap',
    key: 'Space',
    before: 0.95,
    after: 1.45,
    travel: 1.05,
    shove: 0.26,
    air: [0, 0.52],
  },
  intoarcere: {
    name: 'ÎNTOARCERE',
    en: 'Half turn',
    key: 'KeyE',
    before: 0.5,
    after: 1.35,
    travel: 0,
    turns: 1,
    shove: 0.2,
  },
  roata: {
    name: 'ROATĂ',
    en: 'Cartwheel',
    key: 'Space',
    before: 0.95,
    after: 2.15,
    travel: 1.8,
    turns: 1,
    shove: 0.32,
    air: [0, 1.15],
  },
  val: { name: 'VAL', en: 'Body wave', key: 'KeyW', before: 0.4, after: 1.7, travel: 0, shove: 0.12 },
  pirueta: {
    name: 'PIRUETĂ',
    en: 'Full turn',
    key: 'KeyE',
    before: 0.6,
    after: 1.85,
    travel: 0,
    turns: 2,
    shove: 0.3,
  },
  flic: {
    name: 'RONDAT · FLIC',
    en: 'Round-off, back handspring',
    key: 'Space',
    before: 1.05,
    after: 0.86,
    taps: [2],
    travel: 3.4,
    turns: 1,
    shove: 0.2,
    air: [0, 3],
    linked: true,
  },
  salto: {
    name: 'SALTO ÎNAPOI',
    en: 'Back somersault',
    key: 'Space',
    before: 0.24,
    after: 0,
    travel: -1.95,
    shove: 0.2,
    air: [0, 9],
  },
  rondat: {
    name: 'COBORÂRE CU RONDAT',
    en: 'Round-off dismount',
    key: 'Space',
    before: 1.5,
    after: 0,
    travel: 4.1,
    turns: 1,
    shove: 0.2,
    air: [0, 9],
  },
  drept: {
    name: 'COBORÂRE',
    en: 'Stretched dismount',
    key: 'Space',
    before: 1.9,
    after: 0,
    travel: 4.35,
    shove: 0.2,
    air: [0, 9],
  },
}

/** Seconds from the dismount cue until the feet touch the mat. */
export const flights: Partial<Record<ElementId, number>> = { salto: 0.88, rondat: 1.12, drept: 0.86 }

interface Level {
  name: string
  /** Shown on the choice in the coach's list. */
  detail: string
  /** Beats per minute of the waltz. */
  tempo: number
  /** Seconds either side of the beat: spotless, good, late. */
  window: readonly [number, number, number]
  /** How quickly a lean grows, in 1/s². */
  tip: number
  /** Restless ankles, in rad/s². */
  tremble: number
  /** Element and its difficulty in thousandths of a point. */
  routine: readonly (readonly [ElementId, number])[]
}

export const levels: Record<LevelId, Level> = {
  antrenament: {
    name: 'Antrenament',
    detail: 'Slow waltz, wide timing, Nadia spots you · up to 9.00',
    tempo: 88,
    window: [0.15, 0.27, 0.46],
    tip: 1.7,
    tremble: 0.2,
    routine: [
      ['urcare', 200],
      ['mers', 300],
      ['cumpana', 500],
      ['intoarcere', 300],
      ['mers', 300],
      ['intoarcere', 300],
      ['saritura', 500],
      ['drept', 600],
    ],
  },
  concurs: {
    name: 'Concurs',
    detail: 'The county meet, with a cartwheel · up to 9.60',
    tempo: 104,
    window: [0.1, 0.19, 0.33],
    tip: 2.5,
    tremble: 0.31,
    routine: [
      ['urcare', 200],
      ['mers', 200],
      ['cumpana', 500],
      ['saritura', 400],
      ['intoarcere', 300],
      ['roata', 600],
      ['val', 300],
      ['mers', 300],
      ['rondat', 800],
    ],
  },
  finala: {
    name: 'Finala',
    detail: 'Ten elements, a back somersault off the end · up to 10',
    tempo: 116,
    window: [0.075, 0.145, 0.26],
    tip: 3.2,
    tremble: 0.4,
    routine: [
      ['urcare', 200],
      ['mers', 200],
      ['cumpana', 400],
      ['saritura', 400],
      ['intoarcere', 300],
      ['roata', 500],
      ['val', 200],
      ['pirueta', 500],
      ['flic', 700],
      ['salto', 600],
    ],
  },
}
/** What Nadia shows: short, slow and worth exactly ten. */
export const showpiece: Level['routine'] = [
  ['urcare', 400],
  ['mers', 600],
  ['cumpana', 1000],
  ['pirueta', 1000],
  ['drept', 1000],
]
export const levelIds = Object.keys(levels) as LevelId[]

export interface Cue {
  /** Seconds from the start of the music. */
  at: number
  kind: 'tap' | 'release'
}
export interface Step {
  id: ElementId
  value: number
  cues: Cue[]
  /** Seconds. The movement owns the figure between these two. */
  from: number
  to: number
  /** Metres along the beam from its middle, east positive. */
  s0: number
  s1: number
  /** 1 faces east. */
  d0: 1 | -1
  d1: 1 | -1
}
export interface Score {
  beat: number
  steps: Step[]
}

const entry = -beam.half - 0.72
const rest = 0.22

/** Lay the elements out on the downbeats of a waltz. Every first cue falls on
 * the first bar line that leaves room for the movement before it. */
export function arrange(level: LevelId, routine = levels[level].routine): Score {
  const beat = 60 / levels[level].tempo
  const bar = beat * 3
  const steps: Step[] = []
  let free = bar,
    s = entry,
    d: 1 | -1 = 1
  let linked = 0
  for (const [id, value] of routine) {
    const e = elements[id]
    const cue = linked || Math.ceil((free + rest + e.before) / bar - 1e-6) * bar
    const cues: Cue[] = [cue, ...(e.taps ?? []).map((n) => cue + n * beat)].map((at) => ({ at, kind: 'tap' }))
    if (e.hold) cues.push({ at: cue + e.hold * beat, kind: 'release' })
    const last = cues[cues.length - 1].at
    const to = last + (flights[id] ?? e.after)
    const s1: number = s + d * e.travel
    const d1: 1 | -1 = (e.turns ?? 0) % 2 ? (d === 1 ? -1 : 1) : d
    steps.push({ id, value, cues, from: linked ? free : cue - e.before, to, s0: s, s1, d0: d, d1 })
    free = to
    s = s1
    d = d1
    linked = e.linked ? last + beat * 2 : 0
    if (linked) free = linked - elements.salto.before
  }
  return { beat, steps }
}
