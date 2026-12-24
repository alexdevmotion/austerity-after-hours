import { groundY, sitOnRoad, followRoad } from './render/carpati/grade.ts'
import { atSea } from './litoral.ts'
import * as T from 'three'
import { makeCar, makePerson } from './models.ts'
import type { Outfit } from './models/people.ts'
import { Aro10, Estafette } from './fleet.ts'
import { behindWheel } from './motor.ts'
import { makeCruiser, makeStreetCars } from './models/vehicles.ts'
import { cargo as cargoSpecs, type Actor, type Cargo } from './physics.ts'
import { OFFICERS, VANS, CRUISERS, WALKERS, type Traffic } from './streets/traffic.ts'
import { BERTHS } from './streets/roster.ts'
import { distance, type Point } from './world.ts'
import { Batch, surface, type Vec } from './city/batch.ts'
import { makeWeatheredMaterial } from './city/surfaces.ts'
import { dutyPose } from './models/militia/sidearm.ts'

function cargoMesh(kind: Cargo, scene: T.Group) {
  const g = new Batch()
  const b = g.box.bind(g)
  const steel = 0x5d5a50
  function lathe(profile: number[][], steps = 24, x = 0, z = 0) {
    for (let i = 0; i < steps; i++) {
      const point = (k: number, j: number): Vec => [
        x + Math.sin((k * 2 * Math.PI) / steps) * profile[j][1],
        profile[j][0],
        z + Math.cos((k * 2 * Math.PI) / steps) * profile[j][1],
      ]
      for (let j = 1; j < profile.length; j++) {
        g.quad(point(i, j - 1), point(i + 1, j - 1), point(i + 1, j), point(i, j), profile[j][2])
      }
    }
  }
  if (kind === 'cone') {
    const orange = 0xf15f1b,
      tape = 0xf3edda,
      rubber = 0x211e21
    b(0, 0.026, 0, 0.39, 0.052, 0.39, rubber, true)
    lathe(
      [
        [0.046, 0.18],
        [0.068, 0.17, 0x423e38],
        [0.08, 0.154, orange],
        [0.26, 0.121, orange],
        [0.351, 0.104, tape],
        [0.461, 0.084, orange],
        [0.535, 0.07, tape],
        [0.686, 0.042, orange],
        [0.701, 0.041, orange],
        [0.712, 0.035, 0xfb7021],
        [0.712, 0.024, 0xef851d],
        [0.59, 0.023, 0x583117],
        [0.58, 0, rubber],
      ],
      20
    )
  } else if (kind === 'drum') {
    g.surface = surface.metal
    const lacquer = 0x90391e,
      trim = 0x343b3c,
      band = 0xbcb89f
    lathe([
      [0.009, 0],
      [0.009, 0.28, trim],
      [0, 0.303, steel],
      [0.025, 0.303, steel],
      [0.041, 0.292, trim],
      [0.104, 0.292, lacquer],
      [0.114, 0.294, 0x662417],
      [0.275, 0.294, lacquer],
      [0.287, 0.305, steel],
      [0.305, 0.305, steel],
      [0.319, 0.293, trim],
      [0.359, 0.292, lacquer],
      [0.398, 0.293, band],
      [0.414, 0.293, trim],
      [0.539, 0.293, band],
      [0.59, 0.293, lacquer],
      [0.605, 0.305, trim],
      [0.618, 0.305, steel],
      [0.632, 0.292, lacquer],
      [0.798, 0.292, lacquer],
      [0.808, 0.292, 0x662417],
      [0.868, 0.292, lacquer],
      [0.878, 0.305, trim],
      [0.902, 0.305, steel],
      [0.91, 0.297, steel],
      [0.91, 0.281, steel],
      [0.879, 0.277, trim],
      [0.88, 0.252, lacquer],
      [0.886, 0.251, trim],
      [0.885, 0, steel],
    ])
    for (const s of [-1, 1]) {
      const r = s < 0 ? 0.024 : 0.043
      lathe(
        [
          [0.883, r],
          [0.91, r, trim],
          [0.91, r * 0.77, steel],
          [0.907, 0, 0x251c1b],
        ],
        10,
        s * 0.12,
        s * 0.164
      )
    }
  } else if (kind === 'crate') {
    b(0, 0.376, 0, 0.78, 0.705, 0.65, 0x664428)
    for (let j = 0; j < 4; j++) {
      const d = j % 2 ? 0.397 : 0.335,
        w = j % 2 ? 0.65 : 0.78
      g.frame(0, 0, (j * Math.PI) / 2)
      for (let i = 0; i < 6; i++) b(0, 0.086 + i * 0.113, d, w, 0.108, 0.027, i % 3 ? 0x946944 : 0xa27850)
      for (const s of [-1, 1]) {
        b(s * (w / 2 - 0.032), 0.38, d + 0.013, 0.078, 0.75, 0.029, 0xba8d55)
        b((s * w) / 3.5, 0.38, d + 0.02, 0.024, 0.75, 0.026, steel)
      }
      b(0, 0.492, d + 0.02, 0.225, 0.171, 0.009, 0xcfc3a2)
      for (let i = 0; i < 6; i++) b(-0.063 + i * 0.025, 0.495, d + 0.028, 0.014, 0.077, 0.005, 0x33231e)
    }
    g.frame()
    for (let j = 0; j < 7; j++) b(j * 0.116 - 0.347, 0.745, 0, 0.112, 0.04, 0.67, 0x92613c)
  } else {
    g.surface = surface.metal
    for (const s of [-1, 1]) {
      b(s * 0.81, 0.05, 0, 0.3, 0.1, 0.45, steel)
      b(s * 0.81, 0.53, 0, 0.055, 0.97, 0.082, steel)
    }
    for (const y of [0.42, 0.86]) {
      b(0, y, 0, 2.06, 0.24, 0.081, 0xd3cdb3)
      for (const s of [-1, 1])
        for (let i = 0; i < 7; i++) {
          const x = -0.94 + i * 0.278
          g.quad(
            [x, y - 0.12, s * 0.046],
            [x + 0.13, y - 0.12, s * 0.046],
            [x + 0.237, y + 0.12, s * 0.046],
            [x + 0.107, y + 0.12, s * 0.046],
            0xb72819
          )
        }
    }
  }
  const base = g.emit(scene, makeWeatheredMaterial(), 'Cargo prototype')
  scene.remove(base)
  const instances = new T.InstancedMesh(base.geometry, base.material, 256)
  instances.castShadow = instances.receiveShadow = true
  instances.frustumCulled = false
  instances.name = 'Street cargo / ' + kind
  scene.add(instances)
  return instances
}

/** The two cross-street cars carry folding amber diversion panels. Both
 * sides point toward the bonnet, which faces the gap in the formation. */
function diversionPanel(body: T.Group) {
  const rack = new Batch(),
    lamps = new Batch()
  for (const sign of [-1, 1]) {
    const x = sign * 0.506
    for (const z of [-0.094, 0.69]) rack.box(x, 1.465, z, 0.047, 0.134, 0.058, 0xa2a093, true)
    rack.box(x, 1.643, 0.315, 0.072, 0.28, 1.27, 0x242931, true)
    for (const y of [1.507, 1.779]) rack.box(x, y, 0.315, 0.095, 0.012, 1.3, 0xbeb9a6, true)
    for (let i = 0; i < 6; i++) {
      const z = i * 0.202 - 0.267
      const edge = x + sign * 0.042
      for (const end of [1.54, 1.746]) {
        lamps.quad(
          [edge, 1.643, z],
          [edge, end, z + 0.087],
          [edge, end, z + 0.17],
          [edge, 1.643, z + 0.083],
          0xff9f21
        )
      }
    }
  }
  rack.emit(body, new T.MeshLambertMaterial({ vertexColors: true }), 'Filtru / roof rack')
  const light = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
  const arrows = lamps.emit(body, light, 'Filtru / diversion lamps')
  return (time: number, on: boolean) => {
    arrows.visible = on
    if (on) light.color.setScalar(Math.floor(time * 6) % 2 ? 3.9 : 0.48)
  }
}

/** Rendering stays outside the fixed physics step, including skeletal animation. */
export function createStreets(world: T.Scene, initial: Traffic) {
  const scene = new T.Group()
  scene.name = 'Street traffic'
  world.add(scene)
  // Visiting models are built when they first come on duty, far down the road.
  const cars: ReturnType<typeof makeCar>[] = makeStreetCars(initial.cars.slice(0, BERTHS))
  function visitor(slot: number) {
    const model = makeCar('traffic', slot)
    scene.add(model.root)
    return (cars[slot] = model)
  }
  const walkers = Array.from({ length: WALKERS }, (_, i) => makePerson('citizen', i + 10))
  // Keep the original cast downtown. Dress a subset of the pool on
  // first sight in a capital district, then reuse it across all four.
  const outfits: (Outfit | undefined)[] = [
    'neighbour',
    'shopper',
    undefined,
    'factory',
    undefined,
    'shopper',
    'neighbour',
    undefined,
    'farmer',
    undefined,
    'factory',
    'neighbour',
    undefined,
    'postman',
    'shopper',
    undefined,
  ]
  const residents = new Map<number, ReturnType<typeof makePerson>>()
  const holidayWear = new WeakMap<Actor, boolean>()
  const drivers = new Map<number, ReturnType<typeof makePerson>>()
  const trams = [makeCar('tram'), makeCar('tram', 1)]
  const officers = Array.from({ length: OFFICERS }, (_, i) => makePerson('inspector', i))
  const vans = Array.from({ length: VANS }, (_, i) => makeCar('van', i + OFFICERS))
  const patrol = Array.from({ length: CRUISERS }, (_, i) => {
    const model = makeCruiser()
    const reserve = initial.dispatch.reserves.cars.includes(initial.patrols[i + OFFICERS + VANS])
    return { ...model, panel: reserve ? diversionPanel(model.body) : null }
  })
  for (const m of [...cars, ...walkers, ...trams, ...officers, ...vans, ...patrol]) scene.add(m.root)
  const groups = {
    drum: cargoMesh('drum', scene),
    cone: cargoMesh('cone', scene),
    crate: cargoMesh('crate', scene),
    fence: cargoMesh('fence', scene),
  }
  const dummy = new T.Object3D()
  function place(model: { root: T.Object3D }, a: Actor, p: Point, range: number) {
    const show = (model.root.visible = a.active && distance(a, p) < range)
    if (show) {
      if (a.motor) sitOnRoad(model.root, a, a.lift - a.sink, a.fall?.roll)
      else {
        model.root.position.set(a.x, groundY(a) + a.lift - a.sink, a.z)
        model.root.rotation.set(0, a.yaw, a.fall?.roll ?? 0, 'YXZ')
      }
    }
    return show
  }
  return (
    time: number,
    player: Point,
    traffic: Traffic,
    cargo: Actor[],
    close: Actor | null,
    hidden = false,
    period = false,
    winter = period
  ) => {
    scene.visible = !hidden
    if (hidden) return
    for (const batch of Object.values(groups)) batch.count = 0
    for (const a of cargo) {
      if (!a.active || distance(a, player) > 95) continue
      const mesh = groups[a.kind as Cargo]
      if (a.tumble) {
        dummy.rotation.set(a.tumble.tilt, a.yaw, 0, 'YXZ')
        dummy.rotateY(a.tumble.spin)
        dummy.position.set(a.x, a.lift + a.height * (0.5 - a.immersion * 0.62), a.z)
        dummy.translateY(-cargoSpecs[a.kind as Cargo][2] * 0.5)
      } else {
        dummy.rotation.set(0, a.yaw, a.reaction * Math.sin(13 * time) * 0.27, 'YXZ')
        dummy.position.set(a.x, a.reaction * 0.097 - a.immersion * a.height * 0.62, a.z)
      }
      dummy.position.y += groundY(a)
      dummy.updateMatrix()
      mesh.setMatrixAt(mesh.count++, dummy.matrix)
    }
    for (const batch of Object.values(groups)) batch.instanceMatrix.needsUpdate = true
    let driver: T.Group | undefined
    function sidearm(a: Actor) {
      if (a.kind === 'inspector' && distance(a, player) > 3 && traffic.dispatch.units.includes(a))
        return dutyPose(a, traffic.sidearms, time)
    }
    function walk(
      person: ReturnType<typeof makePerson>,
      { actor: a, dancing, phase, period }: Traffic['walkers'][number]
    ) {
      if (place(person, a, player, 95))
        person.animate(time + phase, a.speed, dancing, false, a.reaction, {
          down: a.down,
          punch: a.punch,
          sidearm: sidearm(a),
          fighting: a.kind === 'inspector' && distance(a, player) < 4.5 && traffic.dispatch.units.includes(a),
          forward: a.longitudinal,
          strafe: Math.cos(a.yaw) * a.velocity.x - Math.sin(a.yaw) * a.velocity.y,
          immersion: a.immersion,
          task:
            period && a.speed < 0.15 && !a.stunned && !a.down && distance(a, player) < 1.65 ? 'greet' : undefined,
        })
    }
    traffic.walkers.forEach((p, i) => {
      // A single pedestrian can now walk all the way across a causeway.
      // Keep the clothes in which we first saw them until out of shot.
      const visible = p.period && p.actor.active && distance(p.actor, player) < 95
      const beach = holidayWear.get(p.actor) ?? atSea(p.actor)
      if (visible) holidayWear.set(p.actor, beach)
      else holidayWear.delete(p.actor)
      const outfit = beach ? 'turist' : outfits[i % outfits.length]
      const key = beach ? WALKERS + i : i
      const unused = residents.get(beach ? i : WALKERS + i)
      if (unused) unused.root.visible = false
      let resident = residents.get(key)
      if (visible && outfit) {
        if (!resident) {
          resident = makePerson('citizen', beach ? i % 8 : i + 10, outfit)
          residents.set(key, resident)
          scene.add(resident.root)
        }
        walkers[i].root.visible = false
        walk(resident, p)
      } else {
        if (resident) resident.root.visible = false
        walk(walkers[i], p)
      }
    })
    for (const person of drivers.values()) person.root.visible = false
    traffic.cars.forEach(({ actor: car, steer, braking }, i) => {
      if (!cars[i] && (!car.active || car.reserved)) return
      const model = cars[i] ?? visitor(i)
      if (car.reserved || car === close) model.root.visible = false
      else if (place(model, car, player, 153))
        model.animate(time, car.longitudinal, steer, braking, car.damage, true)
    })
    traffic.roadVehicles.forEach((car, i) => {
      const onFoot = traffic.drivers.get(car)
      if (car !== close && !onFoot?.actor.active) return
      let person = drivers.get(i)
      if (!person) {
        const outfit = car.style === Estafette ? 'postman' : car.style === Aro10 ? 'farmer' : undefined
        person = traffic.patrolType(car)
          ? makePerson('inspector', i % OFFICERS)
          : makePerson('citizen', car.style + WALKERS, outfit)
        drivers.set(i, person)
        scene.add(person.root)
      }
      person.uniform?.(period, winter)
      if (car === close) {
        const p = traffic.takeover?.driver() ?? behindWheel(car)
        driver = person.root
        person.root.visible = true
        person.root.position.set(p.x, groundY(p) + p.y - p.seat * car.sink, p.z)
        person.root.rotation.set(p.seat * followRoad(p, p.yaw), p.yaw, 0, 'YXZ')
        person.animate(time + car.style * 0.78, 0, false, false, p.reaction, {
          seat: p.seat,
          side: traffic.takeover?.side,
          vehicle: car.style,
          takeover: traffic.takeover,
        })
      } else if (onFoot) walk(person, onFoot)
    })
    traffic.trams.forEach(({ actor: a }, i) => {
      if (place(trams[i], a, player, 214)) trams[i].animate(time, a.speed, 0, a.speed < 8, a.damage, true)
    })
    traffic.patrols.forEach((a, i) => {
      if (a.kind === 'car') {
        const m = patrol[i - OFFICERS - VANS]
        if (a.reserved || a === close) m.root.visible = false
        else if (place(m, a, player, 155)) {
          m.beacon(a.hp > 0 && (traffic.dispatch.units.includes(a) || (traffic.stationed && a === traffic.watch)))
          m.panel?.(time, !!traffic.dispatch.intercept && a.hp > 0)
          m.animate(time, a.longitudinal, a.body.getAngularVelocity(), a.speed < 3, a.damage, true)
        }
      } else if (a.motor) {
        const m = vans[i - OFFICERS]
        if (a.reserved || a === close) m.root.visible = false
        else if (place(m, a, player, 155))
          m.animate(
            time,
            a.longitudinal,
            a.body.getAngularVelocity(),
            a.speed < 3,
            a.damage,
            a.hp > 0 && (traffic.dispatch.units.includes(a) || a === traffic.stagedVan)
          )
      } else if (place(officers[i], a, player, 97)) {
        officers[i].uniform?.(period, winter)
        officers[i].animate(time + i, a.speed, false, false, a.reaction, {
          down: a.down,
          punch: a.punch,
          sidearm: sidearm(a),
          fighting: a.kind === 'inspector' && distance(a, player) < 4.5 && traffic.dispatch.units.includes(a),
          forward: a.longitudinal,
          strafe: Math.cos(a.yaw) * a.velocity.x - Math.sin(a.yaw) * a.velocity.y,
          immersion: a.immersion,
        })
      }
    })
    return driver
  }
}
