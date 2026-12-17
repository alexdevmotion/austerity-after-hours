import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { firstPersonHands } from '../src/models/first-person.ts'
import { makeSignalPistol } from '../src/models/signal.ts'
import { devices } from '../src/combat/arsenal.ts'

const position = (object) => object.getWorldPosition(new T.Vector3())
const forward = (object) => new T.Vector3(0, 0, -1).applyQuaternion(object.getWorldQuaternion(new T.Quaternion()))

test('Both Farul views use the same hollow housing and moving muzzle', () => {
  const prop = makeSignalPistol(),
    eye = makeSignalPistol(true)
  let draws = 0,
    triangles = 0
  prop.root.traverseVisible((mesh) => {
    if (!mesh.isMesh) return
    const twin = eye.root.getObjectByName(mesh.name)
    assert.equal(twin.geometry, mesh.geometry)
    assert.notEqual(twin.material.customProgramCacheKey(), mesh.material.customProgramCacheKey())
    assert.equal(twin.castShadow, false)
    for (const a of Object.values(mesh.geometry.attributes)) assert.ok(a.array.every(Number.isFinite))
    draws++
    triangles += mesh.geometry.index.count / 3
  })
  assert.equal(draws, 2)
  assert.ok(triangles < 7200)
  assert.equal(prop.pod.geometry, eye.pod.geometry)
  for (const angle of [0, -0.47, -0.91]) {
    prop.hinge.rotation.x = angle
    prop.root.updateMatrixWorld()
    const ray = new T.Raycaster(position(prop.muzzle), forward(prop.muzzle).negate())
    const hit = ray.intersectObject(prop.muzzle.parent)[0]
    assert.ok(hit.distance > 0.042 && hit.distance < 0.081)
    assert.ok(forward(prop.muzzle).angleTo(forward(prop.hinge)) < 1e-6)
  }
})

test('Eye camera keeps the shot at the muzzle through firing, opening, closing and switching tools', () => {
  const rig = firstPersonHands(new T.Scene())
  const camera = new T.PerspectiveCamera(55, 16 / 9, 0.035, 900)
  camera.position.set(13, 1.66, 33)
  camera.rotation.set(-0.237, 0.71, 0.033, 'YXZ')
  camera.updateMatrixWorld()
  const find = (name) => rig.root.getObjectByName(name)
  const origin = rig.emitter
  const coil = origin.parent
  const action = {
    signal: true,
    signalReload: 0,
    holdAim: false,
    weapon: 'pulse',
    info: devices.pulse,
    aim: 0.18,
    recoil: 0,
    reload: 0,
    ammo: 2,
    punch: 0,
    guard: 0,
    dodge: 0,
    dodgeYaw: 0,
    hop: 0,
    kick: 0,
  }
  const g = { night: {}, life: { wardrobe: 'courier' }, action, viewYaw: 0.6, time: 0 }
  const draw = (changes = {}) => {
    Object.assign(action, changes)
    g.time += 1 / 60
    camera.updateProjectionMatrix()
    rig.update(g, camera, true, 1 / 60)
    rig.root.updateMatrixWorld()
    assert.equal(origin, rig.emitter)
    if (action.signal) {
      assert.equal(origin.parent, find('Farul / muzzle'))
      assert.ok(position(origin).distanceTo(position(origin.parent)) < 1e-7)
      assert.ok(!find('Left / boot').visible)
    }
    return camera.worldToLocal(position(origin))
  }
  assert.equal(find('Farul / signal pistol'), undefined)
  for (const aspect of [16 / 9, 0.41]) {
    camera.aspect = aspect
    g.time += 1
    const carry = draw({ signal: true, holdAim: false, wrench: false, recoil: 0, aim: 0.18 })
    const fired = draw({ recoil: 1 })
    assert.ok(fired.y > carry.y + 0.05 && fired.z < carry.z - 0.03)
    assert.ok(forward(origin).angleTo(forward(camera)) < 0.032)
    const dot = position(origin).project(camera)
    assert.ok(Math.hypot(dot.x, dot.y) < 0.22)
    const peak = draw({ recoil: 0.8 })
    assert.ok(peak.y > fired.y + 0.039 && peak.z > fired.z + 0.022)
    let last
    for (let i = 0; i <= 100; i++) {
      const here = draw({ holdAim: true, aim: 1, recoil: 0, signalReload: 1 - i / 100 })
      if (last) assert.ok(here.distanceTo(last) < 0.039, 'muzzle jumped during reload')
      last = here
      if (i === 46) {
        assert.ok(find('Farul / hinge').rotation.x < -0.86)
        assert.ok(find('Farul / capsule').visible && find('Left / knuckles').visible)
      }
    }
    assert.equal(find('Farul / hinge').rotation.x, 0)
    assert.equal(find('Farul / capsule').visible, false)
    assert.equal(find('Left / knuckles').visible, false)
    draw({ signal: false, wrench: true, holdAim: false, aim: 0 })
    assert.equal(origin.parent, coil)
    assert.ok(!find('Farul / signal pistol').visible && find('Cheie franceză').visible)
    draw({ wrench: false, aim: 1, aiming: true, recoil: 1 })
    assert.ok(find('Induction / pulse').visible && !find('Farul / signal pistol').visible)
  }
})
