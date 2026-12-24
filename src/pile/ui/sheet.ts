import { dishes, goods, type DishId } from '../goods.ts'
import type { Pile } from '../index.ts'
import { mark } from './marks.ts'
import './pile.css'

const amount = (id: DishId, left: number) => (goods[id].pieces > 1 ? `<i>${left}/${goods[id].pieces}</i>` : '')
/** Eleven places on the cloth: served, on the way, or still a wish. */
export function dishSheet(pile: Pile) {
  return `<ol id="dishSheet">${dishes
    .map((id) => {
      const served = pile.table.find((s) => s.id === id)
      const load = pile.loads.find((s) => s.id === id)
      const near = load || pile.bagged.includes(id)
      const state = served ? 'served' : near ? 'coming' : 'wish'
      const say = served ? 'on the table' : near ? 'with you' : 'missing'
      const left = served ?? load
      return `<li data-state="${state}" aria-label="${goods[id].en}, ${say}">${mark(id)}<span lang="ro">${goods[id].name}</span>${left ? amount(id, left.left) : ''}</li>`
    })
    .join('')}</ol>`
}
