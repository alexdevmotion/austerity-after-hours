import type * as T from 'three'
import { ewes, kennel, sheepfold } from '../../borgo/sites.ts'
import { borgoElevation } from '../../borgo/terrain.ts'
import { sheepdog } from '../../models/farm/dog.ts'
import { animal } from '../carpati/cabins/flock.ts'

/** Metres right of the fold's centre and towards its gate, heading, size. */
const places = [
  [-5.6, -3.1, 0.7, 1.03],
  [-3.9, -4.4, 2.3, 0.92],
  [-2.2, 1.9, -1.1, 0.97],
  [1.4, -2.6, 3.4, 1.06],
  [3.1, 0.4, 1.9, 0.9],
  [-6.4, 2.6, -2.2, 0.95],
  [5.9, -4.6, 0.2, 0.99],
] as const

/** Seven sheep and the dog that counts them. One animal is made per frame,
 * the first time each level of detail is needed. */
export function flock(root: T.Group) {
  const levels: ReturnType<typeof animal>[][] = [[], []]
  let dog: ReturnType<typeof sheepdog> | undefined
  const c = Math.cos(sheepfold.yaw),
    s = Math.sin(sheepfold.yaw)
  function seat(o: T.Object3D, x: number, z: number, yaw: number) {
    o.position.set(x, borgoElevation(x, z) + 0.01, z)
    o.rotation.y = yaw
    root.add(o)
  }
  return (time: number, eye: T.Vector3) => {
    const range = Math.hypot(eye.x - ewes.x, eye.z - ewes.z)
    const active = range < 27 ? 0 : range < 125 ? 1 : -1
    const herd = levels[active]
    if (herd && herd.length < places.length) {
      const i = herd.length
      const [u, v, yaw, size] = places[i]
      const a = animal(i + 11, i % 3 === 1, i === 0, active === 0)
      seat(a.root, sheepfold.x + c * u + s * v, sheepfold.z - s * u + c * v, yaw + sheepfold.yaw)
      a.root.scale.setScalar(size)
      herd.push(a)
    }
    // The coarser flock stands in until the finer one is complete.
    const shown = active === 0 && levels[0].length < places.length && levels[1].length ? 1 : active
    levels.forEach((level, i) => {
      for (const a of level) {
        a.root.visible = i === shown
        if (a.root.visible) a.move(time, eye)
      }
    })
    if (!dog && range < 70) {
      dog = sheepdog()
      seat(dog.root, kennel.x, kennel.z, kennel.yaw)
    }
    if (!dog) return
    dog.root.visible = range < 80
    if (dog.root.visible) dog.animate(time, 0)
  }
}
