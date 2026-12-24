import { angle, clamp } from '../../world.ts'
import type { Night } from './night.ts'
import {
  clear,
  footing,
  heightAt,
  house,
  mirrors,
  nearest,
  nodes,
  route,
  sees,
  span,
  walk,
  type Body,
  type Room,
} from './plan.ts'

/** porter: polite, on his round. patrol, search and chase: hungry. bats:
 * a flock between two rooms. recoil: garlic, a mirror or a beam of light.
 * wait: held off by the sun. still: a scene has him. */
export type Mood = 'porter' | 'patrol' | 'search' | 'chase' | 'bats' | 'recoil' | 'wait' | 'still'
type Reason = 'garlic' | 'mirror' | 'light' | 'sun'

/** Manners first: he bows before he gives chase. */
export const bow = 0.85
const speeds: Record<Mood, number> = {
  porter: 1.15,
  patrol: 1.65,
  search: 2.7,
  chase: 3.72,
  bats: 9.5,
  recoil: 0,
  wait: 1.4,
  still: 0,
}
/** His round before midnight, by node room. */
const round = [15, 13, 7, 10, 4] as const
/** At first light he keeps to the great hall, where the shutters are. */
const hallway = nodes.flatMap((n, i) => (n.room.id === 'hall' ? [i] : []))
const turn = (from: number, to: number, rate: number) => from + clamp(angle(to - from), -rate, rate)

export class Count implements Body {
  x = 1.3
  z = 10
  yaw = -Math.PI / 2
  room: Room = house('hall')
  mood: Mood = 'porter'
  /** Seconds in this mood. */
  since = 0
  speed = 0
  /** 0 is a gentleman, 1 is a flock of bats. */
  scatter = 0
  /** 0 cape at rest, 1 wrapped across the face. */
  shield = 0
  /** How sure he is that somebody is there. He gives chase at 1. */
  alarm = 0
  /** Wears the cap of the hotel: on duty, and a gentleman. */
  capped = true
  /** 0 is Vlad and keeps his oath, 1 is the Count. */
  turn = 0
  /** Where he last knew Ilie to be. */
  readonly trace = { x: 0, z: 0, room: house('hall') }
  reason?: Reason
  private path: number[] = []
  private step = 0
  private pause = 0
  private blind = 0
  private stuck = 0
  private leg = 0
  private glare = 0
  private seen = false
  private look = 0
  private replan = 0
  private talk = 9
  private vain = [0, 0, 0]
  constructor(private readonly night: Night) {}

  get hungry() {
    return this.mood !== 'porter' && this.mood !== 'still'
  }
  get y() {
    return footing(this)
  }
  /** Flying, he can neither see nor grab. */
  get solid() {
    return this.scatter < 0.5
  }
  get watching() {
    return this.seen
  }
  place(x: number, z: number, room: Room, yaw = this.yaw) {
    Object.assign(this, { x, z, room, yaw })
    this.path.length = 0
    this.speed = 0
  }
  become(mood: Mood) {
    if (this.mood === mood) return
    this.mood = mood
    this.since = 0
    this.stuck = 0
    if (mood !== 'bats') this.path.length = 0
  }

  // -- Movement -------------------------------------------------------------
  private head(to: number) {
    const from = nearest(this)
    route(from, to, this.path)
    const first = nodes[this.path[0]]
    const past = first && Math.hypot(first.x - this.x, first.z - this.z) < 0.5
    this.step = this.path.length > 1 && (past || clear(this, nodes[this.path[1]])) ? 1 : 0
    return this.path.length > 0
  }
  private advance(rate: number, dt: number) {
    const goal = nodes[this.path[this.step]]
    if (!goal) {
      this.speed = 0
      return true
    }
    const dx = goal.x - this.x,
      dz = goal.z - this.z,
      d = Math.hypot(dx, dz)
    if (
      d < 0.22 ||
      (this.step + 1 < this.path.length && d < 0.7 && clear(this, nodes[this.path[this.step + 1]]))
    ) {
      this.step++
      return this.step >= this.path.length
    }
    this.go(dx / d, dz / d, Math.min(rate * dt, d), dt)
    return false
  }
  private go(ux: number, uz: number, far: number, dt: number) {
    const got = walk(this, ux * far, uz * far)
    this.speed = got / dt
    this.yaw = turn(this.yaw, Math.atan2(-ux, -uz), dt * 5.4)
    this.stuck = got < far * 0.3 ? this.stuck + dt : 0
  }
  /** Rise as bats and come down near a node. */
  vanish(to: number) {
    if (this.mood !== 'bats') this.night.sound('bats', this)
    this.head(to)
    this.become('bats')
    this.alarm = 0
    this.blind = 0
  }
  /** A node far from Ilie, never in his sight. */
  private distant(min: number) {
    const { night } = this,
      { hero } = night
    let best = 0,
      score = -Infinity
    for (let i = 0; i < 14; i++) {
      const n = Math.floor(night.chance() * nodes.length)
      const node = nodes[n]
      const d = Math.hypot(node.x - hero.x, node.z - hero.z) + Math.abs(node.room.y - footing(hero)) * 1.6
      const near = d < min || node.room === hero.room
      const s = (near ? -10 : 0) - Math.abs(d - min - 7) + night.chance() * 6
      if (s > score) {
        score = s
        best = n
      }
    }
    return best
  }
  repel(reason: Reason, line: Parameters<Night['say']>[0]) {
    if (this.mood === 'recoil' || this.mood === 'bats' || !this.hungry) return false
    this.reason = reason
    this.become('recoil')
    this.night.say(line, 3)
    this.night.sound('hiss', this)
    return true
  }

  // -- Senses ---------------------------------------------------------------
  private sense(dt: number) {
    const { night } = this,
      { hero } = night
    const dx = hero.x - this.x,
      dz = hero.z - this.z,
      d = Math.hypot(dx, dz)
    this.look -= dt
    if (this.look <= 0) {
      this.look = 0.1
      const off = Math.abs(angle(Math.atan2(-dx, -dz) - this.yaw))
      const range = night.visibility * (this.mood === 'chase' ? 1.35 : 1)
      const cone = this.mood === 'chase' ? 1.75 : 1.05
      this.seen =
        !night.hidden && d < Math.max(range, 1.6) && (off < cone || d < 1.6) && sees(this, hero, hero.crouch > 0.5)
    }
    const heard = night.noise > 0 && night.hears(this) < night.noise
    if (this.seen) {
      const range = Math.max(2, night.visibility)
      this.alarm = Math.min(1, this.alarm + dt * (0.55 + 2.6 * (1 - Math.min(1, d / range)) ** 1.2) * night.keen)
    } else if (!heard) this.alarm = Math.max(0, this.alarm - dt * 0.17)
    if (heard && !this.seen) {
      this.alarm = Math.min(0.85, this.alarm + dt * 0.8)
      if (this.mood === 'patrol' && this.alarm > 0.3) {
        this.note()
        this.become('search')
        this.head(nearest(this.trace))
        night.say(night.chance() < 0.5 || night.noise < 9 ? 'heard' : 'chase2', 3.4)
      } else if (this.mood === 'search' && this.replan <= 0) {
        this.note()
        this.head(nearest(this.trace))
        this.replan = 1.2
      }
    }
    if (this.seen) this.note()
  }
  private note() {
    const { hero } = this.night
    this.trace.x = hero.x
    this.trace.z = hero.z
    this.trace.room = hero.room
  }
  /** The torch in his face. He bears it for a moment, then takes wing. */
  private dazzled(dt: number) {
    const lit = this.night.beamOn(this)
    this.glare = clamp(this.glare + (lit ? dt * 1.05 : -dt * 0.6), 0, 1.6)
    this.shield +=
      ((this.glare > 0.25 || this.mood === 'recoil' || this.mood === 'wait' ? 1 : 0) - this.shield) * dt * 7
    if (this.glare > 1.5) {
      this.glare = 0
      this.night.drain(16)
      this.repel('light', 'torch')
    }
    return this.glare > 0.25 ? 0.38 : 1
  }

  update(dt: number) {
    const { night } = this
    this.since += dt
    this.replan -= dt
    const flying = this.mood === 'bats' ? 1 : 0
    this.scatter = clamp(this.scatter + Math.sign(flying - this.scatter) * dt * 2.4, 0, 1)
    if (this.mood === 'still') {
      this.speed = 0
      return
    }
    if (this.mood === 'porter') return this.serve(dt)
    if (this.mood === 'bats') return this.fly(dt)
    const slow = this.dazzled(dt)
    if (this.mood === 'recoil') {
      this.speed = 0
      // Two steps back, then away.
      if (this.since < 0.7) walk(this, Math.sin(this.yaw) * dt * 1.5, Math.cos(this.yaw) * dt * 1.5)
      if (this.since > (this.reason === 'mirror' ? 2.6 : 1.7)) {
        if (this.reason === 'mirror') {
          this.become('search')
          this.head(nearest(this.trace))
        } else this.vanish(this.distant(night.dawn ? 9 : 17))
      }
      return
    }
    this.sense(dt)
    if (this.alarm >= 1 && this.mood !== 'chase' && this.mood !== 'wait') {
      this.become('chase')
      night.chases++
      night.say(night.torch && night.chance() < 0.4 ? 'light' : 'chase', 3.2)
      night.sound('spotted', this)
    }
    if (night.dawn) return this.hunt(dt, slow)
    if (this.mood === 'chase') this.pursue(dt, slow)
    else if (this.mood === 'search') this.seek(dt, slow)
    else this.wander(dt, slow)
    if (this.stuck > 1.1) this.vanish(this.distant(8))
  }

  private serve(dt: number) {
    const { night } = this,
      { hero } = night
    const d = Math.hypot(hero.x - this.x, hero.z - this.z)
    const near = d < 3.4 && hero.room === this.room
    this.talk -= dt
    if (hero.speed > 3.4 && this.talk < 4 && d < 11 && hero.room === this.room) {
      night.say('running', 4)
      this.talk = 13
    } else if (near && this.talk < 0) {
      night.say((['polite1', 'polite2', 'polite4', 'polite3'] as const)[this.leg++ % 4], 5)
      this.talk = 19
    }
    if (near) {
      this.speed = 0
      this.yaw = turn(this.yaw, Math.atan2(this.x - hero.x, this.z - hero.z), dt * 3)
      return
    }
    if (night.mode === 'visit') {
      this.yaw = turn(this.yaw, -Math.PI / 2, dt * 2)
      this.speed = 0
      return
    }
    this.pause -= dt
    if (this.pause > 0) {
      this.speed = 0
      return
    }
    if (!this.path.length && !this.head(round[this.leg % round.length] + 3)) return
    if (this.advance(speeds.porter, dt)) {
      this.path.length = 0
      this.leg++
      this.pause = 4.5
    }
  }

  private fly(dt: number) {
    if (this.scatter < 0.72 && this.since < 0.5) {
      this.speed = 0
      return
    }
    const goal = nodes[this.path[this.step]]
    if (!goal || this.since > 14) {
      const { hero } = this.night
      // Never out of thin air at Ilie's elbow.
      if (this.since < 14 && hero.room === this.room && Math.hypot(hero.x - this.x, hero.z - this.z) < 8) {
        this.head(this.distant(12))
        this.step = Math.min(1, this.path.length - 1)
        return
      }
      this.pause = 0.6
      this.become('patrol')
      this.night.sound('form', this)
      return
    }
    const dx = goal.x - this.x,
      dz = goal.z - this.z,
      d = Math.hypot(dx, dz)
    const far = Math.min(d, speeds.bats * dt)
    if (d > 0.001) {
      this.x += (dx / d) * far
      this.z += (dz / d) * far
      this.yaw = Math.atan2(-dx, -dz)
    }
    this.speed = speeds.bats
    this.room = goal.room.id === this.room.id || d < 0.6 ? goal.room : this.room
    if (d < 0.25) {
      this.room = goal.room
      this.step++
    }
  }

  private wander(dt: number, slow: number) {
    const { night } = this
    this.pause -= dt
    if (this.pause > 0) {
      this.speed = 0
      this.yaw += Math.sin(this.since * 1.3) * dt * 0.8
      return
    }
    if (!this.path.length) {
      const here = nearest(night.hero)
      // Every other leg passes close by, so waiting it out is no plan.
      const close = !night.dawn && night.chance() < night.scent
      let to = night.dawn ? hallway[Math.floor(night.chance() * hallway.length)] : this.distant(6)
      if (close) {
        const near = nodes[here].near
        to = near[Math.floor(night.chance() * near.length)]?.n ?? here
      }
      this.head(to)
      // A long walk is not worth his knees.
      if (span(to) > 34 && !night.visible(this)) return this.vanish(to)
    }
    if (this.advance(speeds.patrol * night.pace * slow, dt)) {
      this.path.length = 0
      this.pause = 1 + 2 * night.chance()
    }
  }

  private seek(dt: number, slow: number) {
    const { night } = this
    this.pause -= dt
    if (this.pause > 0) {
      this.speed = 0
      this.yaw += Math.cos(this.since * 2.1) * dt * 1.7
      return
    }
    if (!this.path.length || this.advance(speeds.search * night.pace * slow, dt)) {
      if (this.since > 9) {
        this.become('patrol')
        this.alarm = 0
        if (this.blind) night.say('lost', 3)
        this.blind = 0
        return
      }
      const near = nodes[nearest(this)].near
      this.head(near[Math.floor(night.chance() * near.length)]?.n ?? 0)
      this.pause = 0.8 + night.chance()
    }
  }

  private bowing(dt: number) {
    if (this.since > bow) return false
    const { hero } = this.night
    this.speed = 0
    this.yaw = turn(this.yaw, Math.atan2(this.x - hero.x, this.z - hero.z), dt * 6)
    return true
  }
  private pursue(dt: number, slow: number) {
    const { night } = this,
      { hero } = night
    this.blind = this.seen ? 0 : this.blind + dt
    if (this.blind > 3.1 || (night.hidden && this.blind > 0.7)) {
      // He saw which curtain moved.
      if (night.hidden && night.witnessed) return this.close(hero, dt, slow)
      this.become('search')
      this.head(nearest(this.trace))
      return
    }
    this.vanity(dt)
    if (this.mood !== 'chase' || this.bowing(dt)) return
    this.close(this.blind < 1.2 ? hero : this.trace, dt, slow)
  }
  private close(to: { x: number; z: number; room: Room }, dt: number, slow: number) {
    const { night } = this
    const rate = speeds.chase * night.pace * slow
    if (clear(this, to)) {
      this.path.length = 0
      const dx = to.x - this.x,
        dz = to.z - this.z,
        d = Math.hypot(dx, dz)
      if (d > 0.3) this.go(dx / d, dz / d, Math.min(d, rate * dt), dt)
      else this.speed = 0
    } else {
      if (!this.path.length || this.replan <= 0) {
        this.head(nearest(to))
        this.replan = 0.45
      }
      if (this.advance(rate, dt)) {
        this.path.length = 0
        // The last metre to a nook leads past the furniture.
        const dx = to.x - this.x,
          dz = to.z - this.z,
          d = Math.hypot(dx, dz)
        if (d > 0.05) this.go(dx / d, dz / d, Math.min(d, rate * dt), dt)
      }
    }
    night.grab()
  }
  /** Passing a mirror, he cannot help himself. Once in a while per glass. */
  private vanity(dt: number) {
    mirrors.forEach((m, i) => {
      this.vain[i] = Math.max(0, this.vain[i] - dt)
      if (this.vain[i] || m.room !== this.room.id || Math.hypot(m.x - this.x, m.z - this.z) > 1.7) return
      this.vain[i] = 38
      this.repel('mirror', 'mirror')
    })
  }

  /** First light in the great hall. He always knows where Ilie is, and the
   * strips of sun are the only thing that stops him. */
  private hunt(dt: number, slow: number) {
    const { night } = this,
      { hero } = night
    if (night.sunlit(this)) {
      if (this.repel('sun', 'sun')) return
    }
    const safe = night.sunlit(hero)
    if (hero.room.id !== 'hall' && !this.seen) {
      this.become('patrol')
      return this.wander(dt, slow)
    }
    if (safe || (night.hidden && !night.witnessed)) {
      this.become('wait')
      this.yaw = turn(this.yaw, Math.atan2(this.x - hero.x, this.z - hero.z), dt * 4)
      const d = Math.hypot(hero.x - this.x, hero.z - this.z)
      const ux = (hero.x - this.x) / (d || 1),
        uz = (hero.z - this.z) / (d || 1)
      this.speed = 0
      if (d > 2.4 && !night.sunlit({ x: this.x + ux * 0.8, z: this.z + uz * 0.8, room: this.room }))
        this.go(ux, uz, speeds.wait * dt, dt)
      if (this.since > 3.4) this.vanish(this.distant(8))
      return
    }
    this.become('chase')
    this.vanity(dt)
    if (this.mood === 'chase' && !this.bowing(dt)) this.close(hero, dt, slow * 0.94)
    if (this.stuck > 1.1) this.vanish(this.distant(8))
  }
}
export const levelGap = (a: Body, b: Body) => Math.abs(heightAt(a.room, a.x, a.z) - heightAt(b.room, b.x, b.z))
