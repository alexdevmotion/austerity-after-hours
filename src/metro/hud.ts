import { metroStops } from '../metro-stops.ts'
import { carried, objectStation } from './lost.ts'
import { end, sideName, type Service } from './line.ts'
import type { Metro } from './journey.ts'
import { bilingual } from '../subtitles.ts'
import './hud.css'

export const stationView = `<section id="underpass" hidden>
  <div class="rail-status">
    <strong>M<span>2</span></strong>
    <div><small></small><b></b></div>
  </div>
  <div class="rail-purse"><strong></strong><div></div></div>
  <div class="rail-caption" hidden></div>
  <div class="rail-note" hidden></div>
  <div class="rail-lookup" hidden>
    <small>Metroul București &nbsp; / &nbsp; Magistrala II</small>
    <h2>Depoul I.M.G.B. <span>↔</span> Pipera</h2>
    <div class="rail-schematic">${metroStops.map((s) => '<div><i></i><b>' + s.name + '</b></div>').join('')}<em></em></div>
    <p>One coin covers every stop. Choose a side from the signs on the platform. Walk into a doorway or press E beside it. Stay on board to keep going.</p>
    <p></p><footer><kbd>M</kbd> <kbd>Esc</kbd> Close</footer>
  </div>
  <div class="rail-boards">
    <div><span></span><b></b><small></small></div>
    <div><span></span><b></b><small></small></div>
  </div>
  <div class="rail-prompt"><kbd></kbd><b></b></div>
  <div class="rail-details"><span></span><div></div></div>
  <div class="rail-fade"></div>
</section>`

const get = (selector: string) => document.querySelector<HTMLElement>('#underpass ' + selector)!
function put(node: Element, copy: string) {
  if (node.textContent !== copy) node.textContent = copy
}
const controls = (items: string[][]) =>
  items.map(([k, a]) => '<span><kbd>' + k + '</kbd> ' + a + '</span>').join('')
function board(t: Service, m: Metro) {
  if (t === m.aboard && t.rolling) return Math.round(t.speed * 3.6) + ' km/h'
  if (end(m.station, t.direction)) return 'End of line'
  if (t.canBoard) return 'Doors open · ' + Math.ceil(t.untilClose!) + ' s'
  if (t.phase <= 1.96) return 'Arriving'
  if (t.phase < 18) return 'Closing'
  return 'Arrives in ' + Math.ceil(t.wait) + ' s'
}
export function stationHud() {
  const root = document.getElementById('underpass')!
  const tag = get('.rail-status small'),
    headline = get('.rail-status b'),
    purse = get('.rail-purse strong'),
    item = get('.rail-purse div')
  const note = get('.rail-note'),
    caption = get('.rail-caption'),
    fade = get('.rail-fade')
  const map = get('.rail-lookup'),
    dots = Array.from(map.querySelectorAll('.rail-schematic div')),
    here = get('.rail-schematic em')
  const desk = get('.rail-lookup p:last-of-type')
  const line = get('.rail-boards'),
    trains = Array.from(line.querySelectorAll('div'))
  const prompt = get('.rail-prompt'),
    tip = get('.rail-details>span'),
    help = get('.rail-details div')
  let previous = ''
  return (m: Metro | undefined) => {
    root.hidden = !m
    root.parentElement!.classList.toggle('subway', !!m)
    if (!m) return
    const t = m.aboard
    const direction = t?.direction ?? 0
    const pocket = m.g.pocket,
      parcel = carried(pocket)
    put(
      tag,
      t?.rolling
        ? 'Stația următoare  /  ' + sideName(t.direction)
        : t
          ? 'În tren  /  ' + sideName(t.direction)
          : 'Metroul București'
    )
    put(headline, metroStops[m.station + (t?.rolling ? direction : 0)].name)
    put(purse, pocket.lei + ' lei')
    put(item, parcel ? parcel.short + '  →  ' + objectStation(pocket) : '')
    item.hidden = !parcel
    map.hidden = !m.peek
    if (m.peek) {
      dots.forEach((dot, i) => {
        dot.classList.toggle('past', !!(pocket.book.metro & (1 << i)))
        dot.classList.toggle('here', i === m.station)
        dot.classList.toggle('hereafter', parcel?.to === i)
      })
      const offset = direction * (t?.progress ?? 0)
      here.style.left = 12.5 + 25 * (m.station + offset) + '%'
      put(
        desk,
        parcel
          ? 'Take the ' + parcel.short.toLowerCase() + ' to the booth at ' + objectStation(pocket) + '.'
          : pocket.book.returned === 15
            ? 'All four lost items have been returned.'
            : 'Look for lost property on the bench just past the booth. Each return earns 23 lei.'
      )
    }
    const display = m.time < m.quietAt && !!m.message
    note.hidden = !display || m.peek
    const [reward, reply] = m.message.split('|')
    bilingual(note, reply ?? reward, reply && reward + '   /   ')
    caption.hidden = !m.announcement || m.peek
    if (m.announcement) bilingual(caption, m.announcement)
    line.hidden = m.peek
    for (const [i, n] of trains.entries()) {
      const train = m.trains[1 - i]
      const along = train.direction === 1
      n.hidden = !!t && t !== train
      n.classList.toggle('chosen', m.preview === train)
      n.classList.toggle('boarding', train.canBoard && !end(m.station, train.direction))
      put(n.children[0], along ? '1' : '2')
      put(n.children[1], sideName(train.direction))
      put(n.children[2], board(train, m))
    }
    const [key, action] = m.prompt.split('|')
    prompt.hidden = !action || m.peek
    if (action) {
      put(prompt.children[0], key)
      put(prompt.children[1], action)
    }
    tip.hidden = m.peek || !!action
    put(tip, m.guidance)
    const mode = m.peek ? 'map' : m.seat ? 'sit' : t ? 'ride' : 'walk'
    if (previous !== mode) {
      previous = mode
      const extra =
        mode === 'map'
          ? []
          : mode === 'sit'
            ? [['C', 'Stand']]
            : mode === 'ride'
              ? [
                  ['C', 'Sit'],
                  ['Space', 'Next stop'],
                ]
              : [['Space', 'Wait']]
      help.innerHTML = controls(
        mode === 'map'
          ? []
          : [['WASD', 'Move'], ...extra, ['M', 'Line'], ['P', 'Photo'], ['X', t ? 'Platform' : 'Street']]
      )
    }
    fade.style.opacity = String(m.dissolve)
  }
}
