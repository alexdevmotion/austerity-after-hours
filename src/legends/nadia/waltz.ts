/** Mrs Viorica's one waltz, written for this hall. Three beats to the bar,
 * in D, for a left hand that keeps time and a right hand that remembers. */
export interface Note {
  /** Beats from the first bar line. */
  at: number
  /** MIDI number. */
  key: number
  beats: number
  /** 0…1. */
  touch: number
}
/** Bass, then the chord for beats two and three. */
const chords: Record<string, readonly number[]> = {
  D: [38, 57, 62, 66],
  Da: [45, 57, 62, 66],
  Bm: [35, 54, 59, 62],
  G: [43, 55, 59, 62],
  A7: [45, 55, 61, 64],
  Ae: [40, 55, 57, 61],
  Fm: [42, 57, 61, 66],
  Em: [40, 55, 59, 64],
  Gm: [43, 58, 62, 64],
  E7: [40, 56, 59, 62],
  Fs: [42, 58, 61, 64],
}
/** One entry a bar: harmony, then pitch and length in beats. 0 is a rest. */
const bars: readonly (readonly [keyof typeof chords, ...number[]])[] = [
  ['D'],
  ['A7'],
  ['D', 69, 1, 78, 1.5, 76, 0.5],
  ['Bm', 74, 2, 73, 0.5, 74, 0.5],
  ['G', 71, 1, 79, 1.5, 78, 0.5],
  ['A7', 76, 2.5, 0, 0.5],
  ['Fm', 73, 1, 81, 1.5, 79, 0.5],
  ['G', 79, 0.5, 78, 0.5, 74, 1, 71, 1],
  ['Em', 76, 1, 67, 0.5, 71, 0.5, 76, 1],
  ['Ae', 73, 2, 76, 0.5, 79, 0.5],
  ['D', 78, 1, 81, 1, 86, 1],
  ['Bm', 83, 1.5, 81, 0.5, 78, 1],
  ['Gm', 79, 1, 82, 1.5, 81, 0.5],
  ['Da', 78, 2, 74, 1],
  ['E7', 68, 0.5, 71, 0.5, 76, 1, 74, 1],
  ['A7', 73, 1, 76, 0.5, 73, 0.5, 69, 1],
  ['Bm', 71, 1, 74, 0.5, 78, 0.5, 83, 1],
  ['Fs', 82, 1.5, 78, 0.5, 73, 1],
  ['Bm', 74, 1, 78, 0.5, 76, 0.5, 74, 1],
  ['G', 71, 2, 67, 1],
  ['Em', 76, 0.5, 74, 0.5, 76, 1, 79, 1],
  ['A7', 81, 1, 85, 0.5, 83, 0.5, 79, 1],
  ['D', 78, 1, 81, 1, 86, 1],
  ['A7', 85, 1, 83, 0.5, 79, 0.5, 76, 1],
]
/** The vamp is played once. After it the waltz goes round. */
const vamp = 2
export const barCount = bars.length

function write(bar: number): Note[] {
  const index = bar < vamp ? bar : vamp + ((bar - vamp) % (bars.length - vamp))
  const [name, ...tune] = bars[index]
  const [bass, ...chord] = chords[name]
  const at = bar * 3
  const list: Note[] = [{ at, key: bass, beats: 2.8, touch: 0.6 }]
  for (const beat of [1, 2])
    for (const key of chord) list.push({ at: at + beat, key, beats: 0.8, touch: beat === 1 ? 0.34 : 0.28 })
  let t = 0
  for (let i = 0; i < tune.length; i += 2) {
    const [key, beats] = [tune[i], tune[i + 1]]
    if (key) list.push({ at: at + t, key, beats: beats + 0.15, touch: t ? 0.62 : 0.78 })
    t += beats
  }
  return list.sort((a, b) => a.at - b.at)
}
const written: Note[][] = []
/** Notes of one bar, counted from the start of the music. */
export const notes = (bar: number) => (written[bar] ??= write(bar))

/** Held under the whole of the dismount, then the bow. */
export const leap: readonly number[] = [45, 52, 55, 61, 64, 67, 69, 73, 76, 79, 81, 85]
export const bow: readonly number[] = [38, 50, 57, 62, 66, 69, 74, 78]
/** What the hands land on when somebody lands on the mat. */
export const oops: readonly number[] = [46, 47, 59, 60, 66, 71]
