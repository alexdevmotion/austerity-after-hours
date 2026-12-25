import { pull } from '../dynamics/pull.ts'
import { concealed } from '../streets/courses.ts'
import type { Actor, Trace } from '../physics.ts'
import type { Simulation } from '../simulation.ts'
import { angle, distance } from '../world.ts'
import type { Position } from './arsenal.ts'
import { bearing } from './footwork.ts'

type Aim = {
  officer: Actor
  target: Actor
  mark: Position
  duration: number
  elapsed: number
  committed: boolean
  /** The target's speed when the pistol came up. */
  pace: number
}

type Shot = {
  officer: Actor
  start: Position
  end: Trace
  spark: boolean
  time: number
}

const shoulder = (a: Actor) => ({ x: a.x, y: a.lift + 1.43 - a.sink, z: a.z })
const point = (a: Actor) => ({ x: a.x, y: a.lift + (a.motor ? 0.81 : 1.12) - a.sink, z: a.z })
const canFire = (a: Actor) =>
  a.active &&
  a.hp > 0 &&
  !a.stunned &&
  !a.down &&
  !a.fall &&
  !a.fallen &&
  !a.punch &&
  !a.floor &&
  a.immersion <= 0.4

/** One inspector takes aim while the rest keep closing. You can interrupt
 * the draw, break sight or move across the line after the sights settle. */
export class PatrolFire {
  aim?: Aim
  shot?: Shot
  private ready = 0

  reset() {
    this.aim = this.shot = undefined
    this.ready = 0
  }
  get progress() {
    return this.aim ? this.aim.elapsed / this.aim.duration : 0
  }

  update(g: Simulation, dt: number) {
    if (this.shot && g.time - this.shot.time >= 0.39) this.shot = undefined
    const { driving, stars } = g.state
    const target = driving ? g.car : g.hero
    if (
      stars < (driving ? 3 : 2) ||
      g.grace > 0 ||
      g.transfer ||
      g.onGrid ||
      g.searching ||
      g.tuning >= 0 ||
      g.state.upstairs ||
      g.plan.cab.busy ||
      g.plan.cinema.watching ||
      g.night.bout ||
      g.night.gallery ||
      g.night.result ||
      (driving ? g.life.sunday.waiting : g.life.active) ||
      !target.active ||
      target.floor ||
      !target.hp ||
      target.fall ||
      target.down ||
      target.fallen ||
      target.immersion > 0.4
    ) {
      this.aim = undefined
      return
    }

    if (g.time < this.ready) return
    // A car accelerating away can break the lock before the first shot.
    // Stalling or slowing for a roadblock leaves it exposed. What counts is a
    // flat pedal, so each second of it is worth 10 m/s whatever the engine.
    const flee = this.aim && driving ? Math.max(0, target.speed - this.aim.pace) / pull(target.style, 0) : 0
    const range = 17 + stars * 2.4 - (driving ? Math.min(10, (target.speed + flee * 10) * 0.9) : 0)
    const visible = (a: Actor, mark: Position) =>
      !concealed(a, mark) && g.space.trace(shoulder(a), mark, 0, (o) => o === a, 0.025, 'shot').actor === target

    if (!this.aim) {
      // Prefer a second-line officer. Leave the nearest free to intercept
      // on foot, and never raise a pistol through the crowd.
      let shooter: Actor | undefined
      let nearest = Infinity
      const mark = point(target)
      for (const a of g.pursuers) {
        if (a.kind !== 'inspector' || !canFire(a)) continue
        const d = distance(a, target)
        const score = Math.abs(d - 13)
        if (d < 5 || d > range || score >= nearest || Math.abs(angle(bearing(a, target) - a.yaw)) > 0.7) continue
        if (!visible(a, mark)) continue
        shooter = a
        nearest = score
      }
      if (!shooter) return
      this.aim = {
        officer: shooter,
        target,
        mark,
        duration: 1.31 - (stars - 2) * 0.145,
        elapsed: 0,
        committed: false,
        pace: target.speed,
      }
      g.sound('patrolAim', shooter)
    } else {
      const aim = this.aim
      const a = aim.officer
      const gap = distance(a, target)
      if (!aim.committed) aim.mark = point(target)
      if (
        target !== aim.target ||
        !g.pursuers.includes(a) ||
        !canFire(a) ||
        gap < 3.6 ||
        gap > range + 1.5 ||
        (!aim.committed && !visible(a, aim.mark))
      ) {
        this.aim = undefined
        this.ready = g.time + 0.38
        return
      }
    }
    const aim = this.aim
    aim.elapsed += dt
    aim.committed = aim.duration - aim.elapsed <= 0.25
    if (aim.elapsed < aim.duration) return
    this.aim = undefined
    this.ready = g.time + 2.13 - (stars - 2) * 0.35
    this.fire(g, aim, stars)
  }

  private fire(g: Simulation, { officer, target, mark }: Aim, stars: number) {
    const start = shoulder(officer)
    // Keep tracing the committed bearing when the player moves. An
    // intervening car or wall catches the round, a bystander stops the shot.
    const extra = 1 + 4 / Math.max(1, distance(start, mark))
    const end = {
      x: start.x + (mark.x - start.x) * extra,
      y: start.y + (mark.y - start.y) * extra,
      z: start.z + (mark.z - start.z) * extra,
    }
    const dodge = target.person && g.action.evading
    const hit = g.space.trace(start, end, 0, (a) => a === officer || (dodge && a === target), 0.025, 'shot')
    if (hit.actor?.person && hit.actor !== target) return
    if (concealed(start, hit)) return
    this.shot = { officer, start, end: hit, spark: !!hit.actor && !hit.actor.person, time: g.time }
    g.sound('patrolFire', officer)
    g.panic(officer, 18)
    if (this.shot.spark) g.sound('patrolImpact', hit)
    if (hit.actor !== target) {
      if (dodge) g.action.feedback = { result: 'Dodge', until: g.time + 0.59, at: point(target) }
      return
    }
    if (target.motor) {
      g.damageVehicle(target, hit, (3 + stars) / 53)
      g.shake = Math.max(g.shake, 0.06)
    } else g.action.hurt(6 + stars * 4, officer)
  }
}
