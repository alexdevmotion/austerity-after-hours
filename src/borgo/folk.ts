import type { Resident } from '../life/residents.ts'
import type { Simulation } from '../simulation.ts'
import { basket, chopping, crook } from './sites.ts'

const cutter = 'Nea Onisim',
  shepherd = 'Badea Grigore',
  picker = 'Lelea Nastasia',
  carter = 'Moș Dănilă'
export const craft = { cutter, shepherd, picker, carter } as const

/** Three people with work to do along the road, drawn with the other
 * neighbours of the collective. */
export const folk: Resident[] = [
  { ref: cutter, pos: chopping, seed: 2, outfit: 'farmer', task: 'work' },
  { ref: shepherd, pos: crook, seed: 9, outfit: 'farmer', task: 'greet' },
  { ref: picker, pos: basket, seed: 7, outfit: 'neighbour', task: 'chat' },
]

const lines: Record<string, readonly string[]> = {
  [cutter]: [
    'Lemnul bun pleacă la export. Nouă ne rămâne rumegușul, și ăla pe cartelă.',
    'De la hotel mi-au cerut scânduri de doi metri, cu capac. N-am întrebat.',
    'Drujba e la reparat din ’84. Toporul nu cere piese.',
  ],
  [shepherd]: [
    'Am declarat treizeci de oi. Una-i lup, da’ la recensământ a zis și el „bee”.',
    'De câine să nu te temi. Te vrea doar la numărătoare.',
    'Când coboară ceața, oile se strâng singure. Domnul de sus zice că numai se uită.',
  ],
  [picker]: [
    'Hribii îi predau la cooperativă. Pe ăia roșii îi țin pentru control.',
    'Usturoi am, da’ nu-i de vânzare. Pe aici ține loc de valută.',
    'Dacă vezi un domn cu pelerină, să nu-i spui că m-ai văzut cu usturoi.',
  ],
  [carter]: [
    'Nu claxona, că el n-a dat examen la semne.',
    'Un cal-putere, și nici ăla pe benzină. La mine nu se aplică duminica fără soț.',
    'Lada aia lungă? Pentru hotel. Mi-au zis să nu mă uit înapoi.',
  ],
}
const pause = 34

/** One remark for whoever stops beside them on foot. */
export class Gossip {
  private next = new Map<string, number>()
  private turn = new Map<string, number>()

  hear(g: Simulation, ref: string) {
    const said = lines[ref]
    if (!said || g.state.driving || g.state.stars || g.life.panel) return
    if (g.time < g.lineEnd + 1.5 || g.time < (this.next.get(ref) ?? 0)) return
    const i = this.turn.get(ref) ?? 0
    this.turn.set(ref, (i + 1) % said.length)
    this.next.set(ref, g.time + pause)
    g.line(ref + '|' + said[i])
  }
  reset() {
    this.next.clear()
    this.turn.clear()
  }
}

/** Seconds from the start of one stroke to the next, the moment within it
 * when the axe lands, and the length of five strokes and a breather. */
const stroke = 2,
  strokes = 5,
  round = 15.5
export const landing = 0.62
/** Progress of the current stroke from 0 to 1, or -1 while he rests. */
export function axeStroke(time: number) {
  const t = time % round
  return t < stroke * strokes ? (t % stroke) / stroke : -1
}
