import plan from '../audio/plan.json' with { type: 'json' }
import tricolor from '../audio/tricolor.json' with { type: 'json' }
import bulletin from '../audio/shortwave.json' with { type: 'json' }

export const songs = [
  { title: 'Marșul schimbului doi', music: 'march', link: 'marchLink' },
  { title: 'Ultimul tramvai', music: 'pop', link: 'popLink' },
  { title: 'Sârba de la Obor', music: 'folk', link: 'folkLink' },
  { title: 'Planul la difuzor', music: 'anthem', link: 'anthemLink' },
  { title: 'Cântecul tricolorului', music: 'tricolor', link: undefined },
] as const

// The scale is continuous. The six playable programmes have stops on it so
// a player on keys or a controller can always find a clear signal.
export const dial = [
  { ...songs[4], mark: 0.095, band: 'UL', detail: 'Ciprian Porumbescu · instrumental' },
  { ...songs[0], mark: 0.252, band: 'UM', detail: 'Fanfara uzinei · brass band' },
  { ...songs[1], mark: 0.439, band: 'UUS', detail: 'Muzică ușoară · light music' },
  { ...songs[2], mark: 0.595, band: 'UM', detail: 'Orchestra populară · folk' },
  { ...songs[3], mark: 0.721, band: 'UL', detail: 'Cântece de masă · workers’ choir' },
  {
    title: 'Timișoara, 20 decembrie',
    music: 'shortwave',
    mark: 0.912,
    band: 'US',
    detail: 'Unde scurte · dramatised bulletin',
  },
] as const
const cuts = { ...plan, ...tricolor, ...bulletin }

const news = [
  [0.3, 'E miercuri, douăzeci decembrie.', 'Wednesday, 20 December.'],
  [
    3.13,
    'Din Timișoara ne parvin vești despre muncitorii care au ieșit din fabrici.',
    'Reports from Timișoara tell of workers walking out of the factories.',
  ],
  [
    8.9,
    'În centrul orașului, în fața Operei, s-au adunat mii de oameni.',
    'Thousands have gathered in the city centre, outside the Opera House.',
  ],
  [14.14, 'Familiile îi caută pe cei dispăruți.', 'Families are looking for the missing.'],
  [18.08, 'Vom reveni cu amănunte.', 'We’ll return with more details.'],
] as const

/** The batteries outlast a mains failure. Pull the time from the actual
 * speaker when audible and keep caption timing in the simulation on mute. */
export class Wireless {
  channel = 0
  revision = 0
  private head = 0
  private clock?: () => number | undefined
  private from = 0.032
  private tuning = 1

  get station() {
    return dial[this.channel - 1]
  }
  get time() {
    return Math.max(0, this.clock?.() ?? this.head)
  }
  get duration() {
    return this.station ? cuts[this.station.music][1] : 0
  }
  get finished() {
    return !!this.channel && this.time >= this.duration
  }
  get needle() {
    const t = this.tuning
    return this.from + ((this.station?.mark ?? this.from) - this.from) * (t * t * (3 - 2 * t))
  }
  get caption() {
    if (!this.channel) return ['Aparat cu baterii', 'The batteries work even during a power cut.']
    if (this.finished) return ['Sfârșitul emisiunii', 'Select the station again to replay.']
    if (this.station.music === 'shortwave') {
      const t = this.time
      for (let i = news.length - 1; i >= 0; i--) {
        const [at, text, english] = news[i]
        if (at <= t) return [text, english]
      }
    }
    return [this.station.title, this.station.detail]
  }
  connect(clock?: () => number | undefined) {
    this.head = Math.min(this.duration, this.time)
    this.clock = clock
  }
  tune(channel: number, offset = 0) {
    if (!Number.isInteger(channel) || channel < 0 || channel > dial.length) return
    this.from = this.needle
    this.channel = channel
    this.revision++
    this.clock = undefined
    this.tuning = 0
    this.head = Number.isFinite(offset) ? Math.min(this.duration, Math.max(offset, 0)) : 0
  }
  tick(dt: number) {
    if (!this.channel) return
    this.tuning = Math.min(1, this.tuning + dt * 2.4)
    if (!this.clock) this.head = Math.min(this.duration, this.head + dt)
  }
}
