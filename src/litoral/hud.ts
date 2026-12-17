import { choreography, steps, stepTime } from './ring.ts'
import type { Holiday } from './holiday.ts'
import type { Simulation } from '../simulation.ts'
import './hud.css'

const arrow = ['←', '↑', '↓', '→']
const stripes = ['#ffae43', '#8aebc4', '#ff8298', '#ffe5a7']
const number = (n: number) => String(n).padStart(2, '0')
const update = (node: HTMLElement, text: string) => {
  if (node.textContent !== text) node.textContent = text
}

export function resortStrip(root: HTMLElement) {
  const el = document.createElement('section')
  el.id = 'summerGame'
  el.hidden = true
  el.innerHTML = `
 <button class="leaveSea" data-input="KeyX"><kbd>X</kbd> Leave</button>
 <div class="volleyBoard">
   <div><small>Cupa B.T.T. &nbsp; / &nbsp; Primul la 5</small>
   <div><span>Ilie &amp; Dana</span><strong>0</strong></div><div><span>Mircea &amp; Ana</span><strong>0</strong></div></div>
   <aside><div class="rally"></div><div class="playCall"></div>
   <div class="tapTime"><i></i></div>
   <div class="ballBtns"><button data-input="KeyJ"><kbd>J</kbd> Play</button><button data-input="KeyV"><kbd>V</kbd> Spike</button></div></aside>
 </div>
 <div class="parkBoard">
   <div><small>Alb la mutare &nbsp; / &nbsp; <span></span></small><strong></strong><p></p></div>
   <aside><span class="coordinates"></span><button data-input="KeyE"><kbd>E</kbd> Select</button>
   <button data-input="KeyH"><kbd>H</kbd> Hint</button><button data-input="KeyR"><kbd>R</kbd> Reset</button></aside>
 </div>
 <div class="ringBoard">
   <div><small>Ring &nbsp; / &nbsp; Costinești</small><strong>Ora de bronz</strong><span>0%</span></div>
   <aside><div class="recordFeed"><b></b><small></small></div>
    <div class="noteBelt"><i></i></div>
    <div class="directionKeys">${arrow.map((a, i) => '<button data-input="' + steps[i] + '" aria-label="' + steps[i].slice(5) + '" style="--ink:' + stripes[i] + '">' + a + '</button>').join('')}</div>
   </aside>
 </div>`
  root.append(el)
  let current: Holiday | undefined
  const find = (s: string) => el.querySelector<HTMLElement>(s)!
  const serve = find('.volleyBoard')
  const light = find('.tapTime i')
  const call = find('.playCall')
  const rally = find('.rally')
  const scores = serve.querySelectorAll('strong')
  const puzzle = find('.parkBoard')
  const numberMoves = find('.parkBoard div span')
  const title = find('.parkBoard strong')
  const tips = find('.parkBoard p')
  const square = find('.coordinates')
  const record = find('.ringBoard')
  const result = find('.ringBoard div span')
  const feed = find('.recordFeed b')
  const info = find('.recordFeed small')
  const belt = find('.noteBelt')
  const pads = Array.from(el.querySelectorAll<HTMLButtonElement>('.directionKeys button'))
  const beats = Array.from({ length: 10 }, () => {
    const arrow = document.createElement('span')
    belt.append(arrow)
    return arrow
  })
  const actions: Record<string, string[]> = {
    KeyJ: ['J', 'A'],
    KeyV: ['V', 'X'],
    KeyX: ['X', 'B'],
    KeyE: ['E', 'A'],
    KeyH: ['H', 'X'],
    KeyR: ['R', 'Y'],
  }
  const tags = Array.from(el.querySelectorAll<HTMLElement>('[data-input] kbd'))
  let pad: boolean | undefined
  function press(ev: Event) {
    const b = (ev.target as Element).closest<HTMLElement>('[data-input]')
    if (!b || !current) return
    ev.preventDefault()
    current.key(b.dataset.input!)
  }
  el.addEventListener('pointerdown', (e) => {
    if (e.button === 0) press(e)
  })
  el.addEventListener('click', (e) => {
    if (!e.detail) press(e)
  })
  return (h?: Holiday) => {
    current = h
    el.hidden = !h?.active
    if (!h?.active) return
    const gamepad = document.documentElement.hasAttribute('data-pad')
    if (gamepad !== pad) {
      pad = gamepad
      for (const t of tags) t.textContent = actions[t.parentElement!.dataset.input!][+pad]
    }
    const { match: m, chess: c, disc: d } = h
    serve.hidden = !m
    puzzle.hidden = !c
    record.hidden = !d
    if (m) {
      update(scores[0], String(m.ours))
      update(scores[1], String(m.theirs))
      update(
        rally,
        m.point
          ? 'Punct'
          : m.waiting
            ? 'Cupa B.T.T. · Serve'
            : m.combo + ' hits   /   ' + (m.aim ? (m.aim < 0 ? 'Left' : 'Right') : 'Crosscourt')
      )
      update(call, pad ? m.status.replace(/^J   /, 'A   ').replace(/^V   /, 'X   ') : m.status)
      light.parentElement!.hidden = !m.hitting
      light.style.transform = 'scaleX(' + Math.min(1, Math.max(0, 1 - m.left / 1.26)) + ')'
      serve.dataset.turn = m.canHit ? 'hit' : m.point ? 'point' : 'watch'
    }
    if (c) {
      update(title, c.study.title)
      update(numberMoves, c.won ? 'Șah mat' : c.waiting ? 'Tablă' : 'Mate in ' + c.left)
      update(
        tips,
        c.comment || (pad ? 'Move with the stick · A to select' : 'Choose a piece with the arrows or click it.')
      )
      update(square, c.label)
    }
    if (d) {
      update(result, d.score + '%')
      const at = d.time / stepTime
      const combo = number(d.combo)
      const feedback = d.time - d.flash < 0.49
      update(feed, at < 7.51 ? 'Start in ' + Math.ceil(8 - at) : feedback ? d.message : combo + ' combo')
      update(
        info,
        at < 8
          ? 'Tap each arrow as it crosses the square'
          : combo + ' combo   /   0:' + number(Math.ceil(30 - d.time))
      )
      belt.style.setProperty('--beat', String(at % 1))
      for (let i = 0; i < 4; i++) pads[i].classList.toggle('on', d.lane === i && d.time - d.flash < 0.213)
      let used = 0
      for (let i = 0; i < choreography.length; i++) {
        const n = choreography[i],
          offset = n.beat - at
        if (offset < -0.832 || offset > 7.93 || d.grades[i] > 0) continue
        const icon = beats[used++]
        icon.hidden = false
        update(icon, arrow[n.lane])
        icon.style.color = stripes[n.lane]
        icon.style.transform = 'translateX(calc(-50% + ' + offset * 10.4 + '%))'
        icon.classList.toggle('now', Math.abs(offset) < 0.444)
      }
      for (let i = used; i < beats.length; i++) beats[i].hidden = true
    }
  }
}

export function passStub(g: Simulation) {
  const b = g.pocket.book
  const marks = [
    ['HOTEL', b.forum],
    ['208', b.hotelKey === 2],
    ['VOLEI', b.volleyWins],
    ['ȘAH', b.mates === 7],
    ['RING', b.dance >= 65],
  ]
  return `<div class="ticketSea">
 <div><b>B.T.T.</b><div><span>COSTINEȘTI</span><small>Aug. ’89 &nbsp; / &nbsp; ${b.holiday ? 'Achitat' : 'Program'}</small></div></div>
 <div>${marks.map(([name, earned], i) => '<span class="' + (earned ? 'earned' : '') + '" style="--stamp:' + (i % 2 ? 7 : -9) + 'deg">' + name + '</span>').join('')}</div></div>`
}
