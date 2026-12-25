import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { pull } from '../src/dynamics/pull.ts'
import { Simulation } from '../src/simulation.ts'
import { dutyPose, servicePistol } from '../src/models/militia/sidearm.ts'

const dt = 1 / 60
const noop = () => {}

function street(stars = 4, driving = false) {
  const g = new Simulation([], noop, noop)
  const patrol = g.traffic
  const fire = patrol.sidearms
  const target = driving ? g.car : g.hero
  g.state.driving = driving
  g.hero.active = !driving
  target.place({ x: 256, z: 47, yaw: Math.PI })
  g.state.stars = stars
  const officer = patrol.patrols[0]
  officer.reset({ x: 256, z: 60, yaw: 0 })
  patrol.pursuers.push(officer)
  function tick(frames = 1) {
    for (let i = 0; i < frames; i++) {
      g.time += dt
      fire.update(g, dt)
    }
  }
  function commit() {
    for (let i = 0; i < 90 && !fire.aim?.committed; i++) tick()
    assert.ok(fire.aim?.committed)
  }
  const cue = (kind) => g.events.filter((e) => e.type === 'action' && e.kind === kind)
  return { g, target, patrol, fire, officer, tick, commit, cue }
}

test('A visible pistol draws once, fixes its sights and kicks back before lowering', () => {
  const { g, fire, officer, target, tick, commit, cue } = street(3)
  tick()
  assert.equal(fire.aim.officer, officer)
  assert.equal(cue('patrolAim').length, 1)
  assert.ok(dutyPose(officer, fire, g.time).raise < 0.01)
  commit()
  assert.ok(g.time > 0.88 && fire.progress < 1)
  assert.equal(dutyPose(officer, fire, g.time).raise, 1)
  assert.equal(target.hp, 100)
  tick(15)
  assert.equal(fire.aim, undefined)
  assert.equal(cue('patrolFire').length, 1)
  assert.equal(fire.shot.end.actor, target)
  assert.equal(g.state.health, 82)
  assert.equal(target.hp, g.state.health)
  assert.ok(dutyPose(officer, fire, g.time).flash > 0.7)
  tick(3)
  assert.ok(dutyPose(officer, fire, g.time).kick > 0.75)
  tick(23)
  assert.equal(fire.shot, undefined)
  assert.equal(dutyPose(officer, fire, g.time).raise, 0)
})

test('Rising heat shortens the warning and recovery without letting the squad volley', () => {
  for (const [stars, shots] of [
    [1, 0],
    [2, 2],
    [5, 3],
  ]) {
    const { fire, officer, patrol, target, tick, cue } = street(stars)
    for (let i = 1; i < 4; i++) {
      const other = patrol.patrols[i]
      other.reset({ x: officer.x + i * 2, z: officer.z - 1, yaw: 0 })
      patrol.pursuers.push(other)
    }
    tick(42)
    assert.equal(target.hp, 100)
    assert.equal(!!fire.aim, stars > 1)
    tick(60 * 6 - 42)
    assert.equal(cue('patrolFire').length, shots)
    assert.equal(target.hp, 100 - shots * (6 + stars * 4))
  }
})

test('A wall, a tall car or a person stops the draw. A crossing pedestrian is never hit', () => {
  for (const kind of ['wall', 'van', 'walker', 'inspector']) {
    const { g, fire, target, tick, cue } = street()
    const pose = { x: 256, z: 54, yaw: 0 }
    const cover = kind === 'wall' ? g.space.wall({ ...pose, w: 4, d: 0.53, height: 2 }) : g.space.actor(kind, pose)
    tick(80)
    assert.equal(fire.aim, undefined)
    assert.equal(cue('patrolAim').length, 0)
    cover.active = false
    tick(23)
    assert.ok(fire.aim)
    cover.active = true
    tick()
    assert.equal(fire.aim, undefined)
    assert.equal(target.hp, 100)
  }
  const { g, target, tick, commit, cue } = street()
  commit()
  const bystander = g.space.actor('walker', { x: 256, z: 54, yaw: 0 })
  tick(21)
  assert.equal(cue('patrolFire').length, 0)
  assert.equal(bystander.hp, 100)
  assert.equal(target.hp, 100)
})

test('A late wall catches the round. Lateral movement and a timed dodge work, a fist guard does not', () => {
  for (const defence of ['cover', 'sidestep', 'dodge', 'guard']) {
    const { g, fire, target, tick, commit, cue } = street()
    commit()
    if (defence === 'cover') g.space.wall({ x: 256, z: 54, w: 4, d: 0.53, height: 2 })
    if (defence === 'sidestep') target.place({ x: 257.1, z: 47 })
    if (defence === 'dodge') g.action.dodge = 0.44
    if (defence === 'guard') g.action.block(true)
    tick(21)
    assert.equal(cue('patrolFire').length, 1)
    assert.equal(target.hp, defence === 'guard' ? 78 : 100, defence)
    assert.equal(fire.shot.spark, defence === 'cover')
    if (defence === 'cover') {
      assert.equal(cue('patrolImpact').length, 1)
      assert.ok(fire.shot.end.z > 54)
    }
    if (defence === 'dodge') assert.equal(g.action.feedback.result, 'Dodge')
  }
})

test('Changing floor, a transfer, recovery, loss of contact or a stunned officer cancels a committed shot', () => {
  for (const interrupt of [
    ({ g }) => (g.grace = 1),
    ({ target }) => (target.floor = 1),
    ({ target }) => (target.fallen = 1),
    ({ g }) => (g.transfer = {}),
    ({ g }) => (g.night.result = {}),
    ({ g }) => (g.state.stars = 1),
    ({ officer }) => (officer.stunned = 1),
    ({ officer }) => (officer.hp = 0),
    ({ officer }) => (officer.active = false),
    ({ patrol }) => (patrol.dispatch.searching = true),
    ({ patrol }) => patrol.reset(),
    ({ target }) => target.place({ x: 256, z: 12 }),
  ]) {
    const ctx = street()
    ctx.commit()
    interrupt(ctx)
    ctx.tick(21)
    assert.equal(ctx.fire.aim, undefined)
    assert.equal(ctx.cue('patrolFire').length, 0)
    assert.equal(ctx.target.hp, 100)
  }
})

test('A Pulse hit knocks a raised weapon off target before it fires', () => {
  const { g, target, officer, tick, commit, cue } = street(3)
  commit()
  g.viewYaw = Math.PI
  g.pitch = 0.02
  g.action.equip(1)
  g.action.attack()
  assert.ok(officer.stunned && officer.hp < 100)
  tick(20)
  assert.equal(cue('patrolFire').length, 0)
  assert.equal(target.hp, 100)
})

test('At three stars a stationary car takes a panel hit. A driver moving out of the sight line escapes', () => {
  for (const stars of [2, 3, 5]) {
    const { g, target, tick, cue } = street(stars, true)
    tick(90)
    const damage = stars >= 3 ? 3 + stars : 0
    assert.equal(cue('patrolFire').length, Number(stars >= 3))
    assert.equal(cue('patrolImpact').length, Number(stars >= 3))
    assert.equal(target.hp, 100 - damage)
    assert.equal(target.damage.front > 0, stars >= 3)
    assert.equal(g.state.integrity, target.hp)
    assert.equal(g.hero.hp, 100)
  }
  const { target, commit, tick, cue } = street(5, true)
  commit()
  target.place({ x: 260, z: 47 })
  tick(20)
  assert.equal(cue('patrolFire').length, 1)
  assert.equal(target.hp, 100)
})

test('Live dispatch holds one inspector on the sights and resumes the chase after the shot', () => {
  const { g, fire, officer, target } = street(3)
  const keys = new Set()
  const run = (n) => {
    for (let i = 0; i < n; i++) g.step(keys, dt)
  }
  run(5)
  assert.equal(fire.aim?.officer, officer)
  const start = officer.z
  run(45)
  assert.ok(Math.abs(start - officer.z) < 0.02)
  run(24)
  assert.ok(fire.shot?.officer === officer && target.hp < 100)
  run(18)
  assert.ok(officer.z < start - 0.8)
})

test('A real dodge at the cue or 180 ms later avoids a five-star shot, even along its line', () => {
  for (const reaction of [0, 11]) {
    const { g, target, fire } = street(5)
    const keys = new Set()
    for (let i = 0; i < 80 && !fire.aim?.committed; i++) g.step(keys, dt)
    assert.ok(fire.aim?.committed)
    for (let i = 0; i < reaction; i++) g.step(keys, dt)
    g.action.evade(keys)
    for (let i = 0; i < 20 && !fire.shot; i++) g.step(keys, dt)
    assert.ok(fire.shot)
    assert.equal(target.hp, 100)
    assert.equal(g.action.feedback.result, 'Dodge')
  }
})

test('A clean getaway at speed breaks a distant lock, slowing at a roadblock is dangerous', () => {
  const { fire, target, officer, tick, cue } = street(5, true)
  target.place({ x: officer.x, z: officer.z - 24 })
  tick(32)
  assert.ok(fire.aim)
  target.body.setLinearVelocity({ x: 0, y: -10 })
  tick(60)
  assert.equal(fire.aim, undefined)
  assert.equal(cue('patrolFire').length, 0)
  target.body.setLinearVelocity({ x: 0, y: 0 })
  tick(60)
  assert.equal(target.hp, 92)
})

test('A flat pedal from a standstill breaks a distant five-star lock, a crawl at the same speed does not', () => {
  for (const crawl of [false, true]) {
    const { fire, target, officer, tick, cue } = street(5, true)
    let gap = 22,
      speed = crawl ? 2.6 : 0
    for (let i = 0; i < 60; i++) {
      if (!crawl) speed += pull(target.style, speed) * dt
      gap += speed * dt
      target.place({ x: officer.x, z: officer.z - gap })
      target.body.setLinearVelocity({ x: 0, y: -speed })
      tick()
      if (!i) assert.ok(fire.aim)
    }
    assert.ok(speed < 4 && gap < 26)
    assert.equal(cue('patrolFire').length, Number(crawl))
    assert.equal(target.hp, crawl ? 92 : 100)
  }
})

test('Sidearms share geometry, have independent flashes and stay hidden during a knockdown', () => {
  const a = servicePistol(new T.Bone()),
    b = servicePistol(new T.Bone())
  assert.equal(a.mesh.geometry, b.mesh.geometry)
  assert.notEqual(a.flash.material, b.flash.material)
  const shape = a.mesh.geometry
  shape.computeBoundingBox()
  assert.ok(shape.index.count < 2700)
  assert.ok(shape.boundingBox.min.z < -0.18)
  assert.ok(shape.boundingBox.min.y < -0.07 && shape.boundingBox.max.y > 0.09)
  const { officer, fire } = street()
  officer.fallen = 1.8
  assert.equal(dutyPose(officer, fire, 0), undefined)
})
