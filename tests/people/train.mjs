import { Box3, Vector3 } from 'three'
import { crowdModels } from '../../src/city/metro/train-riders.ts'
import { seatPitch } from '../../src/city/metro/train-layout.ts'
import { makePerson } from '../../src/models/people.ts'

const pole = new Vector3(0.312, 1.26, -0.195)
const controls = [new Vector3(-0.355, 0.87, -0.455), new Vector3(0.354, 0.927, -0.446)]
function check(ok, label) {
  if (!ok) throw new Error(label)
}

function seatFit(m, label) {
  m.root.updateMatrixWorld(true)
  const p = new Vector3(),
    bounds = new Box3()
  let support = Infinity,
    left = Infinity,
    right = Infinity,
    back = 0
  m.root.traverseVisible((mesh) => {
    if (!mesh.isSkinnedMesh || mesh.name === 'Distant') return
    const { index, attributes } = mesh.geometry
    const bones = mesh.skeleton.bones
    for (const i of new Set(index.array)) {
      mesh.getVertexPosition(i, p).applyMatrix4(mesh.matrixWorld)
      bounds.expandByPoint(p)
      // The top of the vinyl cushion is below shoulder height. A high
      // bun can sit above the seat, but must still clear the wall.
      if (p.y < 0.875) back = Math.max(back, p.z)
      if (p.z > -0.207 && p.z < 0.207) support = Math.min(support, p.y)
      const name = bones[attributes.skinIndex.getX(i)].name
      if (name.startsWith('Left')) left = Math.min(left, p.y)
      if (name.startsWith('Right')) right = Math.min(right, p.y)
    }
  })
  check(Math.abs(left) < 0.006 && Math.abs(right) < 0.006, label + ' shoe to floor')
  check(Math.max(bounds.max.x, -bounds.min.x) < seatPitch * 0.5 + 0.002, label + ' reaches into next seat')
  check(back < 0.178 && bounds.max.z < 0.267 && bounds.min.z > -0.655, label + ' backrest or aisle clearance')
  check(support > 0.381 && support < 0.465, label + ' seat cushion')
}

// Sample the bent fingers on both sides of the metalwork with the
// carriage translated and rotated, including at the end of each sway.
function verifyGrip(m, driver, label) {
  const root = m.root
  const mesh = root.children[0].getObjectByProperty('isSkinnedMesh', true)
  const { index, attributes } = mesh.geometry
  const fingers = [[], []]
  for (const i of new Set(index.array)) {
    const hand = mesh.skeleton.bones[attributes.skinIndex.getX(i)].name
    if (hand === 'LeftHand') fingers[0].push(i)
    if (hand === 'RightHand') fingers[1].push(i)
  }
  root.position.set(13, 0.217, -41)
  root.rotation.y = 1.81
  const p = new Vector3()
  const action = driver ? { audience: true, operator: true } : { rail: pole }
  for (let i = 0; i < 24; i++) {
    m.animate(i * 0.227, 0, false, false, 0, action)
    root.updateMatrixWorld(true)
    for (const side of driver ? [0, 1] : [1]) {
      const target = driver ? controls[side] : pole
      let nearest = Infinity,
        front = 0,
        back = 0
      for (const j of fingers[side]) {
        mesh.getVertexPosition(j, p).applyMatrix4(mesh.matrixWorld)
        root.worldToLocal(p).sub(target)
        const gap = driver ? p.length() - 0.034 : Math.hypot(p.x, p.z) - 0.019
        nearest = Math.min(nearest, gap)
        if (gap < 0.012) p.z < 0 ? front++ : back++
      }
      check(nearest > -0.004 && nearest < 0.007 && front > 2 && back > 2, label + ' grip at sample ' + i)
    }
  }
  root.rotation.y = 0
  root.position.set(0, 0, 0)
}

/** The coach roster also determines wardrobe, arm length, stature and
 * the particular pairs of riders that share a bench. */
export function checkTransit(draw) {
  const stock = crowdModels()
  const looks = new Set()
  let seats = 0,
    holds = 0
  try {
    for (const { members } of stock.cars)
      for (const { seed, outfit, seated, driver } of members) {
        if (!seated && seed < 211) continue
        const m = makePerson('citizen', seed, outfit)
        const actor = m.root.children[0]
        const mesh = actor.getObjectByProperty('isSkinnedMesh', true),
          standing = mesh.geometry
        const label = 'Metro ' + seed + ' ' + outfit + (driver ? ' cab' : '')
        const width = actor.scale.x
        if (seated && !driver) {
          for (const t of [0.2, 2.1, 5.74]) {
            m.animate(t, 0, false, false, 0, { audience: true })
            seatFit(m, label)
            check(
              !m.root.children[0].children.some((c) => c.visible && c.name.startsWith('Sacoșă')),
              label + ' hanging groceries'
            )
          }
          seats++
          if (!looks.has(outfit)) draw(m, label)
          looks.add(outfit)
        } else {
          verifyGrip(m, driver, label)
          draw(m, label)
          holds += driver ? 2 : 1
        }
        m.animate(7, 0, false, false, 0, {})
        check(mesh.geometry === standing && actor.scale.x === width, label + ' lost street clothes')
      }
    check(holds >= 6 && seats > 30, 'Missing carriage actors')
    return { seats, holds }
  } finally {
    stock.dispose()
  }
}
