import type { Buttons } from '../../controller/pad.ts'
import { A, RT, X, Y } from '../../controller/pad.ts'
import { direction } from '../../controller/input.ts'
import type { Choice, Form } from '../../life/counters.ts'
import type { Life } from '../../life/life.ts'
import { angle, clamp, distance, type Point, type Pose } from '../../world.ts'
import type { Legend } from '../legend.ts'
import { levelIds, levels, type Key, type LevelId } from './elements.ts'
import { asides, desk, lines, page, tips, type Line, type Moment } from './lines.ts'
import { board, written, type Protocol } from './marks.ts'
import { beam, inside, nadiaStations } from './places.ts'
import { confusion, Routine, settled, type Beat } from './routine.ts'
import { barCount } from './waltz.ts'

export const nadiaPages = ['nadiaResult'] as const
export const speaker = 'Nadia Comăneci'

/** Diplomas from the county committee, lowest first. */
export const diplomas = [
  { from: 7000, name: 'Diplomă de participare', en: 'Certificate of participation', lei: 15 },
  { from: 8500, name: 'Medalie de argint', en: 'Silver medal', lei: 30 },
  { from: 9500, name: 'Medalie de aur', en: 'Gold medal', lei: 55 },
  { from: 10000, name: 'Nota 10', en: 'A perfect ten', lei: 120 },
] as const

export type CoachMood = 'rest' | 'explain' | 'watch' | 'spot' | 'clap' | 'perform'
export interface Coach extends Pose {
  mood: CoachMood
  /** Metres per second, for her feet. */
  pace: number
}
const buttons: readonly (readonly [number, Key])[] = [
  [A, 'Space'],
  [X, 'KeyE'],
  [Y, 'KeyW'],
]
const keys: Partial<Record<string, Key>> = {
  Space: 'Space',
  Enter: 'Space',
  KeyE: 'KeyE',
  KeyW: 'KeyW',
  ArrowUp: 'KeyW',
}
const steering = ['KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight']

export class Nadia implements Legend {
  readonly key = 'nadia'
  readonly pages = nadiaPages
  time = 0
  /** The go in progress, or the last one, whose marks stay on the board. */
  run?: Routine
  private playing = false
  /** The right trigger, which works like the mouse button. */
  private squeezed = false
  readonly coach: Coach = { ...nadiaStations.nadia, mood: 'rest', pace: 0 }
  /** Caption under the picture while the piece is on. */
  speech?: { line: Line; until: number; by?: string }
  /** What just happened, read once a frame by the picture and the piano. */
  readonly happened: { at: number; beat: Beat }[] = []
  /** Seconds of the waltz while nobody is on the beam. */
  private practice = 0
  private readonly tempo = { clock: 0, beat: 1 }
  private attempts = 0
  private turns = new Map<Moment, number>()
  private steer = 0
  /** −1…1 as last asked for. */
  lean = 0
  /** −1…1 from the buttons on the screen. */
  hand = 0
  private held?: Key
  private tipped = -1
  private quiet = 6
  private aside = 0
  private prize?: (typeof diplomas)[number]
  private record = false

  constructor(readonly life: Life) {}
  get active() {
    return this.playing
  }
  get best() {
    return this.life.g.pocket.book.beam
  }
  /** The scoreboard over the door. */
  get board() {
    const { run } = this
    if (!run) return this.best ? board(this.best) : '0.00'
    if (run.phase !== 'marking' && run.phase !== 'done') return '-.--'
    // Every segment flickers through while the desk adds up.
    if (run.phase === 'marking' && run.since < settled) return run.since % 0.5 < 0.25 ? '8.88' : '-.--'
    return board(run.result!.total)
  }

  /** Where Mrs Viorica is in her waltz. Undefined while her hands are in her lap. */
  get music() {
    const { run, tempo } = this
    if (this.playing) {
      if (run?.phase !== 'perform') return
      tempo.clock = run.clock
      tempo.beat = run.score.beat
      return tempo
    }
    // Twice through, then a rest, a sip of tea and once more.
    const beat = 60 / 84
    const clock = this.practice % ((2 * barCount + 9) * 3 * beat)
    if (!this.practice || this.life.panel || clock > (2 * barCount - 2) * 3 * beat) return
    tempo.clock = clock
    tempo.beat = beat
    return tempo
  }
  /** 0…1, how hard the benches are clapping. Nobody is sure what to do with 1.00. */
  get applause() {
    const { run } = this
    if (!run || !this.playing) return 0
    if (run.phase === 'salute') return run.landing.sat ? 0.55 : 1
    if (run.phase === 'hold') return run.landing.sat ? 0 : clamp(run.since * 2 - 1.4, 0, 0.8)
    if (run.phase !== 'marking') return 0
    if (run.result!.total >= 10000)
      return run.since < 0.6 ? 0.7 : run.since < (run.baffled ? confusion.to : 3.3) ? 0 : 1
    return run.since < 1.6 ? 0.5 : run.result!.total >= 7000 ? 0.9 : 0.45
  }

  start(level: LevelId, shown = false) {
    const g = this.life.g
    this.life.close()
    this.run = new Routine(level, ++this.attempts, shown)
    this.playing = true
    this.time = this.steer = this.lean = this.hand = 0
    this.held = undefined
    this.tipped = -1
    this.happened.length = 0
    this.speech = undefined
    this.prize = undefined
    g.cue('key')
    this.say(shown ? 'demo' : 'start', 5)
  }
  private say(moment: Moment, seconds = 3.6, force = true) {
    if (!force && this.speech && this.speech.until > this.time) return
    const n = this.turns.get(moment) ?? 0
    const list = lines[moment]
    this.turns.set(moment, n + 1)
    this.speech = { line: list[n % list.length], until: this.time + seconds }
  }

  tick(input: Set<string>, dt: number) {
    const run = this.run
    if (!run) return
    this.time += dt
    const keysHeld = direction(input, true).x
    this.steer *= Math.exp(-dt * 2.4)
    const wish = clamp(keysHeld + this.hand + this.steer, -1, 1)
    this.lean += clamp(wish - this.lean, -dt * 9, dt * 9)
    // Right on the screen is north in the hall.
    run.update(dt, -this.lean)
    for (const beat of run.events) this.react(beat)
    if (run.phase === 'perform' && run.level === 'antrenament' && !run.shown && run.index !== this.tipped) {
      const next = run.next
      if (next?.first && next.left < 2.6) {
        this.tipped = run.index
        const tip = tips[run.step.id]
        if (tip) this.speech = { line: tip, until: this.time + 4 }
      }
    }
    if (run.baffled && run.phase === 'marking' && run.since >= confusion.from && run.since - dt < confusion.from)
      this.speech = { line: desk, until: this.time + confusion.to - confusion.from, by: 'Masa arbitrilor' }
    // She waits for the board, and after a ten for the desk, before she says a word.
    const word = run.baffled ? confusion.to : settled
    if (!run.shown && run.phase === 'marking' && run.since >= word && run.since - dt < word) {
      const { total } = run.result!
      this.say(total >= 10000 ? 'ten' : total >= 8500 ? 'high' : total >= 5500 ? 'fair' : 'low', 5)
    }
    if (this.speech && this.speech.until < this.time) this.speech = undefined
    while (this.happened.length && this.happened[0].at < this.time - 1) this.happened.shift()
    this.guide(run, dt)
    if (run.phase === 'done') this.finish(run)
  }
  private react(beat: Beat) {
    this.happened.push({ at: this.time, beat })
    const run = this.run!
    if (run.shown) {
      if (beat.type === 'marks') this.say('shown', 5.2)
      return
    }
    switch (beat.type) {
      case 'cue':
        if (run.phase === 'hold' || run.phase === 'flight') return
        if (beat.quality === 'curat') return run.cue === 0 && this.praise('clean')
        if (beat.quality === 'bun') return run.cue === 0 && this.praise('good')
        return this.say(beat.quality === 'tarziu' ? 'late' : 'missed', 3.4, beat.quality === 'ratat')
      case 'wrong':
      case 'sway':
      case 'spot':
      case 'fall':
        return this.say(beat.type, 3.6, beat.type !== 'sway')
      case 'remount':
        return this.say('again', 2.6)
      case 'takeoff':
        return this.say('flight', 2.4)
      case 'stuck':
        return this.say('stuck', 4)
      case 'sat':
        return this.say('sat', 4)
      case 'step':
        return this.say('stepped', 3.2, false)
    }
  }
  /** One kind word for every other clean element. More would be flattery. */
  private praise(kind: 'clean' | 'good') {
    if (this.run!.index % 2 === 0) this.say(kind, 2.8, false)
  }
  private finish(run: Routine) {
    const { life } = this
    const g = life.g
    this.playing = false
    this.held = undefined
    this.speech = undefined
    this.stand()
    if (run.shown) {
      life.show('nadia')
      return
    }
    const { total } = run.result!
    const before = this.best
    this.record = total > before
    if (this.record) {
      const earned = diplomas.filter((d) => total >= d.from && before < d.from)
      this.prize = earned[earned.length - 1]
      const lei = earned.reduce((sum, d) => sum + d.lei, 0)
      g.pocket.post(this.prize ? 'Gimnastică · ' + this.prize.name : '', lei, {}, { beam: total })
      if (this.prize) g.cue('till')
    }
    if (total >= 10000) g.onFeat?.('perfectTen')
    g.save(g.state)
    life.show('nadiaResult')
  }
  /** Put Ilie back on the parquet beside her, in his own shoes. */
  private stand() {
    const { player } = this.life.g
    const at = nadiaStations.nadia
    Object.assign(player, { x: at.x - 1.9, z: at.z + 0.9, yaw: -Math.PI / 2 - 0.3 })
    Object.assign(this.coach, at, { mood: 'rest', pace: 0 })
  }

  /** Nadia keeps level with him on the window side, close enough to catch. */
  private guide(run: Routine, dt: number) {
    const c = this.coach
    if (run.shown) {
      c.mood = 'perform'
      return
    }
    const near = run.level === 'antrenament'
    const down = run.phase === 'fall' || run.phase === 'climb'
    const over = run.phase === 'hold' || run.phase === 'salute' || run.phase === 'marking'
    let x = beam.x + clamp(run.place + (near ? 0.2 : 0.9), -2.3, 2.7)
    let z = beam.z - (near ? 0.98 : 2.35)
    if (down && run.motion.side < 0) z = beam.z - 2.5
    if (run.phase === 'ready') {
      x = beam.x - 2.2
      z = beam.z - 1.5
    }
    if (over || run.phase === 'flight') {
      x = beam.x + 3.1
      z = beam.z - 2.4
    }
    const dx = x - c.x,
      dz = z - c.z
    const gap = Math.hypot(dx, dz)
    const pace = Math.min(gap * 2.2, near ? 1.9 : 1.6) * +(gap > 0.12 || c.pace > 0.3)
    c.pace += clamp(pace - c.pace, -5 * dt, 5 * dt)
    if (gap > 0.01) {
      c.x += (dx / gap) * Math.min(gap, c.pace * dt)
      c.z += (dz / gap) * Math.min(gap, c.pace * dt)
    }
    // She never turns her back on the beam.
    const face = Math.atan2(-(beam.x + run.place - c.x), -(beam.z - c.z))
    c.yaw += clamp(angle(face - c.yaw), -3 * dt, 3 * dt)
    c.mood = over
      ? run.phase === 'hold'
        ? 'watch'
        : 'clap'
      : run.phase === 'ready'
        ? 'explain'
        : near && !down
          ? 'spot'
          : 'watch'
  }
  roam(dt: number) {
    const { life, coach: c } = this
    const p = life.g.player
    if (!inside(p, -6)) return
    this.practice += dt
    const at = nadiaStations.nadia
    c.x = at.x
    c.z = at.z
    c.pace = 0
    const near = distance(p, c)
    const talking = life.panel === 'nadia' || life.panel === 'nadiaResult'
    c.mood = talking ? 'explain' : 'rest'
    const face = near < 7 ? Math.atan2(-(p.x - c.x), -(p.z - c.z)) : at.yaw
    c.yaw += clamp(angle(face - c.yaw), -2.4 * dt, 2.4 * dt)
    if (life.panel || near > 7.5 || near < 1.2) return
    this.quiet -= dt
    if (this.quiet > 0) return
    this.quiet = 19
    life.g.line(speaker + '|' + asides[this.aside++ % asides.length][0])
  }

  holds(code: string) {
    return steering.includes(code)
  }
  press(code: string) {
    const key = keys[code]
    const run = this.run
    if (!key || !run) return
    if (run.shown) return code === 'Enter' || code === 'Space' ? this.skip() : undefined
    if (run.phase === 'marking' && run.since > 2.4) return run.update(9)
    this.held = key
    run.press(key)
  }
  release(code: string) {
    const key = keys[code]
    if (!key || key !== this.held) return
    this.held = undefined
    this.run?.release(key)
  }
  /** Mouse and touch: the card always knows its own key. */
  trigger(down: boolean) {
    const run = this.run
    if (!run) return
    if (run.shown) return down ? this.skip() : undefined
    if (down && run.phase === 'marking' && run.since > 2.4) return run.update(9)
    run.act(down)
  }
  private skip() {
    if (this.time > 0.6) this.finish(this.run!)
  }
  /** A swing of the mouse is a swing of the hips. */
  look(yaw: number) {
    this.steer = clamp(this.steer - yaw * 7, -1.2, 1.2)
  }
  pad(p: Buttons, input: Set<string>) {
    const stick = input as Set<string> & { x?: number }
    stick.x = p.movement.x || p.look.x
    for (const [button, key] of buttons) {
      if (p.hit(button)) {
        this.press(key)
        this.held = key
      } else if (this.held === key && !p.down(button)) this.release(key)
    }
    const squeezed = p.down(RT)
    if (squeezed !== this.squeezed) this.trigger((this.squeezed = squeezed))
  }

  page(id: string): Form {
    const { life } = this
    if (id === 'nadiaResult' && this.run?.result) return this.sheet(this.run.result)
    const go = (level: LevelId): Choice => ({
      title: levels[level].name,
      detail: levels[level].detail,
      badge: level === 'antrenament' && !this.best ? 'începe aici' : undefined,
      select: () => this.start(level),
    })
    const first = !this.best && !this.attempts
    return {
      issuer: 'Sala de gimnastică · Bârnă',
      title: 'Nota 10',
      speaker,
      text: page(
        first
          ? [
              'Bârna are cinci metri lungime și zece centimetri lățime. Restul e în capul tău. Îți arăt o dată, apoi urci tu. Lasă haina pe bancă.',
              'The beam is five metres long and ten centimetres wide. The rest is in your head. I show you once, then up you go. Leave your coat on the bench.',
            ]
          : this.best >= 10000
            ? [
                'Tabela încă nu s-a obișnuit cu tine. Mai facem una, să nu pară noroc?',
                'The board is still not used to you. Shall we do another, so it does not look like luck?',
              ]
            : this.best
              ? [
                  `Cea mai bună notă a ta e ${written(this.best)}. Tabela zice ${board(this.best)}. Eu zic că se poate mai bine.`,
                  `Your best mark is ${written(this.best)}. The board says ${board(this.best)}. I say you can do better.`,
                ]
              : [
                  'Prima dată e cea mai lungă. Încă o dată, de la capăt?',
                  'The first time is the longest. Once more, from the top?',
                ]
      ),
      choices: [
        {
          title: 'Arată-mi o dată',
          detail: 'Nadia shows you the training routine',
          select: () => this.start('antrenament', true),
        },
        ...levelIds.map(go),
        { title: 'Mai târziu', detail: 'Look around the hall', select: () => this.leave() },
      ],
    }
  }
  private leave() {
    this.life.close()
    this.life.g.line(speaker + '|' + lines.bye[0][0])
  }
  private sheet(p: Protocol): Form {
    const { life } = this
    const ten = p.total >= 10000
    const text: Line = ten
      ? [
          'Tabela arată 1.00. Arbitrul de la lupte a cerut renumărarea. Arbitra internațională a pus mâna pe creion și a scris zece cu litere.',
          'The board shows 1.00. The wrestling judge asked for a recount. The international judge took a pencil and wrote ten in words.',
        ]
      : p.falls
        ? [
            'Căderea costă cinci zecimi. Urcatul la loc nu se notează, dar l-am văzut.',
            'A fall costs five tenths. Climbing back is not marked, but I saw it.',
          ]
        : p.landing === 1000
          ? [
              'Aterizare fără pas. Restul sunt zecimi, iar zecimile se găsesc.',
              'No step on the landing. The rest is tenths, and tenths can be found.',
            ]
          : [
              'Citește depunctările de jos în sus. Ultima e cea pe care o ții minte.',
              'Read the deductions from the bottom up. The last one is the one you remember.',
            ]
    const extra: Line[] = this.prize
      ? [[this.prize.name + '.', this.prize.en + '.']]
      : this.record && this.best
        ? [['Record personal.', 'A personal best.']]
        : []
    return {
      issuer: 'Protocol de arbitraj · Bârnă · ' + levels[p.level].name,
      title: ten ? '10,000' : written(p.total),
      speaker,
      text: page(text, ...extra),
      stamp: ten
        ? 'NOTA 10'
        : p.total >= 9500
          ? 'AUR'
          : p.total >= 8500
            ? 'ARGINT'
            : p.total >= 7000
              ? 'ADMIS'
              : undefined,
      choices: [
        { title: 'Încă o dată', detail: levels[p.level].name + ' again', select: () => this.start(p.level) },
        { title: 'Alt nivel', detail: 'Training, meet or final', select: () => life.show('nadia') },
        { title: 'Mulțumesc, tovarășa antrenoare', detail: 'Back to the hall', select: () => this.leave() },
      ],
    }
  }
  get status() {
    const { g } = this.life
    if (!inside(g.player, -14)) return
    const best = this.best
    return {
      label: 'Sala de gimnastică',
      title: best ? 'Bârna · best ' + (best / 1000).toFixed(3) : 'Bârna',
      hint: best >= 10000 ? 'A perfect ten. The board says 1.00.' : 'Talk to Nadia beside the beam.',
    }
  }
  indoors(p: Point) {
    return inside(p, 0.2)
  }
  cancel() {
    if (!this.playing) return
    this.playing = false
    this.held = undefined
    this.speech = undefined
    this.run = undefined
    this.stand()
    this.life.g.notice('Bârna   /   E to try again')
  }
  reset() {
    this.playing = false
    this.run = undefined
    this.speech = undefined
    this.held = undefined
    this.happened.length = 0
    this.time = this.practice = 0
    Object.assign(this.coach, nadiaStations.nadia, { mood: 'rest', pace: 0 })
  }
}
