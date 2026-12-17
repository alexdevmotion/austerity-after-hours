import { outings, routes, type Outing } from './places.ts'
import { activityOf, chapterOf, locationOf, readOuting, type Bookmark } from './outing.ts'
import type { Pocket } from './pocket.ts'
import line from './prints/line.webp'
import works from './prints/works.webp'
import promenade from './prints/promenade.webp'
import ignat from './prints/ignat.webp'
import sea from './prints/sea.webp'
import pass from './prints/pass.webp'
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
  metro,
  capital,
}
const english = ['Food queues', 'Factory work', 'Shops & papers', 'Winter feast', 'Black Sea', 'Rally & hiking']

function progress(b: Bookmark, pocket: Pocket) {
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

export function openCity(
  pocket: Pocket,
  back: () => void,
  play: (id: Outing, bookmark?: Bookmark) => void,
  active?: Outing
) {
  const saved = active ? undefined : readOuting()
  const preview = saved && chapterOf(saved)
  const photos = preview === 'metro' || preview === 'capital' ? ([preview, ...outings] as const) : outings
  const minute = saved ? Math.floor(saved.hour * 60 + 0.00001) % 1440 : 0
  const time = String(Math.floor(minute / 60)).padStart(2, '0') + ':' + String(minute % 60).padStart(2, '0')
  const panel = document.createElement('dialog')
  panel.id = 'capital'
  panel.classList.toggle('has-save', !!saved)
  panel.setAttribute('aria-labelledby', 'outingTitle')
  panel.innerHTML = `
    <div id="cityPhotos">${photos.map((id) => `<img alt="" data-photo="${id}" src="${outingPhotos[id]}">`).join('')}</div>
    <div class="cityFrame">
      <header><span><i></i> România &nbsp; / &nbsp; <span class="locality">București</span></span><button><kbd>Esc</kbd> Back</button></header>
      <section>
        <div class="cityTitle"><small>Free roam &nbsp; / &nbsp; <span class="season">Decembrie</span></small><h2 id="outingTitle"><span class="origin">București</span> <em>’89</em></h2></div>
        <div class="departures">
          ${
            saved
              ? `<button data-continue aria-describedby="cityGuide">
            <span aria-hidden="true"></span><b>Continue outing</b><small>${time} &nbsp; / &nbsp; Saved</small>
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
  const close = (id?: Outing, bookmark?: Bookmark) => {
    panel.close()
    panel.remove()
    if (id) play(id, bookmark)
    else back()
  }
  panel.querySelector('header button')!.addEventListener('click', () => close())
  panel.oncancel = (e) => {
    e.preventDefault()
    close()
  }
  let current = active ? outings.indexOf(active) : 0
  buttons.forEach((b, index) => {
    const bookmark = index === 0 ? saved : undefined
    const id = bookmark?.start ?? outings[index - Number(!!saved)],
      route = routes[id],
      shown = bookmark && preview ? preview : id
    b.onclick = () => close(id, bookmark)
    b.onfocus = () => {
      current = index
      panel.querySelector('.locality')!.textContent =
        shown === 'sea' ? 'Litoral' : shown === 'pass' ? 'Carpați' : 'București'
      panel.querySelector('.season')!.textContent =
        shown === 'sea' ? 'August' : shown === 'pass' ? 'Iulie' : 'Decembrie'
      panel.querySelector('.origin')!.textContent =
        shown === 'sea' ? 'Costinești' : shown === 'pass' ? 'Făgăraș' : 'București'
      buttons.forEach((n, j) => n.classList.toggle('picked', j === index))
      for (const img of panel.querySelectorAll<HTMLElement>('[data-photo]'))
        img.classList.toggle('shown', img.dataset.photo === shown)
      panel.querySelector('#cityGuide')!.innerHTML = bookmark
        ? `<small>${progress(bookmark, pocket)}</small><strong>${locationOf(bookmark)}</strong><p>A new start replaces this outing. You keep your money and belongings.</p>`
        : `<small>${route.location}</small><strong>${route.label}</strong><p>${route.guide}</p>`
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
      buttons[(current + buttons.length + delta) % buttons.length].focus({ preventScroll: true })
    } else if (!e.repeat && /^[1-6]$/.test(e.key)) {
      e.preventDefault()
      buttons[Number(e.key) - 1 + Number(!!saved)].click()
    }
  }
  panel.showModal()
  buttons[current].focus({ preventScroll: true })
}
