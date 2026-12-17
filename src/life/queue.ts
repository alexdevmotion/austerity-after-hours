import type { Actor } from '../physics.ts'
import type { Simulation } from '../simulation.ts'
import { angle, clamp, distance, type Pose } from '../world.ts'
import { linePlace, numberAhead, place, stations } from './places.ts'
import type { Delivery } from './pocket.ts'
import { queueReply } from '../audio/queue-lines.ts'

const gossip = [
  'Tanti Mioara|Cine-i ultimul la lapte?',
  'Rodica|N-au zis ce bagă, să știi.',
  'Tanti Mioara|Lasă sacoșa, ți-o păzesc eu!',
  'Rodica|Mi-am adus și scăunelul.',
  'Rodica|Vezi dacă au adus butelii.',
  'Tanti Mioara|M-am întors. Tot aici sînteți?',
  'Doina|Cartela la îndemînă, vă rog!',
  'Tanti Mioara|Se dă ulei! Ai sticlă?',
]
type Customer = { body: Actor; slot: number; exit: number }
type Status = 'idle' | 'waiting' | 'held' | 'closed'
export type Ticket = { status: 'waiting' | 'held'; ahead: number; time: number; grace: number; cycle: number }
const serveFor = { ration: 2.48, fruit: 2.35 }
const holdFor = 24
const curb = stations.basket

function approach(body: Actor, p: Pose, dt: number, pace: number) {
  const d = distance(p, body)
  const yaw = Math.atan2(body.x - p.x, body.z - p.z)
  body.walk(yaw, d > 0.055 ? Math.min(d * 6.5, pace) : 0, dt, d < 0.21 ? p.yaw : yaw)
  return d
}

/** One physical line, one ticket. A player can leave a bag with the milk
 * queue and join the fruit line. Each seller keeps advancing independently. */
export class Queue {
  status: Status = 'idle'
  ahead: number
  time = 0
  grace = holdFor
  serving = 0
  readonly people: Customer[] = []
  private moving = 0
  private cycle = -1
  private exchange = -1
  private gotFruit = false
  private watching = false
  private lastOrbit = 0
  private returnUntil = 0
  constructor(
    readonly g: Simulation,
    readonly id: Delivery
  ) {
    this.ahead = numberAhead[id]
  }
  get goal() {
    return linePlace(this.id, this.ahead)
  }
  get fraction() {
    return this.time / serveFor[this.id]
  }
  get secondsLeft() {
    return Math.ceil(this.grace + Math.max(0, this.ahead * serveFor[this.id] - this.time))
  }
  get returning() {
    return this.status === 'held' && this.returnUntil > 0
  }
  walkBack() {
    if (this.status !== 'held' || this.g.life.queue) return
    this.g.plan.track(null)
    this.g.action.ground()
    this.returnUntil = this.g.time + 13
  }
  stopWalking() {
    this.returnUntil = 0
  }
  /** Follow the same doorway route as the GPS while the other line
   * continues moving. Interruption gives up the walk, never the ticket. */
  returnStep(keys: ReadonlySet<string>, dt: number) {
    const g = this.g,
      h = g.hero
    if (keys.has('KeyW') || keys.has('KeyS') || keys.has('KeyA') || keys.has('KeyD')) {
      this.stopWalking()
      return false
    }
    const goal = this.goal
    const path = g.life.walkRoute(goal)
    if (!path || path.length < 2 || this.returnUntil < g.time) {
      this.stopWalking()
      g.notice('Follow the marker to your bag')
      return false
    }
    if (path.length === 2 && distance(h, goal) < 1.21) {
      this.join()
      return this.follow(keys, dt)
    }
    const next = path[1]
    const yaw = Math.atan2(h.x - next.x, h.z - next.z)
    const d = distance(h, next)
    h.walk(yaw, Math.min(3.84, Math.max(0.94, d * 6)), dt)
    if (g.orbit <= 0) {
      g.viewYaw += clamp(angle(yaw - g.viewYaw) * 4.8, -3.9, 3.9) * dt
      g.pitch += (0.108 - g.pitch) * dt * 3.6
    }
    return true
  }
  get waiting() {
    return this.status === 'waiting'
  }
  get active() {
    return this.waiting || this.status === 'held'
  }
  get name() {
    return this.id === 'ration' ? 'Alimentara' : 'Fructe și legume'
  }
  get available() {
    return !this.g.pocket.book[this.id]
  }
  get ready() {
    return !this.ahead && this.active
  }
  get seats() {
    return numberAhead[this.id]
  }
  get conversation() {
    return this.watching && this.listener(this.seats - 1) && this.people[this.seats - 1]?.body.active
      ? this.seats - this.ahead - 1 + this.fraction
      : undefined
  }
  get tip() {
    if (this.ready && this.waiting) return 'Step up to the till for your parcel.'
    if (this.status === 'held')
      return this.ready
        ? 'Your turn · ' + Math.ceil(this.grace) + ' s to return'
        : 'Your bag is holding your place.'
    return this.id === 'ration'
      ? 'E leaves your milk bottles here. Look for fruit.'
      : 'Wait here or press E to leave a bag.'
  }
  private reshuffle() {
    this.stopWalking()
    for (const { body } of this.people) body.active = false
    this.cycle = this.g.pocket.book.shifts
    this.ahead = this.seats
    this.status = this.available ? 'idle' : 'closed'
    this.time = this.moving = this.serving = 0
    this.grace = holdFor
  }
  reset() {
    this.reshuffle()
  }
  get ticket(): Ticket | undefined {
    const { status, ahead, time, grace } = this
    if (status === 'waiting' || status === 'held') return { status, ahead, time, grace, cycle: this.cycle }
  }
  restore(ticket: Ticket | undefined) {
    if (!ticket || !this.available || ticket.cycle !== this.cycle) return
    const { status, ahead, time, grace } = ticket
    if (
      (status !== 'waiting' && status !== 'held') ||
      !Number.isInteger(ahead) ||
      ahead < 0 ||
      ahead > this.seats ||
      !Number.isFinite(time) ||
      time < 0 ||
      time >= serveFor[this.id] ||
      !Number.isFinite(grace) ||
      grace <= 0 ||
      grace > holdFor ||
      (status === 'waiting' && (this.g.life.queue || distance(this.g.hero, linePlace(this.id, ahead)) > 5))
    )
      return
    this.ahead = ahead
    this.time = time
    this.grace = grace
    this.status = status
    this.exchange = this.cycle
    this.gotFruit = this.g.pocket.book.fruit
    this.watching = this.waiting && this.id === 'ration' && !this.g.firstPerson
  }
  join() {
    if (!this.available) return false
    this.stopWalking()
    const back = this.status === 'held'
    if (this.status === 'closed') this.reshuffle()
    this.status = 'waiting'
    this.moving = -0.28
    const g = this.g
    this.watching = !back && this.id === 'ration' && !g.firstPerson
    this.lastOrbit = g.orbit
    if (!back && this.id === 'ration') {
      this.exchange = this.exchange < 0 ? g.pocket.book.shifts : this.exchange + 1
      this.gotFruit = g.pocket.book.fruit
    }
    g.action.ground()
    g.cue('queue')
    if (!back)
      g.line(this.id === 'ration' ? gossip[0] : 'Rodica|Se dau câte două. Una pentru copii, una de pus în brad.')
    else g.line('Tanti Mioara|Hai, că n-ai pierdut rândul!')
    return true
  }
  leave() {
    if (!this.waiting) return
    this.status = 'held'
    this.g.notice(
      this.id === 'ration'
        ? 'Bottles left in line   /   E by your bag to return'
        : 'Bag left at Fructe   /   E to take your place back'
    )
    this.g.cue('queue')
  }
  cancel() {
    if (!this.active) return
    this.reshuffle()
    this.g.notice('Gave up your place at ' + this.name)
  }
  close() {
    this.status = 'closed'
    this.serving = 1
  }
  /** Released customers step sideways into the exit aisle, out the second
   * door and away from the head of the line before recycling. */
  private exit(i: number) {
    if (this.id === 'ration')
      return [
        place('alimentara', -10.7, 15.9, Math.PI),
        place('alimentara', -10.7, 8.6, Math.PI),
        place('alimentara', -14, 3.2, Math.PI / 2),
        place('alimentara', -29, 2.2, Math.PI / 2),
        place('alimentara', -56, 1.6, Math.PI / 2),
      ][i]
    return [
      place('alimentara', 13.3, 10.1, Math.PI),
      place('alimentara', 14.6, 3.8, -Math.PI / 2),
      place('alimentara', 29, 1.4, -Math.PI / 2),
      place('alimentara', 55, 1.7, -Math.PI / 2),
    ][i]
  }
  private updatePeople(dt: number) {
    const g = this.g
    for (let i = 0; i < this.seats; i++) {
      let c = this.people[i]
      if (!c) {
        const body = g.space.actor('friend')
        body.active = false
        c = this.people[i] = { body, slot: i, exit: 0 }
      }
      const { body } = c
      const slot = i - (this.seats - this.ahead)
      if (!body.active) {
        if (slot < 0 || !this.available) continue
        const start = linePlace(this.id, slot)
        if (!g.space.canSpawn(body, start)) continue
        body.reset(start)
        c.exit = 0
      }
      c.slot = slot
      if (body.down || body.fall || body.stunned) continue
      if (slot < 0) {
        const step = this.exit(c.exit)
        if (!step || distance(body, curb) > 52) body.active = false
        else if (approach(body, step, dt, 1.76 + i * 0.041) < 0.41) c.exit++
      } else {
        const slotPose = linePlace(this.id, slot)
        if (body.speed < 0.08) {
          const other = this.listener(i)
          if (other || distance(g.hero, body) < 1.36) {
            const listener = other ?? g.hero
            slotPose.yaw = Math.atan2(body.x - listener.x, body.z - listener.z)
          }
        }
        approach(body, slotPose, dt, 1.36)
      }
    }
  }
  /** Nae and Viorica are the two shoppers just ahead of Ilie. Keep
   * their places fixed while the front of the queue files out. */
  listener(index: number) {
    const g = this.g
    if (
      this.id !== 'ration' ||
      !this.waiting ||
      index < this.seats - 2 ||
      g.lineEnd <= g.time ||
      !(g.dialogue.startsWith('Nae|') || g.dialogue.startsWith('Viorica|'))
    )
      return
    const row = this.people[index === this.seats - 1 ? this.seats - 2 : this.seats - 1]
    return row?.body.active && row.slot >= 0 ? row.body : undefined
  }
  tick(dt: number) {
    const g = this.g
    if (this.cycle !== g.pocket.book.shifts) this.reshuffle()
    if (distance(g.player, curb) > 80) {
      if (this.active) this.cancel()
      for (const { body } of this.people) if (body.active) body.active = false
      return
    }
    this.serving = Math.max(0, this.serving - dt * 0.86)
    if (this.active) {
      if (g.state.stars || g.hero.fall || g.hero.down || g.transfer || g.state.driving || !this.available)
        this.cancel()
      else if (this.ahead) {
        this.time += dt
        if (this.time >= serveFor[this.id]) {
          this.time = 0
          this.ahead--
          this.serving = 1
          if (!this.ahead) {
            g.cue('queue')
            g.notice('Your turn at ' + this.name, 3)
          } else if (this.waiting && this.id === 'ration') {
            g.line(queueReply(this.ahead, this.exchange, this.gotFruit) ?? gossip[this.seats - this.ahead])
            g.lineEnd = g.time + 2.7
          }
        }
      } else if (this.status === 'held' && (this.grace -= dt) <= 0) {
        this.reshuffle()
        this.g.notice('Your turn passed   /   Join the back of the line')
      }
    }
    this.updatePeople(dt)
  }
  follow(keys: ReadonlySet<string>, dt: number) {
    if (!this.waiting) return false
    if (this.g.orbit > Math.max(0, this.lastOrbit) || this.g.firstPerson) this.watching = false
    this.lastOrbit = this.g.orbit
    if (['KeyW', 'KeyS', 'KeyA', 'KeyD'].some((key) => keys.has(key))) {
      this.watching = false
      this.moving += dt
      if (this.moving > 0.085) {
        this.leave()
        return false
      }
    } else this.moving = 0
    const g = this.g
    const d = approach(g.hero, this.goal, dt, 2.21)
    // Let the last shopper side-step the counter before opening the till.
    if (this.ready && d < 0.16 && this.serving < 0.36) g.life.checkout(this)
    return true
  }
}
