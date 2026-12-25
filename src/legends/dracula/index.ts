import { borgo } from '../../borgo.ts'
import { A, LB, LT, RB, RT, X, Y, type Buttons } from '../../controller/pad.ts'
import { PlayerKeys } from '../../controller/input.ts'
import type { Form } from '../../life/counters.ts'
import type { Life } from '../../life/life.ts'
import { stations } from '../../life/places.ts'
import { preferences, tilt } from '../../preferences.ts'
import { distance, type Point } from '../../world.ts'
import type { Legend } from '../legend.ts'
import { chapters, Night, tasks } from './night.ts'
import { draculaStart } from './places.ts'
import { script, type Line } from './script.ts'

export const draculaPages = ['draculaResult'] as const
type Station = 'innkeeper' | 'castleGate' | 'castleWell' | 'count'

/** One byte of the passbook. Bits 0-1: 1 took the garlic, 2 hired, 3 the
 * cup is back and Vlad is an ally. Bit 2: the portrait has told its story,
 * so it may be cut short. Bits 3-5: last hour struck in an unfinished
 * night. Bit 6: that night is a repeat. */
export const castleStage = (byte: number) => byte & 3
export const castleChapter = (byte: number) => Math.min((byte >> 3) & 7, chapters.length - 1)
const livedBit = 4
const hardBit = 64
const wages = { first: 180, repeat: 90 }
export const hourOf = (chapter: number) => String(chapters[chapter].from % 24).padStart(2, '0') + ':00'
const held = new Set([
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ShiftLeft',
  'Space',
])
/** What a finished night looked like, for its certificate. */
export type Report = {
  won: boolean
  chapter: number
  hard: boolean
  minutes: number
  chases: number
  garlic: number
  lei: number
}

export class Dracula implements Legend {
  readonly key = 'dracula'
  readonly pages = draculaPages
  night?: Night
  report?: Report
  time = 0
  /** Seconds left to press X again. */
  asking = 0
  /** A stick drawn on the glass, for players without keys or a pad. */
  readonly thumb = new PlayerKeys()
  /** The right stick as last polled, and the seconds left to believe it: a
   * pad that was put down is not polled any more. */
  private readonly stick = { x: 0, y: 0, trust: 0 }
  private saved = 0
  private nights = 0
  private waved = false
  constructor(readonly life: Life) {}
  get active() {
    return !!this.night
  }
  private get byte() {
    return this.life.g.pocket.book.castle
  }
  get stage() {
    return castleStage(this.byte)
  }
  get chapter() {
    return castleChapter(this.byte)
  }
  /** Which room is drawn: the castle, or a table at the inn. */
  get place(): 'castle' | 'desk' | 'inn' | undefined {
    if (this.night) return 'castle'
    const { panel } = this.life
    if (panel === 'count' || (panel === 'draculaResult' && this.report?.won)) return 'desk'
    if (panel === 'innkeeper' || panel === 'draculaResult') return 'inn'
  }
  /** Whether 1462 has been told to the end. */
  get lived() {
    return !!(this.byte & livedBit)
  }
  /** Between midnight and morning he wears the cape. */
  private get late() {
    return this.life.hour <= 6.5
  }
  private write(stage: number, chapter: number, hard = false, lived = this.lived) {
    const castle = stage | (lived ? livedBit : 0) | (chapter << 3) | (hard ? hardBit : 0)
    if (castle === this.byte) return
    const { pocket } = this.life.g
    // The first try may only pick up a change from another tab.
    pocket.post('', 0, {}, { castle }) || pocket.post('', 0, {}, { castle })
  }

  // -- The night ------------------------------------------------------------
  start(chapter = 0, hard = this.stage === 3) {
    const { g } = this.life
    this.life.close()
    this.report = undefined
    this.saved = chapter
    this.write(Math.max(2, this.stage), chapter, hard)
    const seed = 1431 + 97 * ++this.nights + g.pocket.book.castleNights
    this.open(new Night('shift', chapter, hard, seed, false, false, this.lived))
  }
  visit() {
    const { hour } = this.life,
      { late, lived } = this
    this.life.close()
    this.open(new Night('visit', 0, false, 1431, hour > 6.5 && hour < 18.5, late, lived))
  }
  private open(night: Night) {
    const { g } = this.life
    g.action.clear()
    g.lineEnd = g.toastEnd = 0
    this.night = night
    this.asking = 0
    g.cue('enter')
  }
  tick(keys: Parameters<Night['tick']>[0], dt: number) {
    const { night } = this
    if (!night) return
    this.time += dt
    this.asking = Math.max(0, this.asking - dt)
    const { stick } = this
    stick.trust -= dt
    if (stick.trust > 0 && (stick.x || stick.y)) {
      const speed = preferences.lookSpeed * dt
      this.look(-stick.x * speed * 2.5, stick.y * speed * 1.76 * tilt())
    }
    night.tick(this.thumb.size ? this.thumb : keys, dt)
    if (night.mode === 'shift' && night.chapter !== this.saved) {
      this.saved = night.chapter
      this.write(Math.max(2, this.stage), night.chapter, night.hard)
    }
    if (night.lived && !this.lived) this.write(this.stage, this.chapter, !!(this.byte & hardBit), true)
    if (night.over) this.settle(night)
  }
  private settle(night: Night) {
    const { life } = this,
      { g } = life
    const won = night.over === 'won'
    const first = this.stage < 3
    const lei = won ? (first ? wages.first : wages.repeat) + 10 * night.garlic : 0
    this.report = {
      won,
      hard: night.hard,
      chapter: night.chapter,
      minutes: Math.max(1, Math.round(night.time / 60)),
      chases: night.chases,
      garlic: night.garlic,
      lei,
    }
    this.night = undefined
    if (won) {
      const pay = (items: Parameters<typeof g.pocket.post>[2]) =>
        g.pocket.post('Hotel Castel Dracula · tura de noapte', lei, items, {
          castle: 3 | (this.byte & livedBit),
          castleNights: g.pocket.book.castleNights + 1,
        })
      // A full bag still gets the wages.
      const treat = { coffee: 2, cake: 1 }
      pay(treat) || pay(treat) || pay({})
      g.onFeat?.('nightPorter')
      this.stand(stations.count)
      life.setClock(7.4)
      g.cue('win')
    } else {
      this.write(Math.max(2, this.stage), night.chapter, night.hard)
      this.stand(draculaStart.hero)
      // He drove the Dacia down as well, very slowly, in the mist.
      if (distance(g.car, borgo.castle) < 110) {
        g.car.place(draculaStart.car)
        Object.assign(g.state.car, draculaStart.car)
      }
      life.setClock(8.2)
      g.cue('stamp')
    }
    g.save(g.state)
    life.show('draculaResult')
  }
  private stand(p: { x: number; z: number; yaw: number }) {
    const { g } = this.life
    g.hero.place(p)
    Object.assign(g.state.hero, { x: p.x, z: p.z, yaw: p.yaw })
    g.viewYaw = p.yaw
  }
  private leave() {
    const { g } = this.life
    const visit = this.night?.mode === 'visit'
    const late = this.night?.late
    this.night = undefined
    this.asking = 0
    this.say(visit ? (late ? 'farewellLate' : 'farewell') : undefined)
    if (!visit) g.notice('The night waits at ' + hourOf(this.chapter) + '   /   Ask at the desk', 5)
    g.save(g.state)
  }
  private say(line?: Line) {
    if (line) this.life.g.line(script[line][0])
  }

  // -- Controls -------------------------------------------------------------
  holds(code: string) {
    return held.has(code)
  }
  press(code: string) {
    const { night } = this
    if (!night) return
    const { memory } = night
    if (memory) {
      if (code === 'KeyE' || code === 'Enter' || code === 'NumpadEnter')
        memory.scene ? memory.skip() : memory.use()
      else if (code === 'KeyF') memory.light()
      else if (code === 'KeyC' && !memory.scene) memory.crouching = !memory.crouching
    } else if (code === 'KeyE' || code === 'Enter' || code === 'NumpadEnter') {
      if (night.scene) night.skip()
      else if (night.leaving && !night.act) this.leave()
      else night.use()
    } else if (code === 'KeyF') night.light()
    else if (code === 'KeyG') night.ward()
    else if (code === 'KeyC') night.crouching = !night.crouching
  }
  look(yaw: number, pitch: number) {
    const { night } = this,
      { memory } = night ?? {}
    if (memory) memory.scene || memory.look(yaw, pitch)
    else if (!night?.scene) night?.turn(yaw, pitch)
  }
  trigger(down: boolean) {
    if (down) this.press('KeyE')
  }
  pad(p: Buttons, input: Set<string>) {
    const { night } = this
    if (!night) return
    if (p.hit(A)) this.press('KeyE')
    if (p.hit(X)) this.press('KeyF')
    if (p.hit(Y)) this.press('KeyG')
    if (p.hit(LB)) this.press('KeyC')
    const keys = input as PlayerKeys
    keys.x = p.movement.x
    keys.z = p.movement.y
    keys.sprint = p.down(RB) || p.down(RT)
    keys.brake = p.down(LT)
    Object.assign(this.stick, p.look, { trust: 0.1 })
  }
  /** Once asks, twice leaves. The hour struck last is kept. A memory told
   * before is only cut short, and the night goes on. */
  cancel() {
    const { night } = this
    if (!night) return
    if (night.memory?.leave()) return this.life.g.cue('key')
    if (night.mode === 'visit' || this.asking) return this.leave()
    this.asking = 3
    this.life.g.cue('key')
  }
  reset() {
    this.night = this.report = undefined
    this.time = this.asking = this.saved = 0
    this.waved = false
  }

  // -- Out of doors ---------------------------------------------------------
  roam() {
    const { life } = this,
      { g } = life
    if (this.waved || this.stage < 3 || life.panel || distance(g.player, stations.innkeeper) > 9) return
    this.waved = true
    this.say('thanks')
  }
  indoors(_: Point) {
    return !!this.night
  }
  get status() {
    const { life, stage } = this,
      { g } = life
    const pinned = (['innkeeper', 'castleGate', 'castleWell', 'count'] as const).find(
      (id) => stations[id] === g.waypoint
    )
    const near = distance(g.player, borgo.castle) < 70
    if (!pinned && !near) return
    const label = 'Pasul Bârgăului   /   Hotel Castel Dracula'
    if (pinned === 'innkeeper')
      return {
        label: 'Tiha Bârgăului   /   Hanul Coroana de Aur',
        title: 'Întreabă la han',
        hint: 'Talk to Hermina at the bar.',
      }
    if (stage === 3) return { label, title: 'La Vlad, în vizită', hint: 'Go up to reception. You are staff now.' }
    if (!near) return { label, title: 'Portar pentru o noapte', hint: 'Follow the road up through the forest.' }
    return {
      label,
      title: stage === 2 && this.chapter ? 'Tura de la ' + hourOf(this.chapter) : 'Portar pentru o noapte',
      hint: 'Cross the bridge and the courtyard. Reception is in the great hall.',
    }
  }

  // -- Papers ---------------------------------------------------------------
  page(id: string): Form {
    if (id === 'innkeeper') return this.inn()
    if (id === 'castleGate') return this.gate()
    if (id === 'castleWell') return this.well()
    if (id === 'count') return this.desk()
    return this.report?.won ? this.praise(this.report) : this.certificate()
  }
  private go(id: Station) {
    this.life.trackStation(id)
  }
  private bye(title: string, detail: string) {
    return { title, detail, select: () => this.life.close() }
  }
  private inn(): Form {
    const { life, stage } = this
    const speaker = 'Hermina · hangiță'
    const issuer = 'Hanul Coroana de Aur · Tiha Bârgăului'
    if (stage === 3)
      return {
        issuer,
        title: 'Cana e la fântână',
        speaker,
        text: 'All gold, out in the open, and nobody has laid a finger on it. He sent the director a thank-you card. The director has asked for a transfer to Tulcea.',
        choices: [
          {
            title: 'Urc la castel',
            detail: 'Visit Vlad, or work another night',
            badge: 'GPS',
            select: () => this.go('count'),
          },
          this.bye('O supă, vă rog', 'Back to the road'),
        ],
      }
    return {
      issuer,
      title: 'Se caută portar',
      speaker,
      text:
        stage === 0
          ? 'The day porter ran off to Bistrița, and the old porter wants one reliable person, for one night. The guidebook says his ancestor was Vlad Țepeș. In the village we say the ancestor is keeping well. Strict, but just. Take three strings of garlic, for tradition’s sake. And this parcel: it is his cap, mended.'
          : 'Still here? It is getting dark. My grandmother had it in writing: if he is ever not himself, garlic at arm’s length. Mirrors distract him. He hears running, and he cannot stand the light.',
      choices: [
        {
          title: stage === 0 ? 'Iau usturoiul și coletul' : 'Plec acum',
          detail: 'Drive up to the castle before dark',
          badge: 'GPS',
          select: () => {
            if (stage === 0) this.write(1, 0)
            life.setClock(18.1)
            this.go('castleGate')
            this.say('warning')
          },
        },
        this.bye('Mai stau puțin', 'Back to the road'),
      ],
    }
  }
  private gate(): Form {
    return {
      issuer: 'O.J.T. Bistrița-Năsăud · categoria II',
      title: 'Hotel Castel Dracula',
      text: 'Single room 47 lei. Double 71 lei. Coffin, foreign tourists only, 9 dollars. Hot water on Saturdays. From the guidebook: “The porter descends from Vlad Țepeș, national hero. Dracula is an imperialist slander, visiting hours 9 to 5.” Guests not back by midnight are considered part of the inventory.',
      stamp: 'I.T.H. · preț fix',
      choices: [
        {
          title: 'Traversez curtea',
          detail: 'Reception is in the great hall, across the courtyard',
          badge: 'GPS',
          select: () => this.go('count'),
        },
        this.bye('Mai citesc o dată', 'Stay by the bridge'),
      ],
    }
  }
  /** The gold cup of the voivode, or what the director left in its place. */
  private well(): Form {
    const gold = this.stage === 3
    return {
      issuer: 'Muzeul județean · obiect de patrimoniu',
      title: 'Cana de la fântână',
      text: gold
        ? 'Cup of the voivode, gold, 15th century. No lock, no chain, no guard. Under “Condition”, the night porter has written in ink: “In its place.”'
        : 'Drinking cup, aluminium, 250 ml, on a chain. The card reads: “Cup of the voivode, gold, 15th century. In five hundred years nobody has stolen it.” The card has not been changed. The cup has. The chain is new, from Thursday.',
      stamp: gold ? 'Inventariat' : 'Nr. inv. 1 · aluminiu',
      choices: [
        {
          title: gold ? 'Beau și o pun la loc' : 'Beau o gură de apă',
          detail: gold ? 'Cold water, and a very old cup' : 'It tastes of canteen',
          select: () => this.life.close(),
        },
        {
          title: 'Intru la recepție',
          detail: 'The great hall, across the courtyard',
          badge: 'GPS',
          select: () => this.go('count'),
        },
      ],
    }
  }
  private desk(): Form {
    const { stage, chapter } = this
    // An unfinished night resumes after midnight with whoever was on duty.
    const cape = stage === 3 ? this.late : chapter > 1
    const speaker = cape
      ? 'Contele · tura de noapte'
      : stage === 3 || this.lived
        ? 'Vlad Țepeș · portar'
        : 'Portarul · recepție'
    const issuer = 'Hotel Castel Dracula · Recepție'
    const resume = {
      title: 'De la ora ' + hourOf(chapter),
      detail: 'Go back on duty at the last hour struck',
      badge: chapter + 1 + ' / ' + chapters.length,
      select: () => this.start(chapter, !!(this.byte & hardBit)),
    }
    if (stage === 3)
      return {
        issuer,
        title: 'Bine ați revenit, colega',
        speaker,
        text: cape
          ? 'The cape is habit, nothing more. The oath holds and the cup is in its place. Walk about as you please. If you would care for a night on duty, the county borrows the cup for inventory now and then. You know what that does to me.'
          : 'You are one of the house. Walk about as you please, nobody steals here. If you would care for another night on duty: the county wants the cup in Bistrița for one night, for inventory. The papers have been moved, and you know what happens at midnight.',
        choices: [
          { title: 'Mă plimb prin castel', detail: 'Visit all the rooms', select: () => this.visit() },
          ...(chapter ? [resume] : []),
          {
            title: 'Tură de noapte, regim sever',
            detail: 'A harder night · two strings of garlic · papers elsewhere',
            badge: wages.repeat + '+ lei',
            select: () => this.start(0, true),
          },
          this.bye('Altă dată', 'Back to the courtyard'),
        ],
      }
    return {
      issuer,
      title: 'Fișă de cumul',
      speaker,
      text:
        stage === 2 && chapter
          ? 'There you are. No hard feelings, I hope. The certificate is valid for a free sandwich in any county. Shall we go on from where we stopped?'
          : 'Night porter, second job, one night. Wind the clock, fetch the linen, dust the portrait. In this house nobody steals and everybody declares. I have held the post for some time, and I have never yet left it. Sign here, please. In ink.',
      choices: [
        ...(chapter ? [resume] : []),
        {
          title: chapter ? 'De la început' : 'Semnez',
          detail: chapter ? 'A fresh night from 21:52' : 'Start the night shift · about eight minutes',
          badge: wages.first + '+ lei',
          select: () => this.start(0, false),
        },
        ...(stage
          ? []
          : [
              {
                title: 'Întâi la han',
                detail: 'Ask Hermina about the garlic',
                badge: 'GPS',
                select: () => this.go('innkeeper'),
              },
            ]),
        this.bye('Mă mai gândesc', 'Back to the courtyard'),
      ],
    }
  }
  private certificate(): Form {
    const chapter = this.report?.chapter ?? this.chapter
    const hard = this.report?.hard ?? !!(this.byte & hardBit)
    const task = chapters[chapter].tasks[0]
    return {
      issuer: 'Crucea Roșie · Punct mobil de recoltare · Castel',
      title: 'Adeverință de donator voluntar',
      text: `Citizen Ilie donated 200 ml of blood at the castle, of his own free will, shortly after ${hourOf(chapter)}. He is entitled to one sandwich with salam and one day off, to be taken at work. Next time: ${tasks[task].hint}`,
      stamp: 'Donator · 200 ml',
      speaker: 'Hermina · hangiță',
      choices: [
        {
          title: 'Mă întorc la ora ' + hourOf(chapter),
          detail: 'Try again from the last hour struck',
          badge: chapter + 1 + ' / ' + chapters.length,
          select: () => this.start(chapter, hard),
        },
        {
          title: 'Mănânc sandviciul',
          detail: 'Stay at the inn. The night can wait at the desk',
          select: () => {
            this.life.close()
            this.say('carried')
          },
        },
      ],
    }
  }
  private praise(r: Report): Form {
    const calm =
      r.chases === 0
        ? 'I am told I never once raised my voice.'
        : r.chases === 1
          ? 'I am told I gave chase once. I apologise.'
          : `I am told I gave chase ${r.chases} times. I apologise for each.`
    return {
      issuer: 'Hotel Castel Dracula · Raport de tură',
      title: r.hard ? 'Tură fără cusur' : 'Cana a fost restituită',
      speaker: 'Vlad Țepeș · portar',
      text: r.hard
        ? `Inventory: cup, gold, one piece. Deficit: none. You are still upright after ${r.minutes} minutes on duty. ${calm} You have a future in this trade, comrade Ilie.`
        : `The cup is at the well and the oath holds. Director Pârvulescu will explain the four thousand marks in writing. The gentleman from Rotterdam got a receipt and a soup. ${calm} My house is your house. Real coffee, comrade Ilie: it was in the director’s cabinet.`,
      stamp: '+' + r.lei + ' lei',
      choices: [
        { title: 'Mă plimb prin castel', detail: 'Visit the rooms by daylight', select: () => this.visit() },
        this.bye('Ies la soare', 'Back to the courtyard'),
      ],
    }
  }
}
