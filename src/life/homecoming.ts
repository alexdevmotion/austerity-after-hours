import { surname } from '../cast.ts'
import { familyCaptions, familyDuration } from '../audio/family-lines.ts'
import { landmarks } from '../outer-capital.ts'
import { familyPrint, keepFamilyPrint } from '../photo/album.ts'
import { distance } from '../world.ts'
import type { Life } from './life.ts'

export const homecoming = { ...landmarks.village.parking }

/** A private moment after collecting the CEC award. The parked vehicle, its
 * dents, the time of day and any active street simulation stay as they were. */
export class Homecoming {
  active = false
  time = 0
  private take = 0
  private invited = false
  angle = 0
  stock = 0
  shutter = false
  download = false
  captured = false
  saved = false
  error = ''
  private print = familyPrint()
  get portrait() {
    return this.print
  }

  constructor(private life: Life) {}

  get sound() {
    if (this.active) return { take: this.take, time: this.time }
  }
  get ready() {
    return this.time >= familyDuration
  }
  get line() {
    return familyCaptions.find((l) => this.time >= l.start && this.time < l.end)
  }

  get nearby() {
    const { g } = this.life
    return (
      g.state.prize &&
      g.pocket.book.passbook === 4 &&
      g.car === g.prizeCar &&
      distance(g.car, homecoming) < 21.5 &&
      (g.state.driving || distance(g.hero, g.car) < 3.15) &&
      !g.state.stars &&
      !g.state.upstairs &&
      !g.night.active &&
      g.raceIndex < 0 &&
      !g.transfer &&
      !g.plan.ride &&
      !g.plan.restricted &&
      !this.life.active &&
      !g.hero.down &&
      !g.hero.fall &&
      !g.action.airborne
    )
  }
  private get stopped() {
    return this.life.g.car.speed < 1.6
  }
  get prompt() {
    if (!this.nearby) return ''
    if (!this.stopped) return 'E|Stop for a family photo'
    return this.print ? 'E|Retake the family photo' : 'E|Show Dad the red Dacia'
  }
  get status() {
    const g = this.life.g
    if (g.waypoint !== homecoming && !this.nearby) return
    if (this.print && this.nearby) {
      return {
        label: `Familia ${surname}   /   Satul Nou`,
        title: 'Tata și cu mine',
        hint: 'One print above the radio, one at home beside the telephone.',
      }
    }
    const hint = !g.state.prize
      ? 'Open your bag and call the red Dacia from Dacia tatei.'
      : this.nearby
        ? 'Stop and press E to meet Dad at the gate.'
        : 'Drive the red 1300 to Satul Nou for a family portrait.'
    return { label: `Familia ${surname}   /   Satul Nou`, title: 'S-o vadă și tata', hint }
  }
  invite() {
    this.invited = true
  }
  entered() {
    const g = this.life.g
    if (!this.invited || !g.state.prize) return
    this.invited = false
    if (
      (g.waypoint && g.waypoint !== g.state.car) ||
      g.plan.tracking ||
      g.plan.restricted ||
      g.plan.ride ||
      g.state.stars ||
      g.night.active ||
      this.life.sunday.phase
    )
      return
    g.waypoint = homecoming
  }
  route() {
    const g = this.life.g
    if (g.plan.restricted || g.plan.ride || g.state.stars)
      return this.life.error('Finish your current trip first.')
    this.life.close()
    g.plan.track(null)
    g.waypoint = homecoming
  }

  start() {
    if (!this.nearby) return false
    const g = this.life.g
    if (!this.stopped) {
      g.notice('Stop the Dacia to meet Dad.')
      return true
    }
    if (g.waypoint === homecoming || g.waypoint === g.state.car) g.waypoint = null
    this.invited = false
    g.lineEnd = g.toastEnd = 0
    this.angle = this.stock = 0
    this.replay()
    if (this.print) this.time = familyDuration
    return true
  }
  private replay() {
    this.finish()
    this.take++
    this.active = true
  }
  finish() {
    this.active = this.shutter = this.download = this.captured = false
    this.time = 0
    this.error = ''
  }
  reset() {
    this.finish()
    this.invited = false
    this.print = familyPrint()
  }
  refresh() {
    if (this.active) return false
    const next = familyPrint()
    if (this.print === next) return false
    this.print = next
    return true
  }
  tick(dt: number) {
    if (this.active) this.time += dt
  }
  key(code: string) {
    if (!this.active) return
    if (code === 'Escape' || code === 'KeyX' || code === 'KeyE') return this.finish()
    if (code === 'KeyR') return this.replay()
    if (!this.ready) {
      if (code === 'Space') this.time = familyDuration
      return
    }
    if (this.captured) {
      if (code === 'Space') this.captured = false
      if (code === 'Enter' || code === 'NumpadEnter') this.download = true
      return
    }
    if (code === 'KeyF') this.stock = (this.stock + 1) % 3
    if (code === 'ArrowLeft' || code === 'KeyA') this.angle = (this.angle + 2) % 3
    if (code === 'ArrowRight' || code === 'KeyD') this.angle = (this.angle + 1) % 3
    if (code === 'Space') this.shutter = true
  }
  expose(thumb: string) {
    if (!this.active || !this.shutter || !this.ready) return
    this.shutter = false
    const result = keepFamilyPrint(thumb)
    if (result === undefined) return this.failed()
    this.error = ''
    this.captured = true
    this.print = thumb
    this.saved = result
    this.life.g.cue('shutter')
  }
  failed() {
    this.shutter = this.download = false
    this.error = 'Could not make the print. Try the shutter again.'
  }
}
