import * as T from 'three'
import { makePerson } from '../models.ts'
import { vehicleFor } from '../fleet.ts'
import { distance, local } from '../world.ts'
import type { Simulation } from '../simulation.ts'

export function passengers(scene: T.Scene) {
  const models: ReturnType<typeof makePerson>[] = []
  return (g: Simulation) => {
    const cab = g.plan.cab
    models.forEach((m) => {
      m.root.visible = false
    })
    if (g.state.upstairs) return
    cab.fares.forEach((a, i) => {
      const transfer = cab.current === i ? cab.transfer : null
      const boarding = transfer && !transfer.approaching ? transfer : null
      const seated = i === cab.seated
      if (!boarding && !seated && (!a.active || distance(g.player, a) > 79)) return
      if (!models[i]) {
        const person = makePerson('citizen', [5, 13, 22][i])
        models[i] = person
        scene.add(person.root)
      }
      const person = models[i],
        v = vehicleFor(g.car)
      const p = boarding
        ? boarding.pose(g.car, true)
        : seated
          ? { ...local(g.car, v.seatX, v.seatZ), yaw: g.car.yaw, y: v.seatY }
          : { x: a.x, z: a.z, yaw: a.yaw, y: a.lift + 0.009 }
      const seat = boarding?.seat ?? (seated ? 1 : 0)
      person.root.visible = true
      person.root.position.set(p.x, p.y - seat * g.car.sink - (1 - seat) * a.sink, p.z)
      person.root.rotation.set(0, p.yaw, a.fall?.roll ?? 0, 'YXZ')
      person.animate(g.time, a.active ? a.speed : 0, false, false, a.reaction, {
        seat,
        immersion: (1 - seat) * a.immersion,
        down: a.down,
        passenger: true,
        side: 1,
        vehicle: g.state.style,
        doorPhase: boarding?.t,
        doorAngle: boarding ? boarding.opening * 1.152 : 0,
      })
    })
  }
}
