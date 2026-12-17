import * as T from 'three'
import type { makePerson, Outfit, Wardrobe } from '../../../models/people.ts'

interface Boarding {
  car: T.Group
  other: T.Group
  ascending: boolean
  external: boolean
  time: number
}

export function riders(create?: typeof makePerson) {
  const grip = { x: 0.312, y: 1.291, z: -0.195 }
  const companion = new T.Vector3()
  const actors: ReturnType<typeof makePerson>[] = []
  const outfits: Outfit[] = ['neighbour', 'office', 'factory', 'neighbour']
  let posed = -1
  let outfit: Wardrobe | undefined
  function enter(i: number) {
    const actor = i === 0 ? create!('ilie') : create!('citizen', [0, 12, 17, 14][i], outfits[i])
    actor.root.name = i === 0 ? 'Ilie / telecabină' : 'Călător / ' + i
    if (i > 0)
      actor.root.traverse((o) => {
        if (o instanceof T.LOD && o.levels.length === 2) o.levels[1].distance = 6
      })
    actors[i] = actor
    return actor
  }
  return (trip: Boarding | undefined, eye: T.Vector3, wardrobe: Wardrobe) => {
    if (!create) return
    if (!trip) {
      for (const actor of actors) if (actor) actor.root.visible = false
      return
    }
    const { time, external, ascending, car, other } = trip
    const pose = Math.abs(time - posed) >= 1 / 30 || wardrobe !== outfit
    if (pose) {
      posed = time
      outfit = wardrobe
    }
    function stage(
      i: number,
      body: T.Group,
      visible: boolean,
      x: number,
      z: number,
      yaw: number,
      standing = false
    ) {
      if (!visible) {
        if (actors[i]) actors[i].root.visible = false
        return
      }
      const actor = actors[i] ?? enter(i)
      const root = actor.root,
        animate = pose || !root.visible || root.parent !== body
      if (root.parent !== body) body.add(root)
      root.visible = true
      root.position.set(x, 0.043, z)
      root.rotation.y = yaw
      if (animate)
        actor.animate(
          time + i * 0.741,
          0,
          false,
          false,
          0,
          standing ? { rail: grip, wardrobe: i === 0 ? wardrobe : undefined } : { audience: true }
        )
    }
    const d = ascending ? 1 : -1
    stage(0, car, external, 0.4 * d, -0.462 * d, ascending ? 0 : Math.PI, true)
    // Keep a seat behind the first-person eye occupied when looking back.
    stage(1, car, true, -1.092 * d, 1.235 * d, -d * Math.PI * 0.5)
    const close = other.getWorldPosition(companion).distanceToSquared(eye) < 85 ** 2
    stage(2, other, close, -0.4 * d, 0.462 * d, ascending ? Math.PI : 0, true)
    stage(3, other, close, 1.092 * d, -1.235 * d, d * Math.PI * 0.5)
  }
}
