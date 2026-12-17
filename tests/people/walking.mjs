import { Vector3 } from 'three'
import { makePerson, preloadPeople } from '../../src/models/people.ts'
import { Simulation } from '../../src/simulation.ts'
import { surface } from './contacts.mjs'

function check(ok, label) {
  if (!ok) throw new Error(label)
}

function joint(m, name) {
  return m.root.getObjectByName(name)
}

// Compare the SAME skinned vertex on consecutive frames. Comparing the
// two lowest points instead counts a heel-to-toe roll as a slide.
function measureBoot(mesh, ids) {
  const xz = new Float32Array(ids.length * 2)
  let low = Infinity,
    slip = 0,
    samples = 0
  return {
    sample() {
      const last = low
      let speed = 0
      low = Infinity
      for (let j = 0; j < ids.length; j++) {
        const p = mesh.at(ids[j])
        if (p.y < low) {
          low = p.y
          speed = Math.hypot(p.x - xz[2 * j], p.z - xz[2 * j + 1]) * 60
        }
        xz[2 * j] = p.x
        xz[2 * j + 1] = p.z
      }
      if (last < 0.02 && low < 0.02) {
        slip += speed
        samples++
      }
      return low
    },
    mean() {
      check(samples > 6, 'Boot does not make sustained contact')
      return slip / samples
    },
  }
}

function travel(m, v, tag) {
  const mesh = surface(m)
  const feet = mesh.feet.map((ids) => measureBoot(mesh, ids))
  const action = { forward: v }
  m.root.rotation.y = 0.94
  for (let i = 0; i < 120; i++) {
    m.root.position.set((-Math.sin(0.94) * v * i) / 60, 0, (-Math.cos(0.94) * v * i) / 60)
    m.animate(5 + i / 60, v, false, false, 0, action)
    mesh.update()
    const a = feet[0].sample(),
      b = feet[1].sample()
    check(Math.min(a, b) > -0.009, tag + ' under the road at ' + i)
    if (v < 2) check(Math.min(a, b) < 0.024, tag + ' airborne while walking at ' + i)
  }
  const mean = (feet[0].mean() + feet[1].mean()) * 0.5
  check(mean < 0.27, tag + ' planted slip ' + mean + ' m/s')
  return Math.round(mean * 1000)
}

function idle(m, tag) {
  const mesh = surface(m)
  const anchors = ['LeftFoot', 'RightFoot', 'Hips'].map((name) => joint(m, name))
  const min = [Infinity, Infinity, Infinity],
    max = [-Infinity, -Infinity, -Infinity]
  const p = new Vector3()
  for (let i = 0; i < 36; i++) {
    m.animate(5 + i * 0.22, 0, false, false)
    mesh.update()
    check(
      mesh.soles().every((y) => Math.abs(y) < 0.009),
      tag + ' hovering during idle'
    )
    anchors.forEach((b, k) => {
      const x = b.getWorldPosition(p).x
      min[k] = Math.min(min[k], x)
      max[k] = Math.max(max[k], x)
    })
  }
  check(max[0] - min[0] < 0.002 && max[1] - min[1] < 0.002, tag + ' feet move with its hips')
  check(max[2] - min[2] > 0.021, tag + ' no weight transfer')
}

function transitions(outfit, task) {
  const m = makePerson('citizen', 3, outfit)
  const hands = ['LeftHand', 'RightHand'].map((n) => joint(m, n))
  const last = [new Vector3(), new Vector3()],
    p = new Vector3()
  let peak = 0
  for (let j = 0; j < 20; j++) {
    for (let i = 0; i < 36; i++) {
      const t = 3.76 + j * 0.64345 + i / 60
      const a = { task: i < 7 || i >= 28 ? undefined : task }
      m.animate(t, 0, false, false, 0, a)
      hands.forEach((hand, k) => {
        hand.localToWorld(p.set(0, 0.086, 0))
        if (i === 7 || i === 28) peak = Math.max(peak, p.distanceTo(last[k]))
        last[k].copy(p)
      })
      if (i === 11) {
        m.animate(t, 0, false, false, 0, a)
        hands.forEach((hand, k) => {
          hand.localToWorld(p.set(0, 0.086, 0))
          check(p.distanceTo(last[k]) < 0.00001, task + ' drifts on pause')
        })
      }
    }
  }
  check(peak < 0.025, task + ' snaps between gestures')
  return Math.ceil(peak * 1000)
}

function reverse() {
  const game = new Simulation(
    [],
    () => {},
    () => {},
    false
  )
  const h = game.hero,
    m = makePerson('ilie'),
    mesh = surface(m)
  const left = joint(m, 'LeftFoot'),
    anchor = new Vector3(),
    p = new Vector3()
  h.place({ x: 0, z: 0, yaw: 0 })
  game.viewYaw = 0
  let turn = false,
    step = 0
  for (const [ticks, code] of [[8], [40, 'KeyW'], [40, 'KeyS'], [30]]) {
    const keys = new Set(code ? [code, 'ShiftLeft'] : [])
    for (let i = 0; i < ticks; i++, step++) {
      game.step(keys, 1 / 60)
      m.root.position.set(h.x, 0, h.z)
      m.root.rotation.y = h.yaw
      m.animate(5 + step / 60, h.speed, false, false, 0, {
        forward: h.longitudinal,
        strafe: Math.cos(h.yaw) * h.velocity.x - Math.sin(h.yaw) * h.velocity.y,
      })
      mesh.update()
      const heels = mesh.soles()
      check(Math.min(...heels) > -0.01, 'Reversal underground at ' + step)
      if (step === 7) left.getWorldPosition(anchor)
      if (step >= 8 && step < 12) {
        left.getWorldPosition(p)
        check(p.distanceTo(anchor) < 0.012, 'Supporting boot slides on launch')
        check(heels[1] > 0.01, 'Free foot drags on launch')
      }
      if (code === 'KeyS' && h.speed < 0.5) {
        turn = true
        check(Math.min(...heels) < 0.01 && Math.max(...heels) > 0.035, 'No pivot through the turn')
      }
      if (step === 117)
        check(
          heels.every((y) => Math.abs(y) < 0.01),
          'Unsettled after braking'
        )
    }
  }
  check(turn, 'Missing change of direction')
}

export async function checkMovement() {
  await preloadPeople()
  const gait = {},
    switches = {}
  for (const v of [0.6, 1.61, 4.1, 7.4, 8.67]) gait[v] = travel(makePerson('ilie'), v, 'Ilie ' + v)
  idle(makePerson('ilie'), 'Ilie')
  for (let seed = 0; seed < 7; seed++) {
    const m = makePerson('citizen', seed)
    const name = m.root.children[0].getObjectByProperty('isSkinnedMesh', true).name
    idle(m, name)
    gait[name] = travel(m, 1.54, name)
  }
  for (const [outfit, task] of [
    ['shopper', 'queue'],
    ['clerk', 'serve'],
    ['factory', 'work'],
    ['neighbour', 'chat'],
    ['postman', 'greet'],
    ['factory', 'cheer'],
    [undefined, 'greet'],
  ]) {
    switches[(outfit ?? 'street') + ' ' + task] = transitions(outfit, task)
  }
  reverse()
  return { slipMmPerSecond: gait, switchMm: switches }
}
