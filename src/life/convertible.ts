import { DaciaCabrio, Deux, Aro240, ParadeVolga, Sl280, Spider, Tramp, Uaz, vehicles } from '../fleet.ts'
import type { Simulation } from '../simulation.ts'
import { rainfall, tunnelCover } from './weather.ts'

/** Drizzle that still counts as fresh air. */
const wet = 0.12
const snowfall = 0.53

const remarks: Readonly<Record<number, string>> = {
  [ParadeVolga]: 'Ilie|Dau din mână. Poporul dă din cap.',
  [Deux]: 'Mara|Se leagănă ca vaporașul de pe Herăstrău. Numai că ăla are colaci.',
  [Spider]: 'Ilie|Două locuri. Spațiul locativ ne mai repartizează o familie.',
  [Sl280]: 'Mara|Zâmbește. Toată lumea crede că suntem de la ambasadă.',
  [Uaz]: 'Mara|Arcurile sunt de tractor. Tractorul le-a refuzat.',
  [Aro240]: 'Ilie|Ușile se scot. Ale mele sunt în balcon.',
  [DaciaCabrio]: 'Mara|Ia-o ușor la viraje. Plafonul era și el acolo cu un rost.',
  [Tramp]: 'Ilie|Bumbac, prelată și doi timpi. Ca la cort, dar cu volan.',
}
const chill = 'Mara|Fără plafon, iarna. E ca în apartament, doar că se mișcă.'
const plain = 'Ilie|Fără plafon. În sfârșit, ceva transparent.'
const shower = [
  'Mara|Plouă înăuntru. Trage prelata, că ne trece la contor!',
  'Ilie|Prima apă cu presiune pe ziua de azi.',
]
const dry = [
  'Mara|S-a oprit. Dă plafonul jos, să ne vadă vecinii.',
  'Ilie|S-a oprit ploaia. Probabil la nivel de cartier.',
]

/** The folding top of whichever open car the player drives, and what the
 * two people under it have to say. The weather decides, never a key. */
export class Convertible {
  raised = true
  private style = -1
  private aired = 0
  private quietUntil = 0
  private readonly said = new Set<string>()
  constructor(private readonly g: Simulation) {}

  /** The player is out in the wind: at the wheel with the top folded. */
  get open() {
    return this.g.state.driving && vehicles[this.g.state.style].open && !this.raised
  }

  tick(dt: number) {
    const g = this.g,
      { style, driving } = g.state
    // A tunnel is dry, but nobody folds the top for eight hundred metres.
    const covered = tunnelCover(g.player) > 0 && style === this.style
    const raised = covered ? this.raised : g.life.winter > snowfall || rainfall(g) > wet
    const turned = style === this.style && raised !== this.raised
    this.raised = raised
    if (style !== this.style) {
      this.style = style
      this.aired = 0
    }
    if (!driving || !vehicles[style].open) return
    if (turned && this.aired > 4) this.say(raised ? shower : dry)
    if (raised || Math.abs(g.speed) < 4) return
    this.aired += dt
    if (this.aired > 9) this.say([remarks[style], plain, chill])
  }

  private say(lines: readonly string[]) {
    const g = this.g
    if (g.time < Math.max(this.quietUntil, g.lineEnd + 3) || g.state.stars || g.plan.ride || g.night.active) return
    // Mara stays at home on an outing, so Ilie has only himself to talk to.
    const line = lines.find((l) => !this.said.has(l) && !(g.life.quick && l.startsWith('Mara')))
    if (!line) return
    this.said.add(line)
    this.quietUntil = g.time + 45
    g.line(line)
  }
}
