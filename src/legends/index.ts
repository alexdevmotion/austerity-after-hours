import type { Form, Page } from '../life/counters.ts'
import type { Life } from '../life/life.ts'
import { Dracula, draculaPages } from './dracula/index.ts'
import { draculaStart, draculaStations, draculaStops } from './dracula/places.ts'
import { Hagi, hagiPages } from './hagi/index.ts'
import { hagiStart, hagiStations, hagiStops } from './hagi/places.ts'
import type { Legend } from './legend.ts'
import { Nadia, nadiaPages } from './nadia/index.ts'
import { nadiaStart, nadiaStations, nadiaStops } from './nadia/places.ts'

export type LegendPage =
  | (typeof hagiPages)[number]
  | (typeof nadiaPages)[number]
  | (typeof draculaPages)[number]
  | (typeof legendStops)[number]['id']
export const legendStops = [...hagiStops, ...nadiaStops, ...draculaStops] as const
export { draculaStart, draculaStations, hagiStart, hagiStations, nadiaStart, nadiaStations }

/** The three guests. At most one is active. */
export class Legends {
  readonly hagi: Hagi
  readonly nadia: Nadia
  readonly dracula: Dracula
  readonly all: readonly Legend[]
  private readonly stations: readonly (readonly string[])[]
  constructor(life: Life) {
    this.hagi = new Hagi(life)
    this.nadia = new Nadia(life)
    this.dracula = new Dracula(life)
    this.all = [this.hagi, this.nadia, this.dracula]
    this.stations = [hagiStops, nadiaStops, draculaStops].map((stops) => stops.map((s) => s.id))
  }
  get active(): Legend | undefined {
    return this.all.find((l) => l.active)
  }
  get time() {
    return this.active?.time ?? 0
  }
  private host(page: string) {
    return this.all.find((l, i) => l.pages.includes(page) || this.stations[i].includes(page))
  }
  hosts(page: Page): page is LegendPage {
    return !!this.host(page)
  }
  page(page: LegendPage): Form {
    return this.host(page)!.page(page)
  }
  get status() {
    for (const l of this.all) if (l.status) return l.status
  }
  reset() {
    for (const l of this.all) l.reset()
  }
}
