import { challenges, clockText, record, venues, type Challenge } from './venues.ts'
import fight from './prints/fight.webp'
import heist from './prints/heist.webp'
import gallery from './prints/gallery.webp'
import circuit from './prints/circuit.webp'
import './menu.css'

export const nightPhotos: Record<Challenge, string> = { fight, heist, gallery, circuit }

export function afterDark(back: () => void, play: (id: Challenge) => void, current?: Challenge) {
  const panel = document.createElement('dialog')
  panel.id = 'afterDark'
  panel.setAttribute('aria-labelledby', 'nightTitle')
  panel.innerHTML = `
    <header>
      <div><small>București &nbsp; / &nbsp; Drumul de centură</small><h2 id="nightTitle">After <em>dark</em></h2></div>
      <button><kbd>Esc</kbd> Back</button>
    </header>
    <section>${challenges
      .map((id, i) => {
        const site = venues[id],
          best = record(id)
        return `<button data-event="${id}" aria-describedby="venueGuide">
        <img alt="" src="${nightPhotos[id]}">
        <span class="reel"><b>0${i + 1}</b>${site.sport}</span>
        <span class="bill"><small>${site.site}</small><strong>${site.title}</strong></span>
        <span class="stamp">${best ? 'Best &nbsp; ' + clockText(best) : 'Play'} <b>↗</b></span>
      </button>`
      })
      .join('')}</section>
    <div id="venueGuide" aria-live="polite"></div>
    <footer><span><kbd>←</kbd> <kbd>→</kbd> Pick &nbsp; <kbd>Enter</kbd> Play</span>
      <span>Records saved &nbsp; · &nbsp; Story untouched</span></footer>`
  document.body.appendChild(panel)
  const buttons = Array.from(panel.querySelectorAll<HTMLButtonElement>('[data-event]'))
  const guide = panel.querySelector<HTMLElement>('#venueGuide')!
  const close = (id?: Challenge) => {
    panel.close()
    panel.remove()
    if (id) play(id)
    else back()
  }
  panel.querySelector('header button')!.addEventListener('click', () => close())
  panel.oncancel = (e) => {
    e.preventDefault()
    close()
  }
  let index = current ? challenges.indexOf(current) : 0
  buttons.forEach((button, i) => {
    const id = challenges[i],
      venue = venues[id]
    button.onclick = () => close(id)
    button.onfocus = () => {
      index = i
      buttons.forEach((b, j) => b.classList.toggle('picked', j === i))
      guide.innerHTML =
        '<p>' +
        venue.sub +
        '</p><div>' +
        venue.keys.map(([key, label]) => '<span><kbd>' + key + '</kbd> ' + label + '</span>').join('') +
        '</div>'
    }
    button.onpointermove = (e) => {
      if (e.pointerType === 'mouse' && document.activeElement !== button) button.focus({ preventScroll: true })
    }
  })
  panel.onkeydown = (event) => {
    event.stopPropagation()
    const arrow = event.key.match(/^Arrow(Left|Right|Up|Down)$/)
    if (arrow) {
      event.preventDefault()
      const delta = /Left|Up/.test(event.key) ? -1 : 1
      const step = matchMedia('(max-aspect-ratio: 1/1)').matches && /Up|Down/.test(event.key) ? 2 : 1
      buttons[(index + delta * step + buttons.length) % buttons.length].focus()
    } else if (/^[1-4]$/.test(event.key) && !event.repeat) {
      event.preventDefault()
      buttons[Number(event.key) - 1].click()
    }
  }
  panel.showModal()
  buttons[index].focus()
}
