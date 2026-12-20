import type { SoundScene } from '../audio.ts'
import { vehicles } from '../fleet.ts'
import { atSea } from '../litoral.ts'
import type { LocalSource } from './neighbourhood.ts'
import cuts from './recorder.json' with { type: 'json' }
import lines from './recorder-lines.json' with { type: 'json' }

export const recorderLines = lines satisfies Record<keyof typeof cuts, string>
export const recorderStation = 'Ce Ne Enervează'
type Recording = keyof typeof cuts
const rotation = Object.keys(cuts) as Recording[]
const counters: Partial<Record<LocalSource, Recording[]>> = {
  'La coadă': ['cneOrder', 'cneBananas'],
  'La ghișeu': ['cneOfficials', 'cneCourt', 'cneReview'],
  Clienți: ['cneQueue', 'cneMoney'],
  Cofetărie: ['cneHoliday'],
  'La uzină': ['cneStability', 'cneFormula'],
  'La masă': ['cneBlessing', 'cneGrill'],
}

const reactions = {
  escaped: 'cneRoad',
  spotted: 'cneApology',
  partMiss: 'cneDisaster',
  fail: 'cneRefusal',
  win: 'cneSuccess',
  delivered: 'cneBlessing',
  stamp: 'cneExact',
  till: 'cneMoney',
  horn: 'cneOrder',
} as const satisfies Record<string, Recording>

type Reaction = keyof typeof reactions

/** Keep only the latest reaction. A line that couldn't get the microphone
 * while it made sense mustn't surface in the next scene. */
export class RecorderRadio {
  private cursor = 0
  private next = 0
  private tuneAt?: number
  private recent = new Map<Recording, number>()
  private played = new Set<Recording>()
  private pending?: { event: Reaction; at: number }
  private boarded = -Infinity
  private greeting = false
  private integrity?: number

  cue(event: string, now: number) {
    if (event === 'enter') {
      this.boarded = now
      this.integrity = undefined
    } else if (event === 'brief') this.greeting = true
    else if (Object.hasOwn(reactions, event)) this.pending = { event: event as Reaction, at: now }
  }

  tune(now: number) {
    this.pending = undefined
    this.tuneAt = now + 0.2
  }

  canWelcome(now: number) {
    return now >= this.next && now >= (this.recent.get('cneBeach') ?? 0)
  }

  select(
    now: number,
    scene: SoundScene,
    driving: boolean,
    speed: number,
    stars: number,
    station: string,
    local?: LocalSource
  ): Recording | undefined {
    const tuned = driving && station === recorderStation
    if (!tuned) this.tuneAt = undefined
    // The opening conversation uses simulation time. A slow first frame
    // can consume several seconds on the audio clock while Mama is talking.
    if (scene.stage !== 'brief') this.greeting = false
    const condition = driving ? (scene.integrity ?? 100) : 100
    const crash = this.integrity !== undefined && this.integrity - condition >= 12
    this.integrity = driving ? condition : undefined
    if (now < (this.tuneAt ?? this.next) || scene.dialogue || scene.wireless || scene.disc || scene.beach) return
    if (driving && !tuned && station !== 'Radio Plan') return

    if (this.played.size === rotation.length) this.played.clear()
    const fresh = (id: Recording) => now >= (this.recent.get(id) ?? 0) && (!tuned || !this.played.has(id))
    const { event, at } = this.pending ?? {}
    const age = now - (at ?? -Infinity)
    const timely = event && age >= (event === 'escaped' ? 0.55 : 0.3) && age < (event === 'partMiss' ? 3 : 4)
    if (age >= 4) this.pending = undefined

    let id: Recording | undefined
    if (this.tuneAt !== undefined && fresh('cneIdent')) id = 'cneIdent'
    else if (scene.flat) {
      if (scene.blackout && fresh('cneDark')) id = 'cneDark'
    } else if (scene.shift) {
      if (timely && event === 'partMiss' && fresh('cneDisaster')) id = 'cneDisaster'
      else if (scene.shift.line === 'inspection' && !scene.shift.index && fresh('cneInspect')) id = 'cneInspect'
    } else if (timely && event === 'escaped' && !stars && fresh('cneRoad')) id = 'cneRoad'
    else if (!scene.indoors) {
      if (stars >= 5 && !scene.searching && fresh('cneArmy')) id = 'cneArmy'
      else if (stars >= 3 && !scene.searching && fresh('cneOrder')) id = 'cneOrder'
      else if (atSea(scene.player) && fresh('cneBeach')) id = 'cneBeach'
      else if (crash && condition < 90 && condition >= 40 && fresh('cneWires')) id = 'cneWires'
      else if (condition < 40 && fresh('cneDisaster')) id = 'cneDisaster'
      else if (driving && speed > 30 && fresh('cneWhistle')) id = 'cneWhistle'
      else if (driving && scene.peco?.phase === 'drive' && fresh('cneFuel')) id = 'cneFuel'
      else if (
        driving &&
        (speed > 3 || (now - this.boarded > 0.8 && now - this.boarded < 10)) &&
        vehicles[scene.vehicle ?? 0]?.name.startsWith('Dacia') &&
        fresh('cneDacia')
      )
        id = 'cneDacia'
      else if (scene.snow && fresh('cneNorth')) id = 'cneNorth'
      else if (!driving && this.greeting && fresh('cneMorning')) id = 'cneMorning'
    }
    if (!id && timely && event !== 'partMiss' && event !== 'escaped' && !scene.flat && !scene.shift) {
      const relevant = event === 'spotted' ? stars && !scene.searching : event !== 'horn' || driving
      if (relevant && fresh(reactions[event])) id = reactions[event]
    }
    if (!id && local && !scene.flat && !scene.shift) id = counters[local]?.find(fresh)
    if (!id && tuned) {
      for (let i = 0; i < rotation.length; i++) {
        const candidate = rotation[this.cursor++ % rotation.length]
        if (fresh(candidate)) {
          id = candidate
          break
        }
      }
    }
    if (!id) return
    this.tuneAt = undefined
    this.pending = undefined
    this.greeting = false
    this.next = now + (tuned ? cuts[id][1] + 6.5 : 13)
    this.recent.set(id, now + 190)
    if (tuned) this.played.add(id)
    return id
  }
}
