import * as T from 'three'
import type { Card, Socket } from '../bodies/card.ts'
import { fitting } from '../bodies/skin.ts'
import { wearEmblems } from '../bodies/trim.ts'
import { drawEmblem, type EmblemName } from './index.ts'
import { wornBy } from './roster.ts'

/** Stands an emblem on a panel: `out` away from the metal, `up` along it. */
export function mounted(
  name: EmblemName,
  fine: boolean,
  [x, y, z, ox, oy, oz, ux, uy, uz]: Socket,
  [right, up]: [number, number] = [0, 0]
) {
  const out = new T.Vector3(ox, oy, oz).normalize()
  const across = new T.Vector3(ux, uy, uz).cross(out).normalize()
  const pose = new T.Matrix4().makeBasis(across, out.clone().cross(across), out).setPosition(x, y, z)
  return drawEmblem(name, fine)
    .clone()
    .applyMatrix4(pose.multiply(new T.Matrix4().makeTranslation(right, up, 0)))
}

/** The badges of a style on the sockets its body has. Hub badges turn with the wheels, not here. */
export const worn = (style: number, card: Card, fine: boolean) =>
  wornBy(style).flatMap(({ mount, name, shift }) => {
    const socket = card.sockets[mount]
    return socket && mount !== 'hub_badge' ? [{ mount, name, geometry: mounted(name, fine, socket, shift) }] : []
  })

wearEmblems((style, card, detail) => worn(style, card, detail === 'near').map((w) => fitting(w.geometry)))
