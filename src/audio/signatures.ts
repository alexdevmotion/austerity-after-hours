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
  | 'pipeLeft'
  | 'pipeRight'
  | 'pipeReply'
  | 'pipeVote'
  | 'tin'
  | 'well'
  | 'seal'
  | 'arrest'
  | 'waterOn'

// Keep the two pitches stable for the call-and-response. The mallet contact
// varies, and the higher bending modes die away before the pipe's main ring.
function pipeTap(f: Field, room: AudioNode, at: number, hz: number, pan: number, strength = 1) {
  const attack = 1 + Math.random() * 0.07
  f.burst(at, hz * 5.3 * attack, 0.045, 0.31 * strength, pan, room, 0.001)
  f.shot('clang', at, 0.19 * strength, pan, (hz / 305) * attack, room, 0.133)
  f.note('sine', at, hz, 0.3, 0.23 * strength, pan, 0.998, 0.001, room)
  f.note('sine', at, hz * 2.71, 0.18, 0.105 * strength, pan, 1, 0.001, room)
  f.note('sine', at, hz * 5.33, 0.092, 0.083 * strength, pan, 1, 0.001, room)
}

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
    case 'shutter':
      // Photo mode pauses the city. The shutter still follows the master mute.
      f.shot('fxCamera', at, 0.62, 0.04, pitch, f.direct.effects)
      break
    case 'dial': {
      // The receiver and the ring share a switch so hanging up stops both.
      const phone = f.bus(f.space, 1)
      f.shot('fxLever', at, 0.19, -0.23, 1.27, phone, 0.4)
      f.shot('fxPhone', at + 0.32, 0.29, -0.22, 1, phone, 0.89)
      return { end: at + 1.23, gain: phone.gain }
    }
    case 'tvOn':
    case 'tvOff': {
      const on = cue === 'tvOn'
      f.shot('fxTv', at, 0.4, 0.19, on ? 1.08 : 0.93)
      f.shot('fxStatic', at + 0.02, 0.13, 0.16, 1, f.space, on ? 0.56 : 0.18)
      break
    }
    case 'knock':
      for (const [i, offset] of [0, 0.152, 0.416].entries()) {
        const t = at + offset
        const strength = i === 1 ? 0.66 : 1
        f.shot('fxKnock', t, 0.52 * strength, -0.42, (0.92 + i * 0.04) * pitch, f.space, 0.27)
      }
      break
    case 'pipeLeft':
      pipeTap(f, room, at, 293.66, -0.46)
      break
    case 'pipeRight':
      pipeTap(f, room, at, 440, 0.46)
      break
    case 'pipeReply':
      pipeTap(f, room, at + 0.09, 370, 0.18, 0.62)
      pipeTap(f, room, at + 0.239, 293.66, 0.13, 0.51)
      break
    case 'pipeVote':
      // Stagger the knocks up the two risers on successive landings.
      for (const [delay, hz, pan, strength] of [
        [0.09, 293.66, -0.51, 0.85],
        [0.21, 370, 0.46, 0.74],
        [0.304, 440, 0.42, 0.62],
        [0.47, 370, -0.33, 0.73],
        [0.614, 440, 0.27, 0.61],
        [0.789, 587.33, -0.16, 0.55],
      ])
        pipeTap(f, room, at + delay, hz, pan, strength)
      break
    case 'tin':
      f.shot('clang', at, 0.36, -0.11, 1.54 * pitch, f.space, 0.28)
      f.burst(at + 0.055, 4230, 0.57, 0.183, 0.13, f.space, 0.014)
      f.shot('scrape', at + 0.18, 0.24, -0.16, 1.81, f.space, 0.37)
      f.note('sine', at + 0.47, 1058, 0.43, 0.057, 0.18, 1.47, 0.003)
      f.shot('pan', at + 0.52, 0.27, 0.27, 1.09, f.space, 1.62)
      break
    case 'well':
      f.shot('fxLever', at, 0.31, 0.15, 1.27, room, 0.54)
      f.shot('fxSteam', at + 0.42, 0.23, -0.1, 0.85, room, 1.32)
      f.shot('wet6', at + 0.49, 0.51, -0.08, 0.77)
      f.shot('wet3', at + 0.67, 0.19, 0.19, 1.23)
      break
    case 'seal':
      // The lead snaps, and the meter runs on without a pipe.
      f.shot('unlatch', at, 0.42, 0.1, 1.45, room, 0.2)
      f.shot('clang', at + 0.09, 0.3, 0.12, 1.7, room, 0.25)
      pipeTap(f, room, at + 0.21, 247, 0.15, 0.7)
      f.shot('fxMeter', at + 0.36, 0.34, 0.12, 1.15, room)
      for (let i = 0; i < 5; i++)
        f.burst(at + 0.55 + i * (0.09 + i * 0.03), 2900 * pitch, 0.05, 0.07, 0.15, room, 0.001)
      break
    case 'arrest':
      for (let i = 0; i < 14; i++)
        f.note('triangle', at + i * 0.034, i % 2 ? 2290 : 2430, 0.05, 0.1, -0.25, 1, 0.004, room)
      for (const delay of [0.62, 0.68, 0.74, 0.8])
        f.shot('switch', at + delay, 0.26, 0.12, 1.6 * pitch, room, 0.09)
      f.shot('doorShut', at + 1, 0.55, 0.2, 0.82, room)
      break
    case 'waterOn':
      // The wheel turns for a second before anything happens. Then the air
      // knocks its way out of the pipes and the whole block hears it.
      f.shot('fxLever', at, 0.34, 0.1, 0.8, room, 0.9)
      f.shot('scrape', at + 0.12, 0.2, 0.12, 1.7, room, 0.5)
      for (const [delay, hz, pan, strength] of [
        [0.55, 196, -0.4, 0.9],
        [0.68, 147, 0.35, 1],
        [0.86, 220, -0.2, 0.7],
        [1.02, 165, 0.3, 0.6],
      ])
        pipeTap(f, room, at + delay, hz, pan, strength)
      f.shot('fxSteam', at + 0.95, 0.3, -0.1, 0.7, room, 0.9)
      f.rush(at + 1.15, 5.8, 0.3, room)
      f.shot('stingWin', at + 1.3, 0.55, 0, 1, room)
      f.shot('crowd', at + 1.9, 0.34, -0.3, 1.05, f.outside, 3.2)
      f.shot('crowd', at + 2.1, 0.2, 0.5, 1.14, f.outside, 2.6)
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
  'Alex, contabilul': ['harp', 55, [55, 62, 65, 69], 0.092],
  'Nicu, antenistul': ['pizz', 38, [38, 45, 50, 48], 0.115],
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
      const gain = (voice === 'piano' || voice === 'harp' ? 0.085 : 0.064) * (end ? 1 : 0.79)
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
