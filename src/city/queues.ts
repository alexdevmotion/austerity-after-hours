import * as T from 'three'
import { makePerson } from '../models/people.ts'
import type { Simulation } from '../simulation.ts'
import type { Actor } from '../physics.ts'
import { angle, clamp, distance } from '../world.ts'
import { Batch } from './batch.ts'
import { penumbra } from './atlas.ts'
import { makeWeatheredMaterial } from './surfaces.ts'
import { printQueueSheet } from './queue-paper.ts'
import { buildCounter, luggage } from './queue-building.ts'
import { counters, queueSolids, ramp, standpipe, type Counter } from './queue-life.ts'

function customer(scene: T.Scene, stall: Counter, index: number, material: T.Material) {
  const mark = stall.line[index]
  const person = makePerson('citizen', mark.seed)
  const { root } = person
  scene.add(root)
  root.name = (stall.office === undefined ? 'Vecin ' : stall.office ? 'Solicitant ' : 'Cumpărător ') + (index + 1)
  const neck = root.getObjectByName('Head')!
  const torso = root.getObjectByName('Spine2')!
  const arm = root.getObjectByName('RightArm')!
  const hand = root.getObjectByName('RightHand')!
  const saved = [neck, torso, arm].map((joint) => ({ joint, rotation: joint.quaternion.clone() }))
  const held = index % 2 === 0 ? luggage(root, material, stall.office, index) : undefined
  let last = -Infinity
  function pose(a: Actor, g: Simulation, t: number, close: boolean) {
    root.position.set(a.x, a.lift, a.z)
    root.rotation.set(0, a.yaw, a.fall?.roll ?? 0, 'YXZ')
    if (g.time >= last && g.time - last < (close ? 0.001 : 0.12)) return
    last = g.time
    // Restore the mixer's pose before layering on a glance and a lean.
    for (const { joint, rotation } of saved) joint.quaternion.copy(rotation)
    const time = g.time + index * 1.73
    person.animate(time, a.speed, false, false, a.reaction, { down: a.down })
    for (const { joint, rotation } of saved) rotation.copy(joint.quaternion)
    const idle = (1 - a.down) * (1 - a.reaction) * (1 - ramp(a.speed, 0.18, 1.1))
    const turn = ramp(t, 1.28, 1.8) - ramp(t, 3.2, 4.7)
    const towards = angle(Math.atan2(a.x - g.player.x, a.z - g.player.z) - a.yaw)
    const look = distance(a, g.player) < 3.2 ? clamp(towards, -0.83, 0.83) : turn * (index % 2 ? -0.75 : 0.45)
    neck.rotateY(idle * (look + 0.12 * Math.sin(time * 1.45)))
    neck.rotateX(idle * (turn * 0.12 * Math.sin(t * 9) - 0.07))
    torso.rotateX(idle * (0.13 * (ramp(t, 0.05, 0.62) - ramp(t, 0.95, 1.33)) + 0.03 * Math.sin(time)))
    if (held) {
      arm.rotateZ(-0.085 * idle)
      held.visible = a.down < 0.3
      hand.localToWorld(held.position.set(0, 0.08, 0))
      root.worldToLocal(held.position)
      held.rotation.set(0.06 * Math.sin(time * 2.8), stall.office ? 1.21 : 0, 0.06 * Math.sin(time * 1.83))
    }
  }
  return { root, pose }
}

/** The city shares these fixed bodies with every new world. The people and
 * the state of each shutter belong to the simulation that approached it. */
export function createQueues(scene: T.Scene) {
  const material = makeWeatheredMaterial(printQueueSheet())
  const shadows = new T.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    map: penumbra(),
    depthWrite: false,
  })
  const updates = counters.map((stall, index) => {
    const group = new T.Group()
    group.name = ['AFI • Ghișeul Unic', 'Piața Victoriei • APROZAR', 'Piața Victoriei • Cișmea'][index]
    group.position.set(stall.x, 0, stall.z)
    group.rotation.y = stall.yaw
    scene.add(group)
    const contacts = new Batch()
    const draw = buildCounter(group, new Batch(contacts), material, stall.office)
    // Weathering projects along the normal in the shared city batch. Bake
    // this quarter turn into the vertices so the grain matches world axes.
    for (const mesh of group.children) {
      if (!(mesh instanceof T.Mesh)) continue
      mesh.geometry.rotateY(stall.yaw)
      mesh.rotation.y = -stall.yaw
    }
    contacts.emit(group, shadows, 'Umbre')
    const people: ReturnType<typeof customer>[] = []
    return (g: Simulation) => {
      const { visitors, t, closed, free, range } = g.queues[index].view
      group.visible = range < (stall.office === undefined ? 90 : 169)
      if (group.visible) draw(t, closed, free, range)
      for (let i = 0; i < stall.line.length; i++) {
        const a = visitors[i]
        if (!a?.active || range > 76) {
          if (people[i]) people[i].root.visible = false
          continue
        }
        const model = (people[i] ??= customer(scene, stall, i, material))
        model.root.visible = true
        model.pose(a, g, t - i * 0.22, range < 27)
      }
    }
  })
  return {
    solids: [...queueSolids, standpipe],
    update(g: Simulation) {
      for (const update of updates) update(g)
    },
  }
}
