import * as T from 'three'
import { Aro10, Tourist, vehicles } from '../../fleet.ts'
import type { makePerson } from '../../models/people.ts'
import { makeQueueCar } from '../../models/vehicles.ts'
import { makeEnamel } from '../../models/vehicles/enamel.ts'
import { changePlate } from '../../models/vehicles/markings.ts'
import { profile } from '../../models/vehicles/profiles.ts'
import { registration, waitingPlates } from '../../plates.ts'
import { pecoLane, pecoStyles } from '../../peco-site.ts'
import { vapour } from './vapour.ts'

// Anton, Ema and Doru use their original cast meshes. Street workwear would
// need a separate tailored coat and accessory pass behind each windscreen.
const seeds = [81, 80, 69]
const line = pecoStyles.map((style, i) => ({ style, seed: seeds[i], plate: waitingPlates[i] }))
type Customer = (typeof line)[number]
type Car = ReturnType<typeof makeQueueCar>
type Detail = ReturnType<typeof cabin>
type Entry = Customer & {
  compact?: Car
  detail?: Detail
  active?: Car
  markings?: T.BufferGeometry
  last: number
  time: number
  speed: number
  brakeUntil: number
}

function cabin({ style, seed }: Customer, cast: typeof makePerson) {
  const car = makeQueueCar(style)
  const seat = vehicles[style]
  const driver = cast('citizen', seed)
  driver.root.name = 'Șofer'
  driver.root.position.set(-seat.seatX, seat.seatY, seat.seatZ)
  car.body.add(driver.root)
  const head = driver.root.getObjectByName('Head')
  const base = head?.quaternion.clone()
  const steam = vapour(car.root, [
    {
      source: [style === Aro10 ? 0.369 : -0.374, 0.195, profile(style).end + 0.097],
      wind: [0.105, 0.31, 0.66],
      colour: style === Tourist ? 0xb5c4d1 : 0xe7dcca,
      alpha: style === Tourist ? 0.152 : 0.095,
      seconds: 1.08,
      size: 0.268,
      count: 7,
    },
  ])
  const action = { seat: 1, vehicle: style }
  function update(time: number, at: number, steer: number, speed: number, running: boolean) {
    // Restore the clip before applying this frame's glance at the attendant.
    if (head && base) head.quaternion.copy(base)
    driver.animate(time, 0, false, false, 0, action)
    if (head && base) {
      base.copy(head.quaternion)
      const glance = T.MathUtils.smoothstep(Math.sin(time * 1.41), -0.45, 0.84)
      const pump = 1 - T.MathUtils.smoothstep(Math.abs(at), 0.26, 2.2)
      head.rotateY(-0.49 * pump * glance - 0.24 * steer)
    }
    steam(time, running && speed < 4)
  }
  return { car, update }
}

/** Slot order is stable as the queue advances. A non-finite reading retires
 * that customer, so the two behind never swap cars, drivers or wheel phase. */
export function pecoCars(scene: T.Scene, cast?: typeof makePerson) {
  const slots: Entry[] = line.map((customer) => ({
    ...customer,
    last: Infinity,
    time: -Infinity,
    speed: 0,
    brakeUntil: -Infinity,
  }))
  let glass: T.Material | undefined
  function mount(slot: Entry, car?: Car) {
    if (car === slot.active) return
    slot.active?.root.removeFromParent()
    slot.active = car
    if (!car) return
    car.root.name = 'PECO / ' + vehicles[slot.style].name
    // Keep the drivers visible under the canopy without altering street glass.
    const panes = car.body.getObjectByName('traffic / glazing') as T.Mesh
    panes.material = glass ??= makeEnamel(0.39).mat
    const labels = car.body.getObjectByName('traffic / transfers') as T.Mesh
    labels.geometry = slot.markings ??= changePlate(labels.geometry, registration(slot.style), slot.plate)
    scene.add(car.root)
  }

  return function update(time: number, camera: T.PerspectiveCamera, metres: readonly number[]) {
    // Load one cabin per frame, starting with the car directly in front of
    // Ilie if he arrives by the cashier's car call.
    if (cast) {
      let first: Entry | undefined
      let nearest = 32 ** 2
      for (let i = 0; i < slots.length; i++) {
        if (slots[i].detail || !Number.isFinite(metres[i])) continue
        const pose = pecoLane(metres[i])
        const d = (pose.x - camera.position.x) ** 2 + (pose.z - camera.position.z) ** 2
        if (d < nearest) {
          first = slots[i]
          nearest = d
        }
      }
      if (first) first.detail = cabin(first, cast)
    }
    for (let i = 0; i < slots.length; i++) {
      const slot = slots[i],
        m = metres[i]
      const pose = Number.isFinite(m) ? pecoLane(m) : undefined
      const distance2 = pose ? (pose.x - camera.position.x) ** 2 + (pose.z - camera.position.z) ** 2 : Infinity
      if (!pose || distance2 > 154 ** 2) {
        mount(slot)
        slot.time = -Infinity
        continue
      }
      const { style } = slot
      // Keep all three drivers in view along the full 18 m line. From the
      // road use the same four draws and seated silhouette as city traffic.
      const close = distance2 < (slot.detail && slot.active === slot.detail.car ? 26 : 22) ** 2
      const detail = close ? slot.detail : undefined
      const car = detail?.car ?? (slot.compact ??= makeQueueCar(style, false))
      mount(slot, car)
      car.root.position.set(pose.x, 0, pose.z)
      car.root.rotation.y = pose.yaw
      const dt = time - slot.time,
        moved = m - slot.last
      // The Sunday skip jumps straight to a bay. Past the pump only, recover
      // the departure speed from the same 4 m/s² launch and 8 m/s cruise.
      const skipped = dt < 0 || dt > 0.25 || moved < 0 || moved > dt * 12
      const speed = skipped ? Math.min(8, Math.sqrt(8 * Math.max(0, m))) : dt ? moved / dt : slot.speed
      if (skipped) slot.brakeUntil = -Infinity
      else if (speed < slot.speed - dt * 0.42) slot.brakeUntil = time + 0.32
      const still = speed < 0.02
      const pumping = still && Math.abs(m) < 0.02
      const braking = time < slot.brakeUntil || (still && !pumping)
      // The change in tangent across one wheelbase gives the steering angle
      // on the arc into the northbound lane. Straight bays stay at zero lock.
      const half = vehicles[style].wheelbase * 0.5
      const steer = Math.atan(pecoLane(m - half).yaw - pecoLane(m + half).yaw) / 0.51
      const clock = time + i * 0.739
      car.move(clock, speed, steer, braking, !pumping, m + 6 * i)
      detail?.update(clock, m, steer, speed, !pumping)
      slot.time = time
      slot.last = m
      slot.speed = speed
    }
  }
}
