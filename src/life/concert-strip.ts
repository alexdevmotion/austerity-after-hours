import { beat, chart, concertDuration, concertTitle, countIn, keys, labels, type Concert } from './concert.ts'
import './concert-strip.css'

const colours = ['#ffcc65', '#90e8d2', '#ff977b', '#f9f0d7']
const response = {
  perfect: 'Perfect',
  early: 'Good · early',
  late: 'Good · late',
  miss: 'Miss',
  wrong: 'Wrong key',
}
const horizon = beat * 3.5

/** The four tracks lead to the physical keys. Labels distinguish notes even
 * with the display in greyscale. Pointer input sounds on press, not release. */
export function concertStrip(parent: HTMLElement, input?: (code: string) => void) {
  const panel = document.createElement('div')
  panel.id = 'concertStrip'
  panel.hidden = true
  panel.innerHTML = `
    <div class="turntable">
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r="31" fill="#121d20"/>
        <g fill="none" stroke="#ffe7bc" opacity=".34">
          <circle cx="32" cy="32" r="27"/><circle cx="32" cy="32" r="22"/><circle cx="32" cy="32" r="18"/>
          <path d="M22 9Q14 13 10 23M45 52Q52 47 54 40" stroke-width="5"/>
        </g>
        <circle cx="32" cy="32" r="14" fill="#cb3929"/>
        <path d="M23 33l9-10 9 10-9 8z" fill="#ffce6b"/>
        <circle cx="32" cy="32" r="3" fill="#182a2c"/>
      </svg>
      <span><small>I.T.B. &nbsp; / &nbsp; Țambal</small><strong>${concertTitle}</strong></span>
    </div>
    <div class="jury"><strong>0%</strong><span>0 / 60</span><button type="button" aria-label="Leave the stage" aria-keyshortcuts="X">X <small>Leave</small></button></div>
    <div class="scoreRoll">
      <div class="staff"><span class="meter"></span></div>
      <div class="count"><b></b><span>Play when a note lands on its key</span></div>
      <div class="playKeys" role="group" aria-label="Țambal notes"></div>
      <div class="ribbon"><span></span><i></i><b></b></div>
    </div>`
  parent.append(panel)
  const find = (selector: string) => panel.querySelector<HTMLElement>(selector)!
  const disc = find('svg'),
    percentage = find('.jury strong'),
    hits = find('.jury span')
  const count = find('.count b'),
    feedback = find('.count span'),
    rail = find('.staff'),
    pad = find('.playKeys')
  const clock = find('.ribbon span'),
    progress = find('.ribbon i'),
    chain = find('.ribbon b')
  let live: Concert | undefined
  function control(el: HTMLElement, code: string) {
    const play = () => (input ? input(code) : live?.tap(code))
    el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return
      e.stopPropagation()
      e.preventDefault()
      play()
    })
    el.addEventListener('click', (e) => {
      // Keyboard and assistive technology both send a zero-detail click.
      if (!e.detail) play()
    })
  }
  const exit = find('.jury button')
  exit.hidden = !input
  control(exit, 'KeyX')
  const buttons = labels.map((label, lane) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = label
    button.setAttribute('aria-keyshortcuts', label)
    button.style.setProperty('--key', colours[lane])
    control(button, keys[lane])
    pad.append(button)
    return button
  })
  // Only the visible part of the score is kept in the DOM. Moving a marker
  // is a single transform and never requires a layout read in the frame.
  const markers = Array.from({ length: 5 }, () => {
    const marker = document.createElement('div')
    marker.className = 'mallet'
    marker.setAttribute('aria-hidden', 'true')
    marker.append(document.createElement('b'))
    rail.append(marker)
    return marker
  })
  const write = (node: HTMLElement, text: string) => {
    if (node.textContent !== text) node.textContent = text
  }
  return (show?: Concert) => {
    if (!show) {
      if (live) panel.hidden = true
      live = undefined
      return
    }
    if (!live) panel.hidden = false
    live = show
    const t = show.time
    const note = chart[show.index]
    const last = show.last
    const fresh = last && t - last.time < 0.46
    const n = Math.ceil((countIn - t) / beat)
    const first = t < countIn && !last
    const remaining = Math.ceil(Math.max(0, concertDuration - t))
    write(percentage, show.percent + '%')
    write(hits, show.hits + ' / ' + show.total + ' notes')
    write(clock, '0:' + String(remaining).padStart(2, '0'))
    write(chain, show.streak + ' in a row')
    write(count, first ? String(n) : '')
    write(
      feedback,
      first
        ? 'Play when a note lands on its key'
        : fresh
          ? response[last.result]
          : !note
            ? show.rating
            : show.index < 4
              ? 'Play when a note lands on its key'
              : ''
    )
    const bad = fresh && (last.result === 'miss' || last.result === 'wrong')
    feedback.classList.toggle('slip', !!bad)
    disc.style.transform = `rotate(${(t * 180).toFixed(2)}deg)`
    progress.style.transform = `scaleX(${Math.min(1, t / concertDuration).toFixed(4)})`
    for (let i = 0; i < buttons.length; i++) {
      const button = buttons[i]
      button.classList.toggle('ready', note?.lane === i && Math.abs(note.time - t) < 0.18)
      button.classList.toggle('strike', t - show.struck[i] < 0.2)
      button.classList.toggle('slip', !!bad && last.lane === i && t - last.time < 0.2)
    }
    for (let i = 0; i < markers.length; i++) {
      const mark = markers[i]
      const entry = chart[show.index + i]
      const hidden = !entry || entry.time - t > horizon
      if (mark.hidden !== hidden) mark.hidden = hidden
      if (hidden) continue
      const lane = entry.lane
      const cell = mark.firstElementChild as HTMLElement
      if (cell.textContent !== labels[lane]) {
        mark.style.setProperty('--key', colours[lane])
        cell.textContent = labels[lane]
      }
      mark.style.transform = `translate(${lane * 100}%,${(100 * Math.min(1, 1 - (entry.time - t) / horizon)).toFixed(3)}%)`
    }
  }
}
