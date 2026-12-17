import { portGallery } from '../outer.ts'
import type { Simulation } from '../simulation.ts'
import type { Position, Weapon } from '../combat/arsenal.ts'
import { distance } from '../world.ts'

type Lamp = Position & { index: number; lit: number }
const layouts = [
  [
    [0, 1.6],
    [3.3, 2.45],
    [-3.3, 2.45],
  ],
  [
    [-5.7, 2.4],
    [-2.8, 1.42],
    [0, 2.82],
    [2.8, 1.42],
    [5.7, 2.4],
  ],
  [
    [0, 3.2],
    [-2.5, 2.1],
    [2.5, 2.1],
    [-4.7, 3.7],
    [4.7, 3.7],
    [-6.9, 1.35],
    [6.9, 1.35],
  ],
]

export class Gallery {
  wave = 0
  targets: Lamp[] = []
  count = 0
  private next = 0
  constructor(readonly g: Simulation) {
    this.reset()
  }
  private reset() {
    this.targets = layouts[this.wave].map(([x, y], index) => ({
      index,
      x: portGallery.x + x,
      y,
      z: portGallery.z + 11.6 + (index % 2) * 0.67,
      lit: 0,
    }))
  }
  get hint() {
    if (this.next) return this.wave === 2 ? 'All channels live' : 'Bank clear'
    return ['Aim for the glowing cones', 'Try 3 to sweep the bank', 'Try 4 to link three speakers'][this.wave]
  }
  private light(lamp: Lamp, id: Weapon) {
    lamp.lit = Math.max(Number.EPSILON, this.g.time)
    this.g.action.hitConfirm = 0.18
    this.g.onFeat?.(id)
    this.count++
    if (this.targets.every((t) => t.lit)) this.next = this.g.time + 0.64
  }
  /** Intersect the actual floating cones, clipped to the first physical
   * obstruction. Each resonator lobe can activate one additional cone. */
  intercept(from: Position, to: Position, weapon: Weapon) {
    if (this.next || to.z - from.z < 0.1) return
    const g = this.g
    let best: Lamp | undefined,
      nearest = weapon === 'scatter' ? 1.35 : 1.18
    for (const t of this.targets) {
      if (t.lit) continue
      const k = (t.z - from.z) / (to.z - from.z)
      if (k < 0 || k > 1) continue
      const error = Math.hypot(t.x - from.x - k * (to.x - from.x), t.y - from.y - k * (to.y - from.y))
      if (error < nearest) {
        best = t
        nearest = error
      }
    }
    if (!best) return
    this.light(best, weapon)
    g.cue('ping')
    if (weapon === 'arc') {
      let prior = best
      for (let i = 0; i < 2; i++) {
        const chosen: Lamp = prior
        const adjacent = this.targets
          .filter((t) => !t.lit && distance(t, chosen) <= 5.7)
          .sort((a, b) => distance(a, chosen) - distance(b, chosen))
          .find((t) => !g.space.trace(chosen, t, 0, () => false, 0.045).actor)
        if (!adjacent) break
        this.light(adjacent, weapon)
        g.events.push({ type: 'beam', weapon, origin: { ...prior }, end: { ...adjacent }, hit: true, link: true })
        prior = adjacent
      }
    }
    return { x: best.x, y: best.y, z: best.z }
  }
  update() {
    const g = this.g
    if (g.state.driving || g.transfer || g.state.stars || distance(g.hero, portGallery) > 8 || g.hero.fall)
      return 'left'
    if (this.next && g.time > this.next) {
      if (++this.wave === layouts.length) return 'won'
      this.next = 0
      this.reset()
    }
    for (const t of this.targets) {
      const [x, y] = layouts[this.wave][t.index]
      t.x = portGallery.x + x + Math.sin(g.time * 1.74 + t.index) * this.wave * 0.31
      t.y = y + 0.23 * Math.cos(g.time * 1.95 + t.index * 1.8)
    }
  }
}
