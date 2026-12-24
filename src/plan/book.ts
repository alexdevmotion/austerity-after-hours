import { cast } from '../cast.ts'
import type { Simulation } from '../simulation.ts'
import { destinations, timetable } from '../life/transit.ts'
import { fountainStops } from '../city/riverPath.ts'
import { stations } from '../life/places.ts'
import { metroStops } from '../metro-stops.ts'
import { distance, district, kiosks, race, type Point } from '../world.ts'
import { garageName, garageOrder } from '../fleet.ts'
import { still } from './workbench.ts'
import { fileSteps, windows } from '../paperwork.ts'
import { jobs, offices, papers, tapes, type Job } from './districts.ts'
import { bonus, stamp } from './archive.ts'
import { challenges, clockText, isChallenge, record, venues } from '../night/venues.ts'
import { printed } from '../subtitles.ts'
import './book.css'

const pages = ['plan', 'tapes', 'city', 'capital', 'night', 'protocol'] as const
type Page = (typeof pages)[number]
const titles = ['Plan', 'Casete', 'City', 'Bus', 'After dark', 'Protocol']
const rumours = [
  {
    id: 'portocale',
    title: 'Aprovizionare',
    hint: 'Three short honks outside APROZAR. The queue remembers.',
    found: 'Fresh oranges. First delivery since 1986.',
    at: windows[1],
  },
  {
    id: 'viteza',
    title: 'Anul vitezei',
    hint: 'A long boulevard. A speedometer stuck at 198.9.',
    found: 'Y toggles the VHS camera.',
    at: { x: 3.5, z: 132 },
  },
  {
    id: 'protocol',
    title: 'Coloana oficială',
    hint: 'Volga or 500 E. Two honks in front of the Palace.',
    found: 'The red carpet belongs to the people.',
    at: { x: 0, z: -395 },
  },
]
const symbols: Record<Job, string> = {
  press: '<path d="M7 10V3h14v7M4 10h20l2 13H2L4 10ZM8 19h12M7 14h2m4 0h2m4 0h2M11 7h6"/>',
  power: '<path d="M16 1 4 15h8l-1 10 12-15h-9l2-9Z"/>',
  video:
    '<rect x="2" y="4" width="24" height="18" rx="1"/><circle cx="8" cy="12" r="3"/><circle cx="20" cy="12" r="3"/><path d="M8 19h12"/>',
  taxi: '<path d="M3 16v-3l4-7h14l4 7v7H3v-4Zm0-3h22M6 20v4m16-4v4M7 16h3m8 0h3M11 3h6"/>',
  rally:
    '<path d="M5 25V2m1 2h17v12H6"/><path fill="currentColor" stroke="none" d="M5 4h6v6H5zm12 0h6v6h-6zm-6 6h6v6h-6z"/>',
}
const icon = (id: Job) =>
  '<svg viewBox="0 0 28 26" stroke="currentColor" fill="none" stroke-width="2.1">' + symbols[id] + '</svg>'
const metres = (here: Point, to: Point) => Math.round(distance(here, to)) + ' m'
const set = (id: string) => document.getElementById(id)!
export const mapView = `
<div id="map" hidden>
  <aside id="ledger">
    <header><span class="caps"><i></i> București &nbsp; / &nbsp; Arhiva subterană</span><h2>Planul cincinal</h2></header>
    <div id="tabs">${pages.map((p, i) => '<button data-map="' + p + '"><kbd>' + ['L', 'V', 'O', 'B', 'N', '0'][i] + '</kbd> ' + titles[i] + '</button>').join('')}</div>
    <div id="pages"></div>
    <div id="task-line"><button data-map="back"><kbd>M</kbd> Back to city</button><span>Click a road or trail · Right-click to clear</span></div>
  </aside>
  <div id="atlas">
    <canvas width="1440" height="1440" id="cityMap" aria-label="Roads, activities and transit in Bucharest, the mountains and Costinești"></canvas>
    <div id="legend"><span>◆ Story</span><span>01 Street job</span><span>● GPS</span><span>● Miliția</span></div>
  </div>
  <section id="replay" hidden></section>
</div>`

/** Keep menu choices in the HUD. Only a committed pin or a posted record
 * affects play. Re-entering the map restores the page and current selection. */
export class FieldBook {
  page: Page = 'plan'
  subway = false
  private previous?: Simulation
  private result?: Simulation['plan']['result']
  private lastTape?: Simulation['plan']['lastTape']
  private file?: Job
  private replay = false
  private current = 0
  private message = ''
  private destination(g: Simulation, target: Point) {
    if (g.raceIndex >= 0 || g.plan.ride || g.plan.restricted) return
    g.plan.track(null)
    g.waypoint = target
  }
  close() {
    this.replay = false
    this.message = ''
  }
  key(g: Simulation, code: string) {
    const tab: Record<string, string> = {
      KeyL: 'plan',
      KeyV: 'tapes',
      KeyO: 'city',
      KeyN: 'night',
      KeyB: 'capital',
      Digit0: 'protocol',
      KeyG: 'file',
      KeyX: 'cancel',
      KeyI: 'cinema',
    }
    const num = Number(code.replace(/^(Digit|Numpad)/, ''))
    if (this.page === 'capital') {
      if (code === 'KeyT') {
        this.choose(g, 'train')
        return true
      }
      if (this.subway && code !== 'Digit0') {
        const d = ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -1, ArrowDown: 1 } as Record<string, number>)[code]
        const n = metroStops.findIndex((s) => s === g.life.trackedMetro)
        const stop = d
          ? metroStops[((n < 0 ? 0 : n) + d + metroStops.length) % metroStops.length]
          : metroStops[num - 1]
        if (stop) {
          this.choose(g, 'stop-metro-' + stop.key)
          return true
        }
        if (['KeyE', 'Enter', 'NumpadEnter'].includes(code)) {
          this.choose(g, 'metro-walk')
          return true
        }
        if (num > 0) return true
      }
      if (code === 'KeyE' || code === 'Enter' || code === 'NumpadEnter') {
        this.choose(g, 'ride')
        return true
      }
      const d = ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -2, ArrowDown: 2 } as Record<string, number>)[code]
      const i = destinations.findIndex((s) => s === g.life.connection)
      const stop = d
        ? destinations[((i < 0 ? 0 : i) + d + destinations.length) % destinations.length]
        : destinations[num - 1]
      if (stop) {
        this.choose(g, 'stop-' + stop.key)
        return true
      }
    }
    const cityActions =
      this.page === 'city' && g.state.supply ? ['landing', g.state.supply === 'block' ? 'kiosk' : 'fountain'] : []
    const action =
      tab[code] ??
      cityActions[num - 1] ??
      (this.page === 'plan'
        ? jobs[num - 1]
        : this.page === 'tapes'
          ? tapes[num - 1]?.id
          : this.page === 'night' && challenges[num - 1]
            ? 'night-' + challenges[num - 1]
            : undefined)
    if (action) this.choose(g, action)
    return !!action
  }
  choose(g: Simulation, action: string) {
    const p = g.plan,
      a = p.archive
    const blocked = !!p.ride || p.restricted
    const inPlayer = this.replay
    this.replay = false
    this.message = ''
    if (pages.some((x) => x === action)) {
      if (action === 'capital') this.subway = false
      if (action === 'protocol' && !a.complete) this.message = 'Recover all five annexes for the Ministry fleet.'
      else this.page = action as Page
    } else if (action === 'train') {
      this.subway = !this.subway
    } else if (action === 'metro-walk') {
      const closest = timetable(g, true).picked
      if (!blocked && closest) g.life.pin('metro-' + closest.key)
    } else if (action.startsWith('stop-')) {
      this.page = 'capital'
      this.subway = action.startsWith('stop-metro-')
      if (!blocked) g.life.pin(action.slice(5))
    } else if (action === 'ride') {
      const stop = g.life.connection ?? destinations[0]
      if (this.page === 'capital' && !g.life.travel(stop.key)) this.message = g.life.cannotTravel
    } else if (action === 'cancel') {
      if (g.life.sunday.phase) g.life.sunday.stop()
      else if (g.night.active) g.night.cancel()
      else if (p.ride) {
        p.cancel('Run cancelled')
        g.plan.track(null)
      } else if (g.raceIndex >= 0) g.cancelRace()
      else g.plan.track(null)
    } else if (action === 'cinema') {
      const chosen = inPlayer && a.done.has(tapes[this.current].id) ? tapes[this.current].n : undefined
      this.page = 'tapes'
      if (!a.found) this.message = 'Recover a VHS tape first.'
      else if (!blocked) p.cinema.pin(chosen ?? (p.cinema.bonus ? 9 : undefined))
    } else if (action === 'file') {
      this.page = 'city'
      if (g.state.file < 3 && !blocked) {
        const prev = g.trackFile
        p.track(null)
        g.trackFile = !prev
      }
    } else if (action === 'circuit') this.destination(g, race[0])
    else if (action.startsWith('night-')) {
      this.page = 'night'
      const id = action.slice(6)
      if (isChallenge(id) && !blocked) {
        if (g.night.tracked === id) p.track(null)
        else g.night.pin(id)
      }
    } else if (action.startsWith('rumour-')) {
      const r = rumours.find((x) => 'rumour-' + x.id === action)
      if (r && !blocked) {
        if (g.pin === r.at) p.track(null)
        else this.destination(g, r.at)
      }
    } else if (action === 'story') p.track(null)
    else if (action === 'landing' && g.state.supply) this.destination(g, stations.landing)
    else if (action === 'fountain' && g.state.supply === 'city') {
      const nearest = fountainStops.reduce((a, b) => (distance(a, g.player) <= distance(b, g.player) ? a : b))
      this.destination(g, nearest)
    } else if (action === 'kiosk') {
      const left = kiosks
        .filter((_, i) => !g.state.hacked.includes(i))
        .sort((a, b) => distance(a, g.player) - distance(b, g.player))
      if (left.length) this.destination(g, left[0])
    } else if (action.startsWith('car-')) {
      const style = Number(action.slice(4))
      this.message = g.order(style)
        ? garageName(style) + ' is waiting by the kerb.'
        : g.canOrder
          ? 'No parking space. Find an open street.'
          : 'Order on foot once the streets are quiet and you’ve cleared the opening cordon.'
    } else if (action.startsWith('vhs-')) {
      this.page = 'tapes'
      const t = tapes.find((t) => t.id === action)
      if (!t) return
      this.current = t.n - 1
      this.replay = a.done.has(t.id)
      if (!blocked && !a.done.has(t.id)) p.track(p.tracking === t ? null : t)
    } else if (jobs.includes(action as Job)) {
      this.page = 'plan'
      const id = action as Job
      this.file = id
      if (!blocked) p.track(p.tracking === id ? null : id)
    }
  }
  update(g: Simulation, story: string) {
    const p = g.plan,
      a = p.archive,
      s = g.state,
      active = p.active
    if (g !== this.previous) {
      this.previous = g
      this.file = undefined
      this.replay = false
      this.current = 0
      this.message = ''
      this.subway = !!g.life.trackedMetro
      this.page =
        this.subway || g.life.connection || g.life.currentLot || (g.life.quick && !g.night.tracked && !p.tracking)
          ? 'capital'
          : g.night.active || g.night.tracked || g.night.near
            ? 'night'
            : g.trackFile || (s.supply && !p.tracking)
              ? 'city'
              : p.tracking && typeof p.tracking !== 'string'
                ? 'tapes'
                : 'plan'
    }
    if (this.lastTape !== p.lastTape) {
      this.lastTape = p.lastTape
      if (this.lastTape && !p.tracking) {
        this.current = this.lastTape.n - 1
        this.page = 'tapes'
        this.replay = false
      }
    }
    if (this.result !== p.result) {
      this.result = p.result
      if (this.result && !p.tracking) {
        this.file = this.result.id
        this.page = 'plan'
        this.replay = false
      }
    }
    const hot = g.raceIndex >= 0 || !!p.ride || !!g.night.active || !!g.life.sunday.phase
    const page = this.page
    const legend = set('legend')
    if (legend.dataset.page !== page) {
      legend.dataset.page = page
      legend.innerHTML =
        page === 'capital'
          ? '<span>★ Activity</span><span class="metro">M Metrou</span><span>● I.T.B.</span><span>● Miliția</span>'
          : '<span>◆ Story</span><span>01 Street job</span><span>● GPS</span><span>● Miliția</span>'
    }
    set('ledger').querySelector('h2')!.textContent =
      page === 'capital'
        ? g.life.quick
          ? 'București ’89'
          : this.subway
            ? 'Metrou M2'
            : 'I.T.B.'
        : 'Planul cincinal'
    for (const b of set('tabs').querySelectorAll('button')) {
      b.setAttribute('aria-pressed', String(b.dataset.map === page))
      b.hidden = b.dataset.map === 'protocol' && !a.complete
    }
    const locked = s.upstairs
      ? 'Take the lift back to the street.'
      : p.restricted
        ? 'You can scout the city now. Finish the current mission before starting another run.'
        : ''
    let rows = '',
      info = ''
    const count = (label: string, n: number, max: number) =>
      '<div class="book-count caps">' + label + ' <b>0' + n + ' / 0' + max + '</b></div>'
    if (page === 'plan') {
      rows = count('Stolen annexes', a.count, 5)
      for (const [i, id] of jobs.entries()) {
        const o = offices[id],
          selected = active === id,
          record = a.best[id]
        rows +=
          '<button data-map="' +
          id +
          '" class="entry" aria-pressed="' +
          selected +
          '" ' +
          (hot ? 'disabled' : '') +
          '><span class="tag">0' +
          (i + 1) +
          '</span>' +
          icon(id) +
          '<span class="entry-title">' +
          papers[id].name +
          '<small>' +
          district(o) +
          ' &nbsp; / &nbsp; ' +
          (o.car ? 'Drive' : 'On foot') +
          '</small></span>' +
          '<span class="entry-end">' +
          (id === 'rally' && a.medal ? '★ ' : a.done.has(id) ? '✓ ' : '') +
          (record ? stamp(id, record) : metres(g.player, o.goal)) +
          '</span></button>'
      }
      const job = jobs.find((j) => j === active) ?? this.file
      info = job
        ? '<b>' +
          offices[job].label +
          ' &nbsp; · &nbsp; ' +
          (p.ride
            ? 'In progress'
            : p.tracking === job
              ? 'GPS on'
              : job === 'rally' && a.medal
                ? '★ Erou al volanului'
                : a.done.has(job)
                  ? 'File recovered'
                  : 'Briefing') +
          '</b><p>' +
          papers[job].brief +
          '</p>' +
          (a.done.has(job)
            ? '<p class="scrap" lang="ro">' + papers[job].scrap + printed(papers[job].scrap) + '</p>'
            : '')
        : a.complete
          ? '<b>Garajul de protocol</b><p>The Party’s keys are yours. Open Protocol to order a car on the street.</p>'
          : '<b>Mara &nbsp; / &nbsp; Five missing pages</b><p>The Party buried its perks in the five-year plan. Pick a job to set GPS. Bring back all five pages for the Ministry fleet.</p>'
    } else if (page === 'tapes') {
      const show = p.cinema.pinned
        ? 'GPS on'
        : this.replay
          ? 'Reel 0' + (this.current + 1)
          : p.cinema.bonus
            ? 'Anexa zero'
            : 'Palace'
      rows =
        count('Under the counter', a.found, 8) +
        (a.found
          ? '<button data-map="cinema" class="cinema-pin" aria-pressed="' +
            p.cinema.pinned +
            '"><span><kbd>I</kbd> Cinema Popular</span><strong>' +
            show +
            ' ↗</strong></button>'
          : '') +
        '<div class="cassette-list">'
      for (const [i, t] of tapes.entries()) {
        const found = a.done.has(t.id)
        rows +=
          '<button class="cassette' +
          (found ? ' found' : '') +
          '" data-map="' +
          t.id +
          '" aria-pressed="' +
          (i === this.current) +
          '"><i></i><span>0' +
          t.n +
          '</span> ' +
          (found ? t.label : district(t)) +
          (p.tracking === t ? ' ◉' : '') +
          '</button>'
      }
      rows += '</div>'
      const t = tapes[this.current],
        have = a.done.has(t.id)
      info =
        '<b>' +
        (have
          ? t.label + ' &nbsp; / &nbsp; ' + t.voice
          : 'Tape 0' + t.n + ' &nbsp; / &nbsp; ' + (p.tracking === t ? 'GPS search area' : 'Select to search')) +
        '</b><p>' +
        (have ? t.transcript + printed(t.transcript) : t.clue) +
        '</p><p class="scrap">' +
        (a.radio
          ? 'Radio 89,9 &nbsp; / &nbsp; U on foot · R while driving.'
          : 'Find eight VHS tapes to tune in to Radio 89,9. Look for an open wooden crate.') +
        '</p>'
    } else if (page === 'capital') {
      const schedule = timetable(g, this.subway)
      rows = schedule.rows
      info = schedule.info
    } else if (page === 'night') {
      rows = count('After dark', challenges.filter((id) => record(id)).length, challenges.length)
      const selected = g.night.active ?? g.night.tracked
      for (const [i, id] of challenges.entries()) {
        const site = venues[id],
          best = record(id)
        rows += `<button data-map="night-${id}" class="entry" aria-pressed="${selected === id}" ${hot ? 'disabled' : ''}>
          <span class="tag">0${i + 1}</span><span class="entry-title">${site.title}
          <small>${site.site} &nbsp; / &nbsp; ${site.sport}</small></span>
          <span class="entry-end">${best ? '★ ' + clockText(best) : metres(g.player, site.goal)}</span></button>`
      }
      info = selected
        ? '<b>' +
          venues[selected].site +
          ' &nbsp; · &nbsp; ' +
          (g.night.active ? 'In progress' : 'GPS on &nbsp; / &nbsp; ' + metres(g.player, venues[selected].goal)) +
          '</b><p>' +
          venues[selected].sub +
          '</p>'
        : '<b>Drumul de centură</b><p>Choose an event to set GPS. Bring a car to the airport. Start the others on foot.</p>'
    } else if (page === 'city') {
      rows =
        '<button data-map="story" class="list-line"><b>◆ &nbsp; ' +
        (g.testDrive ? 'Garage' : 'Story') +
        '</b><span id="mapTask">' +
        story +
        '</span></button>' +
        '<button id="filePin" class="list-line" data-map="file" aria-pressed="' +
        g.trackFile +
        '"><b>G &nbsp; Dosar cu șină &nbsp; · &nbsp; ' +
        s.file +
        '/3</b><span id="fileProgress">' +
        fileSteps[s.file] +
        '</span></button>' +
        '<button data-map="circuit" class="list-line"><b>⚑ &nbsp; Midnight circuit</b><span id="record">' +
        (s.best ? 'Record &nbsp; ' + s.best.toFixed(2) + ' s' : 'Cross six gates. Drive to the flag to start.') +
        '</span></button>' +
        '<button data-map="kiosk" class="list-line"><b id="relays">Radio relays &nbsp; · &nbsp; ' +
        s.hacked.length +
        '/6</b><span>' +
        (s.supply === 'block' && s.hacked.length < 6 ? '2 &nbsp; · &nbsp; ' : '') +
        (s.hacked.length < 6
          ? 'Track the closest radio relay. Pirate it on foot to shed two stars.'
          : 'All six relays are free.') +
        '</span></button>'
      if (s.supply) {
        const home =
          '<button data-map="landing" class="list-line" aria-pressed="' +
          (g.pin === stations.landing) +
          '"><b>1 &nbsp; Scara B &nbsp; · &nbsp; Ap. 16</b><span>' +
          (s.supply === 'city'
            ? 'Warm up at home for a 60 s sprint boost.'
            : s.hacked.length < 3
              ? '120 s sprint boost. Take over ' +
                (3 - s.hacked.length) +
                ' more relay' +
                (s.hacked.length === 2 ? '' : 's') +
                ' to share the water.'
              : 'The relays are ready. Share the water at the noticeboard.') +
          '</span></button>'
        const river =
          s.supply === 'city'
            ? '<button data-map="fountain" class="list-line" aria-pressed="' +
              fountainStops.some((at) => at === g.pin) +
              '"><b>2 &nbsp; Dâmbovița &nbsp; · &nbsp; 38 °C</b><span>Walk to the nearest fountain for a 60 s sprint boost.</span></button>'
            : ''
        rows = home + river + rows
      }
      rows += count('Street rumours', bonus.filter((id) => a.done.has(id)).length, bonus.length)
      for (const r of rumours) {
        const found = a.done.has(r.id)
        rows +=
          '<button class="rumour" data-map="rumour-' +
          r.id +
          '" aria-pressed="' +
          (g.pin === r.at) +
          '"><span>' +
          (g.pin === r.at ? '◉ ' : found ? '★ ' : '? ') +
          r.title +
          '</span> ' +
          (found ? r.found : r.hint) +
          '</button>'
      }
      info = `<p><b>B</b> &nbsp; Biroul de repartizare · AFI Park 1<br><b>A</b> &nbsp; ${cast.alex}, contabilul &nbsp; &nbsp; <b>N</b> &nbsp; ${cast.nicu}, antenistul</p>`
    } else {
      const help = g.canOrder
        ? 'Pick a car for kerbside delivery. Existing damage stays.'
        : 'Order on foot after the opening escape, outside a chase or timed run.'
      rows =
        '<div class="book-count caps">Garajul de protocol <b>' +
        garageOrder.length +
        ' cars</b></div>' +
        '<div class="protocol-note" role="status">' +
        (this.message || help) +
        '</div><div class="fleet-list">'
      for (const [i, style] of garageOrder.entries())
        rows +=
          '<button data-map="car-' +
          style +
          '" aria-pressed="' +
          (s.style === style) +
          '"><strong>' +
          String(i + 1).padStart(2, '0') +
          '</strong> ' +
          garageName(style) +
          '</button>'
      rows += '</div>'
    }
    const shown = tapes[this.current]
    const watching = page === 'tapes' && this.replay && a.done.has(shown.id)
    const player = set('replay')
    set('atlas').hidden = watching
    player.hidden = !watching
    set('task-line').lastElementChild!.textContent = watching
      ? 'Pick another tape or eject to see the map.'
      : 'Wheel to zoom · Drag to pan · Right-click to clear'
    if (watching) {
      player.innerHTML =
        '<header><b>VHS</b> &nbsp; Arhiva subterană &nbsp; / &nbsp; 0' +
        shown.n +
        '</header><div class="television"><div class="playhead"><span>▶ PLAY</span><span>SP</span></div><img src="' +
        still(shown.n) +
        '" alt="' +
        shown.label +
        '"><div class="tracking-line"></div></div><div><button data-map="' +
        shown.id +
        '">↺ &nbsp; Replay</button><button data-map="tapes">⏏ &nbsp; Eject</button></div>'
    } else if (page === 'tapes' && a.done.has(shown.id))
      info =
        '<button class="still" data-map="' +
        shown.id +
        '" aria-label="Replay tape"><img alt="" src="' +
        still(shown.n) +
        '"><i>▶</i></button>' +
        info
    const node = set('pages')
    if (node.dataset.page !== page) node.scrollTop = 0
    node.dataset.page = page
    const oldFocus =
      document.activeElement instanceof HTMLElement && node.contains(document.activeElement)
        ? document.activeElement.dataset.map
        : undefined
    node.innerHTML =
      rows +
      (info ? '<section id="book-detail">' + info + '</section>' : '') +
      (hot
        ? '<button data-map="cancel" class="cancel"><kbd>X</kbd> Abandon ' +
          (g.life.sunday.phase
            ? 'PECO · ' + g.life.sunday.trip.title
            : g.night.active
              ? venues[g.night.active].title
              : p.ride
                ? papers[p.ride.id].name
                : 'circuit') +
          '</button>'
        : page !== 'protocol' && (this.message || locked)
          ? '<div id="book-hint">' + (this.message || locked) + '</div>'
          : '')
    if (oldFocus) node.querySelector<HTMLElement>('[data-map="' + oldFocus + '"]')?.focus({ preventScroll: true })
  }
}
