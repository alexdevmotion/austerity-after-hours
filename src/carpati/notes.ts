import { arch, terraces, tunnel, turnbacks } from './terrain.ts'

export type RallyPosition = {
  s: number
  seconds: number
  start: number
  end: number
  countdown: number
  wrong?: boolean
}

// Each entry is one uninterrupted breath. Keep the driver display and
// the line recorded on the right-hand intercom in the same language.
export const paceLines = {
  passLeftShort: 'Stânga scurtă.',
  passRightShort: 'Dreapta scurtă.',
  passLeftLong: 'Stânga lungă.',
  passRising: 'Urcăm, stânga lungă.',
  passRightCloses: 'Dreapta se închide.',
  passDam: 'Pe baraj, stânga largă.',
  passRightOpen: 'Dreapta largă.',
  passLeftTight: 'Stânga strânsă.',
  passRightLong: 'Dreapta lungă.',
  passRightTight: 'Dreapta strânsă.',
  passLeftCloses: 'Stânga se închide.',
  passLongOpen: 'Dreapta lungă, se deschide.',
  passLeftOpen: 'Stânga largă.',
  passTunnel: 'Urmează tunelul.',
  passPortal: 'La ieșire, la dreapta.',
  passSummit: 'Bâlea Lac. Drept înainte.',
  passDownhill: 'Coborâre, dreapta ușor.',
  passBrakeLeft: 'Frână, ac de păr la stânga.',
  passBrakeRight: 'Frână, ac de păr la dreapta.',
  passKeepLeft: 'Ac de păr la stânga.',
  passKeepRight: 'Ac de păr la dreapta.',
  passLeftEasy: 'Stânga ușor.',
  passRightEasy: 'Dreapta ușor.',
  passLower: 'Bâlea Cascadă.',
  passVillage: 'Prin sat, drept înainte.',
  passFinish: 'Linia de sosire!',
} as const

type Bend = 'left' | 'right' | 'straight'
type Severity = 'easy' | 'medium' | 'tight' | 'hairpin' | 'landmark'
type Voice = keyof typeof paceLines
type Entry = readonly [at: number, turn: Bend, severity: Severity, voice: Voice]
export type PaceNote = {
  id: string
  at: number
  distance: number
  text: string
  turn: Bend
  severity: Severity
  voice: Voice
}

// Surveyed along the road centreline in metres, not by proximity to the
// player. Two successive hairpins can be only 100 m apart as the crow flies.
export const routeNotes: readonly Entry[] = [
  [433, 'left', 'tight', 'passLeftShort'],
  [492, 'right', 'tight', 'passRightShort'],
  [601, 'left', 'medium', 'passRising'],
  [958, 'right', 'tight', 'passRightCloses'],
  [arch.start, 'left', 'landmark', 'passDam'],
  [1844, 'right', 'easy', 'passRightOpen'],
  [2062, 'left', 'tight', 'passLeftTight'],
  [2241, 'right', 'medium', 'passRightLong'],
  [2839, 'right', 'tight', 'passRightTight'],
  [2972, 'left', 'medium', 'passLeftLong'],
  [3475, 'left', 'tight', 'passLeftCloses'],
  [3654, 'right', 'tight', 'passLongOpen'],
  [4148, 'left', 'medium', 'passLeftOpen'],
  [tunnel.start, 'straight', 'landmark', 'passTunnel'],
  [tunnel.end, 'right', 'medium', 'passPortal'],
  [terraces.summit.s, 'straight', 'landmark', 'passSummit'],
  [5145, 'right', 'easy', 'passDownhill'],
  [turnbacks[0].start, 'left', 'hairpin', 'passBrakeLeft'],
  [5773, 'left', 'easy', 'passLeftEasy'],
  [turnbacks[1].start, 'right', 'hairpin', 'passBrakeRight'],
  [6610, 'left', 'easy', 'passLeftEasy'],
  [turnbacks[2].start, 'left', 'hairpin', 'passKeepLeft'],
  [7528, 'right', 'easy', 'passRightEasy'],
  [turnbacks[3].start, 'right', 'hairpin', 'passKeepRight'],
  [terraces.falls.s, 'straight', 'landmark', 'passLower'],
  [8903, 'right', 'easy', 'passRightOpen'],
  [9128, 'left', 'easy', 'passLeftEasy'],
  [9240, 'right', 'medium', 'passRightTight'],
  [9448, 'left', 'medium', 'passLeftTight'],
  [9663, 'right', 'easy', 'passRightOpen'],
  [terraces.village.s, 'straight', 'landmark', 'passVillage'],
  [10013, 'right', 'easy', 'passRightEasy'],
  [10162, 'left', 'medium', 'passLeftLong'],
  [10381, 'left', 'easy', 'passLeftOpen'],
]

/** Speed is in m/s. Leave a little more braking room on the descent.
 * End-of-stage instructions always override the next course's notes. */
export function paceNote(rally: RallyPosition, speed: number): PaceNote | undefined {
  const { start, end, s, countdown } = rally
  if (rally.wrong || countdown > 0 || s >= end || s < start - 12) return
  const next = routeNotes.find(([at]) => at >= start && at >= s && at < end - 82)
  const [at, turn, severity, voice]: Entry = next ?? [end, 'straight', 'landmark', 'passFinish']
  const distance = at - s
  const hairpin = severity === 'hairpin'
  const lead = Math.max(
    hairpin ? 100 : 64,
    Math.min(hairpin ? 198 : 162, 14 + Math.abs(speed) * (hairpin ? 5.4 : 4.15))
  )
  if (distance > lead) return
  return { id: voice + Math.round(at), voice, at, turn, severity, distance, text: paceLines[voice] }
}
