import { bilingual } from '../../subtitles.ts'
import { speakerName } from '../../cast.ts'
import { goods } from '../goods.ts'
import type { Pile } from '../index.ts'
import { mark } from './marks.ts'
import './pile.css'

/** The line under the wallet while something is on its way home, and the
 * captions of a scene at the table. */
export function pileHud(board: HTMLElement) {
  const strip = document.createElement('div')
  strip.id = 'pileStrip'
  strip.hidden = true
  const stage = document.createElement('section')
  stage.id = 'pileScene'
  stage.hidden = true
  stage.setAttribute('aria-label', 'Masa de Revelion')
  stage.innerHTML =
    '<header><span lang="ro">Masa de Revelion</span><b></b></header><p role="status"></p><button><kbd>Space</kbd> <span>Skip</span></button>'
  board.append(strip, stage)
  const words = stage.querySelector('p')!,
    title = stage.querySelector('b')!
  let pile: Pile | undefined,
    loads: Pile['loads'] | undefined,
    line = ''
  stage.querySelector('button')!.onclick = () => pile?.press('Space')
  return (next: Pile, blocked: boolean) => {
    pile = next
    const scene = pile.scene
    if (stage.hidden === !!scene) stage.hidden = !scene
    if (scene) {
      stage.dataset.kind = scene.kind
      stage.dataset.beat = scene.beat
      const said = scene.said
      const key = said ? said.by + '|' + said.line[0] : ''
      if (key !== line || !title.textContent) {
        line = key
        words.hidden = !said
        bilingual(words, said?.line[0] ?? '', said ? speakerName(said.by) + '   /   ' : '')
        title.textContent = scene.dish
          ? goods[scene.dish].en + '   ·   ' + pile.table.length + ' / 11'
          : '31 decembrie 1989'
      }
    } else if (line || title.textContent) line = title.textContent = ''
    const carried = blocked ? undefined : pile.strip
    if (strip.hidden === !!carried) strip.hidden = !carried
    if (!carried) return
    strip.classList.toggle('fresh', carried.fresh)
    if (loads === carried.loads) return
    loads = carried.loads
    strip.innerHTML = loads
      .map(({ id, left }) => {
        const { name, pieces } = goods[id]
        return `<span title="${name}">${mark(id)}${pieces > 1 ? `<b>${left}</b>` : ''}</span>`
      })
      .join('')
    strip.setAttribute('aria-label', 'Carrying ' + loads.map((l) => goods[l.id].en.toLowerCase()).join(', '))
  }
}
