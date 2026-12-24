import { Ray, Vector3 } from 'three'
import { makePerson } from '../../src/models/people.ts'

function check(ok, message) {
  if (!ok) throw Error(message)
}

// Test the indexed vertices on both bodies. The old short sleeves expose
// the elbow, while the other residents only have skin at their wrists.
export function checkWinterQueue(m, seed, near, far) {
  const v = new Vector3()
  for (const mesh of [near, far]) {
    const {
      index,
      attributes: { uv1, skinIndex, position },
    } = mesh.geometry
    const { bones, boneInverses } = mesh.skeleton
    for (const i of new Set(index.array)) {
      const joint = skinIndex.getX(i)
      if (Math.abs(uv1.getX(i) - 0.31) > 0.012 || !bones[joint].name.endsWith('ForeArm')) continue
      const arm = v.fromBufferAttribute(position, i).applyMatrix4(boneInverses[joint])
      check(arm.y > bones[joint].children[0].position.y - 0.075, 'Bare forearm on shopper ' + seed)
    }
  }
  if (![3, 5, 11].includes(seed)) return
  const layer = m.root.children[0].children.find((node) => node.name.startsWith('shopper · '))
  check(layer?.visible, 'Missing winter jacket on shopper ' + seed)
  const { skinIndex, skinWeight, position } = layer.geometry.attributes
  const { bones, boneInverses } = layer.skeleton
  for (const side of ['Left', 'Right']) {
    const arm = bones.findIndex((b) => b.name === side + 'ForeArm')
    let end = 0
    for (let i = 0; i < position.count; i++) {
      if (skinIndex.getZ(i) === arm && skinWeight.getZ(i) > 0.99)
        end = Math.max(end, v.fromBufferAttribute(position, i).applyMatrix4(boneInverses[arm]).y)
    }
    check(end > bones[arm].children[0].position.y - 0.026, 'Short cuff on shopper ' + seed)
  }
}

// Hair and cap follow the same head joint. Test the actual crown in bind
// space to catch single locks poking through a panel at conversation range.
function crown(body, shell) {
  const { bones, boneInverses } = body.skeleton
  const head = bones.findIndex((b) => b.name === 'Head')
  const frame = boneInverses[head]
  const at = (mesh, i) => new Vector3().fromBufferAttribute(mesh.attributes.position, i).applyMatrix4(frame)
  const { index, attributes } = shell
  const cap = new Map()
  for (let i = 0; i < attributes.position.count; i++) {
    if (attributes.skinIndex.getX(i) === head) cap.set(i, at(shell, i))
  }
  const facets = []
  let start = index.count
  for (let i = 0; i < index.count; i += 3) {
    const a = cap.get(index.getX(i))
    if (!a) continue
    start = Math.min(start, i)
    facets.push([a, cap.get(index.getX(i + 1)), cap.get(index.getX(i + 2))])
  }
  const ray = new Ray(new Vector3(0, 0.086, 0.004)),
    hit = new Vector3()
  let minimum = Infinity,
    strands = 0
  const base = body.geometry
  // Hair the crown flattens is left out of the outfit's index.
  for (const i of new Set(base.index.array)) {
    if (base.attributes.skinIndex.getX(i) !== head || base.attributes.uv1.getX(i) > 0.14) continue
    const tip = at(base, i)
    if (tip.y < 0.076) continue
    strands++
    ray.direction.subVectors(tip, ray.origin).normalize()
    const length = ray.origin.distanceTo(tip)
    let clearance = -Infinity
    for (const [a, b, c] of facets)
      if (ray.intersectTriangle(a, b, c, false, hit))
        clearance = Math.max(clearance, hit.distanceTo(ray.origin) - length)
    minimum = Math.min(minimum, clearance)
  }
  check(strands > 40 && minimum > 0.002, 'Ilie’s hair has broken through his cap')
  return { start, strands, clearanceMm: Math.round(minimum * 10000) / 10 }
}

export function checkPalton(draw) {
  const hero = makePerson('ilie'),
    original = makePerson('ilie')
  const pose = (action = {}, speed = 0, carry = false) => {
    for (const [m, wardrobe] of [
      [hero, 'palton'],
      [original, 'courier'],
    ]) {
      m.animate(1.74, speed, false, carry, 0, { wardrobe, ...action })
      m.root.updateMatrixWorld(true)
    }
    for (const joint of ['LeftHand', 'RightHand', 'LeftFoot', 'RightFoot', 'Head']) {
      const point = (m) => m.root.getObjectByName(joint).getWorldPosition(new Vector3())
      check(point(hero).distanceTo(point(original)) < 0.0001, 'Overcoat displaced ' + joint)
    }
  }
  pose()
  const main = hero.root.getObjectByName('Ilie')
  const layer = hero.root.getObjectByName('Unirea · palton')
  const shell = layer.geometry
  const { start, ...cap } = crown(main, shell)
  check(shell.attributes.uv?.array.every(Number.isFinite), 'Invalid wool coordinates')
  check(
    shell.index.count + main.geometry.index.count <
      original.root.getObjectByName('Ilie').geometry.index.count + 6000,
    'Street outfit triangle budget'
  )
  pose({ hardHat: true, task: 'work', taskPhase: 0.54 })
  check(
    layer.geometry.index === shell.index && layer.geometry.drawRange.count === start,
    'Cap under factory helmet'
  )
  draw(hero, 'palton factory')
  for (const [name, action, speed, carry] of [
    ['sprint', { forward: 7.6 }, 7.6],
    ['carry', {}, 0, true],
    ['kick', { fighting: true, punch: 0.43, combo: 3 }],
    ['spanner', { wrench: true, punch: 0.52, heavy: true }],
    ['signal', { signal: true, signalAim: true, aim: 1 }],
    ['reload', { signal: true, signalReload: 0.52, aim: 1 }],
    ['bench', { audience: true }],
    ['steer', { seat: 1, steer: 0.6 }],
  ]) {
    pose(action, speed, carry)
    check(layer.geometry === shell && layer.visible, 'Missing winter cap during ' + name)
    check(layer.morphTargetInfluences.every(Number.isFinite), 'Invalid scarf motion')
    draw(hero, 'palton ' + name)
  }
  return cap
}
