import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { firstPersonHands } from '../src/models/first-person.ts'
import { driverHands } from '../src/models/driver.ts'
import { devices } from '../src/combat/arsenal.ts'
import { PedestrianCamera } from '../src/render/on-foot.ts'
import { Simulation } from '../src/simulation.ts'

const dt = 1 / 60

function studio() {
  const scene = new T.Scene()
  const rig = firstPersonHands(scene)
  const camera = new T.PerspectiveCamera(55, 16 / 9, 0.035, 900)
  const find = (name) => rig.root.getObjectByName(name)
  const visibles = () => {
    const names = []
    rig.root.traverseVisible((o) => {
      if (o.isMesh || o.isSprite) names.push(o.name)
    })
    return names
  }
  const action = {
    weapon: 'pulse',
    aim: 0,
    combo: 1,
    punch: 0,
    guard: 0,
    dodge: 0,
    dodgeYaw: 0,
    reload: 0,
    recoil: 0,
    kick: 0,
    hop: 0,
  }
  const g = { action, life: { wardrobe: 'courier' }, night: {}, time: 0, viewYaw: 0 }
  function pose(changes = {}) {
    Object.assign(action, changes)
    action.info = devices[action.weapon]
    action.ammo = changes.ammo ?? action.info.cells
    g.time += dt
    camera.fov = (camera.aspect < 1 ? 79 : 70) - (camera.aspect < 1 ? 18 : 15) * action.aim
    camera.updateProjectionMatrix()
    rig.update(g, camera, true, dt)
    scene.updateMatrixWorld()
  }
  return { scene, rig, camera, find, visibles, g, pose }
}

test('Walking stays clear, wardrobe changes keep the same hands, and disabling the eye camera clears the rig', () => {
  const { rig, camera, find, visibles, g, pose } = studio()
  pose()
  assert.deepEqual(visibles(), [])
  const sleeves = new Set(),
    glove = find('Left / leather glove').geometry
  for (const outfit of ['courier', 'cojoc', 'salopeta', 'trening', 'tribuna', 'palton']) {
    g.life.wardrobe = outfit
    pose({ fighting: true })
    sleeves.add(find('Left / sleeve').geometry)
    assert.ok(find('Right / sleeve').geometry === find('Left / sleeve').geometry)
    assert.ok(find('Left / leather glove').geometry === glove)
    assert.equal(visibles().length, 4)
  }
  assert.equal(sleeves.size, 6)
  rig.update(g, camera, false, dt)
  assert.deepEqual(visibles(), [])
  pose({ fighting: false })
  assert.deepEqual(visibles(), [])
})

test('summer arms keep the same equipment anchors, cache the wristwatch and restore the street kit', () => {
  const { find, g, pose } = studio()
  const L = find('Left / sleeve'),
    R = find('Right / sleeve')
  const hand = find('Right / leather glove')
  pose({ fighting: true })
  const coat = L.geometry,
    glove = hand.geometry
  const grips = new Set()
  g.life.wardrobe = 'vacanta'
  pose()
  const watch = L.geometry,
    fist = hand.geometry
  assert.ok(watch !== coat && watch !== R.geometry && fist !== glove)
  assert.equal(fist.morphAttributes.position.length, 1)
  for (const a of [{}, { wrench: true }, { wrench: false, signal: true, holdAim: true, aim: 1 }]) {
    g.time += 1
    pose(a)
    assert.ok(L.geometry === watch && hand.geometry !== glove)
    for (const attr of Object.values(hand.geometry.attributes)) assert.ok(attr.array.every(Number.isFinite))
    grips.add(hand.geometry)
  }
  assert.equal(grips.size, 3)
  g.life.wardrobe = 'courier'
  g.time += 1
  pose({ signal: false, holdAim: false, aim: 0 })
  assert.ok(hand.geometry === glove && L.geometry === coat)
  g.life.wardrobe = 'vacanta'
  pose()
  assert.ok(hand.geometry === fist && L.geometry === watch)
})

test('the summer driving hands fit every steering angle without a second visible pair', () => {
  const root = new T.Group(),
    helm = new T.Mesh()
  root.add(helm)
  const pair = driverHands()
  pair.update(helm)
  const stock = pair.root.children.map((m) => m.geometry)
  pair.update(helm, 'vacanta')
  const summer = pair.root.children.map((m) => m.geometry)
  assert.equal(summer.length, 4)
  assert.ok(summer[0] === summer[2] && summer[1] !== summer[3])
  for (const angle of [-1.6, -0.5, 0, 0.5, 1.6]) {
    helm.rotation.set(-0.42, 0, angle)
    for (const [id, shape] of [
      ['palton', stock],
      ['vacanta', summer],
    ]) {
      pair.update(helm, id)
      pair.root.updateMatrixWorld(true)
      for (const [i, part] of pair.root.children.entries()) {
        assert.ok(part.geometry === shape[i] && part.visible)
        if (i % 2 === 0) assert.ok(Math.abs(part.position.distanceTo(helm.position) - 0.163) < 1e-6)
        else assert.ok(Math.abs(part.position.distanceTo(pair.root.children[i - 1].position) - 0.0796) < 0.002)
      }
    }
  }
})

test('Street and blue-corner poses agree on jab, hook, heavy, guard and the different finishing contacts', () => {
  const { find, visibles, g, pose } = studio()
  const l = find('Left / knuckles').position,
    r = find('Right / knuckles').position
  for (const ring of [false, true]) {
    g.night.bout = ring ? {} : null
    pose({ fighting: true, punch: 0, combo: 1, guard: 0, heavy: false })
    const open = l.y
    pose({ guard: 1 })
    assert.ok(l.y > open + 0.06 && l.x < -0.09 && r.x > 0.09)
    assert.ok(visibles().includes(ring ? 'Left / ring glove' : 'Left / leather glove'))
    assert.ok(!visibles().includes(ring ? 'Right / leather glove' : 'Right / ring glove'))
    pose({ punch: 0.43, guard: 0 })
    assert.ok(l.z < -0.62 && r.z > -0.38)
    pose({ combo: 2 })
    assert.ok(r.z < -0.58 && l.z > -0.38)
    pose({ combo: 3 })
    assert.equal(visibles().includes('Left / boot'), !ring)
    assert.equal(l.z < -0.62, ring)
    pose({ combo: 1, heavy: true, punch: 0.52 })
    assert.ok(r.z < -0.61 && r.y > -0.025)
    pose({ punch: 0, dodge: 0.5, dodgeYaw: Math.PI * 0.5 })
    assert.ok(l.x < -0.201 && l.y < -0.172)
    pose({ dodge: 0 })
  }
})

test('Spanner stays in the fingers across cuts, backhand, sweep and recovery at both screen widths', () => {
  const { g, camera, find, pose, visibles } = studio()
  const name = 'Cheie franceză'
  assert.equal(find(name), undefined)
  const hand = find('Right / leather glove')
  const empty = hand.geometry
  pose({ wrench: true })
  assert.equal(visibles().length, 3)
  assert.equal(hand.geometry.morphAttributes.position, undefined)
  g.time += 1
  pose({ fighting: true })
  const tool = find(name)
  assert.ok(hand.geometry !== empty && tool.parent === hand.parent)
  for (const a of Object.values(hand.geometry.attributes)) assert.ok(a.array.every(Number.isFinite))
  const mount = tool.matrix.clone()
  const cuff = find('Right / cuff')
  const axis = (object) => new T.Vector3(0, 1, 0).applyQuaternion(object.quaternion)
  const head = () => tool.localToWorld(new T.Vector3(0, 0.255, 0))
  const left = find('Left / knuckles')
  for (const aspect of [16 / 9, 0.41]) {
    camera.aspect = aspect
    for (const [combo, heavy] of [
      [1, false],
      [2, false],
      [3, false],
      [1, true],
    ]) {
      let prev
      for (let i = 0; i <= 100; i++) {
        pose({ combo, heavy, punch: i / 100 })
        const jaw = head()
        assert.ok(tool.visible && tool.matrix.equals(mount) && !find('Left / boot').visible)
        assert.ok(axis(cuff).angleTo(axis(hand.parent)) < 0.84, 'wrist overextended')
        assert.ok(jaw.z < -0.21 && jaw.distanceTo(left.position) > 0.106)
        if (prev) assert.ok(jaw.distanceTo(prev) < 0.065, 'discontinuous strike')
        prev = jaw
        if (i === (heavy ? 52 : 43)) {
          const hit = jaw.clone().project(camera)
          assert.ok(Math.hypot(hit.x, hit.y) < 0.052, 'jaw missed sight at contact')
        }
      }
    }
  }
  // Switching to guard or a quickstep is immediate. The hand still has
  // inertia, with no teleport back to its idle target on the next tick.
  for (const key of ['guard', 'dodge']) {
    pose({ heavy: true, punch: 0.717, guard: 0, dodge: 0 })
    const prev = head()
    pose({ punch: 0, [key]: 0.13 })
    assert.ok(head().distanceTo(prev) < 0.083)
  }
  g.night.bout = {}
  pose({ dodge: 0 })
  assert.ok(!tool.visible && visibles().includes('Right / ring glove'))
  g.night.bout = null
  pose({ wrench: false, aim: 1, fighting: false, recoil: 1 })
  assert.ok(!tool.visible && hand.geometry === empty && visibles().includes('Induction / pulse'))
  pose({ wrench: true, aim: 0, recoil: 0 })
  assert.ok(find(name) === tool && !visibles().some((n) => n.startsWith('Induction /')))
  pose({ wrench: false })
  assert.deepEqual(visibles(), [])
})

test('All three rotating fields clear the reticle during held aim, recoil and recharge, including portrait screens', () => {
  const { g, camera, find, pose, visibles, rig } = studio()
  const v = new T.Vector3(),
    clip = new T.Matrix4(),
    local = new T.Matrix4()
  const left = find('Left / leather glove')
  const cuff = find('Canal 0 / induction cuff')
  let gap = Infinity,
    clear = Infinity
  for (const aspect of [16 / 9, 1.08, 0.46]) {
    camera.aspect = aspect
    for (const weapon of Object.keys(devices)) {
      const radius = weapon === 'pulse' ? 0.085 : weapon === 'scatter' ? 0.16 : 0.15
      const head = find('Induction / ' + weapon)
      for (let j = 0; j <= 32; j++) {
        g.time += 0.093
        const charge = j < 12 ? 0 : (j - 12) / 20
        pose({ aim: 1, weapon, recoil: j < 8 ? 1 - j / 8 : 0, reload: charge * devices[weapon].recharge })
        assert.ok(head.visible)
        assert.equal(visibles().filter((name) => name.startsWith('Induction /')).length, 1)
        assert.ok(visibles().length <= 13)
        clip.multiplyMatrices(camera.projectionMatrix, head.matrixWorld)
        for (let i = 0; i < head.geometry.attributes.position.count; i++) {
          head.getVertexPosition(i, v).applyMatrix4(clip)
          clear = Math.min(clear, Math.hypot(v.x * aspect, v.y))
        }
        if (charge > 0.1 && charge < 0.9) {
          // Even a full sweep through the nearby glove must leave a gap
          // between the extended fingers and the spinning front of the cuff.
          local.copy(cuff.matrixWorld).invert().multiply(left.matrixWorld)
          for (let i = 0; i < left.geometry.attributes.position.count; i++) {
            left.getVertexPosition(i, v).applyMatrix4(local)
            gap = Math.min(gap, Math.max(0.012 - v.y, Math.hypot(v.x, v.z) - radius))
          }
        }
        rig.emitter.getWorldPosition(v).project(camera)
        assert.ok(v.z < 1 && v.z > 0 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1)
      }
    }
  }
  assert.ok(clear > 0.06, `Field clearance ${clear}`)
  assert.ok(gap > 0.002, `Glove clearance ${gap}`)
})

test('A turn or pause keeps the world-space emitter attached and the active gauge follows the real cell bank', () => {
  const { camera, rig, scene, find } = studio()
  const g = new Simulation(
    [],
    () => {},
    () => {},
    false
  )
  g.hero.place({ x: -210, z: 301, yaw: 0 })
  g.firstPerson = true
  const cameraRig = new PedestrianCamera()
  const gait = { cycle: 0, move: 0, run: 0 }
  function step(n) {
    for (let i = 0; i < n; i++) {
      g.step(new Set(), dt)
      cameraRig.update(camera, g, gait)
      rig.update(g, camera, true, dt, gait)
    }
  }
  g.action.equip(3)
  step(40)
  const needle = find('Canal 0 / charge')
  const initial = needle.rotation.z
  const before = rig.emitter.getWorldPosition(new T.Vector3())
  g.action.attack()
  step(3)
  assert.ok(needle.rotation.z > initial + 0.09)
  assert.ok(before.distanceTo(rig.emitter.getWorldPosition(new T.Vector3())) > 0.01)
  g.action.charge()
  step(46)
  assert.ok(find('Left / leather glove').morphTargetInfluences[0] > 0.83)
  const frozen = needle.rotation.z
  const v = rig.emitter.getWorldPosition(new T.Vector3()).applyMatrix4(camera.matrixWorldInverse)
  assert.ok(Math.abs(v.x) < 0.22 && v.z < -0.45)
  camera.position.set(503, 21, -263)
  camera.rotation.set(0.61, -1.27, 0.19, 'YXZ')
  rig.update(g, camera, true, dt, gait)
  scene.updateMatrixWorld()
  assert.equal(needle.rotation.z, frozen)
  assert.ok(rig.emitter.getWorldPosition(before).applyMatrix4(camera.matrixWorldInverse).distanceTo(v) < 1e-8)
  step(89)
  assert.ok(Math.abs(needle.rotation.z - initial) < 0.015)
  assert.ok(!find('Left / knuckles').visible)
  g.action.block(true)
  step(10)
  assert.ok(!find('Canal 0 / cell gauge').visible)
  assert.ok(find('Left / knuckles').visible)
  g.action.block(false)
  step(10)
  assert.ok(find('Canal 0 / cell gauge').visible)
})

function swimStudio(aspect = 16 / 9) {
  const stage = studio()
  const { camera, scene, g, rig } = stage
  const water = {
    active: true,
    boat: false,
    sea: false,
    phase: 0,
    effort: 1,
    blend: 1,
    dive: 1,
    fast: false,
    time: 0,
  }
  g.life.wardrobe = 'vacanta'
  g.life.aquatics = water
  g.hero = { yaw: 0, speed: 2.71 }
  camera.position.set(0, 0.31, 0)
  camera.rotation.set(-0.073, 0, 0, 'YXZ')
  camera.fov = 77
  camera.aspect = aspect
  camera.updateProjectionMatrix()
  function swim(changes = {}) {
    Object.assign(water, changes)
    g.time += dt
    water.time += dt
    camera.updateMatrixWorld()
    rig.update(g, camera, true, dt)
    scene.updateMatrixWorld(true)
  }
  return { ...stage, swim, water }
}

test('swim rig appears at immersion, shares a skin, hides equipment, and releases the view on shore', () => {
  const { find, rig, camera, g, pose, visibles, swim, water } = swimStudio()
  swim({ dive: 0, blend: 0.25 })
  assert.equal(find('Înot / strokes'), undefined)
  assert.deepEqual(visibles(), [])
  g.action.wrench = true
  swim({ dive: 1, blend: 1, phase: 0.03 })
  const left = find('Left / swimmer hand'),
    right = find('Right / swimmer hand')
  assert.ok(left.isSkinnedMesh && right.isSkinnedMesh && right.geometry === left.geometry)
  assert.ok(left.material === right.material && left.skeleton !== right.skeleton)
  assert.equal(left.skeleton.bones.length, 3)
  assert.deepEqual(visibles(), ['Left / swimmer hand', 'Right / swimmer hand', 'Stropi'])
  const wrist = right.getWorldPosition(new T.Vector3())
  camera.rotation.set(-1.06, 0.56, 0, 'YXZ')
  swim()
  assert.ok(
    wrist.distanceTo(right.getWorldPosition(new T.Vector3())) < 1e-6,
    'arms followed the camera under water'
  )
  rig.update(g, camera, false, dt)
  assert.deepEqual(visibles(), [])
  swim()
  assert.ok(find('Right / swimmer hand') === right)
  swim({ dive: 0, blend: 0.1 })
  assert.deepEqual(visibles(), [])
  water.active = false
  g.time += 1
  pose({ fighting: true, wrench: false })
  assert.equal(visibles().length, 4)
  assert.ok(visibles().every((name) => !name.includes('swimmer')))
})

test('breaststroke and alternating crawl have a continuous reach, bounded spray and clear landscape and portrait views', () => {
  for (const aspect of [16 / 9, 410 / 780]) {
    const { camera, find, swim } = swimStudio(aspect)
    swim()
    const left = find('Left / swimmer hand'),
      right = find('Right / swimmer hand'),
      spray = find('Stropi')
    const project = (mesh) => mesh.getWorldPosition(new T.Vector3()).project(camera)
    for (const hand of [left, right]) {
      const p = project(hand)
      assert.ok(Math.abs(p.x) < 0.56 && p.y < -0.1 && p.y > -0.9 && p.z < 1, 'missed forward reach')
    }
    assert.ok(project(left).x < -0.085 && project(right).x > 0.085)
    const wrists = [left, right].map((hand) => hand.position.clone())
    let high = 0,
      drops = 0
    for (let i = 0; i <= 180; i++) {
      const phase = (i % 60) / 60
      swim({ phase, fast: i >= 31 && i < 136 })
      if (i === 60 || i === 90) {
        const [lead, trail] = i === 60 ? [right, left] : [left, right]
        assert.ok(lead.visible && !trail.visible && Math.abs(project(lead).x) < 0.81)
      }
      for (const [k, hand] of [left, right].entries()) {
        high = Math.max(high, hand.position.distanceTo(wrists[k]))
        wrists[k].copy(hand.position)
      }
      drops = Math.max(drops, spray.count)
      assert.equal(spray.visible, spray.count > 0)
    }
    assert.ok(high < 0.17, 'wrist travelled ' + high + ' m in a frame')
    assert.ok(drops > 16 && drops <= spray.instanceMatrix.count)
    assert.ok(spray.instanceMatrix.array.every(Number.isFinite))
  }
})
