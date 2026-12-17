import { Field, hz, variation, type Clip } from './field.ts'

/** One clock for drums and pitched voices. Durations in the patterns are sixteenth notes. */
type Voice = 'keys' | 'pad' | 'bass' | 'pluck' | 'reed' | 'trem' | 'spic' | 'fiddle' | 'bow' | 'steel' | 'pulse'
interface Band {
  play(voice: Voice, at: number, midi: number, seconds: number, level: number, pan?: number): void
  drum(type: 'kick' | 'snare' | 'hat', at: number, level: number): void
}

export type Mix = 'city' | 'avenue' | 'nocturne' | 'hora' | 'silent' | 'pirate'
const bpm = { city: 72, avenue: 108, nocturne: 84, hora: 138, pirate: 120 }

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
    band.play('spic', t, third, s * 1.65, 0.056, -0.35)
    band.play('spic', t, fifth, s * 1.65, 0.056, -0.35)
    band.drum(step === 14 ? 'snare' : 'hat', t, 0.045)
  }
  if (note) {
    const length = song[step + 1] === 0 ? 1.95 : 0.94
    if (step % 8 === 0) band.play('reed', t, note + 2, 0.034, 0.065, 0.24)
    band.play('reed', t + (step % 8 === 0 ? 0.026 : 0), note, s * length, 0.093, 0.22)
    band.play('fiddle', t + 0.012, note, s * length * 1.4, 0.103, -0.24)
    if (step % 2 === 0) band.play('pluck', t, note - 12, s * 2, 0.083, -0.24)
  }
}

// A D pedal against a rising semitone. Sparse bowed phrases leave space for the PA.
// As the pursuit builds, the same material contracts into alternating short bow strokes.
const streets = [
  [38, 45, 50, 64],
  [38, 46, 53, 65],
  [34, 41, 50, 62],
  [33, 40, 49, 61],
  [38, 45, 53, 69],
  [39, 46, 55, 67],
  [31, 43, 50, 65],
  [33, 45, 49, 64],
]

function city(band: Band, t: number, step: number, bar: number, section: number, s: number, heat: number) {
  const [root, a, b, c] = streets[bar]
  if (!step && (heat || bar % 4 !== 3)) {
    band.play('trem', t, root, s * 18, 0.068, -0.25)
    band.play('pad', t + 0.17, a, s * 18, 0.077, 0.37)
    if (section % 2 && bar % 2) band.play('bow', t + 0.4, b, s * 13, 0.058, -0.32)
  }
  if (bar === 5 && step === 3 && section !== 2) band.play('steel', t, 61, 4.12, 0.048, -0.55)
  if (bar % 4 === 1 && (step === 2 || step === 8)) {
    band.play('keys', t, step === 2 ? c : b + 12, s * 12, 0.11, 0.38)
  }
  if (heat >= 2 && step % 4 === 0) {
    band.play('bass', t, root, s * 1.8, 0.025 * heat)
    if (heat >= 4) band.drum('kick', t, 0.19)
  }
  if (heat >= 3 && step % 2 === 1) {
    band.play('spic', t, [a, b, c - 12, a][Math.floor(step / 4)], s * 2.5, 0.15, step % 4 === 1 ? -0.34 : 0.34)
    if (heat === 5) band.drum('hat', t, 0.083)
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
  // Keep the station's key and clock through a pursuit. A double-time
  // rhythm section takes over until the patrols lose sight of the car.
  if (heat >= 4) {
    if (!step) {
      band.play('trem', t, root, s * 17, 0.067, -0.23)
      band.play('pad', t, a - 12, s * 15, 0.052, 0.38)
      if (bar % 2 === 0) band.play('bow', t + 0.11, c, s * 13, 0.046, -0.36)
    }
    if ([0, 3, 6, 8, 11, 14].includes(step)) {
      band.drum('kick', t, step % 8 ? 0.16 : 0.23)
      band.play('bass', t, root + (step === 6 || step === 14 ? 12 : 0), s * 1.8, 0.146)
    }
    if (step % 4 === 2 || (step === 15 && bar % 4 === 3)) band.drum('snare', t, 0.1)
    if (step % 2 || heat === 5) band.drum('hat', t, step % 4 === 1 ? 0.048 : 0.026)
    if (step % 2 === 1 || (heat === 5 && step % 4 === 0)) {
      const pitch = [a, b, c, b, d, b, c, a][step >> 1]
      band.play('spic', t, pitch - 12, s * 1.9, 0.116, step % 4 === 1 ? 0.32 : -0.32)
    }
    return
  }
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

// Radio 89,9. A home-built two-oscillator keyboard, a plucked 3+3+2
// figure and a clarinet answering from the neighbouring balcony.
const balcony = [
  [40, 52, 55, 59],
  [36, 52, 55, 60],
  [33, 52, 57, 60],
  [35, 51, 54, 59],
  [40, 52, 55, 59],
  [38, 50, 54, 57],
  [36, 52, 55, 60],
  [35, 51, 54, 59],
]
const numbers = [
  [71, 0, 71, 72, 0, 71, 67, 0],
  [64, 0, 0, 0, 67, 0, 0, 0],
  [69, 0, 69, 71, 0, 69, 64, 0],
  [63, 0, 66, 0, 71, 0, 0, 0],
  [76, 0, 0, 71, 72, 71, 67, 0],
  [69, 0, 66, 0, 62, 0, 0, 0],
  [64, 0, 67, 0, 72, 0, 71, 69],
  [66, 0, 63, 0, 59, 0, 0, 0],
]

function balconyRadio(band: Band, t: number, step: number, bar: number, section: number, s: number, heat: number) {
  const [root, a, b, c] = balcony[bar]
  const breakbeat = section === 2 && bar < 4 && heat < 3
  const chase = heat >= 4
  const accent = step % 8
  if (step === 0) {
    band.play('pad', t, b - 12, s * 18, 0.062, -0.4)
    band.play('pad', t + 0.027, c, s * 15, 0.047, 0.41)
    if (section === 3) band.play('bow', t + 0.19, a + 12, s * 14, 0.054, -0.29)
  }
  if (accent === 0 || accent === 3 || accent === 6) {
    const note = root + (accent === 3 ? 12 : accent === 6 ? 7 : 0)
    band.play('bass', t, note, s * (accent ? 1.6 : 2.45), 0.117)
    band.play('pulse', t, note, s * 1.89, 0.087)
    if (section !== 0 || bar >= 4) {
      band.play('pluck', t + 0.017, (accent === 3 ? c : accent ? b : a) + 12, s * 3.2, 0.074, -0.43)
    }
  }
  if (!breakbeat) {
    if (step % 4 === 0 || (chase && accent === 6)) band.drum('kick', t, 0.213)
    if (accent === 4 || (bar % 4 === 3 && step === 15)) band.drum('snare', t, 0.1)
    if (step % 2 === 0 || chase || (bar % 4 === 3 && step > 11))
      band.drum('hat', t, step % 4 === 2 ? 0.063 : 0.024)
  }
  const melody = numbers[bar]
  const i = step >> 1
  if (!(step % 2) && melody[i] && (section || bar >= 4)) {
    const duration = s * (melody[i + 1] ? 1.75 : 3.4)
    band.play('pulse', t, melody[i], duration, breakbeat ? 0.051 : 0.071, 0.27)
    if (section % 2 && bar % 2) band.play('reed', t + 0.024, melody[i], duration, 0.058, -0.23)
    if (chase || section === 3) band.play('spic', t, melody[i] - 12, s * 1.67, 0.105, 0.35)
  }
}

// The root notes are measured pitches of the recordings, independent of file naming conventions.
const palette: Record<Exclude<Voice, 'pulse'>, [Clip, number, number]> = {
  keys: ['piano', 77, 1.9],
  pad: ['cello', 50, 1.16],
  bass: ['pizz', 38, 0.95],
  pluck: ['harp', 55, 1.64],
  reed: ['clarinet', 74, 1.22],
  trem: ['bass', 36.1, 1.36],
  spic: ['spic', 50, 1.38],
  fiddle: ['fiddle', 72, 1.03],
  bow: ['violin', 60.25, 1],
  steel: ['brake', 84, 0.82],
}

export class Score implements Band {
  private channel: GainNode

  constructor(private f: Field) {
    this.channel = f.bus(f.music, 0)
  }

  play(voice: Voice, at: number, midi: number, seconds: number, level: number, pan = 0) {
    const f = this.f
    if (voice === 'pulse') {
      const pitch = hz(midi)
      f.note('triangle', at, pitch, seconds, level, pan, 0.998, 0.011, this.channel, true)
      f.note(
        'sine',
        at + 0.009,
        pitch * 2.013,
        seconds * 0.83,
        level * 0.47,
        -pan,
        0.995,
        0.012,
        this.channel,
        true
      )
      return
    }
    const [clip, root, volume] = palette[voice]
    const rate = 2 ** ((midi - root) / 12)
    f.shot(clip, at, level * volume * variation(0.06), pan, rate, this.channel, seconds)
    if (voice === 'bass' || !f.ready) {
      f.note('sine', at, hz(midi), seconds, level * 0.53, pan, 1, 0.013, this.channel, true)
    } else if (voice === 'pad' && this.mix !== 'city') {
      f.note('triangle', at, hz(midi) * 1.004, seconds, level * 0.41, -pan, 1, 0.28, this.channel, true)
    }
  }

  drum(type: 'kick' | 'snare' | 'hat', at: number, level: number) {
    const f = this.f
    if (this.mix === 'hora') {
      const clip = type === 'hat' ? 'darbuka2' : type === 'kick' ? 'frame' : 'darbuka'
      f.shot(clip, at, level * 2.46, type === 'hat' ? 0.44 : -0.09, variation(0.04), this.channel)
      return
    }
    const pitch = this.mix === 'nocturne' ? 0.81 : 1
    f.shot(type, at, level * 1.72, type === 'hat' ? 0.26 : 0, pitch * variation(0.02), this.channel)
    if (type === 'kick') f.note('sine', at, 145, 0.33, level * 0.72, 0, 0.28, 0.002, this.channel)
    if (type === 'snare') f.burst(at + 0.012, 2600, 0.13, level * 0.74, -0.14, this.channel)
  }

  private cursor = 0
  private next = 0
  private mix: Mix = 'silent'
  private level = 0

  /** Schedule against audio time, skipping elapsed notes after a suspended tab or long frame. */
  update(now: number, mix: Mix, heat: number, nearbyMusic = 0) {
    const band = this
    if (mix !== this.mix) {
      this.channel.gain.setTargetAtTime(0, now, 0.045)
      this.channel = this.f.bus(this.f.music, 0)
      this.level = 0
      this.mix = mix
      this.cursor = 0
      this.next = now + 0.06
    }
    if (mix === 'silent') return
    // Let the carousel or a shop speaker take over from the incidental score.
    const level = mix === 'city' ? 0.82 * Math.max(0, 1 - 4.5 * nearbyMusic) : 0.86
    if (level !== this.level) {
      this.channel.gain.setTargetAtTime(level, now, 0.13)
      this.level = level
    }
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
      else if (mix === 'pirate') balconyRadio(band, t, step, bar, section, s, heat)
      else radio(band, t, step, bar, section, s, mix === 'nocturne', heat)
      this.cursor++
      this.next += s
    }
  }
}
