import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Box3, Matrix4, Vector3, PerspectiveCamera, ShaderLib } from 'three'
import { makeCar, makeCruiser, makePrizeCar } from '../../src/models/vehicles.ts'
import { cabinEye } from '../../src/models/vehicles/cockpit.ts'
import { clean } from '../../src/models/vehicles/damage.ts'
import { Markings } from '../../src/models/vehicles/markings.ts'

const body = (car) => car.root.getObjectByName('dacia / steel')
const labels = (car) => car.root.getObjectByName(car.root.name + ' / transfers')
const door = (car, name) => car.root.getObjectByName(name + ' door / steel')
const height = (car) => new Box3().setFromBufferAttribute(body(car).geometry.attributes.position).max.y
const age = (car) => {
  const shader = { ...ShaderLib.lambert, uniforms: {} }
  body(car).material.onBeforeCompile(shader)
  return shader.uniforms.age.value
}

test('Family paint and carrier are confined to the awarded car, including after a repair', () => {
  const prize = makePrizeCar(),
    regular = makeCar('dacia', 8),
    police = makeCruiser(true),
    second = makePrizeCar()
  assert.deepEqual(Object.keys(prize), Object.keys(regular))
  assert.equal(new Set([prize, regular, police].map((car) => body(car).geometry)).size, 3)
  assert.equal(age(prize), 0)
  assert.ok(age(regular) > age(police) && age(police) > 0)
  assert.ok(height(prize) > height(regular) + 0.1 && height(prize) < height(police))
  assert.ok(!prize.root.getObjectByName('Rotating blue beacon'))
  for (const part of [body(prize), door(prize, 'driver'), door(prize, 'passenger')]) {
    const { color, finish } = part.geometry.attributes
    let scarlet = 0
    for (let i = 0; i < color.count; i++)
      if (finish.getX(i) > 0.13 && color.getX(i) > 0.4 && color.getY(i) < 0.06 && color.getZ(i) < 0.04) scarlet++
    assert.ok(scarlet > 40, part.name)
  }
  const cleanBody = body(prize).geometry,
    cleanPlate = labels(prize).geometry
  prize.animate(0.3, 11, 0.4, true, { ...clean, front: 0.96 }, true)
  assert.ok(body(prize).geometry !== cleanBody && labels(prize).geometry !== cleanPlate)
  assert.ok(body(second).geometry === cleanBody && labels(second).geometry === cleanPlate)
  prize.animate(0.5, 0, 0, false)
  assert.ok(body(prize).geometry === cleanBody && labels(prize).geometry === cleanPlate)
})

test('Both ends read 1-B-2436 from outside and the other 1300s keep their own plates', () => {
  const mark = new Markings()
  mark.flat('1-B-2436', [0, 0, 0], 0.5, 0.1)
  const cell = mark.build().attributes.uv
  const u0 = cell.getX(0),
    v0 = cell.getY(0),
    u1 = cell.getX(cell.count - 1),
    v1 = cell.getY(cell.count - 1)
  function plates(car) {
    const { uv, position } = labels(car).geometry.attributes
    const seen = new Set()
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i),
        v = uv.getY(i)
      if (u < u0 || u > u1 || v < v0 || v > v1) continue
      const x = position.getX(i),
        z = position.getZ(i)
      assert.ok(Math.abs(z) > 2.1)
      if (Math.abs(x) < 0.23) continue
      assert.equal(Math.sign(u - (u1 + u0) / 2), Math.sign(x * z))
      seen.add((z < 0 ? 'front' : 'rear') + (x < 0 ? ' left' : ' right'))
    }
    return seen.size
  }
  assert.equal(plates(makePrizeCar()), 4)
  for (const car of [makeCar('dacia', 8), makeCar('traffic', 7), makeCruiser(true), makeCar('dacia', 0)])
    assert.equal(plates(car), 0)
})

test('Both doors, steering and running gear follow the civilian car, with the CEC pendant clear of the road', () => {
  const car = makePrizeCar(),
    standard = makeCar('dacia', 8)
  const eye = cabinEye(8),
    camera = new PerspectiveCamera(eye.fov, 16 / 9, 0.029, 550)
  camera.position.copy(eye)
  camera.rotation.x = -eye.pitch
  camera.updateMatrixWorld()
  assert.ok(!car.root.getObjectByName('Cabin'))
  for (const model of [car, standard]) {
    for (const side of [-1, 1]) {
      model.animate(0, 0, 0, false, clean, false, side)
      const hinge = door(model, side < 0 ? 'driver' : 'passenger').parent.parent
      assert.ok(hinge.rotation.y * side > 1.1)
    }
    model.cockpit(true, 0, 0, 0, 0)
  }
  const charm = car.root.getObjectByName('CEC')
  assert.ok(charm && !standard.root.getObjectByName('CEC'))
  const start = charm.rotation.z
  for (let i = 1; i <= 36; i++) {
    for (const model of [car, standard]) {
      model.animate(i / 60, 13, 0.4, false, clean, true)
      model.cockpit(true, 13, 0.4, i / 60, 0.72)
    }
    const p = new Box3().setFromObject(charm).getCenter(new Vector3()).project(camera)
    assert.ok(p.x > 0.34 && p.x < 0.75 && p.y > 0 && p.y < 0.64)
  }
  assert.notEqual(charm.rotation.z, start)
  assert.equal(car.helm.rotation.z, standard.helm.rotation.z)
  for (const name of ['Left front wheel', 'Right rear wheel']) {
    const a = car.root.getObjectByName(name),
      b = standard.root.getObjectByName(name)
    assert.ok(a.geometry === b.geometry && a.position.equals(b.position) && a.rotation.equals(b.rotation))
  }
  car.cockpit(false, 0, 0, 0.61, 0)
  assert.ok(!car.root.getObjectByName('Cabin').visible)
})

test('Only the awarded dashboard shows the latest local exposure, even when retakes load out of order', (t) => {
  const prize = makePrizeCar()
  const show = (photo, active = true) => prize.cockpit(active, 0, 0, 1, 0, photo)
  const local = 'data:image/webp;base64,QQ==',
    retake = 'data:image/jpeg;base64,Qg=='
  const requests = [],
    prints = []
  globalThis.Image = class {
    width = 556
    height = 348
    set src(url) {
      this.url = url
      requests.push(this)
    }
  }
  t.after(() => {
    delete globalThis.Image
  })
  const expose = (image) => {
    const ctx = {
      setTransform() {},
      fillRect() {},
      drawImage: (img) => prints.push(img.url),
      fillText() {},
      createLinearGradient: () => ({ addColorStop() {} }),
    }
    globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
    try {
      image.onload()
    } finally {
      delete globalThis.document
    }
  }
  for (const other of [makeCar('dacia', 8), makeCruiser(true)]) other.cockpit(true, 0, 0, 0, 0, local)
  show(undefined, false)
  show('https://example.invalid/photo.jpg', false)
  assert.equal(requests.length, 0)
  show(local, false)
  show(local, false)
  show(retake, false)
  assert.equal(requests.length, 2)
  expose(requests[1])
  expose(requests[0])
  assert.deepEqual(prints, [retake])
  const holder = prize.root.getObjectByName('Satul Nou')
  assert.ok(!holder.visible && !prize.root.getObjectByName('Cabin'))
  show(retake)
  assert.ok(holder.visible)
  for (const aspect of [4 / 3, 16 / 9, 21 / 9]) {
    const eye = cabinEye(8),
      camera = new PerspectiveCamera(eye.fov, aspect, 0.029, 550)
    camera.position.copy(eye)
    camera.rotation.x = -eye.pitch
    camera.updateMatrixWorld()
    const view = new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    const box = new Box3().setFromObject(holder).applyMatrix4(view)
    assert.ok(box.min.x > 0.25 && box.max.x < 0.95 && box.min.y > -0.55 && box.max.y < -0.08)
  }
  const map = holder.getObjectByName('Family print').material.map
  show(local)
  assert.ok(!holder.visible)
  expose(Object.assign(requests[2], { width: 245, height: 408 }))
  assert.ok(holder.visible && holder.scale.x < 0.7 && holder.getObjectByName('Family print').material.map === map)
  show(retake)
  show(undefined)
  expose(requests[3])
  assert.ok(!holder.visible)
  assert.deepEqual(prints, [retake, local])
})
