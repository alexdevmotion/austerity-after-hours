import { Box3, Matrix4, Vector3 } from 'three'
import { rack } from '../../src/life/unirea.ts'
import { makePerson, preloadPeople } from '../../src/models/people.ts'
import { studio, verifyGeometry } from './render.mjs'

const check = (ok, message) => {
  if (!ok) throw Error(message)
}

function leadingLeg(mesh) {
  const { skinIndex, skinWeight } = mesh.geometry.attributes
  const bones = mesh.skeleton.bones.map((b) => /^Left(UpLeg|Leg|Foot)$/.test(b.name))
  const points = Array.from(new Set(mesh.geometry.index.array)).filter((i) => {
    for (let k = 0; k < 4; k++) {
      if (skinWeight.getComponent(i, k) > 0.12 && bones[skinIndex.getComponent(i, k)]) return true
    }
    return false
  })
  check(points.length > 200, 'Missing skinned leg')
  return points
}

// The handle is narrower than the case. Bounding the entire load with
// one box would mark empty air by the wrist as a collision.
function volume(mesh, cargo) {
  const p = mesh.geometry.attributes.position
  const box = new Box3().setFromBufferAttribute(p)
  const handle = box.clone()
  box.max.y = handle.min.y = cargo === 'rescue' ? -0.065 : -0.15
  handle.max.x = -(handle.min.x = cargo === 'rescue' ? -0.022 : -0.075)
  const v = new Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    check(box.containsPoint(v) || handle.containsPoint(v), 'Unmeasured part of ' + cargo)
  }
  return [box, handle]
}

export async function checkAlpinist() {
  await preloadPeople()
  const hero = makePerson('ilie')
  const { root } = hero,
    view = studio(),
    seen = new Set()
  const get = (name) => root.getObjectByName(name)
  const palm = get('LeftHand'),
    v = new Vector3(),
    target = v.clone()
  const local = new Matrix4()
  let time = 50,
    frames = 0,
    gap = Infinity,
    samples = 0
  let parcel
  try {
    for (const wardrobe of rack)
      for (const cargo of ['rescue', 'cheese']) {
        const label = wardrobe + ' / ' + cargo
        let leg, points, box, handle
        for (let j = 0; j < 263; j++) {
          const speed = j < 7 ? 0 : j < 65 ? 2.45 : j < 210 ? 6.42 : 4
          const action = { wardrobe, cargo, jump: j > 156 && j < 207 ? (j - 156) / 50 : 0, forward: speed }
          if (j >= 105 && j < 145) {
            action.strafe = -4
            action.forward = 0
          }
          if (j > 207) {
            action.strafe = j % 20 > 10 ? -3 : 3
            root.rotation.y += 0.077
            action.forward = -3
          }
          hero.animate((time += 1 / 60), speed, false, false, 0, action)
          root.updateMatrixWorld(true)
          if (!j) {
            parcel = get(cargo === 'cheese' ? 'Brânză de burduf' : 'Trusă Salvamont')
            leg = get(wardrobe === 'vacanta' ? 'Unirea · vacanta' : 'Ilie')
            points = leadingLeg(leg)
            const shape = volume(parcel, cargo)
            box = shape[0]
            handle = shape[1]
            verifyGeometry(hero, seen)
          }
          check(parcel.visible, label + ' disappeared')
          palm.localToWorld(target.set(0.041, 0.098, -0.006))
          check(parcel.getWorldPosition(v).distanceTo(target) < 0.0001, label + ' slipped off the palm')
          local.copy(parcel.matrixWorld).invert().multiply(leg.matrixWorld)
          for (const i of points) {
            leg.getVertexPosition(i, v).applyMatrix4(local)
            gap = Math.min(gap, box.distanceToPoint(v), handle.distanceToPoint(v))
            samples++
          }
          check(gap > 0.001, label + ' clipped the knee on frame ' + j)
          if (j === 72) view.draw(hero, label)
          frames++
        }
      }
    const conflicts = [
      [{ guard: 1 }],
      [{ dodge: 0.5, dodgeSide: 1 }],
      [{ fighting: true, punch: 0.43, combo: 3 }],
      [{ wrench: true, punch: 0.51, combo: 2 }],
      [{ signal: true, signalAim: true, aim: 1 }],
      [{ aim: 1, weapon: 'pulse' }],
      [{ down: 0.32 }],
      [{ rail: { x: 0.312, y: 1.291, z: -0.195 } }],
      [{ seat: 1, steer: 0.82 }],
      [{ audience: true }],
      [{ doorPhase: 0 }],
      [{ seat: 0.1, doorPhase: 0.27 }],
      [{ ring: true }],
      [{ bag: true }],
      [{ plate: true }],
      [{ task: 'work', hardHat: true }],
      [{ task: 'queue' }],
      [{ wardrobe: 'vacanta', row: { phase: 0.4, effort: 1 } }],
      [{ wardrobe: 'vacanta', swim: { phase: 0.5, effort: 1, immersion: 1 } }],
      [{}, true],
      [{}, false, true],
    ]
    for (const [action, carry = false, dance = false] of conflicts) {
      hero.animate(++time, 0, dance, carry, 0, { wardrobe: 'munte', cargo: 'cheese', ...action })
      check(!parcel.visible, 'Competing hand action ' + JSON.stringify(action))
      hero.animate(++time, 0, false, false, 0, { wardrobe: 'munte', cargo: 'rescue' })
      check(parcel.visible && parcel.name === 'Trusă Salvamont', 'Case stayed stowed')
    }
    hero.animate(++time, 0, false, false, 0, { wardrobe: 'munte' })
    check(!parcel.visible, 'Delivery left an item in the hand')
    return { frames, samples, clearanceMm: Math.round(gap * 1000), transitions: conflicts.length }
  } finally {
    view.close()
  }
}
