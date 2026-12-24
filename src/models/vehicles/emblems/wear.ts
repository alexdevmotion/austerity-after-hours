import type { Card, Socket } from '../bodies/card.ts'
import { fitting } from '../bodies/skin.ts'
import { wearEmblems } from '../bodies/trim.ts'
import { drawEmblem } from './index.ts'
import { wornBy, type Mount } from './roster.ts'
import { seats } from './seats.ts'
import { stand } from './stand.ts'

const across = { script_rear_l: 'script_rear_r', script_rear_r: 'script_rear_l' } as const
/** Some bodies give the badge of the boot nearly the same place as a script. It then
 * goes to the free side. */
function placed(card: Card, mount: Mount, taken: Mount[]): Socket | undefined {
  const socket = card.sockets[mount]
  if (mount !== 'badge_rear' || !socket) return socket
  for (const script of ['script_rear_l', 'script_rear_r'] as const) {
    const other = card.sockets[script]
    if (!other || !taken.includes(script) || taken.includes(across[script])) continue
    if (Math.hypot(other[0] - socket[0], other[1] - socket[1], other[2] - socket[2]) < 0.2)
      return card.sockets[across[script]] ?? socket
  }
  return socket
}

/** The badges of a style and where its body holds them. Hub badges turn with the wheels, not here. */
export function mounted(style: number, card: Card) {
  const set = wornBy(style),
    taken = set.map((w) => w.mount)
  return set.flatMap((worn) => {
    const socket = placed(card, worn.mount, taken)
    return socket && worn.mount !== 'hub_badge' ? [{ ...worn, socket }] : []
  })
}
export const worn = (style: number, card: Card, fine: boolean) =>
  mounted(style, card).map((badge) => {
    const seat = seats[style]?.[badge.key],
      [right, up] = badge.shift ?? [0, 0]
    const bent = seat && (fine ? seat.near : [seat.street])
    return { ...badge, geometry: stand(drawEmblem(badge.name, fine), badge.socket, right, up, bent) }
  })

wearEmblems((style, card, detail) => worn(style, card, detail === 'near').map((w) => fitting(w.geometry)))
