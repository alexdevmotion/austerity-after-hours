import { direction } from '../../controller/input.ts'
import { angle, clamp, type Point } from '../../world.ts'
import type { Cue } from './night.ts'
import { script, type Line } from './script.ts'

/** What the portrait remembers: one night of 1462, in three acts. The camp
 * and the wall have frames of their own, the hall shares the frame of the
 * house. +X east, +Z south, metres. */
export type ActId = 'camp' | 'wall' | 'hall'
export const acts: readonly ActId[] = ['camp', 'wall', 'hall']
export type MemoryScene = 'open' | 'lapse' | 'raid' | 'talk' | 'oath' | 'well'
export const memoryLengths: Record<MemoryScene, number> = {
  open: 7.4,
  lapse: 2.6,
  raid: 7.2,
  talk: 16,
  oath: 17,
  well: 9.4,
}
/** Second of the oath at which he lifts the cup, and of the well at which
 * five centuries pass between two frames. */
export const oathAt = 4.6
export const cutAt = 4.8

type Disc = Point & { r: number }
/** `low` stops the feet and hides only somebody who crouches. */
type Block = Point & { w: number; d: number; low?: boolean }
type Ground = { x0: number; z0: number; x1: number; z1: number; discs: readonly Disc[]; blocks: readonly Block[] }

export type Tent = Disc & { h: number; tone: 0 | 1 | 2 }
const tent = (x: number, z: number, r: number, h: number, tone: Tent['tone']): Tent => ({ x, z, r, h, tone })
export const pavilion = tent(0, -11, 4.4, 6.2, 2)
export const tents: readonly Tent[] = [
  tent(-14.5, 15.6, 2.7, 3.7, 0),
  tent(-6.4, 16, 2.2, 3.1, 1),
  tent(6.6, 15.6, 2.4, 3.3, 0),
  tent(15.4, 14.2, 2.8, 3.8, 1),
  tent(-21, 3.4, 2.5, 3.4, 1),
  tent(-8, 4.6, 2.4, 3.3, 0),
  tent(8.6, 4.8, 2.6, 3.6, 1),
  tent(20.4, 5, 2.6, 3.5, 0),
  tent(-13, -7.6, 2.8, 3.8, 0),
  tent(12, -11, 2.6, 3.6, 0),
  tent(-21.4, -13, 2.4, 3.3, 1),
  tent(21.4, -13.6, 2.4, 3.3, 1),
  pavilion,
]
export const wagons: readonly (Block & { yaw: number })[] = [
  { x: 16.4, z: -3, w: 3.8, d: 1.9, yaw: 0, low: true },
  { x: -2.7, z: 10.2, w: 3.4, d: 1.7, yaw: 0, low: true },
  { x: 2.9, z: -2.2, w: 1.7, d: 3.4, yaw: Math.PI / 2, low: true },
  { x: -18.6, z: -3.4, w: 3.4, d: 1.7, yaw: 0, low: true },
]
/** The one fire they lit themselves. */
export const hearth = { x: 0.4, z: 4.6, r: 0.8 } as const
/** Things to set alight: where they burn and where to stand. */
export type Store = Disc & { at: Point; name: string }
export const stores: readonly Store[] = [
  { x: -15.2, z: 7.6, r: 1.7, at: { x: -13.4, z: 9.4 }, name: 'fodder' },
  { x: 16.4, z: -3, r: 1.9, at: { x: 13.5, z: -2 }, name: 'wagons' },
  { x: pavilion.x, z: pavilion.z, r: pavilion.r, at: { x: 0, z: -5.7 }, name: 'pavilion' },
]
export const entry = { x: 0, z: 22.6, yaw: 0 } as const
export const exit = { x: -8.6, z: -21.6 } as const
/** The wall-walk stands over the camp, at this point of its frame. */
export const rampart = { x: 0, y: 11, z: -40 } as const
export const captain = { x: 1.3, z: 0.5 } as const
const wallDoor = { x: 9.2, z: -0.2 } as const
export const boyars: readonly (Point & { yaw: number })[] = [-0.4, 1.4, 3.2].flatMap((z) => [
  { x: 7.75, z, yaw: -Math.PI / 2 },
  { x: 10.65, z, yaw: Math.PI / 2 },
])
/** Head of the table, facing down the hall. */
export const oathSpot = { x: 9.2, z: -2.7, yaw: Math.PI } as const
export const table = { x: 9.2, z: 1.2, w: 1.5, d: 5.4 } as const

const grounds: Record<ActId, Ground> = {
  camp: {
    x0: -24.5,
    z0: -23.4,
    x1: 24.5,
    z1: 23.6,
    discs: [...tents, { x: stores[0].x, z: stores[0].z, r: stores[0].r }, hearth],
    blocks: wagons,
  },
  wall: { x0: -9.6, z0: -0.8, x1: 9.6, z1: 0.75, discs: [{ ...captain, r: 0.34 }], blocks: [] },
  hall: {
    x0: 0.4,
    z0: -9.2,
    x1: 15.6,
    z1: 12.6,
    discs: boyars.map(({ x, z }) => ({ x, z, r: 0.34 })),
    blocks: [
      table,
      { x: 0.45, z: -1, w: 0.9, d: 3.6 },
      ...[-8.7, -4.2, 2.2, 7.2, 12.5].map((z) => ({ x: 3.1, z, w: 0.56, d: 0.56 })),
    ],
  },
}
const body = 0.34
const free = (g: Ground, x: number, z: number, m = body) => {
  if (x < g.x0 || x > g.x1 || z < g.z0 || z > g.z1) return false
  for (const d of g.discs) if ((x - d.x) ** 2 + (z - d.z) ** 2 < (d.r + m) ** 2) return false
  for (const b of g.blocks) if (Math.abs(x - b.x) < b.w / 2 + m && Math.abs(z - b.z) < b.d / 2 + m) return false
  return true
}
export const standable = (act: ActId, x: number, z: number, m = body) => free(grounds[act], x, z, m)
/** Walk, sliding round tents and along everything else. */
function slide(g: Ground, p: Point, dx: number, dz: number) {
  const { x, z } = p
  p.x = clamp(p.x + dx, g.x0, g.x1)
  p.z = clamp(p.z + dz, g.z0, g.z1)
  for (const d of g.discs) {
    const u = p.x - d.x,
      v = p.z - d.z,
      far = Math.hypot(u, v),
      r = d.r + body
    if (far >= r) continue
    p.x = d.x + (u / (far || 1)) * r
    p.z = d.z + (v / (far || 1)) * r
  }
  for (const b of g.blocks) {
    const u = p.x - b.x,
      v = p.z - b.z
    const ox = b.w / 2 + body - Math.abs(u),
      oz = b.d / 2 + body - Math.abs(v)
    if (ox <= 0 || oz <= 0) continue
    if (ox < oz) p.x = b.x + Math.sign(u || 1) * (b.w / 2 + body)
    else p.z = b.z + Math.sign(v || 1) * (b.d / 2 + body)
  }
  p.x = clamp(p.x, g.x0, g.x1)
  p.z = clamp(p.z, g.z0, g.z1)
  // Pushed out of one thing and into the next: stay put.
  if (!free(g, p.x, p.z, body - 0.02)) {
    p.x = x
    p.z = z
  }
  return Math.hypot(p.x - x, p.z - z)
}
/** Whether canvas, straw or a wagon stands between two people. */
function screened(a: Point, b: Point, low: boolean) {
  const dx = b.x - a.x,
    dz = b.z - a.z,
    n = Math.ceil(Math.hypot(dx, dz) / 0.35)
  const { discs, blocks } = grounds.camp
  for (let i = 1; i < n; i++) {
    const x = a.x + (dx * i) / n,
      z = a.z + (dz * i) / n
    for (const d of discs) if (d.r > 1 && (x - d.x) ** 2 + (z - d.z) ** 2 < d.r ** 2) return true
    for (const w of blocks)
      if ((low || !w.low) && Math.abs(x - w.x) < w.w / 2 && Math.abs(z - w.z) < w.d / 2) return true
  }
  return false
}

/** walk: on his round. look: he heard something. ask: he calls out and waits
 * for an answer. calm: he got one. fire: off to a burning store. flee: the
 * riders are in, and nobody has time for one man on foot. */
export type GuardMood = 'walk' | 'look' | 'ask' | 'calm' | 'chase' | 'fire' | 'flee'
export type Guard = Point & {
  yaw: number
  speed: number
  mood: GuardMood
  since: number
  alert: number
  /** He has been answered once, and will not be told twice. */
  told: boolean
  to: Point
  leg: number
  aside: number
}
export const rounds: readonly (readonly [number, number][])[] = [
  [
    [-20, 11],
    [-6.4, 11.6],
  ],
  [
    [5, 10.6],
    [19.6, 9.8],
  ],
  [
    [-4.4, 0.6],
    [5.2, 1],
    [5.6, 7.6],
    [-4.2, 7.4],
  ],
  [
    [9.2, -0.6],
    [21.4, 0.4],
  ],
  [
    [-6.4, -5],
    [6.4, -5],
  ],
]
const paces: Record<GuardMood, number> = {
  walk: 1.15,
  look: 1.7,
  ask: 0,
  calm: 0.9,
  chase: 3.5,
  fire: 3.1,
  flee: 4,
}
const speeds = { crouch: 1.5, walk: 2.6, run: 5 }
const turn = (from: number, to: number, rate: number) => from + clamp(angle(to - from), -rate, rate)

export class Memory {
  time = 0
  act: ActId = 'camp'
  scene?: { name: MemoryScene; time: number; length: number }
  /** `left` is a walk back through the frame before the end. */
  over?: 'told' | 'left'
  readonly hero = { x: entry.x, z: entry.z, yaw: entry.yaw as number, speed: 0, crouch: 0 }
  yaw = 0
  pitch = 0.1
  crouching = false
  /** Held high it shows the way, to everybody. */
  torch = false
  /** 0 cold, then 0 to 1 as it takes. */
  readonly fires = stores.map(() => 0)
  /** Stores lit so far. The next one is the work in hand. */
  lit = 0
  /** The three fires were a signal, and the riders have seen them. */
  raid = false
  readonly guards: Guard[] = rounds.map(([[x, z]]) => ({
    x,
    z,
    yaw: 0,
    speed: 0,
    mood: 'walk',
    since: 0,
    alert: 0,
    told: false,
    to: { x, z },
    leg: 0,
    aside: 0,
  }))
  work?: { time: number; length: number }
  /** Times the night went differently from how he remembers it. */
  lapses = 0
  noise = 0
  caption = ''
  captionEnd = 0
  readonly sounds: (Point & { cue: Cue; y: number })[] = []
  private lastLook = -9
  private stepped = 0
  private grace = 0
  private talked = false
  private mark: Point & { yaw: number } = entry
  constructor(
    /** Seen before: the way out is open from the first second. */
    readonly lived = false
  ) {
    this.play('open')
  }

  // -- Telling it -----------------------------------------------------------
  say(line: Line, seconds = 5) {
    this.caption = script[line][0]
    this.captionEnd = this.time + seconds
  }
  sound(cue: Cue, at: Point = this.hero) {
    if (this.sounds.length < 24) this.sounds.push({ cue, x: at.x, z: at.z, y: 0 })
  }
  private play(name: MemoryScene) {
    this.scene = { name, time: 0, length: memoryLengths[name] }
    this.work = undefined
    this.hero.speed = 0
    this.captionEnd = 0
    const { hero } = this
    if (name === 'open') this.say('m1462', 3.4)
    else if (name === 'lapse') {
      this.lapses++
      this.sound('lapse')
      this.say((['mLapse1', 'mLapse2', 'mLapse3'] as const)[(this.lapses - 1) % 3], 2.6)
    } else if (name === 'raid') {
      this.sound('horn')
      this.say('mRaid', 3.6)
      for (const g of this.guards) this.become(g, 'flee')
    } else if (name === 'talk') {
      this.talked = true
      Object.assign(hero, { x: -0.1, z: 0.3, yaw: -2.5 })
      this.say('mWall1', 4.4)
    } else if (name === 'oath') {
      Object.assign(hero, oathSpot)
      this.say('mOath1', 4.4)
    } else {
      this.sound('bell')
      this.say('mWell1', 4.6)
    }
  }
  /** Every change of a scene happens in here, so skipping one loses none. */
  private perform(dt: number) {
    const s = this.scene!
    const { hero } = this
    const before = s.time
    s.time += dt
    const at = (t: number) => before < t && s.time >= t
    if (s.name === 'open') {
      if (at(3.5)) this.say('mCamp', 5.6)
      hero.crouch = clamp(s.time / 2 - 1, 0, 1)
    } else if (s.name === 'raid') {
      if (at(3.8)) this.say('mVizier', 5.2)
    } else if (s.name === 'talk') {
      if (at(4.5)) this.say('mWall2', 5.2)
      if (at(9.8)) this.say('mWall3', 6)
    } else if (s.name === 'oath') {
      if (at(oathAt)) this.say('mOath2', 5.6)
      if (at(10.4)) this.say('mOath3', 4)
      if (at(14.2)) this.say('mOath4', 2.6)
      if (at(6.4) || at(10.6) || at(14.4)) this.sound('bell')
    } else if (s.name === 'well') {
      if (at(cutAt)) {
        this.sound('tin')
        this.say('mWell2', 4.2)
      }
    }
    if (s.time < s.length) return
    this.scene = undefined
    if (s.name === 'open') {
      this.crouching = true
      hero.crouch = 1
      this.grace = 1.5
    } else if (s.name === 'lapse') this.again()
    else if (s.name === 'raid') {
      this.raid = true
      this.crouching = false
    } else if (s.name === 'oath') this.play('well')
    else if (s.name === 'well') this.over = 'told'
  }
  skip() {
    const s = this.scene
    if (!s || s.name === 'lapse' || s.time < 0.5) return
    while (this.scene === s) this.perform(0.1)
  }
  /** Back through the frame. Only for somebody who knows how it ends. */
  leave() {
    if (this.lived) this.over = 'left'
    return this.lived
  }
  private enter(act: ActId) {
    this.act = act
    this.torch = this.crouching = false
    const { hero } = this
    if (act === 'wall') Object.assign(hero, { x: -6.9, z: -0.1, yaw: -Math.PI / 2 })
    else {
      Object.assign(hero, { x: 3.5, z: 4.7, yaw: -Math.PI / 2 })
      this.say('mHall', 4)
      this.sound('latch')
    }
    hero.speed = hero.crouch = 0
    this.yaw = hero.yaw
    this.pitch = act === 'wall' ? 0.02 : 0.1
  }
  /** From the last fire, with everybody back where they were. */
  private again() {
    const { hero, mark } = this
    Object.assign(hero, { x: mark.x, z: mark.z, yaw: mark.yaw, speed: 0, crouch: 1 })
    this.yaw = mark.yaw
    this.crouching = true
    this.torch = false
    this.grace = 2.5
    this.guards.forEach((g, i) => {
      const [[x, z]] = rounds[i]
      Object.assign(g, { x, z, leg: 0, alert: 0, speed: 0, mood: 'walk', since: 0 })
    })
  }

  // -- Work -----------------------------------------------------------------
  /** Where the work in hand is done. */
  get goal(): Point {
    if (this.act === 'wall') return this.talked ? wallDoor : captain
    if (this.act === 'hall') return oathSpot
    return this.lit < stores.length ? stores[this.lit].at : exit
  }
  private near(p: Point, r: number) {
    return Math.hypot(p.x - this.hero.x, p.z - this.hero.z) < r
  }
  get asked() {
    return this.guards.find((g) => g.mood === 'ask')
  }
  get prompt() {
    if (this.scene || this.over || this.work) return ''
    if (this.act === 'camp') {
      if (this.asked) return 'Answer in Turkish'
      return this.lit < stores.length && this.near(this.goal, 1.5) ? 'Set it alight' : ''
    }
    if (!this.near(this.goal, 1.6)) return ''
    return this.act === 'hall' ? 'Raise the cup' : this.talked ? 'Down to the great hall' : ''
  }
  use() {
    if (this.scene || this.over || this.work) return
    const { asked } = this
    if (asked) {
      asked.told = true
      this.become(asked, 'calm')
      asked.alert = 0
      this.say('mAnswer', 2.6)
      return
    }
    if (!this.prompt) return
    if (this.act === 'wall') this.enter('hall')
    else if (this.act === 'hall') this.play('oath')
    else {
      const s = stores[this.lit]
      this.work = { time: 0, length: 1.6 }
      this.hero.speed = 0
      this.hero.yaw = Math.atan2(this.hero.x - s.x, this.hero.z - s.z)
      this.sound('ignite')
    }
  }
  private kindle() {
    const s = stores[this.lit]
    this.work = undefined
    this.fires[this.lit++] = 0.02
    this.torch = false
    this.mark = { ...s.at, yaw: angle(Math.atan2(s.at.x - s.x, s.at.z - s.z) + Math.PI) }
    this.sound('blaze', s)
    if (this.lit === stores.length) return this.play('raid')
    this.say(this.lit === 1 ? 'mFire1' : 'mFire2', 4.4)
    // Everybody within earshot runs for water, and one stays on his post.
    const close = [...this.guards].sort(
      (a, b) => Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(b.x - s.x, b.z - s.z)
    )
    for (const g of close.slice(0, 3)) {
      this.become(g, 'fire')
      g.to.x = s.x
      g.to.z = s.z
    }
  }
  light() {
    if (this.scene || this.over || this.act !== 'camp') return
    this.torch = !this.torch
    this.sound('ignite')
  }
  look(yaw: number, pitch: number) {
    this.yaw = angle(this.yaw + yaw)
    this.pitch = clamp(this.pitch + pitch, -0.5, 0.7)
    this.lastLook = this.time
  }

  // -- Sentries -------------------------------------------------------------
  private become(g: Guard, mood: GuardMood) {
    if (g.mood === mood) return
    g.mood = mood
    g.since = 0
  }
  /** After a few lapses the sentries are half asleep. */
  private get ease() {
    return Math.min(1, this.lapses / 4)
  }
  /** Metres at which he can be made out. */
  get visibility() {
    const { hero } = this
    let light = this.torch || this.work ? 4.6 : 0
    if (Math.hypot(hero.x - hearth.x, hero.z - hearth.z) < 6) light += 1.6
    this.fires.forEach((f, i) => {
      if (f && Math.hypot(hero.x - stores[i].x, hero.z - stores[i].z) < 8) light += 1.4
    })
    return (8.6 - 4 * hero.crouch + light) * (1 - 0.4 * this.ease)
  }
  private watch(g: Guard, i: number, dt: number) {
    const { hero } = this
    g.since += dt
    const dx = hero.x - g.x,
      dz = hero.z - g.z,
      d = Math.hypot(dx, dz)
    const toward = Math.atan2(-dx, -dz)
    const busy = g.mood === 'fire' || g.mood === 'calm'
    const range = this.visibility * (busy ? 0.45 : g.mood === 'chase' ? 1.3 : 1)
    const seen =
      !this.grace &&
      !this.raid &&
      d < range &&
      Math.abs(angle(toward - g.yaw)) < (g.mood === 'chase' ? 1.9 : 0.95) &&
      !screened(g, hero, hero.crouch > 0.5)
    if (this.raid) this.become(g, 'flee')
    else if (seen) {
      g.alert = Math.min(1, g.alert + dt * (0.42 + 2 * (1 - d / range)) * (1 - 0.4 * this.ease))
      g.to.x = hero.x
      g.to.z = hero.z
    } else if (g.mood !== 'ask' && g.mood !== 'chase') g.alert = Math.max(0, g.alert - dt * 0.22)
    if (!seen && this.noise > d && g.mood === 'walk' && !this.grace) {
      this.become(g, 'look')
      g.to.x = hero.x
      g.to.z = hero.z
      if (!this.caption) this.say('mHeard', 2.4)
    }
    if (g.alert >= 1 && g.mood !== 'ask' && g.mood !== 'chase' && !this.raid) {
      if (g.told && this.lapses < 3) this.chase(g)
      else if (!this.asked) {
        this.become(g, 'ask')
        this.sound('hail', g)
        this.say('mAsk', 3)
      }
    }
    if (g.mood === 'ask') {
      g.yaw = turn(g.yaw, toward, dt * 5)
      g.speed = 0
      if (g.since > 3.4) this.chase(g)
      return
    }
    if (g.mood === 'chase') {
      if (seen) g.since = Math.min(g.since, 0.5)
      if (d < 0.95 && g.since < 2) return this.play('lapse')
      if (g.since > 3.6) {
        g.alert = 0.3
        this.become(g, 'look')
      }
    } else if (g.mood === 'look' && g.since > 5.5) this.become(g, 'walk')
    else if (g.mood === 'calm' && g.since > 7) this.become(g, 'walk')
    else if (g.mood === 'fire' && g.since > 17) this.become(g, 'walk')
    this.march(g, i, dt)
  }
  private chase(g: Guard) {
    this.become(g, 'chase')
    this.sound('spotted', g)
    this.say('mChase', 2.4)
  }
  private march(g: Guard, i: number, dt: number) {
    const route = rounds[i]
    const roving = g.mood === 'walk' || g.mood === 'calm'
    if (roving) {
      const [x, z] = route[g.leg % route.length]
      g.to.x = x
      g.to.z = z
    } else if (g.mood === 'flee') {
      const [x, z] = route[0]
      g.to.x = x < 0 ? -24 : 24
      g.to.z = z
    }
    const dx = g.to.x - g.x,
      dz = g.to.z - g.z,
      d = Math.hypot(dx, dz)
    const stop = roving ? 0.4 : g.mood === 'fire' ? stores[Math.max(0, this.lit - 1)].r + 1.4 : 0.6
    let rate = paces[g.mood] * (g.mood === 'chase' ? 1 - 0.25 * this.ease : 1)
    if (d < stop) {
      if (roving && (g.aside -= dt) < 0) {
        g.leg++
        g.aside = 1.6
      }
      rate = 0
    }
    // Round a tent rather than into it.
    const heading = Math.atan2(-dx, -dz)
    const ahead = 1.1
    let way = heading
    for (const o of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) {
      const x = g.x - Math.sin(heading + o) * ahead,
        z = g.z - Math.cos(heading + o) * ahead
      if (d > stop && !free(grounds.camp, x, z)) continue
      way = heading + o
      break
    }
    g.yaw = turn(g.yaw, way, dt * (g.mood === 'chase' ? 9 : 3.4))
    const far = rate ? slide(grounds.camp, g, -Math.sin(way) * rate * dt, -Math.cos(way) * rate * dt) : 0
    g.speed = far / dt
  }

  // -- Clockwork ------------------------------------------------------------
  tick(keys: ReadonlySet<string>, dt: number) {
    if (this.over) return
    this.time += dt
    if (this.time > this.captionEnd) this.caption = ''
    for (let i = 0; i < this.fires.length; i++)
      if (this.fires[i]) this.fires[i] = Math.min(1, this.fires[i] + dt * 0.16)
    if (this.scene) {
      if (this.scene.name === 'raid') this.guards.forEach((g, i) => this.march(g, i, dt))
      return this.perform(dt)
    }
    this.grace = Math.max(0, this.grace - dt)
    this.move(keys, dt)
    if (this.work && (this.work.time += dt) >= this.work.length) this.kindle()
    if (this.act === 'camp') {
      for (let i = 0; i < this.guards.length && !this.scene; i++) this.watch(this.guards[i], i, dt)
      if (this.raid && !this.scene && this.near(exit, 1.9)) this.enter('wall')
    } else if (this.act === 'wall' && !this.talked && this.hero.x > captain.x - 2.6) this.play('talk')
  }
  private move(keys: ReadonlySet<string>, dt: number) {
    const { hero } = this
    const left = Number(keys.has('ArrowLeft')) - Number(keys.has('ArrowRight'))
    const up = Number(keys.has('ArrowDown')) - Number(keys.has('ArrowUp'))
    if (left || up) this.look(left * dt * 2.3, up * dt * 1.4)
    const { x, z } = direction(keys)
    const size = Math.min(1, Math.hypot(x, z))
    if (this.work && size > 0.4) this.work = undefined
    hero.crouch += (Number(this.crouching) - hero.crouch) * Math.min(1, dt * 9)
    if (this.work || size < 0.02) {
      hero.speed = Math.max(0, hero.speed - dt * 20)
      this.noise = 0
      return
    }
    const run = keys.has('ShiftLeft') && !this.crouching
    const rate = this.crouching ? speeds.crouch : run ? speeds.run : speeds.walk
    const s = Math.sin(this.yaw),
      c = Math.cos(this.yaw),
      n = Math.hypot(x, z)
    const dx = (x * c - z * s) / n,
      dz = (-x * s - z * c) / n
    hero.speed += (rate * size - hero.speed) * Math.min(1, dt * 9)
    const far = slide(grounds[this.act], hero, dx * hero.speed * dt, dz * hero.speed * dt)
    if (far < hero.speed * dt * 0.2) hero.speed *= 0.6
    hero.yaw = turn(hero.yaw, Math.atan2(-dx, -dz), dt * 11)
    // With nothing but a keyboard the view drifts round behind him.
    if (this.time - this.lastLook > 2.2 && z > 0.2)
      this.yaw += clamp(angle(hero.yaw - this.yaw), -1, 1) * dt * 1.25
    this.noise = hero.speed > 3.6 ? 9 : this.crouching ? 0 : 3.2 * size
    this.stepped += far
    if (this.stepped > (hero.speed > 3.6 ? 1.5 : 0.8)) {
      this.stepped = 0
      this.sound('step')
    }
  }
  /** Danger, for the drums and the edge of the picture. */
  get dread() {
    if (this.scene || this.act !== 'camp' || this.raid) return 0
    let worst = 0
    for (const g of this.guards)
      worst = Math.max(worst, g.mood === 'chase' ? 1 : g.mood === 'ask' ? 0.8 : g.alert * 0.7)
    return worst
  }
  get guide(): (Point & { y: number; last: boolean; far: number }) | undefined {
    if (this.scene || this.over) return
    const { goal, hero } = this
    return {
      ...goal,
      y: this.act === 'wall' ? rampart.y : 0,
      last: true,
      far: Math.hypot(goal.x - hero.x, goal.z - hero.z),
    }
  }
  get title() {
    if (this.act === 'camp') return this.raid ? 'Înapoi la castel' : 'Tabăra sultanului'
    return this.act === 'wall' ? 'Pe ziduri' : 'Jurământul'
  }
  get hint() {
    if (this.act === 'hall') return 'Stand at the head of the table and raise the cup.'
    if (this.act === 'wall')
      return this.talked ? 'Go down to the great hall.' : 'Your captain is waiting on the wall.'
    if (this.raid) return 'The riders are in. Run for the castle.'
    return [
      'Three fires are the signal. Begin with the fodder. If a sentry calls out, answer him.',
      'Now the powder wagons, on the far side of the camp.',
      'Last, the great pavilion. Wait until the sentry walks away.',
    ][this.lit]
  }
}
