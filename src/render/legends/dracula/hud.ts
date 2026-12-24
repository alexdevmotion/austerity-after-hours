import * as T from 'three'
import { chapters, tasks, type Night } from '../../../legends/dracula/night.ts'
import type { Dracula } from '../../../legends/dracula/index.ts'
import { subtitle } from '../../../subtitles.ts'
import './hud.css'

const { min, max, abs, hypot, round, sin } = Math
const text = (node: Element, value: string) => {
  if (node.textContent !== value) node.textContent = value
}
const flag = (node: HTMLElement, name: string, on: boolean) => {
  if (node.classList.contains(name) !== on) node.classList.toggle(name, on)
}
const size = (node: HTMLElement, name: string, value: number) => {
  const n = value.toFixed(3)
  if (node.style.getPropertyValue(name) !== n) node.style.setProperty(name, n)
}
/** Keyboard and pad names for the same button. */
const labels: Record<string, readonly [string, string]> = {
  KeyX: ['X', 'B'],
  KeyE: ['E', 'A'],
  KeyF: ['F', 'X'],
  KeyG: ['G', 'Y'],
  KeyC: ['C', 'LB'],
  Space: ['Space', 'LT'],
}
const button = (code: string, name: string, inside = '') =>
  `<button data-input="${code}"><kbd>${labels[code][0]}</kbd><span>${name}</span>${inside}</button>`
const calm = matchMedia('(prefers-reduced-motion: reduce)')
const spot = new T.Vector3()

/** The night's clock, the work in hand and what Ilie carries. One section,
 * built on the first night and written to only on a change. */
export function nightStrip(root: HTMLElement) {
  const el = document.createElement('section')
  el.id = 'castleNight'
  el.hidden = true
  el.innerHTML = `
 <i class="gloom"></i><i class="curtain"></i><i class="fade"></i><i class="bar top"></i><i class="bar foot"></i>
 <div class="thumbs"><i class="stick"><b></b></i></div>
 <div class="duty">
  <header><time></time><ol>${chapters.map(() => '<li></li>').join('')}</ol></header>
  <strong></strong><p class="hint"></p><p class="howto"></p>
 </div>
 <div class="wary"><b></b><i></i></div>
 <span class="lead"><i></i><em></em></span>
 <div class="kit">
  ${button('KeyF', 'Torch', '<i class="cell"><b></b></i>')}
  ${button('KeyG', 'Garlic', '<em></em>')}
  ${button('KeyC', 'Crouch')}
  <div class="noise"><span>Noise</span><i></i><i></i><i></i><i></i><i></i></div>
  <div class="wind"><b></b></div>
 </div>
 <div class="speech"><b></b><p></p><small class="english" lang="en"></small></div>
 <div class="deed">
  ${button('Space', 'Hold your breath', '<i><b></b></i>')}
  ${button('KeyE', '', '<i><b></b></i>')}
 </div>
 ${button('KeyX', 'Leave')}`
  root.append(el)
  const find = (s: string) => el.querySelector<HTMLElement>(s)!
  const gloom = find('.gloom'),
    curtain = find('.curtain'),
    fade = find('.fade')
  const duty = find('.duty'),
    clock = find('time'),
    title = find('.duty strong'),
    hint = find('.hint'),
    keys = find('.howto')
  const hours = Array.from(el.querySelectorAll<HTMLElement>('li'))
  const wary = find('.wary'),
    word = find('.wary b')
  const lead = find('.lead'),
    metres = find('.lead em')
  const torch = find('.kit [data-input=KeyF]'),
    torchName = find('.kit [data-input=KeyF] span'),
    garlic = find('.kit [data-input=KeyG]'),
    strings = find('.kit [data-input=KeyG] em'),
    crouch = find('.kit [data-input=KeyC]')
  const noise = Array.from(el.querySelectorAll<HTMLElement>('.noise i'))
  const wind = find('.wind')
  const speech = find('.speech'),
    speaker = find('.speech b'),
    line = find('.speech p'),
    english = find('.speech small')
  const use = find('.deed [data-input=KeyE]'),
    verb = find('.deed [data-input=KeyE] span'),
    breath = find('.deed [data-input=Space]')
  const leave = find('section > [data-input=KeyX] span')
  const thumbs = find('.thumbs'),
    stick = find('.stick'),
    knob = find('.stick b')
  const tags = Array.from(el.querySelectorAll<HTMLElement>('[data-input] kbd'))
  let legend: Dracula | undefined
  let pad: boolean | undefined
  let beat = 0,
    last = 0

  // -- Fingers --------------------------------------------------------------
  // Left half walks, right half looks, a tap does what E does.
  type Touch = { x: number; y: number; at: number; walk: boolean; far: number; lx: number; ly: number }
  const fingers = new Map<number, Touch>()
  const halt = () => {
    legend?.thumb.neutral()
    stick.hidden = true
  }
  stick.hidden = true
  thumbs.addEventListener('pointerdown', (e) => {
    e.preventDefault()
    thumbs.setPointerCapture(e.pointerId)
    const walk = e.clientX < innerWidth * 0.45
    const { clientX: x, clientY: y } = e
    fingers.set(e.pointerId, { x, y, at: e.timeStamp, walk, far: 0, lx: x, ly: y })
    if (walk) {
      stick.hidden = false
      stick.style.transform = `translate(${x}px,${y}px)`
      knob.style.transform = ''
    }
  })
  thumbs.addEventListener('pointermove', (e) => {
    const f = fingers.get(e.pointerId)
    if (!f || !legend) return
    const { clientX: x, clientY: y } = e
    f.far += hypot(x - f.lx, y - f.ly)
    if (f.walk) {
      const reach = max(38, innerHeight * 0.13)
      const dx = (x - f.x) / reach,
        dy = (y - f.y) / reach
      const d = hypot(dx, dy),
        k = d > 1 ? 1 / d : 1
      const { thumb } = legend
      thumb.x = d > 0.16 ? dx * k : 0
      thumb.z = d > 0.16 ? -dy * k : 0
      // Pushed past the rim, he runs.
      thumb.sprint = d > 1.25
      knob.style.transform = `translate(${dx * k * reach}px,${dy * k * reach}px)`
    } else legend.look((f.lx - x) * 0.0052, (y - f.ly) * 0.0042)
    f.lx = x
    f.ly = y
  })
  const lift = (e: PointerEvent) => {
    const f = fingers.get(e.pointerId)
    fingers.delete(e.pointerId)
    if (f?.walk) halt()
    if (f && e.type === 'pointerup' && f.far < 12 && e.timeStamp - f.at < 260) legend?.press('KeyE')
  }
  thumbs.addEventListener('pointerup', lift)
  thumbs.addEventListener('pointercancel', lift)
  const press = (e: Event) => {
    const b = (e.target as Element).closest<HTMLElement>('[data-input]')
    if (!b || !legend) return
    e.preventDefault()
    const code = b.dataset.input!
    if (code === 'KeyX') legend.life.key('KeyX')
    else if (code === 'Space') legend.thumb.brake = true
    else legend.press(code)
  }
  el.addEventListener('pointerdown', (e) => {
    if (e.button === 0) press(e)
  })
  el.addEventListener('click', (e) => {
    if (!e.detail) press(e)
  })
  const exhale = () => {
    if (legend) legend.thumb.brake = false
  }
  breath.addEventListener('pointerup', exhale)
  breath.addEventListener('pointerleave', exhale)

  /** Cuts between places dip to black, and so do the two ways out. */
  function shade(n: Night) {
    const s = n.scene
    let dark = 1 - n.time / 0.9
    if (s?.name === 'arrival') dark = max(dark, 1 - abs(s.time - 3.4) / 0.35)
    if (s?.name === 'caught') dark = max(dark, (s.time - 1.7) / 1.3)
    if (s?.name === 'finale') dark = max(dark, 1 - (s.length - s.time) / 1.1)
    return min(1, max(0, dark))
  }
  function guide(n: Night, camera: T.PerspectiveCamera) {
    const to = n.guide
    const near = !to || (to.last && to.far < 1.5)
    if (lead.hidden !== near) lead.hidden = near
    if (near) return
    spot.set(to.x, to.y + (to.last ? 1.15 : 1.35), to.z).project(camera)
    const behind = spot.z > 1
    let x = behind ? -spot.x : spot.x,
      y = behind ? -1 : spot.y
    const out = behind || abs(x) > 0.86 || abs(y) > 0.72
    if (out) {
      const k = max(abs(x) / 0.86, abs(y) / 0.72, 1e-3)
      if (behind || k > 1) {
        x /= k
        y /= k
      }
    }
    flag(lead, 'edge', out)
    lead.style.transform = `translate(${(50 + 50 * x).toFixed(2)}cqw,${(50 - 50 * y).toFixed(2)}cqh)`
    text(metres, round(to.far) + ' m')
  }

  return (d: Dracula, camera: T.PerspectiveCamera | undefined, map: boolean) => {
    legend = d
    const n = d.night
    const off = !n || map
    if (el.hidden !== off) el.hidden = off
    if (!n || off) return fingers.size ? (fingers.clear(), halt()) : undefined
    const gamepad = document.documentElement.hasAttribute('data-pad')
    if (gamepad !== pad) {
      pad = gamepad
      for (const t of tags) t.textContent = labels[t.parentElement!.dataset.input!][+pad]
    }
    const { scene } = n
    const visit = n.mode === 'visit'
    flag(el, 'scene', !!scene)
    flag(el, 'visit', visit)
    flag(el, 'hush', !!n.hidden)

    text(clock, n.clock)
    hours.forEach((h, i) => {
      flag(h, 'gone', i < n.chapter)
      flag(h, 'now', i === n.chapter)
    })
    const task = n.task && tasks[n.task]
    if (visit) {
      text(title, n.day ? 'Vizită de zi' : 'Vizită de seară')
      text(hint, 'Look around. The way out is the porch, past the great hall.')
    } else if (task) {
      const left = n.task === 'shutters' ? n.open.filter((o) => o < 1).length : 0
      text(title, task.title + (left && left < 6 ? ' · ' + left : ''))
      text(hint, task.hint)
    } else {
      text(title, 'Până la fix')
      text(hint, 'Stay out of his way until the hour strikes.')
    }
    const fresh = !visit && !scene && n.chapter === 0 && n.time < 34
    if (keys.hidden === fresh) keys.hidden = !fresh
    if (fresh)
      text(
        keys,
        pad
          ? 'Left stick walk   RB run   LB crouch   X torch   Y garlic'
          : 'WASD walk   Shift run   C crouch   F torch   G garlic   Mouse or arrows look'
      )

    // What the Count knows.
    const { count } = n
    const chase = count.mood === 'chase' && !scene
    const alarm = scene || !count.hungry ? 0 : chase ? 1 : count.alarm
    flag(wary, 'on', alarm > 0.04 || (!scene && count.mood === 'search'))
    flag(wary, 'chase', chase)
    size(wary, '--alarm', alarm)
    text(word, chase ? 'Fugi!' : count.mood === 'search' ? 'Vă caută' : 'Ascultă')

    size(torch, '--left', n.battery / 100)
    flag(torch, 'on', n.torch || n.candle)
    flag(torch, 'low', n.battery < 22)
    text(torchName, n.battery ? 'Torch' : 'Candle')
    text(strings, '×' + n.garlic)
    flag(garlic, 'none', !n.garlic)
    flag(crouch, 'on', n.crouching)
    const loud = round(min(1, n.noise / 12.5) * noise.length)
    noise.forEach((i, k) => flag(i, 'on', k < loud))
    size(wind, '--left', max(0, n.stamina))
    flag(wind, 'on', n.stamina < 0.97)

    const said = n.caption
    const bar = said.indexOf('|')
    flag(speech, 'on', !!said)
    if (said) {
      text(speaker, said.slice(0, bar))
      const words = said.slice(bar + 1)
      text(line, words)
      text(english, subtitle(words))
    }

    const act = n.act
    const offer = scene ? (scene.name === 'caught' ? '' : 'Skip') : act ? '…' : n.prompt
    if (use.hidden === !!offer) use.hidden = !offer
    if (act?.kind === 'task' && n.task) text(verb, tasks[n.task].verb)
    else if (offer && !act) text(verb, offer)
    size(use, '--done', act ? min(1, act.time / act.length) : 0)
    flag(use, 'busy', !!act)
    if (breath.hidden === !!n.hidden) breath.hidden = !n.hidden
    size(breath, '--done', n.breath)
    text(leave, d.asking > 0 ? 'Again to leave' : 'Leave')
    if (duty.hidden !== !!scene) duty.hidden = !!scene

    const dt = min(0.1, max(0, n.time - last))
    last = n.time
    const { dread } = n
    beat += dt * (0.9 + 1.5 * dread)
    const throb = calm.matches ? 0 : max(0, sin(beat * 6.283)) ** 6 * dread * 0.24
    size(gloom, '--dread', scene ? 0.25 : 0.2 + 0.62 * dread + throb)
    size(gloom, '--red', chase ? 0.34 + throb : 0)
    size(curtain, '--shut', n.hidden ? 1 : 0)
    if (n.hidden && curtain.dataset.veil !== n.hidden.veil) curtain.dataset.veil = n.hidden.veil
    size(fade, '--dark', shade(n))
    if (camera && !scene && !n.hidden) guide(n, camera)
    else if (!lead.hidden) lead.hidden = true
  }
}
