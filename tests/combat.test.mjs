import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Simulation } from '../src/simulation.ts'
import { devices, weapons } from '../src/combat/arsenal.ts'
import { bearing, nearestTarget } from '../src/combat/footwork.ts'
import { angle, distance } from '../src/world.ts'

function arena(walls = []) {
  const feats = []
  const g = new Simulation(
    walls,
    () => {},
    () => {}
  )
  g.hero.place({ x: 0, z: 0, yaw: 0 })
  g.viewYaw = g.pitch = 0
  g.onFeat = (id) => feats.push(id)
  const step = (frames = 1, keys = new Set()) => {
    for (let i = 0; i < frames; i++) g.step(keys, 1 / 60)
  }
  const actor = (x, z, kind = 'inspector') => g.space.actor(kind, { x, z, yaw: Math.PI })
  step()
  return { g, step, feat: feats, actor, a: g.action }
}

test('Holding guard through a dodge, jump or stagger raises it on recovery without a free parry', () => {
  for (const kind of ['dodge', 'jump', 'stagger']) {
    const { g, a, actor, step } = arena()
    if (kind === 'dodge') a.evade(new Set(['KeyD']))
    else if (kind === 'jump') a.jump()
    else a.hurt(10, { x: 0, z: -2 })
    step(4)
    a.block(true)
    step(2)
    assert.equal(a.guard, 0)
    step(60)
    assert.equal(a.guard, 1, kind)
    const foe = actor(g.hero.x, g.hero.z - 1.19)
    g.hero.yaw = 0
    a.defend(20, foe)
    assert.equal(a.feedback.result, 'Block')
    a.block(false)
    step(9)
    assert.equal(a.guard, 0)
  }
})

test('Releasing guard before landing or resetting the controls clears the request', () => {
  for (const off of ['release', 'clear']) {
    const { a, step } = arena()
    a.jump()
    step(4)
    a.block(true)
    step(3)
    if (off === 'release') a.block(false)
    else a.clear()
    step(64)
    assert.equal(a.airborne, false)
    assert.equal(a.guard, 0)
  }
})

test('Pressing guard early in the dodge gives a block on its first free frame', () => {
  const { g, a, actor, step } = arena()
  a.evade(new Set(['KeyD']))
  step(3)
  a.block(true)
  step(19)
  assert.ok(a.guard > 0)
  const foe = actor(g.hero.x, g.hero.z - 1.28)
  a.defend(20, foe)
  assert.equal(a.feedback.result, 'Block')
})

test('An explicit mark keeps fists facing the opponent while backing away or circling', () => {
  const { a, g, actor, step } = arena()
  const p = actor(0.24, 2.4)
  assert.ok(a.sight.toggle(g))
  assert.equal(a.sight.marked, p)
  step(46)
  for (const key of ['KeyS', 'KeyA', 'KeyD']) {
    step(12, new Set([key]))
    assert.ok(Math.abs(angle(g.hero.yaw - bearing(g.hero, p))) < 0.08)
    assert.ok(g.hero.speed < 3)
    if (key === 'KeyS') assert.ok(distance(g.hero, p) > 2.7)
  }
  assert.ok(a.sight.toggle(g))
  assert.equal(a.sight.marked, null)
  assert.ok(!a.fighting)
})

test('Fists cannot strike a rear opponent in first person until the camera has turned', () => {
  const { a, g, actor, step } = arena()
  g.firstPerson = true
  const p = actor(0.04, 1.4)
  a.press()
  step(30)
  a.firing = false
  assert.equal(p.hp, 100)
  assert.ok(Math.abs(angle(g.hero.yaw)) < 0.04)
  assert.ok(Math.abs(angle(g.viewYaw)) < 0.04)
  a.sight.toggle(g)
  step(48)
  assert.ok(Math.abs(angle(g.viewYaw - bearing(g.hero, p))) < 0.03)
  a.attack()
  step(20)
  assert.ok(p.hp < 100)
})

test('A marked inspector survives weapon changes and can be engaged in either order', () => {
  for (const before of [true, false]) {
    const { a, g, actor, step } = arena()
    g.firstPerson = true
    const p = actor(0.42, 6.1)
    if (before) a.sight.toggle(g)
    a.equip(1)
    if (!before) a.sight.toggle(g)
    a.cycle(1)
    a.cycle(-1)
    assert.equal(a.sight.marked, p)
    step(47)
    a.press()
    a.firing = false
    assert.equal(p.hp, 100 - devices.pulse.strength)
    a.equip(0)
    assert.equal(a.sight.marked, p)
    a.clear()
    assert.equal(a.sight.marked, null)
  }
})

test('Occlusion, manual look and sprint override lock. Pedestrians never qualify.', () => {
  const { a, g, actor, step } = arena([{ x: 0, z: -2, w: 12, d: 0.4, yaw: 0, height: 3 }])
  actor(0, -5)
  actor(-1, -1, 'walker')
  assert.equal(a.sight.toggle(g), false)
  const p = actor(2, 2)
  for (const key of ['ArrowRight', 'ArrowDown', 'ShiftRight', 'ShiftLeft']) {
    assert.ok(a.sight.toggle(g))
    assert.equal(a.sight.marked, p)
    step(1, new Set([key]))
    assert.equal(a.sight.marked, null)
  }
  a.sight.toggle(g)
  p.place({ x: 1, z: -5, yaw: 0 })
  step()
  assert.equal(a.sight.marked, null)
})

test('The muzzle tracks a shortened shoulder against a wall at close range', () => {
  const { a, g, actor, step } = arena()
  const p = actor(0, -2.47)
  a.equip(1)
  a.sight.toggle(g)
  for (const offset of [0.63, 0.301, 0.51]) {
    for (let i = 0; i < 48; i++) {
      const { x, z } = g.hero,
        c = Math.cos(g.viewYaw),
        s = Math.sin(g.viewYaw)
      const eye = { x: x + c * offset + s * 0.28, z: z - s * offset + c * 0.28 }
      a.sight.shoulder(g, eye)
      step()
    }
    const lateral = distance(g.hero, p) * Math.sin(g.viewYaw - bearing(g.hero, p))
    assert.ok(Math.abs(lateral - offset) < 0.003)
  }
})

test('A guarded attack takes chip damage, a timed guard opens a counter and a rear strike bypasses the guard', () => {
  for (const kind of ['guard', 'parry', 'rear']) {
    const { g, a, feat, actor, step } = arena()
    const npc = actor(0, kind === 'rear' ? 1.13 : -1.13)
    a.block(true)
    if (kind === 'guard') step(19)
    a.defend(20, npc)
    if (kind === 'parry') {
      assert.equal(g.hero.hp, 100)
      assert.ok(npc.stunned > 1 && a.riposte)
      assert.equal(a.feedback.result, 'Parry')
      assert.deepEqual(feat, ['parry'])
      a.attack()
      step(14)
      assert.equal(a.feedback.result, 'Counter')
      assert.equal(a.riposte, false)
      assert.equal(npc.hp, 1)
    } else {
      assert.equal(g.hero.hp, kind === 'rear' ? 80 : 96)
      assert.ok(!a.riposte)
      assert.deepEqual(feat, [])
    }
  }
})

test('Evasion is directional, brief and cannot be chained without a recovery window', () => {
  const { a, g, actor, step } = arena()
  const npc = actor(0, -1.34)
  a.evade(new Set(['KeyD']))
  step(6)
  assert.ok(a.evading && g.hero.x > 0.3)
  a.defend(20, npc)
  assert.equal(g.hero.hp, 100)
  assert.equal(a.feedback.result, 'Dodge')
  step(18)
  a.evade(new Set())
  assert.equal(a.dodge, 0)
  a.defend(20, npc)
  assert.equal(g.hero.hp, 80)
  step(21)
  a.evade(new Set())
  assert.ok(a.dodge)
})

test('Hostile priority, floor and reach keep a buffered combo on one opponent', () => {
  const { g, a, actor, step, feat } = arena()
  const citizen = actor(0.35, -1.12, 'walker')
  const foe = actor(-0.68, -1.47)
  assert.equal(nearestTarget(g, 3), foe)
  foe.hp = 140
  a.attack()
  for (let i = 0; i < 55; i++) {
    if (i === 14 || i === 38) a.attack()
    step()
  }
  assert.equal(foe.hp, 0)
  assert.ok(foe.fallen > 0)
  assert.equal(citizen.hp, 100)
  assert.ok(feat.includes('combo'))
  assert.equal(a.combo, 3)
  assert.equal(a.feedback.result, 'Finish')
  assert.equal(g.state.stars, 3)
})

test('All three slots recharge independently, changing equipment cancels held fire, and wheel wraps', () => {
  const { g, a, step } = arena()
  a.cycle(-1)
  assert.equal(a.weapon, 'arc')
  a.cycle(1)
  assert.equal(a.slot, 0)
  for (const [i, id] of weapons.entries()) {
    a.equip(i + 1)
    a.press()
    assert.equal(a.ammo, devices[id].cells - 1)
    a.charge()
    assert.equal(a.reload, devices[id].recharge)
    a.equip(0)
    assert.equal(a.firing, false)
    step(42)
  }
  step(81)
  for (const [i, id] of weapons.entries()) {
    a.equip(i + 1)
    assert.equal(a.ammo, devices[id].cells)
    assert.equal(a.reload, 0)
  }
  assert.equal(g.events.filter((e) => e.type === 'beam' && e.weapon === 'scatter').length, 5)
})

test('The scatter fan cannot count the same person twice even where all lobes overlap', () => {
  const { g, a, actor, feat } = arena()
  const npc = actor(0, -1.55)
  a.equip(2)
  a.attack()
  assert.equal(npc.hp, 100 - devices.scatter.strength)
  assert.equal(g.events.filter((e) => e.type === 'beam').length, 5)
  assert.ok(feat.includes('scatter'))
})

test('Arc links stop at cover, never select a civilian, and never loop back', () => {
  for (const wall of [true, false]) {
    const { g, a, actor, feat } = arena(wall ? [{ x: 2, z: -5, w: 0.3, d: 4, height: 3 }] : [])
    const first = actor(0, -5),
      second = actor(3.1, -5),
      third = actor(6.7, -5)
    const civilian = actor(-1.04, -5, 'walker')
    a.equip(3)
    a.attack()
    assert.equal(first.hp, 52)
    assert.equal(second.hp, wall ? 100 : 60)
    assert.equal(third.hp, wall ? 100 : 66)
    assert.equal(civilian.hp, 100)
    assert.equal(g.events.filter((e) => e.type === 'beam' && e.link).length, wall ? 0 : 2)
    assert.ok(first.stunned > 1)
    assert.ok(feat.includes('arc'))
  }
})

test('An obstructed shoulder shot cannot light a gallery cone or reach someone through a wall', () => {
  for (const [i, id] of weapons.entries()) {
    const { g, a, actor } = arena([{ x: 0, z: -1, w: 7, d: 0.25, height: 3 }])
    const target = actor(0, -4)
    a.equip(i + 1)
    a.camera = { x: 0.4, y: 1.55, z: -1.51 }
    a.attack()
    assert.equal(target.hp, 100, id)
    for (const beam of g.events.filter((e) => e.type === 'beam')) assert.ok(beam.end.z > -0.9)
    assert.equal(g.state.stars, 0)
  }
})

test('Ring rules prevent attacks between bells and restore story health on retreat', () => {
  const { g, step } = arena()
  g.driveFromGarage(16, 'Night', 'fight')
  const a = g.action
  step()
  g.hero.hp = g.state.health = 54
  g.interact()
  const b = g.night.bout
  assert.ok(!b.live)
  a.equip(3)
  assert.equal(a.slot, 0)
  a.press()
  step(67)
  assert.equal(a.punch, 0)
  assert.equal(b.opponent.hp, 100)
  step(80)
  assert.ok(distance(g.hero, b.opponent) < 1.9)
  assert.ok(b.opponent.hp < 100)
  assert.equal(g.state.stars, 0)
  g.night.cancel()
  assert.equal(g.state.health, 54)
  assert.equal(g.hero.hp, 54)
  assert.ok(!b.opponent.active && !a.firing)
  assert.equal(g.pocket.lei, 75)
})

test('A spanner extends melee reach. Weapon changes between windup and contact cannot change the blow', () => {
  for (const useTool of [false, true]) {
    const { g, a, actor } = arena()
    const opponent = actor(0, -2.16)
    // Keep both bodies still so the automatic step is not counted as reach.
    const step = (n) => {
      for (let i = 0; i < n; i++) {
        g.time += 1 / 60
        a.update(1 / 60)
      }
    }
    assert.ok(g.pocket.buySpanner())
    a.equip(useTool ? 4 : 0)
    a.attack()
    step(5)
    assert.equal(opponent.hp, 100)
    a.equip(useTool ? 0 : 4)
    assert.equal(a.wrench, useTool)
    step(10)
    assert.equal(opponent.hp, useTool ? 43 : 100)
    step(18)
    assert.equal(a.wrench, !useTool)
    assert.equal(a.ammo, devices.pulse.cells)
    const iron = g.events.filter((e) => e.type === 'action' && e.kind.startsWith('iron')).map((e) => e.kind)
    assert.equal(iron.includes('ironSwing'), useTool)
    assert.equal(iron.includes('ironHit'), useTool)
  }
})

test('The heavy sweep checks each inspector for reach and obstruction, and leaves onlookers alone', () => {
  const walls = [{ x: -0.66, z: -0.85, w: 0.31, d: 0.18, yaw: 0, height: 2 }]
  const { g, a, step, actor } = arena(walls)
  const target = actor(0, -1.47),
    side = actor(1.37, -1.62),
    behindWall = actor(-1.32, -1.7)
  const onlooker = actor(0.76, -2.19, 'walker'),
    rear = actor(0, 1.14),
    far = actor(2.38, -1.88)
  g.pocket.work('Press', 98, true)
  a.cycle(-1)
  assert.ok(a.wrench)
  a.attack(true)
  step(20)
  assert.equal(target.hp, 100)
  step(3)
  assert.equal(target.hp, 7)
  assert.equal(side.hp, 47)
  assert.equal(a.feedback.result, 'Sweep')
  for (const other of [behindWall, onlooker, rear, far]) assert.equal(other.hp, 100)
  assert.equal(g.state.stars, 3)
})

test('A timed metal guard opens a single counter, a temporary aim brings the tool back, and entering the ring or car stows it', () => {
  const { g, a, step, actor } = arena()
  const foe = actor(0, -1.32)
  g.pocket.buySpanner()
  a.equip(4)
  a.holdAim = true
  assert.ok(a.aiming && !a.wrench)
  a.holdAim = false
  assert.ok(a.wrench)
  a.block(true)
  a.defend(25, foe)
  assert.ok(a.riposte && g.events.some((e) => e.kind === 'ironGuard'))
  a.attack()
  step(14)
  assert.equal(foe.hp, 0)
  assert.equal(a.feedback.result, 'Counter')
  assert.equal(g.hero.hp, 100)
  a.ground()
  assert.equal(a.slot, 0)
  for (const id of ['fight', 'gallery']) {
    const sim = new Simulation(
      [],
      () => {},
      () => {},
      true,
      undefined,
      g.pocket
    )
    sim.driveFromGarage(0, 'Sunset', id)
    sim.action.equip(4)
    assert.ok(sim.action.wrench)
    sim.interact()
    assert.equal(sim.night.active, id)
    sim.action.equip(4)
    assert.ok(!sim.action.wrench)
    assert.equal(sim.action.slot, id === 'fight' ? 0 : 1)
  }
})

test('The same spanner accelerates roadside repairs without consuming a spare or changing baseline repair speed', () => {
  for (const equipped of [true, false]) {
    const { g, step } = arena()
    if (equipped) g.pocket.buySpanner()
    g.dacia.place({ x: 2.4, z: 0, yaw: 0 })
    g.state.integrity = g.dacia.hp = 38
    step()
    const hold = new Set(['KeyT'])
    step(84, hold)
    assert.equal(g.state.integrity, equipped ? 100 : 38)
    assert.equal(g.events.filter((e) => e.kind === 'ironDraw').length, equipped ? 1 : 0)
    assert.equal(g.pocket.hasSpanner, equipped)
    step(70, hold)
    assert.equal(g.state.integrity, 100)
  }
})
