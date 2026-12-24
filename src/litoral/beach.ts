import type { Gear } from '../city/litoral/gear.ts'
import type { Life } from '../life/life.ts'
import type { Form, Choice } from '../life/counters.ts'
import { footpath } from '../life/footpath.ts'
import { goods } from '../life/pocket.ts'
import type { Station } from '../life/places.ts'
import { beachSpeakers, coast } from '../litoral.ts'
import type { Actor } from '../physics.ts'
import type { Simulation } from '../simulation.ts'
import { angle, clamp, distance, forward, type Point, type Pose } from '../world.ts'
import {
  balls,
  beachedBoats,
  cabinSites,
  courtBall,
  dancers,
  lifeguards,
  ringOpen,
  shoreGuests,
  team,
} from './pitches.ts'

export const onCourt = (p: Point) => Math.abs(p.x - coast.court.x) < 5.3 && Math.abs(p.z - coast.court.z) < 9.5

/** One sim body per nearby guest. Distant postcard batches only draw the
 * undisturbed poses. Shoved or frightened guests stay on their own rig. */
class Visitor {
  body?: Actor
  hidden = false
  rise: number
  private until = 0
  private detour?: Point
  private checkPath = 0
  private readonly facing: Pose
  constructor(
    readonly home: Pose,
    readonly towel = false,
    private readonly role: 'walker' | 'friend' = 'walker'
  ) {
    this.rise = towel ? 0 : 1
    this.facing = towel ? { ...home, yaw: angle(home.yaw + Math.PI) } : home
  }
  get moving() {
    const a = this.body
    return !!(
      a?.active &&
      ((this.towel && this.rise > 0) || a.fall || a.down || a.panic || a.reaction || distance(a, this.home) > 0.06)
    )
  }
  clear() {
    if (this.body?.active) this.body.active = false
    this.hidden = false
    this.rise = this.towel ? 0 : 1
    this.detour = undefined
    this.checkPath = 0
  }
  update(g: Simulation, dt: number) {
    const p = g.player
    let a = this.body
    // Distant beachgoers have standing stand-ins out to 96 m. Keep a
    // fallen guest's actual pose until that representation is out of sight.
    const radius = a?.active ? (a.dead ? 105 : 48) : 36
    if (
      (p.x - this.home.x) ** 2 + (p.z - this.home.z) ** 2 > radius ** 2 &&
      !(a?.active && a.dead && distance(a, p) <= radius)
    ) {
      this.clear()
      return
    }
    if (!a) {
      a = this.body = g.space.actor(this.role)
      a.active = false
    }
    if (!a.active) {
      a.recline(this.towel)
      if (!g.space.canSpawn(a, this.facing)) {
        this.hidden = true
        return
      }
      a.reset(this.facing)
      this.hidden = false
      this.rise = this.towel ? 0 : 1
      this.until = 0
    }
    const away = distance(a, this.home)
    const gap = distance(a, p)
    const startled = a.reaction > 0.19 || a.stunned || a.panic || a.fall || a.down
    if (startled || away > 0.13) this.until = g.time + 1.85
    if (this.towel) {
      // No one unfolds their towel under a parked car or into Ilie's feet.
      const stayUp = g.time < this.until || away > 0.05 || (this.rise > 0 && gap < 1.3)
      if (!stayUp && this.rise === 1 && !g.space.fits(a, 0.74, 1.67, this.facing.yaw, false, 0, a)) {
        this.until = g.time + 0.6
      }
      this.rise = a.fall || a.down ? 1 : clamp(this.rise + (stayUp || this.until > g.time ? 3.1 : -1.6) * dt, 0, 1)
      if (this.rise < 0.5) a.yaw = this.facing.yaw
      a.recline(this.rise < 0.5)
      if (this.rise < 0.5) {
        if (a.speed) a.seek(0, 0, 19, dt)
        return
      }
    }
    if (a.dead) return
    const looking = Math.atan2(a.x - p.x, a.z - p.z)
    if (a.panic > 1.25 && away < 4.7) {
      this.detour = undefined
      a.walk(looking + Math.PI, this.rise > 0.62 ? 3.6 : 0, dt)
      return
    }
    // A sliding body can land on the wrong side of an umbrella or car.
    // Ask for a corner only after an uninterrupted return has stalled.
    if (this.detour && distance(a, this.detour) < 0.22) this.detour = undefined
    if (away > 0.65 && !startled && a.speed < 0.5 && g.time > this.checkPath) {
      const path = footpath(g.space, a, this.home)
      this.detour = path && path.length > 2 ? path[1] : undefined
      this.checkPath = g.time + 0.95
    }
    const goal = this.detour ?? this.home
    const back = Math.atan2(a.x - goal.x, a.z - goal.z)
    const behind = angle(looking - this.facing.yaw)
    const interested = gap < 2.7 && this.rise === 1 && !g.state.driving
    const facing = this.facing.yaw + (interested ? clamp(behind, -1.15, 1.15) : 0)
    a.walk(back, away < 0.035 || a.panic ? 0 : Math.min(1.75, away * 5), dt, away > 0.64 ? back : facing)
  }
}

class Ball {
  body?: Actor
  vertical = 0
  spin = 0
  heading = 0
  private retry = 0
  constructor(
    readonly home: Pose,
    readonly match = false
  ) {}
  reset() {
    if (this.body) this.body.active = false
    this.retry = 0
  }
  update(g: Simulation, dt: number) {
    let a = this.body
    if (!a?.active) {
      if (g.time < this.retry || distance(g.player, this.home) > 52) return
      if (!a) {
        a = this.body = this.match ? g.space.ball(this.home, 0.21, 0.27) : g.space.ball(this.home, 0.494, 0.48)
        a.active = false
      }
      if (!g.space.canSpawn(a, this.home)) return
      a.reset(this.home)
      this.vertical = this.spin = 0
    }
    if (distance(g.player, a) > 66 || (this.match && distance(this.home, a) > 14 && distance(g.player, a) > 10)) {
      this.reset()
      return
    }
    // A ball that drifts out to sea can reappear when its pitch is clear.
    this.retry = g.time + 2.5
    if (a.speed > 0.05) this.heading = Math.atan2(a.velocity.x, a.velocity.y)
    this.spin += (a.speed * dt * 2) / a.w
    if (!a.lift && !this.vertical) return
    this.vertical -= 9.81 * dt
    a.lift += dt * this.vertical
    if (a.lift <= 0) {
      a.lift = 0
      if (this.vertical < -0.93) g.sound('sandBall', a)
      this.vertical = this.vertical < -0.65 ? -0.49 * this.vertical : 0
    }
  }
  kick(g: Simulation) {
    const a = this.body!
    const aim = forward(g.viewYaw, 10.8)
    a.body.setLinearVelocity({ x: aim.x, y: aim.z })
    this.vertical = 4.15
    a.lift = 0.048
    g.sound('serveBall', a)
  }
}

export const hints: [Station, string, string, string][] = [
  [
    'beach',
    'La fileu',
    'Join Dana for a doubles match',
    'Suntem trei la volei. Pe hârtie suntem patru. Dumneata ești ăla de pe hârtie?',
  ],
  [
    'seaClub',
    'La Salvamar',
    'Race out to the wreck',
    'Până la geamandură e voie. După geamandură trebuie să declari că te întorci.',
  ],
  [
    'board',
    'La șah',
    'Solve three puzzles by the lake',
    'Am dat mat în două mutări. M-au pus să refac partida. Era planul pe cinci.',
  ],
  [
    'camp',
    'La B.T.T.',
    'Get a summer pass and a Dacia',
    'Cu sindicatul e mai ieftin. Dacă te întreabă, am venit cu toții în aceeași Dacie.',
  ],
  [
    'discoteca',
    'La Ring',
    'Find the open-air disco',
    'Au zis să dansăm pe rând, să nu consumăm toți curent deodată.',
  ],
  [
    'forum',
    'La Forum',
    'Get a room and recover your health',
    'Am cerut cameră cu vedere la mare. Mi-au dat o vedere cu marea.',
  ],
  [
    'loudspeaker',
    'La Radio Vacanța',
    'Send a dedication over the loudspeakers',
    'Am cerut o dedicație pentru soacră-mea. Mi-au zis să vin cu ea în original.',
  ],
  [
    'lakeClub',
    'La bărci',
    'Slalom through the gates on the lake',
    'Barca e a statului. Dacă o întorci cu fundul în sus, paguba e a ta.',
  ],
]
const names = [
  'Luiza',
  'Mihai',
  'Geta',
  'Gică',
  'Nela',
  'Costel',
  'Cami',
  'Florin',
  'Lili',
  'Dinu',
  'Corina',
  'Sandu',
  'Anca',
  'Dorel',
  'Tina',
  'Tavi',
  'Lenuța',
  'Radu',
  'Alina',
  'Marcel',
  'Monica',
  'Vali',
  'Gabi',
  'Paul',
  'Ica',
  'Mitică',
  'Carmen',
  'Marius',
  'Oana',
  'Nelu',
  'Rodica',
]
const labels = {
  parasol: 'Umbrelă · Rest in the shade',
  chair: 'Șezlong · Take a break',
  screen: 'Paravan · Shelter from the wind',
  mattress: 'Saltea · Take a break',
  cooler: 'Ladă frigorifică · Cold Brifcor',
  bag: 'Bagaj · Read the luggage tag',
  sandals: 'Șlapi · Change your outfit',
  radio: 'Radio Vacanța · Tune in',
  float: 'Colac · Find the lifeguards',
  almanac: 'Almanah · Read the beach forecast',
  ball: 'Kick the beach ball',
  guest: 'Talk to ',
} as const

type Talk = { kind: Gear | 'ball' | 'guest'; body: Actor; index: number }

export class Beach {
  readonly guests = shoreGuests.map((row) => new Visitor(row.home, row.towel))
  readonly athletes = team.map((p) => new Visitor(p, false, 'friend'))
  readonly dancers = dancers.map((p) => new Visitor(p, false, 'friend'))
  readonly balls = balls.map((p) => new Ball(p))
  readonly courtBall = new Ball(courtBall, true)
  kick?: { ball: Ball; phase: number; reach: number }
  private active = false
  private lastBump = -20
  private selection?: Talk
  constructor(private readonly life: Life) {}
  clear() {
    this.active = false
    this.selection = undefined
    this.kick = undefined
    this.lastBump = -20
    for (const guest of this.guests) guest.clear()
    for (const athlete of this.athletes) athlete.clear()
    for (const dancer of this.dancers) dancer.clear()
    for (const ball of this.balls) ball.reset()
    this.courtBall.reset()
  }
  tick(dt: number) {
    const g = this.life.g,
      p = g.player
    // Include the distant sunbather silhouettes at both ends of the sand.
    if (p.x < 945 || p.x > 1188 || p.z < 590 || p.z > 1218) {
      if (this.active) this.clear()
      return
    }
    this.active = true
    for (const guest of this.guests) {
      guest.update(g, dt)
      const a = guest.body
      if (
        a?.active &&
        !a.dead &&
        a.reaction > 0.39 &&
        !a.fall &&
        !g.state.driving &&
        !g.state.stars &&
        g.time > g.lineEnd &&
        g.time > this.lastBump + 10 &&
        distance(g.hero, a) < 1.45
      ) {
        this.lastBump = g.time
        g.line('De pe plajă|Tovarășe, plaja e a tuturor. Prosopul e al meu!')
      }
    }
    for (const athlete of this.athletes) athlete.update(g, dt)
    if (ringOpen(this.life.hour)) for (const dancer of this.dancers) dancer.update(g, dt)
    else for (const dancer of this.dancers) dancer.clear()
    for (const ball of this.balls) ball.update(g, dt)
    this.courtBall.update(g, dt)
    if (this.kick) this.swing(dt)
  }
  private swing(dt: number) {
    const g = this.life.g,
      h = g.hero,
      k = this.kick!,
      a = k.ball.body
    if (!a?.active || !h.active || h.fall || h.down || h.stunned || g.transfer || g.action.airborne)
      return (this.kick = undefined)
    // Keep the ball live through the backswing. A running player can
    // overtake it or knock it out of reach before the shoe arrives.
    const start = k.phase
    k.phase += dt / 0.4
    if (start < 0.25) {
      k.reach = distance(h, a)
      if (k.reach > 1.35 || a.lift > 0.45) return (this.kick = undefined)
      const bearing = Math.atan2(h.x - a.x, h.z - a.z)
      h.yaw = angle(h.yaw + angle(bearing - h.yaw) * Math.min(1, (k.phase - start) / (0.25 - start)))
      if (k.phase >= 0.25) k.ball.kick(g)
    }
    if (k.phase >= 1) this.kick = undefined
  }
  bounce(a: Actor, speed: number) {
    const ball = this.courtBall.body === a ? this.courtBall : this.balls.find((b) => b.body === a)
    if (!ball || speed < 1.3) return
    if (!a.lift) ball.vertical = Math.min(5.5, speed * 0.32)
    this.life.g.sound('sandBall', a)
  }
  get talking() {
    return this.life.panel === 'plaja' ? this.selection : undefined
  }

  /** Prefer the object in view when several people and belongings share
   * a pitch. A windbreak or the volleyball net still blocks the handoff. */
  near() {
    const g = this.life.g,
      h = g.hero
    if (!this.active) return
    if (onCourt(h)) return { verb: 'Join Dana · Beach volleyball', act: () => this.life.show('beach') }
    if (cabinSites.some(({ x, z }) => Math.abs(x - h.x) < 2.65 && Math.abs(z - h.z) < 2.64))
      return { verb: 'Cabine · Change your outfit', act: () => this.life.show('wardrobe') }
    let best: Talk | undefined,
      score = Infinity
    const facing = forward(g.viewYaw, 1)
    g.space.each(h.x - 2.6, h.z - 2.6, h.x + 2.6, h.z + 2.6, (a) => {
      if (a === h || !a.active || a.fall || a.down || a.panic || a.lift > 0.45) return true
      const d = distance(h, a)
      if (d > 2.55) return true
      let kind: Talk['kind'],
        index = 0
      if (a.kind === 'walker') {
        index = this.guests.findIndex((v) => v.body === a)
        if (index < 0) return true
        kind = 'guest'
      } else if (a.kind === 'ball') {
        if (this.kick) return true
        index = this.balls.findIndex((b) => b.body === a)
        if (index < 0) return true
        kind = 'ball'
      } else if (a.scenery?.id.startsWith('plaja:')) {
        kind = a.scenery.id.split(':')[1] as Gear
        index = Math.floor(a.z + a.x)
      } else return true
      const range = a.person ? 2.55 : kind === 'screen' ? 2.15 : kind === 'ball' ? 1.23 : 1.85
      const ahead = ((a.x - h.x) * facing.x + (a.z - h.z) * facing.z) / Math.max(0.01, d)
      const rank = d - ahead * 0.62 - (kind === 'guest' || kind === 'ball' ? 0.22 : 0)
      if (d > range || rank >= score || (ahead < -0.36 && d > 1.14)) return true
      if (
        g.space.trace(
          { x: h.x, z: h.z, y: 1.43 },
          { x: a.x, z: a.z, y: Math.min(1.3, a.height * 0.7) },
          0,
          (b) => b === h || b === a
        ).actor
      )
        return true
      score = rank
      best = { kind, body: a, index }
      return true
    })
    if (!best) {
      if (lifeguards.some((p) => distance(p, h) < 2.65))
        return { verb: 'Salvamar · Find the swimming trials', act: () => this.findClub() }
      if (beachedBoats.some((p) => distance(p, h) < 3.2))
        return { verb: 'Barcă · Find boat hire', act: () => this.findClub() }
      if (beachSpeakers.some((p) => distance(p, h) < 1.85))
        return { verb: 'Radio Vacanța · Find the studio', act: () => this.life.trackStation('loudspeaker') }
      return
    }
    const target: Talk = best
    const title = labels[target.kind]
    return {
      verb: target.kind === 'guest' ? title + names[shoreGuests[target.index].seed] : title,
      focus: target.body,
      act: () => this.use(target),
    }
  }
  private findClub() {
    this.life.trackStation('seaClub')
    this.life.g.sound('buoy', this.life.g.hero)
    this.life.g.notice('Salvamar   /   Swimming and boats marked on the map')
  }
  private use(target: Talk) {
    const l = this.life,
      g = l.g
    const { index, body, kind } = target
    if (!body.active || distance(g.hero, body) > 2.6) return
    switch (kind) {
      case 'ball':
        this.kick = { ball: this.balls[index], phase: 0, reach: distance(g.hero, body) }
        return
      case 'sandals':
        return l.show('wardrobe')
      case 'parasol':
      case 'chair':
      case 'screen':
      case 'mattress':
        l.energy = Math.max(l.energy, g.time + 20)
        l.contactUntil = g.time + 0.75
        g.cue('key')
        g.notice('Pauză de plajă   /   20 s sprint boost')
        return
      case 'float':
        return this.findClub()
      default:
        this.selection = target
        l.show('plaja')
        if (kind === 'radio') g.cue('tune')
        if (kind === 'almanac') g.cue('paper')
    }
  }
  get atRadio() {
    const t = this.talking
    return !!(t?.kind === 'radio' && t.body.active && distance(t.body, this.life.g.hero) < 2)
  }
  page(request: () => void): Form {
    const l = this.life,
      g = l.g
    if (!this.selection) return l.holiday.page('holiday')
    const { kind, index } = this.selection
    const to = (id: Station, title: string, detail: string): Choice => ({
      title,
      detail,
      badge: 'GPS',
      select: () => l.trackStation(id),
    })
    const key =
      g.pocket.book.hotelKey === 0
        ? to('lostKey', 'Cheia de la 208', 'Look in the sand opposite the wreck')
        : g.pocket.book.hotelKey === 1
          ? to('catalin', 'La Obelisc', 'Return the key to Cătălin')
          : to('loudspeaker', 'La microfon', 'Meet Gelu at Radio Vacanța')
    const back = { title: 'Pe plajă', detail: 'Back to the beach', select: () => l.close() }
    const issuer = 'Costinești · Plaja Tineretului'
    if (kind === 'cooler')
      return {
        issuer,
        title: 'Brifcor la gheață',
        text: '„Rece, rece! De la picioarele mele. Frigiderul e în revizie.”',
        choices: [
          {
            title: 'O sticlă de Brifcor',
            detail: 'Keep in your bag · health and sprint boost',
            badge: goods.fizz.price + ' lei',
            select: () => {
              if (
                this.talking?.kind === 'cooler' &&
                this.talking.body.active &&
                distance(this.talking.body, g.hero) < 2
              )
                l.purchase('fizz')
            },
          },
          back,
        ],
      }
    if (kind === 'radio')
      return {
        issuer,
        title: 'Radio Vacanța',
        text: '„Se primesc dedicații. Rugăm ascultătorii să precizeze și pentru care Dana.”',
        choices: [
          {
            title: 'Pentru Dana',
            detail: 'Request “Ultimul tren spre mare” on the beach PA',
            badge: '1 leu',
            select: request,
          },
          key,
          back,
        ],
      }
    if (kind === 'bag')
      return {
        issuer: 'Bagaje · Biroul de obiecte pierdute',
        title: 'Hotel Forum',
        text:
          g.pocket.book.hotelKey === 2
            ? '„Cheile se lasă la recepție. Cătălin, asta e pentru tine.”'
            : '„Dacă găsiți o cheie cu 208 pe ea, mă cheamă Cătălin. Dacă găsiți bani, tot pe mine mă cheamă.”',
        choices: [key, to('forum', 'La recepție', 'Book a room at Hotel Forum'), back],
      }
    if (kind === 'almanac')
      return {
        issuer: 'Almanah estival · Buletin meteo',
        title: 'Timp probabil',
        text: [
          'Soare în tot județul. Cetățenii care au prins nori vor recupera sâmbătă.',
          'Mâine se încălzește apa mării. Între 6:00 și 6:15, pe partea cu numere pare.',
          'Vânt slab, din sectorul de stat. În sectorul privat nu s-a aprobat încă.',
        ][index % 3],
        choices: [
          to('seaClub', 'La Salvamar', 'Swim or row to the wreck'),
          to('lakeClub', 'Pe lac', 'Try the boat slalom'),
          back,
        ],
      }
    const [id, title, detail, line] = hints[index % hints.length]
    const speaker = names[shoreGuests[index].seed]
    const choices = [to(id, title, detail)]
    if (g.pocket.book.hotelKey < 2) choices.push(key)
    if (g.pocket.book.bag.fizz)
      choices.push({
        title: 'Împărțim un Brifcor?',
        detail: '+12 health · 40 s sprint · keep the empty',
        badge: '−1 Brifcor',
        select: () => {
          if (
            this.talking?.kind !== 'guest' ||
            !this.talking.body.active ||
            distance(this.talking.body, g.hero) > 2.6
          )
            return
          if (!g.pocket.eat('fizz')) return l.error('Check your bag for Brifcor.')
          l.close()
          l.energy = Math.max(l.energy, g.time + 40)
          g.hero.hp = g.state.health = Math.min(100, g.hero.hp + 12)
          g.cue('bite')
          g.line(speaker + '|Să trăiești! Ține sticla, măcar atâta să se întoarcă la popor.')
          g.notice('Brifcor   /   40 s sprint   ·   +1 empty')
          g.save(g.state)
        },
      })
    choices.push(back)
    return { issuer, title: 'De vorbă pe plajă', speaker, text: '„' + line + '”', choices }
  }
}
