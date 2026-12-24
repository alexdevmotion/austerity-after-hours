import * as T from 'three'
import type { Night } from '../../../legends/dracula/night.ts'
import { bow } from '../../../legends/dracula/count.ts'
import { footing } from '../../../legends/dracula/plan.ts'
import { makeCount, type CountActor } from '../../../models/legends/dracula.ts'
import { flock, type Flock } from './bats.ts'

const { min, max, hypot } = Math
/** The Count and his flock, wherever the night has put them. */
export function cast(scene: T.Scene, quality: number) {
  let count: CountActor | undefined
  let bats: Flock | undefined
  let bare = -1
  let heading = 0
  let was = { x: 0, z: 0, y: 0 }
  function hire() {
    count = makeCount()
    scene.add(count.root)
    bats = flock([26, 46, 64][quality], 0.92)
    bats.mesh.visible = false
    scene.add(bats.mesh)
  }
  return {
    get count() {
      return count
    },
    /** The night on duty. `seen` is false behind closed doors. */
    update(n: Night, time: number, dt: number, seen: boolean, cut: boolean) {
      if (!count) hire()
      const c = n.count,
        { root, state } = count!
      const scene = n.scene
      bare = c.capped ? -1 : bare < 0 ? 0 : bare + dt
      // Resuming after midnight, the cap has long been put away.
      if (cut && !c.capped && scene?.name !== 'midnight') bare = 9
      const y = footing(c)
      root.position.set(c.x, y, c.z)
      root.rotation.set(0, c.yaw, 0)
      if (cut || hypot(c.x - was.x, c.z - was.z) + Math.abs(y - was.y) > 1.5) count!.settle()
      was = { x: c.x, z: c.z, y }
      state.speed = c.speed
      state.hungry = !c.capped && c.mood !== 'porter' && !(scene?.name === 'finale' || scene?.name === 'midnight')
      state.chasing = c.mood === 'chase' && c.since > bow * 0.8
      state.bow =
        c.mood === 'chase'
          ? min(1, c.since / bow)
          : scene?.name === 'midnight'
            ? (scene.time - 2.2) / 1.7
            : scene?.name === 'finale'
              ? (scene.time - 13.6) / 2.2
              : scene?.name === 'arrival'
                ? (scene.time - 4) / 1.7
                : 0
      state.scatter = c.scatter
      state.shield = c.shield
      state.bare = bare
      state.recoil = c.mood === 'recoil'
      state.writing =
        (scene?.name === 'arrival' && scene.time > 6) ||
        (!scene && c.mood === 'porter' && c.speed < 0.1 && hypot(c.x - 1.3, c.z - 10) < 0.9)
      state.lunge = scene?.name === 'caught' ? max(0, min(1, 2.6 - scene.time * 1.5)) : 0
      const near = !scene || scene.name !== 'dawn'
      if (seen && near) count!.animate(time)
      else root.visible = false
      heading += Math.atan2(Math.sin(c.yaw - heading), Math.cos(c.yaw - heading)) * min(1, dt * 6)
      // Off through the moonlight, over the banister and into the night.
      const off = scene?.name === 'midnight' ? max(0, scene.time - 9) : 0
      if (off) bats!.swarm(time, c.x + 2.7 * off, y + 0.9 * off * off, c.z - 2.9 * off, -0.8, c.scatter, 3 * off)
      else if (seen) bats!.swarm(time, c.x, y, c.z, heading, c.scatter, c.speed)
      else bats!.mesh.visible = false
    },
    /** Behind the counter, writing up the register, for the pages. */
    attend(time: number, first: boolean) {
      if (!count) hire()
      const { root, state } = count!
      root.position.set(1.32, 0, 10)
      root.rotation.set(0, -Math.PI / 2, 0)
      if (first) count!.settle()
      Object.assign(state, {
        speed: 0,
        hungry: false,
        chasing: false,
        bow: 0,
        shield: 0,
        scatter: 0,
        bare: -1,
        writing: (time * 0.09) % 1 < 0.62,
        recoil: false,
        lunge: 0,
      })
      count!.animate(time)
      bats!.mesh.visible = false
    },
    hide() {
      if (count) count.root.visible = false
      if (bats) bats.mesh.visible = false
    },
  }
}
