import type { Simulation } from '../simulation.ts'
import type { Actor } from '../physics.ts'
import { distance, type Point } from '../world.ts'
import { heistSpot } from '../outer.ts'
import { Bout } from './ring.ts'
import { Gallery } from './gallery.ts'
import { challenges, clockText, lapGates, score, venues, type Challenge } from './venues.ts'

const radius = { fight: 6.35, gallery: 6, circuit: 12.5, heist: 10 }
const vanBay = { x: -638.65, z: -150, yaw: Math.PI }
/** The van is safe this many metres from the steelworks, once the stars are gone. */
const clearance = 650
type Result = { name: string; detail: string; won: boolean; until: number }

/** Only completed times belong in the permanent record. The street
 * venues share the same simulation in a campaign and in quick play. */
export class Nightlife {
  quick?: Challenge
  bout?: Bout
  gallery?: Gallery
  result?: Result
  circuit?: { gate: number; launched: boolean }
  heist?: { van: Actor; seated: boolean }
  private challenger?: Actor
  private start = 0
  constructor(readonly g: Simulation) {}
  get active(): Challenge | undefined {
    if (this.bout) return 'fight'
    if (this.gallery) return 'gallery'
    if (this.circuit) return 'circuit'
    if (this.heist) return 'heist'
  }
  get near() {
    const g = this.g
    if (g.state.upstairs || g.transfer || g.plan.ride || g.raceIndex >= 0 || this.active) return
    return challenges.find((id) => distance(g.player, venues[id].goal) < radius[id])
  }
  get tracked() {
    return challenges.find((id) => this.g.waypoint === venues[id].goal)
  }
  get gate() {
    return this.circuit && lapGates[this.circuit.gate]
  }
  get goal(): Point | undefined {
    return this.gate ?? (this.heist && !this.heist.seated ? this.heist.van : undefined)
  }
  get elapsed() {
    return this.circuit && !this.circuit.launched ? 0 : this.g.time - this.start
  }
  get canRetry() {
    return !!this.quick && this.g.testDrive && !this.active && !!this.result && this.result.until > this.g.time
  }
  get status() {
    const id = this.active ?? this.tracked ?? this.near
    if (!id) return
    const site = venues[id]
    let title: string = site.title,
      label: string = site.site,
      hint: string = site.sub
    if (this.circuit) {
      label = 'Outer circuit   /   Gate ' + (this.circuit.gate + 1) + ' of ' + lapGates.length
      title = clockText(this.elapsed)
      hint = this.circuit.launched
        ? 'Follow the green gates around the ring road.'
        : 'Accelerate to start the clock.'
    }
    if (this.heist) {
      label = 'Motorcade   /   ' + clockText(this.elapsed)
      title = this.heist.seated ? 'Lose the patrols' : 'Take the van'
      hint = this.heist.seated
        ? distance(this.g.player, heistSpot) < clearance
          ? 'Get clear of the steelworks   ·   ' +
            Math.ceil((clearance - distance(this.g.player, heistSpot)) / 10) * 10 +
            ' m to go'
          : 'Keep the van and shake the Miliția.'
        : 'Find the blue van by the steelworks. Press F.'
    }
    if (this.bout) {
      label = 'The night shift   /   Round ' + (this.bout.round + 1) + ' of 3'
      title = this.bout.rival.name + '  /  ' + this.bout.rival.nickname
      hint = ['Hold J for a three-hit combo.', 'Break a guard with V.', 'Time G to parry, then hit back.'][
        this.bout.round
      ]
    }
    if (this.gallery) {
      label = 'Sound check   /   ' + clockText(this.elapsed)
      title = this.gallery.count + ' / 15   ·   Bank ' + (this.gallery.wave + 1)
      hint = this.gallery.hint
    }
    return { label, title, hint }
  }
  pin(id: Challenge) {
    if (this.g.plan.restricted || this.g.plan.ride) return
    this.g.plan.track(null)
    this.g.waypoint = venues[id].goal
  }
  ready(id: Challenge) {
    this.quick = id
    const g = this.g
    g.viewYaw = g.player.yaw
    if (id === 'gallery') g.pitch = 0
    if (id === 'heist' || id === 'circuit') this.interact()
  }
  private blocked(id: Challenge) {
    const g = this.g
    if (g.plan.restricted) return 'Finish the current mission first'
    if (g.state.stars) return 'Lose the patrols first'
    if (id === 'circuit') {
      if (!g.state.driving) return 'Bring a car to the gate'
      if (!g.car.hp) return 'Repair the car first'
      if (g.car.speed > 2.5) return 'Stop under the gate'
      if (Math.cos(g.car.yaw - venues.circuit.goal.yaw) < 0.5) return 'Face west along the ring road'
    } else if (g.state.driving) return 'Approach on foot'
    if (g.action.dodge || g.hero.stunned || g.hero.fall || g.hero.down) return 'Wait for clear footing'
    return ''
  }
  prompt() {
    if (this.active)
      return this.heist && !this.heist.seated && this.g.availableCar === this.heist.van
        ? 'F|Take the Ministry van'
        : ''
    const id = this.near
    if (!id) return ''
    if (this.g.state.driving && id !== 'circuit') return 'F|Get out for ' + venues[id].title
    const why = this.blocked(id)
    if (id === 'circuit' && this.g.state.driving && this.g.car.speed > 2.5)
      return 'Space|Stop for the outer circuit'
    return 'E|' + (why || 'Start ' + venues[id].title)
  }
  interact() {
    const g = this.g
    if (this.active) return true
    const id = this.near
    if (!id) return false
    const why = this.blocked(id)
    if (why) {
      g.notice(why)
      return true
    }
    if (id === 'heist') {
      const van = g.traffic?.stationVan(vanBay)
      if (!van) {
        g.notice('Loading bay blocked   /   Try again when clear')
        return true
      }
      this.heist = { van, seated: false }
    }
    g.plan.track(null)
    g.waypoint = null
    g.trackFile = false
    this.start = g.time
    this.result = undefined
    g.lineEnd = g.toastEnd = 0
    if (id === 'circuit') this.circuit = { gate: 0, launched: false }
    if (id === 'fight') {
      if (!this.challenger) this.challenger = g.space.actor('inspector')
      this.bout = new Bout(g, this.challenger)
    }
    if (id === 'gallery') {
      this.gallery = new Gallery(g)
      g.viewYaw = g.hero.yaw = Math.atan2(g.hero.x - venues.gallery.goal.x, g.hero.z - venues.gallery.goal.z - 12)
      g.pitch = -0.003
      g.action.equip(1)
    }
    if (!this.bout) g.cue('mission')
    return true
  }
  private stop() {
    if (this.heist) this.g.traffic?.dismissVan()
    if (this.bout) this.bout.restore()
    this.bout = this.gallery = this.circuit = this.heist = undefined
  }
  reset() {
    this.stop()
    this.result = this.quick = undefined
  }
  cancel(message = 'Event abandoned') {
    if (!this.active) return
    this.stop()
    this.g.notice(message)
  }
  lose(why: string) {
    if (this.active) this.finish(false, why)
  }
  private finish(won: boolean, text = '') {
    const g = this.g,
      id = this.active!,
      seconds = this.elapsed
    const best = won && score(id, seconds)
    this.stop()
    const prize = { fight: 125, heist: 180, gallery: 72, circuit: 210 }[id]
    const paid = won && g.pocket.post(venues[id].title, prize)
    const detail = won
      ? (best ? 'New best   ·   ' : 'Time   ·   ') + clockText(seconds) + (paid ? '   ·   +' + prize + ' lei' : '')
      : text
    this.result = { name: venues[id].title, won, detail, until: g.time + 8 }
    if (won && (id === 'fight' || id === 'circuit')) g.onFeat?.(id === 'fight' ? 'contender' : 'circuit')
    g.cue(won ? 'win' : 'fail')
  }
  update(dt: number) {
    const g = this.g
    if (this.result && this.result.until < g.time) this.result = undefined
    if (this.bout || this.gallery) {
      const outcome = this.bout ? this.bout.update(dt) : this.gallery!.update()
      if (outcome === 'left') this.cancel('You left the event')
      else if (outcome) this.finish(outcome === 'won', 'Down for the count')
    } else if (this.circuit) {
      if (!g.state.driving) return this.cancel()
      if (g.car.speed > 0.85 && !this.circuit.launched) {
        this.circuit.launched = true
        this.start = g.time
      }
      if (this.circuit.launched && distance(g.car, this.gate!) < 11.5) {
        if (++this.circuit.gate === lapGates.length) this.finish(true)
        else g.cue('ping')
      }
    } else if (this.heist) {
      const { van, seated } = this.heist
      if (!van.active || !van.hp) return this.finish(false, 'Van out of action')
      if (!seated) {
        if (g.state.driving && g.car === van) {
          this.heist.seated = true
          g.heat(4)
        } else if (g.state.driving || distance(g.player, van) > 55) this.cancel('You left the van behind')
      } else if (!g.state.driving || g.car !== van) this.finish(false, 'Van abandoned')
      else if (!g.state.stars && distance(g.player, heistSpot) >= clearance) this.finish(true)
    }
  }
}
