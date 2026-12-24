import { direction } from '../../controller/input.ts'
import { angle, clamp, type Point } from '../../world.ts'
import { Count } from './count.ts'
import { Memory } from './memory.ts'
import {
  clear,
  flames,
  footing,
  house,
  nearest,
  nodes,
  nooks,
  plaques,
  roomOf,
  route,
  sees,
  shutters,
  walk,
  type Body,
  type Nook,
  type Plaque,
  type Room,
  type RoomId,
} from './plan.ts'
import { script, type Line } from './script.ts'

type Input = ReadonlySet<string>
export type Cue =
  | 'bell'
  | 'bats'
  | 'form'
  | 'hiss'
  | 'spotted'
  | 'power'
  | 'wind'
  | 'cloth'
  | 'paper'
  | 'latch'
  | 'shutter'
  | 'hide'
  | 'garlic'
  | 'click'
  | 'battery'
  | 'caught'
  | 'won'
  | 'step'
  | 'turn'
  | 'horn'
  | 'ignite'
  | 'blaze'
  | 'hail'
  | 'lapse'
  | 'tin'
export type Sound = Point & { cue: Cue; y: number }
export type SceneName = 'arrival' | 'blackout' | 'recall' | 'wake' | 'midnight' | 'dawn' | 'caught' | 'finale'
export const lengths: Record<SceneName, number> = {
  arrival: 9.4,
  blackout: 7.2,
  recall: 4.2,
  wake: 9.4,
  midnight: 9.8,
  dawn: 4.8,
  caught: 3.4,
  finale: 20.6,
}
/** Seconds into each scene at which he begins to change, and how long the
 * change takes at its natural pace. */
export const turnAt = { midnight: 0.7, finale: 6.4 } as const
export const turnFor = 7.6
/** The finale opens at the well and moves into the hall at this second. */
export const wellFor = 5.2

export type TaskId =
  'clock' | 'linen' | 'vent' | 'bed' | 'portrait' | 'ledger' | 'receipts' | 'crate' | 'shutters' | 'well'
type Spot = Point & { room: RoomId; yaw: number }
type Task = {
  title: string
  hint: string
  verb: string
  /** Seconds at work, and how far the work is heard. */
  time: number
  noise: number
  cue: Cue
  done?: Line
  spots: readonly Spot[]
}
const spot = (room: RoomId, x: number, z: number, yaw: number): Spot => ({ room, x, z, yaw })
const north = 0,
  south = Math.PI,
  east = -Math.PI / 2,
  west = Math.PI / 2
export const tasks: Record<TaskId, Task> = {
  clock: {
    title: 'Întoarce ceasul',
    hint: 'Climb the great stair, then the tower. Wind the clock.',
    verb: 'Wind the clock',
    time: 3.2,
    noise: 7,
    cue: 'wind',
    done: 'wound',
    spots: [spot('tower', 1.6, -29.1, north)],
  },
  linen: {
    title: 'Lenjeria curată',
    hint: 'Fetch the linen from the shelf in the cellar.',
    verb: 'Take the linen',
    time: 1.1,
    noise: 2,
    cue: 'cloth',
    spots: [spot('cellar', -20.6, -13.8, north)],
  },
  vent: {
    title: 'Răsuflătoarea',
    hint: 'Close the air vent at the east end of the cellar.',
    verb: 'Close the vent',
    time: 1.4,
    noise: 5,
    cue: 'latch',
    spots: [spot('cellar', -10.4, -4.8, east)],
  },
  bed: {
    title: 'Camera 4',
    hint: 'Take the linen upstairs and make the bed in Room 4.',
    verb: 'Make the bed',
    time: 2,
    noise: 2,
    cue: 'cloth',
    done: 'bed',
    spots: [spot('guest', -10.1, 8.2, west)],
  },
  portrait: {
    title: 'Portretul strămoșului',
    hint: 'Dust the portrait in the gallery, next to the door of Room 4.',
    verb: 'Dust the portrait',
    time: 1.6,
    noise: 1,
    cue: 'cloth',
    spots: [spot('gallery', 1.1, 10.75, west)],
  },
  ledger: {
    title: 'Registrul de inventar',
    hint: 'Search the shelves in the library. He hears running and sees light.',
    verb: 'Search the shelf',
    time: 2.4,
    noise: 2.5,
    cue: 'paper',
    done: 'ledger',
    spots: [
      spot('library', -8.4, -7.6, north),
      spot('dining', 14.2, 15.1, north),
      spot('library', -11.9, -4.6, west),
    ],
  },
  receipts: {
    title: 'Chitanța directorului',
    hint: 'Search the director’s desk, off the gallery.',
    verb: 'Search the desk',
    time: 2.4,
    noise: 2.5,
    cue: 'paper',
    done: 'receipts',
    spots: [spot('office', -7, -4.7, north), spot('guest', -11.9, 6.2, west), spot('office', -11.3, -7.5, north)],
  },
  crate: {
    title: 'Lada 1431',
    hint: 'The crypt is past the cellar, or down the passage behind the library shelves.',
    verb: 'Open crate 1431',
    time: 2.8,
    noise: 5,
    cue: 'latch',
    done: 'crate',
    spots: [
      spot('crypt', -29.4, 1.5, south),
      spot('crypt', -29.4, 1.5, south),
      spot('cellar', -14.2, -13.8, north),
    ],
  },
  shutters: {
    title: 'Deschide obloanele',
    hint: 'Open all six shutters in the great hall. Stand in the sun and he cannot touch you.',
    verb: 'Open the shutter',
    time: 1.7,
    noise: 10,
    cue: 'shutter',
    spots: shutters.map((z) => spot('hall', 15.1, z, east)),
  },
  well: {
    title: 'Cana la fântână',
    hint: 'Take the gold cup out through the vestibule and put it back at the well.',
    verb: 'Put the cup back',
    time: 0.5,
    noise: 3,
    cue: 'latch',
    spots: [spot('vestibule', -12.5, 4.7, west)],
  },
}
/** The night strikes in chapters. Each one ends when its work is done, so
 * the clock in the tower waits for the porter and not the reverse. */
type Chapter = { from: number; to: number; tasks: readonly TaskId[] }
export const chapters: readonly Chapter[] = [
  { from: 22, to: 23, tasks: ['clock'] },
  { from: 23, to: 24, tasks: ['linen', 'vent', 'bed', 'portrait'] },
  { from: 24, to: 26, tasks: ['ledger'] },
  { from: 26, to: 28, tasks: ['receipts'] },
  { from: 28, to: 30, tasks: ['crate'] },
  { from: 30, to: 31, tasks: ['shutters', 'well'] },
]
/** Batteries left about the house, as spots to pick up. */
export const cells: readonly Spot[] = [
  spot('guest', -11.9, 6.6, west),
  spot('dining', 13.2, 15.1, north),
  spot('crypt', -26.4, -8.2, east),
  spot('landing', 3.4, -9.9, north),
]
/** On a visit, these two bring 1462 back. */
export const relics: readonly Spot[] = [spot('gallery', 1.1, 10.75, west), spot('crypt', -31.5, 1.2, west)]
const speeds = { crouch: 1.25, walk: 2.35, run: 4.75 }
export const sunSlope = 0.24
const sunReach = 12.4

export class Night {
  time = 0
  readonly hero: Body & { speed: number; crouch: number } = {
    x: -10.6,
    z: 4.7,
    yaw: -Math.PI / 2,
    room: house('vestibule'),
    speed: 0,
    crouch: 0,
  }
  readonly count: Count
  yaw = -Math.PI / 2
  pitch = 0.12
  chapter: number
  /** Index of the task in hand. */
  step = 0
  /** 0 to 1 through the chapter, for the clock face. */
  progress = 0
  battery = 100
  torch = false
  /** The candle takes over once the batteries are gone. */
  candle = false
  garlic: number
  /** 1 to 0 while the string of garlic is held up. */
  charm = 0
  breath = 1
  stamina = 1
  crouching = false
  hidden?: Nook
  /** He was watching when the curtain moved. */
  witnessed = false
  /** Metres at which the last second can be heard. */
  noise = 0
  readonly open = shutters.map(() => 0)
  private cellsTaken = 0
  act?: { spot: Spot; time: number; length: number; kind: 'task' | 'cell'; index: number }
  scene?: { name: SceneName; time: number; length: number }
  caption = ''
  captionEnd = 0
  over?: 'won' | 'lost'
  /** Times he gave chase, for the report. */
  chases = 0
  /** The power is on until ten, and again by day. */
  power = true
  readonly sounds: Sound[] = []
  /** The night of 1462, while the portrait tells it. The castle waits. */
  memory?: Memory
  /** Set when an hour strikes, for the ledger. */
  struck = -1
  private seed: number
  private stepped = 0
  private lastLook = -9
  private loud = 0
  private spoken = 0
  constructor(
    readonly mode: 'shift' | 'visit',
    chapter = 0,
    /** Repeat nights: papers move, he is quicker and garlic is dear. */
    readonly hard = false,
    seed = 1431,
    readonly day = false,
    /** A visit between midnight and morning. */
    readonly late = false,
    /** Whether the portrait has told its story before. */
    public lived = false
  ) {
    this.seed = seed >>> 0 || 1
    this.count = new Count(this)
    this.chapter = clamp(Math.floor(chapter), 0, chapters.length - 1)
    this.garlic = hard ? 2 : 3
    if (mode === 'visit') {
      this.count.turn = Number(late)
      this.greet()
      if (day) this.open.fill(1)
      return
    }
    if (this.chapter === 0) this.play('arrival')
    else this.resume()
  }
  private greet() {
    this.say(this.day ? 'visitDay' : this.late ? 'visitLate' : 'visitNight', 6)
  }
  /** Seeded, so a test or a replay sees the same night twice. */
  chance() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0
    return this.seed / 4294967296
  }
  /** Start again at the last hour struck, in a quiet corner. */
  private resume() {
    const { hero, count } = this
    this.power = false
    this.torch = true
    const from: readonly [RoomId, number, number, number][] = [
      ['hall', 5.2, 9.8, west],
      ['landing', 1.6, -11.8, south],
      ['guest', -8, 8, east],
      ['library', -8.4, -6.6, south],
      ['office', -8, -3.6, south],
      ['crypt', -29.4, 0.6, north],
    ]
    const [id, x, z, yaw] = from[this.chapter]
    hero.room = house(id)
    Object.assign(hero, { x, z, yaw })
    this.yaw = yaw
    if (this.chapter < 2) return
    count.capped = false
    count.turn = 1
    this.free()
    const lead: Line[] = ['ledgerLead', 'ledger', 'receipts', 'shutters']
    this.say(lead[this.chapter - 2], 6)
    if (this.dawn) this.play('dawn')
  }
  private free() {
    const { count } = this
    const id: RoomId = this.dawn ? 'hall' : this.hero.room.id === 'dining' ? 'tower' : 'dining'
    const far = nodes.findIndex((n) => n.room.id === id)
    count.place(nodes[far].x, nodes[far].z, nodes[far].room)
    count.become('patrol')
  }

  // -- What the Count can tell ----------------------------------------------
  get dawn() {
    return this.mode === 'shift' && this.chapter === chapters.length - 1
  }
  /** His pace and his eyes sharpen towards morning. */
  get pace() {
    return (0.94 + 0.02 * this.chapter) * (this.hard ? 1.09 : 1)
  }
  get keen() {
    return (0.8 + 0.06 * this.chapter) * (this.hard ? 1.25 : 1)
  }
  /** Chance that his next leg passes near Ilie. */
  get scent() {
    return this.hard ? 0.6 : 0.42
  }
  /** Light on Ilie from the candles of the room, 0 to 1. */
  get glow() {
    const { hero } = this
    let light = 0
    for (const f of flames)
      if (f.room === hero.room.id) light = Math.max(light, 1 - Math.hypot(f.x - hero.x, f.z - hero.z) / f.reach)
    return light
  }
  /** Metres at which Ilie can be made out. */
  get visibility() {
    const { crouch } = this.hero
    const dark = 7.4 - 3.4 * crouch
    return Math.min(17, dark + 3.6 * this.glow + (this.torch ? 7 : this.candle ? 2.6 : 0))
  }
  hears(count: Body) {
    const { hero } = this
    const floor = Math.abs(footing(hero) - footing(count))
    return Math.hypot(hero.x - count.x, hero.z - count.z) + floor * 1.5 + (hero.room === count.room ? 0 : 1.5)
  }
  /** Whether Ilie could see this body from where he stands. */
  visible(b: Body) {
    return Math.hypot(b.x - this.hero.x, b.z - this.hero.z) < 22 && sees(this.hero, b)
  }
  /** In the beam of the torch, close enough to hurt. */
  beamOn(b: Body) {
    if (!this.torch || this.hidden) return false
    const dx = b.x - this.hero.x,
      dz = b.z - this.hero.z
    const d = Math.hypot(dx, dz)
    return d < 8.5 && Math.abs(angle(Math.atan2(-dx, -dz) - this.yaw)) < 0.27 && sees(this.hero, b)
  }
  drain(amount: number) {
    this.battery = Math.max(0, this.battery - amount)
  }
  /** Inside a strip of sun thrown across the hall by an open shutter. */
  sunlit(p: Point & { room: Room }) {
    if (!this.dawn || p.room.id !== 'hall') return false
    const in_ = 16 - p.x
    return shutters.some(
      (z, i) => this.open[i] > 0.6 && in_ < sunReach && Math.abs(p.z - z - sunSlope * in_) < 1.02
    )
  }
  /** He has him. Called from the chase, once a step. */
  grab() {
    const { hero, count } = this
    if (this.over || this.scene || !count.solid || this.sunlit(hero)) return
    if (this.hidden && !this.witnessed) return
    if (Math.hypot(hero.x - count.x, hero.z - count.z) > (this.hidden ? 1.5 : 0.92)) return
    if (Math.abs(footing(hero) - footing(count)) > 1.3) return
    this.act = undefined
    this.hidden = undefined
    this.torch = false
    this.play('caught')
  }

  // -- Story ----------------------------------------------------------------
  say(line: Line, seconds = 5) {
    // A shout in passing never talks over the plot.
    if (this.time < this.captionEnd - 1 && this.spoken > seconds) return
    this.caption = script[line][0]
    this.captionEnd = this.time + seconds
    this.spoken = seconds
  }
  sound(cue: Cue, at: Body = this.hero) {
    if (this.sounds.length < 24) this.sounds.push({ cue, x: at.x, z: at.z, y: footing(at) })
  }
  private play(name: SceneName) {
    this.scene = { name, time: 0, length: lengths[name] }
    this.act = undefined
    this.hero.speed = 0
    const { count, hero } = this
    const hall = house('hall')
    this.captionEnd = 0
    if (name === 'arrival') {
      Object.assign(hero, { x: -9.4, z: 4.7, yaw: -Math.PI / 2, room: house('vestibule') })
      this.say('welcome', 4.8)
    } else if (name === 'blackout') {
      this.say('power', 5.4)
    } else if (name === 'recall') {
      hero.yaw = west
      this.say('mTouch', 4)
    } else if (name === 'wake') {
      Object.assign(hero, { x: 1.35, z: 10.95, yaw: 0.9, room: house('gallery') })
      count.place(0.85, 9.55, house('gallery'), -2.5)
      count.become('still')
      this.say('mWake1', 4.4)
    } else if (name === 'midnight') {
      count.place(5.2, 11, hall, 0)
      count.become('still')
      this.sound('bell')
      this.say('midnight1', 4.4)
    } else if (name === 'caught') {
      count.yaw = Math.atan2(count.x - hero.x, count.z - hero.z)
      hero.yaw = angle(count.yaw + Math.PI)
      count.become('still')
      this.sound('caught')
      this.say('caught', 3.4)
    } else if (name === 'dawn') {
      this.sound('bell')
      this.say('shutters', 5.6)
    } else {
      count.place(5.4, 1.4, hall, -Math.PI / 2)
      count.become('still')
      count.shield = 1
      hero.room = hall
      Object.assign(hero, { x: 11.6, z: 3.9, yaw: west })
      this.torch = false
      this.sound('won')
      this.say('dawn1', 4.8)
    }
  }
  /** Lines and moves at their moment in the scene, then what follows it. */
  private perform(dt: number) {
    const s = this.scene!
    const { count, hero } = this
    const before = s.time
    s.time += dt
    const at = (t: number) => before < t && s.time >= t
    if (s.name === 'arrival') {
      hero.speed = s.time < 3.4 ? 1.75 : 0
      if (s.time < 3.4) hero.x = -9.4 + 1.75 * s.time
      else if (before < 3.4) Object.assign(hero, { x: 4.9, z: 9.8, yaw: west, room: house('hall') })
      if (at(4.8)) this.say('register', 5)
    } else if (s.name === 'blackout') {
      if (at(0.5)) {
        this.power = false
        this.sound('power')
      }
      if (at(3.4)) {
        this.torch = true
        this.sound('click')
      }
      if (at(5.4)) this.say('clock', 5.4)
    } else if (s.name === 'midnight') {
      if (at(1.7) || at(3.4)) this.sound('bell')
      if (at(turnAt.midnight)) this.sound('turn', count)
      if (at(4.6)) this.say('midnight2', 5)
      if (at(3)) count.capped = false
      count.turn = clamp((s.time - turnAt.midnight) / turnFor, 0, 1)
      if (at(8.5)) this.sound('bats', count)
      if (s.time > 8.5) count.scatter = Math.min(1, count.scatter + dt * 1.1)
    } else if (s.name === 'wake') {
      if (at(4.6)) this.say('mWake2', 4.6)
    } else if (s.name === 'finale') {
      if (at(1.6)) this.sound('bell')
      if (at(wellFor + 0.3)) this.say('dawn2', 4.6)
      if (at(turnAt.finale)) this.sound('turn', count)
      if (at(14.4)) this.say('dawn3', 6)
      if (s.time > wellFor + 0.6) count.shield = Math.max(0, count.shield - dt)
      count.turn = 1 - clamp((s.time - turnAt.finale) / turnFor, 0, 1)
    } else if (s.name === 'caught') {
      count.shield = Math.min(1, Math.max(0, s.time - 1.3) * 1.5)
    }
    if (s.time < s.length) return
    this.scene = undefined
    if (s.name === 'arrival') {
      hero.room = house('hall')
      Object.assign(hero, { x: 5.2, z: 9.8, yaw: west })
      this.yaw = west
      count.place(1.3, 10, house('hall'), -Math.PI / 2)
      this.play('blackout')
    } else if (s.name === 'blackout') {
      // Clear of the piano, with room to look at the desk.
      hero.z = 10.9
    } else if (s.name === 'recall') this.memory = new Memory(this.lived)
    else if (s.name === 'wake') {
      count.become('porter')
      this.yaw = east
    } else if (s.name === 'midnight') {
      count.scatter = count.turn = 1
      this.free()
      this.say('ledgerLead', 6.4)
    } else if (s.name === 'caught') this.over = 'lost'
    else if (s.name === 'finale') this.over = 'won'
  }
  /** Out of the frame and back into 1989. */
  private wake() {
    this.memory = undefined
    this.lived = true
    this.captionEnd = 0
    if (this.mode === 'shift') this.play('wake')
    else this.say('mBack', 5)
  }
  /** The hour strikes: the next chapter, and somewhere to retry from. */
  private strike() {
    this.chapter++
    this.step = 0
    this.progress = 0
    this.struck = this.chapter
    this.sound('bell')
    if (this.chapter === 1) this.say('linen', 6)
    else if (this.chapter === 2) this.play('midnight')
    else if (this.dawn) {
      this.free()
      this.play('dawn')
    }
  }
  /** Minutes past noon of the working day, so midnight does not wrap. */
  get minutes() {
    if (this.mode === 'visit') return this.day ? 34 * 60 : this.late ? 24 * 60 + 40 : 21 * 60 + 40
    if (this.scene?.name === 'arrival') return 21 * 60 + 52
    const { from, to } = chapters[this.chapter]
    return Math.floor((from + (to - from) * Math.min(0.99, this.progress)) * 60)
  }
  get clock() {
    const n = this.minutes
    return String(Math.floor(n / 60) % 24).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0')
  }
  /** The work of this hour. On a repeat night the portrait keeps quiet. */
  get duties(): readonly TaskId[] {
    const all = chapters[this.chapter].tasks
    return this.hard ? all.filter((id) => id !== 'portrait') : all
  }
  get task(): TaskId | undefined {
    return this.mode === 'shift' && !this.over ? this.duties[this.step] : undefined
  }
  /** The spots of the task in hand. Papers move about on a repeat night. */
  get goals(): readonly Spot[] {
    const id = this.task
    if (!id) return []
    const { spots } = tasks[id]
    if (id === 'shutters') return spots.filter((_, i) => this.open[i] < 1)
    if (spots.length === 1) return spots
    return [spots[this.hard ? 1 + (this.chapter % 2) : 0]]
  }
  get room() {
    return this.hero.room
  }

  // -- Doing things ---------------------------------------------------------
  private near(p: Spot | Nook, r = 1.3) {
    const { hero } = this
    const same = p.room === hero.room.id
    return same && Math.hypot(p.x - hero.x, p.z - hero.z) < r
  }
  private get target() {
    return this.goals.find((s) => this.near(s, 1.45))
  }
  get nook() {
    return nooks.find((n) => this.near(n, 1.2))
  }
  private get cell() {
    return cells.findIndex((c, i) => !(this.cellsTaken & (1 << i)) && this.near(c, 1.1))
  }
  private get relic() {
    return this.mode === 'visit' ? relics.find((s) => this.near(s, 1.3)) : undefined
  }
  /** A museum card within reading distance. */
  get plaque(): Plaque | undefined {
    const { hero } = this
    return plaques.find((p) => p.room === hero.room.id && Math.hypot(p.x - hero.x, p.z - hero.z) < 1.15)
  }
  cellLeft(i: number) {
    return !(this.cellsTaken & (1 << i))
  }
  get leaving() {
    return this.mode === 'visit' && this.hero.room.id === 'vestibule' && this.hero.x < -11.2
  }
  get atDesk() {
    const { hero, count } = this
    return this.mode === 'visit' && hero.room === count.room && Math.hypot(hero.x - count.x, hero.z - count.z) < 3
  }
  /** What E does here, if anything. */
  get prompt() {
    if (this.scene || this.over || this.act) return ''
    if (this.hidden) return 'Step out'
    if (this.target && this.task) return tasks[this.task].verb
    if (this.leaving) return 'Out to the courtyard'
    if (this.cell >= 0) return 'Take the batteries'
    if (this.nook && this.mode === 'shift') return this.nook.name
    if (this.relic) return this.relic.room === 'crypt' ? 'Touch the slab' : 'Touch the portrait'
    if (this.plaque && this.count.mood !== 'chase') return 'Read the plaque'
    if (this.atDesk) return this.late ? 'Talk to the Count' : 'Talk to Vlad'
    return ''
  }
  private begin(spot: Spot, length: number, kind: 'task' | 'cell', index: number) {
    this.act = { spot, time: 0, length, kind, index }
    this.hero.yaw = spot.yaw
    this.hero.speed = 0
    if (kind === 'task' && this.task) this.sound(tasks[this.task].cue)
  }
  use() {
    if (this.scene || this.over || this.act) return
    if (this.hidden) {
      const { hidden } = this
      this.hidden = undefined
      this.witnessed = false
      this.sound('hide')
      Object.assign(this.hero, { x: hidden.x, z: hidden.z })
      return
    }
    const goal = this.target
    if (goal && this.task) {
      const { time } = tasks[this.task]
      const index = this.task === 'shutters' ? shutters.findIndex((z) => z === goal.z) : 0
      return this.begin(goal, time, 'task', index)
    }
    const cell = this.cell
    if (cell >= 0) return this.begin(cells[cell], 0.4, 'cell', cell)
    const nook = this.mode === 'shift' ? this.nook : undefined
    if (nook) {
      const { count, hero } = this
      this.hidden = nook
      this.breath = 1
      this.witnessed = count.mood === 'chase' && count.watching
      Object.assign(hero, { x: nook.x, z: nook.z, yaw: nook.yaw, speed: 0 })
      this.yaw = angle(nook.out)
      this.pitch = 0.04
      this.sound('hide')
      return
    }
    const { relic, plaque } = this
    if (relic) {
      this.hero.yaw = relic.yaw
      this.play('recall')
    } else if (plaque && this.count.mood !== 'chase') this.say(plaque.line, 6.5)
    else if (this.atDesk) this.greet()
  }
  private finish() {
    const { kind, index } = this.act!
    this.act = undefined
    if (kind === 'cell') {
      this.cellsTaken |= 1 << index
      this.battery = Math.min(100, this.battery + 55)
      this.candle = false
      this.torch = true
      this.sound('battery')
      return this.say('battery', 4)
    }
    const id = this.task
    if (!id) return
    if (id === 'shutters') {
      this.open[index] = 1
      if (this.open.some((o) => o < 1)) return
      this.step++
      // The whole hall is alight, and for a moment he sees nothing else.
      this.count.repel('sun', 'sun')
      this.say('well', 6)
      return
    }
    if (id === 'well') return this.play('finale')
    if (id === 'portrait') {
      this.step++
      this.progress = Math.max(this.progress, 0.72)
      return this.play('recall')
    }
    const { done } = tasks[id]
    if (done) this.say(done, 6.4)
    this.step++
    if (id === 'linen') this.say('bolt', 5.4)
    if (this.step >= this.duties.length) this.progress = Math.max(this.progress, 0.72)
  }
  light() {
    if (this.scene || this.over || this.hidden) return
    if (this.battery > 0) {
      this.torch = !this.torch
      this.candle = false
    } else this.candle = !this.candle
    this.sound('click')
  }
  /** Hold up a string of garlic. It works at arm’s length and a bit more. */
  ward() {
    if (this.scene || this.over || this.hidden || this.charm > 0 || !this.garlic || this.mode === 'visit') return
    const { hero, count } = this
    this.garlic--
    this.charm = 1
    this.sound('garlic')
    const near = Math.hypot(hero.x - count.x, hero.z - count.z) < 5.6
    if (near && count.solid && (sees(hero, count) || sees(count, hero))) count.repel('garlic', 'garlic')
  }
  skip() {
    const s = this.scene
    if (!s || s.name === 'caught' || s.time < 0.5) return
    // Let every beat land, so nothing said later depends on patience.
    while (this.scene === s) this.perform(0.1)
  }
  turn(yaw: number, pitch: number) {
    this.yaw = angle(this.yaw + yaw)
    // A gap in the cloth only shows so much.
    if (this.hidden) this.yaw = angle(this.hidden.out + clamp(angle(this.yaw - this.hidden.out), -0.9, 0.9))
    this.pitch = clamp(this.pitch + pitch, -0.62, 0.86)
    this.lastLook = this.time
  }

  // -- Clockwork ------------------------------------------------------------
  tick(keys: Input, dt: number) {
    const { memory } = this
    if (memory) {
      memory.tick(keys, dt)
      if (memory.over) this.wake()
      return
    }
    this.time += dt
    if (this.over) return
    if (this.time > this.captionEnd) this.caption = ''
    this.charm = Math.max(0, this.charm - dt * 0.6)
    if (this.scene) return this.perform(dt)
    this.move(keys, dt)
    this.burn(dt)
    this.work(dt)
    if (this.scene) return
    this.hide(keys, dt)
    this.count.update(dt)
    if (this.mode === 'shift' && !this.scene) this.pass(dt)
  }
  private pass(dt: number) {
    if (this.dawn) {
      this.progress = Math.min(0.98, this.progress + dt / 130)
      return
    }
    const done = this.step >= this.duties.length
    // Left alone, the hand creeps up to five to and waits there.
    this.progress += done ? dt / 5.5 : dt * Math.max(0, 0.92 - this.progress) * 0.021
    if (done && this.progress >= 1 && this.hero.speed >= 0) this.strike()
  }
  private move(keys: Input, dt: number) {
    const { hero } = this
    const turnRate = dt * 2.3
    const left = Number(keys.has('ArrowLeft')) - Number(keys.has('ArrowRight'))
    const up = Number(keys.has('ArrowDown')) - Number(keys.has('ArrowUp'))
    if (left || up) this.turn(left * turnRate, up * turnRate * 0.6)
    const { x, z } = direction(keys)
    const size = Math.min(1, Math.hypot(x, z))
    if (this.act && size > 0.4) this.act = undefined
    if (this.hidden || this.act || size < 0.02) {
      hero.speed = Math.max(0, hero.speed - dt * 18)
      this.stamina = Math.min(1, this.stamina + dt * 0.15)
      hero.crouch += ((this.crouching || (this.hidden ? 1 : 0) ? 1 : 0) - hero.crouch) * Math.min(1, dt * 9)
      this.hush(0, dt)
      return
    }
    const run = keys.has('ShiftLeft') && !this.crouching && this.stamina > 0.02
    this.stamina = clamp(this.stamina + dt * (run ? -0.155 : 0.12), 0, 1)
    // Out of breath: he has to walk it off before the next sprint.
    if (run && this.stamina <= 0.02) this.stamina = -0.25
    const rate = this.crouching ? speeds.crouch : run ? speeds.run : speeds.walk
    const s = Math.sin(this.yaw),
      c = Math.cos(this.yaw)
    const dx = (x * c - z * s) / (Math.hypot(x, z) || 1),
      dz = (-x * s - z * c) / (Math.hypot(x, z) || 1)
    hero.speed += (rate * size - hero.speed) * Math.min(1, dt * 9)
    const far = walk(hero, dx * hero.speed * dt, dz * hero.speed * dt)
    if (far < hero.speed * dt * 0.2) hero.speed *= 0.6
    const to = Math.atan2(-dx, -dz)
    hero.yaw += clamp(angle(to - hero.yaw), -dt * 11, dt * 11)
    // With nothing but a keyboard the view drifts round behind him.
    if (this.time - this.lastLook > 2.2 && z > 0.2)
      this.yaw += clamp(angle(hero.yaw - this.yaw), -1, 1) * dt * 1.25
    hero.crouch += ((this.crouching ? 1 : 0) - hero.crouch) * Math.min(1, dt * 9)
    this.hush(hero.speed > 3.3 ? 12.5 : this.crouching ? 1.3 : 4.4 * size, dt)
    this.stepped += far
    if (this.stepped > (hero.speed > 3.3 ? 1.5 : 0.8)) {
      this.stepped = 0
      this.sound('step')
    }
  }
  private hush(walking: number, dt: number) {
    const work = this.act?.kind === 'task' && this.task ? tasks[this.task].noise : 0
    this.loud = Math.max(walking, work, this.loud - dt * 14)
    this.noise = this.loud < 0.3 ? 0 : this.loud
  }
  private burn(dt: number) {
    if (this.torch) {
      this.battery = Math.max(0, this.battery - dt * (this.hard ? 1.05 : 0.82))
      if (!this.battery) {
        this.torch = false
        this.candle = true
        this.say('dark', 5)
      }
    }
  }
  private work(dt: number) {
    const { act } = this
    if (!act) return
    act.time += dt
    if (act.kind === 'task' && this.task === 'shutters')
      this.open[act.index] = Math.max(this.open[act.index], Math.min(0.55, (act.time / act.length) * 0.55))
    if (act.time >= act.length) this.finish()
  }
  /** Behind the curtain he passes by, unless he hears breathing. */
  private hide(keys: Input, dt: number) {
    if (!this.hidden) {
      this.breath = Math.min(1, this.breath + dt * 0.3)
      return
    }
    const { count, hero } = this
    const holding = keys.has('Space') && this.breath > 0
    this.breath = clamp(this.breath + dt * (holding ? -0.17 : 0.24), 0, 1)
    if (!count.hungry || !count.solid || count.mood === 'recoil') return
    const d = Math.hypot(hero.x - count.x, hero.z - count.z)
    if (d > 2.7 || count.room !== hero.room || (holding && this.breath > 0)) return
    count.alarm = Math.min(1, count.alarm + dt * 0.75)
    if (count.alarm < 1) return
    this.witnessed = true
    count.trace.x = hero.x
    count.trace.z = hero.z
    count.trace.room = hero.room
    count.become('chase')
    this.grab()
  }
  /** Danger for the heartbeat, the picture and the score. */
  get dread() {
    const { count, hero } = this
    if (!count.hungry || this.scene?.name === 'finale') return 0
    const d = Math.hypot(hero.x - count.x, hero.z - count.z) + 2.4 * Math.abs(footing(hero) - footing(count))
    const near = clamp(1 - (d - 1.5) / 15, 0, 1)
    return clamp(near * (count.mood === 'chase' ? 1 : 0.62) + count.alarm * 0.25, 0, 1)
  }
  private readonly path: number[] = []
  private guided = -9
  private lead: Point & { y: number } = { x: 0, z: 0, y: 0 }
  /** The next doorway, stair or corner on the way to the work in hand. */
  get guide(): (Point & { y: number; last: boolean; far: number }) | undefined {
    const { goals, hero } = this
    if (!goals.length || this.scene) return
    let goal = goals[0]
    for (const g of goals)
      if (Math.hypot(g.x - hero.x, g.z - hero.z) < Math.hypot(goal.x - hero.x, goal.z - hero.z)) goal = g
    const room = roomOf.get(goal.room)!
    const end = { x: goal.x, z: goal.z, y: footing({ ...goal, room }) }
    const straight = Math.hypot(goal.x - hero.x, goal.z - hero.z)
    if (room === hero.room || clear(hero, { ...goal, room })) return { ...end, last: true, far: straight }
    if (this.time - this.guided > 0.3) {
      this.guided = this.time
      route(nearest(hero), nearest({ ...goal, room }), this.path)
      const first = nodes[this.path[0]]
      let i = first && this.path.length > 1 && Math.hypot(first.x - hero.x, first.z - hero.z) < 0.6 ? 1 : 0
      while (i + 1 < this.path.length && clear(hero, nodes[this.path[i + 1]])) i++
      const n = nodes[this.path[i]]
      if (n) this.lead = { x: n.x, z: n.z, y: footing({ ...n, yaw: 0 }) }
    }
    let far = straight
    if (this.path.length) {
      far = 0
      for (let i = 1; i < this.path.length; i++) {
        const a = nodes[this.path[i - 1]],
          b = nodes[this.path[i]]
        far += Math.hypot(a.x - b.x, a.z - b.z)
      }
    }
    return { ...this.lead, last: false, far }
  }
}
