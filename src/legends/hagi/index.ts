import { A, RT, type Buttons } from '../../controller/pad.ts'
import type { Form } from '../../life/counters.ts'
import type { Life } from '../../life/life.ts'
import { distance, type Point } from '../../world.ts'
import type { Legend } from '../legend.ts'
import { Kickabout } from './kickabout.ts'
import { Voice, lines, quote } from './lines.ts'
import { hagiStations, pitch } from './places.ts'
import { lobBalls, Round, spots, worth, type Sticks } from './round.ts'

export const hagiPages = ['hagiResult'] as const
const held = new Set([
  'Space',
  'Enter',
  'KeyJ',
  'KeyQ',
  'KeyE',
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
])
/** Bits of `book.hagi`. */
export const wonRound = 1,
  wonLob = 2
const purse = { round: 45, record: 10, lob: 60 }
const night = 19.35

/** Free kicks with Gheorghe Hagi, and a ball for whoever is passing. */
export class Hagi implements Legend {
  readonly key = 'hagi'
  readonly pages = hagiPages
  readonly voice = new Voice()
  readonly kickabout = new Kickabout()
  round?: Round
  private result?: Form
  private rounds = 0
  private pressed = false
  private button = false
  private readonly sticks: Sticks = { x: 0, y: 0, bend: 0, loft: 0 }
  /** Seconds left to believe the last poll of the pad. */
  private trust = 0
  private shout = 0
  constructor(readonly life: Life) {
    this.kickabout.onGoal = (ilie) => {
      if (!ilie || this.shout > 0) return
      this.shout = 25
      const [ro] = lines.kids[2]
      this.life.g.line('Puștii|' + ro)
    }
  }
  get active() {
    return !!this.round
  }
  get time() {
    return this.round?.time ?? 0
  }
  /** Won a round, landed the lob. */
  get bits() {
    return this.life.g.pocket.book.hagi
  }

  start(mode: 'round' | 'lob', quick = false) {
    const l = this.life
    if (!this.round && distance(l.g.player, hagiStations.hagi) > 6) return
    if (l.panel) l.close()
    // The lamps come on for a visitor.
    if (l.hour < 18.9 && l.hour > 4) l.setClock(night)
    this.voice.hush()
    this.steady()
    this.result = undefined
    const form = (this.bits & wonRound ? 1 : 0) + Math.min(2, Math.floor(l.g.pocket.book.freeKicks / 45))
    this.round = new Round(mode, this.voice, this.rounds++ * 7919 + Math.floor(l.g.time * 60), quick, form)
  }
  tick(keys: Set<string>, dt: number) {
    const r = this.round
    if (!r) return
    if (this.trust > 0 && (this.trust -= dt) <= 0) {
      if (this.button) this.steady()
      else this.centre()
    }
    const down = this.pressed || this.button || keys.has('Space') || keys.has('Enter') || keys.has('KeyJ')
    r.tick(keys, this.sticks, down, dt)
    if (r.over && r.clock > (r.mode === 'lob' && r.won ? 3.4 : 2.6)) this.finish(r)
  }
  /** The game let go of the controls, not the player: it paused, or the pad
   * was put down. A run-up that had begun waits for another press. */
  steady() {
    this.pressed = this.button = false
    this.centre()
    this.round?.lower()
  }
  private centre() {
    this.trust = 0
    this.sticks.x = this.sticks.y = this.sticks.bend = this.sticks.loft = 0
  }
  private finish(r: Round) {
    const l = this.life,
      g = l.g,
      p = g.pocket
    p.refresh()
    const { ilie, hagi } = r.total
    let note = ''
    if (r.mode === 'round') {
      const first = r.won && !(p.book.hagi & wonRound)
      const best = ilie > p.book.freeKicks
      const lei = first ? purse.round : best && r.won ? purse.record : 0
      if (
        (first || best) &&
        p.post(
          lei ? 'Lovituri libere · Hagi' : '',
          lei,
          {},
          {
            freeKicks: Math.max(ilie, p.book.freeKicks),
            hagi: p.book.hagi | (r.won ? wonRound : 0),
          }
        )
      )
        note = first
          ? `The signed ball is yours   +${lei} lei`
          : lei
            ? `Best series yet   +${lei} lei`
            : 'Best series yet.'
      if (r.won) g.onFeat?.('freeKick')
    } else if (r.won) {
      const first = !(p.book.hagi & wonLob)
      if (first && p.post('Lobul de la 40 de metri', purse.lob, {}, { hagi: p.book.hagi | wonLob }))
        note = `His captain’s scarf is yours   +${purse.lob} lei`
      g.onFeat?.('longLob')
    }
    this.round = undefined
    this.result = this.receipt(r, ilie, hagi, note)
    l.show('hagiResult')
    g.cue(r.won ? 'applause' : 'paper')
    g.save(g.state)
  }
  private receipt(r: Round, ilie: number, hagi: number, note: string): Form {
    const l = this.life
    const leave = { title: 'Pe curând', detail: 'Back to the touchline', select: () => l.close() }
    if (r.mode === 'lob')
      return {
        issuer: 'Terenul din cartier · Nocturnă',
        title: r.won ? 'Unghiul ăsta' : 'Mai sus, mai lung',
        speaker: 'Hagi',
        text: r.won
          ? `${quote('lobbed')} Forty metres, over the keeper and under the bar. ${note}`
          : `${quote('caught')} Aim for the far post and let the ball drop.`,
        stamp: r.won ? '40 m' : undefined,
        choices: [
          { title: 'Încă o dată', detail: `${lobBalls} balls from the left`, select: () => this.start('lob') },
          { title: 'Lovituri libere', detail: 'Another five against Hagi', select: () => this.start('round') },
          leave,
        ],
      }
    const goals = r.verdicts.filter((v) => worth(v) > 0).length
    const corners = r.verdicts.filter((v) => v.corner).length
    const bend = Math.max(0, ...r.verdicts.map((v) => (v.outcome === 'goal' ? v.bend : 0)))
    const story = [
      `${goals} of ${r.verdicts.length} scored`,
      corners ? `${corners} in the top corner` : '',
      bend > 0.8 ? `${bend.toFixed(1)} m of bend` : '',
    ].filter(Boolean)
    const again = {
      title: 'Revanșa',
      detail: 'Five more each, straight away',
      select: () => this.start('round', true),
    }
    const lob = {
      title: 'De la patruzeci de metri',
      detail: 'Hagi has something to show you out on the left',
      badge: this.bits & wonLob ? 'Done' : `+${purse.lob} lei`,
      select: () => this.start('lob'),
    }
    return {
      issuer: 'Terenul din cartier · Nocturnă',
      title: r.won ? 'L-ai bătut pe Hagi!' : 'Azi, Hagi',
      speaker: 'Hagi',
      text: quote(r.won ? 'won' : 'lost') + ' ' + story.join(' · ') + '. ' + note,
      stamp: `${ilie} – ${hagi}`,
      choices: r.won ? [lob, again, leave] : [again, leave],
    }
  }
  page(id: string): Form {
    if (id === 'hagiResult' && this.result) return this.result
    const l = this.life,
      b = l.g.pocket.book
    const won = b.hagi & wonRound
    return {
      issuer: 'Terenul din cartier · Nocturnă',
      title: 'Gheorghe Hagi',
      speaker: 'Hagi',
      text: won
        ? `${quote('back')} The ball is wet, the keeper is awake and he remembers you.`
        : `${quote('hello')} He is twenty-four, he plays number ten and he does not like to lose. Bend it over the wall or around it.`,
      stamp: won ? 'Nr. 10' : undefined,
      choices: [
        {
          title: 'Lovituri libere',
          detail: `${spots.length} each against Hagi, further out every time`,
          badge: b.freeKicks ? 'Best ' + b.freeKicks : `+${purse.round} lei`,
          select: () => this.start('round'),
        },
        won
          ? {
              title: 'De la patruzeci de metri',
              detail: 'The keeper is off his line',
              badge: b.hagi & wonLob ? 'Done' : `+${purse.lob} lei`,
              select: () => this.start('lob'),
            }
          : {
              title: 'De la patruzeci de metri',
              detail: 'Beat him first, then he will show you',
              badge: 'Locked',
              select: () => l.error('Win a series of free kicks first.'),
            },
        { title: 'Pe curând', detail: 'Join the kids at the other goal', select: () => l.close() },
      ],
    }
  }
  roam(dt: number) {
    const g = this.life.g
    this.shout -= dt
    const h = g.player
    // Four kids and a ball need no attention from the far side of town.
    if (Math.abs(h.x - pitch.x) > 110 || Math.abs(h.z - pitch.z) > 120) return
    const on = !g.state.driving && !g.hero.down && !g.hero.fall
    this.kickabout.tick(
      on ? { x: h.x, z: h.z, yaw: g.hero.yaw, speed: g.hero.speed } : { x: 0, z: 0, yaw: 0, speed: 0 },
      dt
    )
    if (on && this.shout < -40 && this.kickabout.since > 20 && distance(h, { x: pitch.x, z: 243 }) < 13) {
      this.shout = 25
      g.line('Puștii|' + lines.kids[Math.floor(g.time) % 2][0])
    }
  }
  holds(code: string) {
    return held.has(code)
  }
  press(code: string) {
    const r = this.round
    if (code === 'KeyR' && r) this.start(r.mode, true)
  }
  look(yaw: number, pitch: number) {
    this.round?.look(yaw, pitch)
  }
  trigger(down: boolean) {
    this.pressed = down
  }
  pad(b: Buttons) {
    this.button = b.down(A) || b.down(RT) || b.supply > 0.35
    this.sticks.x = b.movement.x
    this.sticks.y = b.movement.y
    this.sticks.bend = b.look.x
    this.sticks.loft = b.look.y
    this.trust = 0.1
    if (b.hit(3)) this.press('KeyR')
  }
  get status() {
    const l = this.life,
      g = l.g
    if (this.round || (g.waypoint && g.waypoint !== hagiStations.hagi)) return
    const d = distance(g.player, hagiStations.hagi)
    if (g.waypoint ? false : d > 62) return
    return {
      label: 'Stadion   /   Nocturnă',
      title: this.bits & wonRound ? 'Gheorghe Hagi' : 'Lovitură liberă',
      hint: d < 7 ? 'Press E to talk to Hagi.' : 'Find Hagi by the ball in front of the south goal.',
    }
  }
  indoors(_: Point) {
    return false
  }
  cancel() {
    this.round = undefined
    this.steady()
    this.voice.hush()
  }
  reset() {
    this.cancel()
    this.result = undefined
  }
}
