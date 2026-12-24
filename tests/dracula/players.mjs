import { standable, stores } from '../../src/legends/dracula/memory.ts'
import { nodes, nearest, route, walk } from '../../src/legends/dracula/plan.ts'

const tick = 1 / 60
const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a))
const aim = (night, p, gain = 1) => {
  const { hero } = night
  night.turn(angle(Math.atan2(hero.x - p.x, hero.z - p.z) - night.yaw) * gain, 0)
}

const side = 61,
  half = 30
const cell = (x, z) => x + half + side * (z + half)
const open = new Map()
const cost = new Float64Array(side * side),
  prior = new Int32Array(side * side),
  toll = new Float64Array(side * side)
/** Which steps of a one-metre grid are free, worked out once per act. */
function lattice(act) {
  if (open.has(act)) return open.get(act)
  const links = Array.from({ length: side * side }, () => [])
  const free = (x, z) => Math.abs(x) <= half && Math.abs(z) <= half && standable(act, x, z, 0.4)
  for (let z = -half; z <= half; z++)
    for (let x = -half; x <= half; x++)
      for (let v = -1; v <= 1; v++)
        for (let u = -1; u <= 1; u++)
          if ((u || v) && free(x + u, z + v) && free(x + u / 2, z + v / 2))
            links[cell(x, z)].push([cell(x + u, z + v), Math.hypot(u, v)])
  open.set(act, links)
  return links
}
/** A walk over open ground, round whatever is in the way and wide of the
 * people in `wary`. Costs are rounded into buckets, so no list is sorted. */
export function trail(act, from, to, wary = []) {
  const links = lattice(act)
  const start = cell(Math.round(from.x), Math.round(from.z)),
    end = cell(Math.round(to.x), Math.round(to.z))
  cost.fill(Infinity)
  prior.fill(-1)
  toll.fill(0)
  for (const w of wary)
    for (let z = Math.max(-half, Math.ceil(w.z - 9)); z <= Math.min(half, w.z + 9); z++)
      for (let x = Math.max(-half, Math.ceil(w.x - 9)); x <= Math.min(half, w.x + 9); x++)
        toll[cell(x, z)] += 9 * Math.max(0, 1 - Math.hypot(w.x - x, w.z - z) / 9)
  const buckets = [[start]]
  cost[start] = 0
  for (let b = 0; b < buckets.length && prior[end] < 0; b++)
    for (const n of buckets[b] ?? [])
      if (Math.floor(cost[n] * 4) === b)
        for (const [m, d] of links[n]) {
          const c = cost[n] + d + toll[m]
          if (c >= cost[m]) continue
          cost[m] = c
          prior[m] = n
          ;(buckets[Math.floor(c * 4)] ??= []).push(m)
        }
  const path = [to]
  for (let n = prior[end]; n >= 0 && n !== start; n = prior[n])
    path.unshift({ x: (n % side) - half, z: Math.floor(n / side) - half })
  return path
}
/** One step of 1462, with the same keys as anybody: low past the sentries,
 * an answer when one calls, and a run for the gate when the riders come. */
export function remember(memory, keys, mind = {}) {
  keys.clear()
  const { hero, goal } = memory
  const aimed = (p) => memory.look(angle(Math.atan2(hero.x - p.x, hero.z - p.z) - memory.yaw), 0)
  if (memory.scene || memory.work) return keys
  if (memory.asked) {
    memory.use()
    return keys
  }
  const near = Math.hypot(goal.x - hero.x, goal.z - hero.z)
  const chased = memory.guards.some((g) => g.mood === 'chase')
  if (memory.prompt && !(memory.lit === stores.length - 1 && watched(memory, goal, 5))) {
    memory.use()
    return keys
  }
  if (memory.act === 'camp' && !memory.raid && near < 9 && !chased && watched(memory, goal, 4.6)) return keys
  mind.wait = (mind.wait ?? 0) - 1
  if (mind.wait < 0 || !mind.path?.length) {
    mind.path = trail(memory.act, hero, goal, memory.raid || memory.act !== 'camp' ? [] : memory.guards)
    mind.wait = 45
  }
  while (mind.path.length > 1 && Math.hypot(mind.path[0].x - hero.x, mind.path[0].z - hero.z) < 0.7)
    mind.path.shift()
  aimed(mind.path[0])
  keys.add('KeyW')
  const close = memory.guards.some((g) => Math.hypot(g.x - hero.x, g.z - hero.z) < 11)
  const low = memory.act === 'camp' && !memory.raid && !chased && close
  if (memory.crouching !== low) memory.crouching = low
  if (memory.raid || chased) keys.add('ShiftLeft')
  return keys
}
const watched = (memory, p, r) =>
  !memory.raid && memory.guards.some((g) => g.mood !== 'calm' && Math.hypot(g.x - p.x, g.z - p.z) < r)
/** From the portrait to the well. Returns the seconds it took. */
export function recall(memory, limit = 400) {
  const keys = new Set(),
    mind = {}
  while (!memory.over && memory.time < limit) memory.tick(remember(memory, keys, mind), tick)
  return memory
}

/** Plays with the same keys and the same marker as anybody else: walks to
 * the job in hand, keeps the torch down, holds up garlic when caught in the
 * open, and at dawn waits in the sun until the Count gives up. */
export function careful(night, limit = 900) {
  const keys = new Set()
  const mind = {}
  let waited = 0
  while (!night.over && night.time < limit) {
    if (night.memory) {
      if (night.memory.time > 400) break
      night.tick(remember(night.memory, keys, mind), tick)
      continue
    }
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
