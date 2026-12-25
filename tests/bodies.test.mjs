import assert from 'node:assert/strict'
import test from 'node:test'
import { existsSync, readFileSync, statSync } from 'node:fs'
import * as T from 'three'
import { civilians, roadSlot, vehicles } from '../src/fleet.ts'
import { makeCar, makeCruiser, makePrizeCar, makeQueueCar } from '../src/models/vehicles.ts'
import { supply } from '../src/models/vehicles/bodies/loader.ts'
import { manifest } from '../src/models/vehicles/bodies/manifest.ts'
import { cardOf, lookOf } from '../src/models/vehicles/bodies/roster.ts'
import { nearSuit, streetSuit } from '../src/models/vehicles/bodies/suits.ts'
import { carRain } from '../src/models/vehicles/rain.ts'
import { windscreen } from '../src/models/vehicles/blades.ts'
import { clean } from '../src/models/vehicles/damage.ts'
import { cabinEye } from '../src/models/vehicles/cockpit.ts'
import { truckEye } from '../src/models/vehicles/truck-cockpit.ts'

const folder = new URL('../src/models/vehicles/bodies/', import.meta.url)
const file = (master, level) => new URL(master + (level === 'street' ? '.street' : '') + '.glb', folder)
const baked = civilians.filter((style) => cardOf(style))
const triangles = (g) => (g ? g.index.count / 3 : 0)
const visible = (root) => {
  const found = []
  root.traverseVisible((o) => o.isMesh && found.push(o))
  return found
}
const drawn = (car) => visible(car.body).filter((m) => m.material.type !== 'ShaderMaterial' && m.geometry.index)
const run = (car, ...args) => car.animate(1, 0, 0, false, ...args)

test('Without its files every car drives on in the body built in code', () => {
  for (const style of civilians) {
    const near = makeCar('dacia', style)
    run(near)
    assert.equal(near.dressing(), false, vehicles[style].name)
    if (style) run(makeCar('traffic', roadSlot(style)))
  }
})

test('Each baked body has its files, its card, its budget and its licence', async () => {
  const notices = readFileSync(new URL('../public/NOTICES.txt', import.meta.url), 'utf8')
  let total = 0
  for (const [master, card] of Object.entries(manifest)) {
    for (const level of ['near', 'street']) {
      assert(existsSync(file(master, level)), master)
      const { size } = statSync(file(master, level))
      assert.equal(size, card.bytes[level], master + ' was baked without its card')
      total += size
      await supply(master, level, new Uint8Array(readFileSync(file(master, level))))
    }
    const { near, street, far } = card.triangles
    assert(near >= 25000 && near <= 41000, `${master} near ${near}`)
    assert(street >= 5000 && street <= 9000, `${master} street ${street}`)
    assert(far <= 3000, `${master} far ${far}`)
    assert(card.bytes.near + card.bytes.street < 460 * 1024, master)
    assert(notices.includes(master), 'No licence line for ' + master)
  }
  assert(total < 16 * 2 ** 20, `${(total / 2 ** 20).toFixed(1)} MB`)
})

test('A baked body covers the footprint that the physics gives it', () => {
  for (const style of baked) {
    const card = cardOf(style),
      v = vehicles[style]
    const off = {
      width: card.size[0] - v.w,
      length: card.size[2] - v.d,
      wheelbase:
        (card.hub.rear2 ? (card.hub.rear[2] + card.hub.rear2) / 2 : card.hub.rear[2]) -
        card.hub.front[2] -
        v.wheelbase,
    }
    for (const [name, by] of Object.entries(off))
      assert(Math.abs(by) < (v.heavy ? 0.75 : 0.16), `${v.name} ${name} ${by.toFixed(3)}`)
    const { sockets, lamps, hub } = card
    for (const s of ['plate_front', 'plate_rear', 'badge_front', 'badge_rear', 'hinge_l', 'hinge_r', 'helm'])
      assert(sockets[s], `${v.name} has no ${s}`)
    assert(sockets.plate_front[5] < -0.5 && sockets.plate_rear[5] > 0.5, v.name + ' plates face out')
    assert(sockets.hinge_l[0] < 0 && sockets.hinge_r[0] > 0, v.name)
    assert(lamps.frontRight && lamps.rearRight, v.name + ' lamps')
    assert(lamps.frontRight.at[2] < hub.front[2] && lamps.rearRight.at[2] > hub.rear[2], v.name)
    assert(hub.front[1] > 0.22 && hub.front[1] < 0.6, v.name)
  }
})

test('Cars change into their baked bodies on the same meshes and cost no extra draws', () => {
  for (const style of baked) {
    const { name } = vehicles[style],
      card = cardOf(style)
    const near = makeCar('dacia', style)
    const steel = near.body.getObjectByName('dacia / steel') ?? drawn(near)[0]
    run(near, clean, true, -0.6)
    assert.equal(near.dressing(), false, name)
    assert(steel.geometry.getAttribute('part'), name + ' still wears the stand-in')
    assert(triangles(nearSuit(style).doors.l.steel) > 300, name + ' has an empty door')
    if (!style) continue
    const street = makeCar('traffic', roadSlot(style))
    run(street)
    const lod = street.body.children.find((o) => o.isLOD)
    assert(lod, name)
    const [close, far] = lod.levels.map((l) => visible(l.object).length)
    assert(close <= 3 && far === 1, `${name} takes ${close} and ${far} draws`)
    const suit = streetSuit(style)
    const sum = triangles(suit.steel.down) + triangles(suit.glass.down) + triangles(suit.labels)
    // The TX brings its beach luggage and the rally car its lamps.
    assert(sum < ([29, 30].includes(style) ? 14000 : 10500), `${name} costs ${sum} triangles in the street`)
    assert(street.root.scale.x === 1, name + ' is still stretched')
    assert(windscreen(style), name)
    assert(Math.abs(windscreen(style).pivots.z - card.screen.foot[0]) < 0.05, name + ' wipers')
  }
})

test('Vertices carry known coats and finite numbers, and damage bends and heals them', () => {
  for (const style of baked) {
    const g = nearSuit(style).steel.down
    for (const id of ['position', 'normal', 'color', 'finish']) {
      const { array } = g.getAttribute(id)
      assert(array.every(Number.isFinite), `${vehicles[style].name} ${id}`)
    }
  }
  const car = makeCar(
    'dacia',
    baked.find((s) => s !== 0)
  )
  run(car)
  const steel = car.body.getObjectByName('dacia / steel')
  const before = steel.geometry.getAttribute('position').array.slice()
  run(car, { front: 0.9, rear: 0, left: 0, right: 0 })
  const bent = steel.geometry.getAttribute('position').array
  let moved = 0
  for (let i = 0; i < bent.length; i++) moved = Math.max(moved, Math.abs(bent[i] - before[i]))
  assert(moved > 0.02, 'The nose did not give')
  run(car, clean)
  const healed = steel.geometry.getAttribute('position').array
  assert(healed.every((x, i) => Math.abs(x - before[i]) < 1e-5))
})

test('A folding top goes up in the rain and down again', () => {
  const open = baked.filter((style) => cardOf(style).hood)
  for (const style of open) {
    const suit = nearSuit(style)
    assert.notEqual(suit.steel.down, suit.steel.up, vehicles[style].name)
    const car = makeCar('dacia', style)
    const steel = car.body.getObjectByName('dacia / steel')
    carRain.value = 0
    run(car)
    const dry = steel.geometry
    carRain.value = 0.6
    run(car)
    assert.notEqual(steel.geometry, dry, vehicles[style].name)
    carRain.value = 0
    run(car)
    assert.equal(steel.geometry, dry)
  }
})

test('Service cars keep their colours, lettering and loads', () => {
  if (!cardOf(8)) return
  const cruiser = makeCruiser(true)
  cruiser.animate(1, 0, 0, false, clean, true, 0)
  const patrol = nearSuit(8, 'patrol'),
    plain = nearSuit(8)
  for (const side of ['l', 'r']) assert(patrol.doors[side].labels, 'MILIȚIA is missing from a door')
  assert(triangles(patrol.steel.down) > triangles(plain.steel.down) + 400, 'The beacon has no rack')
  const finish = patrol.steel.down.getAttribute('finish').array
  assert(
    finish.some((f) => f > 6.6 && f < 6.63) && finish.some((f) => f === 6.5),
    'The waist line has two colours'
  )
  const prize = makePrizeCar()
  run(prize)
  assert(triangles(nearSuit(8, 'prize').steel.down) > triangles(plain.steel.down) + 400)
  const rescue = nearSuit(0)
  const top = (g) => g.boundingBox ?? (g.computeBoundingBox(), g.boundingBox)
  assert(top(rescue.steel.down).max.y > cardOf(0).size[1] + 0.15, 'The Scara B car lost its rack')
  assert(rescue.doors.l.labels && rescue.doors.r.labels, 'LIBER')
})

test('A queue car keeps its own number and an empty seat for its customer', () => {
  const style = baked.find((s) => [22, 24, 26].includes(s))
  if (style === undefined) return
  const uv = (car) => [...car.body.getObjectByName('traffic / transfers').geometry.getAttribute('uv').array]
  const own = makeQueueCar(style, '2-B-3748', false)
  own.animate(1, 0, 0, false)
  const usual = makeCar('traffic', roadSlot(style))
  usual.animate(1, 0, 0, false)
  assert.notDeepEqual(uv(own), uv(usual))
})

test('Every civilian has a master and a colour of its own', () => {
  for (const style of civilians) {
    const look = lookOf(style)
    assert(look, vehicles[style].name)
    assert(new T.Color(look.paint).getHSL({ h: 0, s: 0, l: 0 }).l < 0.97)
  }
})

/** Distance along -Z to the first face in front of each point, and whose it is. */
function ahead(meshes, points) {
  const found = points.map(() => ({ gap: Infinity, name: '' }))
  const v = new T.Vector3(),
    box = new T.Box3().setFromPoints(points)
  for (const mesh of meshes) {
    const { position } = mesh.geometry.attributes,
      order = mesh.geometry.index.array
    const at = new Float32Array(position.count * 3)
    for (let i = 0; i < position.count; i++)
      v.fromBufferAttribute(position, i)
        .applyMatrix4(mesh.matrixWorld)
        .toArray(at, i * 3)
    for (let t = 0; t < order.length; t += 3) {
      const [a, b, c] = [order[t] * 3, order[t + 1] * 3, order[t + 2] * 3]
      if (Math.min(at[a], at[b], at[c]) > box.max.x || Math.max(at[a], at[b], at[c]) < box.min.x) continue
      if (Math.min(at[a + 1], at[b + 1], at[c + 1]) > box.max.y) continue
      if (Math.max(at[a + 1], at[b + 1], at[c + 1]) < box.min.y) continue
      const d = (at[b + 1] - at[c + 1]) * (at[a] - at[c]) + (at[c] - at[b]) * (at[a + 1] - at[c + 1])
      if (Math.abs(d) < 1e-12) continue
      points.forEach((p, i) => {
        const u = ((at[b + 1] - at[c + 1]) * (p.x - at[c]) + (at[c] - at[b]) * (p.y - at[c + 1])) / d,
          w = ((at[c + 1] - at[a + 1]) * (p.x - at[c]) + (at[a] - at[c]) * (p.y - at[c + 1])) / d
        if (u < 0 || w < 0 || u + w > 1) return
        const gap = p.z - (u * at[a + 2] + w * at[b + 2] + (1 - u - w) * at[c + 2])
        if (gap > 0 && gap < found[i].gap) found[i] = { gap, name: mesh.name }
      })
    }
  }
  return found
}

test('The steering wheel stays in the cab and the driver looks out through the glass', () => {
  for (const style of baked) {
    const car = makeCar('dacia', style),
      { name, heavy } = vehicles[style]
    run(car)
    car.root.updateMatrixWorld(true)
    const shell = drawn(car).filter((m) => / (steel|glazing)$/.test(m.name))
    const { position } = car.helm.geometry.attributes,
      rim = Array.from({ length: 24 }, (_, i) =>
        new T.Vector3()
          .fromBufferAttribute(position, Math.floor((i * position.count) / 24))
          .applyMatrix4(car.helm.matrixWorld)
      )
    const seat = heavy ? truckEye(style) : cabinEye(style)
    const eye = car.body.localToWorld(new T.Vector3(seat.x, seat.y, seat.z))
    const [view, ...walls] = ahead(shell, [eye, ...rim])
    // One ray may slip between the glass and the cowl.
    assert(walls.filter((w) => w.gap === Infinity).length < 2, name + ' wheel stands outside')
    assert(/glazing/.test(view.name), `${name} looks into ${view.name || 'nothing'}`)
    assert(view.gap > 0.3 && view.gap < 1.4, `${name} glass at ${view.gap.toFixed(2)}`)
  }
})
