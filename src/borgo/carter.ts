import type { Actor, Physics } from '../physics.ts'
import type { Simulation } from '../simulation.ts'
import { distance, forward, type Point, type Pose } from '../world.ts'
import { inBorgo } from '../borgo.ts'
import { craft, type Gossip } from './folk.ts'
import { borgoLine } from './terrain.ts'

/** Two farm carts that share the shoulder with everyone else. `lane` is
 * signed metres right of the centreline; both keep to their own right. */
export type Route = { from: number; to: number; lane: number; load: 'hay' | 'coffin' }
export const routes: readonly Route[] = [
  { from: 368, to: 556, lane: 4.95, load: 'hay' },
  { from: 1214, to: 984, lane: -4.95, load: 'coffin' },
]
export const cartSize = { w: 1.94, d: 5.9, h: 1.9 } as const
/** Metres covered by one full cycle of the horse's walk. */
export const horseStride = 0.92
const pace = 1.24,
  sight = 190,
  /** Out of sight in the mist: the cart may go back for another load. */
  unseen = 112

export type Cart = Pose & { route: Route; s: number; speed: number; travelled: number; body?: Actor }

/** Moves the carts while the player is near enough to meet one. They walk
 * off the asphalt, so traffic never has to queue behind them, and stop for
 * whoever stands in the way. */
export class Carter {
  readonly carts: Cart[] = routes.map((route) => ({
    route,
    x: 0,
    z: 0,
    yaw: 0,
    s: route.from,
    speed: 0,
    travelled: 0,
  }))

  constructor() {
    for (const c of this.carts) this.lay(c)
  }

  /** Back to the first load. Called every step while the player is away. */
  clear() {
    for (const c of this.carts) {
      if (c.body?.active) c.body.active = false
      if (c.s === c.route.from) continue
      c.s = c.route.from
      c.speed = c.travelled = 0
      this.lay(c)
    }
  }

  /** The nearest cart on the move, for its hooves. */
  near(p: Point): Cart | undefined {
    let best: Cart | undefined
    for (const c of this.carts)
      if (c.body?.active && c.speed > 0.1 && (!best || distance(p, c) < distance(p, best))) best = c
    return best
  }

  private lay(c: Cart) {
    const { route } = c
    const p = borgoLine.at(c.s, route.lane)
    c.x = p.x
    c.z = p.z
    c.yaw = p.yaw + (route.to < route.from ? Math.PI : 0)
  }

  /** Room for one more pace in front of the horse. */
  private free(space: Physics, c: Cart) {
    const f = forward(c.yaw, cartSize.d / 2 + 1.1)
    return space.clear({ x: c.x + f.x, z: c.z + f.z }, 1.5, 1.9, c.yaw, false, 0, c.body!)
  }

  update(g: Simulation, dt: number, gossip: Gossip) {
    if (!inBorgo(g.player)) return this.clear()
    for (const c of this.carts) {
      const { route } = c
      const range = distance(g.player, c)
      if (range > sight) {
        if (c.body?.active) c.body.active = false
        c.speed = 0
        continue
      }
      c.body ??= g.space.wall({ x: c.x, z: c.z, w: cartSize.w, d: cartSize.d, height: cartSize.h, kind: 'wood' })
      if (!c.body.active) {
        // Never appear on top of a parked car.
        if (!g.space.clear(c, cartSize.w, cartSize.d, c.yaw, false, 0, c.body)) continue
        c.body.active = true
      }
      const dir = Math.sign(route.to - route.from)
      const left = (route.to - c.s) * dir
      if (left <= 0) {
        const start = borgoLine.at(route.from, route.lane)
        if (range > unseen && distance(g.player, start) > unseen) {
          c.s = route.from
          this.lay(c)
          c.body.place(c)
        }
      }
      const target = left > 0 && this.free(g.space, c) ? pace : 0
      c.speed += Math.max(-2.4 * dt, Math.min(0.7 * dt, target - c.speed))
      if (c.speed > 0) {
        const step = Math.min(c.speed * dt, Math.max(0, left))
        c.s += step * dir
        c.travelled += step
        this.lay(c)
        c.body.place(c)
      }
      if (range < 5.4) gossip.hear(g, craft.carter)
    }
  }
}
