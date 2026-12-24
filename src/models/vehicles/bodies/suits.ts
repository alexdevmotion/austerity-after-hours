import * as T from 'three'
import { militiaBlue, stationWhite } from '../cruiser.ts'
import { registration, cruiserPlate, prizePlate } from '../../../plates.ts'
import type { makeEnamel } from '../enamel.ts'
import { Coach } from '../fabrication.ts'
import { occupant } from '../runningGear.ts'
import { exteriorBlades } from '../blades.ts'
import { vehicleFor } from '../../../fleet.ts'
import type { P } from '../../forms.ts'
import type { Card, Socket } from './card.ts'
import { cardOf, lookOf } from './roster.ts'
import { body, missing, type Level } from './loader.ts'
import { gaveUp, gradually } from './pace.ts'
import { dressUp, type Edition } from './kits.ts'
import { Prints, sheetOf } from './prints.ts'
import { fitting, layer, sew, type Hooded, type Layer } from './skin.ts'
import { Stage, type Detail, type Leaves } from './stage.ts'
import { screenSurface, sweepOf } from './screen.ts'
import { emblems } from './trim.ts'
import type { Packet } from './unpack.ts'

export type { Edition } from './kits.ts'
export type StreetSuit = {
  card: Card
  steel: Hooded
  /** Without the driver baked into passing traffic. */
  vacant: Hooded
  glass: Hooded
  labels: T.BufferGeometry | null
  /** Everything but the plates in one draw, for the end of the street. */
  far: Hooded
  /** Printed sheet of the labels. */
  sheet: () => T.Material
}
export type NearSuit = {
  card: Card
  steel: Hooded
  glass: Hooded
  labels: T.BufferGeometry | null
  doors: Record<
    'l' | 'r',
    { steel: T.BufferGeometry; glass: T.BufferGeometry | null; labels: T.BufferGeometry | null }
  >
  wheels: { left: T.BufferGeometry; right: T.BufferGeometry }[]
  sheet: () => T.Material
}

/** A flat patch on a socket, seen from outside. */
function onSocket([x, y, z, ox, oy, oz, ux, uy, uz]: Socket, w: number, h: number, lift = 0.004) {
  const right = [uy * oz - uz * oy, uz * ox - ux * oz, ux * oy - uy * ox]
  return (u: number, v: number): P => {
    const a = (u - 0.5) * w,
      b = (v - 0.5) * h
    return [
      x + right[0] * a + ux * b + ox * lift,
      y + right[1] * a + uy * b + oy * lift,
      z + right[2] * a + uz * b + oz * lift,
    ]
  }
}

/** Number plates. The forest district paints its own on its sheet. */
function plates(prints: Prints, style: number, card: Card, edition?: Edition) {
  const number =
    edition === 'patrol'
      ? cruiserPlate
      : edition === 'prize'
        ? prizePlate
        : style === 15
          ? 'plaque'
          : registration(style)
  if (number)
    for (const end of ['plate_front', 'plate_rear'] as const) {
      const socket = card.sockets[end]
      if (socket) prints.print(number, onSocket(socket, 0.52, 0.112), 8, 4)
    }
}

/** The swept arms, bent to the measured glass. */
function wipers(style: number, card: Card, detailed: boolean) {
  const f = new Coach(detailed)
  if (card.screen) exteriorBlades(f, style, screenSurface(card.screen), sweepOf(style, card.screen), true)
  return f
}

function driver(style: number) {
  const f = new Coach(false),
    seat = vehicleFor({ style })
  const room = new Coach(false)
  occupant(room, style + 1)
  f.include(room, (x, y, z) => [(x * seat.seatX) / 0.37, y + seat.seatY + 0.02, z + seat.seatZ + 0.1])
  return f
}

const read = (packet: Packet, card: Card, name: string) =>
  [name, name + '_down', name + '_up'].map((n) => {
    const piece = packet.piece(n)
    return piece && layer(piece, card)
  })
function decorate(
  leaves: Leaves,
  pane: Layer | undefined,
  card: Card,
  detail: Detail,
  style: number,
  edition?: Edition
) {
  const stage = new Stage(leaves, pane, card, detail, style)
  dressUp(stage, style, edition)
  return stage
}

const ticket = (level: Level, style: number, edition?: Edition) => [level, style, edition].join('/')
/** The baked body of a style is on its way, but not ready to wear. */
export function arriving(level: Level, style: number, edition?: Edition) {
  const card = cardOf(style)
  return !!card && !missing(card.master, level) && !gaveUp(ticket(level, style, edition))
}

export function streetSuit(style: number, edition?: Edition): StreetSuit | undefined {
  return gradually(ticket('street', style, edition), () => {
    const card = cardOf(style)
    const packet = card && body(card.master, 'street')
    return packet && street(style, card, packet, edition)
  })
}

function* street(style: number, card: Card, packet: Packet, edition?: Edition): Generator<void, StreetSuit> {
  const [shell, down, up] = read(packet, card, 'street')
  const [pane, paneDown, paneUp] = read(packet, card, 'glass')
  yield
  const stage = decorate({ hull: shell }, pane, card, 'street', style, edition)
  yield
  const trim = [
    stage.leaves.hull,
    ...stage.extra.hull,
    fitting(wipers(style, card, false).finalize()),
    ...emblems(style, card, 'traffic'),
  ]
  const steel = sew([...trim, fitting(driver(style).finalize())], [down], [up])
  yield
  const vacant = sew(trim, [down], [up])
  yield
  const glass = sew([pane], [paneDown], [paneUp])
  const [distant, farDown, farUp] = read(packet, card, 'far')
  const horizon = decorate({ hull: distant }, undefined, card, 'far', style, edition)
  const far = sew([horizon.leaves.hull, ...horizon.extra.hull], [farDown], [farUp])
  plates(stage.prints.hull, style, card, edition)
  return { card, steel, vacant, glass, far, labels: stage.prints.hull.build(), sheet: sheetOf(style).material }
}

export function nearSuit(style: number, edition?: Edition): NearSuit | undefined {
  return gradually(ticket('near', style, edition), () => {
    const card = cardOf(style)
    const packet = card && body(card.master, 'near')
    return packet && near(style, card, packet, edition)
  })
}

function* near(style: number, card: Card, packet: Packet, edition?: Edition): Generator<void, NearSuit> {
  const [shell, down, up] = read(packet, card, 'body')
  yield
  const [pane, paneDown, paneUp] = read(packet, card, 'glass')
  const [l] = read(packet, card, 'door_l'),
    [r] = read(packet, card, 'door_r')
  yield
  const stage = decorate({ hull: shell, l, r }, pane, card, 'near', style, edition)
  yield
  const trim = [
    ...stage.extra.hull,
    fitting(wipers(style, card, true).finalize()),
    ...emblems(style, card, 'near'),
  ]
  yield
  const steel = sew([stage.leaves.hull, ...trim], [down], [up])
  yield
  const glass = sew([pane], [paneDown], [paneUp])
  yield
  const door = (s: 'l' | 'r') => {
    const [window] = read(packet, card, 'pane_' + s)
    return {
      steel: sew([stage.leaves[s], ...stage.extra[s]]).down,
      glass: window ? sew([window]).down : null,
      labels: stage.prints[s].build(),
    }
  }
  const doors = { l: door('l'), r: door('r') }
  yield
  const wheels = ['wheel_f', packet.has('wheel_r') ? 'wheel_r' : 'wheel_f'].map((name) =>
    pair(read(packet, card, name)[0]!)
  )
  plates(stage.prints.hull, style, card, edition)
  return { card, steel, glass, doors, wheels, labels: stage.prints.hull.build(), sheet: sheetOf(style).material }
}

/** A wheel is modelled for the right-hand side. Half a turn puts it on the left. */
function pair(source: Layer) {
  const right = sew([source]).down
  const flip = (a: ArrayLike<number>) => Float32Array.from(a, (x, i) => (i % 3 === 1 ? x : -x))
  const left = sew([{ ...source, position: flip(source.position), normal: flip(source.normal) }]).down
  return { left, right }
}

/** Second colours that belong to a livery and not to a model. */
const seconds: Record<number, number> = { 0: 0x5a3558, 11: 0x50898c, 12: 0xe6ddc8, 19: 0x596273, 24: 0xe6ddc8 }
export const paintOf = (style: number, edition?: Edition) => {
  const look = lookOf(style)
  if (!look) return
  if (edition === 'patrol') return { ...look, paint: stationWhite, paint2: militiaBlue }
  if (edition === 'prize') return { ...look, paint: 0xc7281b }
  return { ...look, paint2: look.paint2 ?? seconds[style] }
}

/** Set the colours of one car. Its vertices only hold the shade. The number
 * plate of a second car of a kind picks its colour. */
export function spray(finish: ReturnType<typeof makeEnamel>, style: number, edition?: Edition, plate?: string) {
  const look = paintOf(style, edition)
  if (!look) return
  const others = plate ? look.more : undefined
  const paint = others ? others[Number(plate!.at(-1)) % others.length] : look.paint
  finish.paint.set(paint)
  finish.paint2.set(look.paint2 ?? paint)
  finish.flake.value = look.flake ?? 0
}
