import { strict as assert } from 'node:assert'
import { distance } from '../../src/world.ts'
import { footpath } from '../../src/life/footpath.ts'

const walk = new Set(['KeyW']),
  run = new Set(['KeyW', 'ShiftLeft'])

// Aim the real camera along each leg and move with W. A blocked path
// should fail here, never be covered up by correcting the actor pose.
export function onFoot(g, tick, summary, trace) {
  function arrive(p, radius = 0.32) {
    let nearest = Infinity,
      blocked = 0
    trace('to ' + [p.x, p.z].join(', '))
    while (distance(g.player, p) > radius) {
      const d = distance(g.player, p)
      if (d < nearest - 0.08) {
        nearest = d
        blocked = 0
      } else if (++blocked > 120) throw Error('Stuck walking to ' + JSON.stringify(p) + ' from ' + summary())
      g.viewYaw = Math.atan2(g.player.x - p.x, g.player.z - p.z)
      tick(d > 2.65 ? run : walk)
    }
    for (let i = 0; i < 9; i++) tick()
  }
  function follow(to, r = 0.34) {
    const way = footpath(g.space, g.player, to)
    assert(way, 'No directions to ' + JSON.stringify(to) + ' from ' + summary())
    trace('waypoints: ' + way.length)
    for (const p of way.slice(1)) arrive(p, p === to ? r : 0.29)
  }

  return { arrive, follow }
}
