import { redone } from '../paperwork.ts'
import { clamp } from '../world.ts'
import { dial, Wireless } from './wireless.ts'
import { foundBook } from './passbook.ts'
import type { Choice, Form } from './counters.ts'
import type { Life } from './life.ts'
import type { Station } from './places.ts'

export const programmeStart = 19,
  programmeDuration = 180
export const programmeMinutes = [0, 39, 92, 115, 158, 173] as const
export const programme = [
  'Telejurnal',
  'Uzina 23 August',
  'Economii de energie',
  'Schimbul de noapte',
  'Buletin meteo',
  'Închiderea programului',
] as const
const breaks = [...programmeMinutes, 99, 111, programmeDuration].sort((a, b) => a - b)
export type HouseholdPage = 'landing' | 'stove' | 'television' | 'broadcast' | 'neighbour' | 'phone' | 'wireless'

/** One evening channel, in local minutes from 19:00. The same schedule drives
 * the audio, the wall clock, the CRT and the lights in the block. */
export class Home {
  readonly wireless = new Wireless()
  power = false
  dial = 2
  panTime = -100
  constructor(readonly life: Life) {}
  reset() {
    this.power = false
    this.wireless.tune(0)
    this.dial = this.life.g.pocket.book.tuned ? 7 : 2
    this.panTime = -100
  }
  get flat() {
    const { x, z } = this.life.g.player
    const u = 17 - z,
      d = 618 - x
    return u > 1.61 && u < 23.33 && d < 28.16 && d > (u > 19.5 ? 13.5 : 15.41)
  }
  get inside() {
    return this.flat && this.life.g.player.z > -0.54
  }
  get listening() {
    if (this.wireless.channel && !this.life.broadcast && !this.power && !this.life.form?.speaker && this.flat)
      return this.wireless
  }
  get minute() {
    return Math.floor((this.life.hour - programmeStart) * 60 + 0.00001)
  }
  get blackout() {
    return this.minute >= 99 && this.minute < 111
  }
  get live() {
    return this.minute >= 0 && this.minute < programmeDuration
  }
  get segment() {
    if (!this.live) return -1
    let i = 0
    while (i + 1 < programmeMinutes.length && this.minute >= programmeMinutes[i + 1]) i++
    return i
  }
  get signal() {
    return this.blackout || !this.power || !this.live ? 0 : 1 - Math.min(1, Math.abs(this.dial - 7) * 0.189)
  }
  get message() {
    if (this.blackout) return 'Pană de curent   ·   Power returns at 20:51'
    if (!this.live) return 'Program TV   ·   19:00 – 22:00'
    if (this.dial !== 7)
      return (this.dial < 7 ? 'Turn right   →' : '←   Turn left') + '     ' + Math.round(this.signal * 100) + '%'
    return programme[this.segment] + '   ·   100%'
  }
  private skip() {
    const next = this.live ? (breaks.find((m) => m > this.minute) ?? 0) : 0
    this.life.setClock(programmeStart + next / 60)
    if (!this.blackout) this.life.g.cue('tune')
  }
  private setPower(on: boolean) {
    this.power = on
    if (on && this.wireless.channel) this.wireless.tune(0)
    if (!this.blackout) this.life.g.cue(on ? 'tvOn' : 'tvOff')
  }
  private listen(channel: number) {
    if (channel) {
      if (this.power) this.setPower(false)
      this.life.broadcast = false
    }
    this.wireless.tune(channel)
    this.life.g.cue(channel ? 'tune' : 'key')
    this.life.g.save(this.life.g.state)
  }
  private enter(wait = false) {
    if (wait) this.life.setClock(programmeStart)
    if (!this.power) this.setPower(true)
    this.life.show('broadcast')
  }
  private tune(step: number) {
    if (!this.live || this.blackout) return
    this.dial = clamp(this.dial + step, 0, 10)
    const g = this.life.g
    const found = this.dial === 7 && !g.pocket.book.tuned
    if (found) g.pocket.post('Telejurnal · programul 1', 0, {}, { tuned: true })
    g.cue(found ? 'stamp' : 'tune')
  }
  key(code: string) {
    if (code === 'ArrowLeft' || code === 'KeyA') this.tune(-1)
    else if (code === 'ArrowRight' || code === 'KeyD') this.tune(1)
    else if (code === 'Space') this.skip()
    else if (code === 'KeyR') {
      this.setPower(false)
      this.life.close()
    } else if (['Escape', 'KeyX', 'KeyE', 'Enter', 'KeyI'].includes(code)) this.life.close()
  }
  private cook(peas: boolean) {
    const l = this.life,
      g = l.g
    if (g.pocket.book.packed) return
    if (!g.pocket.prepare(peas)) {
      l.message =
        g.pocket.book.bag.orange > 97
          ? 'Leave room for two oranges from Anica. Take some to Mioara.'
          : peas
            ? 'Check the preserves counter and the oil ration, or buy an enamel pot at Unirea.'
            : 'Bring milk and bread from the morning queue.'
      g.cue('fail')
      return
    }
    g.state.health = g.hero.hp = 100
    l.energy = Math.max(l.energy, g.time + 60)
    this.panTime = g.time
    l.contactUntil = g.time + 0.89
    g.cue('tin')
    l.trackStation('neighbour')
    g.notice('Oala e gata   /   +60 s sprint   ·   Take a portion to No. 17', 5)
    g.save(g.state)
  }
  private share() {
    const l = this.life,
      g = l.g
    if (!g.pocket.share()) {
      l.message = 'Leave room for two oranges from Anica. Take some to Mioara.'
      g.cue('fail')
      return
    }
    l.close()
    g.plan.track(null)
    l.contactUntil = g.time + 0.89
    g.cue('bite')
    g.line('Tanti Anica|Săru’ mâna, Ilie. Pe farfuria ta ți-am pus două portocale. Du-te, că începe programul!')
    g.notice('Scara B   /   Two oranges from Anica', 5)
  }
  form(page: HouseholdPage): Form {
    const l = this.life,
      g = l.g,
      b = g.pocket.book
    const issuer = 'Blocul 32 · Scara B   /   ' + l.clockText
    const go = (id: Station, title: string, detail: string): Choice => ({
      title,
      detail,
      badge: 'GPS',
      select: () => l.trackStation(id),
    })
    const mail: Choice[] = b.letter
      ? [
          {
            title: 'Scrisoare de la Anica',
            detail: b.answered ? 'Our postcard and her reply' : 'A note and a parcel from No. 17',
            badge: b.answered ? 'P.T.T.R.' : 'New',
            select: () => l.show('reply'),
          },
        ]
      : []
    const toTv = go('television', 'Televizorul', 'Settle in for the evening programme')
    const cook = go('stove', 'La bucătărie', 'Make supper at No. 16')
    const supper = go('neighbour', 'Apartamentul 17', 'Bring Anica the extra portion')
    switch (page) {
      case 'landing':
        return {
          issuer,
          title: 'Avizierul scării',
          speaker: 'Bilet pentru Ilie',
          text: g.state.supply
            ? 'A venit apa caldă! Cine a lăsat ligheanul albastru la etajul trei să vină să și-l ia.'
            : 'Dacă pui de mâncare, vezi și de Anica de la 17. A venit de la schimbul trei. Iar ne-au oprit căldura.',
          stamp: 'Ap. 16   ·   First door on the left',
          choices: [
            ...(g.state.supply
              ? [
                  {
                    title: 'Dă drumul la apă',
                    detail: 'Warm up for a sprint boost',
                    badge: g.state.supply === 'block' ? '120 s' : '60 s',
                    select: () => l.warmUp(true),
                  },
                ]
              : []),
            ...(g.state.supply === 'block'
              ? [
                  {
                    title: 'Dă și la vecini',
                    detail: 'Pirate 3 relays, then open the city circuit for good.',
                    badge: Math.min(3, g.state.hacked.length) + ' / 3',
                    select: () => {
                      if (g.state.hacked.length < 3) {
                        l.message = 'Choose Radio relays on the City map to track the nearest one.'
                        g.cue('fail')
                        return
                      }
                      g.state.supply = 'city'
                      l.close()
                      g.cue('win')
                      g.line('Tanti Anica|E caldă până-n Militari! Să vezi acum ce ne vine la întreținere.')
                      g.hand(redone)
                      g.save(g.state)
                    },
                  },
                ]
              : []),
            b.packed ? supper : cook,
            toTv,
            go(
              'phone',
              'Telefonul',
              b.passbook ? 'Check for deliveries at the food shop' : 'Find Dad’s savings book beside the phone'
            ),
            go('wireless', 'Radioul Gloria', 'Music and shortwave news beside the TV'),
            ...mail,
          ],
        }
      case 'wireless':
        return {
          issuer: 'Scara B   /   Ap. 16',
          title: 'Gloria 3',
          text: 'Aparat cu baterii',
          choices: [
            ...dial.map((p, index) => ({
              title: p.title,
              detail: p.detail,
              badge: p.band,
              select: () => this.listen(index + 1),
            })),
            { title: 'Oprit', detail: 'Switch off', select: () => this.listen(0) },
          ],
        }
      case 'neighbour':
        return {
          issuer,
          title: 'Apartamentul 17',
          speaker: 'Tanti Anica',
          text: b.packed
            ? 'Tu ești, Ilie? Ai grijă cum pășești. N-a mai venit nimeni să schimbe becul pe scară.'
            : g.state.supply
              ? 'Am scos dopul de la cadă să văd dacă se duce. Se duce. Mai vine, nu?'
              : 'Mi-am pus încă un pulover. Caloriferul e tot rece. Dacă-ți rămâne o porție, bate la mine.',
          choices: [
            b.packed
              ? {
                  title: 'Poftă bună!',
                  detail: 'Share the hot meal',
                  badge: '+2 oranges',
                  select: () => this.share(),
                }
              : cook,
            toTv,
          ],
        }
      case 'stove':
        return {
          issuer,
          title: 'În bucătărie',
          text: b.packed
            ? 'Your second portion is ready. Carry it down the hall before starting another batch.'
            : 'Cook for two. A hot supper restores all health and gives you a minute of faster running. Save the second portion for Anica.',
          choices: b.packed
            ? [supper, toTv]
            : [
                {
                  title: 'Mazăre scăzută',
                  detail: b.pot
                    ? 'One tin · your enamel pot saves the oil'
                    : 'One tin of peas and one bottle of oil',
                  select: () => this.cook(true),
                },
                {
                  title: 'Lapte cu pâine',
                  detail: 'One loaf and one bottle of milk',
                  select: () => this.cook(false),
                },
                go('shelf', 'Raionul conserve', 'Buy peas at Alimentara without queuing'),
              ],
        }
      case 'phone':
        return {
          issuer: 'Telefon · Alimentara',
          title: 'Alo, ați primit ceva?',
          speaker: 'Doina',
          text:
            (b.ration ? 'La lapte s-a terminat.' : 'Am și lapte și pâine, dacă veniți acum.') +
            (b.fruit ? ' S-au dat și portocalele.' : ' Au mai rămas portocale la tarabă.') +
            ' Mazăre avem destulă.',
          choices: [
            b.ration
              ? go('inspection', 'Schimbul doi', 'A paid shift brings the next delivery')
              : go('ration', 'Alimentara', 'Join the milk queue outside'),
            go('shelf', 'Conserve', 'Peas are always in stock'),
            b.packed ? supper : cook,
            {
              title: b.passbook === 4 ? 'Dacia tatei' : 'Libretul tatei',
              detail:
                b.passbook === 4
                  ? l.family.portrait
                    ? 'See our family portrait'
                    : 'Visit Dad in Satul Nou'
                  : b.passbook
                    ? 'Check the CEC draw'
                    : 'Pick up the green book beside the phone',
              badge: 'CEC',
              select: () => foundBook(l),
            },
            ...mail,
          ],
        }
      case 'television':
        return {
          issuer,
          title: 'Programul de seară',
          text: this.blackout
            ? 'The power is out until 20:51. The set on the left runs on batteries.'
            : 'Three hours on a single channel. Tune the aerial with ← and →. The whole block goes dark at 20:39.',
          stamp: '19:00   ·   Telejurnal     /     21:38   ·   Meteo',
          choices: [
            this.live
              ? { title: 'Urmărește programul', detail: 'Watch the television', select: () => this.enter() }
              : {
                  title: 'Așteaptă ora 19',
                  detail: 'Wait until the evening broadcast',
                  select: () => this.enter(true),
                },
            {
              title: this.power ? 'Oprește televizorul' : 'Pornește televizorul',
              detail: this.power ? 'Switch off' : 'Switch on and keep walking',
              select: () => {
                this.setPower(!this.power)
                l.close()
              },
            },
            b.packed ? supper : cook,
            go('wireless', 'Radioul Gloria', 'Music and news during the blackout'),
          ],
        }
      case 'broadcast':
        return { issuer, title: 'Programul 1', text: '', choices: [] }
    }
  }
}
