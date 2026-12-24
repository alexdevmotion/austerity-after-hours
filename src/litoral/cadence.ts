import { angle, distance } from '../world.ts'
import type { Simulation } from '../simulation.ts'

/** One shared timing window for rowing and swimming. A tap at the catch
 * gives an extra push. Movement remains available without the timing game. */
export function cadence(parent: HTMLElement) {
  const el = document.createElement('section')
  el.id = 'waterSport'
  el.innerHTML = `
 <div id="nextBuoy"><i><svg viewBox="0 0 30 30" aria-hidden="true"><path d="M15 1 28 26 15 21 2 26Z"/></svg></i><b></b></div>
 <div class="strokeLog"><b></b><small></small></div>
 <button class="stroke" type="button" aria-label="Extra stroke">
  <strong></strong><div><i></i><b></b></div><span></span>
 </button>`
  parent.append(el)
  const next = el.firstElementChild as HTMLElement
  const arrow = next.firstElementChild as HTMLElement
  const gap = next.lastElementChild!
  const log = el.children[1],
    speed = log.firstElementChild!,
    units = log.lastElementChild!
  const button = el.lastElementChild as HTMLButtonElement
  const needle = button.querySelector('div b') as HTMLElement
  const title = button.querySelector('strong')!,
    prompt = button.querySelector('span')!
  const write = (e: Element, s: string) => {
    if (e.textContent !== s) e.textContent = s
  }
  let current: Simulation | undefined
  button.addEventListener('pointerdown', (e) => {
    if (e.button === 0) {
      e.preventDefault()
      current?.life.aquatics.key('KeyJ')
    }
  })
  return (g?: Simulation) => {
    const w = g?.life.aquatics
    current = g
    el.hidden = !w?.active || w.ship.aboard
    parent.classList.toggle('onWater', !!w?.active)
    if (!g || !w?.active || w.ship.aboard) return
    const pad = document.documentElement.hasAttribute('data-pad')
    const mark = w.mark,
      p = g.hero
    next.hidden = !mark
    if (mark) {
      const bearing = angle(Math.atan2(p.x - mark.x, p.z - mark.z) - g.viewYaw)
      arrow.style.transform = 'rotate(' + -bearing + 'rad)'
      write(gap, Math.ceil(distance(p, mark)) + ' m')
    }
    write(speed, p.speed.toFixed(1))
    write(units, 'm/s  ·  ' + (w.boat ? 'Rame' : w.fast ? 'Craul' : 'Bras'))
    button.hidden = !w.trial && !w.started
    const phase = (w.phase + 0.5) % 1
    needle.style.transform = 'translateX(' + phase * 100 + '%)'
    const result = w.impact > 0
    const onTime = result ? !!w.chain : w.stroke && w.effort > 0.2
    button.classList.toggle('catch', onTime)
    button.classList.toggle('miss', result && !w.chain)
    write(title, result ? w.timing : (pad ? 'RB' : 'J') + '  ·  ' + (onTime ? 'Now!' : w.boat ? 'Drive' : 'Pull'))
    write(
      prompt,
      !w.started ? 'Time a stroke for a boost' : w.chain > 1 ? w.chain + ' in rhythm' : 'Tap in the centre'
    )
  }
}
