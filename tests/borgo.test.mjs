import { test } from 'node:test'
import assert from 'node:assert/strict'
import { borgo, inBorgo, valleyMist } from '../src/borgo.ts'
import { borgoCourse } from '../src/borgo/course.ts'
import { borgoParking } from '../src/borgo/parking.ts'
import { Carter, cartSize, routes } from '../src/borgo/carter.ts'
import { axeStroke, folk, Gossip, landing } from '../src/borgo/folk.ts'
import { planting, trunks } from '../src/borgo/planting.ts'
import { cliffs } from '../src/borgo/rocks.ts'
import { lookout } from '../src/borgo/sites.ts'
import {
  borgoCoast,
  borgoDepth,
  borgoElevation,
  borgoLength,
  borgoLine,
  borgoRoad,
  castleLength,
  castleLine,
  castleRoad,
  crest,
  lane,
  nearestRoad,
  yardDistance,
  yards,
} from '../src/borgo/terrain.ts'
import { waterDepth } from '../src/water.ts'
import { inEnglish } from '../src/audio/english.ts'
import { readOuting, resumeOuting, saveOuting } from '../src/life/outing.ts'
import { rainfall } from '../src/life/weather.ts'
import { Pocket } from '../src/life/pocket.ts'
import { draculaStart, draculaStations } from '../src/legends/dracula/places.ts'
import { Dacia1310 } from '../src/fleet.ts'
import { Powertrain } from '../src/motor.ts'
import { Physics } from '../src/physics.ts'
import { straitBridge, viaduct } from '../src/render/borgo/bridges.ts'
import { chevrons, lineside, telephone, yard } from '../src/render/borgo/furniture.ts'
import { inn } from '../src/render/borgo/inn.ts'
import { belvedere, boards, forecourt, jetty, logs, stana, troita } from '../src/render/borgo/props.ts'
import { Simulation } from '../src/simulation.ts'
import { Traffic } from '../src/streets/traffic.ts'
import { mapUnit, mapWaypoint, navigation } from '../src/trails.ts'
import { angle, distance, district, pathLength } from '../src/world.ts'

const dt = 1 / 60,
  noop = () => {}
const values = new Map()
globalThis.localStorage = { getItem: (k) => values.get(k) ?? null, setItem: (k, v) => values.set(k, v) }

/** Every wall, post, rail, rock and trunk of the corner, as physics sees it. */
let walls
function solids() {
  if (walls) return walls
  walls = []
  const site = yard(walls, [])
  const labels = new Proxy(noop, { get: () => () => [0, 0, 1, 1], apply: () => [0, 0, 1, 1] })
  inn(site, labels)
  straitBridge(site, labels)
  viaduct(site)
  for (const build of [lineside, chevrons, telephone, troita, stana, logs, belvedere, jetty, forecourt])
    build(site)
  boards(site, labels)
  walls.push(...cliffs(), ...trunks())
  return walls
}
const gradient = (road) => {
  let grade = 0,
    radius = Infinity
  for (let i = 1; i < road.length; i++) {
    const a = road[i - 1],
      b = road[i],
      ds = b.s - a.s
    assert.ok(ds > 0 && ds < 6)
    grade = Math.max(grade, Math.abs(a.y - b.y) / ds)
    radius = Math.min(radius, ds / Math.max(1e-6, Math.abs(angle(b.yaw - a.yaw))))
  }
  return { grade, radius }
}

test('The highway joins both avenues at grade, crosses the brook and sends a drive up to the castle', () => {
  const a = borgoLine.at(0),
    b = borgoLine.at(borgoLength)
  assert.ok(distance(a, borgo.south) < 0.01 && distance(b, borgo.west) < 0.01)
  assert.ok(Math.abs(a.y) < 1e-6 && Math.abs(b.y) < 1e-6)
  assert.ok(borgoLength > 1600 && borgoLength < 2400)
  const road = gradient(borgoRoad),
    drive = gradient(castleRoad)
  assert.ok(road.grade < 0.13 && road.radius > 18, JSON.stringify(road))
  assert.ok(drive.grade < 0.17 && drive.radius > 10, JSON.stringify(drive))
  assert.ok(Math.max(...borgoRoad.map((p) => p.y)) > 38)
  assert.ok(distance(castleLine.at(0), crest) < 1)
  const gate = castleLine.at(castleLength)
  assert.ok(distance(gate, draculaStations.castleGate) < 46 && Math.abs(gate.y - borgo.castle.y) < 0.1)
})

test('Wheels rest on the drawn road, which stays dry from one avenue to the other', () => {
  for (const [line, length, half] of [
    [borgoLine, borgoLength, lane.highway],
    [castleLine, castleLength, lane.drive],
  ])
    for (let s = 0; s < length; s += 1.1)
      for (const d of [-half, 0, half]) {
        const p = line.at(s, d)
        assert.ok(waterDepth(p.x, p.z) < 0, `wet at ${s}`)
        if (line === castleLine && s < 24) continue
        // Two roads share the ground around the junction.
        assert.ok(Math.abs(borgoElevation(p.x, p.z) - p.y) < 0.35, `${s} ${d}: ${borgoElevation(p.x, p.z) - p.y}`)
      }
})

test('The castle stands on level rock, sheer above the road, and the inn yard lies flat', () => {
  for (const [name, reach] of [
    ['castle', 44],
    ['inn', 21],
  ]) {
    const p = yards[name]
    for (let u = -reach; u <= reach; u += 4)
      for (let v = -reach; v <= reach; v += 4)
        if (nearestRoad(p.x + u, p.z + v).edge > 9)
          assert.ok(Math.abs(borgoElevation(p.x + u, p.z + v) - p.y) < 0.02, `${name} ${u} ${v}`)
  }
  const { x, z } = borgo.castle
  assert.ok(borgo.castle.y - borgoElevation(x, z + 46 + 13) > 26)
  assert.ok(borgo.castle.y - borgoElevation(x + 46 + 13, z) > 26)
  for (const p of [draculaStart.hero, draculaStart.car, draculaStations.innkeeper])
    assert.ok(Math.abs(borgoElevation(p.x, p.z) - borgo.inn.y) < 0.36)
})

test('The shoreline and the ground are continuous to the edge of the world', () => {
  let edge = 0
  for (let x = 524; x < 1290; x += 9)
    for (let z = -524; z > -1290; z -= 9) {
      if (!inBorgo({ x, z })) continue
      const d = borgoCoast(x, z),
        y = borgoElevation(x, z)
      assert.ok(Number.isFinite(d) && Number.isFinite(y))
      for (const [u, v] of [
        [1, 0],
        [0, 1],
      ]) {
        assert.ok(Math.abs(borgoCoast(x + u, z + v) - d) < 1.6, `coast ${x} ${z}`)
        // The rock face is the steepest thing in the county.
        assert.ok(Math.abs(borgoElevation(x + u, z + v) - y) < 7, `ground ${x} ${z}`)
      }
      if (d > 0) edge++
      else if (d > -0.5) assert.ok(y < 1.2)
    }
  assert.ok(edge > 100)
})

test('No tree, rock, rail or post stands in the carriageway, and the wood keeps its distance from the castle', () => {
  const space = new Physics(solids())
  for (let s = 6; s < borgoLength - 6; s += 1.5)
    for (const side of [-1, 1]) {
      const p = borgoLine.at(s, side * 2.05)
      assert.ok(space.clear(p, 3.9, 4.4, p.yaw, false, 0), `highway ${s} ${side}`)
    }
  for (let s = 12; s < castleLength; s += 1.5) {
    const p = castleLine.at(s)
    assert.ok(space.clear(p, 5.6, 4, p.yaw, false, 0), `drive ${s}`)
  }
  const plants = planting()
  assert.ok(plants.length > 6000 && plants.length < 9000)
  for (const p of plants) {
    assert.ok(yardDistance(p.x, p.z, yards.castle) >= 0, 'on the castle pad')
    assert.ok(Math.hypot(p.x - borgo.castle.x, p.z - borgo.castle.z) > 46)
    assert.ok(nearestRoad(p.x, p.z).edge > 0.9, `${p.kind} on the road`)
    assert.ok(borgoDepth(p.x, p.z) < 0, 'planted in the reservoir')
  }
})

/** Hold a lane with the four arrow keys, like the player does. */
function motorist(space, line, from, to, right, limit) {
  const dir = Math.sign(to - from)
  const at = (s) => {
    const p = line.at(s, right * dir)
    return { ...p, yaw: p.yaw + (dir < 0 ? Math.PI : 0) }
  }
  const car = space.actor('car', at(from), 0, Dacia1310),
    train = new Powertrain(),
    keys = new Set()
  let worst = 0,
    slowest = Infinity
  for (let i = 0; i < 60 * 400; i++) {
    const p = line.nearest(car.x, car.z)
    if ((to - p.s) * dir < 8) return { seconds: i * dt, worst, slowest }
    worst = Math.max(worst, Math.abs(p.right - right * dir))
    if (i > 480) slowest = Math.min(slowest, car.speed)
    const aim = at(p.s + dir * (4.5 + car.speed * 0.5))
    const turn = angle(Math.atan2(car.x - aim.x, car.z - aim.z) - car.yaw)
    // Look far enough ahead to brake for the next bend.
    let bend = 0
    for (const d of [6, 14, 24]) bend = Math.max(bend, Math.abs(angle(at(p.s + dir * d).yaw - car.yaw)) / d)
    const pace = Math.min(limit, 2.35 / Math.sqrt(Math.max(0.004, bend)))
    keys.clear()
    if (turn > 0.03) keys.add('ArrowLeft')
    if (turn < -0.03) keys.add('ArrowRight')
    if (car.longitudinal < pace) keys.add('ArrowUp')
    else if (car.longitudinal > pace + 1.4) keys.add('ArrowDown')
    train.step(car, keys, dt, false)
    const hits = space.step(dt)
    assert.equal(hits.length, 0, `hit ${hits[0]?.b.material} at ${p.s.toFixed(0)}`)
  }
  assert.fail(`stuck at ${line.nearest(car.x, car.z).s}`)
}

test('A driver sees the castle over the trees from the spur, both hairpins, the belvedere and the inn', () => {
  const { castle } = borgo,
    trees = planting().filter((p) => p.height > 3.5)
  const behind = (line, s, side) => {
    const p = line.at(s, side),
      back = 7 * Math.sign(side)
    return [p.x + Math.sin(p.yaw) * back, p.y + 3, p.z + Math.cos(p.yaw) * back]
  }
  const eyes = [
    behind(borgoLine, 575, 2),
    behind(borgoLine, 1110, -2),
    behind(castleLine, 18, 1),
    behind(castleLine, 210, 1),
    [lookout.x, borgoElevation(lookout.x, lookout.z) + 1.7, lookout.z],
    [996, 9.5, -640],
  ]
  for (const [x, y, z] of eyes) {
    const u = castle.x - x,
      v = castle.z - z,
      d = Math.hypot(u, v),
      rise = castle.y + 18 - y
    for (let t = 6; t < d - 40; t += 2)
      assert.ok(borgoElevation(x + (u * t) / d, z + (v * t) / d) < y + (rise * t) / d, `hill at ${t} m`)
    for (const p of trees) {
      const t = ((p.x - x) * u + (p.z - z) * v) / d
      if (t < 4 || t > d - 30 || Math.abs((p.x - x) * v - (p.z - z) * u) / d > 1.5) continue
      assert.ok(p.y + p.height < y + (rise * t) / d, `${p.species} at ${t.toFixed(0)} m from ${x.toFixed(0)}`)
    }
  }
})

test('A Dacia 1310 on the four arrow keys crosses the pass both ways and climbs to the castle in its own lane', () => {
  for (const [line, from, to, right, limit, room] of [
    [borgoLine, 8, borgoLength, 2.05, 17, 1.9],
    [borgoLine, borgoLength - 8, 0, 2.05, 17, 1.9],
    [castleLine, 14, castleLength - 26, 0.8, 9, 1.9],
  ]) {
    const run = motorist(new Physics(solids()), line, from, to, right, limit)
    assert.ok(run.worst < room, JSON.stringify(run))
    assert.ok(run.slowest > 3, JSON.stringify(run))
  }
})

test('GPS leaves the capital by an avenue and follows the asphalt to the inn, the crest and the castle gate', () => {
  const city = { x: 200, z: -60 }
  for (const target of [draculaStations.innkeeper, crest, draculaStations.castleGate]) {
    const pin = mapWaypoint(mapUnit(target.x), mapUnit(target.z))
    assert.ok(distance(pin, target) < 34, JSON.stringify(pin))
    for (const path of [navigation(city, pin, 0), navigation(pin, city, 0)]) {
      assert.ok(pathLength(path) < 3400)
      for (let i = 1; i < path.length; i++) {
        const a = path[i - 1],
          b = path[i]
        const p = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }
        if (inBorgo(p)) assert.ok(nearestRoad(p.x, p.z).distance < 5.1 || distance(p, pin) < 40)
      }
    }
  }
  // Between the two ends the pass is a shortcut, never a detour by the ring.
  const across = navigation(borgoLine.at(300), borgoLine.at(1500), 0)
  assert.ok(across.every((p) => inBorgo(p)) && pathLength(across) < 1300)
})

test('Thin local traffic keeps right through the forest, while the lay-by and the shoulder stay usable', () => {
  for (const s of [300, 900, 1500]) {
    const space = new Physics(solids()),
      traffic = new Traffic(space),
      hero = space.actor('hero', borgoLine.at(s, 5))
    let met = 0
    for (let i = 0; i < 900; i++) {
      traffic.update(dt, i * dt, hero, 0, false, noop, undefined, false, hero.yaw, undefined, true)
      for (const e of space.step(dt)) assert.ok(!e.a.motor && !e.b.motor, `${s}: ${e.a.kind} hit ${e.b.kind}`)
      const moving = traffic.cars.map((c) => c.actor).filter((a) => a.active && a.speed > 1 && inBorgo(a))
      met = Math.max(met, moving.length)
      for (const a of moving) {
        const p = nearestRoad(a.x, a.z)
        if (!p.drive && p.distance < 6) assert.ok(Math.cos(p.yaw - a.yaw) * p.right > -1.6, `${s} wrong side`)
      }
    }
    assert.ok(met >= 1, 'an empty road at ' + s)
  }
  for (const p of [draculaStart.hero, draculaStations.castleGate]) {
    const [bay] = borgoParking(p)
    assert.ok(bay && distance(bay, p) < 60)
    assert.ok(new Physics(solids()).clear(bay, 1.7, 4.4, bay.yaw, false, 0))
  }
})

test('Both farm carts keep to the shoulder, wait for whoever is in front and never meet a wall', () => {
  const space = new Physics(solids())
  for (const route of routes) {
    const dir = Math.sign(route.to - route.from)
    for (let s = route.from; (route.to - s) * dir >= 0; s += dir * 2) {
      const p = borgoLine.at(s, route.lane)
      assert.ok(space.clear(p, cartSize.w, cartSize.d, p.yaw, false, 0), `${route.load} ${s}`)
      assert.ok(Math.abs(route.lane) - cartSize.w / 2 > 3.9)
    }
  }
  const [route] = routes
  const lines = []
  const g = {
    space,
    player: space.actor('hero', borgoLine.at(route.from - 30, 0)),
    state: { driving: false, stars: 0 },
    life: {},
    time: 100,
    lineEnd: 0,
    line: (s) => lines.push(s),
  }
  const carter = new Carter(),
    gossip = new Gossip(),
    [cart] = carter.carts
  const run = (seconds) => {
    for (let i = 0; i < seconds * 60; i++) {
      g.time += dt
      carter.update(g, dt, gossip)
      space.step(dt)
    }
  }
  run(20)
  assert.ok(cart.travelled > 20 && cart.speed > 1.1)
  g.player.reset(borgoLine.at(cart.s + 6, route.lane))
  run(6)
  assert.ok(cart.speed < 0.01, 'the horse walked over someone')
  assert.ok(distance(g.player, cart) > cartSize.d / 2)
  assert.equal(lines.length, 1)
  g.player.reset(borgoLine.at(cart.s, -3))
  run(8)
  assert.ok(cart.speed > 1.1)
  g.player.reset({ x: 0, z: 0, yaw: 0 })
  run(0.1)
  assert.ok(!cart.body.active && cart.s === route.from)
})

test('Three neighbours stand on dry level ground, say one thing at a time and every line has English', () => {
  const space = new Physics(solids())
  const said = new Set()
  for (const p of folk) {
    assert.ok(space.clear(p.pos, 0.8, 0.8, 0, true, 0), p.ref)
    const y = borgoElevation(p.pos.x, p.pos.z)
    for (const [u, v] of [
      [0.4, 0],
      [-0.4, 0],
      [0, 0.4],
      [0, -0.4],
    ])
      assert.ok(Math.abs(borgoElevation(p.pos.x + u, p.pos.z + v) - y) < 0.22, p.ref)
    const gossip = new Gossip(),
      g = {
        state: { driving: false, stars: 0 },
        life: {},
        time: 0,
        lineEnd: 0,
        line(s) {
          said.add(s)
          this.lineEnd = this.time + 7.4
        },
      }
    for (; g.time < 140; g.time += 0.1) gossip.hear(g, p.ref)
  }
  assert.equal(said.size, 9)
  for (const line of said) assert.ok(inEnglish(line), line)
  assert.ok(landing > 0.4 && axeStroke(0.5) > 0 && axeStroke(12) === -1)
})

test('Drizzle and evening mist belong to the valley and the city keeps its own weather', () => {
  const at = (p, hour, time) => rainfall({ player: p, time, life: { hour, quick: 'dracula', winter: 0 } })
  const inside = borgoLine.at(700)
  for (let t = 0; t < 400; t += 7) {
    const rain = at(inside, 12, t)
    assert.ok(rain >= 0.09 && rain < 0.6, String(rain))
  }
  assert.ok(valleyMist(inside, 19) > valleyMist(inside, 13) + 0.4)
  assert.equal(valleyMist({ x: 0, z: 0 }, 19), 0)
  const named = new Set()
  for (let s = 0; s < borgoLength; s += 10) named.add(district(borgoLine.at(s)))
  assert.ok(named.has('Pasul Bârgăului') && named.has('Hanul Coroana de Aur'), [...named].join())
})

test('An outing saved on the crest resumes there, with the car on the shoulder', () => {
  const wallet = new Pocket()
  const create = () => new Simulation([], noop, noop, true, undefined, wallet)
  const g = create()
  g.driveFromGarage(Dacia1310, 'Sunset', 'dracula')
  g.onOuting = saveOuting(g, () => true)
  g.step(new Set(), dt)
  assert.ok(distance(g.hero, draculaStart.hero) < 1 || distance(g.car, draculaStart.car) < 1)
  const hero = borgoLine.at(crest.s - 40, 6),
    car = borgoLine.at(crest.s - 40, 4.7)
  g.car.place(car)
  Object.assign(g.state.car, { x: car.x, z: car.z, yaw: car.yaw })
  g.hero.place(hero)
  Object.assign(g.state.hero, { x: hero.x, z: hero.z, yaw: hero.yaw })
  g.save(g.state)
  const mark = readOuting()
  assert.ok(mark, 'the bookmark was refused')
  const next = create()
  resumeOuting(next, mark)
  assert.equal(next.life.quick, 'dracula')
  assert.ok(distance(next.hero, hero) < 0.1 && distance(next.car, car) < 0.1)
  // Bookmarks from before the road was built still open, on either side of it.
  for (const id of ['line', 'pass', 'sea']) {
    const old = create()
    old.driveFromGarage(Dacia1310, 'Sunset', id)
    old.onOuting = saveOuting(old, () => true)
    old.step(new Set(), dt)
    old.save(old.state)
    const again = create()
    resumeOuting(again, readOuting())
    assert.equal(again.life.quick, id)
    assert.ok(distance(again.hero, old.hero) < 0.1)
  }
})
