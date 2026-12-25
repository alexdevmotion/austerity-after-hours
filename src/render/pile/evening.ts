import * as T from 'three'
import type { GuestId } from '../../pile/guests.ts'
import { midnight, revelionBeats as beats, shutterAt, type Scene } from '../../pile/scenes.ts'
import type { Performer } from '../legends/view.ts'
import { rail } from './balcony.ts'
import type { Dishes } from './dishes.ts'
import { along, length, sitter, way, Sitter } from './guests.ts'
import { candlesAt, chairs, heart, ilieSeat, lean, order } from './plan.ts'
import type { Stage } from './stage.ts'

const { sin, PI, max, min, floor } = Math
const { smoothstep: smooth, lerp } = T.MathUtils
/** The moments the camera cuts, when nobody sees who sits down. */
const cuts = [0, 4.7, 9.4, 14]
const doorbell = 1.4
type Place = { who: Sitter; id: GuestId | 'ilie'; seat: number; came: number; path: [number, number][] }

const face = new T.Vector3()
const centre = new T.Vector3(4.95, 1.05, -17.1)
const lens = new T.Vector3(2.36, 1.5, -17.06)

/** Ten people, one table, ninety-six seconds. */
export class Company {
  readonly places: Place[] = []
  private readonly ilie: Sitter
  private before = -1
  constructor(
    private readonly stage: Stage,
    private readonly dishes: Dishes,
    hero: Performer
  ) {
    this.ilie = new Sitter('ilie', hero, 0)
  }
  /** Seat the people of one scene. A dish only needs his mother. */
  gather(scene: Scene) {
    this.dismiss()
    const list: GuestId[] = scene.kind === 'dish' ? ['mama'] : scene.guests.map((g) => g.id)
    list.forEach((id, i) => {
      const seat = order[i]
      const who = sitter(id)
      this.stage.borrow(who.root)
      this.places.push({ who, id, seat, came: 0.4 + i * doorbell, path: way(seat) })
    })
    this.stage.borrow(this.ilie.root)
    this.ilie.dressed = scene.kind === 'revelion'
    this.places.push({ who: this.ilie, id: 'ilie', seat: ilieSeat, came: 0, path: way(6) })
    this.before = -1
  }
  dismiss() {
    this.dishes.helpings.visible = false
    for (let i = 0; i < 10; i++) {
      this.dishes.fork(i, undefined)
      this.dishes.glasses.put(i, undefined, 0)
    }
    for (const p of this.places) {
      p.who.held = undefined
      if (p.who !== this.ilie) p.who.root.removeFromParent()
    }
    this.places.length = 0
  }
  seatOf = (id: string) => {
    const p = this.places.find((q) => q.id === id)
    return p && (p.id === 'contele' ? -1 : p.seat)
  }
  /** Eyes of whoever is speaking, for glances and for the lens. */
  private eyes(p: Place) {
    return face.set(
      p.who.root.position.x,
      lerp(1.2, 1.58, p.id === 'contele' ? 1 : p.who.now.stand),
      p.who.root.position.z
    )
  }

  dish(scene: Scene, dt: number) {
    const id = scene.dish!
    const t = scene.time
    const at = heart(id)
    const [mama, ilie] = this.places
    const cut = this.before < 0
    this.before = t
    const down = smooth(t, 0.15, 1.35)
    mama.who.sit(chairs[mama.seat])
    Object.assign(mama.who.want, { stand: 0, speak: scene.said ? 1 : 0, eat: 0 })
    mama.who.want.look.copy(t < 1.9 || (t > 2.9 && t < 3.6) ? at : this.eyes(ilie))
    mama.who.update(t, dt, cut)

    const him = ilie.who
    const shelf = id === 'muzica',
      tree = id === 'brad' || id === 'lumina'
    // Beside the shelf and beside the fir, never between them and the lens.
    const spot = shelf
      ? { x: at.x - 0.51, z: at.z - 0.38, yaw: -2.21 }
      : tree
        ? { x: at.x + 0.55, z: at.z - 0.35, yaw: 2.14 }
        : {
            x: lean(at.x),
            z: -17.88,
            yaw: PI,
          }
    him.sit(undefined, spot)
    const release = smooth(t, 1.4, 1.85)
    Object.assign(him.want, { stand: 1, bend: tree ? 0.15 : (0.25 + 0.75 * down) * (1 - release), speak: 0 })
    him.now.stand = 1
    him.now.bend = him.want.bend
    him.want.look.copy(release < 0.6 ? at : face.copy(this.eyes(mama)))
    const wide = {
      boeuf: 0.15,
      sarmale: 0.15,
      vin: 0.1,
      cafea: 0.07,
      muzica: 0.15,
      brad: 0.05,
      lumina: 0.1,
    } as Partial<Record<string, number>>
    const apart = wide[id] ?? 0.14
    // From his chest to the cloth, on a short arc.
    const forward = shelf ? [0.8, 0.6] : tree ? [-0.84, 0.54] : [0, 1]
    const held = new T.Vector3(spot.x + forward[0] * 0.36, 1.13, spot.z + forward[1] * 0.36)
    const lift = new T.Vector3().lerpVectors(held, at, down)
    lift.y += 0.07 * sin(PI * down)
    him.held = {
      at: tree ? new T.Vector3(at.x, id === 'brad' ? 1.25 : 1.1, at.z) : lift,
      apart,
      grip: 1 - release,
    }
    him.update(t, dt, cut)
    const part = this.dishes.parts.get(id)
    if (part) {
      const rest = heart(id)
      part.visible = true
      part.position.set(lift.x, lift.y - (rest.y - this.dishes.rest(id).y), lift.z)
      if (down >= 1) part.position.copy(this.dishes.rest(id))
    }
  }

  /** Along the rail, looking up. */
  balcony(t: number, dt: number, star: T.Vector3) {
    const cut = this.before < beats.balcony[0]
    this.before = t
    this.places.forEach(({ who, id }, i) => {
      const spot = rail(i, id === 'ilie')
      who.root.visible = !!spot
      if (!spot) return
      who.sit(undefined, spot)
      Object.assign(who.want, {
        stand: 1,
        eat: 0,
        drink: 0,
        toast: 0,
        speak: id === 'ilie' ? 0.6 : 0,
        lean: 0,
        bend: 0,
      })
      who.now.stand = 1
      who.want.clap = (i * 3 + Math.floor(t / 1.7)) % 5 === 0 ? 1 : 0
      who.want.look.copy(star).lerp(face.set(star.x, star.y + 6 * sin(i * 2.1), star.z), 0.6)
      who.update(t, dt, cut)
    })
  }
  revelion(scene: Scene, dt: number) {
    const t = scene.time
    const shot = max(0, cuts.filter((c) => t >= c).length - 1)
    const opened = cuts[min(shot, 3)]
    const cut = this.before < 0 || t < this.before || t - this.before > 0.5
    this.before = t
    const said = scene.said
    const speaker = this.places.find((p) => p.id === (said?.who ?? 'ilie'))
    this.places.forEach((p, i) => {
      const { who } = p
      const { want } = who
      const ilie = p.id === 'ilie'
      // Coming in from the hall, one ring of the bell after another.
      const seated = t >= beats.table[0] || (!ilie && i === 0 && t > cuts[1]) || (!ilie && p.came + 2.7 < opened)
      if (!seated) {
        if (ilie) {
          who.sit(undefined, { x: 5.72, z: -19.35, yaw: 0.25 })
          Object.assign(want, { stand: 1, speak: 0, clap: 0 })
          want.look.set(5, 1.5, -21)
        } else if (i === 0) {
          who.sit(undefined, { x: 6.45, z: -18.95, yaw: 0.75 })
          Object.assign(want, { stand: 1, speak: said?.who === 'mama' ? 1 : 0 })
          want.look.set(5, 1.45, -20.6)
        } else {
          const run = max(0, t - p.came) * 1.5
          const at = along(p.path, run)
          who.root.visible = t >= p.came
          if (run < length(p.path)) {
            who.sit(undefined, at)
            who.walk(t, 1.5)
            return
          }
          who.sit(undefined, { x: at.x, z: at.z, yaw: PI })
          Object.assign(want, { stand: 1, speak: 0.6 * (0.5 + 0.5 * sin(t * 1.3 + i)) })
          want.look.copy(centre).setY(1.2)
        }
        who.now.stand = 1
        who.update(t, dt, cut)
        return
      }
      who.root.visible = true
      who.sit(chairs[p.seat])
      this.behave(p, i, t, speaker, !!said)
      if (t < beats.table[0] + 0.1) who.now.stand = 0
      who.update(t, dt, cut || (t - dt < beats.quiet[0] && t >= beats.quiet[0]))
    })
    // Some people do not come out in photographs. Their glass does.
    const exposing = !!scene.shutter && !scene.captured
    const shy = this.places.find((p) => p.id === 'contele')
    if (shy && exposing) shy.who.root.visible = false
    this.glasses(t, exposing)
  }

  private behave(p: Place, i: number, t: number, speaker: Place | undefined, talking: boolean) {
    const { who } = p
    const { want } = who
    const mine = talking && speaker === p
    const slow = floor(t / 2.3 + i * 0.37)
    Object.assign(want, { stand: 0, eat: 0, drink: 0, toast: 0, clap: 0, lean: 0, bend: 0, speak: mine ? 1 : 0 })
    if (speaker && !mine) want.look.copy(this.eyes(speaker))
    else {
      // He talks to the whole table, one face at a time.
      const other = this.places[(i + 1 + (slow % (this.places.length - 1))) % this.places.length]
      want.look.copy(this.eyes(other))
    }
    if (t < beats.dark[0]) {
      const hungry = !mine && (slow + i) % 4 !== 0
      if (t > beats.table[0] - 1) want.eat = hungry ? 0.9 : 0
      if (!mine && (slow * 7 + i * 3) % 11 === 0) Object.assign(want, { eat: 0, drink: 1 })
      if (hungry && (slow + i) % 4 !== 1) {
        const [x, z] = chairs[p.seat].plate
        want.look.set(x, 0.8, z)
      }
    } else if (t < beats.candles[0]) {
      if (t < beats.dark[0] + 1.1) want.look.set(4.95, 2, -17.1)
      if (p.id === 'ilie' && t > beats.dark[0] + 2.6) Object.assign(want, { stand: 1 })
    } else if (t < beats.toast[0]) {
      if (p.id === 'ilie') want.stand = t < 57 ? 1 : 0
      const [x, y, z] = candlesAt[i % 2]
      if (t < 55.4 || (slow + i) % 3 === 0) want.look.set(x, y, z)
    } else if (t < beats.balcony[0]) {
      want.stand = t > 62.6 + i * 0.13 ? 1 : 0
      want.toast = t > 64.3 + (i % 3) * 0.12 && t < 67.3 ? 1 : 0
      want.drink = t >= 67.3 + (i % 4) * 0.1 && t < 69 ? 1 : 0
      want.clap = t >= 69.4 && (i % 3 !== 1 || t > 70.4) ? 1 : 0
      if (want.toast) want.look.set(4.95, 1.42, -17.1)
      else if (t > 69) want.look.copy(this.eyes(this.places[(i + 3 + slow) % this.places.length]))
    } else if (t < beats.quiet[0]) {
      want.look.copy(lens)
      want.lean = 1
      want.speak = 0
      if (p.seat === 8) who.sit(undefined, { x: 7.12, z: -17.86, yaw: PI / 2 - 0.1 })
      if (p.id === 'contele') who.sit(undefined, { x: 7.2, z: -16.72, yaw: PI / 2 })
      if (p.seat === 8 || p.id === 'contele') want.stand = who.now.stand = 1
      if (p.id === 'ilie') {
        // The timer runs. So does he.
        const late = t < shutterAt - 1.7
        if (late) {
          who.sit(undefined, { x: 3.02, z: -17.9, yaw: -PI / 2 + 0.4 })
          want.stand = who.now.stand = 1
          want.lean = 0
        }
      }
    } else {
      // Everyone has gone home, which for some is across the hall.
      const stays = p.id === 'ilie' || p.id === 'mama'
      who.root.visible = stays
      const [x, y, z] = candlesAt[1]
      want.look.set(x, y, z)
      if (p.id === 'ilie' && t > 90.4 && t < 94.6) want.look.copy(this.eyes(this.places[0]))
    }
  }

  private glasses(t: number, exposing: boolean) {
    const { glasses } = this.dishes
    this.dishes.helpings.visible = t > cuts[2] && t < beats.quiet[0]
    for (let i = 0; i < 10; i++) {
      const p = this.places.find((q) => q.seat === i)
      const m = p?.who.now
      const up = p && p.id !== 'contele' && m ? max(m.toast, m.drink) : 0
      const drunk = t > 68 ? 0.35 : t > beats.table[0] ? 1 - 0.3 * ((t * 0.02 + i * 0.13) % 1) : 1
      const full = t >= beats.quiet[0] ? 0.08 + 0.1 * ((i * 0.37) % 1) : p?.id === 'contele' ? 1 : drunk
      const eats = !!p && p.id !== 'contele' && m!.eat > 0.45 && up < 0.1 && t < beats.dark[0]
      this.dishes.fork(
        i,
        eats ? p.who.palm : undefined,
        eats ? p.who.root.rotation.y : 0,
        eats ? smooth(p.who.palm.y, 0.88, 1.1) : 0
      )
      const lifted = up > 0.35 || (exposing && p?.id === 'contele')
      glasses.put(i, lifted ? p!.who.palm : undefined, full, m ? 0.9 * smooth(m.drink, 0.5, 1) : 0)
    }
  }
}
