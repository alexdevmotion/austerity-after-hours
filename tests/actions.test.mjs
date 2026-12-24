import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Simulation } from '../src/simulation.ts'
import { cellSize, rechargeTime } from '../src/action.ts'
import { distance, forward, garage, local, start } from '../src/world.ts'
import { doorPoint } from '../src/motor.ts'
import { houseWalls } from '../src/obstacles.ts'

const pose = (x, z, yaw = 0) => ({ x, z, yaw })
function play(blocks = []) {
  const saves = [],
    cues = []
  const g = new Simulation(
    blocks,
    (c) => cues.push(c),
    (s) => saves.push(JSON.parse(JSON.stringify(s))),
    false
  )
  const s = g.state,
    a = g.action
  const frames = (n, ...codes) => {
    const keys = new Set(codes)
    for (let i = 0; i < n; i++) g.step(keys, 1 / 60)
  }
  g.pitch = g.viewYaw = 0
  g.hero.place(pose(0, 0))
  frames(1)
  return { g, s, a, frames, saves, cues }
}

test('A moving jump clears low barriers but not people, full-height walls or closed doors', () => {
  for (const height of [0.74, 2.1]) {
    const { g, a, frames } = play([{ x: 0, z: -3, w: 5, d: 0.42, height }])
    frames(8, 'KeyW', 'ShiftLeft')
    a.jump()
    frames(17, 'KeyW', 'ShiftLeft')
    const speed = a.heightSpeed
    a.jump()
    assert.equal(a.heightSpeed, speed, 'no mid-air reset')
    frames(7, 'KeyW', 'ShiftLeft')
    assert.ok(g.hero.lift > 1.07 && g.hero.lift < 1.17)
    frames(30, 'KeyW', 'ShiftLeft')
    assert.equal(g.hero.lift, 0)
    assert.equal(a.airborne, false)
    if (height < 1) assert.ok(g.hero.z < -5)
    else assert.ok(g.hero.z > -2.46)
    assert.deepEqual(
      g.events.filter((e) => e.type === 'action').map((e) => e.kind),
      ['jump', 'land']
    )
  }
  const { g, a, frames } = play()
  const b = g.space.actor('walker', pose(0, -2.8))
  a.jump()
  for (let i = 0; i < 56; i++) {
    b.walk(Math.PI, 1, 1 / 60)
    frames(1, 'KeyW', 'ShiftLeft')
    assert.ok(g.hero.z - b.z > 0.7)
  }
})
test('Land on cover, then walk off and return to the street', () => {
  const { g, a, frames } = play([{ x: 0, z: -2.2, w: 4, d: 2.4, height: 0.87 }])
  a.jump()
  frames(42, 'KeyW')
  frames(21)
  assert.equal(a.airborne, false)
  assert.equal(g.hero.lift, 0.87)
  frames(60, 'KeyW')
  assert.equal(g.hero.lift, 0)
  assert.ok(g.hero.z < -4.5)
})
test('Punch contact follows the swing, pushes one opponent, and respects solid cover', () => {
  for (const obstruction of [false, true]) {
    const { g, a, frames } = play(obstruction ? [{ x: 0, z: -0.69, w: 1, d: 0.08, height: 2 }] : [])
    const actor = g.space.actor('inspector', pose(0, -1.23))
    const witness = g.space.actor('walker', pose(0.04, 1.3))
    a.attack()
    frames(7)
    assert.equal(actor.hp, 100)
    frames(8)
    assert.equal(witness.hp, 100)
    if (obstruction) {
      assert.equal(actor.hp, 100)
      assert.equal(g.state.stars, 0)
    } else {
      assert.equal(actor.hp, 55)
      assert.ok(actor.z < -1.23)
      assert.ok(actor.stunned > 0 && actor.reaction > 0 && a.hitConfirm > 0)
      assert.equal(g.state.stars, 3)
      assert.ok(witness.panic > 0)
    }
  }
})
test('Pulse stops at the nearest occupant and a defeated inspector stays down', () => {
  const { g, a, frames } = play()
  const actor = g.space.actor('inspector', pose(0, -8)),
    bystander = g.space.actor('walker', pose(0, -14))
  a.toggle()
  a.attack()
  a.attack()
  assert.equal(a.ammo, cellSize - 1)
  assert.equal(actor.hp, 43)
  assert.equal(bystander.hp, 100)
  assert.ok(a.hitConfirm > 0)
  frames(15)
  a.attack()
  assert.equal(actor.hp, 0)
  assert.equal(bystander.hp, 100)
  frames(35)
  assert.equal(actor.down, 1)
  const where = pose(actor.x, actor.z, actor.yaw)
  frames(900)
  assert.equal(actor.down, 1)
  assert.equal(actor.hp, 0)
  assert.deepEqual(pose(actor.x, actor.z, actor.yaw), where)
  assert.ok(!a.sight.toggle(g))
})
test('A defeated civilian cannot be hit again or redirect a discharge, even before the fall finishes', () => {
  const { g, a, frames } = play()
  const actor = g.space.actor('walker', pose(0, -4))
  const behind = g.space.actor('walker', pose(0, -9))
  a.shock(actor, 0, -1, 100, 4, actor)
  g.heat(0)
  a.hitConfirm = 0
  const speed = actor.speed
  a.shock(actor, 0, -1, 100, 4, actor)
  assert.equal(actor.speed, speed)
  assert.equal(a.hitConfirm, 0)
  assert.equal(g.state.stars, 0)
  a.toggle()
  a.attack()
  assert.equal(behind.hp, 43)
  frames(720)
  assert.equal(actor.hp, 0)
  assert.equal(actor.down, 1)
  assert.equal(actor.speed, 0)
  assert.ok(g.space.fitsPerson(actor, 0))
  actor.walk(0, 3.2, 1 / 60)
  assert.equal(actor.speed, 0)
})
test('Essential contacts can be staggered without a false death or blocking the story', () => {
  const { g, a, frames } = play()
  const mara = g.cast[0]
  a.shock(mara, 0, -1, 128, 3, mara)
  assert.ok(mara.stunned > 0 && mara.hp > 0)
  frames(24)
  assert.equal(mara.down, 0)
  frames(180)
  assert.ok(mara.active && mara.hp > 0 && !mara.stunned)
})
test('A shoulder camera above a corner cannot shoot through the wall', () => {
  const { g, a } = play([{ x: 0, z: -0.52, w: 0.48, d: 0.19, height: 3 }])
  const actor = g.space.actor('walker', pose(0.63, -5))
  a.camera = { x: 0.63, y: 1.55, z: 1.84 }
  a.holdAim = true
  a.attack()
  assert.equal(actor.hp, 100)
  const beam = g.events.find((e) => e.type === 'beam')
  assert.ok(beam.hit && beam.end.z > -0.52)
  assert.equal(a.hitConfirm, 0)
})
test('Holding fire spends one cell, recharges, then stops when released', () => {
  const { a, g, frames } = play()
  a.holdAim = a.firing = true
  frames(157)
  assert.equal(a.ammo, 0)
  assert.ok(a.reload > 1.2)
  assert.equal(g.events.filter((e) => e.type === 'beam').length, cellSize)
  a.clear()
  frames(Math.ceil(rechargeTime * 60))
  assert.equal(a.ammo, cellSize)
  assert.equal(a.reload, 0)
  assert.equal(a.aiming, false)
  assert.equal(g.events.filter((e) => e.kind === 'charge').length, 1)
})
test('The door opens before seating, the actual occupant exits on the available side', () => {
  for (const side of [-1, 1]) {
    const { g, s, frames, a, cues } = play()
    g.car.place(pose(0, 0, 0.68))
    g.hero.place(doorPoint(g.car, side))
    frames(2)
    g.vehicle()
    assert.equal(g.transfer?.side, side)
    frames(26, 'ArrowUp')
    assert.ok(g.transfer?.opening * side > 0.9)
    assert.ok(g.transfer?.seat > 0 && g.transfer?.seat < 1)
    assert.ok(!s.driving && !g.hero.active)
    a.jump()
    a.attack()
    assert.ok(!a.airborne && !a.punch)
    assert.ok(g.car.speed < 0.01)
    frames(50)
    assert.ok(s.driving && !g.hero.active)
    assert.ok(!g.transfer)
    // Nobody steps out at 30 km/h.
    const rolling = forward(g.car.yaw, 8.4)
    g.car.body.setLinearVelocity({ x: rolling.x, y: rolling.z })
    frames(1, 'ArrowUp')
    g.vehicle()
    assert.ok(!g.transfer)
    frames(230, 'Space')
    const p = local(g.car, -side * 1.52, 0)
    g.space.wall({ ...p, w: 0.4, d: 0.4 })
    g.vehicle()
    assert.equal(g.transfer?.side, side)
    frames(75)
    assert.ok(g.hero.active && !s.driving)
    assert.ok(g.space.fitsPerson(g.hero, 0, g.hero))
    assert.ok(distance(g.hero, doorPoint(g.car, side)) < 0.035)
    assert.deepEqual(cues, ['enter', 'exit'])
    assert.deepEqual(
      g.events.filter((e) => e.kind?.startsWith('door')).map((e) => e.kind),
      ['doorOpen', 'doorShut', 'doorOpen', 'doorShut']
    )
  }
})
test('Exit aborts if the gap becomes occupied while a door is opening', () => {
  const { g, s, frames } = play()
  g.hero.active = false
  s.driving = true
  g.vehicle()
  const p = doorPoint(g.car, g.transfer.side)
  frames(18)
  g.space.actor('walker', { ...p, yaw: 0 })
  frames(56)
  assert.ok(s.driving && !g.hero.active)
  assert.match(g.toast, /blocked/i)
})
test('Repair stops on release, restores all damage and remains fixed after save/load', () => {
  const { g, s, frames, saves } = play()
  g.hero.active = false
  s.driving = true
  g.car.hp = s.integrity = 0
  Object.assign(s.damage, { front: 0.92, rear: 0.45, right: 1, left: 0.2 })
  frames(53, 'ArrowUp')
  assert.equal(g.car.speed, 0)
  frames(125, 'KeyT')
  assert.ok(g.repair > 0.7)
  frames(3)
  assert.equal(g.repair, 0)
  frames(151, 'KeyT')
  assert.equal(g.car.hp, 100)
  assert.deepEqual(s.damage, { front: 0, right: 0, left: 0, rear: 0 })
  assert.equal(saves.at(-1).integrity, 100)
  frames(110, 'ArrowUp')
  assert.ok(g.car.speed > 4)
  g.load(JSON.stringify(saves.at(-1)))
  assert.equal(g.state.integrity, 100)
  assert.equal(g.car.damage, g.state.damage)
})
test('A pulse hit on the Dacia persists its actual directional condition', () => {
  const { g, s, a, frames } = play()
  g.car.place(pose(0, -6))
  frames(1)
  a.holdAim = true
  a.attack()
  assert.ok(g.car.hp < 100 && s.damage.rear > 0)
  assert.equal(g.car.hp, s.integrity)
  const condition = g.car.hp
  g.load(JSON.stringify(s))
  assert.equal(g.car.hp, condition)
  assert.ok(g.state.damage.rear > 0 && g.state.damage.front === 0)
})
test('Damage feedback, knockdown and crew recovery preserve the active story', () => {
  const { g, s, a, frames } = play()
  s.stage = 'alex'
  a.hurt(62, pose(-1, 0))
  a.hurt(65, pose(-1, 0))
  assert.equal(g.hero.hp, 38, 'grace interval between hits')
  frames(61)
  a.hurt(45, pose(-1, 0))
  frames(44)
  assert.ok(g.hero.down > 0.95)
  frames(115)
  assert.equal(g.hero.hp, 100)
  assert.equal(g.hero.down, 0)
  assert.equal(s.stage, 'alex')
  assert.ok(g.grace > 6)
})
test('Initial cast and parked car are collision-free, older saves migrate damage', () => {
  const { g } = play(houseWalls)
  g.load(null)
  for (const a of g.cast) assert.ok(g.space.canSpawn(a, a))
  assert.ok(distance(g.car, garage) < 1e-5)
  assert.ok(distance(g.hero, start) < 1e-5)
  const snapshot = { ...g.state, integrity: 46, stage: 'evade' }
  delete snapshot.damage
  g.load(JSON.stringify(snapshot))
  assert.equal(g.car.hp, 46)
  assert.equal(g.car.damage.front, 0.54)
  assert.equal(g.state.stage, 'evade')
})

test('Open doors stop walkers throughout the transfer and a moving impact cancels exit', () => {
  const { g, s, frames } = play()
  g.hero.active = false
  s.driving = true
  g.vehicle()
  const t = g.transfer
  const p = doorPoint(g.car, t.side)
  frames(18)
  const walker = g.space.actor('walker', pose(p.x, g.car.z - 1.7))
  walker.body.setLinearVelocity({ x: 0, y: 4.7 })
  for (let i = 0; i < 55; i++) {
    frames(1)
    if (g.transfer) assert.ok(distance(walker, t.pose(g.car)) > 0.7)
  }
  assert.equal(s.driving, false)
  assert.equal(g.car.body.getFixtureList().getNext(), null)
  walker.active = false
  g.vehicle()
  frames(80)
  assert.ok(s.driving)
  g.vehicle()
  frames(49)
  const van = g.space.actor('van', pose(g.car.x, g.car.z + 9))
  van.body.setLinearVelocity({ x: 0, y: -34 })
  frames(22)
  assert.ok(!g.transfer)
  assert.ok(s.driving && !g.hero.active && g.car.speed > 18)
  // The struck tail is folded into several pieces. None of them is a door.
  assert.equal(g.car.openDoor, null)
  for (let f = g.car.body.getFixtureList(); f; f = f.getNext())
    for (const v of f.getShape().m_vertices) assert.ok(Math.abs(v.x) < g.car.w / 2 + 0.01)
})

test('Car recovery reserves the entire door sweep at the new location', () => {
  const walls = [-1, 1].flatMap((sign) => [
    { x: 5.7 + sign * 1.52, z: 29.24, w: 0.28, d: 0.3 },
    { x: 5.7, z: 30 + sign * 2.35, w: 1.55, d: 0.1 },
  ])
  const { g, s, frames } = play(walls)
  g.hero.active = false
  s.driving = true
  g.car.place(pose(5.7, 30))
  g.car.hp = s.integrity = 65
  frames(1)
  g.vehicle()
  assert.ok(!g.transfer)
  assert.match(g.toast, /obstructed/)
  g.callCar()
  g.vehicle()
  frames(80)
  assert.equal(s.driving, false)
  assert.ok(g.hero.active)
  assert.equal(s.integrity, 65)
})

test('Touching the front corner still leaves a physical walking route to the door', () => {
  const { g, s, frames } = play()
  g.car.place(pose(0, 0))
  g.hero.place(pose(-1.17, -2.47))
  frames(1)
  g.vehicle()
  assert.ok(g.transfer)
  frames(188)
  assert.ok(s.driving)
})

test('Clipping a cone just before a wall does not mask a high-speed impact', () => {
  for (const kind of ['cone', 'walker', 'fence']) {
    const { g, s, frames } = play([{ x: 0, z: 0, w: 8, d: 0.24, kind: 'concrete' }])
    g.hero.active = false
    s.driving = true
    g.car.place(pose(0, 12))
    g.space.actor(kind, pose(kind === 'walker' ? 1.126 : 1.04, 6.1))
    g.car.body.setLinearVelocity({ x: 0, y: -35 })
    frames(60, 'ArrowUp')
    assert.ok(g.events.find((e) => e.type === 'impact' && e.kind === 'concrete' && e.speed > 30))
    assert.ok(s.integrity < 45 && s.damage.front > 0.9)
    assert.equal(s.integrity, g.car.hp)
  }
})

test('A fast ram saves the dent and clears the pursuit in the lift checkpoint', () => {
  const { g, s, saves, frames } = play(houseWalls)
  g.hero.active = false
  s.driving = true
  s.stage = 'gate'
  s.stars = 5
  g.syncStory()
  g.car.place(pose(-295, 226, -Math.PI / 2))
  g.car.body.setLinearVelocity({ x: 23, y: 0 })
  for (let i = 0; i < 120 && s.stage === 'gate'; i++) frames(1, 'ArrowUp')
  assert.equal(s.stage, 'lift')
  assert.equal(s.stars, 0)
  assert.ok(s.integrity < 80)
  assert.deepEqual(saves.at(-1), s)
})
