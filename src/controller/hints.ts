import type { Game } from '../game.ts'
import './hints.css'

const byId = (id: string) => document.getElementById(id)
const streetKeys: Record<string, string> = {
  E: 'A',
  F: 'Y',
  T: '↓',
  B: 'View + A',
  H: 'RB',
  Space: 'X',
  '↓': 'LT',
  J: 'RT',
  V: 'RB',
  G: 'LB',
  Z: 'B',
  M: 'View',
  R: 'View + RB',
  I: '↑',
  C: 'RS',
  X: 'View + B',
  Enter: 'A',
  P: 'View + X',
  Esc: 'B',
  WASD: 'LS',
  '← →': 'LS',
  '↑ ↓': 'RT / LT',
  '2 3 4': '← →',
}
const metroKeys: Record<string, string> = {
  WASD: 'LS',
  E: 'A',
  C: 'Y',
  Space: 'X',
  M: 'View',
  X: 'B',
  P: 'View + X',
  Esc: 'B',
}
const lanes: Record<string, string> = { A: 'LT', S: 'LB', D: 'RB', Space: 'RT' }

// The HUD owns its text nodes and sometimes replaces whole panels. A
// presentation attribute survives those text writes without fighting them.
function key(node: Element | null, label: string | undefined) {
  if (!node) return
  if (label === undefined) node.removeAttribute('data-pad-key')
  else if (node.getAttribute('data-pad-key') !== label) node.setAttribute('data-pad-key', label)
}

function mark(root: Element, selector: string, labels: string[] | Record<string, string>) {
  root
    .querySelectorAll(selector)
    .forEach((el, i) => key(el, Array.isArray(labels) ? labels[i] : labels[el.textContent?.trim() ?? '']))
}

const previous = new WeakMap<Element, string>()
function copy(node: Element | null, adapt: (text: string) => string) {
  if (!node) return
  const text = node.textContent ?? ''
  if (previous.get(node) === text) return
  previous.set(node, text)
  const pad = adapt(text)
  if (pad === text) node.removeAttribute('data-pad-copy')
  else node.setAttribute('data-pad-copy', pad)
}

// Match action phrases only. A single letter might be part of a name,
// an address such as Scara B, a station sign or a vehicle model.
function directions(text: string) {
  return text
    .replace(/Click(?: the street)? to look around/g, 'Use RS to look around')
    .replace('M → City', 'View → City')
    .replace(
      /\b(Press|press|Hold|hold|with|Time) (E|F|J|M|G|V|P|T)\b/g,
      (_, verb, k) => verb + ' ' + streetKeys[k]
    )
    .replace(
      /\b(E|F|C|I|P|B|Enter|Esc) (?=to |for |leaves |joins )/g,
      (_, k) => (k === 'Esc' ? 'Menu' : streetKeys[k]) + ' '
    )
    .replace('X to clear GPS', 'View + B to clear GPS')
    .replace('X to cancel', 'B to cancel')
    .replace('  [M] Map  /  [G] GPS', '  [View] Map')
    .replace('Try 3 to sweep', 'Try Scatter to sweep')
    .replace('Try 4 to link', 'Try Arc to link')
    .replace('View + X, R, then Space', 'View + X, then X and A')
    .replace(/I   (Bag|Wardrobe|Open bag)/, '↑   $1')
    .replace('H   On or off', 'View + Y   On or off')
    .replace('Shift H   Next song', 'View + →   Next song')
    .replace('6 on foot   ·   ↑ Drive', 'D-pad on foot   ·   RT Drive')
    .replace('V   Sweep   /   T   Faster repairs', 'RB   Sweep   /   ↓   Faster repairs')
}

function activity(text: string) {
  return directions(text)
    .replace('A, S, D or Space', 'LT, LB, RB or RT')
    .replace('A pass · D return', '← pass · → return')
    .replace('Space to stamp', 'A to stamp')
    .replace('T calls your rental', '↓ calls your rental')
    .replace('Press 5 to equip', 'Use ← → to equip')
    .replace('H plays Radio Plan', 'View + Y plays Radio Plan')
    .replace('Shift + H skips', 'View + → skips')
    .replace('on foot with H.', 'on foot with View + Y.')
    .replace(
      /Click a row or press 1–\d+ for a free fitting\. Drag Ilie or use ← → to turn\./,
      'Use ↑ ↓ for a free fitting and ← → to turn. Press A to buy or wear.'
    )
}

function buttons(source: string) {
  return source
    .split('|')
    .map((item) => {
      const [label, action] = item.split(':')
      return '<span><kbd data-button="' + label + '">' + label + '</kbd>' + action + '</span>'
    })
    .join('')
}

const rows = {
  none: '',
  foot: buttons('LS:Move|RS:Look|Press LS:Sprint|X:Jump|Y:Take car|View:Hold for more'),
  city: buttons('A:Interact|↑:Bag|Press RS:View|View + A:Bus'),
  idle: buttons('View:Hold for shortcuts'),
  car: buttons('RT:Gas|LT:Brake|X:Handbrake|Y:Exit'),
  repair: buttons('↓:Hold to repair'),
  call: buttons('↓:Call vehicle|View:Hold for more'),
  fight: buttons('RT:Combo|RB:Heavy|LB:Guard|B:Dodge'),
  iron: buttons('RT:Swing|RB:Sweep|LB:Guard|← →:Switch'),
  signal: buttons('RT:Flare|LT:Aim|← →:Switch'),
  gun: buttons('RT:Fire|LT:Aim|View + RB:Recharge|← →:Switch'),
  queue: buttons('A:Leave bottles|B:Give up place'),
  fruit: buttons('A:Leave a bag|B:Give up place'),
  collect: buttons('A:Collect parcel|B:Give up place'),
  holding: buttons('A:Join a queue|View + B:Give up place'),
  walking: buttons('LS:Take over|A:Stop walking'),
  serve: buttons('A:Serve|B:Set plate down'),
  event: buttons('A:Replay|Menu:Pause'),
  cancel: buttons('View + B:Abandon run'),
  clear: buttons('View + B:Clear GPS'),
  van: buttons('LS:Move|Y:Take van|View + B:Cancel'),
  race: buttons('RT:Gas|LT:Brake|LS:Steer|View + B:Cancel'),
  rowing: buttons('A:Buoy assist|RB:Stroke|X:Retry|B:Return|Y:View'),
  afloat: buttons('LS:Move|RT:Fast|RB:Boost|B:Return|Y:View'),
  peco: buttons('Press RS:View|View + B:End delivery'),
  delivery: buttons('View:Map|View + B:End delivery'),
  more: buttons('A:Bus stops|X:Photo|B:Cancel / GPS|LB:Medals|RB:Recharge|←:Face inspector'),
  radio: buttons('Y:Radio|→:Next song'),
  unirea: buttons('Y:Radio · Unirea'),
  pirate: buttons('↑:Pirate radio'),
  vhs: buttons('↓:VHS'),
  drive: buttons('Y:Radio|→:Next song|X:Photo|B:Cancel / GPS|LB:Medals'),
  siren: buttons('RB:Siren'),
}

function streetHelp(game: Game, original: string) {
  const g = game.sim
  if (g.transfer || g.tuning >= 0 || g.repair || g.hero.down) return rows.none
  if (g.life.aquatics?.active) return g.life.aquatics.trial ? rows.rowing : rows.afloat
  if (g.life.sunday.phase) return g.life.sunday.waiting ? rows.peco : rows.delivery
  const queue = g.life.queue
  if (queue) return queue.ready ? rows.collect : queue.id === 'ration' ? rows.queue : rows.fruit
  if (g.life.holding?.returning) return rows.walking
  if (g.life.holding) return g.waypoint ? rows.clear : rows.holding
  if (g.life.plate >= 0) return rows.serve
  if (g.night.result) return g.night.canRetry ? rows.event : rows.none
  if (g.action.signal) return rows.signal
  if (g.action.wrench) return rows.iron
  if (g.night.bout || g.action.fighting || original.includes('Combo')) return rows.fight
  if (g.night.heist && !g.state.driving) return rows.van
  if (g.night.heist || g.night.circuit) return rows.race
  if (g.action.aiming) return rows.gun
  if (original.includes('Hold to repair')) return rows.repair
  if (g.plan.ride) return rows.cancel
  if (original.includes('Clear GPS')) return rows.clear
  if (g.state.driving) return rows.car
  if (original.includes('Call ')) return rows.call
  if (original.includes('Bag')) return rows.city
  return original ? rows.foot : rows.idle
}

const profile = [
  [
    'On foot',
    'LS / RS:Move / look|Press LS:Sprint|Press RS:Switch view|A / Y:Interact / take car|X / B:Jump / dodge|↑ / ↓:Bag / call car|Hold ↓:Repair|Menu:Pause',
  ],
  [
    'Combat',
    'RT:Strike or fire · hold to chain|RB:Heavy strike|LB:Guard · time it to parry|B:Dodge while moving|LT:Aim|← / →:Cycle weapons|View + ←:Face inspector|View + RB:Recharge',
  ],
  [
    'Driving',
    'LS:Steer|RT / LT:Gas / brake and reverse|X / Y:Handbrake / exit|LS + Y:Choose exit side|Hold B:Look back|LB / RB:Radio / horn|Press LS:Next song|Press RS:Change view',
  ],
  [
    'Hold View',
    'Tap View:Open map|A:Bus stops|Y:Handheld radio|X:Photo mode|B:Cancel job or clear GPS|LB:Achievements|RB:Recharge|←:Face inspector|→:Next song',
  ],
]

function guide(section: HTMLElement) {
  if (section.lastElementChild?.classList.contains('pad-topic')) return
  for (const [title, mappings] of profile) {
    const article = document.createElement('article')
    article.className = 'pad-topic'
    article.innerHTML =
      '<h3>' +
      title +
      '</h3>' +
      mappings
        .split('|')
        .map((pair) => {
          const [k, label] = pair.split(':')
          return '<div><kbd>' + k + '</kbd><span>' + label + '</span></div>'
        })
        .join('')
    section.append(article)
  }
}

function menu(screen: HTMLElement) {
  switch (screen.id) {
    case 'menu':
      mark(screen, 'footer kbd', ['A', 'D-pad', ''])
      break
    case 'arrival':
      mark(
        screen,
        'kbd',
        screen.querySelector('small')?.textContent?.startsWith('Autobaza')
          ? { ...streetKeys, R: 'LB' }
          : streetKeys
      )
      copy(screen.querySelector('article p'), directions)
      break
    case 'capital':
    case 'afterDark':
      mark(screen, 'header kbd', ['B'])
      mark(screen, 'footer kbd', ['D-pad', '', 'A'])
      break
    case 'meritCabinet':
      mark(screen, 'footer kbd', ['B', 'D-pad', '', '', ''])
      break
    case 'showroom':
      mark(screen, '#leaveDepot kbd, #inspection kbd', ['B', 'X', 'Y'])
      break
    case 'jobs':
      mark(screen, '.job-back kbd', ['B'])
      mark(screen, '.car-picker kbd', ['Y'])
      break
  }
}

function street(root: HTMLElement) {
  const help = byId('help')!
  const panel = document.createElement('div')
  panel.id = 'padHelp'
  const quick = document.createElement('div')
  quick.id = 'padShortcuts'
  help.after(panel, quick)
  const prompt = byId('prompt')!.firstElementChild
  const counter = byId('ringCue')!
  const metro = root.querySelector('.rail-prompt kbd')
  const metroBar = root.querySelector('.rail-details div')!
  const tip = root.querySelector('.rail-details > span')
  const railShortcuts = document.createElement('div')
  railShortcuts.id = 'padTrain'
  metroBar.after(railShortcuts)
  // The book writes its keyboard instructions to the last child on every tab change.
  byId('task-line')?.lastElementChild?.insertAdjacentHTML(
    'beforebegin',
    '<div id="padAtlas">' + buttons('LB / RB:Tabs|D-pad:Choose|A:Select|X:Clear') + '</div>'
  )
  const bench = byId('workbench')!,
    shift = byId('clockCard')!
  const family = root.querySelector('.family-frame footer')
  const notes = root.querySelectorAll('.mallet b')
  const station = byId('station'),
    hint = byId('hint'),
    result = byId('caseTime'),
    file = byId('fileStep')
  const pages = byId('pages'),
    marker = byId('marker')?.firstElementChild,
    toast = byId('toast')
  const heading = byId('formHeading')
  let lastHelp = '',
    oldText = '',
    lastNode: ChildNode | null = null,
    oldShortcuts = '',
    oldRadio = ''
  let oldBench: ChildNode | null = null,
    oldShift: ChildNode | null = null
  let oldMetro: ChildNode | null = null,
    oldPage: Element | null = null,
    oldForm: Element | null = null

  mark(root, '#wallet kbd', ['↑'])
  mark(root, '#nav kbd', ['View'])
  mark(root, '#journey kbd', ['A'])
  mark(root, '#tuner kbd', ['A', 'B'])
  mark(root, '#frontRow kbd', ['B'])
  mark(root, '#televisor kbd', ['←', '→', 'A', 'Y', 'B'])
  mark(root, '.docket footer kbd', ['D-pad', '', 'A', 'B', 'A'])
  mark(root, '#cinema kbd', ['←', '→', 'B', 'A', 'B'])
  mark(root, '.rail-lookup footer kbd', ['View', 'B'])
  mark(root, '#task-line kbd', ['B'])
  mark(root, '#concertStrip .playKeys button', ['LT', 'LB', 'RB', 'RT'])
  copy(root.querySelector('.rail-lookup p'), (t) => t.replace('press E', 'press A'))

  return (game: Game) => {
    const g = game.sim,
      life = g.life
    if (game.hud.map) {
      if (pages && oldPage !== pages.firstElementChild) {
        oldPage = pages.firstElementChild
        mark(pages, '#swapRide kbd', ['Y'])
        mark(pages, '#busRide kbd', ['A'])
        mark(pages, '.cancel kbd', ['X'])
        if (pages.dataset.page === 'capital') copy(pages.querySelector('#book-detail p'), directions)
        if (pages.dataset.page === 'tapes')
          copy(pages.querySelector('#book-detail .scrap'), (t) =>
            t.replace('U on foot · R while driving', 'View + ↑ on foot · LB while driving')
          )
        if (pages.dataset.page === 'city') {
          copy(pages.querySelector('#filePin b'), (t) => t.replace(/^G\s+/, '◆  '))
          copy(pages.querySelector('#mapTask'), directions)
          copy(pages.querySelector('#fileProgress'), directions)
          copy(pages.querySelector('[data-map="rumour-viteza"]'), (t) =>
            t.replace('Y toggles', 'View + ↓ toggles')
          )
        }
      }
      return
    }
    const radio = g.pocket.book.radio ? rows.radio : rows.unirea
    if (life.metro) {
      if (radio !== oldRadio) {
        oldRadio = radio
        railShortcuts.innerHTML = buttons('X:Photo') + radio
      }
      if (metro) key(metro, metroKeys[metro.textContent ?? ''])
      copy(tip, (t) => t.replace('Space to wait', 'X to wait').replace(/^E   /, 'A   ').replace(/^C   /, 'Y   '))
      if (oldMetro !== metroBar.firstChild) {
        oldMetro = metroBar.firstChild
        mark(metroBar, 'kbd', metroKeys)
      }
      return
    }
    if (life.family.active) {
      copy(family, (t) =>
        t
          .replace('Space', 'A')
          .replace('Enter', 'RB')
          .replace('F   ', 'X   ')
          .replace('R   Replay', 'Y   Replay')
          .replace(/[EX]   Leave/, 'B   Leave')
      )
      return
    }
    if (life.concert) {
      for (const note of notes) key(note, lanes[note.textContent ?? ''])
      return
    }
    if (life.shift) {
      if (oldShift !== shift.firstChild) {
        oldShift = shift.firstChild
        mark(root, '#factoryShift kbd', { X: 'B', A: '←', D: '→', Space: 'A' })
      }
      return
    }
    if (g.plan.panel) {
      if (oldBench !== bench.firstChild) {
        oldBench = bench.firstChild
        mark(bench, 'kbd', { E: 'A', Esc: 'B', '← ↑ ↓ →': 'D-pad' })
      }
      return
    }
    if (life.panel || life.moving) {
      if (heading && heading.firstElementChild !== oldForm) {
        oldForm = heading.firstElementChild
        copy(heading.querySelector('p'), activity)
        root.querySelectorAll('#goodsList small').forEach((el) => copy(el, activity))
      }
      return
    }
    if (document.documentElement.dataset.shortcuts) {
      const shortcuts = g.state.driving
        ? rows.drive + (g.policeCar ? rows.siren : '')
        : rows.more +
          radio +
          (g.plan.archive.radio ? rows.pirate : '') +
          (g.plan.archive.done.has('viteza') ? rows.vhs : '')
      if (oldShortcuts !== shortcuts) {
        oldShortcuts = shortcuts
        quick.innerHTML = '<strong>View <i>/</i> Shortcuts</strong>' + shortcuts
      }
    }
    if (prompt && !prompt.parentElement?.hidden) key(prompt, streetKeys[prompt.textContent ?? ''])
    if (!counter.hidden) {
      const text = counter.textContent ?? ''
      const action = text
        .replace(/^G +\//, 'LB   /')
        .replace(/^Z +\//, 'B   /')
        .replace(/^V +\//, 'RB   /')
        .replace(/^J +\//, 'RT   /')
        .replace('Hold J', 'Hold RT')
      key(counter, action !== text ? action : undefined)
    }
    if (lastNode !== help.firstChild) {
      lastNode = help.firstChild
      oldText = help.textContent ?? ''
    }
    const next = streetHelp(game, oldText)
    if (lastHelp !== next) {
      panel.innerHTML = lastHelp = next
    }
    copy(hint, directions)
    if (toast && !toast.hidden) copy(toast, directions)
    if (marker && !marker.parentElement?.hidden) copy(marker, (t) => t.replace(/^F · /, 'Y · '))
    if (g.state.driving) copy(station, (t) => t.replace(/^R +\//, 'LB   /'))
    if (g.night.result) copy(result, directions)
    if (g.receipt) copy(file, directions)
  }
}

let screen: HTMLElement | null = null
let venue: Element | null = null
let certificate: Element | null = null
let update: ReturnType<typeof street> | undefined
let finder: HTMLElement | null = null
let proof: Element | null = null,
  caption: Element | null = null
let enabled = false

/** Called after polling. Never handle input, move focus or rewrite the
 * keyboard hints. Switching devices is a single CSS state change. */
export function padHints(game: Game | undefined, active: boolean): void {
  if (enabled !== active) {
    document.documentElement.toggleAttribute('data-pad', active)
    enabled = active
  }
  if (!active) return
  const arrival = byId('arrival')
  if (!game || game.paused || arrival) {
    const next =
      arrival ??
      byId('afterDark') ??
      byId('capital') ??
      byId('meritCabinet') ??
      (!byId('showroom')?.hidden ? byId('showroom') : !byId('jobs')?.hidden ? byId('jobs') : byId('menu'))
    if (next && screen !== next) {
      menu(next)
      screen = next
    }
    if (next?.id === 'menu' && byId('panel')?.classList.contains('controls')) {
      const section = next.querySelector('section')
      if (section) guide(section)
    }
    if (next?.id === 'meritCabinet') {
      const paper = byId('meritPaper')
      if (paper && certificate !== paper.firstElementChild) {
        certificate = paper.firstElementChild
        copy(paper.querySelector('.merit-hint'), (t) =>
          directions(
            t
              .replace('with J or the left mouse button', 'with RT')
              .replace('press V for tape locations', 'select Casete with LB or RB')
              .replace('press G to follow', 'select City, then')
              .replace('reframe with R and take a photo with Space', 'reframe with X and take a photo with A')
          )
        )
      }
    }
    const detail = byId('venueGuide')?.lastElementChild
    if (detail && venue !== detail) {
      venue = detail
      mark(detail, 'kbd', streetKeys)
    }
    return
  }
  if (game.photo) {
    const next = byId('finder')
    if (next && next !== finder) {
      finder = next
      proof = next.querySelector('.printTray .proof p')
      caption = next.querySelector('.caption')
      mark(next, '.negative header kbd', ['↑', 'B'])
      mark(next, '.printTray kbd', ['D-pad', '', 'Y', 'X', 'B'])
      const footer = next.querySelector('.negative footer')!
      footer.insertAdjacentHTML(
        'beforeend',
        '<div id="padFinder">' +
          buttons('A:Shutter|Y:Film|X:Frame|Press RS:View|LT / RT:Zoom|LB:Focus|← →:Light|↓:Hide|RB:Save PNG') +
          '</div>'
      )
    }
    if (game.club.album) copy(proof, (t) => t.replace('with R', 'with X').replace('Space', 'A'))
    else
      copy(caption, (t) =>
        t.replace(/^R    Frame/, 'X    Frame').replace('↑ ↓ ← →   Look    ·    W S', 'RS   Look    ·    LS')
      )
    return
  }
  const root = byId('hud')
  if (root && byId('help')) (update ??= street(root))(game)
}
