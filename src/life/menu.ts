import { outings, routes, type Outing } from './places.ts'
import {
  activityOf,
  chapterOf,
  locationOf,
  outingSummary,
  readOuting,
  type Bookmark,
  type OutingSummary,
} from './outing.ts'
import type { Simulation } from '../simulation.ts'
import type { Pocket } from './pocket.ts'
import { advise, localDishes } from '../pile/advice.ts'
import { dishes, goods } from '../pile/goods.ts'
import line from './prints/line.webp'
import works from './prints/works.webp'
import promenade from './prints/promenade.webp'
import ignat from './prints/ignat.webp'
import sea from './prints/sea.webp'
import pass from './prints/pass.webp'
import hagi from './prints/hagi.webp'
import nadia from './prints/nadia.webp'
import dracula from './prints/dracula.webp'
import metro from './prints/metro.webp'
import capital from './prints/capital.webp'
import './menu.css'

export const outingPhotos: Record<ReturnType<typeof chapterOf>, string> = {
  line,
  works,
  promenade,
  ignat,
  sea,
  pass,
  hagi,
  nadia,
  dracula,
  metro,
  capital,
}
const english = [
  'Food queues',
  'Factory work',
  'Shops & papers',
  'Winter feast',
  'Black Sea',
  'Rally & hiking',
  'Football',
  'Gymnastics',
  'Borgo Pass',
]

function progress(b: OutingSummary, pocket: Pocket) {
  const task = activityOf(b, pocket)
  if (task === 'metro') return 'Magistrala II  /  Ticket valid'
  if (b.state.refuel) return 'Sunday delivery'
  if (task === 'inspection' || task === 'press') return 'Shift in progress'
  if (task === 'ration' || task === 'fruit') {
    const ahead = b[task]?.ahead
    return ahead ? 'Queue  /  ' + ahead + ' ahead' : 'Your turn at the till'
  }
  if (task === 'held') return 'Bag in line'
  return b.state.driving ? 'Behind the wheel' : 'Last stop'
}

/** One sentence on what comes next, so Continue is a promise and not a mystery. */
function ahead(b: OutingSummary, pocket: Pocket) {
  const [next] = advise(pocket.book, b.state.driving ? b.state.car : b.state.hero, 1)
  const n = pocket.book.pile.table.length
  return `<p class="tableNote"><b>Masa de Revelion ${n} / ${dishes.length}</b> ${next ? next.title + '. ' + next.detail : 'The table is full. The city stays open.'}</p>`
}
function forTable(id: Outing, pocket: Pocket) {
  const here = localDishes(pocket.book, routes[id].goal)
  return here.length
    ? `<p class="tableNote"><b>Masa de Revelion</b> ${goods[here[0]].en}${here
        .slice(1)
        .map((id) => ', ' + goods[id].en.toLowerCase())
        .join('')}</p>`
    : ''
}

export function openCity(
  pocket: Pocket,
  back: () => void,
  play: (id: Outing, bookmark?: Bookmark) => void,
  active?: { sim: Simulation; resume: () => void }
) {
  const saved = active ? undefined : readOuting()
  // Preview the live session even if a different tab owns the disk save.
  const current = active ? outingSummary(active.sim) : saved
  const preview = current && chapterOf(current)
  const offset = Number(!!current)
  const photos = preview === 'metro' || preview === 'capital' ? ([preview, ...outings] as const) : outings
  const minute = current ? Math.floor(current.hour * 60 + 0.00001) % 1440 : 0
  const time = String(Math.floor(minute / 60)).padStart(2, '0') + ':' + String(minute % 60).padStart(2, '0')
  const panel = document.createElement('dialog')
  panel.id = 'capital'
  panel.classList.toggle('has-save', !!current)
  panel.setAttribute('aria-labelledby', 'outingTitle')
  panel.innerHTML = `
    <div id="cityPhotos">${photos.map((id) => `<img alt="" data-photo="${id}" src="${outingPhotos[id]}">`).join('')}</div>
    <div class="cityFrame">
      <header><span><i></i> România &nbsp; / &nbsp; <span class="locality">București</span></span><button><kbd>Esc</kbd> Back</button></header>
      <section>
        <div class="cityTitle"><small>Free roam &nbsp; / &nbsp; <span class="season">Decembrie</span></small><h2 id="outingTitle"><span class="origin">București</span> <em>’89</em></h2></div>
        <div class="departures">
          ${
            current
              ? `<button data-continue aria-describedby="cityGuide">
            <span aria-hidden="true"></span><b>${active ? 'Resume' : 'Continue'} outing</b><small>${time} &nbsp; / &nbsp; ${active ? 'Paused' : 'Saved'}</small>
          </button>`
              : ''
          }
          ${outings
            .map(
              (id, i) => `<button data-visit="${id}" aria-describedby="cityGuide">
          <span>0${i + 1}</span><b>${routes[id].title}</b><small>${english[i]}</small>
        </button>`
            )
            .join('')}</div>
        <article id="cityGuide" aria-live="polite"></article>
      </section>
      <footer><span><kbd>↑</kbd> <kbd>↓</kbd> Choose &nbsp; <kbd>Enter</kbd> Play</span><span>${pocket.lei} lei &nbsp; / &nbsp; ${pocket.book.shifts} paid shift${pocket.book.shifts === 1 ? '' : 's'}</span></footer>
    </div>`
  document.body.appendChild(panel)
  const buttons = Array.from(panel.querySelectorAll<HTMLButtonElement>('.departures button'))
  const close = (select = back) => {
    panel.close()
    panel.remove()
    select()
  }
  panel.querySelector('header button')!.addEventListener('click', () => close())
  panel.oncancel = (e) => {
    e.preventDefault()
    close()
  }
  let selected = 0
  buttons.forEach((b, index) => {
    const resume = index === 0 ? current : undefined
    const id = resume?.start ?? outings[index - offset]
    const route = routes[id]
    const shown = resume && preview ? preview : id
    b.onclick = () => close(resume && active ? active.resume : () => play(id, resume ? saved : undefined))
    b.onfocus = () => {
      selected = index
      panel.querySelector('.locality')!.textContent =
        shown === 'sea' ? 'Litoral' : shown === 'pass' || shown === 'dracula' ? 'Carpați' : 'București'
      panel.querySelector('.season')!.textContent =
        shown === 'sea'
          ? 'August'
          : shown === 'pass'
            ? 'Iulie'
            : shown === 'dracula' || shown === 'hagi' || shown === 'nadia'
              ? 'Octombrie'
              : 'Decembrie'
      panel.querySelector('.origin')!.textContent =
        shown === 'sea'
          ? 'Costinești'
          : shown === 'pass'
            ? 'Făgăraș'
            : shown === 'dracula'
              ? 'Bârgău'
              : 'București'
      buttons.forEach((n, j) => n.classList.toggle('picked', j === index))
      for (const img of panel.querySelectorAll<HTMLElement>('[data-photo]'))
        img.classList.toggle('shown', img.dataset.photo === shown)
      panel.querySelector('#cityGuide')!.innerHTML = resume
        ? `<small>${progress(resume, pocket)}</small><strong>${locationOf(resume)}</strong>${ahead(resume, pocket)}<p>A new start replaces this outing. You keep your money and belongings.</p>`
        : `<small>${route.location}</small><strong>${route.label}</strong><p>${route.guide}</p>${forTable(id, pocket)}`
    }
    b.onpointermove = (e) => {
      if (e.pointerType === 'mouse' && document.activeElement !== b) b.focus({ preventScroll: true })
    }
  })
  panel.onkeydown = (e) => {
    e.stopPropagation()
    if (/^Arrow(Left|Right|Up|Down)$/.test(e.key)) {
      e.preventDefault()
      const delta = /Left|Up/.test(e.key) ? -1 : 1
      buttons[(selected + buttons.length + delta) % buttons.length].focus({ preventScroll: true })
    } else if (!e.repeat && /^[1-9]$/.test(e.key)) {
      e.preventDefault()
      buttons[Number(e.key) - 1 + offset].click()
    }
  }
  panel.showModal()
  buttons[selected].focus({ preventScroll: true })
}
