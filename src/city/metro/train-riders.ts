import * as T from 'three'
import { Coach } from '../../models/vehicles/fabrication.ts'
import { resident, type Outfit } from '../../models/residents.ts'
import type { makePerson, PersonAction } from '../../models/people.ts'
import { trainCars, type TrainRider, type TrainCar } from './train-layout.ts'

type Place = TrainRider & { seated: boolean; driver?: boolean; outfit: Outfit; yaw: number }
type Actor = ReturnType<typeof makePerson>

function clothing(seed: number): Outfit {
  if ([14, 18, 48, 53, 80, 98, 102, 110, 119, 155, 213].includes(seed)) return 'factory'
  if ([17, 62, 120, 150, 214].includes(seed)) return 'postman'
  if ([67, 115, 211].includes(seed)) return 'farmer'
  if ([58, 66, 124, 158].includes(seed)) return 'shopper'
  if ([70, 107, 163, 201, 203].includes(seed)) return 'office'
  return 'neighbour'
}

function places(car: TrainCar, index: number) {
  const list: Place[] = []
  for (const seat of car.seats)
    if (seat.occupied)
      list.push({
        x: seat.x,
        z: seat.z - car.z,
        seed: seat.seed,
        seated: true,
        outfit: clothing(seat.seed),
        yaw: seat.side * Math.PI * 0.5,
      })
  for (const [j, p] of car.standing.entries())
    list.push({
      x: p.x,
      z: p.z - car.z,
      seed: p.seed,
      seated: false,
      outfit: clothing(p.seed),
      yaw: j === 0 ? Math.PI * 0.5 + 0.32 * car.facing : 0.25 + (car.facing === 1 ? 0 : Math.PI),
    })
  if (index === 0)
    list.push({ x: 0.592, z: -8.002, seed: 120, seated: true, driver: true, outfit: 'postman', yaw: 0 })
  return list
}

/** Low-detail silhouettes retain the same coat, seat, stance and direction
 * as the live cast. One indexed batch per carriage remains from far away. */
function distant(place: Place) {
  const f = new Coach(false)
  const { seed, seated, outfit } = place
  const { coat, accent, key, elder } = resident(outfit, seed)
  const hair = elder ? 0x968473 : key === 'ema' ? 0x755543 : key === 'vera' ? 0x673d2a : 0x362a23
  const skin = seed % 2 ? 0xc68a61 : 0xd9a17c
  const pants = 0x323640
  const hip = seated ? 0.524 : 0.882
  const neck = hip + 0.592 + 0.01 * (seed % 4)
  f.loft(
    coat,
    0,
    [
      [hip - 0.079, 0.163, 0.131, 0.006, 0.56],
      [hip + 0.236, 0.158, 0.131, 0, 0.86],
      [neck - 0.077, 0.211, 0.117, -0.038],
      [neck, 0.102, 0.099, -0.044, 0.89],
    ],
    8
  )
  f.loft(
    accent,
    0,
    [
      [neck - 0.044, 0.127, 0.112, -0.043, 0.8],
      [neck + 0.022, 0.095, 0.089, -0.046],
    ],
    8
  )
  f.ball(skin, 0, neck + 0.126, -0.08, 0.104, 0.147, 0.117, 8)
  f.ball(hair, 0, neck + 0.189, -0.062, 0.113, 0.108, 0.122, 8)
  if (key === 'ana' || key === 'ema' || key === 'vera')
    f.ball(hair, 0, neck + 0.087, 0.006, 0.116, 0.173, 0.077, 7)
  if (outfit === 'postman' || outfit === 'farmer' || key === 'worker') {
    f.ball(coat, 0, neck + 0.25, -0.062, 0.129, 0.054, 0.145, 8)
    f.box(coat, 0, neck + 0.232, -0.159, 0.163, 0.018, 0.167)
  }
  for (const a of [-1, 1]) {
    const x = a * 0.111
    const front = seated ? -0.394 : -0.04
    if (seated) f.rod(pants, [x, hip, 0.033], [x, 0.466, front], 0.096, 7, 0.1, 0.082)
    f.rod(pants, [x, seated ? 0.474 : hip, front], [x, 0.093, front], 0.086, 7, 0.1, 0.059)
    f.ball(0x272324, x, 0.064, front - 0.071, 0.079, 0.062, 0.141, 7)
    f.rod(coat, [a * 0.173, neck - 0.101, -0.032], [a * 0.178, hip + 0.206, -0.071], 0.079, 7, 0.1, 0.068)
    f.rod(
      coat,
      [a * 0.178, hip + 0.21, -0.073],
      [a * 0.122, hip + (seated ? 0.119 : -0.041), seated ? -0.294 : -0.112],
      0.064,
      7,
      0.1,
      0.048
    )
    f.ball(skin, a * 0.123, hip + (seated ? 0.091 : -0.076), seated ? -0.312 : -0.112, 0.049, 0.044, 0.067, 6)
    f.ball(0x493531, a * 0.044, neck + 0.141, -0.184, 0.015, 0.008, 0.006, 5)
  }
  return f.finalize()
}

function silhouettes(car: TrainCar, index: number) {
  const members = places(car, index)
  const group = new Coach(false)
  const starts = [0]
  for (const p of members) {
    const rider = distant(p)
    const a = Math.cos(p.yaw),
      b = Math.sin(p.yaw)
    group.include(rider, (x, y, z) => [p.x + x * a + z * b, y, p.z + z * a - x * b])
    starts.push(starts[starts.length - 1] + rider.index!.count)
  }
  return { members, starts, all: group.finalize() }
}

export function crowdModels() {
  const cars = trainCars.map(silhouettes)
  return {
    cars,
    dispose() {
      for (const car of cars) car.all.dispose()
    },
  }
}

const seated: PersonAction = { audience: true },
  waiting: PersonAction = { task: 'queue' },
  operating: PersonAction = { audience: true, operator: true }
const holding: PersonAction = { rail: { x: 0.312, y: 1.26, z: -0.195 } }

/** The station moves past both trains. The world eye is converted once by
 * the caller, so the two platforms and arrivals use exactly the same LOD. */
export function cast(
  root: T.Group,
  stock: ReturnType<typeof crowdModels>,
  material: T.Material,
  create?: typeof makePerson
) {
  const rows = stock.cars.map(({ members, starts, all }, i) => {
    const seats = new T.Group()
    seats.name = 'Călători · ' + (i + 1)
    seats.position.z = trainCars[i].z
    root.add(seats)
    const geometry = all.clone()
    const index = geometry.index!
    index.setUsage(T.DynamicDrawUsage)
    const figures = new T.Mesh(geometry, material)
    figures.name = 'Călători în depărtare'
    seats.add(figures)
    const actors: (Actor | undefined)[] = []
    let selected = 0
    function activate(n: number) {
      const p = members[n]
      const actor = (actors[n] ??= create!('citizen', p.seed, p.outfit))
      actor.root.name = p.driver ? 'Mecanic' : (p.seated ? 'Pasager' : 'Călător') + ' · ' + p.seed
      actor.root.position.set(p.x, 0, p.z)
      actor.root.rotation.y = p.yaw
      // Use the existing second mesh earlier in this crowded space.
      actor.root.traverse((obj) => {
        if (obj instanceof T.LOD && obj.levels.length === 2) obj.levels[1].distance = 4.8
      })
      seats.add(actor.root)
      return actor
    }
    function live(mask: number) {
      if (mask === selected) return
      let length = 0
      for (let j = 0; j < members.length; j++) {
        if ((mask & (1 << j)) !== 0) continue
        const part = all.index!.array.subarray(starts[j], starts[j + 1])
        index.array.set(part, length)
        length += part.length
        actors[j]?.root.removeFromParent()
      }
      figures.visible = length > 0
      geometry.setDrawRange(0, length)
      index.needsUpdate = true
      selected = mask
    }
    let previous = -Infinity
    function update(t: number, eye: T.Vector3) {
      const dz = eye.z - seats.position.z
      seats.visible = Math.abs(dz) < 85
      if (!create || Math.abs(dz) > 20 || Math.abs(eye.x) > 8) {
        live(0)
        return
      }
      const aboard = Math.abs(eye.x) < 1.86 && Math.abs(dz) < 9.41
      let next = 0
      const pose = Math.abs(t - previous) >= 1 / 26
      if (pose) previous = t
      for (let j = 0; j < members.length; j++) {
        const p = members[j],
          distance = (p.x - eye.x) ** 2 + (p.z - dz) ** 2
        const on = !!(selected & (1 << j))
        const range = (aboard ? 18.7 : p.driver ? 14 : 8.4) + (on ? 0.65 : 0)
        if (distance > range * range) continue
        next |= 1 << j
        if (!on || pose) {
          const actor = on ? actors[j]! : activate(j)
          if (!p.seated && p.seed < 211) actor.root.rotation.z = Math.sin(t * 2.7 + 0.51 * p.seed) * 0.008
          actor.animate(
            t + 0.17 * p.seed,
            0,
            false,
            false,
            0,
            p.driver ? operating : p.seated ? seated : p.seed >= 211 ? holding : waiting
          )
        }
      }
      live(next)
    }
    function dispose() {
      geometry.dispose()
      // The citizen library owns its shared meshes, textures and wardrobes.
      // Only cloned skeletons and this carriage's index buffer are local.
      const bones = new Set<T.Skeleton>()
      for (const actor of actors)
        actor?.root.traverse((o) => {
          if (o instanceof T.SkinnedMesh) bones.add(o.skeleton)
        })
      for (const skeleton of bones) skeleton.dispose()
    }
    return { update, dispose }
  })
  return {
    update(t: number, eye: T.Vector3) {
      for (const row of rows) row.update(t, eye)
    },
    dispose() {
      for (const row of rows) row.dispose()
    },
  }
}
