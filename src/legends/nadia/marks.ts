import { elements, type ElementId, type LevelId } from './elements.ts'

/** All marks are thousandths of a point, so sums stay exact. */
export type Quality = 'curat' | 'bun' | 'tarziu' | 'ratat'
export interface Fault {
  text: string
  marks: number
}
export interface Mark {
  id: ElementId
  value: number
  quality: Quality
  /** Largest lean while the element lasted, in radians. */
  sway: number
  /** Falls while it lasted. */
  fell: number
}
export interface Landing {
  quality: Quality
  /** Small and large steps taken to stay up. */
  steps: number
  lunges: number
  sat: boolean
}
export interface Protocol {
  level: LevelId
  rows: { name: string; value: number; earned: number; faults: Fault[]; judges: [number, number, number] }[]
  difficulty: number
  /** Out of 5000, one per judge. */
  execution: [number, number, number]
  average: number
  landing: number
  landingFaults: Fault[]
  falls: number
  total: number
}

/** Seated in this order, left to right as the hall sees them. */
export const judges = [
  { name: 'Aurelia Pârvu', note: 'internațională, a fost la Ruse' },
  { name: 'Sorina Dumitrache', note: 'trimisă de la bufet' },
  { name: 'Petre Bârsan', note: 'împrumutat de la lupte' },
] as const
export const fallCost = 500

const timing: Record<Quality, Fault | undefined> = {
  curat: undefined,
  bun: { text: 'ritm ușor întârziat', marks: 50 },
  tarziu: { text: 'ezitare', marks: 150 },
  ratat: { text: 'element pierdut', marks: 400 },
}
/** What the judges call a poor line in each element. */
const line: Record<ElementId, string> = {
  urcare: 'genunchi pe bârnă',
  mers: 'talpă căzută',
  cumpana: 'picior sub orizontală',
  saritura: 'genunchi îndoiți',
  intoarcere: 'călcâi pe bârnă',
  roata: 'picioare depărtate',
  val: 'spate rigid',
  pirueta: 'rotație incompletă',
  flic: 'brațe îndoite',
  salto: 'grupare lejeră',
  rondat: 'picioare depărtate',
  drept: 'corp arcuit',
}

export function faults(mark: Mark): Fault[] {
  const list: Fault[] = []
  const late = timing[mark.quality]
  if (late) list.push(late)
  if (mark.quality === 'tarziu') list.push({ text: line[mark.id], marks: 100 })
  if (mark.fell) return list
  if (mark.sway >= 0.32) list.push({ text: 'dezechilibru mare', marks: 300 })
  else if (mark.sway >= 0.22) list.push({ text: 'dezechilibru', marks: 100 })
  else if (mark.sway >= 0.145) list.push({ text: 'corecție de echilibru', marks: 50 })
  return list
}

/** The first judge reads every fault as written. The second lets half of the
 * smallest ones go. The third came over from wrestling and respects effort,
 * though not hesitation. */
function reads(judge: number, f: Fault, row: number) {
  if (judge === 1 && f.marks === 50 && row % 2) return 0
  if (judge === 2) return f.marks >= 150 ? f.marks + 50 : f.marks === 100 ? 50 : f.marks
  return f.marks
}

export function landingFaults(l: Landing): Fault[] {
  const list: Fault[] = []
  const late = { curat: 0, bun: 50, tarziu: 150, ratat: 300 }[l.quality]
  if (late) list.push({ text: 'amortizare', marks: late })
  if (l.steps) list.push({ text: l.steps > 1 ? l.steps + ' pași mici' : 'pas mic', marks: l.steps * 100 })
  if (l.lunges) list.push({ text: l.lunges > 1 ? l.lunges + ' pași mari' : 'pas mare', marks: l.lunges * 300 })
  if (l.sat) list.push({ text: 'așezat pe saltea', marks: 500 })
  return list
}

export function protocol(level: LevelId, marks: readonly Mark[], landing: Landing): Protocol {
  const execution: [number, number, number] = [5000, 5000, 5000]
  let difficulty = 0,
    falls = 0
  const rows = marks.map((mark, i) => {
    const { id, value } = mark
    const list = faults(mark)
    const earned = mark.quality === 'ratat' || mark.fell ? 0 : value
    const taken = [0, 1, 2].map((j) => list.reduce((sum, f) => sum + reads(j, f, i), 0)) as [
      number,
      number,
      number,
    ]
    taken.forEach((n, j) => (execution[j] = Math.max(0, execution[j] - n)))
    difficulty += earned
    falls += mark.fell
    return { name: elements[id].name, value, earned, faults: list, judges: taken }
  })
  const spots = landingFaults(landing)
  const stuck = Math.max(0, 1000 - spots.reduce((sum, f) => sum + f.marks, 0))
  const average = (execution[0] + execution[1] + execution[2]) / 3
  const total = Math.max(0, Math.round(difficulty + average + stuck - falls * fallCost))
  return {
    level,
    rows,
    difficulty,
    execution,
    average,
    landing: stuck,
    landingFaults: spots,
    falls,
    total,
  }
}

/** The board was bought with three digits. "Nota zece nu există." */
export function board(total: number) {
  const digits = total >= 10000 ? '100' : String(Math.floor(total / 10)).padStart(3, '0')
  return digits[0] + '.' + digits.slice(1)
}
export const written = (thousandths: number, places = 3) =>
  (Math.round(thousandths) / 1000).toFixed(places).replace('.', ',')
