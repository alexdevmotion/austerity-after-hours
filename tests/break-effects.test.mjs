import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Scene, Texture } from 'three'
import { breakEffects } from '../src/render/break-effects.ts'
import { breakSound } from '../src/audio/breaks.ts'
import { Simulation } from '../src/simulation.ts'
import { halfChannel, riverZ } from '../src/city/riverPath.ts'

const event = (material) => ({
  type: 'impact',
  kind: material === 'water' ? 'water' : 'metal',
  broken: material === 'water' ? undefined : material,
  at: { x: -2, z: 5 },
  dx: 1,
  dz: 0,
  speed: 19,
})

function fixture() {
  const scene = new Scene()
  const step = breakEffects(scene, new Texture())
  const mesh = scene.getObjectByName('Splinters and foam')
  const geo = mesh.geometry
  const g = {
    state: { driving: true, upstairs: false },
    time: 0,
    wading: 0,
    life: { aquatics: { active: false } },
    player: { x: -3, z: 4 },
    car: { x: -3, z: 4, speed: 7, velocity: { x: 7, y: 0 }, w: 1.75, d: 4.19 },
    hero: { x: -3, z: 4, speed: 2, velocity: { x: 2, y: 0 }, w: 0.72, d: 0.72 },
    events: [],
  }
  function draw(time, ...events) {
    g.events = events
    g.time = time
    step(g)
  }
  function slots(kind) {
    return Array.from({ length: geo.instanceCount }, (_, i) => i).filter(
      (i) => geo.attributes.shape.getX(i) === mesh.material.defines[kind]
    )
  }
  return { g, step, draw, geo, mesh, slots, ...geo.attributes }
}

test('The first dry frame primes spray with a single expired instance, then idles until a real impact', () => {
  const { draw, geo, origin, flight, mesh, slots } = fixture()
  draw(0)
  assert.ok(mesh.visible && geo.instanceCount === 1)
  assert.ok(origin.getW(0) + flight.getW(0) < 0 && flight.getW(0) > 0)
  draw(0.016)
  assert.ok(!mesh.visible && geo.instanceCount === 0)
  draw(2, event('water'))
  assert.equal(slots('RING')[0], 0)
  assert.equal(origin.getW(0), 2)
})

test('A tree breaks in two stages and the secondary spray follows its detached crown', () => {
  const { draw, slots, origin, flight, mesh, geo } = fixture()
  const part = { floor: 0, duration: 1.12, x: -2, z: 5, side: 1.4, height: 5.7, slide: 2.1 }
  draw(11, { ...event('tree'), part })
  const leaves = slots('LEAF')
  const crown = leaves.filter((i) => origin.getW(i) > 11.5)
  assert.ok(crown.length > 0 && crown.length < leaves.length)
  assert.ok(crown.every((i) => origin.getX(i) > part.x + part.slide + 1 && origin.getZ(i) < part.z))
  assert.ok(
    crown.every((i) => origin.getW(i) > 11 + part.duration * 0.79 && origin.getW(i) < 11 + part.duration * 1.17)
  )
  assert.ok(slots('CHIP').length > 0 && slots('MIST').length > 0)
  assert.equal(slots('SPARK').length, 0)
  assert.ok(flight.array.every(Number.isFinite))
  const count = geo.instanceCount,
    version = origin.version
  draw(11)
  draw(11.25)
  assert.equal(geo.instanceCount, count)
  assert.equal(origin.version, version)
  assert.equal(mesh.material.uniforms.seconds.value, 11.25)
  draw(22)
  assert.equal(mesh.visible, false)
  assert.equal(geo.instanceCount, 0)
})

test('Glass, electric fixtures and masonry have distinct contact material, and floor changes clear debris', () => {
  const { g, mesh, slots, geo, draw, step } = fixture()
  draw(0, event('signal'))
  for (const kind of ['SPARK', 'FLASH', 'GLASS']) assert.ok(slots(kind).length)
  g.state.upstairs = true
  draw(0.12, { ...event('barrier'), part: { floor: 0 } }, event('water'))
  assert.equal(geo.instanceCount, 0)
  draw(0.15, { ...event('barrier'), part: { floor: 5.1 } })
  assert.equal(mesh.position.y, 5.1)
  assert.ok(slots('MIST').length)
  assert.equal(slots('FLASH').length + slots('SPARK').length + slots('GLASS').length, 0)
  step({ ...g, state: { ...g.state }, events: [] })
  assert.equal(mesh.visible, false)
  g.state.upstairs = false
  draw(0.27, { ...event('tree'), at: { x: 301, z: 60 } }, { ...event('pole'), broken: undefined })
  assert.equal(geo.instanceCount, 0)
})

test('Water entry throws twin sheets and leaves rings at the launch point even as the vehicle turns', () => {
  const { g, draw, slots, geo, origin, flight } = fixture()
  draw(0, event('water'))
  const jets = slots('JET')
  assert.ok(jets.some((i) => flight.getZ(i) < 0) && jets.some((i) => flight.getZ(i) > 0))
  assert.ok(slots('DROP').length && slots('MIST').length && slots('RING').length)
  assert.equal(slots('CHIP').length + slots('SPARK').length, 0)
  const count = geo.instanceCount
  const history = origin.array.slice(0, 4 * count)
  g.wading = 0.9
  g.car.x += 1
  Object.assign(g.car.velocity, { x: 0, y: -7 })
  draw(0.12)
  assert.deepEqual(origin.array.slice(0, 4 * count), history)
  assert.ok(geo.instanceCount > count)
  const fixed = geo.instanceCount
  draw(0.12)
  assert.equal(geo.instanceCount, fixed)
  for (let i = 8; i < 600; i++) draw(i / 60)
  assert.equal(geo.instanceCount, origin.count)
  assert.ok(origin.array.every(Number.isFinite) && flight.array.every(Number.isFinite))
  draw(0)
  assert.ok(geo.instanceCount < fixed)
})

test('Wading alternates foot contacts while moving and settles when the player stops', () => {
  const { g, draw, slots, origin, mesh } = fixture()
  g.state.driving = false
  g.wading = 1
  draw(0)
  for (let i = 1; i <= 9; i++) {
    g.hero.x += 0.1
    draw(i / 20)
  }
  const [a, b] = slots('RING')
  assert.ok((origin.getZ(a) - g.hero.z) * (origin.getZ(b) - g.hero.z) < 0)
  assert.ok(origin.getX(b) > origin.getX(a))
  assert.equal(slots('JET').length, 0)
  g.hero.lift = 0.56
  for (let i = 10; i <= 20; i++) draw(i / 20)
  assert.equal(slots('RING').length, 2)
  g.hero.speed = 0
  draw(2.4)
  assert.equal(mesh.visible, false)
})

test('A swimmer uses the stroke wake, then returns to the ordinary foot rings on dry approach', () => {
  const { g, draw, slots } = fixture()
  g.state.driving = false
  g.wading = 1
  g.life.aquatics.active = true
  draw(0)
  for (let i = 1; i <= 20; i++) draw(i / 20)
  assert.equal(slots('RING').length, 0)
  g.life.aquatics.active = false
  for (let i = 21; i <= 30; i++) draw(i / 20)
  assert.ok(slots('RING').length > 0)
})

test('A drive through a tree and river railing emits one impact per break and a water entry in travel order', () => {
  const x = 48,
    z = riverZ(x) - halfChannel
  const g = new Simulation(
    [
      { x, z: z - 6, w: 0.32, d: 0.32, height: 5, kind: 'tree', prop: { id: 'trunk', kind: 'tree' } },
      { x, z, w: 6.25, d: 0.3, height: 1.13, kind: 'metal', prop: { id: 'quay', kind: 'rail' } },
    ],
    () => {},
    () => {},
    false
  )
  g.load(null)
  const p = { x, z: z - 11.5, yaw: Math.PI }
  g.state.stage = 'free'
  g.state.driving = true
  g.hero.active = false
  Object.assign(g.state.car, p)
  g.car.place(p)
  g.car.body.setLinearVelocity({ x: 0, y: 37 })
  const { step, slots, mesh } = fixture()
  const hits = [],
    coast = new Set()
  for (let i = 0; i < 60; i++) {
    g.step(coast, 1 / 60)
    step(g)
    for (const e of g.events) {
      if (e.type !== 'impact') continue
      hits.push(e.broken ?? e.kind)
      assert.ok(e.dz > 0.99)
    }
    g.events.length = 0
  }
  assert.deepEqual(hits, ['tree', 'rail', 'water'])
  assert.ok(g.wading > 0 && mesh.visible)
  assert.ok(slots('LEAF').length && slots('SPARK').length && slots('JET').length)
  g.load(null)
  step(g)
  assert.equal(mesh.visible, false)
})

test('Break sounds schedule a distinct dry and wet mix, valid sample names and bounded stereo positions', () => {
  const clips = JSON.parse(readFileSync(new URL('../src/audio/field.json', import.meta.url)))
  const heard = {}
  for (const material of ['tree', 'water', 'signal', 'glass', 'barrier', 'wreck', 'barrel', 'pole', 'crate']) {
    const score = []
    const cue = (kind, time, level, pan) => {
      assert.ok(time >= 3 && time < 5 && level > 0 && level < 1 && Math.abs(pan) <= 1)
      score.push({ kind, time })
    }
    const f = {
      shot: (clip, at, level, pan) => {
        assert.ok(clips[clip])
        cue(clip, at, level, pan)
      },
      note: (wave, at, hz, duration, level, pan) => cue(wave, at, level, pan),
      burst: (at, hz, duration, level, pan, to, attack) => {
        assert.ok(duration > attack)
        cue('noise', at, level, pan)
      },
    }
    breakSound(f, material, 3, 0.77, -1, 20)
    assert.ok(score.some((n) => n.kind === 'noise') && score.some((n) => n.kind === 'sine'))
    heard[material] = score
  }
  assert.ok(heard.tree.some((n) => n.kind === 'bump' && n.time > 3.5))
  assert.ok(heard.signal.some((n) => n.kind === 'sawtooth') && heard.water.some((n) => n.kind === 'wet5'))
  assert.ok(!heard.glass.some((n) => n.kind === 'clang'))
})
