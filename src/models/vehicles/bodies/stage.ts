import type { P } from '../../forms.ts'
import { Coach } from '../fabrication.ts'
import { Markings } from '../markings.ts'
import type { Card } from './card.ts'
import { Prints, sheetOf } from './prints.ts'
import { heightAt, project, repaint, skinOf, tinted, type Cut, type Facing, type Surface } from './projector.ts'
import { fitting, type Layer } from './skin.ts'

type Side = 'hull' | 'l' | 'r'
export type Leaves = Partial<Record<Side, Layer>>
export type Range = readonly [number, number]
export type Extent = { x: Range; y: Range; z: Range }
export type Detail = 'near' | 'street' | 'far'
const sides = ['hull', 'l', 'r'] as const

/** The sign shop. Paint, stripes and lettering are cut out of the car's own
 * skin, leaf by leaf, so they bend with it, stop at shut lines and swing with
 * a door. Positions are metres in car space. */
export class Stage {
  readonly extra: Record<Side, Layer[]> = { hull: [], l: [], r: [] }
  readonly prints: Record<Side, Prints>
  readonly fine: boolean
  private skins = new Map<string, Layer>()
  private extents = new Map<number, Extent | undefined>()

  constructor(
    readonly leaves: Leaves,
    private readonly glass: Layer | undefined,
    readonly card: Card,
    readonly detail: Detail,
    style: number
  ) {
    this.fine = detail === 'near'
    const sheet = sheetOf(style)
    this.prints = { hull: new Prints(sheet), l: new Prints(sheet), r: new Prints(sheet) }
  }

  /** Second colour wherever `inside` is above 0, a distance in metres. */
  paint(inside: (x: number, y: number, z: number, part: number) => number) {
    for (const side of sides) this.leaves[side] = repaint(this.leaves[side], inside)
    this.skins.clear()
  }

  private cut(
    facing: Facing,
    cut: Cut,
    on: Surface,
    use: (side: Side, patch: ReturnType<typeof project>) => void
  ) {
    for (const side of sides) {
      const leaf = on === 'glass' ? (side === 'hull' ? this.glass : undefined) : this.leaves[side]
      if (!leaf) continue
      const key = [side, facing, on].join()
      let skin = this.skins.get(key)
      if (!skin) this.skins.set(key, (skin = skinOf(leaf, facing, on)))
      const patch = project(skin, cut)
      if (patch.index.length) use(side, patch)
    }
  }
  /** A field of colour, as another layer of enamel. */
  coat(facing: Facing, color: number, cut: Cut, on: Surface = 'paint') {
    this.cut(facing, cut, on, (side, patch) => {
      const layer = tinted(patch, color)
      if (layer) this.extra[side].push(layer)
    })
  }
  sign(facing: Facing, label: string, cut: Cut, on: Surface = 'paint') {
    if (this.detail === 'far') return
    this.cut(facing, { lift: 0.006, ...cut }, on, (side, patch) => this.prints[side].cover(label, patch))
  }
  /** Something bolted on. It was drawn for another body: `pose` moves it. */
  fit(
    build: (f: Coach, marks: Markings) => void,
    pose: (x: number, y: number, z: number) => P = (x, y, z) => [x, y, z]
  ) {
    const own = new Coach(this.fine),
      marks = new Markings()
    build(own, marks)
    const f = new Coach(this.fine)
    f.include(own, pose)
    const layer = fitting(f.finalize())
    if (layer) this.extra.hull.push(layer)
    if (this.detail !== 'far') this.prints.hull.adopt(marks.build(), pose)
  }

  /** Where a painted panel begins and ends. */
  panel(part: number): Extent | undefined {
    if (this.extents.has(part)) return this.extents.get(part)
    const lo = [Infinity, Infinity, Infinity],
      hi = [-Infinity, -Infinity, -Infinity]
    for (const side of sides) {
      const leaf = this.leaves[side]
      if (!leaf || typeof leaf.part === 'number') continue
      for (let i = 0; i < leaf.part.length; i++)
        if (leaf.part[i] === part && leaf.finish[i] > 6.4)
          for (let k = 0; k < 3; k++) {
            lo[k] = Math.min(lo[k], leaf.position[i * 3 + k])
            hi[k] = Math.max(hi[k], leaf.position[i * 3 + k])
          }
    }
    const extent: Extent | undefined =
      lo[0] < hi[0] ? { x: [lo[0], hi[0]], y: [lo[1], hi[1]], z: [lo[2], hi[2]] } : undefined
    this.extents.set(part, extent)
    return extent
  }
  height = (x: number, z: number) =>
    heightAt(
      sides.flatMap((side) => this.leaves[side] ?? []),
      x,
      z
    )
}

/** A rectangle on a flank, read from outside. `lean` slants it forward as it rises. */
export const onSide = (s: number, z: number, y: number, w: number, h: number, lean = 0): Cut => ({
  map: (_x, py, pz) => [0.5 - (s * (pz - z + lean * (py - y))) / w, 0.5 + (py - y) / h],
})
/** A stretch of a flank from z0 to z1 and from y0 to y1. */
export const along = ([z0, z1]: Range, y0: number, y1: number, lean = 0): Cut => ({
  map: (_x, y, z) => [(z - z0 + lean * (y - y0)) / (z1 - z0), (y - y0) / (y1 - y0)],
})
/** Lettering across the front or the rear. */
export const onEnd = (rear: boolean, x: number, y: number, w: number, h: number): Cut => ({
  map: (px, py) => [0.5 + ((rear ? 1 : -1) * (px - x)) / w, 0.5 + (py - y) / h],
})
/** Lettering on a lid or roof, read from in front of the car or from behind it. */
export const onLid = (behind: boolean, x: number, z: number, w: number, d: number): Cut => ({
  map: (px, _y, pz) => {
    const s = behind ? 1 : -1
    return [0.5 + (s * (px - x)) / w, 0.5 - (s * (pz - z)) / d]
  },
})
/** A stripe that runs the length of the car. `skew` moves it sideways per metre. */
export const down = ([x0, x1]: Range, [z0, z1]: Range, skew = 0): Cut => ({
  map: (x, _y, z) => [(x - x0 - skew * (z - z0)) / (x1 - x0), (z - z0) / (z1 - z0)],
})
