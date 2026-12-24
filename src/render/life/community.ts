import { groundY } from '../carpati/grade.ts'
import * as T from 'three'
import { makePerson, makeQueueBag } from '../../models/people.ts'
import { distance } from '../../world.ts'
import { collective, type Resident } from '../../life/residents.ts'
import { crafts, type Handwork } from '../borgo/crafts.ts'
import type { ColdAir } from './breath.ts'
import type { Simulation } from '../../simulation.ts'

type Citizen = ReturnType<typeof makePerson>

function neighbours(scene: T.Scene, index: number, citizen: Resident, camera: T.PerspectiveCamera, air: ColdAir) {
  const { pos: p, seed, ref, outfit, task, seller, recipient } = citizen
  let actor: Citizen | undefined
  let handwork: Handwork | undefined
  return (g: Simulation, tick: number) => {
    const body = g.life.residents.actors[index]
    const range = distance(g.player, p)
    if (!body?.active || range > 60) {
      if (actor) actor.root.visible = false
      return
    }
    const entering = !actor?.root.visible
    if (!actor) {
      actor = makePerson('citizen', seed, outfit)
      actor.root.name = ref
      actor.root.position.set(p.x, 0.021, p.z)
      actor.root.rotation.y = p.yaw
      scene.add(actor.root)
      air.add(actor.root, index + 23)
      handwork = crafts[ref]?.()
      if (handwork) actor.root.children[0].add(handwork.prop)
    }
    actor.root.visible = true
    if (!entering && !g.life.form && range > 12 && (tick + index) % (range > 30 ? 6 : 3)) return
    const t = g.time + seed * 0.174 + g.life.panelTime
    const handover = recipient !== undefined && g.life.panel === 'waybill'
    const close = range < 4.8 || handover
    actor.root.position.set(body.x, groundY(body) + 0.029 + body.lift, body.z)
    actor.root.rotation.set(0, body.yaw, body.fall?.roll ?? 0, 'YXZ')
    const counter = seller && g.life.lines[seller === 'ration' ? 0 : 1].serving
    const handoff = typeof counter === 'number' && counter > 0 && !g.life.form
    const speaking =
      ((g.life.form?.speaker === ref && g.life.panel !== 'phone') ||
        (g.lineEnd > g.time && g.dialogue.startsWith(ref + '|'))) &&
      (close || (range < 7 && !!g.life.form))
    const asking = speaking && !!g.life.form
    const gesture =
      ref === 'Dumitru' && g.life.sunday.phase === 'pump'
        ? 'serve'
        : handoff || (seller && asking)
          ? 'serve'
          : asking
            ? 'chat'
            : task === 'serve' && !close
              ? 'work'
              : task === 'greet' && !close
                ? 'chat'
                : task
    const steady = !!handwork && body.speed < 0.18 && !body.down && !body.fall && !body.reaction
    if (handwork) {
      handwork.prop.visible = steady
      handwork.clock = g.time
      handwork.rest = close
    }
    actor.animate(t, body.speed, false, false, body.reaction, {
      bag: handover,
      choreography: steady ? handwork?.show : undefined,
      speaking,
      gaze: speaking ? camera.position : undefined,
      task: body.speed > 0.18 || body.down || body.fall ? undefined : gesture,
      taskPhase: handoff ? 1 - counter : undefined,
      forward: body.longitudinal,
      down: body.down,
    })
  }
}

function queuePeople(scene: T.Scene, line: number, air: ColdAir) {
  const people: Citizen[] = []
  let bag: ReturnType<typeof makeQueueBag> | undefined
  return (g: Simulation, tick: number) => {
    const q = g.life.lines[line]
    if (q.status === 'held') {
      if (!bag) {
        bag = makeQueueBag(line + 4)
        scene.add(bag)
      }
      const p = q.goal
      bag.visible = true
      bag.position.set(p.x, 0.036, p.z)
      bag.rotation.y = p.yaw + Math.PI - 0.3
    } else if (bag) bag.visible = false
    for (let i = 0; i < Math.max(q.people.length, people.length); i++) {
      const row = q.people[i]
      let m = people[i]
      if (!row?.body.active || distance(g.player, row.body) > 55) {
        if (m) m.root.visible = false
        continue
      }
      const a = row.body,
        near = distance(g.player, a) < 15
      if (!m) {
        m = people[i] = makePerson('citizen', 1 + i + (line ? 8 : 0), 'shopper')
        m.root.name = 'La coadă / ' + q.name + ' / ' + (i + 1)
        scene.add(m.root)
        air.add(m.root, line * 10 + i + 1)
      }
      if (!near && m.root.visible && (tick + i) % 3 !== 0) continue
      m.root.visible = true
      m.root.position.set(a.x, 0.019 + a.lift, a.z)
      m.root.rotation.y = a.yaw
      const listener = q.listener(i)
      const speaking = !!listener && g.dialogue.startsWith(i === q.seats - 1 ? 'Viorica|' : 'Nae|')
      m.animate(g.time + i * 0.98, a.speed, false, false, a.reaction, {
        task: a.speed < 0.18 && !a.down ? 'queue' : undefined,
        speaking,
        gaze: listener ? { x: listener.x, y: 1.55, z: listener.z } : undefined,
        down: a.down,
        forward: a.longitudinal,
        strafe: Math.cos(a.yaw) * a.velocity.x - Math.sin(a.yaw) * a.velocity.y,
      })
    }
  }
}

export function community(scene: T.Scene, camera: T.PerspectiveCamera, air: ColdAir) {
  let tick = 0
  const residents = collective.map((c, i) => neighbours(scene, i, c, camera, air))
  const lines = [queuePeople(scene, 0, air), queuePeople(scene, 1, air)]
  return (g: Simulation) => {
    tick++
    for (const update of residents) update(g, tick)
    for (const update of lines) update(g, tick)
  }
}
