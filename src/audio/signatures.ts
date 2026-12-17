import type { Clip, Field } from './field.ts'
import type { Neighbourhood } from './neighbourhood.ts'

export type StreetCue =
  | 'till'
  | 'bite'
  | 'shift'
  | 'ignat'
  | 'queue'
  | 'applause'
  | 'whistle'
  | 'partPass'
  | 'partMiss'
  | 'paper'
  | 'dial'
  | 'shutter'
  | 'tvOn'
  | 'tvOff'
  | 'knock'
  | 'tin'
  | 'well'

/** One lever, one bell. The tail of the drawer and its change stay local to
 * the counter. Looming machinery belongs to the room, not these controls. */
export function streetCue(
  f: Field,
  neighbourhood: Neighbourhood,
  cue: StreetCue,
  at: number,
  room: AudioNode = f.space
) {
  const pitch = 0.96 + Math.random() * 0.08
  switch (cue) {
    case 'till':
      f.shot('cash', at, 0.61, -0.12, pitch, room)
      f.shot('crinkle', at + 0.4, 0.31, 0.31, 0.88 * pitch, room)
      for (let i = 0; i < 3; i++)
        f.note(
          'sine',
          at + 0.53 + 0.071 * i,
          [2061, 2992, 2325][i] * pitch,
          0.21,
          0.054,
          0.14 - i * 0.12,
          1,
          0.005,
          room
        )
      break
    case 'paper':
      f.shot('paperFold', at, 0.48, -0.11, pitch * 1.25, room, 0.67)
      f.burst(at + 0.037, 1870, 0.27, 0.15, 0.32, room, 0.115)
      break
    case 'shutter': {
      // Photo mode pauses the city. Keep the mechanism in the player's
      // hands audible through the same mute and limiter as the city.
      const body = f.master
      const click = (t: number, hz: number, level: number, pan: number) => {
        f.burst(at + t, hz * pitch, 0.051, level, pan, body, 0.0007)
        f.note('triangle', at + t, hz * 0.39 * pitch, 0.034, level * 0.17, pan, 0.82, 0.001, body)
      }
      click(0, 3710, 0.29, 0.07)
      f.shot('unlatch', at + 0.004, 0.46, 0.04, 1.65 * pitch, body, 0.099)
      f.note('sine', at + 0.011, 296, 0.11, 0.18, 0, 0.36, 0.001, body)
      f.burst(at + 0.022, 1280, 0.065, 0.25, -0.02, body, 0.009)
      click(0.065, 2514, 0.48, -0.09)
      f.shot('frame', at + 0.078, 0.27, -0.06, 1.96 * pitch, body, 0.135)
      // The advance lever crosses each tooth faster mid-stroke.
      f.burst(at + 0.213, 1060, 0.33, 0.089, 0.24, body, 0.124)
      for (let k = 0; k < 10; k++) {
        const u = k / 9
        const t = 0.226 + (0.278 * Math.acos(1 - 2 * u)) / Math.PI
        click(t, 2640 + u * 520, k % 2 ? 0.098 : 0.134, 0.11 + 0.19 * u)
      }
      f.burst(at + 0.528, 1530, 0.098, 0.116, 0.16, body, 0.04)
      click(0.611, 1820, 0.23, 0.08)
      break
    }
    case 'dial': {
      // The governor winds down as the last digit returns. Route the
      // switch contacts and ringback through a single hang-up switch.
      const phone = f.bus(f.space, 1)
      f.burst(at + 0.083, 1419, 0.47, 0.16, -0.23, phone, 0.132)
      for (let k = 0; k < 5; k++) {
        const t = at + 0.14 + k * 0.086 + 0.0014 * k * k
        f.burst(t, 2194 - k * 61, 0.051, 0.23, -0.24, phone, 0.001)
        f.note('triangle', t, 749 + 17 * k, 0.045, 0.073, -0.23, 0.58, 0.002, phone)
        f.burst(t + 0.032, 3150, 0.031, 0.115, -0.22, phone, 0.001)
      }
      f.shot('unlatch', at + 0.59, 0.2, -0.23, 1.83, phone, 0.083)
      f.note('sine', at + 0.704, 422, 0.411, 0.072, -0.24, 1.001, 0.009, phone, true)
      f.note('sine', at + 0.708, 447, 0.405, 0.04, -0.21, 0.997, 0.008, phone, true)
      f.burst(at + 1.139, 1844, 0.072, 0.22, -0.21, phone, 0.001)
      f.shot('frame', at + 1.143, 0.149, -0.21, 1.84, phone, 0.098)
      return { end: at + 1.23, gain: phone.gain }
    }
    case 'tvOn':
    case 'tvOff': {
      const on = cue === 'tvOn'
      f.shot('unlatch', at, 0.31, 0.19, on ? 1.33 : 0.99, f.space, 0.21)
      f.burst(at + 0.013, 3210, on ? 0.59 : 0.17, 0.14, 0.16, f.space, on ? 0.061 : 0.002)
      f.note('sine', at + 0.018, on ? 53 : 137, 0.39, 0.13, 0.14, on ? 1.88 : 0.41, 0.023)
      f.note('sine', at + 0.049, on ? 2687 : 4762, 0.29, 0.016, 0.14, on ? 1.54 : 0.34, 0.009)
      break
    }
    case 'knock':
      for (const [i, offset] of [0, 0.152, 0.416].entries()) {
        const t = at + offset
        const strength = i === 1 ? 0.66 : 1
        f.shot('frame', t, 0.29 * strength, -0.42, (0.82 + i * 0.054) * pitch, f.space, 0.129)
        f.burst(t, 729, 0.081, 0.32 * strength, -0.42, f.space, 0.001)
        f.note('sine', t, 192 * pitch, 0.22, 0.17 * strength, -0.42, 0.86, 0.001)
        f.note('sine', t + 0.016, 411 * pitch, 0.13, 0.071 * strength, -0.38, 0.91, 0.001)
      }
      break
    case 'tin':
      f.shot('clang', at, 0.36, -0.11, 1.54 * pitch, f.space, 0.28)
      f.burst(at + 0.055, 4230, 0.57, 0.183, 0.13, f.space, 0.014)
      f.shot('scrape', at + 0.18, 0.24, -0.16, 1.81, f.space, 0.37)
      f.note('sine', at + 0.47, 1058, 0.43, 0.057, 0.18, 1.47, 0.003)
      f.shot('pan', at + 0.52, 0.27, 0.27, 1.09, f.space, 1.62)
      break
    case 'well':
      for (let i = 0; i < 5; i++) {
        const t = at + i * 0.096
        f.shot('unlatch', t, 0.12, 0.15, 1.63 + 0.07 * i, f.space, 0.068)
        f.note('triangle', t + 0.021, 311 + 7 * i, 0.19, 0.034, -0.17, 0.93, 0.019)
      }
      f.shot('wet6', at + 0.489, 0.51, -0.08, 0.77)
      f.shot('wet3', at + 0.67, 0.19, 0.19, 1.23)
      for (const [i, delay] of [0.83, 0.994, 1.218, 1.594].entries())
        f.note('sine', at + delay, (607 + 51 * i) * pitch, 0.135, 0.062 / (1 + i * 0.37), -0.14, 1.83, 0.003)
      break
    case 'bite':
      f.shot('crinkle', at, 0.32, -0.27, 1.17 * pitch, f.space, 0.56)
      f.shot('crunch', at + 0.151, 0.57, 0.095, 0.96 * pitch)
      break
    case 'queue':
      f.shot('glassMilk', at, 0.46, 0.13, pitch)
      f.shot('glassBag', at + 0.125, 0.25, -0.22, 0.92 * pitch)
      f.shot('step1', at + 0.19, 0.22, 0.3, 0.86 * pitch)
      break
    case 'ignat':
      neighbourhood.supper()
      break
    case 'applause':
      f.shot('crowd', at, 0.41, -0.29, 1.08, f.outside, 2.82)
      f.shot('crowd', at + 0.14, 0.21, 0.56, 1.16, f.outside, 2.11)
      break
    case 'whistle':
      // Steam under the factory whistle rises first, with two pipes a third apart.
      f.burst(at, 1780, 1.72, 0.21, 0.29, f.space, 0.19)
      for (const [i, hz] of [387, 482, 774, 966, 1547].entries()) {
        f.note(
          i < 2 ? 'triangle' : 'sine',
          at + 0.077,
          hz,
          1.25,
          0.089 / (1 + 0.6 * i),
          0.25,
          1.041,
          0.114,
          f.space,
          true
        )
        f.note('sine', at + 0.3, hz, 1.68, 0.031 / (i + 1), -0.46, 1.032, 0.35)
      }
      break
    case 'shift':
      f.shot('frame', at, 0.4, -0.18, 0.76, f.space, 0.27)
      f.shot('unlatch', at + 0.135, 0.4, -0.16, 1.43)
      f.shot('paperFold', at + 0.25, 0.39, 0.083, pitch, f.space, 0.7)
      f.shot('cash', at + 0.59, 0.58, 0.19, 1.13)
      break
    case 'partPass':
    case 'partMiss': {
      const passed = cue === 'partPass'
      // The switch reacts immediately. The press and sorting tray land
      // later, on their respective animation frames.
      f.shot('unlatch', at, 0.34, 0.16, 1.27 * pitch, f.space, 0.13)
      f.note('sine', at, 158, 0.15, 0.13, -0.17, 0.39)
      if (passed) {
        f.note('sine', at + 0.07, 1174, 0.38, 0.066, 0.14)
        f.note('sine', at + 0.11, 1761, 0.27, 0.046, -0.11)
      } else {
        for (const hz of [137, 143, 274])
          f.note('triangle', at + 0.047, hz, 0.24, 0.075, 0.04, 0.93, 0.012, f.space, true)
      }
      break
    }
  }
}

type Motif = [voice: Clip, root: number, notes: number[], interval: number]
const parts: Record<string, Motif> = {
  Mara: ['piano', 77, [69, 76, 77, 74], 0.127],
  'Alex Need-Aid': ['harp', 55, [55, 62, 65, 69], 0.092],
  'Nicușor LAN': ['pizz', 38, [38, 45, 50, 48], 0.115],
  Ilie: ['cello', 50, [50, 45, 53], 0.215],
  'Tanti Mioara': ['clarinet', 74, [77, 76, 74], 0.107],
  Rodica: ['harp', 55, [62, 69, 67, 65], 0.108],
  Doina: ['piano', 77, [74, 77, 81], 0.093],
  Irina: ['clarinet', 74, [69, 72, 71, 67], 0.099],
  'Maistrul Sandu': ['pizz', 38, [38, 37, 45], 0.141],
  Nelu: ['spic', 50, [50, 57, 56], 0.119],
  Paula: ['piano', 77, [65, 65, 72, 69], 0.107],
  Emil: ['pizz', 38, [45, 50, 47, 45], 0.089],
  Sanda: ['piano', 77, [84, 79, 76, 72], 0.125],
  Ileana: ['harp', 55, [57, 59, 64, 69], 0.076],
  'Tanti Veta': ['fiddle', 72, [70, 72, 74, 79], 0.132],
  'Tanti Anica': ['cello', 50, [55, 59, 57, 55], 0.161],
  'Nea Petre': ['clarinet', 74, [74, 70, 67], 0.156],
  Lenuța: ['harp', 55, [55, 62, 67], 0.124],
  Geta: ['piano', 77, [76, 79, 83, 81], 0.118],
  Vasile: ['spic', 50, [55, 53, 50, 48], 0.078],
}

/** Leave room for dialogue. A cue belongs to a character's entrance,
 * not each subsequent line or panel change. */
export class CharacterMusic {
  private last?: string
  private next = 0
  private heard = new Map<string, number>()

  update(f: Field, speaker?: string) {
    if (speaker === this.last || !f.ready) return
    this.last = speaker
    if (!speaker || !Object.hasOwn(parts, speaker)) return
    const now = f.ctx.currentTime
    if (now < this.next || now < (this.heard.get(speaker) ?? 0)) return
    this.next = now + 5.6
    this.heard.set(speaker, now + 26)
    const [voice, root, notes, interval] = parts[speaker]
    for (const [i, note] of notes.entries()) {
      const end = i === notes.length - 1
      const gain = (voice === 'piano' || voice === 'harp' ? 0.19 : 0.138) * (end ? 1 : 0.79)
      f.shot(
        voice,
        now + 0.077 + interval * i,
        gain,
        i % 2 ? -0.21 : 0.21,
        2 ** ((note - root) / 12),
        f.music,
        end ? 0.89 : interval * 2.75
      )
    }
  }
}
