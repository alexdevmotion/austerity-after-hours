import * as T from 'three'
import { cutAt, oathAt, oathSpot, boyars, rampart, type Memory } from '../../../legends/dracula/memory.ts'
import { turnAt, type Night } from '../../../legends/dracula/night.ts'
import { bow } from '../../../legends/dracula/count.ts'
import { footing } from '../../../legends/dracula/plan.ts'
import { boyar } from '../../../models/legends/folk-1462.ts'
import { actLength, makeVoivode, type VladPose } from '../../../models/legends/vlad.ts'
import { cup } from '../../../models/legends/vlad-things.ts'
import { flock } from './bats.ts'
import { turning, turningEffects, type TurnFrame } from './turning.ts'

const { min, max, hypot } = Math
const { clamp, smoothstep: smooth, lerp } = T.MathUtils
const calm = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false }
const rest: VladPose = {
  act: 'stand',
  phase: 0,
  speed: 0,
  crouch: 0,
  outfit: 'court',
  hat: 'pearls',
  held: 'nothing',
}
/** Phase of an act that begins at second `from` of a scene. */
const since = (time: number, from: number, length: number) => clamp((time - from) / length, 0, 1)
/** A value that passes through `[second, value]` pairs. */
function along(time: number, keys: readonly (readonly [number, number])[]) {
  let i = 0
  while (i + 2 < keys.length && time > keys[i + 1][0]) i++
  const [a, p] = keys[i],
    [b, q] = keys[i + 1]
  return lerp(p, q, clamp((time - a) / (b - a), 0, 1))
}
// He lifts the cup, puts it down, kisses the hilt and swears.
const swearing = [
  [oathAt, 0],
  [6.7, 0.4],
  [8.1, 0.52],
  [9.5, 0.68],
  [10.4, 0.8],
] as const

/** One man, his flock and his council, wherever the story has put them. */
export function cast(scene: T.Scene, quality: number) {
  const man = makeVoivode()
  const { root, vlad, count: state } = man
  scene.add(root)
  const bats = flock([26, 46, 64][quality], 0.92)
  bats.mesh.visible = false
  scene.add(bats.mesh)
  const effects = turningEffects(scene, quality)
  /** Seated for the hall of 1462, then kept for the next time it is told. */
  let council: ReturnType<typeof boyar>[] = []
  let goblet: T.Mesh | undefined
  let frame: TurnFrame = turning(0)
  let bare = -1,
    heading = 0,
    last = ''
  let was = { x: 0, z: 0, y: 0 }
  const tip = new T.Vector3()
  function put(into: T.Scene, x: number, y: number, z: number, yaw: number, cut: boolean) {
    if (root.parent !== into) {
      into.add(root)
      cut = true
    }
    root.position.set(x, y, z)
    root.rotation.set(0, yaw, 0)
    if (cut || hypot(x - was.x, z - was.z) + Math.abs(y - was.y) > 1.5) man.settle()
    was = { x, z, y }
  }
  function dismiss() {
    for (const b of council) b.root.removeFromParent()
    goblet?.removeFromParent()
  }
  return {
    man,
    effects,
    /** The change as it stands: what it does to flames and air. */
    get frame() {
      return frame
    },
    /** The night on duty. `seen` is false behind closed doors. */
    update(n: Night, time: number, dt: number, seen: boolean, cut: boolean) {
      if (goblet?.parent) dismiss()
      const c = n.count
      const shot = n.scene?.name,
        t = n.scene?.time ?? 0
      bare = c.capped ? -1 : bare < 0 ? 0 : bare + dt
      // Resuming after midnight, the cap has long been put away.
      if (cut && !c.capped && shot !== 'midnight') bare = 9
      const y = footing(c)
      put(scene, c.x, y, c.z, c.yaw, cut)
      man.turn = c.turn
      man.reduced = calm.matches
      const writing =
        (shot === 'arrival' && t > 7.6) ||
        (!shot && c.mood === 'porter' && c.speed < 0.1 && hypot(c.x - 1.3, c.z - 10) < 0.9)
      Object.assign(vlad, rest, {
        speed: c.speed,
        // He has the pearls back when he is himself again.
        hat: shot === 'finale' || n.over === 'won' ? 'pearls' : 'porter',
        act: writing ? 'write' : 'stand',
      })
      if (shot === 'arrival' && !writing) {
        vlad.act = 'study'
        vlad.phase = since(t, 3, actLength.study)
      } else if (shot === 'finale' && c.turn <= 0) {
        vlad.act = 'salute'
        vlad.phase = since(t, turnAt.finale + 8.3, actLength.salute + 0.6)
      }
      Object.assign(state, {
        speed: c.speed,
        hungry: !c.capped && c.turn >= 1 && c.mood !== 'porter' && shot !== 'finale' && shot !== 'midnight',
        chasing: c.mood === 'chase' && c.since > bow * 0.8,
        bow: c.mood === 'chase' ? min(1, c.since / bow) : 0,
        scatter: c.scatter,
        shield: c.shield,
        bare,
        recoil: c.mood === 'recoil',
        writing,
        lunge: shot === 'caught' ? max(0, min(1, 2.6 - t * 1.5)) : 0,
      })
      if (seen && shot !== 'dawn' && shot !== 'recall') man.animate(time)
      else root.visible = false
      frame = effects.update(man, time)
      heading += Math.atan2(Math.sin(c.yaw - heading), Math.cos(c.yaw - heading)) * min(1, dt * 6)
      // Off through the moonlight, over the banister and into the night.
      const off = shot === 'midnight' ? max(0, t - 9) : 0
      if (off) bats.swarm(time, c.x + 2.7 * off, y + 0.9 * off * off, c.z - 2.9 * off, -0.8, c.scatter, 3 * off)
      else if (seen) bats.swarm(time, c.x, y, c.z, heading, c.scatter, c.speed)
      else bats.mesh.visible = false
    },
    /** Vlad in 1462, played by whoever touched the portrait. Returns where
     * the torch in his hand burns, if there is one. */
    relive(m: Memory, into: T.Scene, time: number, cut: boolean) {
      const { hero: h, act } = m
      const shot = m.scene?.name,
        t = m.scene?.time ?? 0
      const hall = act === 'hall'
      if (last !== act) cut = true
      last = act
      const off = act === 'wall' ? rampart : { x: 0, y: 0, z: 0 }
      put(into, h.x + off.x, off.y, h.z + off.z, h.yaw, cut)
      man.turn = 0
      man.reduced = calm.matches
      const torch = act === 'camp' && (m.torch || !!m.work)
      Object.assign(vlad, rest, {
        speed: h.speed,
        crouch: h.crouch,
        outfit: hall ? 'court' : 'campaign',
        held: torch ? 'torch' : 'nothing',
      })
      bats.mesh.visible = false
      effects.hide()
      if (!hall) {
        if (goblet?.parent) dismiss()
        man.animate(time)
        root.visible = shot !== 'well'
        return torch ? man.tip(tip) : undefined
      }
      if (!council.length) {
        council = boyars.map(({ x, z, yaw }, i) => {
          const b = boyar(i)
          b.root.position.set(x, 0, z)
          b.root.rotation.y = yaw + (i % 2 ? -0.35 : 0.35)
          return b
        })
        goblet = cup('gold')
        goblet.position.set(oathSpot.x - 0.06, 0.812, oathSpot.z + 1.42)
      }
      if (!goblet!.parent) into.add(...council.map((b) => b.root), goblet!)
      const swears = shot === 'oath'
      if (swears && t < oathAt) {
        vlad.act = 'toast'
        vlad.held = 'cup'
        vlad.phase = along(t, [
          [0, 0.13],
          [1.6, 0.33],
          [oathAt, 0.44],
        ])
      } else if (swears && t < 10.4) {
        vlad.act = 'oath'
        vlad.phase = along(t, swearing)
      } else if (swears) {
        vlad.held = 'sabre'
        if (t > 14.1) {
          vlad.act = 'oath'
          vlad.phase = along(t, [
            [14.1, 0.56],
            [15.1, 0.7],
            [17, 0.82],
          ])
        }
      }
      goblet!.visible = vlad.held !== 'cup'
      const toast = swears ? smooth(t, 14.2, 14.9) + 0.35 * smooth(t, 0.8, 2) * (1 - smooth(t, 4, 5)) : 0
      // Heads go down when the bell tolls for the word he gives.
      const bowed = swears ? smooth(t, 6.4, 7.2) * (1 - smooth(t, 9.6, 10.3)) : 0
      council.forEach((b, i) => {
        const late = 0.12 * ((i * 0.618) % 1)
        b.state.lift = clamp(toast * 1.12 - late, 0, 1)
        b.state.bow = bowed
        // Towards the head of the table.
        b.state.turn = i % 2 ? -1 : 1
        b.animate(time)
      })
      man.animate(time)
      return undefined
    },
    /** Behind the counter, writing up the register, for the pages. */
    attend(time: number, first: boolean) {
      if (goblet?.parent) dismiss()
      put(scene, 1.32, 0, 10, -Math.PI / 2, first)
      man.turn = 0
      Object.assign(vlad, rest, { hat: 'porter', act: (time * 0.09) % 1 < 0.62 ? 'write' : 'stand' })
      man.animate(time)
      frame = effects.update(man, time)
      bats.mesh.visible = false
    },
  }
}
/** Whether the well stands in 1462 or in the present of the story. */
export const wellEra = (m: Memory) => ((m.scene?.time ?? 0) < cutAt ? 'then' : 'now') as 'then' | 'now'
