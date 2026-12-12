import type { Simulation } from '../simulation.ts'
import { distance, district, kiosks, race, type Point } from '../world.ts'
import { garageName, garageOrder } from '../fleet.ts'
import { still } from './workbench.ts'
import { fileSteps, windows } from '../paperwork.ts'
import { jobs, offices, papers, tapes, type Job } from './districts.ts'
import { bonus, stamp } from './archive.ts'
import './book.css'

const pages = ['plan', 'tapes', 'city', 'protocol'] as const
type Page = (typeof pages)[number]
const titles = ['Plan', 'Casete', 'City', 'Protocol']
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
    hint: 'A long boulevard. A speedometer stuck at 198,9.',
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
    <div id="tabs">${pages.map((p, i) => '<button data-map="' + p + '"><kbd>' + ['L', 'V', 'O', '0'][i] + '</kbd> ' + titles[i] + '</button>').join('')}</div>
    <div id="pages"></div>
    <div id="task-line"><button data-map="back"><kbd>M</kbd> Back to city</button><span>Click a road or trail · Right-click to clear</span></div>
  </aside>
  <div id="atlas">
    <canvas width="1440" height="1440" id="cityMap" aria-label="Bucharest roads and riverside trails with numbered activity sites and police positions"></canvas>
    <div id="legend"><span>◆ Story</span><span>01 Street job</span><span>● GPS</span><span>● Miliția</span></div>
  </div>
  <section id="replay" hidden></section>
</div>`

/** Keep menu choices in the HUD. Only a committed pin or a posted record
 * affects play. Re-entering the map restores the page and current selection. */
export class FieldBook {
  page: Page = 'plan'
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
      Digit0: 'protocol',
      KeyG: 'file',
      KeyX: 'cancel',
      KeyI: 'cinema',
    }
    const num = Number(code.replace(/^(Digit|Numpad)/, ''))
    const action =
      tab[code] ?? (this.page === 'plan' ? jobs[num - 1] : this.page === 'tapes' ? tapes[num - 1]?.id : undefined)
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
      if (action === 'protocol' && !a.complete) this.message = 'Recover all five annexes for the Ministry fleet.'
      else this.page = action as Page
    } else if (action === 'cancel') {
      if (p.ride) {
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
    else if (action.startsWith('rumour-')) {
      const r = rumours.find((x) => 'rumour-' + x.id === action)
      if (r && !blocked) {
        if (g.pin === r.at) p.track(null)
        else this.destination(g, r.at)
      }
    } else if (action === 'story') p.track(null)
    else if (action === 'kiosk') {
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
      this.page = g.trackFile ? 'city' : p.tracking && typeof p.tracking !== 'string' ? 'tapes' : 'plan'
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
    const hot = g.raceIndex >= 0 || !!p.ride
    const page = this.page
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
          (a.done.has(job) ? '<p class="scrap" lang="ro">' + papers[job].scrap + '</p>' : '')
        : a.complete
          ? '<b>Garajul de protocol</b><p>The President’s keys are yours. Open Protocol to order a car on the street.</p>'
          : '<b>Mara &nbsp; / &nbsp; Five missing pages</b><p>Georgescu hid the eviction list inside his five-year plan. Pick a job to set GPS. Bring back all five pages for the Ministry fleet.</p>'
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
        (have ? t.transcript : t.clue) +
        '</p><p class="scrap">' +
        (a.radio
          ? 'Radio 89,9 &nbsp; / &nbsp; U on foot · R while driving.'
          : 'Find eight VHS tapes to tune in to Radio 89,9. Look for an open wooden crate.') +
        '</p>'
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
        (s.hacked.length < 6
          ? 'Track the closest state relay. Pirate it on foot to shed two stars.'
          : 'All six frequencies are free.') +
        '</span></button>'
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
      info =
        '<p><b>B</b> &nbsp; Builders House · AFI Park 1<br><b>A</b> &nbsp; Alex Need-Aid &nbsp; &nbsp; <b>N</b> &nbsp; Nicușor LAN</p>'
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
      : 'Click a road or trail · Right-click to clear'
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
          (p.ride ? papers[p.ride.id].name : 'circuit') +
          '</button>'
        : page !== 'protocol' && (this.message || locked)
          ? '<div id="book-hint">' + (this.message || locked) + '</div>'
          : '')
    if (oldFocus) node.querySelector<HTMLElement>('[data-map="' + oldFocus + '"]')?.focus({ preventScroll: true })
  }
}
