import { bilingual, printed } from '../subtitles.ts'
import { speakerName } from '../cast.ts'
import { carnet, finishCard, liftStub, cardHome, cardFront } from '../carpati/papers.ts'
import '../carpati/papers.css'
import { passStrip } from '../carpati/hud.ts'
import { cadence } from '../litoral/cadence.ts'
import { passStub, resortStrip } from '../litoral/hud.ts'
import type { Simulation } from '../simulation.ts'
import { clamp } from '../world.ts'
import { dial } from './wireless.ts'
import type { Form } from './counters.ts'
import { pumpStrip, voucher } from './peco-strip.ts'
import { concertStrip } from './concert-strip.ts'
import { pileHud } from '../pile/ui/hud.ts'
import { dishSheet } from '../pile/ui/sheet.ts'
import { lineName, stationsPerShift } from './shift.ts'
import { editions, postcards } from './press.ts'
import { printAt } from '../photo/album.ts'
import { sights } from './places.ts'
import { savingsCard } from './passbook.ts'
import { department } from './unirea.ts'
import './hud.css'
import { allocationPrint } from './allocation.ts'
import './allocation.css'

const node = (id: string) => document.getElementById(id)!
const cash = (n: number) => (n > 0 ? '+' : '') + n + ' lei'
const serial = (n: number) => String(n).padStart(2, '0')
const pin =
  '<svg width="20" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 8h14l2 13H3Z M8 10V7a4 4 0 1 1 8 0v3"/></svg>'
export const lifeView = `
  <div id="frontRow" hidden><span>Circul de Stat</span><button><kbd>X</kbd> Stand up</button></div>
  <div id="wallet" hidden><div>${pin}<kbd>I</kbd><b></b></div><small></small></div>
  <div id="lineTicket" hidden><div><span></span><b></b></div><div class="places"></div><div class="ticketTime"></div></div>
  <section id="lifeForm" role="dialog" aria-modal="true" aria-describedby="formText" tabindex="-1" hidden>
    <div id="televisor">
      <small id="tvQuote" class="archiveQuote" lang="ro"></small>
      <div><time></time><b></b><span></span></div>
      <div>
        <button data-tv="ArrowLeft"><kbd>←</kbd></button>
        <div aria-label="Aerial tuning" id="aerialScale"></div>
        <button data-tv="ArrowRight"><kbd>→</kbd></button>
        <button data-tv="Space"><kbd>Space</kbd> Skip</button>
        <button data-tv="KeyR"><kbd>R</kbd> Switch off</button>
        <button data-tv="Escape"><kbd>Esc</kbd> Stand up</button>
      </div>
    </div>
    <div class="docket">
      <header><span id="formOffice"></span><button aria-label="Close" data-choice="close">×</button></header>
      <div id="formHeading"></div>
      <div id="formDetails"></div>
      <div id="goodsList"></div>
      <div id="favours" hidden></div>
      <div id="formMessage" role="status"></div>
      <footer><span><kbd>↑</kbd> <kbd>↓</kbd> Choose &nbsp; <kbd>E</kbd> Select &nbsp; <kbd>Esc</kbd> Close</span><button id="confirmCoat" data-choice="wear"><kbd>E</kbd> <strong></strong></button><b id="balance"></b></footer>
    </div>
  </section>
  <section id="factoryShift" hidden>
    <small id="shiftQuote" class="archiveQuote" lang="ro"></small>
    <div id="clockCard"></div><div id="measure"></div><div id="decision"></div>
  </section>
  <div id="journey" hidden><div><span></span><b></b></div><small><kbd>Space</kbd> Skip</small></div>
`
/** In the order of the form's choices: favours always come last. */
const choiceRows = () => [...node('goodsList').children, ...node('favours').children]
const html = (str: string) => str.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const slip = (label: string, value: string) =>
  '<div class="subtotal"><span>' + html(label) + '</span><b>' + value + '</b></div>'
function rationCard(g: Simulation) {
  const b = g.pocket.book
  return `<div id="rationCard"><span>Cartelă<br><b>Decembrie</b></span>
    <div ${b.ration ? 'class="used"' : ''}>Lapte <i>${b.ration ? 'Servit' : '01'}</i></div>
    <div ${b.fruit ? 'class="used"' : ''}>Fructe <i>${b.fruit ? 'Servit' : '01'}</i></div>
    <span>Seria B<br><b>${String(b.shifts + 1).padStart(4, '0')}</b></span></div>`
}
/** The English goes under the Romanian. A counter that opens with a quote
 * carries on in English, so its subtitle belongs between the two. */
function bodyText(text: string) {
  const quote = /^„([^”]+)”/.exec(text)
  return quote ? quote[0] + printed(quote[1]) + text.slice(quote[0].length) : text + printed(text)
}
function writeForm(g: Simulation, form: Form) {
  const { panel, edition } = g.life,
    b = g.pocket.book
  const paper = panel === 'paper' || panel === 'article' || panel === 'draw'
  node('lifeForm').dataset.page = panel
  node('lifeForm').classList.toggle('broadside', paper)
  node('formOffice').textContent = form.issuer
  node('formHeading').innerHTML =
    (paper ? '<aside>Gazeta de mîine</aside>' : '') +
    '<h2>' +
    form.title +
    (paper ? printed(form.title) : '') +
    '</h2>' +
    (form.speaker ? '<b>' + speakerName(form.speaker) + '</b>' : '') +
    '<p id="formText">' +
    bodyText(form.text) +
    '</p>'
  const hill = g.life.mountain
  let detail =
    panel === 'mountains'
      ? carnet(hill)
      : panel === 'villagePost'
        ? cardFront(hill)
        : panel === 'postmark' || panel === 'reply'
          ? cardHome(hill, panel === 'reply')
          : panel === 'rallyResults' && hill.report
            ? finishCard(hill.report.run)
            : panel === 'cableHigh' || panel === 'cableLow'
              ? liftStub(hill, panel === 'cableLow')
              : ''
  if (panel === 'wireless') {
    node('formHeading').innerHTML =
      '<div id="gloriaName"><h2>Gloria 3</h2><b></b></div><div id="gloriaReadout" role="status"><span></span><small></small></div>'
  }
  if (panel === 'pipes') detail += g.life.risers.print()
  else detail += allocationPrint(g.life)
  if (panel === 'pcr' || panel === 'masa') detail += dishSheet(g.life.pile)
  if (panel === 'holiday' || (panel === 'camp' && b.holiday)) detail += passStub(g)
  if (panel === 'coupon') detail += voucher
  if (panel === 'waybill' && g.life.sunday.receipt) {
    const bill = g.life.sunday.receipt
    detail +=
      slip('Distanță', bill.kilometres.toFixed(2) + ' km') +
      slip('Rămas în rezervor', bill.left.toFixed(1) + ' L') +
      slip('Cursa', cash(bill.base)) +
      slip('PECO', cash(-bill.fuel)) +
      (bill.clean ? slip('Fără zgîrieturi', cash(bill.clean)) : '') +
      (bill.family ? slip('Dacia tatei', cash(bill.family)) : '')
  }
  if (panel === 'passbook' && b.passbook === 4 && g.life.family.portrait)
    detail +=
      '<figure class="family-keepsake"><img alt="Ilie and Dad with the red Dacia" src="' +
      g.life.family.portrait +
      '"><figcaption>Tata și cu mine, la țară<br>20 decembrie 1989</figcaption></figure>'
  else if (panel === 'passbook' || panel === 'cec' || panel === 'draw') detail += savingsCard(b.passbook)
  if (panel === 'bag' || panel === 'ration' || panel === 'fruit') detail += rationCard(g)
  if (panel === 'statement') detail += b.history.map((entry) => slip(entry.label, cash(entry.lei))).join('')
  if (panel === 'slip') {
    const shift = g.life.result!,
      pay = shift.salary
    detail +=
      slip('Decizii corecte', shift.correct + ' / ' + stationsPerShift) +
      slip('Piese admise', shift.passed + ' / ' + shift.quota) +
      slip('Salariu de bază', cash(pay.base)) +
      slip('Acord', cash(pay.piecework)) +
      slip('Prime', cash(pay.bonus)) +
      '<div class="stamp-total">' +
      cash(pay.net) +
      '</div>'
  }
  if (panel === 'postcard' || panel === 'article') {
    const note = panel === 'postcard' ? postcards[sights[edition]].note : editions[edition].note
    if (panel === 'postcard') {
      const image = printAt(edition)
      if (image)
        detail +=
          '<figure class="ownPrint"><img alt="Your photograph" src="' +
          image +
          '"><figcaption>Foto nr. ' +
          serial(edition + 1) +
          ' &nbsp; / &nbsp; Vederi din București</figcaption></figure>'
    }
    detail += '<div class="pencil"><small>Family album</small><p>' + note + printed(note) + '</p></div>'
  }
  if (form.stamp && panel !== 'mountains' && panel !== 'rallyResults')
    detail += '<div class="ticket-stamp">' + form.stamp + '</div>'
  node('formDetails').innerHTML = detail
  // Favours keep their own shelf under the counter's list, always in sight.
  const shelf = panel !== 'pcr' && panel !== 'fire' && panel !== 'masa'
  const list = (favours: boolean) =>
    form.choices
      .map(({ title, detail, badge, pile }, i) =>
        (shelf && !!pile) !== favours
          ? ''
          : '<button data-choice="' +
            i +
            (pile ? '" data-pile="' + pile : '') +
            '"><kbd>' +
            (i < 9 ? i + 1 : '·') +
            '</kbd><span>' +
            title +
            '<small>' +
            detail +
            '</small></span>' +
            (badge ? '<b>' + badge + '</b>' : '') +
            '</button>'
      )
      .join('')
  node('goodsList').innerHTML = list(false)
  const favours = list(true)
  node('favours').hidden = !favours
  const opens = form.choices.some((c) => c.pile === 'next')
  node('favours').dataset.title = opens ? 'What this opens   /   G marks the first' : 'P.C.R.'
  node('favours').dataset.padTitle = opens ? 'What this opens   /   X marks the first' : 'P.C.R.'
  node('favours').innerHTML = favours
  node('balance').textContent =
    panel === 'bill'
      ? 'De plată 14 580 lei'
      : panel === 'register' || panel === 'pipes' || panel === 'valves'
        ? ''
        : b.lei + ' lei'
  node('lifeForm').setAttribute('aria-label', node('formHeading').querySelector('h2')!.firstChild!.textContent!)
  node('lifeForm').scrollTop = 0
}

function radioView(g: Simulation) {
  const life = g.life,
    r = life.home.wireless
  const label = (n: Element, text: string) => {
    if (n.textContent !== text) n.textContent = text
  }
  const [ro, en] = r.caption
  const display = node('gloriaReadout')
  label(display.children[0], ro)
  label(display.children[1], en)
  label(node('formOffice'), 'Scara B   /   Ap. 16    •    ' + life.clockText)
  label(node('balance'), life.home.blackout ? 'Pe baterii' : 'Radio')
  const t = Math.min(r.duration, Math.floor(r.time))
  label(
    node('gloriaName').children[1],
    r.channel
      ? r.station.band + '   /   ' + serial(Math.floor(t / 60)) + ' ∶ ' + serial(Math.floor(t % 60))
      : 'OPRIT'
  )
  const goods = node('goodsList')
  const index = r.channel ? r.channel - 1 : dial.length
  if (!goods.children[index].hasAttribute('data-tuned')) {
    goods.querySelector('[data-tuned]')?.removeAttribute('data-tuned')
    goods.children[index].setAttribute('data-tuned', '')
  }
}

function hub(diameter: number, holes: number) {
  const bolts = Array.from(
    { length: holes },
    (_, i) =>
      `<circle cx="${(60 + 33 * Math.cos(Math.PI * 0.5 * i + 0.785)).toFixed(2)}" cy="${(60 + 33 * Math.sin(Math.PI * 0.5 * i + 0.785)).toFixed(2)}" r="7"/>`
  ).join('')
  return `<svg width="104" height="104" viewBox="0 0 120 120" stroke="currentColor" stroke-width="2.5" fill="none" aria-label="${holes} holes, diameter ${diameter} millimetres">
    <g stroke-width="1" opacity=".58"><path d="M60 4v112M4 60h112"/><circle cx="60" cy="60" r="33" stroke-dasharray="3 4"/></g>
    <circle cx="60" cy="60" r="${diameter * 0.76}"/><circle cx="60" cy="60" r="16"/>${bolts}</svg>`
}

function workshop(g: Simulation) {
  const work = g.life.shift!
  const inspect = work.line === 'inspection'
  node('clockCard').innerHTML = `<span>23 August &nbsp; / &nbsp; ${lineName[work.line]}</span>
    <b>${serial(work.index + 1)}<i> / 08</i></b><small>Approved &nbsp; ${work.passed} / ${work.quota} &nbsp; · &nbsp; Correct &nbsp; ${work.correct}</small><button data-press="KeyX"><kbd>X</kbd> ${work.graded ? 'Take payslip' : 'Leave · no pay'}</button>`
  node('decision').innerHTML = inspect
    ? `
    <strong>Pass only <b>62–66 mm</b> with <b>4 holes</b></strong>
    <div><button data-press="KeyA"><kbd>A</kbd> Pass</button><button data-press="KeyD"><kbd>D</kbd> Return</button></div>`
    : '<strong>Strike inside the brass band</strong><div><button data-press="Space"><kbd>Space</kbd> Stamp</button></div>'
  const p = work.part
  node('measure').innerHTML =
    (inspect ? hub(p.diameter, p.holes) : '') +
    `<div class="inspection-label">${inspect ? '<b>Ø ' + p.diameter + ' mm</b><span>' + p.holes + ' holes</span>' : '<b>Presa 02</b><span>Matriță</span>'}</div>
    <div id="factoryStroke" ${inspect ? 'hidden' : ''}><i></i><b></b></div>
    <div id="factoryTime"><i></i></div><div id="factoryCall"></div>`
  const bar = node('factoryStroke')
  bar.style.setProperty('--pos', p.target * 100 + '%')
  bar.style.setProperty('--radius', work.tolerance * 100 + '%')
}

export function lifeHud() {
  let prev: Form | undefined,
    selection = -1,
    step = -1,
    prevLine = -1
  let last: Simulation | undefined,
    amount = 0,
    paidUntil = 0
  const wallet = node('wallet'),
    sheet = node('lifeForm'),
    ticket = node('lineTicket'),
    work = node('factoryShift'),
    journey = node('journey')
  const board = node('hud')
  let before: Element | null = null
  /** Focus follows the chosen row, so a screen reader hears what E would do.
   * The fitting rail keeps it on the sheet, where Enter means the till. */
  function focusPanel(l: Simulation['life'], moved: boolean) {
    const active = document.activeElement
    const inside = sheet.contains(active)
    if (!l.panel || sheet.hidden) {
      if (inside) (active as HTMLElement).blur()
      if (inside && before instanceof HTMLElement && before !== document.body) before.focus()
      before = null
      return
    }
    before ??= active
    const rows = l.panel === 'clothes' || l.panel === 'broadcast' ? [] : choiceRows()
    if (!inside || (moved && rows.length))
      ((rows[l.selected] ?? sheet) as HTMLElement).focus({ preventScroll: true })
  }
  window.addEventListener('resize', () => {
    selection = -1
  })
  const show = node('frontRow')
  show.querySelector('button')!.onclick = () => last?.life.key('KeyX')
  const hill = passStrip(board)
  const nautical = cadence(board)
  const seaside = resortStrip(board)
  const forecourt = pumpStrip(board)
  const table = pileHud(board)
  const notes = concertStrip(board, (code) => {
    if (last?.life.concert) last.life.key(code)
  })
  return (g: Simulation, map: boolean) => {
    const l = g.life,
      p = g.pocket,
      q = l.queue ?? l.holding
    hill(g, map)
    nautical(map || l.panel ? undefined : g)
    seaside(map ? undefined : l.holiday)
    notes(map ? undefined : l.concert)
    show.hidden = l.audience === undefined || map
    const blocked =
      l.pile.active ||
      l.mountain.active ||
      !!l.mountain.rally ||
      l.holiday.active ||
      !!l.legends.active ||
      l.audience !== undefined ||
      !!l.concert ||
      map ||
      !!g.plan.panel ||
      g.plan.cinema.watching ||
      !!l.panel ||
      !!l.shift ||
      !!l.moving
    const mode = map
      ? ''
      : l.pile.active
        ? 'masa'
        : l.mountain.ride
          ? 'alpin'
          : l.mountain.game
            ? 'panou'
            : l.mountain.rally && !l.panel
              ? 'probe'
              : l.legends.active
                ? l.legends.active.key
                : l.holiday.active
                  ? 'sea'
                  : l.audience !== undefined
                    ? 'circus'
                    : l.concert
                      ? 'concert'
                      : l.moving
                        ? 'travel'
                        : l.panel
                          ? 'paper'
                          : l.shift
                            ? 'factory'
                            : ''
    if (board.dataset.scene !== mode) board.dataset.scene = mode
    sheet.hidden = !l.panel || map
    work.hidden = !l.shift || map
    journey.hidden = !l.moving || map
    ticket.hidden = !q || blocked
    const active =
      !blocked &&
      !g.state.stars &&
      !g.transfer &&
      !g.night.active &&
      !g.action.aiming &&
      !g.action.fighting &&
      !g.repair &&
      g.tuning < 0 &&
      !g.night.result &&
      g.winEnd <= g.time
    if (g !== last) {
      amount = p.lei
      last = g
      paidUntil = 0
      step = -1
    }
    const change = wallet.lastElementChild as HTMLElement
    if (amount !== p.lei) {
      change.textContent = cash(p.lei - amount)
      change.classList.toggle('spent', p.lei < amount)
      amount = p.lei
      paidUntil = g.time + 3.5
    }
    forecourt(l.sunday, blocked)
    wallet.hidden = !active || !!l.sunday.phase
    table(l.pile, !active || !!q || !!l.sunday.phase)
    if (active) {
      const current = amount + ' lei'
      const value = wallet.querySelector('b')!
      if (value.textContent !== current) value.textContent = current
      if (g.time >= paidUntil) {
        const seconds = Math.ceil(l.energy - g.time)
        change.hidden = seconds <= 0
        change.classList.remove('spent')
        if (seconds > 0) change.textContent = 'Sprint  ' + seconds + ' s'
      } else change.hidden = false
    }
    if (!ticket.hidden && q) {
      if (prevLine !== q.ahead || ticket.dataset.queue !== q.id || ticket.dataset.stage !== q.status) {
        prevLine = q.ahead
        ticket.dataset.queue = q.id
        ticket.dataset.stage = q.status
        ticket.querySelector('span')!.textContent = q.waiting ? 'Număr de ordine' : 'Bag held'
        ticket.querySelector('b')!.textContent = 'B / ' + serial(q.seats + 1)
        ticket.children[1].innerHTML =
          Array.from(
            { length: q.seats },
            (_, i) => '<i' + (i < q.seats - q.ahead ? ' class="gone"' : '') + '></i>'
          ).join('') + '<b>ILIE</b>'
      }
      ;(ticket.lastElementChild as HTMLElement).style.transform =
        'scaleX(' + (q.ready ? (q.waiting ? 1 : q.grace / 24) : q.fraction) + ')'
    }
    let moved = false
    if (l.panel === 'broadcast') {
      sheet.dataset.page = 'broadcast'
      sheet.setAttribute('aria-label', 'Television')
      const set = node('televisor')
      const status = set.querySelector('b')!
      if (status.textContent !== l.home.message) status.textContent = l.home.message
      set.querySelector('span')!.textContent = l.home.live && !l.home.blackout ? 'Antenă · ' + l.home.dial : ''
      set.querySelector('time')!.textContent = l.clockText
      set.style.setProperty('--dial', l.home.dial * 10 + '%')
    } else if (l.panel && l.form) {
      if (l.form !== prev) {
        prev = l.form
        selection = -1
        writeForm(g, prev)
      }
      if (l.panel === 'wireless') radioView(g)
      if (selection !== l.selected) {
        selection = l.selected
        moved = true
        if (l.panel === 'clothes') {
          const item = department[l.wardrobe]
          const verb = p.owns(l.wardrobe) ? 'Wear ' + item.name : 'Buy ' + item.name + ' · ' + item.price + ' lei'
          node('confirmCoat').querySelector('strong')!.textContent = verb
        }
        choiceRows().forEach((el, i) => {
          el.setAttribute('aria-pressed', String(i === selection))
          if (i === selection) el.scrollIntoView({ block: 'nearest' })
        })
      }
      const warning = node('formMessage')
      bilingual(warning, l.message)
    }
    focusPanel(l, moved)
    if (l.shift) {
      const s = l.shift
      // Refresh counts as soon as the answer lands, including part 8.
      const state = 2 * s.index + Number(!!s.transfer)
      if (state !== step) {
        step = state
        workshop(g)
      }
      const signal = node('factoryStroke')
      if (s.line === 'press') {
        signal.style.setProperty('--needle', s.pointer * 100 + '%')
        signal.classList.toggle('correct', s.linedUp)
      }
      node('factoryTime').style.transform = 'scaleX(' + (s.index ? Math.max(0, 1 - s.pace / s.deadline) : 1) + ')'
      node('factoryCall').textContent = s.transfer ? s.feedback : !s.index ? 'Practice speed · no timer' : ''
      node('factoryCall').classList.toggle('correct', !!s.streak)
      node('decision').classList.toggle('answered', !!s.transfer)
    } else step = -1
    if (l.moving) {
      const trip = l.moving,
        k = trip.at / trip.duration
      journey.dataset.kind = trip.kind
      journey.style.opacity = String(trip.kind === 'bus' ? 1 : clamp(Math.min(k, 1 - k) * 4, 0, 1))
      journey.style.setProperty('--fade', String(clamp(1 - Math.min(k, 1 - k) * 8, 0, 1)))
      journey.querySelector('span')!.textContent =
        trip.kind === 'bus' ? 'I.T.B.  /  București' : '20 decembrie  /  Mai târziu'
      journey.querySelector('b')!.textContent = trip.name
    }
  }
}
