import { bodyFit, bodyOf, vanStyle, vehicles } from '../fleet.ts'
import { profile } from '../models/vehicles/profiles.ts'
import { layout } from '../models/vehicles/truck-frame.ts'

// Use the very same hard points as the rendered wheels and lamps to keep spray,
// skid marks and reflections under the right body, even on the tandem axle.
export const fitment = vehicles.map((_, style) => {
  if (style === vanStyle)
    return { tread: 0.982, front: -1.593, rear: 1.591, bulb: 0.627, lampY: 0.72, nose: 2.465 }
  const { x, z } = bodyFit(style)
  const own = points(bodyOf(style))
  return {
    tread: own.tread * x,
    front: own.front * z,
    rear: own.rear * z,
    bulb: own.bulb * x,
    lampY: own.lampY,
    nose: own.nose * z,
  }
})

function points(id: number) {
  if (id === 15) return { tread: 0.746, front: -1.279, rear: 1.071, bulb: 0.634, lampY: 0.818, nose: 2.045 }
  if (id === 9 || id === 10) {
    const { hub, lampX, lampY, axles } = layout(id)
    return { tread: hub.x, front: hub.front, rear: axles.at(-1)!, bulb: lampX, lampY, nose: vehicles[id].d * 0.5 }
  }
  const { hub, lamp } = profile(id)
  const [x, lampY, z] = lamp(1, false)
  return { tread: hub.x, front: hub.front, rear: hub.rear, bulb: x, lampY, nose: -z }
}
