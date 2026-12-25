import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { vehicles } from '../src/fleet.ts'
import { makeCar } from '../src/models/vehicles.ts'
import { supply } from '../src/models/vehicles/bodies/loader.ts'
import { cardOf } from '../src/models/vehicles/bodies/roster.ts'
import { DamageRig, clean, pace, shed } from '../src/models/vehicles/damage.ts'
import { parts } from '../src/models/vehicles/parts.ts'
import {
  blowsFor,
  blowsOf,
  bend,
  bent,
  bodyFrame,
  conditionFor,
  conditionOf,
  frameOf,
  lampsOf,
} from '../src/models/vehicles/wreckage.ts'
import { breakEffects } from '../src/render/break-effects.ts'
import { tornParts } from '../src/render/torn.ts'
import { wrecks } from '../src/render/wrecks.ts'
import { crashSound, rubs, violence } from '../src/audio/crash.ts'
import { Silhouette } from '../src/silhouette.ts'
import { crashes, woundsOf } from './crashes.mjs'

const frame = frameOf('dacia')
const mirrored = (hits) => hits.map((h) => ({ ...h, x: -h.x, dx: -h.dx }))

/** A saloon of flat boxes with the same panels as a real master. */
function saloon() {
  const boxes = [
    [parts.body, 1.64, 0.5, 4.2, 0, 0.6, 0, 16, 6, 42],
    [parts.bonnet, 1.4, 0.03, 1.1, 0, 0.88, -1.45, 14, 1, 11],
    [parts.boot, 1.3, 0.03, 0.8, 0, 0.88, 1.6, 12, 1, 8],
    [parts.bumperFront, 1.7, 0.12, 0.12, 0, 0.46, -2.12, 18, 1, 1],
    [parts.bumperRear, 1.7, 0.12, 0.12, 0, 0.46, 2.12, 18, 1, 1],
    [parts.doorLeft, 0.05, 0.6, 1, -0.84, 0.62, -0.2, 1, 6, 10],
    [parts.doorRight, 0.05, 0.6, 1, 0.84, 0.62, -0.2, 1, 6, 10],
    [parts.headlampLeft, 0.24, 0.16, 0.06, -0.58, 0.68, -2.08, 3, 2, 1],
    [parts.headlampRight, 0.24, 0.16, 0.06, 0.58, 0.68, -2.08, 3, 2, 1],
    [parts.mirrorLeft, 0.1, 0.1, 0.06, -0.92, 0.98, -0.62, 1, 1, 1],
    [parts.mirrorRight, 0.1, 0.1, 0.06, 0.92, 0.98, -0.62, 1, 1, 1],
    [parts.grille, 0.8, 0.16, 0.03, 0, 0.68, -2.1, 8, 2, 1],
  ]
  const position = [],
    normal = [],
    part = [],
    index = []
  for (const [id, w, h, d, x, y, z, ...cells] of boxes) {
    const g = new T.BoxGeometry(w, h, d, ...cells).translate(x, y, z)
    const base = part.length
    position.push(...g.attributes.position.array)
    normal.push(...g.attributes.normal.array)
    for (let i = 0; i < g.attributes.position.count; i++) part.push(id)
    for (const i of g.index.array) index.push(base + i)
  }
  const n = part.length,
    g = new T.BufferGeometry()
  const set = (name, data, width) => g.setAttribute(name, new T.BufferAttribute(Float32Array.from(data), width))
  set('position', position, 3)
  set('normal', normal, 3)
  set('part', part, 1)
  set('finish', Array(n).fill(6.5), 1)
  set('color', Array(n * 3).fill(1), 3)
  set('strike', Array(n).fill(0), 1)
  g.setIndex(index)
  return g
}
function wreckIt(hits, rest = saloon()) {
  const mesh = new T.Mesh(rest, new T.MeshBasicMaterial()),
    rig = new DamageRig('dacia')
  rig.register(mesh)
  rig.update(hits ? woundsOf(hits) : clean)
  return { mesh, rig, rest }
}
const reach = (mesh, rest, i) => {
  const a = mesh.geometry.attributes.position,
    b = rest.attributes.position
  return Math.hypot(a.getX(i) - b.getX(i), a.getY(i) - b.getY(i), a.getZ(i) - b.getZ(i))
}

test('A dent stays where the car was hit and the cabin keeps its shape', () => {
  for (const [name, hits] of Object.entries(crashes)) {
    const blows = blowsOf(woundsOf(hits), frame)
    const moved = (x, y, z) => (bend(blows, frame, x, y, z) ? Math.hypot(bent.x - x, bent.y - y, bent.z - z) : 0)
    for (const h of hits) assert.ok(moved(h.x, h.y, h.z) > h.crush * 0.5, name + ' leaves no dent')
    if (hits.length > 1) continue
    const [h] = hits
    // The corner of the body furthest from the blow is untouched.
    assert.ok(moved(h.x > 0 ? -0.82 : 0.82, 0.6, h.z > 0 ? -2.1 : 2.1) < 0.004, name + ' bends the far corner')
    for (const x of [-0.5, 0, 0.5]) assert.ok(moved(x, 1.32, 0.3) < 0.09, name + ' folds the roof')
  }
})

test('Mirrored blows leave mirrored damage, and the order of the blows does not matter', () => {
  for (const [name, hits] of Object.entries(crashes)) {
    // A blow on the centre line is its own mirror image, and still creases unevenly.
    const central = hits.some((h) => !h.x)
    const one = blowsOf(woundsOf(hits), frame),
      two = blowsOf(woundsOf(mirrored(hits)), frame),
      back = blowsOf(woundsOf([...hits].reverse()), frame)
    for (let i = 0; i < 400; i++) {
      const x = ((i * 37) % 170) / 100 - 0.85,
        y = 0.2 + ((i * 13) % 110) / 100,
        z = ((i * 71) % 430) / 100 - 2.15
      const at = (blows, sign) =>
        bend(blows, frame, sign * x, y, z) ? [sign * bent.x, bent.y, bent.z] : [x, y, z]
      const [a, b, c] = [at(one, 1), at(two, -1), at(back, 1)]
      for (let k = 0; k < 3; k++)
        assert.ok(Math.abs(a[k] - b[k]) < (central ? 0.12 : 1e-9), `${name} ${k} ${a[k] - b[k]}`)
      assert.deepEqual(a, c, name)
    }
    const c = conditionOf(one, frame),
      m = conditionOf(two, frame)
    assert.ok((central || Math.abs(c.lamps[0] - m.lamps[1]) < 1e-9) && c.mirrors[0] === m.mirrors[1], name)
    assert.equal(c.windscreen, m.windscreen, name)
  }
})

test('Metal folds without spikes: no edge of any panel is torn out of proportion', () => {
  const rest = saloon(),
    from = rest.attributes.position,
    { index } = rest
  for (const [name, hits] of Object.entries(crashes)) {
    const { mesh } = wreckIt(hits, rest)
    const to = mesh.geometry.attributes.position,
      normal = mesh.geometry.attributes.normal
    assert.ok(to.array.every(Number.isFinite) && normal.array.every(Number.isFinite), name)
    const a = new T.Vector3(),
      b = new T.Vector3()
    for (let i = 0; i < index.count; i++) {
      const u = index.getX(i),
        v = index.getX(i % 3 === 2 ? i - 2 : i + 1)
      const was = a.fromBufferAttribute(from, u).distanceTo(b.fromBufferAttribute(from, v))
      const is = a.fromBufferAttribute(to, u).distanceTo(b.fromBufferAttribute(to, v))
      assert.ok(is < was * 1.9 + 0.09, `${name}: ${was.toFixed(3)} became ${is.toFixed(3)}`)
    }
    for (let i = 0; i < to.count; i++) {
      assert.ok(reach(mesh, rest, i) < 2.4, name)
      // A part that came off is folded into one point and never drawn.
      if (to.getX(i) === 0 && Math.abs(to.getY(i) - 0.45) < 1e-6) continue
      const length = Math.hypot(normal.getX(i), normal.getY(i), normal.getZ(i))
      assert.ok(Math.abs(length - 1) < 1e-3, `${name}: normal ${length} on part ${rest.attributes.part.getX(i)}`)
      assert.ok(to.getY(i) > -0.02, name + ' goes through the road')
    }
  }
})

test('Baked bodies fold without spikes, hang their bumpers above the road and heal exactly', async () => {
  // A saloon, deep plastic bumpers, bumper lamps, a short bay and a lorry.
  for (const style of [0, 4, 17, 24, 10]) {
    const { master } = cardOf(style),
      { name } = vehicles[style]
    const file = new URL(`../src/models/vehicles/bodies/${master}.glb`, import.meta.url)
    await supply(master, 'near', new Uint8Array(readFileSync(file)))
    const car = makeCar('dacia', style)
    const wear = (damage) => car.animate(1, 0, 0, false, damage, true, -0.6)
    wear(clean)
    const panels = []
    car.body.traverse((o) => o.isMesh && o.geometry.index && o.geometry.hasAttribute('part') && panels.push(o))
    assert.ok(panels.length > 2, name)
    const rest = panels.map((o) => o.geometry),
      before = rest.map((g) => g.attributes.position.array.slice())
    for (const crash of ['wall', 'pole', 'rear', 'wreck']) {
      wear(woundsOf(crashes[crash]))
      for (const [k, { geometry, parent }] of panels.entries()) {
        if (geometry === rest[k]) continue
        const from = before[k],
          to = geometry.attributes.position.array,
          index = geometry.index.array
        const length = (p, u, v) => Math.hypot(p[u] - p[v], p[u + 1] - p[v + 1], p[u + 2] - p[v + 2])
        let stretch = 0,
          low = 0
        for (let i = 0; i < index.length; i++) {
          const u = index[i] * 3,
            v = index[i % 3 === 2 ? i - 2 : i + 1] * 3
          stretch = Math.max(stretch, length(to, u, v) - 1.9 * length(from, u, v))
          if (parent === car.body) low = Math.min(low, to[u + 1] - Math.min(0, from[u + 1]))
        }
        assert.ok(to.every(Number.isFinite) && stretch < 0.11, `${name}, ${crash}: ${stretch.toFixed(3)} m`)
        assert.ok(low > -0.02, `${name}, ${crash}: ${low.toFixed(3)} m under the road`)
      }
    }
    wear(clean)
    for (const [k, { geometry }] of panels.entries()) {
      assert.equal(geometry, rest[k], name)
      assert.deepEqual(geometry.attributes.position.array, before[k], name)
    }
  }
  shed.length = 0
})

test('Only a struck car owns geometry, and repair returns the very buffers it started with', () => {
  const rest = saloon(),
    before = rest.attributes.position.array.slice()
  const { mesh, rig } = wreckIt(undefined, rest)
  assert.equal(mesh.geometry, rest)
  rig.update(woundsOf(crashes.wreck))
  const bentOnce = mesh.geometry
  assert.notEqual(bentOnce, rest)
  assert.equal(bentOnce.attributes.color, rest.attributes.color)
  assert.equal(bentOnce.index, rest.index)
  rig.update(woundsOf(crashes.wall))
  assert.equal(mesh.geometry, bentOnce)
  const other = wreckIt(crashes.wall, rest)
  assert.deepEqual(other.mesh.geometry.attributes.position.array, mesh.geometry.attributes.position.array)
  let gone = 0
  bentOnce.addEventListener('dispose', () => gone++)
  rig.update(clean)
  assert.equal(mesh.geometry, rest)
  assert.equal(gone, 1)
  assert.deepEqual(rest.attributes.position.array, before)
  assert.ok(rest.attributes.color && rest.index)
  shed.length = 0
})

test('In the game a dent is worked out in small steps and appears whole', () => {
  const rest = saloon(),
    whole = wreckIt(crashes.wreck, rest).mesh.geometry.attributes
  shed.length = 0
  const { mesh, rig } = wreckIt(undefined, rest)
  rig.update(clean)
  pace.budget = 0.001
  try {
    const hit = woundsOf(crashes.wreck)
    let frames = 0
    // The clock tells frames apart by the pause between them.
    const frame = (d) => {
      const until = performance.now() + 6.5
      while (performance.now() < until);
      rig.update(d)
      frames++
    }
    frame(hit)
    assert.equal(mesh.geometry, rest, 'nothing half bent is ever shown')
    while (mesh.geometry === rest && frames < 400) frame(hit)
    assert.ok(frames > 1 && frames < 400, `${frames} frames`)
    for (const name of ['position', 'normal', 'strike'])
      assert.deepEqual(mesh.geometry.attributes[name].array, whole[name].array, name)
    // A second blow leaves the first shape standing until it is ready.
    const shape = mesh.geometry.attributes.position.array
    const next = woundsOf(crashes.rear)
    frame(next)
    assert.equal(mesh.geometry.attributes.position.array, shape)
    // A repair in the middle of it does not wait.
    frame(clean)
    assert.equal(mesh.geometry, rest)
    for (let i = 0; i < 3; i++) frame(clean)
    assert.equal(mesh.geometry, rest)
  } finally {
    pace.budget = Infinity
    shed.length = 0
  }
})

test('Parts give way in order as the same frontal blow gets harder', () => {
  const at = {}
  let last
  for (let crush = 0.01; crush < 0.62; crush += 0.01) {
    const c = conditionOf(blowsOf(woundsOf([{ ...crashes.wall[0], crush }]), frame), frame)
    const seen = {
      lamp: c.lamps[0] < 0.5,
      loose: c.bumpers[0].loose > 0.3,
      lid: c.bonnet > 0,
      steam: c.coolant > 0,
      star: c.windscreen > 0,
      torn: c.bumpers[0].gone,
      glass: c.windscreen === 3,
      open: c.bonnet > 0.5,
    }
    for (const [k, v] of Object.entries(seen)) if (v) at[k] ??= crush
    if (last) {
      assert.ok(c.windscreen >= last.windscreen && c.lamps[0] <= last.lamps[0] + 1e-9)
      assert.ok(c.bonnet >= last.bonnet && c.bumpers[0].loose >= last.bumpers[0].loose - 1e-9)
    }
    last = c
  }
  assert.ok(at.lamp < at.torn && at.loose < at.torn && at.lid < at.open && at.steam < at.glass, JSON.stringify(at))
  assert.ok(at.star < at.glass && at.lamp < at.star, JSON.stringify(at))
  assert.ok(at.torn < 0.62)
})

test('An old save without located hits still wears plausible damage at the right end', () => {
  const c = (d) => conditionFor(d, frame)
  assert.equal(c({ ...clean }), undefined)
  const front = c({ front: 0.8, rear: 0, left: 0, right: 0 })
  assert.ok(front.lamps[0] < 0.5 && front.lamps[1] < 0.5 && front.lamps[2] === 1 && front.lamps[3] === 1)
  assert.ok(front.bonnet > 0 && !front.boot)
  const side = c({ front: 0, rear: 0, left: 0.7, right: 0 })
  assert.ok(!side.mirrors[0] || side.windows[0] > 0)
  assert.ok(side.mirrors[1] && !side.windows[1])
  for (const kind of ['traffic', 'van', 'tram'])
    assert.ok(blowsFor({ front: 0.5, rear: 0.2, left: 0.1, right: 0.4 }, bodyFrame(kind, 0)).length >= 3)
})

/** The least that the effects read from a running game. */
function street(damage = clean) {
  const car = {
    kind: 'dacia',
    style: 0,
    active: true,
    x: 0,
    z: 0,
    yaw: 0,
    w: 1.71,
    d: 4.34,
    hp: 60,
    speed: 0,
    immersion: 0,
    damage,
    velocity: { x: 0, y: 0 },
  }
  return {
    car,
    dacia: car,
    player: car,
    time: 1,
    events: [],
    wading: 0,
    state: { driving: true, upstairs: false },
    life: { aquatics: { active: false } },
    space: { trace: () => ({ t: 1 }) },
  }
}
const crash = (over = {}) => ({
  type: 'crash',
  x: 0,
  y: 0.5,
  z: -2.2,
  nx: 0,
  nz: -1,
  energy: 9e4,
  closing: 12,
  sliding: 0,
  struck: 'wall',
  own: true,
  ...over,
})

test('A torn bumper tumbles, settles on the road and is cleared, but loading a wreck sheds nothing', () => {
  shed.length = 0
  const scene = new T.Scene(),
    step = tornParts(scene),
    g = street()
  const torn = () => scene.children.filter((c) => c.name === 'Torn part')
  step(g)
  wreckIt([{ ...crashes.wall[0], crush: 0.6 }])
  assert.ok(shed.length > 0)
  step(g)
  assert.equal(shed.length + torn().length, 0)
  wreckIt([{ ...crashes.wall[0], crush: 0.6 }])
  g.events = [crash()]
  step(g)
  g.events = []
  const [bumper] = torn()
  assert.ok(bumper)
  const start = bumper.position.clone()
  let highest = 0
  for (let i = 0; i < 60 * 6; i++) {
    g.time += 1 / 60
    step(g)
    for (const p of torn()) {
      highest = Math.max(highest, p.position.y)
      assert.ok(p.position.y > -0.03 && p.position.toArray().every(Number.isFinite))
    }
  }
  assert.ok(highest < 2 && bumper.position.distanceTo(start) < 8)
  const rest = bumper.position.clone()
  assert.ok(rest.y < 0.4)
  for (let i = 0; i < 60; i++) {
    g.time += 1 / 60
    step(g)
  }
  assert.ok(bumper.position.distanceTo(rest) < 0.01, 'still sliding after six seconds')
  for (let i = 0; i < 500; i++) {
    g.time += 0.1
    step(g)
  }
  assert.equal(torn().length, 0)
})

test('Debris follows the material, starts at the height of the road and spares people', () => {
  const run = (over) => {
    const scene = new T.Scene(),
      step = breakEffects(scene, new T.Texture())
    const mesh = scene.getObjectByName('Splinters and foam'),
      g = street()
    step(g)
    g.time += 0.1
    g.events = [crash(over)]
    step(g)
    const count = {},
      { shape, origin, flight } = mesh.geometry.attributes
    for (let i = 0; i < mesh.geometry.instanceCount; i++) {
      const style = Object.keys(mesh.material.defines).find((k) => mesh.material.defines[k] === shape.getX(i))
      count[style] = (count[style] ?? 0) + 1
    }
    assert.ok([origin, flight].every((a) => a.array.every(Number.isFinite)))
    return { count, total: mesh.geometry.instanceCount }
  }
  assert.equal(run({ struck: 'person' }).total, 0)
  const wall = run({}).count,
    tree = run({ struck: 'tree' }).count
  assert.ok(wall.SPARK > 10 && wall.CHIP > 20 && wall.MIST > 3 && !wall.LEAF)
  assert.ok(!tree.SPARK && tree.LEAF > 14)
  const rub = run({ closing: 0, sliding: 14, energy: 5000, struck: 'rail' })
  assert.ok(rub.count.SPARK > 8 && !rub.count.CHIP && rub.total < 40)
  assert.ok(run({ energy: 4e5 }).total > run({ energy: 2e4 }).total)
})

test('A burst radiator steams until it is dry and a repair ends it at once', () => {
  const scene = new T.Scene(),
    seen = { glass: 0, sparks: 0 }
  const step = wrecks(scene, new T.Texture(), {
    glass: () => seen.glass++,
    sparks: () => seen.sparks++,
  })
  const air = scene.getObjectByName('Steam, smoke and flashers'),
    leaks = scene.getObjectByName('Oil and coolant')
  const g = street()
  const run = (seconds) => {
    for (let i = 0; i < seconds * 20; i++) {
      g.time += 0.05
      step(g, 0.05)
    }
  }
  run(1)
  assert.ok(!air.visible && !leaks.visible)
  g.car.damage = woundsOf(crashes.wall)
  run(1)
  assert.ok(air.visible && leaks.visible)
  assert.ok(seen.glass > 0, 'the lamps broke without glass')
  const broken = seen.glass
  run(100)
  assert.equal(seen.glass, broken)
  assert.equal(air.visible, false)
  g.car.damage = woundsOf(crashes.wall)
  g.car.damage.hits = [...g.car.damage.hits]
  g.car.damage = { ...clean }
  run(4)
  assert.equal(air.visible, false)
  g.car.damage = woundsOf(crashes.wall)
  run(1)
  assert.ok(air.visible)
})

test('A hanging bumper only throws sparks while it is dragged along a hard road', () => {
  let sparks = 0
  const step = wrecks(new T.Scene(), new T.Texture(), { glass() {}, sparks: () => sparks++ })
  const g = street(woundsOf([{ ...crashes.wall[0], crush: 0.3 }]))
  const c = conditionFor(g.car.damage, bodyFrame('dacia', 0))
  assert.ok(c.bumpers[0].loose > 0.75 && !c.bumpers[0].gone)
  const run = () => {
    for (let i = 0; i < 20; i++) step(g, (g.time += 0.05) && 0.05)
  }
  run()
  assert.equal(sparks, 0)
  g.car.speed = 14
  g.car.velocity.y = -14
  run()
  assert.ok(sparks > 5)
})

test('A lamp struck on one side leaves the other one shining', () => {
  const hit = { x: -0.62, y: 0.6, z: -2.17, dx: 0, dz: 1, crush: 0.22, radius: 0.36, scrape: 0 }
  const car = { kind: 'dacia', style: 0, damage: woundsOf([hit]) }
  const [left, right] = lampsOf(car)
  assert.ok(left < 0.1 && right > 0.9, `${left} ${right}`)
  assert.deepEqual(lampsOf({ ...car, damage: clean }), [1, 1, 1, 1])
})

test('The dashboard plan is redrawn only after a new blow and clears with the repair', () => {
  const plan = new Silhouette()
  const car = { kind: 'dacia', style: 0, w: 1.71, d: 4.34, damage: woundsOf(crashes.offset) }
  const first = plan.draw(car)
  assert.match(first, /<path/)
  assert.ok(!/NaN|undefined/.test(first))
  assert.equal(plan.draw(car), undefined)
  car.damage = { ...clean }
  assert.equal(plan.draw(car), '')
})

test('Crash sounds grow with the energy, suit the material and leave the limiter room', () => {
  const clips = JSON.parse(readFileSync(new URL('../src/audio/field.json', import.meta.url)))
  const listen = (struck, energy, sliding = 0) => {
    const cues = []
    const cue = (kind, time, level, pan) => {
      assert.ok(time >= 3 && time < 5 && level >= 0 && level < 1 && Math.abs(pan) <= 1, kind)
      cues.push({ kind, time, level })
    }
    const f = {
      shot(clip, at, level, pan) {
        assert.ok(clips[clip], clip)
        cue(clip, at, level, pan)
      },
      note: (wave, at, hz, duration, level, pan) => cue(wave, at, level, pan),
      burst: (at, hz, duration, level, pan) => cue('noise', at, level, pan),
    }
    crashSound(f, { struck, energy, sliding }, 3, 0.8, -1, undefined, () => 0.5)
    return cues
  }
  // What sounds together within a twentieth of a second.
  const peak = (cues) =>
    Math.max(...cues.map((a) => cues.reduce((n, b) => n + (Math.abs(a.time - b.time) < 0.025 ? b.level : 0), 0)))
  for (const struck of ['car', 'truck', 'wall', 'pole', 'tree', 'rock', 'rail', 'kerb', 'prop'])
    for (const energy of [500, 2e4, 1e5, 5e5])
      assert.ok(peak(listen(struck, energy, 12)) < 1.75 * 0.8, struck + ' ' + peak(listen(struck, energy, 12)))
  const soft = listen('wall', 2e3),
    hard = listen('wall', 2e5)
  assert.ok(hard.length > soft.length + 4)
  assert.ok(!soft.some((c) => c.kind === 'glass') && hard.some((c) => c.kind === 'glass'))
  assert.ok(
    listen('tree', 5e4).some((c) => c.kind === 'frame') && listen('rail', 5e4).some((c) => c.kind === 'triangle')
  )
  assert.ok(
    rubs({ closing: 0, sliding: 9 }) && !rubs({ closing: 9, sliding: 9 }) && !rubs({ closing: 0, sliding: 0.4 })
  )
  assert.ok(violence(0) === 0 && violence(1e9) === 1)
})
