import * as T from 'three'
import type { Bear } from '../../carpati/bears.ts'
import { hash } from '../../carpati/terrain/field.ts'
import { bear } from '../../models/farm/bear.ts'
import type { Simulation } from '../../simulation.ts'
import { groundY } from './grade.ts'

const { smoothstep: smooth, clamp, lerp } = T.MathUtils
const close = 34

type Model = ReturnType<typeof bear> & {
  last: number
  rear: number
  roar: number
  daze: number
  browse: number
  fall: number
  den: number
  scale: number
  paw: number
}

/** Draw the simulated pack. A model is built the first time its place in
 * the pack is filled, so nobody pays for bears before reaching the pass. */
export function wildBears(scene: T.Scene) {
  const models = new Map<Bear, Model>()
  const eye = new T.Vector3()
  return (g: Simulation, camera: T.Camera) => {
    for (const [b, m] of models) if (!b.actor.active || !g.bears.pack.includes(b)) m.root.visible = false
    camera.getWorldPosition(eye)
    for (const b of g.bears.pack) {
      const a = b.actor
      if (!a.active) continue
      const den = b.den?.id ?? 0
      let m = models.get(b)
      if (!m) {
        m = { ...bear(), last: g.time, rear: 0, roar: 0, daze: 0, browse: 1, fall: 0, den: -1, scale: 1, paw: 1 }
        m.root.name = 'Urs carpatin'
        scene.add(m.root)
        models.set(b, m)
      }
      if (m.den !== den) {
        // Each den keeps its own animal, whoever in the pack plays it.
        const tone = hash(den, 41)
        m.coat(tone < 0.56 ? 0 : tone < 0.8 ? 1 : 2)
        m.scale = 0.9 + 0.28 * hash(den, 43)
        m.paw = den % 2 ? 1 : -1
        m.root.scale.setScalar(m.scale)
        m.rear = m.roar = m.daze = m.fall = 0
        m.browse = 1
        m.den = den
      }
      const dt = clamp(g.time - m.last, 0, 0.1)
      m.last = g.time
      m.root.visible = true
      const ground = groundY(a)
      const sin = Math.sin(a.yaw),
        cos = Math.cos(a.yaw)
      // Fit the line between the paws. Rearing up stays vertical.
      const nose = groundY({ x: a.x - sin * 0.6, z: a.z - cos * 0.6 }),
        tail = groundY({ x: a.x + sin * 0.6, z: a.z + cos * 0.6 })
      const left = groundY({ x: a.x - cos * 0.3, z: a.z + sin * 0.3 }),
        right = groundY({ x: a.x + cos * 0.3, z: a.z - sin * 0.3 })
      const age = g.time - b.since
      const ease = (from: number, to: number, rate: number) => lerp(from, to, 1 - Math.exp(-dt * rate))
      const upright = b.mood === 'warn' && !a.stunned && !a.down
      m.rear = ease(m.rear, Number(upright), 7)
      m.roar = ease(m.roar, Number(upright && age < 1.1), 12)
      m.daze = ease(m.daze, Number(a.stunned > 0 && !a.dead), 14)
      m.browse = ease(m.browse, Number(b.mood === 'roam'), 4)
      m.fall = a.dead || a.down ? Math.min(1, m.fall + dt * 2.3) : Math.max(0, m.fall - dt * 1.7)
      const level = 1 - 0.75 * m.rear
      m.root.position.set(a.x, lerp(ground, (nose + tail) / 2, 0.6 * level) + a.lift - 0.02, a.z)
      m.root.rotation.set(
        clamp(Math.atan2(nose - tail, 1.2), -0.55, 0.55) * level,
        a.yaw,
        clamp(Math.atan2(right - left, 0.6), -0.4, 0.4) * level,
        'YXZ'
      )
      m.detail(m.root.position.distanceTo(eye) < close)
      const v = a.velocity
      m.animate(
        g.time,
        dt,
        {
          speed: (v.x * -sin + v.y * -cos) / m.scale,
          rear: smooth(m.rear, 0, 1),
          punch: a.punch,
          paw: m.paw,
          roar: m.roar,
          daze: m.daze,
          hurt: clamp(a.reaction, 0, 1),
          fall: m.fall,
          browse: m.browse,
        },
        den % 7
      )
    }
  }
}
