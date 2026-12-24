import * as T from 'three'
import type { Hagi } from '../../../legends/hagi/index.ts'
import type { Outcome } from '../../../legends/hagi/attempt.ts'
import { lobBalls, points, spots, sweet, type Round } from '../../../legends/hagi/round.ts'
import { preferences, tilt } from '../../../preferences.ts'
import { goal } from './layout.ts'
import './hud.css'

const calls: Record<Outcome, readonly [ro: string, en: string]> = {
  goal: ['Gol!', ''],
  save: ['Apărat', 'The keeper read it'],
  wall: ['În zid', 'Into the wall'],
  post: ['Bară!', 'Off the woodwork'],
  over: ['Peste', 'Over the bar'],
  wide: ['Pe lângă', 'Wide of the post'],
  short: ['Prea scurt', 'It never got there'],
}
const put = (node: Element, text: string) => {
  if (node.textContent !== text) node.textContent = text
}
const key = (code: string, pad: string) => `<kbd data-pad-key="${pad}">${code}</kbd>`
/** Three quarters of a circle, open at the bottom, 100 units long. */
const ring = (r: number) => {
  const d = r * Math.SQRT1_2
  return `M${-d} ${d}A${r} ${r} 0 1 1 ${d} ${d}`
}
const pips = '<i></i>'.repeat(spots.length)
const markup = `
<div class="hgBoard"><p class="caps"></p>
 <div><b>Ilie</b><span>${pips}</span><strong>0</strong></div>
 <div><b>Hagi</b><span>${pips}</span><strong>0</strong></div></div>
<button class="hgLeave" type="button">${key('X', 'B')} Leave</button>
<div class="hgReel" lang="ro">Reluare</div>
<svg class="hgMeter" viewBox="-60 -60 120 120" fill="none">
 <path class="slot" d="${ring(50)}"/>
 <path class="band" pathLength="100" d="${ring(50)}"/>
 <path class="fill" pathLength="100" d="${ring(50)}"/>
 <path class="mark" d="M0 -58V-42"/></svg>
<div class="hgBoot"><svg viewBox="-50 -50 100 100">
  <circle r="36" fill="#efeadb"/>
  <path fill="#1a2024" d="M0-13L12.4-4 7.6 10.5H-7.6L-12.4-4Z M-31-18L-19-22-15-13-24-5-34-7Z M31-18L19-22 15-13 24-5 34-7Z M-20 30L-14 18-22 12-31 17Z M20 30L14 18 22 12 31 17Z M-7-35.4L0-28 7-35.4Z"/>
  <circle r="36" class="shade"/>
  <path class="way" fill="none"/><path class="tip"/><circle class="spot" r="7.5"/></svg>
 <p><b></b><small></small></p></div>
<ul class="hgHint">
 <li>${key('Mouse', 'LS')}<em>/</em><kbd class="keys">WASD</kbd><kbd class="finger">Drag</kbd> Aim</li>
 <li>${key('Q', 'RS')}<kbd class="keys">E</kbd> Curl</li>
 <li>${key('Click', 'A')}<em>/</em><kbd class="keys">Space</kbd><kbd class="finger" lang="ro">Șut</kbd> <span>Hold, let go on green</span></li></ul>
<div class="hgCall"><strong lang="ro"></strong><span></span></div>
<div class="hgCard" lang="ro"><b>Gheorghe Hagi</b><span>Numărul 10 &nbsp;·&nbsp; 24 de ani</span></div>
<div class="hgSay"><span class="caps"></span><p lang="ro"></p><small class="english" lang="en"></small></div>
<div class="hgSkip">${key('Space', 'A')} Skip</div>
<div class="hgTouch"><div></div><button type="button" lang="ro">Șut</button></div>`

/** The television graphics of the match: score, power, contact, captions. */
export function strip(leave: () => void) {
  let root: HTMLElement | undefined
  let legend: Hagi | undefined
  let update = (_: Round, _camera: T.PerspectiveCamera) => {}
  function build() {
    const el = (root = document.createElement('section'))
    el.id = 'hagiGame'
    el.hidden = true
    el.innerHTML = markup
    document.getElementById('hud')!.append(el)
    const find = <E extends Element = HTMLElement>(s: string) => el.querySelector<E>(s)!
    const [title] = el.querySelectorAll('.hgBoard p')
    const rows = Array.from(el.querySelectorAll('.hgBoard div'), (row) => ({
      row: row as HTMLElement,
      pips: Array.from(row.querySelectorAll('i')),
      sum: row.querySelector('strong')!,
    }))
    const meter = find<SVGElement>('.hgMeter')
    const band = find<SVGPathElement>('.band'),
      fill = find<SVGPathElement>('.fill'),
      mark = find<SVGPathElement>('.mark')
    const spot = find<SVGCircleElement>('.spot'),
      way = find<SVGPathElement>('.way'),
      tip = find<SVGPathElement>('.tip')
    const style = find('.hgBoot b'),
      detail = find('.hgBoot small')
    const call = find('.hgCall'),
      shout = find('.hgCall strong'),
      news = find('.hgCall span')
    const say = find('.hgSay'),
      who = find('.hgSay .caps'),
      line = find('.hgSay p'),
      english = find('.hgSay small')
    const release = find('.hgHint li:last-child span')
    find('.hgLeave').addEventListener('click', leave)
    touch(find('.hgTouch div'), find('.hgTouch button'))

    const at = new T.Vector3()
    let title_ = -1
    let bent = NaN,
      lifted = NaN
    let quiet = 0
    update = (r, camera) => {
      const lob = r.mode === 'lob'
      el.dataset.phase = r.phase
      el.toggleAttribute('data-charging', r.charging)
      el.toggleAttribute('data-learned', r.ilie.length > 1)
      const ball = r.ilie.length + (r.last ? 0 : 1)
      const count = r.kick * 8 + ball
      if (count !== title_) {
        title_ = count
        const far = Math.round(Math.hypot(r.spot.x, r.spot.z)) + ' m'
        put(
          title,
          lob
            ? `Ball ${Math.min(lobBalls, ball)} of ${lobBalls}   ·   ${far}`
            : r.sudden
              ? `Decider   ·   ${far}`
              : `Kick ${r.kick + 1} of ${spots.length}   ·   ${far}`
        )
      }
      const { ilie, hagi } = r.total
      rows.forEach(({ row, pips, sum }, i) => {
        const list = i ? r.hagi : r.ilie
        // Deciders push the oldest kick off the board.
        const from = Math.max(0, list.length - pips.length)
        const most = lob ? lobBalls : pips.length
        row.hidden = lob && i > 0
        pips.forEach((pip, k) => {
          const v = list[from + k]
          pip.hidden = k >= most
          put(pip, v === undefined ? '' : v ? String(v) : '–')
          pip.className = v === undefined ? '' : v > points.goal ? 'more' : v ? 'in' : 'out'
        })
        put(sum, String(i ? hagi : ilie))
        row.toggleAttribute('data-turn', (r.kicker === 'hagi') === i > 0 && r.phase !== 'done')
      })

      // The meter sits around the real ball, where the eyes already are.
      const aim = r.phase === 'aim',
        gone = r.phase === 'run' && r.kicker === 'ilie' && r.clock < 0.55
      meter.toggleAttribute('data-on', aim || gone)
      if (aim || gone) {
        if (aim) {
          at.set(goal.x + r.spot.x, 0.11, goal.z + r.spot.z).project(camera)
          const h = innerHeight
          const size =
            (0.22 * h) /
            (2 *
              Math.tan(T.MathUtils.degToRad(camera.fov) / 2) *
              camera.position.distanceTo({ x: goal.x + r.spot.x, y: 0.11, z: goal.z + r.spot.z }))
          const w = Math.max(size * 2.5, h * 0.115, 74)
          meter.style.width = meter.style.height = w.toFixed(1) + 'px'
          meter.style.transform = `translate(${((at.x * 0.5 + 0.5) * innerWidth - w / 2).toFixed(1)}px,${((0.5 - at.y * 0.5) * h - w / 2).toFixed(1)}px)`
          const { band: b } = r.spot
          band.style.strokeDasharray = `0 ${((sweet - b) * 100).toFixed(1)} ${(b * 200).toFixed(1)} 200`
          const p = r.charging ? r.power : 0
          fill.style.strokeDasharray = `${(p * 100).toFixed(1)} 200`
          mark.style.transform = `rotate(${(p * 270 - 135).toFixed(1)}deg)`
          meter.dataset.state = !r.charging
            ? 'wait'
            : Math.abs(r.power - sweet) <= b
              ? 'good'
              : p > sweet
                ? 'hard'
                : 'soft'
        } else meter.dataset.state = r.clean ? 'good' : 'miss'
      }
      if (aim && (bent !== r.shape.bend || lifted !== r.shape.loft)) {
        const { bend, loft } = r.shape
        bent = bend
        lifted = loft
        // Struck on the right it goes left. Struck low it climbs.
        const x = -bend * 22,
          y = loft * 20
        spot.setAttribute('cx', x.toFixed(1))
        spot.setAttribute('cy', y.toFixed(1))
        const hook = Math.abs(bend) > 0.08
        const ex = bend * 40,
          ey = -40 + Math.abs(bend) * 12
        way.setAttribute('d', hook ? `M${-bend * 30} 34Q${-bend * 48} -30 ${ex} ${ey}` : `M0 40V${-40}`)
        const turn = hook ? T.MathUtils.radToDeg(Math.atan2(ey + 30, ex + bend * 48)) : -90
        tip.setAttribute(
          'transform',
          `translate(${(hook ? ex : 0).toFixed(1)} ${(hook ? ey : -40).toFixed(1)}) rotate(${turn.toFixed(0)})`
        )
        tip.setAttribute('d', 'M9 0L-4 -7V7Z')
        put(
          style,
          Math.abs(bend) < 0.16
            ? loft < -0.3
              ? 'Low drive'
              : loft > 0.3
                ? 'Up and over'
                : 'Straight'
            : `${bend < 0 ? 'Curls left' : 'Curls right'}`
        )
        put(
          detail,
          Math.abs(bend) < 0.16 && Math.abs(loft) <= 0.3
            ? 'Dead ball, it wobbles'
            : loft > 0.3
              ? 'Climbs, then drops'
              : loft < -0.3
                ? 'Skims the grass'
                : Math.abs(bend) > 0.7
                  ? 'Full inside of the foot'
                  : 'Inside of the foot'
        )
      }
      put(release, r.charging ? 'Now move for contact' : 'Hold, let go on green')

      const last = r.phase === 'after' || r.phase === 'done' ? r.last : undefined
      const shown = r.phase === 'done' ? r.clock > 0.25 : !!last && r.clock < 1.9
      call.toggleAttribute('data-on', shown)
      if (r.phase === 'done') {
        put(shout, lob ? (r.won ? 'Ce unghi!' : 'Mai înalt!') : r.won ? 'L-ai bătut pe Hagi!' : 'Azi, Hagi')
        put(news, lob ? '' : `${ilie} – ${hagi}`)
        call.dataset.tone = r.won ? 'goal' : 'miss'
      } else if (last) {
        const v = last.verdict
        put(shout, calls[v.outcome][0])
        call.dataset.tone = v.outcome === 'goal' ? 'goal' : 'miss'
        const launch = r.attempt.plan.launch
        put(
          news,
          v.outcome === 'goal'
            ? [
                r.phase === 'after' && r.ilie.length + r.hagi.length && !lob ? '+' + last.points : '',
                v.corner ? 'Top corner' : '',
                v.under ? 'Under the wall' : '',
                v.kiss ? 'In off the post' : '',
                v.bend > 0.8 ? v.bend.toFixed(1) + ' m of curl' : '',
                Math.round(launch.speed * 3.6) + ' km/h',
              ]
                .filter(Boolean)
                .join('   ·   ')
            : last.kicker === 'ilie' && !last.clean
              ? `${calls[v.outcome][1]}   ·   ${launch.speed < r.planned.speed ? 'let go later' : 'let go sooner'}`
              : calls[v.outcome][1]
        )
      }

      const { voice } = legend!
      say.toggleAttribute('data-on', !!voice.text)
      if (voice.text && quiet !== voice.count) {
        quiet = voice.count
        put(who, voice.who)
        put(line, voice.text)
        put(english, preferences.english ? voice.english : '')
      }
      el.toggleAttribute('data-skip', r.skippable && r.clock > 0.6 && r.phase !== 'after')
    }
  }
  /** A finger on the grass aims, a thumb on the button strikes and, still
   * down, moves the boot around the ball, as the mouse does. */
  function touch(field: HTMLElement, button: HTMLElement) {
    const follow = (node: HTMLElement, strike: boolean) => {
      let x = 0,
        y = 0,
        id = -1,
        moved = 0
      node.addEventListener('pointerdown', (e) => {
        if (id >= 0) return
        e.preventDefault()
        id = e.pointerId
        x = e.clientX
        y = e.clientY
        moved = 0
        if (strike) legend?.trigger(true)
        // Refused while the mouse is locked, on a laptop with a touchscreen.
        if (!document.pointerLockElement) node.setPointerCapture(id)
      })
      node.addEventListener('pointermove', (e) => {
        if (e.pointerId !== id) return
        // A locked pointer stands still and only reports how far it was pushed.
        const locked = !!document.pointerLockElement
        const dx = locked ? e.movementX : e.clientX - x,
          dy = locked ? e.movementY : e.clientY - y
        x = e.clientX
        y = e.clientY
        moved += Math.abs(dx) + Math.abs(dy)
        const k = 0.0052 * preferences.lookSpeed
        legend?.look(-dx * k, dy * k * tilt())
      })
      const up = (e: PointerEvent) => {
        if (e.pointerId !== id) return
        id = -1
        if (strike) return legend?.trigger(false)
        if (moved < 9 && legend?.round?.skippable) legend.round.skip()
      }
      node.addEventListener('pointerup', up)
      node.addEventListener('pointercancel', up)
    }
    follow(field, false)
    follow(button, true)
  }
  return (l: Hagi, camera: T.PerspectiveCamera | undefined, map: boolean) => {
    legend = l
    const r = map ? undefined : l.round
    if (!r || !camera) {
      if (root && !root.hidden) root.hidden = true
      return
    }
    if (!root) build()
    root!.hidden = false
    update(r, camera)
  }
}
