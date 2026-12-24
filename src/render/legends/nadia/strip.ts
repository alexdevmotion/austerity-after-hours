import { speaker, type Nadia } from '../../../legends/nadia/index.ts'
import { levels, type Key } from '../../../legends/nadia/elements.ts'
import type { Quality } from '../../../legends/nadia/marks.ts'
import type { Phase, Routine } from '../../../legends/nadia/routine.ts'
import { tipping } from '../../../legends/nadia/balance.ts'
import type { Simulation } from '../../../simulation.ts'
import { bilingual } from '../../../subtitles.ts'
import { preferences } from '../../../preferences.ts'
import { protocolPage } from './sheet.ts'
import './strip.css'

const labels: Record<Key | 'lean' | 'leave', readonly [keyboard: string, pad: string]> = {
  Space: ['Space', 'A'],
  KeyE: ['E', 'X'],
  KeyW: ['W', 'Y'],
  lean: ['A / D', 'the stick'],
  leave: ['X', 'B'],
}
const verdict: Record<Quality, string> = { curat: 'CURAT', bun: 'BUN', tarziu: 'EZITARE', ratat: 'PIERDUT' }
/** The card between two elements. */
const idle: Partial<Record<Phase, string>> = {
  ready: 'BÂRNĂ',
  fall: 'CĂDERE',
  climb: 'SUS, LA LOC',
  hold: 'ATERIZARE',
}
/** Seconds before a cue when its ring appears, and how wide it starts. */
const early = 1.7
const target = 30

const view = `
  <button class="beamLeave" data-do="leave" tabindex="-1"><kbd></kbd> Leave</button>
  <header><small></small><ol></ol></header>
  <div class="beamCall">
    <button class="beamKey" data-do="act" tabindex="-1" aria-label="Play the element">
      <svg viewBox="-85 -85 170 170" aria-hidden="true">
        <circle class="disc" r="${target}"/><circle class="aim" r="${target}"/>
        <circle class="held" r="${target}" pathLength="100"/><circle class="ring" r="${target}"/>
      </svg><kbd></kbd>
    </button>
    <div class="beamName"><strong lang="ro"></strong><small></small></div>
    <output></output>
    <div class="beamLevel">
      <button data-lean="-1" tabindex="-1" aria-label="Lean left"><kbd></kbd></button>
      <div class="vial"><i></i></div>
      <button data-lean="1" tabindex="-1" aria-label="Lean right"><kbd></kbd></button>
    </div>
  </div>
  <p class="beamVoice"><b></b><span lang="ro"></span></p>`

const write = (node: Element, text: string) => {
  if (node.textContent !== text) node.textContent = text
}

/** What the player should do right now, in a few plain words. */
function hint(run: Routine, pad: boolean) {
  const k = +pad
  if (run.shown) return run.phase === 'ready' ? 'Watch the ring close on every beat' : labels.Space[k] + ' to skip'
  switch (run.phase) {
    case 'ready':
      return `${labels.Space[k]} to begin · ${labels.lean[k]} to balance`
    case 'fall':
      return 'Down. Minus five tenths'
    case 'climb':
      return 'Back up. The music waits for you'
    case 'hold':
      return 'Hold still'
  }
  const next = run.next
  if (!next) return ''
  if (next.kind === 'release') return 'Hold · let go when the ring closes'
  if (run.holding) return 'Hold'
  const beats = run.step?.cues.length ?? 1
  const more = run.phase === 'perform' && beats > 1 && !run.step.cues.some((c) => c.kind === 'release')
  return more ? `${run.cue + 1} of ${beats}, on the beat` : preferences.english ? next.en : ''
}

/** The piece's own overlay: the card with the closing ring, the level under
 * it, the marks so far and what Nadia has to say. */
export function strip() {
  let el: HTMLElement | undefined
  let guest: Nadia | undefined
  const sheet = protocolPage()

  function build() {
    el = document.createElement('section')
    el.id = 'beamGame'
    el.innerHTML = view
    document.getElementById('hud')!.append(el)
    let pressed: number | undefined
    el.addEventListener('pointerdown', (e) => {
      const b = (e.target as Element).closest<HTMLElement>('button')
      if (!b || !guest || e.button) return
      e.preventDefault()
      if (b.dataset.do === 'leave') return guest.cancel()
      if (b.dataset.do === 'act') {
        pressed = e.pointerId
        guest.trigger(true)
      } else guest.hand = +b.dataset.lean!
    })
    const lift = (e: PointerEvent) => {
      if (!guest) return
      if (e.pointerId === pressed) {
        pressed = undefined
        guest.trigger(false)
      } else guest.hand = 0
    }
    window.addEventListener('pointerup', lift)
    window.addEventListener('pointercancel', lift)
    return el
  }

  let parts: ReturnType<typeof collect>
  function collect(root: HTMLElement) {
    const one = <E extends Element>(s: string) => root.querySelector<E>(s)!
    return {
      level: one<HTMLElement>('header small'),
      list: one<HTMLElement>('ol'),
      voice: one<HTMLElement>('.beamVoice'),
      who: one<HTMLElement>('.beamVoice b'),
      line: one<HTMLElement>('.beamVoice span'),
      call: one<HTMLElement>('.beamCall'),
      ring: one<SVGCircleElement>('.ring'),
      held: one<SVGCircleElement>('.held'),
      key: one<HTMLElement>('.beamKey kbd'),
      name: one<HTMLElement>('.beamName strong'),
      note: one<HTMLElement>('.beamName small'),
      mark: one<HTMLElement>('output'),
      scale: one<HTMLElement>('.beamLevel'),
      bubble: one<HTMLElement>('.vial i'),
      leave: one<HTMLElement>('.beamLeave kbd'),
      sides: [...root.querySelectorAll<HTMLElement>('[data-lean] kbd')],
    }
  }
  let run: Routine | undefined,
    seen = -1,
    marked = -1

  function begin(next: Routine) {
    run = next
    seen = marked = -1
    write(parts.level, 'Bârnă · ' + (run.shown ? 'Demonstrație' : levels[run.level].name))
    parts.list.replaceChildren(...run.marks.map(() => document.createElement('li')))
    write(parts.mark, '')
  }

  function verdicts(n: Nadia) {
    for (const { at, beat } of n.happened) {
      if (at <= seen) continue
      if (beat.type === 'cue') {
        marked = at
        parts.mark.dataset.quality = beat.quality
        write(parts.mark, verdict[beat.quality])
        parts.mark.classList.remove('fresh')
        void parts.mark.offsetWidth
        parts.mark.classList.add('fresh')
      } else if (beat.type === 'fall') {
        marked = at + 1.2
        parts.mark.dataset.quality = 'ratat'
        write(parts.mark, '−0,500')
      }
    }
    seen = n.happened.length ? n.happened[n.happened.length - 1].at : seen
    parts.mark.hidden = marked < 0 || n.time - marked > 0.85
  }

  function draw(n: Nadia) {
    const r = n.run!
    if (r !== run) begin(r)
    const pad = document.documentElement.hasAttribute('data-pad')
    write(parts.leave, labels.leave[+pad])
    write(parts.sides[0], pad ? '◂' : 'A')
    write(parts.sides[1], pad ? '▸' : 'D')
    const waiting = r.phase === 'ready'
    verdicts(n)

    // One square per element, filled in as the judges see it.
    const over = r.phase === 'salute' || r.phase === 'marking' || r.phase === 'done'
    const down = over || r.phase === 'hold' || r.phase === 'flight'
    const done = down ? r.marks.length : waiting ? -1 : r.index
    r.marks.forEach((m, i) => {
      const li = parts.list.children[i] as HTMLElement
      const state = i < done ? (m.fell ? 'cazut' : m.quality) : i === done ? 'acum' : ''
      if (li.dataset.mark !== state) li.dataset.mark = state
    })

    el!.classList.toggle('flying', r.phase === 'flight' || r.phase === 'hold')
    parts.voice.hidden = !n.speech
    if (n.speech) {
      write(parts.who, n.speech.by ?? speaker)
      bilingual(parts.line, n.speech.line[0])
    }

    parts.call.hidden = over
    if (over) return
    const next = r.next
    write(parts.key, labels[next?.key ?? 'Space'][+pad])
    parts.key.parentElement!.classList.toggle('idle', !next && !waiting)
    write(parts.name, next?.name ?? idle[r.phase] ?? '…')
    write(parts.note, hint(r, pad))
    const left = next ? next.left : early
    const u = Math.min(1, Math.max(0, left / early))
    const near = !!next && left < early
    parts.ring.style.opacity = near ? String(Math.min(1, (1 - u) * 3)) : '0'
    parts.ring.setAttribute('r', String(target + 34 * u))
    parts.call.classList.toggle('now', near && Math.abs(left) <= levels[r.level].window[0])
    const cues = r.step?.cues
    const share = r.holding && cues ? 1 - left / (cues[r.cue].at - cues[r.cue - 1].at) : 0
    parts.held.style.strokeDashoffset = String(100 - 100 * Math.min(1, Math.max(0, share)))

    // The bubble goes where his weight goes, as seen from the camera.
    const lean = r.balance.lean / tipping
    parts.bubble.style.transform = `translateX(${(-lean * 100).toFixed(1)}%)`
    const risk = Math.abs(lean)
    parts.scale.dataset.risk = risk > 0.72 ? 'mare' : risk > 0.4 ? 'mic' : ''
  }

  return (g: Simulation, map: boolean) => {
    sheet(g)
    guest = g.life.legends.nadia
    const on = guest.active && !!guest.run && !map
    if (!on) {
      if (el) el.hidden = true
      return
    }
    if (!el) parts = collect(build())
    el!.hidden = false
    draw(guest)
  }
}
