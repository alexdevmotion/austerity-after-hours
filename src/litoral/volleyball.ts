import { VOLLEY_CONTACT, VOLLEY_HIT, type VolleyAction } from '../models/volley.ts'
import { direction } from '../controller/input.ts'
import { coast } from '../litoral.ts'
import { clamp, distance, type Point } from '../world.ts'

type Stroke = Exclude<VolleyAction, 'ready'>
type Ball = Point & { y: number }
type Cue = 'serveBall' | 'setBall' | 'spikeBall' | 'sandBall' | 'beachPoint'
type Sound = (cue: Cue, position: Point) => void
type Flight = {
  start: Ball
  end: Ball
  span: number
  elapsed: number
  to: number
  move: Stroke
  mark: Point
  viable: boolean
}
export type Player = Point & {
  yaw: number
  speed: number
  action: VolleyAction
  phase: number
  jump: number
}
const stands = [
  [-1.42, 8.96],
  [2.25, 4.7],
  [1.84, -5.24],
  [-1.98, -4.46],
]
const side = (i: number) => (i < 2 ? 1 : -1)
const ground = 0.105
const gravity = 10.4
const peak = (stroke: Stroke) => (stroke === 'spike' ? 0.95 : stroke === 'serve' ? 0.25 : 0)
const cycle = (stroke: Stroke) => (stroke === 'serve' ? 0.86 : stroke === 'spike' ? 0.67 : 0.52)
const towards = (v: number, target: number, speed: number) => v + clamp(target - v, -speed, speed)

/** A single parabola joins the two actual contact centres. After a miss
 * it continues with the same velocity all the way down to the sand. */
export function ballAt(f: Pick<Flight, 'start' | 'end' | 'span'>, t: number) {
  const { start: a, end: b, span } = f
  const u = t / span
  return {
    x: a.x + (b.x - a.x) * u,
    z: a.z + (b.z - a.z) * u,
    y: a.y + (b.y - a.y) * u + gravity * 0.5 * t * (span - t),
  }
}
export function hand(i: number, root: Point, move: Stroke): Ball {
  const a = VOLLEY_CONTACT[move],
    k = side(i)
  return { x: root.x + k * a.x, y: a.y + peak(move), z: root.z + k * a.z }
}
export class Volleyball {
  readonly players: Player[] = stands.map(([x, z], i) => ({
    x,
    z,
    yaw: i < 2 ? 0 : Math.PI,
    speed: 0,
    action: 'ready',
    phase: 0,
    jump: 0,
  }))
  ball: Ball = { x: 0, y: 0, z: 0 }
  flight?: Flight
  time = 0
  rallies = 0
  digs = 0
  spikes = 0
  ours = 0
  theirs = 0
  combo = 0
  lastTouch = -1
  lastPlayer = -1
  markTime = -10
  flash = ''
  streak = 0
  server = 0
  waiting = true
  done = false
  point = 0
  aim = 0
  private armed = ''
  private quality = 0
  private service = 0
  private attack = 0
  private readonly sound: Sound
  constructor(sound: Sound = () => {}) {
    this.sound = sound
    this.ready()
  }
  get left() {
    return this.flight ? this.flight.span - this.flight.elapsed : Infinity
  }
  get hitting() {
    return !this.waiting && this.flight?.to === 0
  }
  get canHit() {
    return this.hitting && this.left >= -0.025 && this.left <= this.window
  }
  get window() {
    return this.flight?.move === 'spike' ? 0.76 : 0.66
  }
  get status() {
    if (this.point) return this.flash
    if (this.waiting) return this.server ? 'Mircea serves' : this.service ? 'Serving…' : 'J   Serve'
    if (this.hitting) {
      if (this.armed) return this.flash
      const attack = this.flight?.move === 'spike'
      if (this.canHit) return attack ? 'V   Spike!' : 'J   Dig!'
      if (this.left < 0) return 'Out of reach'
      if (this.time - this.markTime < 0.43 && this.flash === 'Wait for green') return this.flash
      return attack ? 'Dana sets for you' : 'Your ball'
    }
    if (this.flight?.to === 1) return 'Dana’s ball'
    return this.time - this.markTime < 0.7 ? this.flash : 'Get ready'
  }
  private cue(event: Cue) {
    this.sound(event, { x: this.ball.x + coast.court.x, z: this.ball.z + coast.court.z })
  }
  private hint(text: string) {
    this.flash = text
    this.markTime = this.time
  }
  private ready() {
    this.waiting = true
    this.armed = ''
    this.service = 0
    this.attack = 0
    this.aim = 0
    this.combo = 0
    this.flight = undefined
    for (let i = 0; i < 4; i++) {
      const a = this.players[i]
      a.x = stands[i][0]
      a.z = i === this.server ? side(i) * 8.98 : i === 0 ? 5.3 : stands[i][1]
      a.jump = a.phase = a.speed = 0
      a.action = 'ready'
    }
    const a = this.players[this.server]
    this.ball = { x: a.x + side(this.server) * 0.18, z: a.z - side(this.server) * 0.43, y: 1.04 }
  }
  tap(code: string) {
    if (this.point || this.done || !['KeyJ', 'KeyV', 'KeyE', 'Enter', 'Space'].includes(code)) return
    if (this.waiting) {
      if (!this.server && !this.service) this.serve()
      return
    }
    if (!this.hitting || this.armed) return
    // Allow a single anticipatory tap while the shrinking ring enters
    // the target. An earlier input needs a new press, never a held key.
    if (this.left > this.window + 0.116 || this.left < -0.025) {
      this.hint('Wait for green')
      return
    }
    const spike = this.flight!.move === 'spike'
    this.quality = 1 - Math.min(1, Math.abs(this.left - 0.205) / this.window)
    this.armed = spike && code === 'KeyV' ? 'spike' : 'receive'
    this.hint(this.quality > 0.85 ? 'Perfect!' : this.armed === 'spike' ? 'Spike!' : spike ? 'Placed shot' : 'Up!')
  }
  private serve() {
    const i = this.server
    this.service = cycle('serve') * VOLLEY_HIT
    this.rallies++
    this.fly(i, 'serve', this.players[i], this.service)
    this.armed = 'serve'
  }
  private pose(i: number, action: Stroke, phase: number) {
    const a = this.players[i]
    a.phase = clamp(phase, 0, 1)
    a.action = action
    const u = (a.phase - VOLLEY_HIT) / 0.405
    a.jump = peak(action) * Math.max(0, 1 - u * u)
  }
  private fly(to: number, move: Stroke, target: Point, span: number, viable = true) {
    const end = hand(to, target, move)
    const start = this.ball
    if (start.z * end.z < 0) {
      // The leading edge of the ball has to clear the tape, including
      // a tight drop shot onto the empty side of the court.
      const u = start.z / (start.z - end.z)
      const lift = 2.51 - start.y - (end.y - start.y) * u
      span = Math.max(span, Math.sqrt(Math.max(0, (2 * lift) / (gravity * u * (1 - u)))))
    }
    this.flight = { start, end, to, span, move, elapsed: 0, mark: { x: target.x, z: target.z }, viable }
    this.armed = ''
    this.quality = 0
  }
  private lineShot(power: boolean) {
    const away = this.aim || ((this.attack + this.rallies) % 2 ? 1 : -1)
    const target = away > 0 ? 2 : 3
    // A gentle ball down the line draws a defender out of the middle.
    // Change the target on the next touch. A completely flat defence
    // cannot return an endless chain of even the safest placed shots.
    const corner = !power && this.attack >= 2
    const offset = power ? 2.45 + 1.33 * this.quality : corner ? 3.54 : 2.33
    const mark = { x: away * offset, z: power ? -4.24 : corner ? -2.41 : -5.22 }
    const defender = this.players[target]
    const span = power ? 0.56 : corner ? 0.842 : 1.33
    const reachable = distance(defender, mark) < (power ? 1.54 : corner ? 2.62 : 4.7) * span + 0.15
    this.fly(target, 'dig', mark, span, this.attack < 3 && reachable)
  }
  private contact(f: Flight) {
    const i = f.to,
      a = this.players[i]
    this.combo++
    this.lastPlayer = i
    this.lastTouch = this.time
    this.pose(i, f.move, VOLLEY_HIT)
    if (f.move === 'serve') {
      this.waiting = false
      this.service = 0
      this.cue('serveBall')
      if (i === 0) {
        const x = this.aim ? 2.45 * this.aim : this.rallies % 2 ? 1.12 : -1.94
        this.fly(x > 0 ? 2 : 3, 'dig', { x, z: -5.76 }, 1.53)
      } else this.fly(0, 'dig', { x: -1.65, z: 5.76 }, 1.6)
      return
    }
    if (i === 0) {
      if (f.move === 'dig') {
        this.digs++
        this.cue('setBall')
        this.fly(1, 'swing', { x: 1.54, z: 2.93 }, 1.14)
      } else {
        const spike = this.armed === 'spike'
        this.cue(spike ? 'spikeBall' : 'setBall')
        if (spike) this.spikes++
        this.attack++
        this.lineShot(spike)
      }
    } else if (i === 1) {
      this.cue('setBall')
      this.fly(0, 'spike', { x: -1.22 - (this.rallies % 3) * 0.365, z: 1.71 }, 1.29)
    } else if (f.move === 'dig') {
      this.cue('setBall')
      const partner = i === 2 ? 3 : 2
      this.fly(partner, 'spike', { x: i === 2 ? -1.35 : 1.35, z: -1.8 }, 1.24)
    } else {
      this.cue('spikeBall')
      const duo = (this.rallies + this.attack) % 3 === 1
      const x = duo ? 2.7 : -0.64 - ((this.rallies * 7 + this.attack * 3) % 6) * 0.536
      this.fly(duo ? 1 : 0, 'dig', { x, z: 4.39 + ((this.rallies * 3 + this.attack) % 3) }, 1.25)
    }
    a.speed = 0
  }
  private score(ours: boolean) {
    if (ours) {
      this.ours++
      this.streak++
    } else {
      this.theirs++
      this.streak = 0
    }
    this.server = ours ? 0 : 2
    this.point = 1.49
    this.hint(ours ? 'Point for Ilie & Dana!' : 'Point for Mircea & Ana')
    this.flight = undefined
    this.ball.y = ground
    this.cue('sandBall')
    this.cue('beachPoint')
  }
  private run(i: number, dt: number, axis: Point) {
    const a = this.players[i],
      f = this.flight
    const home = stands[i],
      receiving = f?.to === i
    const close = receiving && this.left < 0.65
    const human = i === 0
    const steer = human && !!(axis.x || axis.z)
    const mark = receiving ? f.mark : { x: home[0], z: i === 0 ? 5.05 : home[1] }
    const able = !receiving || f.viable
    let dx = mark.x - a.x,
      dz = mark.z - a.z
    const gap = Math.hypot(dx, dz)
    const pace = able ? Math.min(7.5, gap / Math.max(0.093, receiving ? this.left - 0.19 : 0.56)) : 1.27
    const rate = Math.min(gap, dt * pace)
    dx *= rate / Math.max(0.001, gap)
    dz *= rate / Math.max(0.001, gap)
    if (steer && !close) {
      const u = (dt * 5.79) / Math.max(1, Math.hypot(axis.x, axis.z))
      dx = axis.x * u
      dz = -axis.z * u
    }
    if (close && able && gap < 0.24 && this.left < 0.06) {
      dx = mark.x - a.x
      dz = mark.z - a.z
    }
    a.x = clamp(a.x + dx, -4.2, 4.2)
    a.z = side(i) * clamp((a.z + dz) * side(i), 0.84, 8.98)
    const speed = Math.hypot(dx, dz) / dt
    a.speed = towards(a.speed, speed, dt * 34)
    if (
      receiving &&
      able &&
      (!human || this.armed || (this.left > 0.09 && f.move === 'dig')) &&
      this.left > 0 &&
      this.left < cycle(f.move) * VOLLEY_HIT
    ) {
      // Meet the ball on time from wherever the arms are now. A late key plays
      // the same wind-up faster and never starts in the middle of a jump.
      const from = a.action === f.move && a.phase < VOLLEY_HIT ? a.phase : 0
      this.pose(i, f.move, from + ((VOLLEY_HIT - from) * dt) / (this.left + dt))
    } else this.finishStroke(i, dt)
  }
  private finishStroke(i: number, dt: number) {
    const a = this.players[i]
    if (a.action === 'ready') return
    this.pose(i, a.action, a.phase + dt / cycle(a.action))
    if (a.phase >= 1) {
      a.action = 'ready'
      a.phase = 0
      a.jump = 0
    }
  }
  tick(keys: ReadonlySet<string>, dt: number) {
    if (this.done || dt <= 0) return
    this.time += dt
    if (this.point) {
      const t = 1.49 - this.point
      this.ball.y = ground + Math.max(0, 1.56 * t - 4.9 * t * t)
      this.point = Math.max(0, this.point - dt)
      for (let i = 0; i < 4; i++) {
        this.finishStroke(i, dt)
        this.players[i].speed = 0
      }
      if (!this.point) {
        if (Math.max(this.ours, this.theirs) >= 5) this.done = true
        else this.ready()
      }
      return
    }
    const axis = direction(keys, true)
    if (axis.x) this.aim = Math.sign(axis.x)
    if (this.waiting && !this.service) {
      if (this.server) {
        if (this.time - this.markTime > 0.76 + 1.49) this.serve()
      }
      return
    }
    const f = this.flight
    if (!f) return
    f.elapsed += dt
    for (let i = 0; i < 4; i++) this.run(i, dt, axis)
    this.ball = ballAt(f, f.elapsed)
    if (
      f.elapsed >= f.span &&
      f.viable &&
      f.elapsed < f.span + dt + 0.00001 &&
      distance(this.players[f.to], f.mark) < 0.16 &&
      (f.to !== 0 || this.armed)
    ) {
      this.ball = f.end
      this.contact(f)
    } else if (this.ball.y <= ground) {
      this.score(f.to >= 2)
    }
  }
}
