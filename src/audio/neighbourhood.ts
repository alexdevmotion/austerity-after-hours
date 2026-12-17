import { counters } from '../city/queue-life.ts'
import { eveningFlight, fightPlaza, heistSpot, portGallery } from '../outer.ts'
import { landmarks } from '../outer-capital.ts'
import { clamp, distance, kiosks, type Point } from '../world.ts'
import type { SoundPlace, SoundScene } from '../audio.ts'
import type { Clip, Field, Loop } from './field.ts'
import { Apartment, Factory, Village, volume, type Earshot } from './locations.ts'
import type { Speaker } from './program.ts'
import type voices from './voices.json'
import { Gloria } from './wireless.ts'
import { place } from '../life/places.ts'
import { familySpeechEnd } from './family-lines.ts'

const groups = {
  'La coadă': ['lastInLine', 'bottles', 'bag', 'ration', 'paperBag', 'arrival'],
  'La ghișeu': ['ticket', 'fileCopy'],
  Clienți: ['change', 'biscuit', 'paperBag'],
  Cofetărie: ['coffee', 'tray'],
  'La uzină': ['punchClock', 'lathe', 'bus'],
  'La masă': ['clay', 'polenta'],
} as const satisfies Record<string, readonly (keyof typeof voices)[]>
export type LocalSource = keyof typeof groups | 'Televizor'

const far: Earshot = { d: Infinity, pan: 0 }
const sittingRoom = place('alimentara', 10.556, 27.15)
const carousel = { x: 584, z: 94 }
const freighter = { x: -126, z: 767 }

/** The six kiosks, the car and shop radios all draw from one programme.
 * Stop looking for a voice when leaving a place so no line follows the
 * player down the street or starts over a story conversation. */
export class Neighbourhood {
  private people: Loop
  private press: Loop
  private organ: Loop
  private propellers: Loop
  private grill: Loop
  private stove: Loop
  private apartment: Apartment
  private gloria?: Gloria
  private preparing = false
  private factory: Factory
  private village: Village
  private pen: GainNode
  private flyby = 0
  private nextSnuffle = 0
  private nextClink = 0
  private nextGulls = 0
  private nextHorn = 0
  private nextRoar = 0
  private nextWord = 0
  private cursors = new Map<LocalSource, number>()
  private group?: { source: keyof typeof groups; pos: Earshot }
  private ring = false
  private celebrationEnd = 0
  music = 0

  constructor(private f: Field) {
    this.apartment = new Apartment(f)
    this.factory = new Factory(f)
    this.village = new Village(f)
    this.people = f.loop('chatter', f.space)
    this.press = f.loop('mill', f.space)
    this.organ = f.loop('carousel', f.outside)
    this.propellers = f.loop('turboprop', f.outside)
    this.grill = f.loop('pan', f.space)
    this.stove = f.loop('fire', f.space)
    this.pen = f.bus(f.space, 1)
  }

  get source() {
    return this.apartment.airing ? 'Televizor' : this.group?.source
  }

  get telecast() {
    return this.apartment.airing
  }

  get celebrating() {
    return this.f.ctx.currentTime < this.celebrationEnd
  }

  get quietZone() {
    return this.village.active
  }

  pause() {
    this.village.pause()
    this.gloria?.pause()
  }

  select() {
    if (this.apartment.airing) return this.apartment.select()
    if (!this.group) return
    const now = this.f.ctx.currentTime
    if (now < this.nextWord) return
    const { source, pos } = this.group
    const lines = groups[source]
    const i = this.cursors.get(source) ?? 0
    this.cursors.set(source, (i + 1) % lines.length)
    this.nextWord = now + 11 + Math.random() * 6
    return { clip: lines[i], source, level: 0.31 + 0.27 * volume(pos, 10), pan: pos.pan * 0.71 }
  }

  /** Let the spectators react to high points, not to every strike. */
  cheer(bell = false) {
    const now = this.f.ctx.currentTime
    if (!bell && (!this.ring || now < this.nextRoar)) return
    this.nextRoar = now + (bell ? 3.8 : 2.5) + Math.random()
    const side = Math.random() > 0.5 ? -1 : 1
    this.f.shot(
      'crowd',
      now + 0.12,
      bell ? 0.32 : 0.21,
      0.55 * side,
      0.89 + Math.random() * 0.17,
      this.f.outside,
      bell ? 3.2 : 1.45
    )
    this.f.shot('crowd', now + 0.19, bell ? 0.22 : 0.15, -0.71 * side, 1.08, this.f.outside, bell ? 2.5 : 1.08)
  }

  supper() {
    const now = this.f.ctx.currentTime
    this.celebrationEnd = now + 5.2
    this.pen.gain.setTargetAtTime(0, now, 0.021)
    this.f.shot('supper', now + 0.035, 0.57, 0, 1, this.f.music)
  }

  update(
    dt: number,
    time: number,
    scene: SoundScene,
    driving: boolean,
    cityMusic: boolean,
    stars: number
  ): Speaker | undefined {
    const f = this.f,
      now = f.ctx.currentTime
    const { player, yaw, feast } = scene
    const rightX = Math.cos(yaw),
      rightZ = -Math.sin(yaw)
    const listen = (p: Point, height = 0): Earshot => {
      const dx = p.x - player.x,
        dz = p.z - player.z
      const d = Math.hypot(dx, dz, height)
      return { d, pan: (0.93 * (dx * rightX + dz * rightZ)) / Math.max(1, d) }
    }
    const nearest: Partial<Record<SoundPlace['kind'], Earshot>> = {}
    this.apartment.update(scene, listen, time, cityMusic && stars < 2)
    if (scene.atWireless || scene.wireless) {
      this.gloria ??= new Gloria(f)
      if (!this.preparing) void f.prepareWireless()
      this.preparing = true
      this.gloria.update(scene.wireless, scene.atWireless ? { d: 0.69, pan: -0.15 } : listen(sittingRoom, 0.4))
    } else {
      this.preparing = false
      this.gloria?.pause()
    }
    const conversation = !!scene.family && scene.family.time < familySpeechEnd
    const choir = this.village.update(
      scene,
      listen,
      driving,
      conversation || this.celebrating || stars >= 2,
      cityMusic
    )
    this.factory.update(scene, listen, time, driving)
    for (const p of scene.flat ? [] : (scene.places ?? [])) {
      if (Math.abs(p.x - player.x) > 85 || Math.abs(p.z - player.z) > 85) continue
      const spot = listen(p)
      if (spot.d < (nearest[p.kind]?.d ?? Infinity)) nearest[p.kind] = spot
    }
    const village = distance(player, landmarks.village) < 85
    const queue = nearest.queue ?? far,
      shop = nearest.shop ?? far,
      pen = nearest.ignat ?? far
    const factory = nearest.factory ?? far
    const food = village && !feast ? far : (nearest.food ?? far)
    const office = scene.liberated || scene.flat ? far : listen(counters[0].line[1])
    const produce = scene.liberated || scene.flat ? far : listen(counters[1].line[1])
    const ring = listen(fightPlaza)
    this.ring = scene.venue === 'fight'
    let pos = far
    let source: keyof typeof groups | undefined
    const hear = (point: Earshot, label: keyof typeof groups) => {
      if (point.d >= pos.d) return
      pos = point
      source = label
    }
    hear(queue, 'La coadă')
    hear(office, 'La ghișeu')
    hear(produce, 'Clienți')
    hear(shop, 'Clienți')
    hear(factory, 'La uzină')
    hear(food, village ? 'La masă' : 'Cofetărie')
    if (pos.d > 9.5 || driving || stars >= 2 || scene.intro || scene.venue || scene.shift || this.celebrating)
      source = undefined
    if (source !== this.group?.source) this.nextWord = now + 2.41 + Math.random() * 0.82
    // Let the player approach the clerk and finish the exchange before
    // bringing the passers-by back into the foreground.
    if (scene.dialogue) this.nextWord = Math.max(this.nextWord, now + 3.25)
    this.group = source ? { source, pos } : undefined

    const cabin = driving ? (scene.cabin ? 0.23 : 0.56) : 1
    const audience = ring.d < pos.d ? ring : pos
    const level = audience === ring ? (this.ring ? 0.17 : 0.085) : pos === factory ? 0.05 : 0.139
    this.people(
      level * volume(audience, audience === ring ? 36 : 22) * cabin,
      this.ring ? 0.86 : 1,
      audience.pan * 0.53,
      0.29
    )
    this.grill(0.152 * volume(food, 16) * cabin, village ? 0.84 : 1.07, food.pan, 0.17)
    this.stove(village && feast ? 0.18 * volume(food, 29) * cabin : 0, 0.88, food.pan, 0.19)
    const yard = listen(heistSpot)
    const nearLine = factory.d < yard.d
    this.press(
      nearLine ? 0.21 * volume(factory, 48) * cabin : 0.13 * volume(yard, 105) * cabin,
      nearLine ? 1 : 0.81,
      (nearLine ? factory : yard).pan * 0.58,
      0.24
    )
    this.pen.gain.setTargetAtTime(feast ? 0 : cabin, now, 0.026)
    if (!feast && pen.d < 19 && now >= this.nextSnuffle) {
      this.nextSnuffle = now + 4.7 + Math.random() * 4
      f.shot(
        Math.random() < 0.5 ? 'pigGrass' : 'pigSnuffle',
        now + 0.07,
        0.48 * volume(pen, 24),
        pen.pan,
        0.89 + Math.random() * 0.19,
        this.pen
      )
    }
    if (!driving && pos !== factory && pos.d < 11 && now > this.nextClink) {
      this.nextClink = now + 4.9 + Math.random() * 4.6
      const clip: Clip =
        pos === office || pos === shop ? 'paperFold' : Math.random() > 0.5 ? 'glassMilk' : 'glassBag'
      f.shot(clip, now + 0.14, 0.17 * volume(pos, 17), pos.pan, 0.85 + Math.random() * 0.36)
    }

    const plane = eveningFlight(time)
    const air = listen(plane, plane.y - 1.6)
    const velocity = this.flyby && dt > 0 ? (air.d - this.flyby) / dt : 0
    this.flyby = air.d
    const propeller = (0.51 * volume(air, 302)) / (1 + (air.d / 125) ** 2)
    this.propellers(propeller, 343 / (343 + clamp(velocity, -72, 72)), air.pan, 0.11)
    const port = listen(portGallery)
    if (port.d < 166 && now > this.nextGulls) {
      this.nextGulls = now + 9.3 + Math.random() * 9.4
      f.shot('gulls', now + 0.08, 0.26 * volume(port, 188), port.pan, 0.86 + Math.random() * 0.21, f.outside)
    }
    const ship = listen(freighter)
    if (ship.d < 197 && now > this.nextHorn) {
      this.nextHorn = now + 28 + Math.random() * 16
      const amount = volume(ship, 286)
      for (const pitch of [98, 123, 146, 196.8]) {
        const gain = (pitch > 160 ? 0.024 : 0.061) * amount
        f.note('triangle', now + 1.6, pitch, 1.63, gain, ship.pan, 0.983, 0.24, f.outside, true)
        f.note('sine', now + 2.06, pitch, 1.94, gain * 0.4, -ship.pan * 0.73, 1, 0.33, f.outside, true)
      }
    }

    const ride = listen(carousel)
    const organ = cityMusic || driving ? volume(ride, 64) : 0
    this.organ(organ * (driving ? 0.09 : 0.39), 1 + 0.003 * Math.sin(time * 2.8), ride.pan, 0.19)
    this.music = this.celebrating || scene.flat ? 1 : Math.max(organ, choir)
    if (!cityMusic || scene.liberated || village || this.music > 0.06) return
    let radio = far
    const offer = (p: Earshot) => {
      if (p.d < radio.d) radio = p
    }
    for (const [i, p] of kiosks.entries()) {
      if (!scene.hacked?.includes(i) && Math.abs(p.x - player.x) < 24 && Math.abs(p.z - player.z) < 24)
        offer(listen(p))
    }
    offer(shop)
    offer(factory)
    offer(queue)
    offer(food)
    const amount = volume(radio, 24)
    if (amount < 0.005) return
    this.music = Math.max(this.music, amount)
    return { level: amount * (radio === factory ? 0.14 : 0.21), pan: radio.pan }
  }
}
