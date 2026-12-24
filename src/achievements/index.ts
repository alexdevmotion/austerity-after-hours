import { bestEscape, storage } from '../storage.ts'
import { garageOrder } from '../fleet.ts'
import { outerStops } from '../outer.ts'
import { Pocket } from '../life/pocket.ts'
import { elapsed } from '../litoral/waters.ts'
import { Archive, archiveKey } from '../plan/archive.ts'
import type { Simulation } from '../simulation.ts'
import type { Sound } from '../audio.ts'
import {
  goldTime,
  groups,
  groupSize,
  ids,
  medals,
  meritKey,
  Profile,
  target,
  tools,
  trials,
  type Medal,
} from './profile.ts'
import { emblem } from './emblems.ts'
import './cabinet.css'

const book = new Profile(
  storage.getItem(meritKey),
  (raw) => storage.setItem(meritKey, raw),
  () => storage.getItem(meritKey)
)
const serial = (n: number) => String(n).padStart(2, '0')
const cells = (n: number, done: number, id?: Medal) =>
  Array.from({ length: n }, (_, i) => {
    const filled = id === 'tripleGold' || id === 'journey' || id === 'spectrum' ? book.has(id, i) : i < done
    return `<i class="${filled ? 'filled' : ''}"></i>`
  }).join('')
let notice: HTMLElement | undefined
let remaining = 0

const split = (label: string, value: number | undefined, done = false) =>
  `<span class="${done ? 'collected' : ''}">${done ? '✓ ' : ''}${label}<strong>${value ? elapsed(value / 100) : '—'}</strong></span>`

function details(id: Medal) {
  if (id === 'tripleGold') {
    const legs = trials.map((key, i) => split(medals[key].event, goldTime(key), book.has('tripleGold', i)))
    return `<div class="merit-parts merit-clock">${legs.join('')}</div>`
  }
  if (id === 'swimTime' || id === 'lakeTime' || id === 'seaTime') {
    const best = book.times[id]
    return `<div class="merit-parts merit-clock">${split('Best', best)}${split('Gold', goldTime(id), book.has('tripleGold', trials.indexOf(id)))}</div>`
  }
  if (id === 'spectrum' || id === 'journey') {
    const parts = id === 'spectrum' ? tools : outerStops.map((s) => s.name)
    return `<div class="merit-parts">${parts
      .map((part, i) => {
        const done = book.has(id, i)
        return `<span class="${done ? 'collected' : ''}">${done ? '✓' : '○'} ${part}</span>`
      })
      .join('')}</div>`
  }
  return `<p class="merit-hint">${medals[id].hint}</p>`
}

function certificate(id: Medal) {
  const count = book.progress(id),
    total = target(id),
    earned = book.earned(id),
    index = ids.indexOf(id),
    { title, goal } = medals[id]
  return `<div class="form-line"><b lang="ro">Brevet de merit</b><span>Nr. &nbsp; B–${serial(index + 1)}</span></div>
    <div class="showpiece">${emblem(id)}</div>
    <div class="merit-name"><small>${groups[Math.floor(index / groupSize)]}</small><h3>${title}</h3></div>
    <p class="merit-goal">${goal}</p>
    ${details(id)}
    <div class="merit-state">
      <b class="${earned ? 'awarded' : ''}">${earned ? '✓ Earned' : count ? 'In progress' : 'Locked'}</b>
      ${total > 1 ? `<span class="merit-meter">${cells(total, count, id)}</span>` : ''}
      <strong>${count} / ${total}</strong>
    </div>`
}

function pin(id: Medal, i: number) {
  const earned = book.earned(id),
    name = medals[id].title
  return `<button data-index="${i}" class="merit-pin${earned ? ' issued' : ''}" tabindex="-1"
    aria-label="${name}, ${earned ? 'earned' : 'locked'}, ${book.progress(id)} of ${target(id)}">
    ${emblem(id)}<span>${name}</span>${earned ? '<b aria-hidden="true">✓</b>' : ''}
  </button>`
}

function open(back: () => void) {
  const cabinet = document.createElement('dialog')
  cabinet.id = 'meritCabinet'
  cabinet.setAttribute('aria-labelledby', 'meritTitle')
  cabinet.innerHTML = `<div class="merit-page">
    <header>
      <div><small><i></i> București &nbsp; / &nbsp; <span lang="ro">Palmares</span></small><h2 id="meritTitle">Achievements</h2></div>
      <div class="merit-tally">
        <b>${serial(book.count)} <i>/</i> ${ids.length}</b>
        <span class="merit-meter">${cells(ids.length, book.count)}</span>
      </div>
    </header>
    <div class="merit-body">
      <div class="merit-drawer" role="group" aria-label="Select an achievement">
        ${groups
          .map(
            (group, i) => `<div class="merit-rack" role="group" aria-label="${group}">
          <small><i aria-hidden="true">${serial(i + 1)}<span> / ${serial(groups.length)}</span></i>${group}</small>${ids
            .slice(i * groupSize, (i + 1) * groupSize)
            .map((id, j) => pin(id, i * groupSize + j))
            .join('')}
        </div>`
          )
          .join('')}
      </div>
      <section id="meritPaper" aria-live="polite" aria-atomic="true"></section>
    </div>
    <footer><button><kbd>Esc</kbd> Back</button><span><kbd>←</kbd><kbd>→</kbd><kbd>↑</kbd><kbd>↓</kbd> Select</span>
      <span>${storage.saved(meritKey) ? 'Shared across all runs' : 'Saved for this session only'}</span>
    </footer>
  </div>`
  document.body.appendChild(cabinet)
  const buttons = [...cabinet.querySelectorAll<HTMLButtonElement>('.merit-pin')]
  const drawer = cabinet.querySelector<HTMLElement>('.merit-drawer')!
  const racks = [...drawer.querySelectorAll<HTMLElement>('.merit-rack')]
  const paper = cabinet.querySelector<HTMLElement>('#meritPaper')!
  let active = -1
  const revealRack = () =>
    racks[Math.floor(active / groupSize)].scrollIntoView({ block: 'nearest', inline: 'nearest' })
  const edges = () => {
    drawer.classList.toggle('more-above', drawer.scrollTop > 2)
    drawer.classList.toggle('more-below', drawer.scrollHeight - drawer.clientHeight - drawer.scrollTop > 2)
  }
  drawer.onscroll = edges
  // The certificate is stationary. A wheel over it still browses the
  // collection, while the drawer keeps its native touch and wheel inertia.
  cabinet.onwheel = (event) => {
    if (event.ctrlKey || event.metaKey || !event.deltaY || drawer.contains(event.target as Node)) return
    const unit = event.deltaMode === 1 ? 18 : event.deltaMode === 2 ? drawer.clientHeight : 1
    drawer.scrollTop += event.deltaY * unit
    event.preventDefault()
  }
  const resize = new ResizeObserver(() => {
    if (cabinet.open) {
      revealRack()
      edges()
    }
  })
  function select(index: number, reveal = true) {
    if (active !== index) {
      active = index
      for (const [i, button] of buttons.entries()) {
        button.setAttribute('aria-pressed', String(i === index))
        button.tabIndex = i === index ? 0 : -1
      }
      paper.innerHTML = certificate(ids[index])
    }
    buttons[index].focus({ preventScroll: true })
    // Reveal the category label too. Pointer hover must never pull the
    // drawer out from under a wheel gesture, especially at a clipped row.
    if (reveal) revealRack()
  }
  for (const [i, button] of buttons.entries()) {
    button.onclick = () => select(i)
    button.onfocus = () => {
      if (active !== i) select(i, false)
    }
    button.onpointermove = (e) => {
      if (e.pointerType === 'mouse' && (e.movementX || e.movementY) && active !== i) select(i, false)
    }
  }
  cabinet.onclose = () => {
    resize.disconnect()
    cabinet.remove()
    back()
  }
  cabinet.querySelector('footer button')!.addEventListener('click', () => cabinet.close())
  cabinet.onkeydown = (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    event.stopPropagation()
    const { key } = event
    const vertical = key === 'ArrowUp' ? -1 : key === 'ArrowDown' ? 1 : 0
    const horizontal = key === 'ArrowLeft' ? -1 : key === 'ArrowRight' ? 1 : 0
    const column = active % groupSize
    if (vertical) select((active + vertical * groupSize + ids.length) % ids.length)
    else if (horizontal) select(active - column + ((column + horizontal + groupSize) % groupSize))
    else if (key === 'PageDown' || key === 'PageUp') {
      const step = Math.max(1, Math.floor(drawer.clientHeight / (racks[1].offsetTop - racks[0].offsetTop)))
      const row = Math.floor(active / groupSize) + (key === 'PageDown' ? step : -step)
      select(Math.max(0, Math.min(groups.length - 1, row)) * groupSize + column)
    } else if (key === 'Home') select(0)
    else if (key === 'End') select(ids.length - 1)
    else if (key === 'Escape' || event.code === 'KeyK' || key.toLowerCase() === 'k') {
      if (!event.repeat) cabinet.close()
    } else return
    event.preventDefault()
  }
  cabinet.showModal()
  select(book.last ? ids.indexOf(book.last) : 0)
  resize.observe(drawer)
}

function update(g: Simulation, dt: number, audio: Sound) {
  book.observe(g, outerStops)
  if (!book.pending.length && !remaining) return
  if (
    g.plan.panel ||
    g.plan.cinema.watching ||
    g.life.busy ||
    g.life.aquatics.active ||
    g.tuning >= 0 ||
    g.winEnd > g.time ||
    g.plan.reveal ||
    (g.receipt && g.receipt.until > g.time && (g.receipt.loose || g.window >= 0))
  ) {
    if (notice) notice.hidden = true
    return
  }
  if (remaining > 0) {
    remaining = Math.max(0, remaining - dt)
    notice!.hidden = !remaining
    return
  }
  const id = book.pending.shift()!
  if (!notice) {
    notice = document.createElement('aside')
    notice.id = 'meritToast'
    notice.setAttribute('role', 'status')
    document.getElementById('hud')!.appendChild(notice)
  }
  notice.innerHTML = `${emblem(id)}<div><small>Achievement earned</small><b>${medals[id].title}</b></div><kbd>K</kbd>`
  notice.hidden = false
  remaining = 3.8
  audio.cue('medal')
}

export const achievements = {
  earn: book.earn,
  restore(storyKey: string) {
    book.restore(
      storage.getItem(storyKey),
      new Archive(storage.getItem(archiveKey)),
      garageOrder.some((id) => bestEscape(id) > 0),
      Pocket.open().book
    )
  },
  open,
  update,
}
