import { vehicles } from '../fleet.ts'
import { profile } from '../models/vehicles/profiles.ts'
import { layout } from '../models/vehicles/truck-frame.ts'

// Use the very same hard points as the rendered wheels and lamps to keep spray,
// skid marks and reflections under the right body, even on the tandem axle.
export const fitment = vehicles.map((model, id) => {
  if (id === 15) return { tread: 0.746, front: -1.279, rear: 1.071, bulb: 0.634, nose: 2.045 }
  if (id === 9 || id === 10) {
    const { hub, lampX, axles } = layout(id)
    return { tread: hub.x, front: hub.front, rear: axles.at(-1)!, bulb: lampX, nose: model.d * 0.5 }
  }
  const { hub, lamp } = profile(id)
  const [x, , z] = lamp(1, false)
  return { tread: hub.x, front: hub.front, rear: hub.rear, bulb: x, nose: -z }
})
