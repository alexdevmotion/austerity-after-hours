import { Vector3 } from 'three'
import { preloadPeople, makePerson } from '../../src/models/people.ts'

// Exercise the shipped, decoded GLBs in a development browser. A compile or
// bone-name check alone misses a mirrored strike and a pose that drifts on pause.
export async function checkMotion() {
  await preloadPeople()
  let samples = 0
  function check(condition, message) {
    if (!condition) throw Error(message)
  }
  for (const [role, seed] of [
    ['ilie', 0],
    ['citizen', 6],
    ['citizen', 5],
    ['citizen', 4],
    ['inspector', 0],
  ]) {
    const { animate, root, emitter } = makePerson(role, seed)
    const ring = role !== 'inspector'
    const label = role + ' ' + seed
    const point = (name, length = 0) => root.getObjectByName(name).localToWorld(new Vector3(0, length, 0))
    let time = 0
    function pose(action, speed = 0) {
      time += 1
      const draw = () => animate(time, speed, false, false, 0, action)
      draw()
      const before = ['LeftHand', 'RightHand', 'LeftFoot', 'RightFoot', 'Head'].map((name) => [name, point(name)])
      for (let frame = 0; frame < 5; frame++) draw()
      for (const [name, v] of before) {
        check(point(name).distanceTo(v) < 0.0001, label + ' drifts on pause at ' + name)
      }
      samples++
    }
    const stance = { fighting: true, ring }
    pose({ ...stance, guard: 1 })
    const gloves = root.getObjectsByProperty('name', role === 'ilie' ? 'Blue corner' : 'Red corner')
    check(gloves.filter((item) => item.visible).length === (ring ? 2 : 0), label + ' incorrect gloves')
    for (const [combo, heavy, side] of [
      [1, false, 'Left'],
      [2, false, 'Right'],
      [3, false, 'Left'],
      [1, true, 'Right'],
    ]) {
      const punch = heavy ? 0.52 : 0.43
      pose({ ...stance, combo, heavy, punch })
      const impact = point(side + 'Hand', ring ? 0.18 : 0.1)
      if (!ring && combo === 3 && !heavy) {
        const boot = point('LeftFoot')
        check(boot.y > 0.8 && boot.z < -0.75, label + ' kick misses its contact phase')
      } else {
        check(impact.z < -0.61 && impact.y > 1, label + ' misses its contact phase at ' + combo)
      }
      check(point('RightFoot').y < 0.17, label + ' unplanted support boot')
    }
    pose({ ...stance, dodge: 0.5, dodgeSide: -1, dodgeForward: 0 }, 8)
    const left = point('Head')
    pose({ ...stance, dodge: 0.5, dodgeSide: 1, dodgeForward: 0 }, 8)
    check(point('Head').x > left.x + 0.16, label + ' inverted sidestep')
    pose({})
    check(
      gloves.every((item) => !item.visible),
      label + ' still wearing gloves outside the ring'
    )
    if (role === 'inspector') {
      const sidearm = { raise: 0, pitch: 0, kick: 0, flash: 0 }
      pose({ sidearm }, 4)
      const gun = root.getObjectByName('Miliția / service pistol')
      const flash = root.getObjectByName('Miliția / muzzle')
      check(gun.visible && !flash.visible && point(flash.name).y < 1, 'Pistol not carried low during chase')
      sidearm.raise = 1
      pose({ sidearm })
      const muzzle = point(flash.name)
      check(muzzle.z < -0.75 && muzzle.y > 1.33 && muzzle.y < 1.56, 'Pistol does not line up with the sights')
      check(point('LeftHand').distanceTo(point('RightHand')) < 0.15, 'Support hand misses the grip')
      pose({ sidearm: { ...sidearm, kick: 1, flash: 1 } })
      check(flash.visible && point(flash.name).y > muzzle.y + 0.08, 'No muzzle rise at discharge')
      pose({ sidearm: { ...sidearm, pitch: -0.36 } })
      check(!flash.visible && point(flash.name).y > muzzle.y + 0.16, 'Uphill aim inverted')
      pose({ ...stance, punch: 0.43 })
      check(!gun.visible, 'Pistol left in hand during melee')
    }
    if (role !== 'ilie') continue
    pose({ fighting: true, punch: 0.43, combo: 3 })
    check(point('LeftFoot').z < -0.75, 'Street finisher lost its kick')
    pose({ wardrobe: 'vacanta' })
    const support = point('LeftFoot')
    for (const reach of [0.61, 0.91, 1.18]) {
      pose({ wardrobe: 'vacanta', beachKick: { phase: 0.25, reach } })
      const kick = point('RightFoot')
      check(Math.abs(kick.z + reach - 0.41) < 0.06 && Math.abs(kick.y - 0.25) < 0.04, 'Missed beach ball')
      check(point('LeftFoot').distanceTo(support) < 0.02, 'Supporting foot slid on the sand')
    }
    for (const weapon of ['pulse', 'scatter', 'arc']) {
      const ready = { aim: 1, weapon, strafe: -2.36 }
      pose(ready, 2.36)
      const normal = emitter.getWorldPosition(new Vector3())
      check(normal.z < -0.61, weapon + ' light anchored behind the hand')
      for (const other of ['pulse', 'scatter', 'arc']) {
        check(root.getObjectByName('Induction / ' + other).visible === (other === weapon), 'Stale signal model')
      }
      pose({ ...ready, recharge: 0.5 }, 2.36)
      check(emitter.getWorldPosition(new Vector3()).y < normal.y - 0.12, weapon + ' recharge lost its movement')
      pose({ ...ready, fire: 1, pitch: -0.8 }, 2.36)
      check(emitter.getWorldPosition(new Vector3()).y > normal.y + 0.25, weapon + ' high aim inverted')
    }
    pose({ seat: 1 })
    check(!root.getObjectByName('Canal 0 / induction cuff').visible, 'Signal carried into the vehicle')
  }
  return { rigs: 5, samples }
}
