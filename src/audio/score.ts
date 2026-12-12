/** One clock for drums and pitched voices. Durations in the patterns are sixteenth notes. */
export type Voice = 'keys' | 'pad' | 'bass' | 'pluck' | 'reed'
export interface Band {
  play(voice: Voice, at: number, midi: number, seconds: number, level: number, pan?: number): void
  drum(type: 'kick' | 'snare' | 'hat', at: number, level: number): void
}

export const stations = ['Ce Ne Enervează', 'Nocturna 94.7', 'Radio oprit']
export type Mix = 'city' | 'avenue' | 'nocturne' | 'hora' | 'silent'
const bpm = { city: 80, avenue: 108, nocturne: 84, hora: 138 }

// Root, then the upper voicing. The shared notes stay put as the bass moves.
const avenue = [
  [33, 60, 64, 67, 71],
  [29, 60, 64, 67, 69],
  [36, 59, 62, 64, 67],
  [31, 59, 62, 67, 69],
  [33, 60, 64, 67, 71],
  [29, 60, 64, 67, 69],
  [26, 57, 60, 64, 65],
  [28, 56, 59, 62, 64],
]
const nocturne = [
  [38, 53, 57, 60, 64],
  [34, 53, 57, 60, 62],
  [31, 53, 57, 58, 62],
  [33, 52, 55, 58, 61],
  [38, 53, 57, 60, 64],
  [36, 52, 55, 58, 62],
  [34, 53, 57, 60, 62],
  [33, 52, 55, 57, 61],
]

// An original two-beat dance in D harmonic minor. Pairs of sixteenths answer the longer notes.
const hora = [
  [74, 0, 76, 77, 81, 0, 77, 76, 74, 0, 69, 0, 69, 73, 74, 76],
  [77, 0, 81, 0, 82, 81, 79, 77, 76, 0, 73, 0, 69, 0, 73, 0],
  [74, 76, 77, 79, 81, 0, 86, 0, 84, 82, 81, 79, 77, 0, 76, 0],
  [73, 0, 69, 0, 70, 69, 67, 69, 74, 0, 0, 0, 0, 0, 69, 73],
  [82, 0, 82, 81, 79, 0, 74, 0, 79, 81, 82, 79, 81, 0, 77, 0],
  [76, 0, 79, 0, 77, 76, 74, 73, 74, 0, 69, 0, 69, 0, 74, 77],
  [79, 0, 82, 0, 81, 79, 77, 76, 73, 0, 76, 0, 79, 77, 76, 73],
  [74, 0, 69, 0, 65, 0, 69, 0, 74, 0, 0, 0, 0, 0, 76, 73],
]
const danceChords = [
  [38, 53, 57],
  [33, 52, 55],
  [38, 53, 57],
  [33, 52, 55],
  [31, 50, 58],
  [38, 53, 57],
  [33, 52, 55],
  [38, 53, 57],
]

function dance(band: Band, t: number, step: number, bar: number, s: number) {
  const song = hora[bar],
    note = song[step]
  const [bass, third, fifth] = danceChords[bar]
  if (step % 4 === 0) {
    band.drum('kick', t, 0.14)
    band.play('bass', t, bass + (step % 8 ? 7 : 0), s * 2.4, 0.14)
  }
  if (step % 4 === 2) {
    band.play('reed', t, third, s * 1.65, 0.056, -0.35)
    band.play('reed', t, fifth, s * 1.65, 0.056, -0.35)
    band.drum(step === 14 ? 'snare' : 'hat', t, 0.045)
  }
  if (note) {
    const length = song[step + 1] === 0 ? 1.95 : 0.94
    if (step % 8 === 0) band.play('reed', t, note + 2, 0.034, 0.065, 0.24)
    band.play('reed', t + (step % 8 === 0 ? 0.026 : 0), note, s * length, 0.093, 0.22)
    band.play('pluck', t, note - 12, s * 2, 0.083, -0.24)
  }
}

// On foot, the radio's harmony hangs in the air. Let the rain occupy the spaces
// between phrases until a pursuit turns that same pulse into a countdown.
function city(band: Band, t: number, step: number, bar: number, section: number, s: number, heat: number) {
  const [root, a, b, c, d] = avenue[bar]
  if (!step && (heat || bar % 4 !== 3)) {
    band.play('pad', t, root + 12, 19 * s, 0.041, -0.42)
    band.play('pad', t + 0.17, b - 12, 17 * s, 0.029, 0.48)
    if (section % 2) band.play('pad', t + 0.39, d - 12, 15 * s, 0.026)
  }
  if (bar % 4 === 1 && (step === 2 || step === 8)) {
    band.play('keys', t, (step === 2 ? d : c) + 12, s * 12, 0.037, 0.54)
  }
  if (heat >= 2 && step % 4 === 0) {
    band.play('bass', t, root, s * 1.8, 0.027 * heat)
    if (heat >= 4) band.drum('kick', t, 0.17)
  }
  if (heat >= 3 && step % 2 === 1) {
    band.play('pluck', t, [a, b, c, d][Math.floor(step / 4)] - 12, s * 3, 0.054, step % 4 === 1 ? -0.34 : 0.34)
    if (heat === 5) band.drum('hat', t, 0.038)
  }
}

function radio(
  band: Band,
  t: number,
  step: number,
  bar: number,
  section: number,
  s: number,
  night: boolean,
  heat: number
) {
  const chord = (night ? nocturne : avenue)[bar]
  const [root, a, b, c, d] = chord
  const breakdown = section === 2 && bar < 4 && heat < 3
  const fill = bar % 4 === 3
  if (step === 0) {
    for (let i = 1; i < chord.length; i++) {
      band.play('pad', t + i * 0.013, chord[i] - 12, s * 17, 0.053, i % 2 ? -0.65 : 0.65)
    }
  }
  if (night ? [0, 7, 10].includes(step) : [0, 3, 6, 8, 11, 14].includes(step)) {
    const bass = step === 14 && fill ? 0 : step === 7 || step === 11 ? 7 : step === 3 ? 12 : 0
    band.play('bass', t + 0.012, root + bass, s * (night ? 4.5 : 2), night ? 0.18 : 0.15)
  }
  if (!breakdown) {
    if (night ? [0, 6, 11].includes(step) : step % 4 === 0) band.drum('kick', t, 0.27)
    if (step % 8 === 4 || (fill && step === 15)) band.drum('snare', t, step === 15 ? 0.048 : 0.125)
    if (step % 2 === 0 || heat >= 3 || (fill && step > 11)) {
      band.drum('hat', t, step % 4 === 2 ? 0.05 : 0.021)
    }
  }
  if (night) {
    if ([0, 3, 10].includes(step)) {
      band.play('keys', t, a, s * 5, 0.067, 0.28)
      band.play('keys', t + 0.014, step === 3 ? c : b, s * 6, 0.067, -0.22)
    }
    const answer = bar % 2 ? [0, 0, b, 0, c, d, 0, a] : [d, 0, 0, 0, c, 0, 0, 0]
    if (step % 2 === 0 && answer[step / 2]) {
      band.play('keys', t, answer[step / 2] + (section % 2 ? 12 : 0), s * 6, 0.077)
    }
  } else {
    if (section !== 2 || heat >= 2) {
      const arp = [a, b, d, c, b, a, c, b]
      const index = (step + (bar % 2 ? 3 : 0)) % 8
      if (step % 2 === 0 || (heat >= 3 && step % 4 === 3)) {
        band.play('pluck', t, arp[index] + (step > 8 ? 12 : 0), s * 2.8, 0.048, step % 4 ? -0.47 : 0.47)
      }
    }
    const phrase = section % 2 ? [0, 0, a, c, d, 0, c, 0] : [d, 0, 0, c, 0, b, a, 0]
    if (step % 2 === 0 && phrase[step / 2] && (bar % 2 === 1 || section === 1 || heat >= 4)) {
      band.play('keys', t, phrase[step / 2] + 12, s * 4.2, 0.076, 0.14)
    }
  }
}

export class Score {
  private cursor = 0
  private next = 0
  private mix: Mix = 'silent'

  /** Schedule against audio time, skipping elapsed notes after a suspended tab or long frame. */
  update(band: Band, now: number, mix: Mix, heat: number) {
    if (mix !== this.mix) {
      this.mix = mix
      this.cursor = 0
      this.next = now + 0.06
    }
    if (mix === 'silent') return
    const s = 15 / bpm[mix]
    if (this.next < now) {
      const missed = Math.ceil((now - this.next) / s)
      this.cursor += missed
      this.next += missed * s
    }
    while (this.next < now + 0.25) {
      const step = this.cursor % 16
      const bar = Math.floor(this.cursor / 16) % 8
      const section = Math.floor(this.cursor / 128) % 4
      const t = this.next + (step % 2 && mix === 'nocturne' ? 0.027 : 0)
      if (mix === 'city') city(band, t, step, bar, section, s, heat)
      else if (mix === 'hora') dance(band, t, step, bar, s)
      else radio(band, t, step, bar, section, s, mix === 'nocturne', heat)
      this.cursor++
      this.next += s
    }
  }
}
