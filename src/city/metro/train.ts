import * as T from 'three'
import { glow } from '../../models/forms.ts'
import type { makePerson } from '../../models/people.ts'
import { trainCars, trainDoorWidth, trainPitch } from './train-layout.ts'
import { grainTile, trainLight } from './train-brush.ts'
import { gear, shell, slidingDoors } from './train-shell.ts'
import { distantFittings, fittings } from './train-cabin.ts'
import { printWorks } from './train-print.ts'
import { cast, crowdModels } from './train-riders.ts'

function build() {
  const cabin = fittings(),
    gears = gear()
  const parts = [...Object.values(gears), ...Object.values(cabin)]
  function bodies(detailed: boolean) {
    const hull = shell(detailed)
    const leaves = [slidingDoors(-1, detailed), slidingDoors(1, detailed)]
    const room = detailed ? cabin.body : distantFittings()
    parts.push(...Object.values(hull), ...leaves.flatMap((l) => Object.values(l)))
    if (!detailed) parts.push(room)
    return { hull, leaves, room }
  }
  const near = bodies(true),
    far = bodies(false)
  const decals = printWorks(),
    people = crowdModels(),
    grain = grainTile()
  return {
    gears,
    cabin,
    near,
    far,
    decals,
    people,
    grain,
    dispose() {
      grain.dispose()
      people.dispose()
      decals.dispose()
      for (const geometry of parts) geometry.dispose()
    },
  }
}

let assets: ReturnType<typeof build> | undefined
let users = 0

/** Local −Z is the direction of travel. Place and rotate root at the rails.
 * All car apertures and passenger anchors use the matching train-layout data.
 * The first descent builds the meshes, the return service shares that stock. */
export function makeMetroTrain(direction: 1 | -1 = 1, createPerson?: typeof makePerson) {
  const stock = (assets ??= build())
  users++
  const root = new T.Group()
  root.name = direction > 0 ? 'IVA · Pipera' : 'IVA · Depoul I.M.G.B.'
  const materials = trainLight(stock.grain, direction)
  const passengers = cast(root, stock.people, materials.body, createPerson)
  const localEye = new T.Vector3()
  const lamps: T.Sprite[] = []
  const coaches = trainCars.map((car, i) => {
    const coach = new T.Group()
    coach.name = 'IVA / vagon ' + (i + 1)
    coach.position.z = car.z
    coach.scale.z = car.facing
    root.add(coach)
    const tiers: { mesh: T.Mesh; full: T.BufferGeometry; low: T.BufferGeometry }[] = []
    function add(
      name: string,
      full: T.BufferGeometry,
      material: T.Material,
      low?: T.BufferGeometry,
      parent = coach
    ) {
      const mesh = new T.Mesh(full, material)
      mesh.name = name
      parent.add(mesh)
      if (low) tiers.push({ mesh, full, low })
      return mesh
    }
    const { near, far, cabin, gears, decals } = stock
    const paint = i === 0 ? materials.nose : i === 3 ? materials.rear : materials.body
    add('Cutie', near.hull.wall, paint, far.hull.wall)
    add('Parbriz și geamuri', near.hull.glass, materials.glass, far.hull.glass)
    const trucks = add('Boghiuri', gears.bogies, materials.body)
    if (i % 2 === 0) add('Pantograf', gears.collector, materials.body)
    add('Salon', near.room, materials.body, far.room)
    const screens = add('Paravane', cabin.glass, materials.glass)
    add('Inscripții', decals.coach(direction, i), decals.material)
    for (const s of [-1, 1]) {
      if (i === 0) lamps.push(glow(coach, 0xffd69a, 1.062 * s, 0.166, -9.388, 0.753, 0.548, 0.224))
      if (i === 3) lamps.push(glow(coach, 0xf32215, 1.299 * s, 0.166, -9.303, 0.512, 0.41, 0.38))
    }
    const panels = near.leaves.map((leaf, j) => {
      const object = new T.Group()
      const sign = j * 2 - 1
      object.name = sign < 0 ? 'Uși stânga' : 'Uși dreapta'
      coach.add(object)
      add('Foaie culisantă', leaf.wall, materials.body, far.leaves[j].wall, object)
      add('Geam mobil', leaf.glass, materials.glass, far.leaves[j].glass, object)
      return { object, sign }
    })
    let detailed = true
    return (gap: number, aboard: number, eye?: T.Vector3) => {
      const along = eye ? Math.abs(eye.z - car.z) : 0
      const range = eye ? Math.hypot(eye.x, Math.max(0, along - trainPitch * 0.5)) : 0
      coach.visible = range < 76
      const close = aboard >= 0 ? aboard === i : range < (detailed ? 9.2 : 8.6)
      if (detailed !== close) {
        for (const { mesh, full, low } of tiers) mesh.geometry = close ? full : low
        detailed = close
        screens.visible = close
      }
      trucks.visible = !eye || (aboard < 0 && range < 17 && (eye.y < 0 || along > 9.32))
      for (const { object, sign } of panels) object.position.z = sign * (trainDoorWidth * 0.5 + 0.016) * gap
    }
  })
  let disposed = false
  function update(
    time: number,
    opening: number,
    speed: number,
    tunnel = 0,
    eye?: T.Vector3,
    stationTravel?: number
  ) {
    const gap = T.MathUtils.clamp(opening, 0, 1)
    materials.update(time, gap, direction * speed, tunnel, stationTravel)
    if (eye) root.worldToLocal(localEye.copy(eye))
    passengers.update(time, localEye)
    const aboard =
      eye && Math.abs(localEye.x) < 1.5 && localEye.y > 0.18
        ? trainCars.findIndex((c) => localEye.z >= c.minZ && localEye.z <= c.maxZ)
        : -1
    for (const updateCoach of coaches) updateCoach(gap, aboard, eye ? localEye : undefined)
  }
  function dispose() {
    if (disposed) return
    disposed = true
    root.removeFromParent()
    root.clear()
    passengers.dispose()
    for (const lamp of lamps) lamp.material.dispose()
    materials.dispose()
    if (--users === 0) {
      stock.dispose()
      assets = undefined
    }
  }
  return { root, update, dispose }
}
