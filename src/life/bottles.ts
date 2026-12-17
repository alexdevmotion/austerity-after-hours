import { distance } from '../world.ts'
import { bottleSites, stations } from './places.ts'
import type { Life } from './life.ts'
import type { Form, Choice } from './counters.ts'

const value = (n: number) => (n === 1 ? '1 leu' : n + ' lei')
type Site = (typeof bottleSites)[number]

/** Empties left out for collection are separate from the family's bag
 * holding a place in line. Turning them in can't forfeit a place. */
export class Bottles {
  last?: Site
  lifted = -10
  constructor(private life: Life) {}

  get pinned() {
    const p = this.life.g.waypoint
    return p ? bottleSites.findIndex((s) => s.at === p) : -1
  }
  get status() {
    const pin = bottleSites[this.pinned]
    if (pin)
      return {
        label: 'Sticle și borcane   /   Colectare',
        title: pin.title,
        hint: 'Find the blue carrier. Press E to collect the empties.',
      }
    if (this.life.g.waypoint === stations.returns)
      return {
        label: 'Alimentara   /   Ambalaje',
        title: 'Sticle și borcane',
        hint: 'Walk past IEȘIRE to Nina’s window at the left end of the shop.',
      }
  }
  private available(i: number) {
    return !!bottleSites[i] && !(this.life.g.pocket.book.collected & (1 << i))
  }
  track(i: number) {
    const g = this.life.g
    if (!this.available(i)) return this.life.error('Already collected. The next paid shift brings a new delivery.')
    if (g.plan.restricted || g.plan.ride)
      return this.life.error('Finish your current mission before changing the route.')
    this.life.close()
    g.plan.track(null)
    g.waypoint = bottleSites[i].at
  }
  refresh() {
    if (this.pinned >= 0 && !this.available(this.pinned)) this.life.g.waypoint = stations.returns
  }
  nearby() {
    const g = this.life.g,
      h = g.hero
    for (let i = 0; i < bottleSites.length; i++) {
      const site = bottleSites[i],
        p = site.at
      if (Math.abs(h.x - p.x) > 1.77 || distance(h, p) > 1.77 || !this.available(i)) continue
      if (g.space.trace({ x: h.x, y: 1.26, z: h.z }, { ...p, y: 0.24 }, 0, (a) => a.person).actor) continue
      return {
        verb: 'Pick up ' + site.count + ' empties',
        act: () => {
          if (!g.pocket.collectGlass(i)) {
            this.refresh()
            return g.notice('Already collected   /   I   Bag')
          }
          this.last = site
          this.lifted = g.time
          this.life.contactUntil = g.time + 0.89
          g.sound('bottles', p)
          if (g.waypoint === p || (!g.waypoint && !g.plan.tracking && !this.life.holding))
            g.waypoint = stations.returns
          g.notice('Sticle și borcane   /   ' + g.pocket.book.empties + ' in bag   ·   Return at Alimentara')
        },
      }
    }
  }
  private redeem(bread: boolean) {
    const g = this.life.g,
      p = g.pocket
    if (this.life.panel !== 'returns' || distance(g.hero, stations.returns) > 2.35) return
    const n = p.book.empties
    if (n < (bread ? 6 : 2))
      return this.life.error(
        bread ? 'Nina needs six empties for a loaf.' : 'Bring a pair of empty bottles or jars.'
      )
    if (!p.returnGlass(bread)) return this.life.error('Check your bag and try again.')
    this.life.close()
    this.life.contactUntil = g.time + 0.89
    g.sound('returns', stations.returns)
    const result = bread ? 'Pîine   /   1 loaf for 6 empties' : 'Ambalaje   /   +' + value(Math.floor(n / 2))
    g.notice(result + '   ·   ' + p.book.empties + ' left in bag')
  }
  form(counter: boolean): Form {
    const g = this.life.g,
      b = g.pocket.book
    const n = b.empties,
      pairs = Math.floor(n / 2)
    const choices: Choice[] = []
    if (counter) {
      choices.push(
        {
          title: 'În numerar',
          detail: 'Return each pair for 1 leu',
          badge: '+' + value(pairs),
          select: () => this.redeem(false),
        },
        {
          title: 'La schimb',
          detail: 'Trade six for one loaf · no ration stamp',
          badge: '6 → 1',
          select: () => this.redeem(true),
        }
      )
    } else {
      choices.push({
        title: 'Alimentara · Ambalaje',
        detail: 'Nina · left of the exit',
        badge: 'GPS',
        select: () => this.life.trackStation('returns'),
      })
    }
    const nearest = bottleSites
      .map((site, i) => ({ site, i, metres: distance(g.player, site.at) }))
      .filter(({ i }) => this.available(i))
      .sort((a, b) => a.metres - b.metres)
    if (nearest.length) {
      for (const { site, i, metres } of nearest.slice(0, counter ? 1 : 3)) {
        choices.push({
          title: site.title,
          detail: 'Collect ' + site.count + ' empties · ' + Math.ceil(metres) + ' m',
          badge: 'GPS',
          select: () => this.track(i),
        })
      }
    } else {
      choices.push({
        title: 'Uzina 23 August',
        detail: 'Finish a paid shift for a new delivery',
        badge: 'GPS',
        select: () => this.life.trackStation('foreman'),
      })
    }
    return {
      issuer: counter ? 'Alimentara   /   Ambalaje' : 'Sacoșa mea   /   Ambalaje',
      title: 'Sticle și borcane',
      speaker: counter ? 'Nina' : undefined,
      text: counter
        ? 'Sticlele aici, vă rog. Să nu fie ciobite. Vă dau banii sau luați o pîine?'
        : 'Take the blue carriers to Nina. She pays 1 leu for each pair, or a loaf for six. Milk, cooking oil and Brifcor leave a bottle too.',
      stamp:
        n +
        ' in bag   ·   ' +
        (bottleSites.length - nearest.length) +
        ' / ' +
        bottleSites.length +
        ' carriers collected',
      choices,
    }
  }
}
