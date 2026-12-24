import type { Simulation } from '../simulation.ts'
import { inPass } from '../carpati.ts'
import { groundY } from '../render/carpati/grade.ts'
import { crossing } from '../render/carpati/cabins/line.ts'
import { km, rallyClock } from './rally.ts'
import { subtitle } from '../subtitles.ts'
import './hud.css'

const stops = ['←', '↑', '↓', '→']
const lenses = ['#ffc478', '#a0fadd', '#ff7963', '#9dd4ff']
const icon = {
  straight: 'M32 57V10M15 27L32 10L49 27',
  right: 'M19 58V42Q19 22 38 22H53M40 9L54 22L40 35',
  tight: 'M17 57V15H54M43 5L54 15L43 27',
  hairpin: 'M14 56V24Q14 8 32 8T50 24V46M38 35L50 48L60 35',
}
function text(el: HTMLElement, value: string) {
  if (el.textContent !== value) el.textContent = value
}

export function passStrip(root: HTMLElement) {
  const el = document.createElement('section')
  el.id = 'passStrip'
  el.hidden = true
  el.innerHTML = `
    <div class="chronometer">
      <small></small><div><time></time><b></b></div>
      <span class="raceScale"><i></i></span>
      <div class="stageSplit"></div>
    </div>
    <div class="cueSheet">
      <svg viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path/></svg>
      <div><b></b><small lang="ro"></small><small class="english" lang="en"></small></div>
    </div>
    <div class="gearStrip"><b></b><span></span></div>
    <div class="startClock"><b></b><small></small></div>
    <div class="liftTrip">
      <small>Telecabina &nbsp; / &nbsp; Bâlea</small>
      <b></b>
      <div class="liftScale"><i></i></div>
      <span></span>
      <aside><button data-lift="KeyC"></button><button data-lift="KeyX"></button></aside>
    </div>
    <section class="relay" aria-label="Vidraru exhibition">
      <header><span>U.H.E. &nbsp; / &nbsp; Argeș</span><strong>VIDRARU</strong><span>Seria 1966</span></header>
      <div class="relayWindow"><strong></strong><div><b></b><span></span></div></div>
      <div class="lampRow">${stops.map((k, i) => `<button style="--bulb:${lenses[i]}" data-lift="Digit${i + 1}" aria-label="Lamp ${i + 1}"><i></i><b>${k}</b><small>L &nbsp; 0${i + 1}</small></button>`).join('')}</div>
      <div class="relayInstruction"></div>
      <footer><button data-lift="Space"></button><button data-lift="KeyX"></button></footer>
    </section>`
  root.appendChild(el)
  const find = (s: string) => el.querySelector<HTMLElement>(s)!
  const clock = find('.chronometer'),
    title = find('.chronometer small'),
    time = find('time'),
    left = find('.chronometer b'),
    special = find('.stageSplit'),
    progress = find('.raceScale i')
  const cue = find('.cueSheet'),
    symbol = find('.cueSheet svg'),
    curve = symbol.firstElementChild!,
    distance = find('.cueSheet b'),
    voice = find('.cueSheet small'),
    english = find('.cueSheet .english')
  const gearbox = find('.gearStrip'),
    gear = find('.gearStrip b'),
    grade = find('.gearStrip span')
  const start = find('.startClock'),
    count = find('.startClock b'),
    tip = find('.startClock small')
  const tram = find('.liftTrip'),
    name = find('.liftTrip b'),
    line = find('.liftScale i'),
    timer = find('.liftTrip span'),
    view = find('.liftTrip button'),
    skip = find('.liftTrip button+button')
  const relay = find('.relay'),
    dots = find('.relayWindow b'),
    say = find('.relayWindow strong'),
    round = find('.relayWindow span'),
    keys = find('.relayInstruction')
  const repeat = find('.relay footer button'),
    exit = find('.relay footer button+button')
  const bulbs = Array.from(el.querySelectorAll<HTMLButtonElement>('.lampRow button'))
  let current: Simulation | undefined
  const activate = (e: Event) => {
    const target = (e.target as Element).closest<HTMLElement>('[data-lift]')
    if (!target || !current) return
    e.preventDefault()
    current.life.mountain.key(target.dataset.lift!)
  }
  el.addEventListener('pointerdown', (e) => {
    if (e.button === 0) activate(e)
  })
  el.addEventListener('click', (e) => {
    if (!e.detail) activate(e)
  })
  return (g: Simulation, map: boolean) => {
    current = g
    const m = g.life.mountain
    const r = m.rally,
      ride = m.ride,
      p = m.game
    const drive = g.state.driving && inPass(g.player)
    el.hidden = map || !!g.life.panel || (!r && !ride && !p && !drive)
    if (el.hidden) return
    const pad = document.documentElement.hasAttribute('data-pad')
    tram.hidden = !ride
    relay.hidden = !p
    clock.hidden = !r
    gearbox.hidden = !drive
    cue.hidden = start.hidden = true
    if (drive) {
      const ratio = g.motor.gear
      const slope = Math.round(g.motor.grade * 100)
      text(gear, ratio === -1 ? 'R' : !ratio ? 'N' : String(ratio))
      text(grade, (slope > 0 ? '+' : '') + slope + '%   /   ' + Math.round(groundY(g.player)) + ' m')
    }
    if (ride) {
      text(name, ride.ascending ? 'Spre Bâlea Lac' : 'Spre Cascadă')
      text(timer, Math.ceil(46 * (1 - ride.t)) + ' s')
      line.style.transform = 'scaleX(' + crossing(ride.t) + ')'
      text(view, (pad ? 'A' : 'C') + (ride.view ? '   Inside' : '   Outside'))
      text(skip, (pad ? 'B' : 'X') + '   Arrive')
    }
    if (p) {
      const watch = p.calling || p.error > 0
      text(say, p.error ? 'Try again' : watch ? 'Watch' : 'Your turn')
      text(dots, '● '.repeat(p.pointer) + '○ '.repeat(p.length - p.pointer))
      text(round, 'Model 0' + (p.round + 1) + ' / 03')
      text(
        keys,
        watch
          ? 'Remember the order of the lamps.'
          : pad
            ? 'Repeat the sequence on the D-pad.'
            : 'Repeat with 1–4, the arrow keys or a click.'
      )
      text(repeat, (pad ? 'A' : 'Space') + '  Replay')
      text(exit, (pad ? 'B' : 'X') + '  Leave')
      bulbs.forEach((b, i) => {
        b.classList.toggle('on', p.lamp === i)
        b.setAttribute('aria-pressed', String(p.lamp === i))
      })
      return
    }
    if (!r) return
    const until = Math.max(0, r.end - r.s)
    text(title, 'A.C.R.  /  ' + r.course.name)
    text(time, r.seconds ? rallyClock(r.total) : '0:00.00')
    text(left, until > 1000 ? km(until) : Math.round(until) + ' m')
    progress.style.transform = 'scaleX(' + r.progress + ')'
    const delta = r.difference
    text(
      special,
      r.wrong
        ? (pad ? '↓' : 'T') + '   Recover  /  +5 s'
        : r.split > 0
          ? 'C.T. ' +
            String(r.tape.length).padStart(2, '0') +
            '   /   ' +
            (delta !== undefined
              ? (delta > 0 ? '+' : '') + (delta / 100).toFixed(2) + ' s'
              : rallyClock(r.tape.at(-1)!))
          : 'Aur   ' + rallyClock(r.course.gold * 100) + '     ' + r.tape.length + ' / ' + r.gates.length
    )
    special.classList.toggle('slow', r.wrong || (r.split > 0 && (delta ?? 0) > 0))
    if (r.seconds < 0.88) {
      start.hidden = false
      const tally = Math.ceil(r.countdown)
      text(count, tally ? String(Math.min(tally, 3)) : 'Start')
      text(tip, pad ? 'RT  Accelerate  /  LT  Brake' : '↑  Accelerate   /   ↓  Brake')
      start.classList.toggle('open', !tally)
    }
    const note = r.note(g.speed)
    if (!note || !start.hidden) return
    cue.hidden = false
    const mark =
      note.turn === 'straight'
        ? 'straight'
        : note.severity === 'hairpin'
          ? 'hairpin'
          : note.severity === 'tight'
            ? 'tight'
            : 'right'
    if (curve.getAttribute('d') !== icon[mark]) curve.setAttribute('d', icon[mark])
    symbol.style.transform = note.turn === 'left' ? 'scaleX(-1)' : ''
    cue.dataset.bend = mark
    text(distance, Math.round(note.distance) + ' m')
    text(voice, note.text.replace(/\.$/, ''))
    text(english, subtitle(note.text).replace(/\.$/, ''))
  }
}
