import * as T from 'three'
import { coats, masterMaterials, onWheel, type CoatName } from '../coats.ts'
import type { Card } from './card.ts'
import { flags, type Piece } from './unpack.ts'

/** Vertices ready for the car shader, waiting to be merged into one draw. */
export type Layer = {
  position: ArrayLike<number>
  normal: ArrayLike<number>
  color: ArrayLike<number>
  finish: ArrayLike<number>
  part: ArrayLike<number> | number
  index: ArrayLike<number>
}
/** One draw with the hood down and one with it up, on the same vertices. */
export type Hooded = { down: T.BufferGeometry; up: T.BufferGeometry }

const outside: readonly CoatName[] = ['cloth', 'vinyl', 'dash', 'carpet', 'canvas', 'wood']
const parked = (finish: number) => -0.5 - finish / 4
/** Only matt coats can hide in first person, so a dashboard's bright and black bits borrow one. */
const hidden: Partial<Record<CoatName, CoatName>> = {
  black: 'dash',
  steel: 'chrome',
  rim: 'chrome',
  reflector: 'chrome',
}

function palette(card: Card) {
  return masterMaterials.map((name) => {
    const tone = outside.includes(name) ? card.tones[name] : undefined
    const c = new T.Color(tone ?? coats[name].color)
    const { finish } = coats[name]
    const away = coats[hidden[name] ?? (finish < 1.7 ? name : 'dash')].finish
    return { r: c.r, g: c.g, b: c.b, finish, wheel: onWheel(finish), away: parked(away) }
  })
}

export function layer(piece: Piece, card: Card): Layer {
  const { count, kit } = piece
  const look = palette(card)
  const color = new Float32Array(count * 3),
    finish = new Float32Array(count),
    part = new Float32Array(count)
  for (let i = 0; i < count; i++) {
    const c = look[kit[i * 4]],
      open = kit[i * 4 + 1] / 255,
      flag = kit[i * 4 + 3]
    color[i * 3] = c.r * open
    color[i * 3 + 1] = c.g * open
    color[i * 3 + 2] = c.b * open
    finish[i] = flag & flags.wheel ? c.wheel : flag & flags.cabin ? c.away : c.finish
    part[i] = kit[i * 4 + 2]
  }
  return { position: piece.position, normal: piece.normal, color, finish, part, index: piece.index }
}

/** Fittings built in code join the same draw. */
export function fitting(g: T.BufferGeometry, part = 0): Layer | undefined {
  if (!g.index?.count) return
  const of = (name: string) => g.getAttribute(name)?.array as Float32Array
  return {
    position: of('position'),
    normal: of('normal'),
    color: of('color'),
    finish: of('finish'),
    part: g.hasAttribute('part') ? of('part') : part,
    index: g.index.array,
  }
}

export function sew(
  fixed: (Layer | undefined)[],
  down: (Layer | undefined)[] = [],
  up: (Layer | undefined)[] = []
): Hooded {
  const sets = [fixed, down, up].map((s) => s.filter((l): l is Layer => !!l))
  const all = sets.flat()
  const count = all.reduce((n, l) => n + l.finish.length, 0)
  const position = new Float32Array(count * 3),
    normal = new Float32Array(count * 3),
    color = new Float32Array(count * 3),
    finish = new Float32Array(count),
    part = new Float32Array(count)
  let v = 0
  const order = sets.map((set) => {
    const index = new Uint32Array(set.reduce((n, l) => n + l.index.length, 0))
    let at = 0
    for (const l of set) {
      position.set(l.position, v * 3)
      normal.set(l.normal, v * 3)
      color.set(l.color, v * 3)
      finish.set(l.finish, v)
      if (typeof l.part === 'number') part.fill(l.part, v, v + l.finish.length)
      else part.set(l.part, v)
      for (let i = 0; i < l.index.length; i++) index[at++] = l.index[i] + v
      v += l.finish.length
    }
    return index
  })
  const attributes = {
    position: new T.BufferAttribute(position, 3),
    normal: new T.BufferAttribute(normal, 3),
    color: new T.BufferAttribute(color, 3),
    finish: new T.BufferAttribute(finish, 1),
    part: new T.BufferAttribute(part, 1),
    strike: new T.BufferAttribute(new Float32Array(count), 1),
  }
  const make = (...ranges: Uint32Array[]) => {
    const total = ranges.reduce((n, r) => n + r.length, 0)
    const index = count > 65535 ? new Uint32Array(total) : new Uint16Array(total)
    let at = 0
    for (const r of ranges) {
      index.set(r, at)
      at += r.length
    }
    const g = new T.BufferGeometry()
    for (const [name, attribute] of Object.entries(attributes)) g.setAttribute(name, attribute)
    g.setIndex(new T.BufferAttribute(index, 1))
    g.computeBoundingSphere()
    return g
  }
  const first = make(order[0], order[1])
  return { down: first, up: order[1].length || order[2].length ? make(order[0], order[2]) : first }
}
