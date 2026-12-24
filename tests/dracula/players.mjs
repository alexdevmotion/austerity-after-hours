import { nodes, nearest, route, walk } from '../../src/legends/dracula/plan.ts'

const tick = 1 / 60
const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a))
const aim = (night, p, gain = 1) => {
  const { hero } = night
  night.turn(angle(Math.atan2(hero.x - p.x, hero.z - p.z) - night.yaw) * gain, 0)
}

/** Plays with the same keys and the same marker as anybody else: walks to
 * the job in hand, keeps the torch down, holds up garlic when caught in the
 * open, and at dawn waits in the sun until the Count gives up. */
export function careful(night, limit = 900) {
  const keys = new Set()
  let waited = 0
  while (!night.over && night.time < limit) {
    keys.clear()
    const { hero, count } = night
    if (night.scene) {
      night.tick(keys, tick)
      continue
    }
    const gap = Math.hypot(hero.x - count.x, hero.z - count.z)
    const hunted = count.hungry && count.mood === 'chase'
    if (night.hidden) {
      waited += tick
      if (gap < 3.4 && count.room === hero.room) keys.add('Space')
      if (waited > 5 && (gap > 7 || count.room !== hero.room) && count.mood !== 'chase') night.use()
      night.tick(keys, tick)
      continue
    }
    waited = 0
    if (night.dawn && night.sunlit(hero) && count.solid && gap < 8 && count.room === hero.room && !night.act) {
      night.tick(keys, tick)
      continue
    }
    // The torch in his eyes from a few steps away, garlic when he is closer.
    const met = count.hungry && count.solid && gap < 8 && night.visible(count) && count.mood !== 'recoil'
    if (met && (hunted || gap < 5) && !night.sunlit(hero)) {
      if (hunted && gap < 3 && night.garlic) night.ward()
      if (night.battery > 5) {
        if (!night.torch) night.light()
        aim(night, count)
        if (gap < 3.4) keys.add('KeyS')
        night.tick(keys, tick)
        continue
      }
    } else if (night.torch) night.light()
    if (!night.act) {
      const goal = night.guide
      if (goal) {
        if (goal.last && goal.far < 1.1) night.use()
        else {
          aim(night, goal)
          keys.add('KeyW')
          if (hunted || night.dawn || !count.hungry || gap > 24) keys.add('ShiftLeft')
        }
      }
    }
    night.tick(keys, tick)
  }
  return night
}
/** Runs everywhere with the light on, takes the scenic route, asks for it. */
export function noisy(night, limit = 600) {
  const keys = new Set(['KeyW', 'ShiftLeft'])
  let n = 0
  const path = []
  while (!night.over && night.time < limit) {
    const { hero } = night
    if (!night.torch && !night.scene) night.light()
    if (!path.length) route(nearest(hero), (n += 17) % nodes.length, path)
    const p = nodes[path[0]]
    if (p && !night.scene) {
      aim(night, p)
      if (Math.hypot(p.x - hero.x, p.z - hero.z) < 0.5) path.shift()
    }
    night.tick(keys, tick)
    night.sounds.length = 0
  }
  return night
}
/** Metres still missing after walking straight on from a node. */
careful.walk = (from, to) => {
  const body = { x: from.x, z: from.z, yaw: 0, room: from.room }
  for (let i = 0; i < 600; i++) {
    const d = Math.hypot(to.x - body.x, to.z - body.z)
    if (d < 0.05 || !walk(body, ((to.x - body.x) / d) * 0.04, ((to.z - body.z) / d) * 0.04)) break
  }
  return Math.hypot(to.x - body.x, to.z - body.z)
}
