import { Vector3 } from 'three'
import { makePerson, preloadPeople } from '../../src/models/people.ts'
import { oarlock, rowGrip } from '../../src/models/water-sports.ts'
import { studio, verifyGeometry } from './render.mjs'

const mm = (value) => Math.round(value * 1000)
const check = (pass, message) => {
  if (!pass) throw Error(message)
}
const sides = [
  [-1, 'Left'],
  [1, 'Right'],
]

// The centre of the loom runs along hand-local Z. Measure the actual
// skinned fingertips, so an open hand with a good wrist target still fails.
function checkGrip(m, side, prefix) {
  const mesh = m.root.getObjectByName('Ilie')
  const hand = m.root.getObjectByName(prefix + 'Hand')
  const toHand = hand.matrixWorld.clone().invert().multiply(mesh.matrixWorld)
  const {
    geometry: g,
    skeleton: { bones },
  } = mesh
  const p = new Vector3()
  const touch = new Map()
  for (const i of new Set(g.index.array)) {
    const n = bones[g.attributes.skinIndex.getX(i)].name
    if (!n.startsWith(hand.name)) continue
    mesh.getVertexPosition(i, p).applyMatrix4(toHand)
    const key = n.slice(hand.name.length).replace(/\d+$/, '') || 'palm'
    const d = Math.hypot(p.x + side * 0.041, p.y - 0.085)
    touch.set(key, Math.min(touch.get(key) ?? Infinity, d))
  }
  check(touch.size === 6, 'missing fingers on ' + prefix)
  for (const [key, d] of touch)
    check(d > 0.012 && d < 0.021, prefix + ' ' + key + ' distance from shaft centre ' + mm(d))
}

function boatClearance(m, mesh, row) {
  const toSeat = m.root.matrixWorld.clone().invert().multiply(mesh.matrixWorld)
  const v = new Vector3()
  const {
    skeleton: { bones },
    geometry: {
      attributes: { skinIndex },
    },
  } = mesh
  const soles = { LeftFoot: Infinity, RightFoot: Infinity }
  const shafts = sides.map(([side]) => {
    const lock = new Vector3().copy(oarlock(side))
    const axis = new Vector3().copy(rowGrip(side, row)).sub(lock).normalize()
    return { lock, axis }
  })
  const delta = new Vector3()
  let clearance = Infinity
  let gap = Infinity
  for (const i of new Set(mesh.geometry.index.array)) {
    mesh.getVertexPosition(i, v).applyMatrix4(toSeat)
    if (Math.abs(v.x) < 0.47 && Math.abs(v.z) < 0.135) gap = Math.min(gap, v.y)
    const joint = bones[skinIndex.getX(i)].name
    if (joint === 'LeftFoot' || joint === 'RightFoot') {
      soles[joint] = Math.min(soles[joint], v.y)
      check(v.z > -0.834 && v.z < -0.54, 'shoe outside the footboard')
    }
    // Include the end of the handle beyond the thumb. A wrist can track
    // perfectly while the last centimetres pass through the vest.
    if (/Hips|Spine|Leg/.test(joint)) {
      const { lock, axis } = shafts[v.x > 0 ? 1 : 0]
      const along = Math.min(0.666, Math.max(0, delta.subVectors(v, lock).dot(axis)))
      const distance = delta.addScaledVector(axis, -along).length()
      clearance = Math.min(clearance, distance - (along > 0.511 ? 0.019 : 0.025))
    }
  }
  for (const height of Object.values(soles))
    check(Math.abs(height + 0.38) < 0.003, 'sole missed the board ' + mm(height))
  return { gap, clearance }
}

export async function checkWater() {
  await preloadPeople()
  const surface = studio(),
    seen = new Set()
  let frames = 0,
    strokes = 0,
    grips = 0,
    peak = 0,
    transition = 0,
    shore = 0,
    mouth = Infinity,
    gripError = 0,
    shaft = Infinity,
    seat = 0
  function draw(m, name) {
    verifyGeometry(m, seen)
    surface.draw(m, name)
    frames++
  }
  function pose(m, t, state, speed = 0) {
    m.animate(t, speed, false, false, 0, { wardrobe: 'vacanta', forward: speed, ...state })
    m.root.updateMatrixWorld(true)
  }
  try {
    const hero = makePerson('ilie')
    for (const m of [hero, makePerson('citizen', 2, 'turist'), makePerson('citizen', 3, 'turist')]) {
      m.root.position.y = 1.19
      pose(m, 0, {})
      const cloth =
        m === hero
          ? m.root.getObjectByName('Unirea · vacanta')
          : m.root.getObjectByProperty('isLOD', true).levels[0].object.children.find((c) => c.isSkinnedMesh)
      const dry = cloth.geometry,
        skin = cloth.skeleton,
        dye = cloth.material
      // Surface, wrist, elbow, knee and toe paths are measured in the
      // actor's frame. The mouth marker is just below the head pivot.
      const bones = [
        'Head',
        'LeftHand',
        'RightHand',
        'LeftForeArm',
        'RightForeArm',
        'LeftFoot',
        'RightFoot',
        'LeftLeg',
        'RightLeg',
      ].map((n) => m.root.getObjectByName(n))
      const previous = bones.map(() => new Vector3()),
        point = new Vector3()
      function sample(i, full = true) {
        let max = 0
        for (let j = 0; j < bones.length; j++) {
          const joint = bones[j]
          if (j === 0) point.set(0, -0.025, 0.089)
          else if (j <= 2) point.set(0, 0.086, 0)
          else point.set(0, 0, 0)
          joint.localToWorld(point).sub(m.root.position)
          if (full && j === 0) mouth = Math.min(mouth, point.y)
          if (i) max = Math.max(max, previous[j].distanceTo(point))
          previous[j].copy(point)
        }
        return max
      }
      let wet
      for (const [effort, fast] of [
        [0, false],
        [0.66, false],
        [1, false],
        [0.61, true],
        [1, true],
      ]) {
        const t = 10 + 2 * strokes++
        for (let i = 0; i <= 120; i++) {
          const phase = i / 120
          pose(m, t + phase, { swim: { phase, effort, fast, immersion: 1 } })
          peak = Math.max(peak, sample(i))
          wet ??= cloth.geometry
          check(
            wet !== dry && wet === cloth.geometry && cloth.skeleton === skin && cloth.material === dye,
            'unstable water outfit'
          )
          if (effort === 1) {
            if (fast && (i === 0 || i === 60)) {
              const hand = previous[i === 0 ? 2 : 1]
              check(Math.abs(hand.y) < 0.035 && hand.z < -0.57, 'missed crawl entry')
            }
            const spread = previous[2].x - previous[1].x
            if (!fast && i === 0) check(spread < 0.2 && previous[2].z < -0.63, 'missed glide')
            if (!fast && i === 36) check(spread > 1.16, 'short pull')
          }
          if ((effort === 0 || effort === 1) && [0, 36, 90].includes(i)) draw(m, 'swimmer ' + i)
        }
      }
      for (const offset of [0, 0.17, 0.31, 0.48, 0.58, 0.77, 0.895]) {
        for (const target of [true, false]) {
          for (let i = 0; i < 60; i++) {
            const t = i / 120
            pose(m, t, { swim: { phase: offset + t, effort: 1, immersion: 1, fast: i >= 8 ? target : !target } })
            transition = Math.max(transition, sample(i))
          }
        }
      }
      // Include releasing sprint both before and after the swimmer
      // starts sculling. A retained crawl pose could pin the hips here.
      for (const [enter, release] of [
        [true, -1],
        [false, -1],
        [false, 0.75],
        [false, 0.59],
      ]) {
        for (let i = 0; i <= 120; i++) {
          const t = i / 120,
            immersion = enter ? t : 1 - t
          pose(m, t, { swim: { phase: t + 0.25, effort: 1, immersion, fast: immersion > release } }, 1.75)
          shore = Math.max(shore, sample(i, false))
        }
      }
      check(cloth.geometry === dry, 'lost the original outfit on shore')
    }
    check(
      peak < 0.091 && transition < 0.11 && shore < 0.116,
      'swimming joint jump (mm) ' + [peak, transition, shore].map(mm)
    )
    check(mouth > 0.018, 'mouth below waterline ' + mm(mouth))
    const layer = hero.root.getObjectByName('Unirea · vacanta')
    const dry = layer.geometry
    hero.root.position.y = 0.674
    let vest
    for (const effort of [0, 0.5, 1]) {
      for (let i = 0; i <= 120; i++) {
        const row = { effort, phase: i / 120 }
        pose(hero, 5 + row.phase, { row })
        vest ??= layer.geometry
        check(layer.geometry === vest && dry !== vest, 'unstable rowing vest')
        for (const [side, prefix] of sides) {
          const hand = hero.root.getObjectByName(prefix + 'Hand'),
            foot = hero.root.getObjectByName(prefix + 'Foot')
          const grip = hand.localToWorld(new Vector3(-side * 0.041, 0.085, 0)).sub(hero.root.position)
          const target = new Vector3().copy(rowGrip(side, row))
          gripError = Math.max(gripError, grip.distanceTo(target))
          const ankle = foot.getWorldPosition(new Vector3()).sub(hero.root.position)
          check(ankle.distanceTo(new Vector3(0.147 * side, -0.277, -0.637)) < 0.002, 'rower lost footrest')
          if (i % 30 === 0) checkGrip(hero, side, prefix)
          grips++
        }
        if (i % 30 === 0) draw(hero, 'rowing ' + effort + ' ' + i)
        if (i % 10 === 0 || (i >= 54 && i <= 62)) {
          const { gap, clearance } = boatClearance(hero, layer, row)
          seat = Math.max(seat, Math.abs(gap))
          shaft = Math.min(shaft, clearance)
        }
      }
    }
    check(gripError < 0.0013, 'lost rowing grip ' + mm(gripError))
    check(seat < 0.012, 'seat offset ' + mm(seat))
    check(shaft > 0.008, 'handle crossed the vest or thighs ' + mm(shaft))
    pose(hero, 7, {})
    check(layer.geometry === dry, 'lost the original shirt on landing')
    return {
      frames,
      strokes,
      grips,
      gripMM: mm(gripError),
      seatMM: mm(seat),
      shaftMM: mm(shaft),
      mouthMM: mm(mouth),
      strokeStepMM: mm(peak),
      switchStepMM: mm(transition),
      shoreStepMM: mm(shore),
    }
  } finally {
    surface.close()
  }
}
