import { Box3, Matrix4, Triangle, Vector3 } from 'three'
import { makePerson, preloadPeople } from '../../src/models/people.ts'
import { VOLLEY_CONTACT, VOLLEY_HIT } from '../../src/models/volley.ts'
import { studio, verifyGeometry } from './render.mjs'

const mm = (v) => Math.round(v * 1000)
const check = (condition, label) => {
  if (!condition) throw Error(label)
}
const bone = (m, name) => m.root.worldToLocal(m.root.getObjectByName(name).getWorldPosition(new Vector3()))

// Test the *skinned* surface. The hands on three of the four rigs are
// rigid meshes, and a dig should meet the forearms before the fingertips.
function sample(m, ball) {
  const inv = m.root.matrixWorld.clone().invert()
  const bounds = new Box3()
  const near = { Left: Infinity, Right: Infinity }
  const sole = { Left: Infinity, Right: Infinity }
  const triangle = new Triangle(),
    closest = new Vector3()
  m.root.traverseVisible((mesh) => {
    if (!mesh.isSkinnedMesh || mesh.name === 'Distant' || mesh.parent.name === 'Distant') return
    const {
      index,
      attributes: { skinIndex },
    } = mesh.geometry
    const toRoot = new Matrix4().multiplyMatrices(inv, mesh.matrixWorld)
    const points = []
    function vertex(i) {
      return (points[i] ??= mesh.getVertexPosition(i, new Vector3()).applyMatrix4(toRoot))
    }
    for (let i = 0; i < index.count; i += 3) {
      const a = index.getX(i)
      const joint = mesh.skeleton.bones[skinIndex.getX(a)].name
      const side = joint.startsWith('Left') ? 'Left' : 'Right'
      const shoe = joint === side + 'Foot'
      const arm = joint.startsWith(side + 'Hand') || joint === side + 'ForeArm'
      if (ball && !arm && !shoe) continue
      const x = vertex(a),
        y = vertex(index.getX(i + 1)),
        z = vertex(index.getX(i + 2))
      if (!ball) bounds.expandByPoint(x).expandByPoint(y).expandByPoint(z)
      if (shoe) sole[side] = Math.min(sole[side], x.y, y.y, z.y)
      if (arm && ball) {
        triangle.set(x, y, z).closestPointToPoint(ball, closest)
        near[side] = Math.min(near[side], closest.distanceTo(ball) - 0.105)
      }
    }
  })
  return { bounds, near, sole }
}

// Measure the offered booklet in its own frame, including the tilt of
// the palm. A fingertip touching the top should never emerge underneath it.
function reception(draw, dress) {
  const m = makePerson('citizen', 10, 'btt')
  const skin = dress(m).parent
  const {
    geometry: g,
    skeleton: { bones },
  } = skin
  const fingers = [...new Set(g.index.array)].filter((i) =>
    bones[g.attributes.skinIndex.getX(i)].name.startsWith('RightHand')
  )
  const at = new Vector3()
  let gap = 0
  for (const p of [0.49, 0.54, 0.59]) {
    m.animate(p * 3.72, 0, false, false, 0, { task: 'serve', taskPhase: p, speaking: true })
    draw(m, 'B.T.T. ticket')
    const ticket = m.root.getObjectByName('Bilet B.T.T.')
    check(ticket?.visible && !m.root.getObjectByName('Pachet')?.visible, 'reception prop')
    const support = ticket.worldToLocal(m.root.getObjectByName('LeftHand').localToWorld(at.set(0, 0.086, 0)))
    check(
      Math.abs(support.x) < 0.04 && Math.abs(support.y + 0.018) < 0.003 && Math.abs(support.z) < 0.02,
      'booklet grip'
    )
    const toTicket = ticket.matrixWorld.clone().invert().multiply(skin.matrixWorld)
    let low = Infinity
    for (const i of fingers) {
      skin.getVertexPosition(i, at).applyMatrix4(toTicket)
      if (Math.abs(at.x) < 0.07 && Math.abs(at.z) < 0.051) low = Math.min(low, at.y)
    }
    gap = Math.max(gap, Math.abs(low - 0.013))
  }
  check(gap < 0.012, 'right fingertip gap ' + mm(gap))
  m.animate(4.5, 0, false, false)
  draw(m, 'B.T.T. idle')
  check(!m.root.getObjectByName('Bilet B.T.T.').visible, 'booklet in idle')
  return mm(gap)
}

export async function checkSummer() {
  await preloadPeople()
  const surface = studio(),
    seen = new Set()
  let frames = 0,
    contacts = 0,
    maximum = 0,
    elbow = 0,
    headroom = Infinity,
    low = Infinity
  let drift = 0,
    steps = 0
  let nearTriangles = 0,
    farTriangles = 0
  function draw(m, name) {
    verifyGeometry(m, seen)
    surface.draw(m, name)
    frames++
  }
  function dress(m) {
    const lod = m.root.getObjectByProperty('isLOD', true)
    const near = lod.levels[0].object.children.find((c) => c.isSkinnedMesh)
    const far = lod.levels[1].object.children.find((c) => c.isSkinnedMesh)
    const a = near.geometry.index.count / 3,
      b = far.geometry.index.count / 3
    check(a > 0 && b > 0 && b < a * 0.45, 'distant silhouette')
    check(near.skeleton === far.skeleton && near.material === far.material, 'duplicated skeleton or material')
    nearTriangles += a
    farTriangles += b
    return near
  }
  function disco(m) {
    m.root.position.set(0, 0, 0)
    m.root.rotation.y = 0
    for (let direction = 0; direction < 4; direction++) {
      const horizontal = direction === 0 || direction === 3,
        sign = direction < 2 ? -1 : 1
      const planted = sign < 0 ? 'RightFoot' : 'LeftFoot'
      let start
      for (let j = 0; j <= 32; j++) {
        const phase = j / 32
        const w = Math.sin(Math.PI * phase) ** 2
        m.root.position.set(horizontal ? sign * 0.145 * w : 0, 0, horizontal ? 0 : sign * 0.112 * w)
        const disco = { direction, phase }
        m.animate(5.5 + (direction + phase) * 0.46875, 0, true, false, 0, { wardrobe: 'vacanta', disco })
        const at = m.root.getObjectByName(planted).getWorldPosition(new Vector3())
        start ??= at
        drift = Math.max(drift, start.distanceTo(at))
        if (j !== 16) continue
        const l = bone(m, 'LeftHand'),
          r = bone(m, 'RightHand'),
          hip = bone(m, 'Hips')
        if (horizontal) {
          const reach = direction === 0 ? bone(m, 'LeftArm').x - l.x : r.x - bone(m, 'RightArm').x
          check(reach > 0.29, 'side step short of the leading shoulder')
        } else check(direction === 1 ? r.y > 1.615 : Math.max(l.y, r.y) < hip.y + 0.244, 'vertical step')
        draw(m, 'disco ' + direction)
      }
      steps++
    }
    check(drift < 0.003, 'planted foot drift ' + mm(drift))
  }
  try {
    const hero = makePerson('ilie')
    const players = [hero, ...[0, 1, 2].map((i) => makePerson('citizen', i, 'sportiv'))]
    for (const [idx, m] of players.entries()) {
      if (idx) dress(m)
      m.root.rotation.y = 0.56
      m.root.position.set(0.13, 0, 0.03)
      const act = { wardrobe: 'vacanta', volley: 'ready', volleyPhase: 0 }
      m.animate(0.5, 0, false, false, 0, act)
      draw(m, 'ready')
      if (idx === 0 || idx === 2) {
        m.animate(0.5, 0, false, false, 0, { ...act, serving: true })
        draw(m, 'service')
        const { near } = sample(m, new Vector3(0.18, 1.04, -0.43))
        for (const n of Object.values(near)) check(Math.abs(n) < 0.015, 'loose service grip ' + mm(n))
      }
      for (const [v, target] of Object.entries(VOLLEY_CONTACT)) {
        act.volley = v
        for (const speed of [0, 4.5]) {
          const ball = new Vector3().copy(target)
          const start = 0.5 + contacts * 0.9
          const peak = v === 'spike' ? 0.95 : v === 'serve' ? 0.25 : 0
          let previous
          for (let j = 0; j <= 100; j++) {
            const phase = j / 100
            act.volleyPhase = phase
            act.jump = peak * Math.max(0, 1 - ((phase - VOLLEY_HIT) / 0.405) ** 2)
            m.root.position.y = act.jump
            act.forward = speed
            m.animate(start + j * 0.008, speed, false, false, 0, act)
            const arm = bone(m, 'RightForeArm')
            if (previous) elbow = Math.max(elbow, previous.distanceTo(arm))
            previous = arm
            if (phase !== VOLLEY_HIT) continue
            const label = idx + ' ' + v + ' @ ' + speed
            draw(m, label)
            const { near, sole } = sample(m, ball)
            for (const side of v === 'dig' ? ['Left', 'Right'] : ['Right']) {
              const d = Math.abs(near[side])
              check(d < 0.047, label + ' ' + side + ' missed by ' + mm(d) + ' mm')
              maximum = Math.max(maximum, d)
            }
            if (!peak) for (const d of Object.values(sole)) check(Math.abs(d) < 0.005, label + ' heel ' + mm(d))
            contacts++
          }
        }
      }
    }
    check(contacts === 32, 'incomplete contact sweep')
    check(elbow < 0.08, 'elbow snap ' + mm(elbow))
    const summer = hero.root.getObjectByName('Unirea · vacanta')
    const kit = summer.geometry
    for (const action of [
      { ring: true },
      { wardrobe: 'palton' },
      { wardrobe: 'courier' },
      { wardrobe: 'vacanta' },
    ]) {
      hero.animate(34, 0, false, false, 0, action)
      draw(hero, 'change')
      check(
        (summer.visible && summer.geometry === kit) === (action.wardrobe === 'vacanta'),
        'summer outfit leaked'
      )
    }
    disco(hero)
    for (let i = 0; i < 8; i++) {
      const m = makePerson('citizen', i, 'turist'),
        garment = dress(m)
      const street = garment.geometry
      m.animate(0.3, 0, false, false)
      draw(m, 'tourist ' + i)
      const { sole, bounds } = sample(m)
      check(bounds.max.y > 1.64 && bounds.max.y < 1.81, 'visitor height ' + i + ' ' + bounds.max.y)
      for (const h of Object.values(sole)) check(Math.abs(h) < 0.006, 'idle foot ' + i + ' ' + mm(h))
      m.root.rotation.y = 1.27
      for (const t of [0.18, 1.27, 2.52, 3.98]) {
        m.animate(t, 0, false, false, 0, { towel: true })
        m.root.updateMatrixWorld(true)
        const { bounds: b, sole } = sample(m)
        headroom = Math.min(headroom, 1.005 + b.min.z, 1.005 - b.max.z, 0.515 + b.min.x, 0.515 - b.max.x)
        low = Math.min(low, b.min.y)
        check(b.min.z < -0.4 && b.max.z > 0.752 && headroom > 0, 'towel orientation or size ' + i)
        check(b.min.y > -0.011, 'towel penetration ' + i + ' ' + mm(b.min.y))
        for (const h of Object.values(sole)) check(Math.abs(h) < 0.005, 'resting heel ' + i)
      }
      draw(m, 'towel ' + i)
      m.root.rotation.y = 0
      m.animate(4.1, 0, true, false)
      const wrist = bone(m, 'LeftHand')
      let dance = 0
      for (const dt of [0.19, 0.38, 0.57, 0.76]) {
        m.animate(4.1 + dt, 0, true, false)
        dance = Math.max(dance, wrist.distanceTo(bone(m, 'LeftHand')))
      }
      check(dance > 0.05, 'still dancer ' + i)
      check(garment.geometry === street, 'seated hem not released')
      draw(m, 'dance ' + i)
      disco(m)
    }
    const ticketMM = reception(draw, dress)
    return {
      frames,
      contacts,
      gapMM: mm(maximum),
      elbowStepMM: mm(elbow),
      steps,
      driftMM: mm(drift),
      towelMarginMM: mm(headroom),
      lowestMM: mm(low),
      ticketMM,
      nearTriangles,
      farTriangles,
    }
  } finally {
    surface.close()
  }
}
