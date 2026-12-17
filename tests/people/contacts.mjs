import { Box3, Vector3 } from 'three'
import { makeCar, makeCruiser, makePatrolVan } from '../../src/models/vehicles.ts'
import { vehicleFor, vanStyle } from '../../src/fleet.ts'
import { circus } from '../../src/outer.ts'

const sides = ['Left', 'Right']
function check(ok, message) {
  if (!ok) throw new Error(message)
}

/** A bone position alone misses floating boots and 3D props penetrating
 * skin. Sample the decoded, skinned vertices that are actually drawn. */
export function surface(model) {
  const mesh = model.root.children[0].getObjectByProperty('isSkinnedMesh', true)
  const { bones } = mesh.skeleton
  const indices = Array.from(new Set(mesh.geometry.index.array))
  const { skinIndex } = mesh.geometry.attributes
  const select = (re) => indices.filter((i) => re.test(bones[skinIndex.getX(i)].name))
  const hands = sides.map((s) => select(new RegExp('^' + s + 'Hand')))
  const feet = sides.map((s) => select(new RegExp('^' + s + '(Foot|Toe)')))
  const p = new Vector3()
  function bounds(ids) {
    const box = new Box3()
    for (const i of ids) box.expandByPoint(mesh.getVertexPosition(i, p).applyMatrix4(mesh.matrixWorld))
    return box
  }
  function update() {
    model.root.updateMatrixWorld(true)
    mesh.skeleton.update()
  }
  const soles = () => feet.map((ids) => bounds(ids).min.y)
  const at = (i) => mesh.getVertexPosition(i, p).applyMatrix4(mesh.matrixWorld)
  return { hands, feet, at, soles, update, bounds, select }
}

export function checkQueue(m, label) {
  const s = surface(m)
  s.update()
  for (const height of s.soles()) check(Math.abs(height) < 0.009, label + ' hovering at rest')
  const bag = m.root.children[0].children.find((o) => o.visible && o.name.startsWith('Sacoșă'))
  check(bag, label + ' missing shopping bag')
  const target = bag.getWorldPosition(new Vector3())
  const nearest = Math.min(...s.hands[0].map((i) => s.at(i).distanceTo(target)))
  check(nearest < 0.034, label + ' missed the bag handles')
  check(new Box3().setFromObject(bag).min.y > 0.23, label + ' dragging the bag')
}

// Nae and Viorica trade lines in place. Sample the decoded right hand in
// the moving card's own frame, including the instant the speaker changes.
export function checkExchange(m, seed) {
  const { root } = m
  const hand = root.getObjectByName('RightHand')
  const head = root.getObjectByName('Head')
  const face = root.children[0].getObjectByProperty('isSkinnedMesh', true).morphTargetInfluences
  const gaze = new Vector3(0.22, 1.55, -1.35)
  const s = surface(m)
  const previous = new Vector3()
  for (let i = 0; i < 174; i++) {
    const speaking = i > 30 && i < 106
    m.animate(i / 30, 0, false, false, 0, { task: 'queue', speaking, gaze })
    s.update()
    const palm = hand.localToWorld(new Vector3(0, 0.086, 0))
    check(!i || previous.distanceTo(palm) < 0.054, 'Shopper hand jumps between turns')
    previous.copy(palm)
    const eye = head
      .worldToLocal(gaze.clone())
      .sub(new Vector3(0, 0.034, 0.073))
      .normalize()
    check(eye.z > 0.965 && Math.hypot(eye.x - 0.36 * face[3], eye.y - 0.31 * face[4]) < 0.06, 'Shopper gaze')
    check(speaking || face[1] === 0, 'Listener keeps talking')
    if (i % 15) continue
    const card = root.getObjectByName('Cartelă')
    if (seed === 8) {
      check(!card?.visible, 'Viorica should have one hand free')
      continue
    }
    let thumb = false,
      index = false
    for (const vertex of s.hands[1]) {
      const p = s.at(vertex)
      const reach = hand.worldToLocal(p.clone()).y
      card.worldToLocal(p)
      if (Math.abs(p.x) > 0.072 || p.y < -0.018 || p.y > 0.071 || Math.abs(p.z) > 0.003) continue
      if (reach > 0.106 && p.z > 0) index = true
      if (reach < 0.105 && p.z < 0) thumb = true
    }
    check(card.visible && thumb && index, 'Nae lost the pinch on his ration card')
  }
}

// Cabinet lip distance and top in the shopkeeper's frame in metres.
// The resident root is 29 mm above the base of each shop.
const counters = { 3: [0.4395, 0.928], 5: [0.525, 1.0945], 8: [0.451, 1.03], 10: [0.458, 1.03] }
export function checkClearance(m, seed) {
  const [depth, level] = counters[seed]
  const s = surface(m)
  return (phase, parcel) => {
    s.update()
    const above = (p) => p.z >= -depth || p.y + 0.029 > level
    for (const hand of s.hands)
      check(
        hand.every((i) => above(s.at(i))),
        'Palm through counter on clerk ' + seed + ' at ' + phase + '%'
      )
    if (parcel?.visible)
      check(above(new Box3().setFromObject(parcel).min), 'Parcel through counter on clerk ' + seed)
  }
}

export function checkTravel(m, draw) {
  const pose = (t, action, speed = 0) => m.animate(t, speed, false, false, 0, action)
  pose(1, { bag: true, task: 'queue', taskPhase: 0.54 })
  checkQueue(m, 'Ilie')
  const s = surface(m)
  for (const pace of [4.1, 7.4]) {
    const heights = [[], []]
    for (let i = 0; i < 80; i++) {
      pose(pace + i / 60, { forward: pace }, pace)
      s.update()
      s.soles().forEach((h, k) => heights[k].push(h))
    }
    for (const samples of heights) {
      check(Math.abs(Math.min(...samples)) < 0.009, 'Foot misses stance at ' + pace + ' m/s')
      check(Math.max(...samples) > 0.28, 'Foot drags at ' + pace + ' m/s')
    }
  }
  let t = 10
  for (const style of [0, 8, 9, 10, vanStyle]) {
    const { seatX, seatY, seatZ, heavy } = vehicleFor({ style })
    const car = style === 8 ? makeCruiser(true) : style === vanStyle ? makePatrolVan() : makeCar('dacia', style)
    m.root.position.set(-seatX, seatY, seatZ)
    for (const steer of [-1, -0.54, 0, 0.54, 1]) {
      pose(++t, { vehicle: style, seat: 1, steer })
      s.update()
      const grip = sides.map((side, j) => {
        const local = new Vector3((j === 0 ? 1 : -1) * (heavy ? 0.048 : 0.042), heavy ? 0.054 : 0.056, -0.008)
        const wrist = m.root.getObjectByName(side + 'Hand')
        const p = car.helm.worldToLocal(wrist.localToWorld(local))
        check(Math.hypot(Math.hypot(p.x, p.y) - 0.163, p.z) < 0.006, 'Lost grip on wheel ' + style)
        return p.y
      })
      const travel = grip[0] - grip[1]
      check(steer ? Math.sign(steer) * travel > 0.16 : Math.abs(travel) < 0.002, 'Driver not steering ' + style)
      for (const h of s.soles())
        check(Math.abs(h - seatY - (heavy ? 0.087 : 0.365)) < 0.01, 'Misplaced foot in car ' + style)
    }
  }

  m.root.position.set(0, 0.009, 0)
  pose(++t, { audience: true, wardrobe: 'cojoc', bag: true })
  s.update()
  const hips = s.select(/^(Hips|(Left|Right)UpLeg)/)
  const cushion = Math.min(
    ...hips.map((i) => {
      const p = s.at(i)
      return Math.abs(p.z) < 0.12 ? p.y : Infinity
    })
  )
  check(Math.abs(cushion - circus.seatHeight) < 0.006, 'Hovering over the front row')
  check(
    s.hands.every((h) => s.bounds(h).max.y < 0.76),
    'Hands still on steering wheel'
  )
  draw(m, 'Front row')
  const gaps = []
  for (let i = 0; i < 64; i++) {
    pose(t + 1 + i / 120, { audience: true, clapping: true, wardrobe: 'tribuna' })
    s.update()
    const [left, right] = s.hands.map(s.bounds)
    gaps.push(right.min.x - left.max.x)
    check(
      s.soles().every((y) => Math.abs(y) < 0.007),
      'Boot off the floor during applause'
    )
  }
  check(
    Math.abs(Math.min(...gaps)) < 0.009 && Math.max(...gaps) > 0.22,
    'Applause misses contact or never releases'
  )
  draw(m, 'Applause')
  m.root.position.set(0, 0, 0)
}
