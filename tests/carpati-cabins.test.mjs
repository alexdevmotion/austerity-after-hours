import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { Physics } from '../src/physics.ts'
import { footpath } from '../src/life/footpath.ts'
import { terraceParking } from '../src/carpati/motoring.ts'
import { elevation, nearestPass, terraces, trailStop } from '../src/carpati/terrain.ts'
import {
  inside,
  mountainStops,
  mountainClerks,
  mountainStart,
  mountainInterior,
  shelters,
  villageWindows,
  villageBelfry,
} from '../src/carpati/places.ts'
import { buildCabins } from '../src/render/carpati/cabins/index.ts'
import { lift } from '../src/render/carpati/cabins/cars.ts'
import { crossing, gauge, grip, lineAt, platform, rope, saddles } from '../src/render/carpati/cabins/line.ts'

const scene = new T.Scene()
const cabins = buildCabins(scene, 1)
const space = new Physics(cabins.solids)
const camera = new T.PerspectiveCamera()
const game = { time: 19, life: { hour: 17, wardrobe: 'cojoc' }, pocket: { book: {} } }
const sites = {
  control: 'gate',
  hydro: 'dam',
  rescue: 'falls',
  chalet: 'summit',
  cableLow: 'falls',
  cableHigh: 'summit',
  workshop: 'village',
  bread: 'village',
  post: 'village',
}
const desks = { ...villageWindows }
for (const [id, customer] of Object.entries(mountainStops)) desks[id] = { customer, clerk: mountainClerks[id] }
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const vec = (p, y) => new T.Vector3(p.x, elevation(p.x, p.z) + y, p.z)
const near = (a, b, epsilon = 1e-6) => assert.ok(Math.abs(a - b) < epsilon, a + ' ≠ ' + b)

function at(p) {
  camera.position.copy(vec(p, 1.56))
  cabins.update(game, camera)
  scene.updateMatrixWorld()
}
function visible() {
  const meshes = []
  scene.traverseVisible((o) => {
    if (o.isMesh) meshes.push(o)
  })
  return meshes
}
function ray(a, b, objects) {
  return new T.Raycaster(a, b.clone().sub(a).normalize(), 0, a.distanceTo(b)).intersectObjects(objects, false)
}
function route(a, b) {
  const path = footpath(space, a, b)
  assert.ok(path?.length >= 2, 'No path from ' + JSON.stringify(a) + ' to ' + JSON.stringify(b))
  for (let i = 1; i < path.length; i++) {
    const u = path[i - 1],
      v = path[i]
    const n = Math.ceil(distance(u, v) / 0.21)
    for (let k = 0; k <= n; k++) {
      const p = { x: u.x + ((v.x - u.x) * k) / n, z: u.z + ((v.z - u.z) * k) / n }
      assert.ok(space.fitsPerson(p, 0), 'Obstruction at ' + JSON.stringify(p))
      near(elevation(p.x, p.z), elevation(a.x, a.z), 0.075)
    }
  }
}

test('All nine counters have walkable approaches, a clerk behind a solid desk and an unobstructed view', () => {
  for (const [id, { customer, clerk }] of Object.entries(desks)) {
    const terrace = terraces[sites[id]]
    route(inside(terrace, 0, 6), customer)
    assert.ok(space.fitsPerson(clerk, 0), id)
    assert.ok(space.fitsPerson(customer, 0), id)
    near(distance(customer, clerk), 1.95)
    near(Math.cos(clerk.yaw - customer.yaw), -1)
    near(elevation(customer.x, customer.z), terrace.y)
    for (const p of [customer, clerk]) assert.equal(mountainInterior(p.x, p.z), true, id)
    const trace = (y) => space.trace({ ...customer, y }, { ...clerk, y }, 0, () => false, 0.02).actor
    assert.equal(trace(1.42), null, id)
    assert.equal(trace(0.69)?.material, 'wood', id)
    at(customer)
    const meshes = visible()
    const ahead = inside(customer, 0, ['hydro', 'workshop', 'rescue', 'chalet'].includes(id) ? -10 : -4)
    for (const [p, q] of [
      [ahead, customer],
      [customer, clerk],
    ]) {
      const hits = ray(vec(p, 1.542), vec(q, 1.542), meshes)
      assert.equal(hits.length, 0, id + ' blocked by ' + hits[0]?.object.name)
    }
    assert.ok(ray(vec(customer, 0.699), vec(clerk, 0.699), meshes).length, id + ' missing counter')
    // Planck and camera clipping use local roof heights even though the
    // rendered rooms and both cable platforms sit at world elevations.
    assert.ok(
      cabins.overhangs.some(
        (box) =>
          box.min.y > 2.2 &&
          box.min.y < 5 &&
          box.containsPoint(new T.Vector3(customer.x, box.min.y + 0.005, customer.z))
      ),
      id
    )
  }
})

test('All parking bays and doors remain outside the scenery, with a clear path between the mountain stops', () => {
  assert.ok(space.fitsPerson(mountainStart.hero, 0))
  assert.ok(space.fits(mountainStart.car, 2.1, 5.1, mountainStart.car.yaw, false, 0))
  near(distance(mountainStart.car, terraceParking('gate')[0]), 0)
  for (const [id, t] of Object.entries(terraces)) {
    const apron = inside(t, 0, 6)
    assert.equal(mountainInterior(apron.x, apron.z), false)
    for (const bay of terraceParking(id)) {
      assert.ok(space.fits(bay, 2.1, 5.1, bay.yaw, false, 0), id)
      for (const s of [-1, 1]) assert.ok(space.fitsPerson(inside(bay, s * 1.35, -0.63), 0), id)
    }
  }
  route(mountainStart.hero, mountainStops.control)
  route(mountainStops.chalet, mountainStops.cableHigh)
  route(mountainStops.rescue, mountainStops.cableLow)
  for (const { customer } of Object.values(villageWindows)) route(mountainStops.workshop, customer)
  for (const end of [mountainStops.cableHigh, mountainStops.cableLow]) route(inside(end, 0, -3.95), end)
})

test('The barn is open and the shepherd’s view of the belfry is clear above the sheepfold', () => {
  const aisle = inside(shelters.barn, 0, 11)
  assert.equal(mountainInterior(aisle.x, aisle.z), true)
  route(inside(shelters.barn, 0, -6), aisle)
  route(mountainStops.workshop, aisle)
  const cameraPoint = inside(terraces.village, -16.155, 47.375)
  route(mountainStops.workshop, cameraPoint)
  assert.equal(mountainInterior(cameraPoint.x, cameraPoint.z), false)
  at(cameraPoint)
  const hit = ray(vec(cameraPoint, 1.657), vec(villageBelfry, 8.5), visible())[0]
  assert.equal(hit?.object.name, 'Cîrțișoara / Streza')
})

test('Taking the parcels clears each counter, and only the active Vidraru relay lights', () => {
  const first = scene.getObjectByName('Trusă Salvamont')
  const cheese = scene.getObjectByName('Brînză de burduf')
  const lamp = scene.getObjectByName('Vidraru / releu')
  const book = game.pocket.book
  at(mountainStops.rescue)
  assert.ok(first.visible && !cheese.visible)
  book.salvage = 1
  at(mountainStops.rescue)
  assert.equal(first.visible, false)
  at(mountainStops.workshop)
  assert.ok(cheese.visible)
  book.cheese = true
  at(mountainStops.workshop)
  assert.equal(cheese.visible, false)
  const panel = []
  for (let i = 0; i < 4; i++) {
    game.life.mountain = { game: { lamp: i } }
    at(mountainStops.hydro)
    assert.ok(lamp.visible)
    panel.push(lamp.position.clone())
    if (i > 0) near(panel[i].distanceTo(panel[i - 1]), 1.379)
  }
  delete game.life.mountain
  at(mountainStops.hydro)
  assert.equal(lamp.visible, false)
  game.pocket.book = {}
})

test('The camp leaves the lake path and conversation clear. When the hikers return the stove and gear are gone', () => {
  const ina = inside(trailStop, -0.26, -1.23, 0.1),
    tudor = inside(trailStop, -1.59, -1.58, -0.91)
  const eye = inside(ina, 0.78, 2.78)
  const approach = inside(trailStop, -0.521, 4.426)
  route(approach, trailStop)
  route(trailStop, ina)
  route(trailStop, tudor)
  const fire = scene.getObjectByName('Poteca / Primus')
  const gear = scene.getObjectByName('Poteca / bagaje')
  const clearing = scene.getObjectByName('Poteca / vatră')
  for (const progress of [0, 1, 2, 3, 0]) {
    game.pocket.book.salvage = progress
    at(eye)
    assert.ok(clearing.visible)
    assert.equal(fire.visible, progress !== 3)
    assert.equal(gear.visible, progress !== 3)
    for (const actor of [ina, tudor]) {
      for (const h of [0.9, 1.37, 1.64]) {
        assert.equal(ray(vec(eye, 1.64), vec(actor, h), visible()).length, 0)
      }
    }
  }
  game.pocket.book = {}
  at(mountainStops.chalet)
  assert.equal(gear.visible, false)
  assert.equal(fire.visible, false)
})

test('The range is culled in the city, with daylight and night lighting sharing the occupied terraces', () => {
  const parent = scene.getObjectByName('Carpați / Cabane')
  at({ x: 0, z: 0 })
  assert.equal(parent.visible, false)
  assert.equal(visible().length, 0)
  const lamps = scene.getObjectByName('Carpați / felinare')
  const lodge = scene.getObjectByName('Cabana Bîlea Lac')
  const room = scene.getObjectByName('Cabana Bîlea Lac / interior')
  at(mountainStops.chalet)
  assert.ok(parent.visible && room.visible)
  assert.equal(lamps.material.visible, false)
  const light = room.geometry.getAttribute('color')
  assert.equal(light.itemSize, 4)
  let max = 0
  for (let i = 0; i < light.count; i++) max = Math.max(max, light.getW(i))
  assert.ok(max > 0.25 && max < 1.4)
  game.life.hour = 21
  at(inside(mountainStops.chalet, -126, -12))
  assert.ok(lodge.visible && !room.visible)
  assert.ok(lamps.material.visible)
  game.life.hour = 17
  at(mountainStops.control)
  assert.equal(lodge.visible, false)
})

test('Both ropeways clear the road and terrain. Every mast is anchored away from a bend', () => {
  for (const x of [-gauge, gauge]) {
    for (let i = 0; i <= 4000; i++) {
      const t = i / 4000,
        p = lineAt(t, x)
      const clearance = rope(t) - grip - elevation(p.x, p.z)
      assert.ok(clearance >= platform - 0.001, 'Ground at ' + t)
      if (nearestPass(p.x, p.z).distance < 6) assert.ok(clearance > 16, 'Road at ' + t)
    }
  }
  for (const { t, y } of saddles.slice(1, -1)) {
    const p = lineAt(t)
    near(rope(t), y)
    assert.ok(nearestPass(p.x, p.z).distance > 12)
    assert.ok(elevation(p.x, p.z) + grip + 10 < y)
  }
  assert.equal(crossing(0.023), 0)
  assert.equal(crossing(0.977), 1)
  for (let i = 0; i <= 500; i++) near(crossing(i / 500) + crossing(1 - i / 500), 1)
})

test('The two 46-second camera paths are continuous in either direction and show the occupied car through all four towers', () => {
  const a = scene.getObjectByName('Telecabină / 1'),
    b = scene.getObjectByName('Telecabină / 2')
  const frames = 46 * 60
  for (const ascending of [true, false]) {
    for (const view of [0, 1]) {
      const prev = new T.Vector3(),
        q = new T.Quaternion()
      for (let i = 0; i <= frames; i++) {
        const t = i / frames,
          u = ascending ? crossing(t) : 1 - crossing(t)
        cabins.ride(camera, t, ascending, view, 0, 0)
        const p = camera.position
        assert.ok(p.y > elevation(p.x, p.z) + 2.5)
        if (i > 0) {
          assert.ok(p.distanceTo(prev) < 0.45, 'Camera position at ' + t)
          assert.ok(q.angleTo(camera.quaternion) < 0.04, 'Camera angle at ' + t)
        }
        prev.copy(p)
        q.copy(camera.quaternion)
        near(distance(a.position, lineAt(u, -gauge)), 0)
        near(distance(b.position, lineAt(1 - u, gauge)), 0)
        near(a.position.y, rope(u))
        near(b.position.y, rope(1 - u))
        if (i % 30 === 0) {
          cabins.update(game, camera)
          scene.updateMatrixWorld()
          const target = view
            ? a.getObjectByName('Cutie').localToWorld(new T.Vector3(0, 1.66, 0))
            : camera.getWorldDirection(new T.Vector3()).multiplyScalar(0.87).add(p)
          const blocking = visible().filter((m) => !['Geam', 'Cutie', 'Ușă'].includes(m.name))
          assert.equal(ray(p, target, blocking).length, 0, 'Obscured camera at ' + t)
        }
      }
    }
    cabins.update(game, camera)
  }
})

test('The cabin exchange survives a skipped crossing, keeps the wardrobe and hides Ilie only in first person', () => {
  const group = new T.Group()
  const actor = () => {
    const root = new T.Group()
    return {
      root,
      animate(...args) {
        root.userData.pose = args.at(-1)
      },
    }
  }
  const cars = lift(group, new T.MeshLambertMaterial(), actor)
  const first = group.getObjectByName('Telecabină / 1')
  const door = first.getObjectByName('Ușă')
  assert.ok(Math.abs(door.position.z) > 1)
  cars.ride(camera, 0.5, true, 1, 0, 0)
  cars.update(camera.position, 'munte')
  const hero = group.getObjectByName('Ilie / telecabină')
  assert.equal(hero.userData.pose.wardrobe, 'munte')
  assert.ok(hero.userData.pose.rail)
  assert.ok(hero.visible && group.getObjectByName('Călător / 3').visible)
  assert.ok(Math.abs(door.position.z) < 0.4)
  cars.ride(camera, 0.51, true, 0, 0.38, -0.16)
  cars.update(camera.position, 'munte')
  assert.equal(hero.visible, false)
  assert.ok(group.getObjectByName('Călător / 1').visible)
  cars.update(camera.position, 'munte')
  near(distance(first.position, lineAt(1, -gauge)), 0)
  assert.ok(Math.abs(door.position.z) > 1)
  assert.equal(group.getObjectByName('Călător / 1').visible, false)
  cars.ride(camera, 0.17, false, 1, 0, 0)
  cars.update(camera.position, 'cojoc')
  assert.equal(hero.userData.pose.wardrobe, 'cojoc')
  cars.update(camera.position, 'cojoc')
  near(distance(first.position, lineAt(0, -gauge)), 0)
})
