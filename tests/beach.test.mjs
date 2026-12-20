import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { propSpans } from '../src/city/batch.ts'
import { buildLitoral } from '../src/city/litoral/index.ts'
import { routes, stations } from '../src/life/places.ts'
import { coast } from '../src/litoral.ts'
import { playground } from '../src/render/litoral/playground.ts'
import { Simulation } from '../src/simulation.ts'
import { Physics } from '../src/physics.ts'
import { distance } from '../src/world.ts'

const scene = new T.Scene(),
  solids = []
buildLitoral(scene, new T.MeshLambertMaterial({ side: T.DoubleSide }), solids, [])
const dt = 1 / 60,
  idle = new Set(),
  noop = () => {}
function step(g, frames = 1, keys = idle) {
  for (let i = 0; i < frames; i++) g.step(keys, dt)
}
function stand(g, x, z, yaw = 0) {
  const p = { x, z, yaw }
  g.hero.place(p)
  Object.assign(g.state.hero, p)
  g.viewYaw = yaw
  step(g, 3)
  return g.prompt()
}
function holiday() {
  const g = new Simulation(solids, noop, noop)
  g.driveFromGarage(routes.sea.style, 'Sunset', 'sea')
  stand(g, 1050, 933)
  return g
}

test('Every picnic prop has a movable drawing and one physical footprint. Struck furniture returns only out of sight and when clear', () => {
  const objects = solids.filter((o) => o.prop?.id.startsWith('plaja:'))
  const drawn = new Set()
  scene.traverse((m) => {
    for (const span of propSpans.get(m) ?? [])
      if (span.motion === 'move' && span.id.startsWith('plaja:')) drawn.add(span.id)
  })
  assert.equal(objects.length, 403)
  assert.deepEqual(drawn, new Set(objects.map((o) => o.prop.id)))
  const g = holiday()
  const id = 'plaja:parasol:1064.00:922.00'
  const pole = g.space.scenery.joints.get(id).bases[0]
  assert.equal(g.space.fitsPerson(pole, 0), false)
  const p = { x: pole.x, z: pole.z + 4.4, yaw: 0 }
  g.car.place(p)
  g.car.body.setLinearVelocity({ x: 0, y: -16 })
  for (let i = 0; i < 40 && pole.active; i++) g.space.step(dt)
  assert.ok(!pole.active && g.space.scenery.broken.has(id))
  g.car.place(pole)
  stand(g, 1044, 690)
  step(g, 65)
  assert.equal(pole.active, false)
  g.car.place(coast.car)
  step(g, 65)
  assert.ok(pole.active && !g.space.scenery.broken.has(id))
})

test('All 95 beachgoers are solid at their drawn poses, get out of the way, and leave the physics world with the player', () => {
  const g = holiday(),
    b = g.life.beach
  const met = new Set()
  for (let z = 701; z < 1150; z += 38) {
    stand(g, 1064, z)
    for (const guest of b.guests) {
      if (distance(guest.home, g.hero) > 35) continue
      const a = guest.body
      assert.ok(a?.active && !guest.hidden, JSON.stringify(guest.home))
      assert.ok(distance(a, guest.home) < 0.05)
      assert.equal(a.round, !guest.towel)
      assert.ok(Math.abs(a.body.getMass() - 75) < 0.0001)
      assert.equal(g.space.fitsPerson(a, 0), false)
      met.add(guest)
    }
  }
  assert.equal(met.size, 95)
  stand(g, 1050, 934)
  stand(g, 1064.85, 925.98, 0.65)
  const friend = b.guests[1]
  assert.match(g.prompt(), /Talk to Marcel/)
  g.lineEnd = 0
  step(g, 15, new Set(['KeyW', 'ShiftLeft']))
  assert.ok(distance(g.hero, friend.body) > 0.65 && distance(friend.home, friend.body) > 0.2)
  assert.ok(friend.body.panic > 0 && friend.moving)
  assert.match(g.dialogue, /Prosopul/)
  const guest = b.guests[25]
  stand(g, 1060.7, 926.4)
  g.panic(guest.home, 4)
  step(g, 70)
  assert.ok(guest.body.round && guest.rise === 1 && distance(guest.home, guest.body) > 1)
  step(g, 520)
  assert.ok(!guest.body.round && !guest.rise && distance(guest.home, guest.body) < 0.08)
  stand(g, 300, 300)
  for (const a of [...b.guests, ...b.athletes, ...b.balls, b.courtBall, ...b.dancers]) assert.ok(!a.body?.active)
})

test('Every guest, loose ball and piece of gear has a clear place to stand and select it with E', () => {
  const g = holiday(),
    b = g.life.beach
  const remaining = new Set([...b.guests, ...b.balls])
  for (const [id, joint] of g.space.scenery.joints) {
    if (id.startsWith('plaja:')) remaining.add({ home: joint.bases[0], body: joint.bases[0] })
  }
  assert.equal(remaining.size, 95 + 13 + 403)
  // Sample the real prompt, including neighbouring objects, occlusion,
  // priority of the summer events and the clearances of a standing person.
  function reachable(a) {
    for (const d of [1.22, 1.56, 0.92, 1.78, 2.1, 2.4, 0.74, 0.56]) {
      for (let i = 0; i < 20; i++) {
        const yaw = (Math.PI * i) / 10
        const p = { x: a.x + Math.sin(yaw) * d, z: a.z + Math.cos(yaw) * d, yaw }
        if (!g.space.fitsPerson(p, 0, g.hero)) continue
        g.hero.place(p)
        g.viewYaw = yaw
        const near = g.life.near
        if (near?.focus === a && g.prompt() === 'E|' + near.verb) return true
      }
    }
    return false
  }
  for (let z = 700; z < 1140; z += 36) {
    const center = { x: 1064, z }
    stand(g, center.x, z)
    for (const target of remaining) {
      if (distance(target.home, center) > 34) continue
      const { body: a } = target
      assert.ok(a?.active && reachable(a), a?.scenery?.id ?? JSON.stringify(target.home))
      remaining.delete(target)
    }
  }
  assert.equal(remaining.size, 0)
})

test('An arriving vehicle cannot pass through a beach crowd without a collision, falls and witnesses', () => {
  const g = holiday()
  const p = { x: 1064.13, z: 930.5, yaw: 0 }
  const friends = g.life.beach.guests.slice(0, 2)
  g.state.driving = true
  g.hero.active = false
  g.car.place(p)
  Object.assign(g.state.car, p)
  g.car.body.setLinearVelocity({ x: 0, y: -16 })
  step(g, 22)
  assert.ok(friends.some((v) => v.body.fall && distance(v.body, v.home) > 1))
  assert.ok(friends.every((v) => v.body.panic > 0))
  assert.ok(g.state.stars >= 2 && g.car.hp < 100)
})

test('Backing away from a defeated beachgoer never swaps in a standing or talking double', () => {
  const g = holiday()
  const guest = g.life.beach.guests[0]
  const a = guest.body
  g.action.shock(a, 0, 1, 120, 1, a)
  step(g, 50)
  for (const gap of [55, 85, 44, 4]) {
    stand(g, a.x, a.z + gap)
    assert.ok(a.active && guest.moving && a.down === 1 && a.hp === 0)
  }
  // The north end of the sand is still in view from outside the beach.
  const north = g.life.beach.guests.reduce((a, b) => (a.home.z < b.home.z ? a : b))
  stand(g, north.home.x, north.home.z + 4)
  north.body.injure(100)
  step(g, 50)
  stand(g, north.home.x, north.home.z - 78)
  assert.ok(north.body.active && north.moving && north.body.down === 1)
  stand(g, a.x, a.z + 125)
  assert.ok(!a.active)
})

test('A guest supplies live directions. Buying and sharing Brifcor costs one bottle and returns one empty', () => {
  const g = holiday(),
    l = g.life,
    p = g.pocket
  assert.match(stand(g, 1052.11, 921.4, 1.57), /Talk to Nela/)
  g.interact()
  assert.equal(l.panel, 'plaja')
  assert.equal(l.form.speaker, 'Nela')
  assert.match(l.form.text, /volei/)
  l.key('Digit1')
  assert.equal(g.waypoint, stations.beach)
  const before = p.lei
  assert.match(stand(g, 1078.752, 917.354, 2.356), /Cold Brifcor/)
  g.interact()
  l.key('Digit1')
  assert.equal(p.lei, before - 3)
  assert.equal(p.book.bag.fizz, 1)
  assert.match(stand(g, 1064.85, 925.98, 0.65), /Talk to Marcel/)
  g.hero.hp = g.state.health = 54
  g.interact()
  const share = l.form.choices.find((c) => c.title.includes('Brifcor'))
  share.select()
  assert.equal(p.book.bag.fizz, 0)
  assert.equal(p.book.empties, 1)
  assert.equal(g.state.health, 66)
  assert.equal(l.energy, g.time + 40)
  share.select()
  assert.equal(p.book.empties, 1)
  assert.equal(g.state.health, 66)
})

test('Working radios, bag tags, forecast, floats, rest stops and changing rooms reuse the normal ledger and map', () => {
  const g = holiday(),
    l = g.life,
    p = g.pocket
  assert.match(stand(g, 1060.913, 922.483), /Radio Vacanța/)
  const before = p.lei
  g.interact()
  l.key('Digit1')
  assert.equal(l.holiday.dedication, 1)
  assert.equal(p.lei, before - 1)
  assert.equal(p.book.requests, 1)
  assert.match(stand(g, 1063.772, 923.344, 0.785), /luggage tag/)
  g.interact()
  l.key('Digit1')
  assert.equal(g.waypoint, stations.lostKey)
  assert.match(stand(g, 1067.241, 929.517), /Almanah/)
  g.interact()
  l.key('Digit2')
  assert.equal(g.waypoint, stations.lakeClub)
  assert.match(stand(g, 1068.139, 928.238), /Colac/)
  g.interact()
  assert.equal(g.waypoint, stations.seaClub)
  for (const [x, z, yaw, kind] of [
    [1064, 923.12, 0, /Umbrelă/],
    [1064.802, 916.044, 0, /Șezlong/],
    [1071.5, 922.52, 0, /Saltea/],
    [1061.323, 909.934, 1.571, /Paravan/],
  ]) {
    assert.match(stand(g, x, z, yaw), kind)
    g.interact()
    assert.equal(l.energy, g.time + 20)
  }
  for (const [x, z, yaw] of [
    [1056.078, 921.341, 2.356],
    [1048.1, 908, 1.57],
  ]) {
    assert.match(stand(g, x, z, yaw), /Change your outfit/)
    g.interact()
    assert.equal(l.panel, 'wardrobe')
    l.close()
  }
  for (const [x, z, label, place] of [
    [1079.2, 929.9, /Find boat hire/, 'seaClub'],
    [1062.1, 841, /swimming trials/, 'seaClub'],
    [1042.2, 956, /Find the studio/, 'loudspeaker'],
  ]) {
    g.waypoint = null
    assert.match(stand(g, x, z), label)
    g.interact()
    assert.equal(g.waypoint, stations[place])
  }
})

test('Loose balls roll and bounce in view, make soft contact, and return after a swim', () => {
  const g = holiday(),
    b = g.life.beach
  assert.equal(b.balls.length, 13)
  assert.match(stand(g, 1053.526, 911.349, Math.PI / 2), /Kick the beach ball/)
  const ball = b.balls.find((v) => distance(v.home, g.hero) < 1.2),
    a = ball.body
  const stage = new T.Scene(),
    render = playground(stage),
    camera = new T.PerspectiveCamera()
  camera.position.set(g.hero.x, 1.7, g.hero.z)
  render(g, camera)
  const mesh = stage.getObjectByName('Mingi de plajă')
  const ring = stage.getObjectByName('Plajă · alegere')
  assert.ok(ring.visible && distance(ring.position, a) < 0.001)
  g.life.show('bag')
  render(g, camera)
  assert.ok(!ring.visible)
  g.life.close()
  assert.ok(mesh.count && mesh.geometry.getAttribute('color').array.every(Number.isFinite))
  g.events.length = 0
  g.interact()
  step(g, 5)
  assert.ok(b.kick.phase > 0 && b.kick.phase < 0.25 && a.speed === 0)
  step(g, 15)
  assert.ok(a.lift > 0.6 && a.x < ball.home.x - 2 && ball.spin > 4)
  assert.ok(g.events.some((e) => e.kind === 'serveBall'))
  render(g, camera)
  const at = new T.Matrix4()
  let found = false
  for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, at)
    const p = new T.Vector3().setFromMatrixPosition(at)
    if (distance(p, a) < 0.002 && Math.abs(p.y - a.lift - 0.289) < 0.001) found = true
  }
  assert.ok(found)
  step(g, 105)
  assert.equal(b.kick, undefined)
  assert.equal(a.lift, 0)
  assert.ok(g.events.some((e) => e.kind === 'sandBall'))
  const car = g.car
  g.impact({ a: car, b: a, at: g.hero, speed: 30 })
  assert.equal(car.hp, 100)
  assert.ok(ball.vertical > 0)
  a.place({ x: 1110, z: 911 })
  step(g, 140)
  assert.ok(!a.active)
  step(g, 160)
  assert.ok(a.active && distance(a, ball.home) < 0.1)
})

test('The idle team, court ball and dancers occupy real space, then yield to the timed events', () => {
  const g = holiday(),
    l = g.life,
    b = l.beach
  assert.match(stand(g, 1067, 878), /Join Dana/)
  assert.ok(b.athletes.every((v) => v.body.active && !g.space.fitsPerson(v.body, 0)))
  assert.ok(b.courtBall.body.active && !g.space.fitsPerson(b.courtBall.body, 0))
  g.interact()
  l.key('Digit1')
  assert.ok(l.holiday.match)
  l.holiday.key('Escape')
  l.setClock(19)
  assert.match(stand(g, 1018, 781), /Disco Ring/)
  assert.equal(b.dancers.filter((v) => v.body?.active).length, 10)
  g.interact()
  l.key('Digit1')
  assert.ok(l.holiday.disc)
  l.holiday.key('Escape')
  l.setClock(7)
  step(g)
  assert.ok(b.dancers.every((v) => !v.body?.active))
})

test('A traffic probe sees the opened door of a parked seaside Dacia and clears once the driver is seated', () => {
  const space = new Physics()
  const car = space.actor('car', coast.car, 0, routes.sea.style)
  const lane = (side) => ({ x: coast.car.x + side * 2.5, y: 0.63 })
  for (const entry of [-1, 1]) {
    const probe = (side) =>
      space.trace({ ...lane(side), z: 955 }, { ...lane(side), z: 940 }, 0, () => false, 1.06).actor
    assert.equal(probe(entry), null)
    car.protectDoor(entry)
    assert.equal(probe(entry), car)
    assert.equal(probe(-entry), null)
    car.protectDoor(0)
    assert.equal(probe(entry), null)
  }
})
